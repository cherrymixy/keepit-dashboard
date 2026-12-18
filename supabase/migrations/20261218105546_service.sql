-- 서비스화: 계산 오류 수정, 예산 저장, 알림 생성, 회원 탈퇴

-- 1. 클라이언트가 user_id를 보내지 않아도 본인으로 저장
alter table public.categories      alter column user_id set default auth.uid();
alter table public.payment_methods alter column user_id set default auth.uid();
alter table public.transactions    alter column user_id set default auth.uid();
alter table public.budgets         alter column user_id set default auth.uid();
alter table public.notifications   alter column user_id set default auth.uid();

-- 2. 계산 오류 수정
-- 최근 4주 시작점을 한국 시간 자정으로 (기존: UTC 자정 = 한국 오전 9시)
create or replace view public.weekday_pattern with (security_invoker = true) as
select t.user_id, t.category_id,
       extract(isodow from t.approved_at at time zone 'Asia/Seoul')::int as weekday,  -- 1=월 … 7=일
       (sum(t.amount) / 4)::int as weekly_avg,
       case when sum(t.amount) / 4 >= 30000 then 3
            when sum(t.amount) / 4 >= 10000 then 2
            else 1 end as level          -- 행이 없으면 0(없음)
from public.transactions t
where t.status = 'approved'
  and t.approved_at >= (date_trunc('day', now() at time zone 'Asia/Seoul') - interval '27 days') at time zone 'Asia/Seoul'
group by 1, 2, 3;

-- 이번 달 지출이 없으면 -100% (기존: null). 지난달 지출이 없으면 비교 불가라 null 유지
create or replace view public.spend_vs_last_month with (security_invoker = true) as
with p as (
  select date_trunc('month', d)::date as this_start,
         (date_trunc('month', d) - interval '1 month')::date as last_start,
         extract(day from d)::int as days
  from (select (now() at time zone 'Asia/Seoul')::date as d) x
), t as (
  select t.user_id, t.category_id, t.amount,
         (t.approved_at at time zone 'Asia/Seoul')::date as day
  from public.transactions t where t.status = 'approved'
), s as (
  select t.user_id, t.category_id,
         coalesce(sum(t.amount) filter (where t.day >= p.this_start and t.day < p.this_start + p.days), 0)::int as this_period,
         coalesce(sum(t.amount) filter (where t.day >= p.last_start and t.day < least(p.last_start + p.days, p.this_start)), 0)::int as last_period
  from t cross join p
  where t.day >= p.last_start
  group by grouping sets ((t.user_id, t.category_id), (t.user_id))
)
select user_id, category_id, this_period, last_period,
       round(100.0 * (this_period - last_period) / nullif(last_period, 0))::int as change_pct
from s;

-- 3. 예산 저장: 총액 = 카테고리 합계, 한 트랜잭션으로 교체
create function public.save_budget(p_month date, p_items jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  v_budget uuid;
  v_total int;
begin
  select sum((i ->> 'amount')::int) into v_total from jsonb_array_elements(p_items) i;
  if coalesce(v_total, 0) <= 0 then
    raise exception 'budget total must be positive' using errcode = '22023';
  end if;
  insert into public.budgets (month, total_amount) values (p_month, v_total)
  on conflict (user_id, month) do update set total_amount = excluded.total_amount
  returning id into v_budget;
  delete from public.budget_items where budget_id = v_budget;
  insert into public.budget_items (budget_id, category_id, amount)
  select v_budget, (i ->> 'category_id')::uuid, (i ->> 'amount')::int
  from jsonb_array_elements(p_items) i where (i ->> 'amount')::int > 0;
end $$;
revoke execute on function public.save_budget(date, jsonb) from public, anon;
grant execute on function public.save_budget(date, jsonb) to authenticated;

-- 4. 회원 탈퇴: 본인 계정만 삭제, 나머지 데이터는 FK cascade
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 가입 트리거 함수는 API로 호출할 일이 없음
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 5. 알림 생성. dedupe_key로 같은 알림은 한 번만
alter table public.notifications add column dedupe_key text;
create unique index notifications_dedupe_idx on public.notifications (user_id, dedupe_key);

create function public.notify_on_transaction() returns trigger
language plpgsql set search_path = '' as $$
declare
  p public.profiles;
  m date := date_trunc('month', new.approved_at at time zone 'Asia/Seoul')::date;
  s record;
begin
  -- 카테고리 삭제·탈퇴의 FK 연쇄 변경은 사용자의 지출 입력이 아님
  if pg_trigger_depth() > 1 then return null; end if;
  if m <> date_trunc('month', now() at time zone 'Asia/Seoul')::date then return null; end if;
  select * into p from public.profiles where id = new.user_id;

  if new.needs_review and new.status = 'approved' and p.notify_needs_review then
    insert into public.notifications (user_id, type, title, body, dedupe_key)
    values (new.user_id, 'needs_review', '분류 확인이 필요한 지출이 있어요',
            new.merchant || ' ' || to_char(new.amount, 'FM999,999,999') || '원의 카테고리를 정해 주세요', 'review:' || new.id)
    on conflict (user_id, dedupe_key) do nothing;
  end if;

  for s in
    select 'total' as key, '이번 달' as label, ms.used_pct, ms.remaining
    from public.monthly_summary ms
    where ms.user_id = new.user_id and ms.month = m and ms.budget is not null
    union all
    select b.category_id::text, b.category_name, b.used_pct, b.remaining
    from public.budget_category_status b
    where b.user_id = new.user_id and b.month = m and b.category_id = new.category_id and b.budget > 0
  loop
    if s.remaining < 0 then
      if p.notify_budget_over then
        insert into public.notifications (user_id, type, title, body, dedupe_key)
        values (new.user_id, 'budget_over', s.label || ' 예산을 넘었어요',
                '예산보다 ' || to_char(-s.remaining, 'FM999,999,999') || '원 더 썼어요', 'over:' || m || ':' || s.key)
        on conflict (user_id, dedupe_key) do nothing;
      end if;
    elsif s.used_pct >= 80 and p.notify_budget_80 then
      insert into public.notifications (user_id, type, title, body, dedupe_key)
      values (new.user_id, 'budget_80', s.label || ' 예산의 ' || s.used_pct || '%를 썼어요',
              to_char(s.remaining, 'FM999,999,999') || '원 남았어요', '80:' || m || ':' || s.key)
      on conflict (user_id, dedupe_key) do nothing;
    end if;
  end loop;
  return null;
end $$;
create trigger transactions_notify
  after insert or update of amount, status, category_id, approved_at on public.transactions
  for each row execute function public.notify_on_transaction();

-- 정기 알림 (cron은 UTC: 00:00 = 한국 09:00)
create extension if not exists pg_cron;
select cron.schedule('weekly-report', '0 0 * * 1', $cron$
  insert into public.notifications (user_id, type, title, body, dedupe_key)
  select p.id, 'weekly_report', '지난주 리포트가 도착했어요',
         '지난주에 ' || count(*) || '건, ' || to_char(sum(t.amount), 'FM999,999,999') || '원을 썼어요',
         'weekly:' || (now() at time zone 'Asia/Seoul')::date
  from public.profiles p
  join public.transactions t on t.user_id = p.id and t.status = 'approved'
   and t.approved_at >= (date_trunc('week', now() at time zone 'Asia/Seoul') - interval '7 days') at time zone 'Asia/Seoul'
   and t.approved_at <  date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'
  where p.notify_weekly_report
  group by p.id
  on conflict (user_id, dedupe_key) do nothing
$cron$);
select cron.schedule('budget-achieved', '10 0 1 * *', $cron$
  insert into public.notifications (user_id, type, title, body, dedupe_key)
  select user_id, 'budget_achieved', extract(month from month) || '월 예산을 지켰어요',
         to_char(budget, 'FM999,999,999') || '원 중 ' || to_char(spent, 'FM999,999,999') || '원을 썼어요',
         'achieved:' || month
  from public.monthly_summary
  where result = 'achieved' and tx_count > 0
    and month = (date_trunc('month', now() at time zone 'Asia/Seoul') - interval '1 month')::date
  on conflict (user_id, dedupe_key) do nothing
$cron$);

-- 6. 직접 등록용 금융사 (화면의 간편결제 4 · 은행 6)
insert into public.institutions (id, name, type, products, badge, sort_order) values
  ('naverpay',     '네이버페이', 'easy_pay', '포인트 · 머니', 'N', 2),
  ('tosspay',      '토스페이',   'easy_pay', '머니', '토', 3),
  ('payco',        '페이코',     'easy_pay', '포인트', 'P', 4),
  ('kb_bank',      'KB국민은행', 'bank', '입출금', 'K', 1),
  ('shinhan_bank', '신한은행',   'bank', '입출금', '신', 2),
  ('woori_bank',   '우리은행',   'bank', '입출금', '우', 3),
  ('hana_bank',    '하나은행',   'bank', '입출금', '하', 4),
  ('nh_bank',      'NH농협은행', 'bank', '입출금', 'N', 5),
  ('kakaobank',    '카카오뱅크', 'bank', '입출금', '카', 6);
