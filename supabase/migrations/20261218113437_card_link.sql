-- 카드 연동 (CODEF)
alter table public.institutions add column codef_code text;   -- CODEF 기관 코드. 있으면 연동 가능
alter table public.payment_methods add column connected_id text; -- CODEF 연결 식별자. 직접 등록한 수단은 null
create unique index payment_methods_linked_idx on public.payment_methods (user_id, institution_id, product_name) where connected_id is not null;

update public.institutions i set codef_code = v.code
from (values ('kb_card', '0301'), ('hyundai_card', '0302'), ('samsung_card', '0303'), ('nh_card', '0304'),
             ('shinhan_card', '0306'), ('woori_card', '0309'), ('lotte_card', '0311'), ('hana_card', '0313')) as v (id, code)
where i.id = v.id;
