/* mes_next.js (v486) — 「다음 할 일」 버튼이 열 화면을 정한다 (수주진척현황 · 제번 종합현황 · 3D 공장 보기 공용)
 *   진행 요약(job_progress_view)의 next_screen 에는 꺼 둔 메뉴(입고확정·가공계획등록)가 들어 있어, 그 일을 실제로 처리하는 화면으로 바꾼다.
 *   원재료·구매품은 요약에서 합쳐 세므로, 입고확정이 남은 품목을 따로 읽어 구매품만 남았으면 「구매품 발주」로 보낸다.
 *   MESNEXT.load(opt) : 남은 품목 읽기 (실패하면 종전처럼 원재료 발주)   ·   MESNEXT.of(r) : 열 화면 이름   — DB 는 읽기만 한다. */
(function(){
const MAP={'원재료 입고확정':'원재료 발주','외주가공 입고확정':'사내외가공 발주','가공계획등록':'사내외가공 발주'};
let mat=new Set(),pur=new Set();
async function load(opt){
 const m=new Set(),p=new Set(),q='select=job_no,category&category=in.'+encodeURIComponent('("원재료","구매품")')+'&or='+encodeURIComponent('(status.is.null,status.neq.입고확정)')+'&order=line_id&limit=1000&offset=';
 try{for(let i=0;i<60000;i+=1000){const a=await MESDB.table('order_lines').select(q+i,opt)||[];
   a.forEach(x=>(x.category==='구매품'?p:m).add(String(x.job_no)));if(a.length<1000)break}
  mat=m;pur=p}catch(e){mat=new Set();pur=new Set()}}
function of(r){const n=r&&r.next_screen||'',j=String(r&&r.job_no||'');
 if(n==='원재료 입고확정'&&pur.has(j)&&!mat.has(j))return '구매품 발주';                              /* 입고확정이 구매품만 남음 */
 if(n==='원재료 발주'&&Number(r.pl_pur)>0&&!(Number(r.pl_mat)>0))return '구매품 발주';                 /* PartList 가 구매품뿐인데 아직 발주 전 */
 return MAP[n]||n}
window.MESNEXT={load,of};
})();
