-- 2026-12-21 : 제번이 따로 없는 수리용 금형 「기타_수리」 등록
--   기존 'ETC' 와 같은 모양 : 수주유형 수리 · 진행 · 개발유형 사내설계,사내조립 · 공정 1(A) · 수주일 없음
--   비고 「제번 없는 수리용 (기타)」
--   등록 순서 : jobs(제번) → sale_orders(수주등록) → sale_order_status_rows(수주현황, row_no 769)
-- 이 파일은 기록용이다 (등록은 이미 끝남). 아래 「되돌리기」 는 필요할 때만 실행한다.

-- 확인
select 'jobs' t, count(*) from public.jobs where job_no = '기타_수리'
union all select 'sale_orders', count(*) from public.sale_orders where job_no = '기타_수리'
union all select 'sale_order_status_rows', count(*) from public.sale_order_status_rows where job_no = '기타_수리';

-- 되돌리기 (이 제번으로 발주·공수가 생기기 전에만)
-- delete from public.sale_order_status_rows where job_no = '기타_수리';
-- delete from public.sale_orders where job_no = '기타_수리';
-- delete from public.jobs where job_no = '기타_수리';
