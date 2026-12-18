-- Keep(it) 초기 스키마
-- 원칙: 원본(raw) 데이터만 테이블에 저장하고, 화면의 가공 숫자(합계·비율·남은 금액·추세·순위)는
--       뷰/함수로 매번 계산한다. 가공 숫자를 저장하면 원본과 어긋나기 때문.
-- 날짜 기준은 한국 시간(Asia/Seoul). 금액은 원 단위 정수.

-- =====================================================================
-- 1. 원본 데이터 (테이블)
-- =====================================================================

-- 사용자 프로필·설정 (이메일·Google 연결은 auth.users / auth.identities에 있음)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  school text,                                   -- 같은 학교 평균 비교용
  month_start_day smallint not null default 1 check (month_start_day between 1 and 28),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  notify_budget_80 boolean not null default true,
  notify_budget_over boolean not null default true,
  notify_needs_review boolean not null default true,
  notify_link_expiry boolean not null default true,
  notify_weekly_report boolean not null default true,
  notify_marketing boolean not null default false,
  created_at timestamptz not null default now()
);

-- 지출 카테고리 (식비·카페·교통·쇼핑 …), 필수/선택 구분
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  kind text not null check (kind in ('essential', 'optional')),
  color text not null,
  icon text,
  sort_order smallint not null default 0,
  unique (user_id, name),
  unique (id, user_id)
);

-- 연동 가능한 금융사 (모든 사용자가 공유하는 참조 데이터)
create table public.institutions (
  id text primary key,                           -- 'shinhan_card', 'kakaopay' …
  name text not null,
  type text not null check (type in ('card', 'easy_pay', 'bank')),
  products text,                                 -- '신용 · 체크'
  badge text not null,                           -- 목록 아이콘 글자 '신', 'K'
  sort_order smallint not null default 0
);

-- 사용자가 연동한 결제수단
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  institution_id text not null references public.institutions,
  product_name text not null,                    -- 'Deep Dream', '머니'
  last4 char(4) not null,                        -- 카드 번호 전체는 저장하지 않음
  kind text not null check (kind in ('credit', 'check', 'easy_pay', 'bank')),
  status text not null default 'linked' check (status in ('linked', 'expired', 'unlinked')),
  auto_sync boolean not null default true,
  linked_at timestamptz not null default now(),
  expires_at date,
  last_synced_at timestamptz,
  unique (id, user_id)
);

-- 지출 내역 (카드사 동기화 또는 직접 추가)
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  payment_method_id uuid,
  category_id uuid,
  merchant text not null,
  amount integer not null check (amount > 0),
  status text not null default 'approved' check (status in ('approved', 'canceled')),
  needs_review boolean not null default false,   -- 자동 분류가 애매함 → '분류 확인 필요'
  approved_at timestamptz not null,
  source text not null default 'sync' check (source in ('sync', 'manual')),
  external_id text,                              -- 금융사 승인번호 (중복 동기화 방지)
  memo text,
  created_at timestamptz not null default now(),
  -- 다른 사용자의 카테고리/결제수단을 참조하지 못하게 user_id까지 묶어서 FK
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id),
  foreign key (payment_method_id, user_id) references public.payment_methods (id, user_id) on delete set null (payment_method_id),
  unique (payment_method_id, external_id)
);
create index transactions_user_time_idx on public.transactions (user_id, approved_at desc);

-- 월 예산 (총액) + 카테고리별 배분
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  month date not null check (extract(day from month) = 1),
  total_amount integer not null check (total_amount > 0),
  unique (user_id, month)
);

create table public.budget_items (
  budget_id uuid not null references public.budgets on delete cascade,
  category_id uuid not null references public.categories on delete cascade,
  amount integer not null check (amount >= 0),
  primary key (budget_id, category_id)
);

-- 알림 (발생한 이벤트 기록)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null check (type in ('budget_80', 'budget_over', 'needs_review', 'link_expiry', 'weekly_report', 'budget_achieved')),
  title text not null,
  body text,
  link text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_time_idx on public.notifications (user_id, created_at desc);

-- =====================================================================
-- 2. 권한 (RLS): 본인 데이터만
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.institutions enable row level security;
alter table public.payment_methods enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_items enable row level security;
alter table public.notifications enable row level security;

create policy own on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own on public.categories for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.payment_methods for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.transactions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.budgets for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.notifications for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.budget_items for all to authenticated
  using (exists (select 1 from public.budgets b where b.id = budget_id and b.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.budgets b where b.id = budget_id and b.user_id = (select auth.uid()))
    and exists (select 1 from public.categories c where c.id = category_id and c.user_id = (select auth.uid()))
  );
create policy read_all on public.institutions for select to authenticated using (true);

-- 가입 시 프로필 + 기본 카테고리 4개 생성
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.categories (user_id, name, kind, color, icon, sort_order) values
    (new.id, '식비', 'essential', '#8fb8ea', 'meal', 1),
    (new.id, '카페', 'optional',  '#d7e58a', 'cafe', 2),
    (new.id, '교통', 'essential', '#5b86c5', 'bus', 3),
    (new.id, '쇼핑', 'optional',  '#8fdcc4', 'bag', 4);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- 3. 가공 데이터 (뷰·함수) — 저장하지 않고 원본에서 계산
--    security_invoker = true: 뷰를 조회해도 위 RLS가 그대로 적용됨
-- shortcut: 월 경계는 달력 기준(1일). profiles.month_start_day를 반영하려면 기간 계산 함수로 교체 필요.
-- =====================================================================

-- 카테고리별 월 지출 + 비중 (대시보드 도넛, 월별 필수/선택 차트)
create view public.monthly_category_spend with (security_invoker = true) as
select t.user_id,
       date_trunc('month', t.approved_at at time zone 'Asia/Seoul')::date as month,
       t.category_id, c.name as category_name, c.kind,
       sum(t.amount)::int as spent,
       count(*)::int as tx_count,
       round(100.0 * sum(t.amount) / sum(sum(t.amount)) over (partition by t.user_id, date_trunc('month', t.approved_at at time zone 'Asia/Seoul')::date))::int as share_pct
from public.transactions t
left join public.categories c on c.id = t.category_id
where t.status = 'approved'
group by 1, 2, 3, 4, 5;

-- 월 요약: 총 지출, 건수(상태별), 예산 대비, 남은 기간·하루 권장, 달성 여부
create view public.monthly_summary with (security_invoker = true) as
with t as (
  select user_id,
         date_trunc('month', approved_at at time zone 'Asia/Seoul')::date as month,
         coalesce(sum(amount) filter (where status = 'approved'), 0)::int as spent,
         count(*)::int as tx_count,
         count(*) filter (where status = 'approved' and not needs_review)::int as approved_count,
         count(*) filter (where status = 'canceled')::int as canceled_count,
         count(*) filter (where status = 'approved' and needs_review)::int as needs_review_count
  from public.transactions group by 1, 2
), today as (select (now() at time zone 'Asia/Seoul')::date as d)
select coalesce(t.user_id, b.user_id) as user_id,
       coalesce(t.month, b.month) as month,
       coalesce(t.spent, 0) as spent,
       coalesce(t.tx_count, 0) as tx_count,
       coalesce(t.approved_count, 0) as approved_count,
       coalesce(t.canceled_count, 0) as canceled_count,
       coalesce(t.needs_review_count, 0) as needs_review_count,
       b.total_amount as budget,
       b.total_amount - coalesce(t.spent, 0) as remaining,
       round(100.0 * coalesce(t.spent, 0) / b.total_amount)::int as used_pct,
       -- 이번 달만: 오늘 포함 남은 일수, 하루 권장 지출(100원 단위 내림)
       case when coalesce(t.month, b.month) = date_trunc('month', today.d)::date
            then ((date_trunc('month', today.d) + interval '1 month')::date - today.d) end as days_left,
       case when coalesce(t.month, b.month) = date_trunc('month', today.d)::date
            then greatest(b.total_amount - coalesce(t.spent, 0), 0)
                 / ((date_trunc('month', today.d) + interval '1 month')::date - today.d) / 100 * 100 end as daily_recommended,
       case when b.total_amount is null then null
            when coalesce(t.month, b.month) >= date_trunc('month', today.d)::date then 'in_progress'
            when coalesce(t.spent, 0) <= b.total_amount then 'achieved'
            else 'exceeded' end as result
from t
full join public.budgets b on b.user_id = t.user_id and b.month = t.month
cross join today;

-- 카테고리별 예산 현황 (예산 관리, 대시보드 카테고리 카드)
create view public.budget_category_status with (security_invoker = true) as
with today as (select (now() at time zone 'Asia/Seoul')::date as d)
select b.user_id, b.month, bi.category_id, c.name as category_name, c.kind,
       bi.amount as budget,
       round(100.0 * bi.amount / b.total_amount)::int as allocation_pct,
       coalesce(s.spent, 0) as spent,
       bi.amount - coalesce(s.spent, 0) as remaining,
       case when bi.amount > 0 then round(100.0 * coalesce(s.spent, 0) / bi.amount)::int end as used_pct,
       case when b.month = date_trunc('month', today.d)::date
            then greatest(bi.amount - coalesce(s.spent, 0), 0)
                 / ((date_trunc('month', today.d) + interval '1 month')::date - today.d) / 100 * 100 end as daily_recommended
from public.budgets b
join public.budget_items bi on bi.budget_id = b.id
join public.categories c on c.id = bi.category_id
left join public.monthly_category_spend s on s.user_id = b.user_id and s.month = b.month and s.category_id = bi.category_id
cross join today;

-- 지난달 같은 기간 대비 (category_id가 null인 행 = 전체 합계)
create view public.spend_vs_last_month with (security_invoker = true) as
with p as (
  select date_trunc('month', d)::date as this_start,
         (date_trunc('month', d) - interval '1 month')::date as last_start,
         extract(day from d)::int as days
  from (select (now() at time zone 'Asia/Seoul')::date as d) x
), t as (
  select t.user_id, t.category_id, t.amount,
         (t.approved_at at time zone 'Asia/Seoul')::date as day
  from public.transactions t where t.status = 'approved'
)
select t.user_id, t.category_id,
       coalesce(sum(t.amount) filter (where t.day >= p.this_start and t.day < p.this_start + p.days), 0)::int as this_period,
       coalesce(sum(t.amount) filter (where t.day >= p.last_start and t.day < least(p.last_start + p.days, p.this_start)), 0)::int as last_period,
       round(100.0 * (sum(t.amount) filter (where t.day >= p.this_start and t.day < p.this_start + p.days)
                      - sum(t.amount) filter (where t.day >= p.last_start and t.day < least(p.last_start + p.days, p.this_start)))
             / nullif(sum(t.amount) filter (where t.day >= p.last_start and t.day < least(p.last_start + p.days, p.this_start)), 0))::int as change_pct
from t cross join p
where t.day >= p.last_start
group by grouping sets ((t.user_id, t.category_id), (t.user_id));

-- 일별 지출 (지출 내역 날짜 묶음 헤더 '3건 · 14,800원')
create view public.daily_spend with (security_invoker = true) as
select user_id,
       (approved_at at time zone 'Asia/Seoul')::date as day,
       coalesce(sum(amount) filter (where status = 'approved'), 0)::int as spent,
       count(*) filter (where status = 'approved')::int as tx_count,
       count(*) filter (where status = 'canceled')::int as canceled_count
from public.transactions group by 1, 2;

-- 요일별 지출 패턴 (최근 4주, 카테고리 × 요일, 주 평균 금액과 단계 0~3)
create view public.weekday_pattern with (security_invoker = true) as
select t.user_id, t.category_id,
       extract(isodow from t.approved_at at time zone 'Asia/Seoul')::int as weekday,  -- 1=월 … 7=일
       (sum(t.amount) / 4)::int as weekly_avg,
       case when sum(t.amount) / 4 >= 30000 then 3
            when sum(t.amount) / 4 >= 10000 then 2
            else 1 end as level          -- 행이 없으면 0(없음)
from public.transactions t
where t.status = 'approved'
  and t.approved_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '27 days'
group by 1, 2, 3;

-- 사용처 순위 (리포트 TOP 5, 검색 결과의 '11월 12건 · 73,200원')
create view public.merchant_ranking with (security_invoker = true) as
select user_id,
       date_trunc('month', approved_at at time zone 'Asia/Seoul')::date as month,
       merchant,
       (array_agg(category_id order by approved_at desc))[1] as category_id,
       count(*)::int as tx_count,
       sum(amount)::int as spent,
       rank() over (partition by user_id, date_trunc('month', approved_at at time zone 'Asia/Seoul')::date order by sum(amount) desc)::int as rank
from public.transactions
where status = 'approved'
group by 1, 2, 3;

-- 결제수단별 이번 달 사용액·최근 승인 (결제수단 연동, 대시보드 카드)
create view public.payment_method_summary with (security_invoker = true) as
select pm.*, i.name as institution_name, i.type as institution_type,
       coalesce(m.spent, 0) as month_spent,
       last_tx.merchant as last_merchant, last_tx.approved_at as last_approved_at
from public.payment_methods pm
join public.institutions i on i.id = pm.institution_id
left join lateral (
  select sum(amount)::int as spent from public.transactions t
  where t.payment_method_id = pm.id and t.status = 'approved'
    and t.approved_at >= date_trunc('month', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'
) m on true
left join lateral (
  select merchant, approved_at from public.transactions t
  where t.payment_method_id = pm.id and t.status = 'approved'
  order by approved_at desc limit 1
) last_tx on true;

-- 마이페이지 통계 (함께한 일수, 기록한 지출, 예산 달성 횟수, 연동 수)
create view public.profile_stats with (security_invoker = true) as
select p.id as user_id,
       ((now() at time zone 'Asia/Seoul')::date - (p.created_at at time zone 'Asia/Seoul')::date + 1) as days_with_keepit,
       (select count(*) from public.transactions t where t.user_id = p.id and t.status = 'approved')::int as tx_count,
       (select count(*) from public.monthly_summary s where s.user_id = p.id and s.result = 'achieved')::int as budgets_achieved,
       (select count(*) from public.payment_methods pm where pm.user_id = p.id and pm.status = 'linked')::int as linked_methods
from public.profiles p;

-- 같은 학교 평균 비교 (다른 사용자 데이터를 집계하므로 security definer)
-- 개인 식별 방지: 같은 학교 사용자 5명 미만이면 결과 없음. 집계값만 반환.
create function public.school_average(p_month date default null)
returns table (category_name text, avg_spent int, user_count int)
language sql stable security definer set search_path = '' as $$
  with me as (
    select school from public.profiles where id = (select auth.uid()) and school is not null
  ), period as (
    select coalesce(p_month, date_trunc('month', now() at time zone 'Asia/Seoul')::date) as start_day,
           -- 이번 달이면 오늘까지(같은 기간), 지난 달이면 월 전체
           least((now() at time zone 'Asia/Seoul')::date + 1,
                 (coalesce(p_month, date_trunc('month', now() at time zone 'Asia/Seoul')::date) + interval '1 month')::date) as end_day
  ), peers as (
    select p.id from public.profiles p, me where p.school = me.school
  ), n as (select count(*)::int as cnt from peers)
  select c.name, (sum(t.amount) / n.cnt)::int, n.cnt
  from public.transactions t
  join peers on peers.id = t.user_id
  left join public.categories c on c.id = t.category_id
  cross join period cross join n
  where n.cnt >= 5 and t.status = 'approved'
    and (t.approved_at at time zone 'Asia/Seoul')::date >= period.start_day
    and (t.approved_at at time zone 'Asia/Seoul')::date < period.end_day
  group by grouping sets ((c.name, n.cnt), (n.cnt));   -- category_name null = 전체
$$;
revoke execute on function public.school_average(date) from public, anon;
grant execute on function public.school_average(date) to authenticated;

-- =====================================================================
-- 4. 참조 데이터: 연동 가능한 금융사
-- =====================================================================
insert into public.institutions (id, name, type, products, badge, sort_order) values
  ('shinhan_card', '신한카드',   'card', '신용 · 체크', '신', 1),
  ('kb_card',      'KB국민카드', 'card', '신용 · 체크', 'K',  2),
  ('samsung_card', '삼성카드',   'card', '신용 · 체크', '삼', 3),
  ('hyundai_card', '현대카드',   'card', '신용 · 체크', '현', 4),
  ('woori_card',   '우리카드',   'card', '신용 · 체크', '우', 5),
  ('hana_card',    '하나카드',   'card', '신용 · 체크', '하', 6),
  ('lotte_card',   '롯데카드',   'card', '신용 · 체크', '롯', 7),
  ('nh_card',      'NH농협카드', 'card', '신용 · 체크', 'N',  8),
  ('kakaopay',     '카카오페이', 'easy_pay', '머니', '카', 1);
-- shortcut: 간편결제 나머지 3곳·은행 6곳은 화면에 이름이 없어 비워 둠. 실제 제휴사가 정해지면 추가.
