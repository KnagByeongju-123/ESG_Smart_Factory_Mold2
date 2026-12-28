/* mes_plguard.js — PartList 칸 밀림 검사 (v492, 원재료·구매품 등록 화면 공용)
 * 품번 칸을 빼고 복사했거나 칸이 밀린 표를 등록하지 못하게 막는다. 칸 "전체"가 치수·재질 모양일 때만 밀림으로 본다.
 *  rows(목록, kind)      : 등록 직전 확인 — 밀린 줄 설명 목록
 *  paste(읽은 결과, kind) : 붙여넣기·파일 불러오기 확인 — 품번 칸 없음, 품번 자리가 품명인 줄까지 본다
 *  stop(문제 목록)        : 문제가 있으면 알리고 true
 * kind: 'mat' 원재료 · 'pur' 구매품 */
(function(){
 const S=v=>String(v??'').trim();
 const DIM=/^[#ØøΦφ⌀]?\s*\d+(\.\d+)?\s*[*xX×]\s*[#ØøΦφ⌀]?\s*\d+(\.\d+)?\s*([*xX×].*)?$/;
 const MAT=/^(STD|SKD|SKH|SKS|SK|SS|SM|SCM|SB|SUS|SUJ|STS|SNCM|FCD?|GC|DC|HPM|NAK|KP)-?\d{1,4}[A-Z]{0,2}(-[A-Z0-9]+)?$/i;
 const NUM=/^\d+(\.\d+)?$/;
 const PNO=s=>!!s&&s.length<=30&&/\d/.test(s)&&!/\s/.test(s)&&!/^[*※#•·\-–—]/.test(s);
 function why(r,kind){
  const p=S(r.part_no),n=S(r.part_name),m=S(r.material);
  if(!PNO(p))return `금형번호 칸에 「${p||'빈칸'}」`;
  if(DIM.test(p)||NUM.test(p)||MAT.test(p))return `금형번호 칸에 「${p}」`;
  if(DIM.test(n)||MAT.test(n)||NUM.test(n))return `품명 칸에 「${n}」`;
  if(kind==='pur'&&DIM.test(S(r.type)))return `형식 칸에 「${S(r.type)}」`;
  if(kind==='mat'){
   if(DIM.test(m)||NUM.test(m))return `재질 칸에 「${m}」`;
   if(MAT.test(S(r.spec)))return `규격 칸에 「${S(r.spec)}」`;
   if(Number(r.thickness_dia)>5000)return `두께 칸에 「${r.thickness_dia}」`;
   if(NUM.test(S(r.shape)))return `형태 칸에 「${S(r.shape)}」`;
  }
  return '';
 }
 const rows=(list,kind)=>(list||[]).map((r,i)=>{const w=why(r,kind);return w?`${i+1}번째 줄(${S(r.part_no)}) — ${w}`:''}).filter(Boolean);
 /* 부품 줄처럼 생겼는데(칸 3개 이상 + 치수나 재질 칸) 품번 자리가 품번이 아닌 줄 */
 const partLike=(r,pc)=>{const c=(r||[]).map(S).filter(Boolean);return c.length>=3&&!/^[*※•]/.test(S(r[pc??0]))&&c.some(x=>DIM.test(x)||MAT.test(x))};
 function paste(o,kind){
  const {g,idx,head,start}=o,list=o.rows||[],out=[];
  if(!g||!g.length)return out;
  const body=g.slice(start??head+1).filter(r=>r.some(c=>S(c)));
  if(!body.length)return out;
  if(idx.part_no==null)return ['제목 줄에 「금형번호(품번)」 칸이 없습니다.'];
  const lost=body.filter(r=>{const p=S(r[idx.part_no]);return p&&!PNO(p)&&!/^예\s*\)/.test(p)&&partLike(r,idx.part_no)});
  if(lost.length)out.push(`금형번호 자리에 품명 같은 글자가 있는 줄 ${lost.length}개 — 예) 「${S(lost[0][idx.part_no])}」`);
  else if(!list.length&&body.length>1&&body.every(r=>!PNO(S(r[idx.part_no])))&&!body.every(r=>/^예\s*\)/.test(S(r[idx.part_no]))))out.push('금형번호(품번)로 읽을 수 있는 줄이 없습니다.');
  out.push(...rows(list,kind));
  if(head<0&&list.length&&list.every(r=>r.qty==null))out.push('수량을 읽은 줄이 하나도 없습니다 — 칸이 밀렸을 수 있습니다.');
  return out;
 }
 const HELP='엑셀에서 금형번호(품번) 칸부터 수량 칸까지, 제목 줄도 함께 복사해 다시 넣어 주세요.';
 function stop(ps){
  if(!ps||!ps.length)return false;
  alert('칸이 밀린 것 같아 넣지 않았습니다.\n\n'+ps.slice(0,5).map(x=>'· '+x).join('\n')+(ps.length>5?`\n· … 외 ${ps.length-5}건`:'')+'\n\n'+HELP);
  return true;
 }
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const html=ps=>ps&&ps.length?`<br><b style="color:#b3261e">⛔ 칸이 밀린 것 같습니다 — 등록할 수 없습니다</b><br><span style="color:#b3261e">${ps.slice(0,3).map(esc).join('<br>')}${ps.length>3?`<br>… 외 ${ps.length-3}건`:''}</span><br>${HELP}`:'';
 window.MESPLGUARD={rows,paste,stop,html,partLike};
})();
