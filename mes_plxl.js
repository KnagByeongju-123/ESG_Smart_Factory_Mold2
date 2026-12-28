/* mes_plxl.js — PartList 엑셀파일 읽기 (화면에 끌어다 놓기)
 *  ① 표준 양식(제목행: 금형번호·품명·재질·규격·두께·수량 …)은 제목행부터 그대로 넘긴다. 취소선 그은 행은 뺀다.
 *  ② PART LIST 양식(원재료PL · 구매품PL)은 표준 열로 바꾼다.
 *  원재료 양식 : 제번 / 순번 · 품번 · 재질 · 수량 · 완성치수(두께·가로·세로 3칸) · 첨부 · 비고
 *  구매품 양식 : 제번 / 순번 · 품번 · Type · 수량 · 규격 · 첨부(제조사 또는 "도면") · 비고
 *  → 원재료 : 금형번호 · 품명 · 재질 · 형태(사각, Φ 가 있으면 환봉) · 규격(두께*가로*세로) · 두께 · 수량 · 비고
 *  → 구매품 : 금형번호 · 품명 · 형식 · 규격 · 수량 · MAKER · 비고   ("도면" 은 비고 「도면 참조」)
 *  norm() 은 PART LIST 양식이 아니면 null 을 돌려준다. */
(function(){
 const T=v=>String(v??'').replace(/[\t\r\n]+/g,' ').replace(/\s{2,}/g,' ').trim();
 const at=(r,re)=>r.findIndex(c=>re.test(T(c)));
 /* 표준 양식의 제목 이름 — 제목행(금형번호 + 수량·재질)을 찾는다. 재질 칸이 있으면 원재료, 형식·MAKER 칸이 있으면 구매품 */
 const PN=/^(금\s*형\s*번\s*호|품\s*번|부품\s*번호|품목\s*번호|part\s*(no|number|code)\.?|p\/?no\.?|item\s*no\.?)$/i,
  QTY=/^(수\s*량|q'?\s*ty\.?|quantity|ea|pcs)$/i,MAT=/^(재\s*질|소\s*재|material|mat'?l?)$/i,PUR=/^(형\s*식|type|maker|제\s*조\s*사|메이커)$/i;
 function head(grid){
  for(let i=0;i<Math.min(grid.length,25);i++){
   const r=grid[i]||[],pn=at(r,/^품\s*번$/),qty=at(r,/^수\s*량$/);
   if(pn<0||qty<0||at(r,/^품\s*명$/)>=0)continue;
   const att=at(r,/^첨\s*부$/),rem=at(r,/^비\s*고$/);
   const mat=at(r,/^재\s*질$/),dim=at(r,/^완\s*성\s*치\s*수$/);
   if(mat>=0&&dim>=0){let e=dim+1;while(e<dim+3&&!T(r[e]))e++;return {i,kind:'mat',pn,qty,att,rem,mat,dim,dimN:e-dim}}
   const type=at(r,/^type$/i),spec=at(r,/^규\s*격$/);
   if(type>=0&&spec>=0&&att>=0)return {i,kind:'pur',pn,qty,att,rem,type,spec};
  }
  return null;
 }
 /* 양식 위쪽 「제번」 칸 오른쪽 값. C26086A-A002 처럼 뒤에 붙은 표기는 떼고 제번(C26086A)만 쓴다 */
 function job(grid){
  for(let i=0;i<Math.min(grid.length,12);i++){const r=grid[i]||[];
   for(let j=0;j<r.length;j++)if(/^((관\s*리\s*)?제\s*번|job\s*no\.?)$/i.test(T(r[j]))){
    for(let k=j+1;k<r.length;k++){const v=T(r[k]).replace(/\s+/g,'').toUpperCase();
     if(v){const m=v.match(/^([A-Z]\d{5}[A-Z])(?=[-_]|$)/);return m?m[1]:v}}}}
  return '';
 }
 function norm(grid){
  const h=head(grid);if(!h)return null;
  const rows=[],g=(r,c)=>c<0?'':T(r[c]);
  const b=body(grid.slice(h.i+1),h.pn,at(grid[h.i],SEQ));
  for(const r of b.out){
   const pn=g(r,h.pn);
   const att=g(r,h.att),rem=g(r,h.rem);
   if(h.kind==='mat'){
    /* v492: 완성치수는 다음 제목 앞까지만 읽는다 — 한 칸에 25*540*620 으로 적은 양식에서 옆의 수량까지 치수에 붙던 것 */
    const d=[0,1,2].map(k=>k<h.dimN?g(r,h.dim+k):'');
    const sp=d.filter(Boolean).join('*');
    rows.push([pn,'',g(r,h.mat),/[Øø\u00d8φΦ]/.test(sp)?'환봉':'사각',sp,/\d\s*[*xX×]\s*\D?\d/.test(d[0])?'':d[0],g(r,h.qty),[rem,att].filter(Boolean).join(' ')]);
   }else{
    const sp=g(r,h.spec),dw=/^도\s*면$/.test(att);
    let mk=dw?'':att;if(!mk){const m=sp.match(/\(([A-Za-z가-힣][A-Za-z가-힣 .&-]*)\)\s*$/);if(m)mk=m[1].trim()}
    rows.push([pn,'',g(r,h.type),sp,g(r,h.qty),mk,[rem,dw?'도면 참조':''].filter(Boolean).join(' ')]);
   }
  }
  return {kind:h.kind,job:job(grid),rows:rows.length,skip:b.skip,
   grid:[h.kind==='mat'?['금형번호','품명','재질','형태','규격','두께','수량','비고']:['금형번호','품명','형식','규격','수량','MAKER','비고'],...rows]};
 }
 /* 자료 행만 남긴다 — 중간의 소제목·반복 제목행·합계 줄·품번 없는 줄은 뺀다 (skip = 뺀 줄 수) */
 const SEQ=/^(순\s*번|no\.?|번\s*호|#)$/i,SUM=/^(합\s*계|소\s*계|총\s*계|계|total|sub\s*-?total)$/i;
 function body(rows,pn,seq){
  const out=[];let skip=0;
  for(const x of rows){const r=x||[],v=T(r[pn]),n=r.filter((c,j)=>j!==pn&&j!==seq&&T(c)).length;
   if(!v&&!n)continue;
   if(!v||!n||PN.test(v)||SUM.test(v)){skip++;continue}
   out.push(r)}
  return {out,skip};
 }
 function std(grid){
  for(let i=0;i<Math.min(grid.length,25);i++){
   const r=grid[i]||[],pn=at(r,PN);if(pn<0)continue;
   const mat=at(r,MAT);if(at(r,QTY)<0&&mat<0)continue;
   const b=body(grid.slice(i+1),pn,at(r,SEQ));
   return {kind:mat>=0?'mat':at(r,PUR)>=0?'pur':'',job:job(grid),rows:b.out.length,skip:b.skip,grid:[r,...b.out]};
  }
  return null;
 }
 const kindOf=grid=>{const r=norm(grid)||std(grid);return r?r.kind:''};
 /* 양식에 제번이 비어 있을 때 — 파일 이름에 제번(C26172A)이 온전히 있으면 그것을 쓰고, 앞부분(C26086)만 있으면 확인용으로만 쓴다 */
 const UP=n=>String(n||'').toUpperCase();
 function jobOfName(n){const m=UP(n).match(/(?:^|[^A-Z0-9])([A-Z]\d{5}[A-Z])(?![A-Z0-9])/);return m?m[1]:''}
 function baseOfName(n){const m=UP(n).match(/(?:^|[^A-Z0-9])([A-Z]\d{5})/);return m?m[1]:''}
 const libs={};
 function lib(src,test){if(test())return Promise.resolve();
  return libs[src]=libs[src]||new Promise((ok,ng)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ok();
   s.onerror=()=>{delete libs[src];ng(new Error('엑셀 읽기 모듈을 불러오지 못했습니다 (인터넷 연결 확인)'))};document.head.appendChild(s)})}
 const sheetjs=()=>lib('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',()=>!!window.XLSX);
 const exceljs=()=>lib('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',()=>!!window.ExcelJS);
 const ymd=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);   /* 엑셀 날짜 칸 → 그 날짜 그대로 */
 function cText(c){
  let v=c.value;if(v==null)return '';
  if(typeof v==='object'){
   if(v instanceof Date)return ymd(v);
   if(v.richText)return T(v.richText.map(x=>x.text).join(''));
   if('result' in v||'formula' in v||'sharedFormula' in v){const r=v.result;if(r==null)return '';if(r instanceof Date)return ymd(r);if(typeof r==='object')return r.error?'':T(r.text||'');return T(r)}
   if(v.text!=null)return T(v.text&&v.text.richText?v.text.richText.map(x=>x.text).join(''):v.text);
   if(v.error)return '';
  }
  return T(c.text!=null&&typeof v!=='number'?c.text:v);
 }
 function cStrike(c){try{
  const v=c.value;
  if(v&&v.richText&&v.richText.length){const rs=v.richText.filter(x=>String(x.text||'').trim());if(rs.length&&rs.every(x=>x.font&&x.font.strike))return true}
  return !!(c.font&&c.font.strike)&&cText(c)!=='';
 }catch(e){return false}}
 /* 파일 → 시트별 표. .xlsx·.xlsm 은 취소선(앞 3칸) 그은 행을 빼고 struck 에 적는다 */
 async function sheets(file){
  const buf=await file.arrayBuffer(),out=[];
  if(/\.(xlsx|xlsm)$/i.test(file.name||'')){
   try{
    await exceljs();const wb=new ExcelJS.Workbook();await wb.xlsx.load(buf);
    wb.eachSheet(ws=>{
     if(ws.state&&ws.state!=='visible')return;
     const grid=[],struck=[];
     ws.eachRow({includeEmpty:true},row=>{
      const a=[];let st=false;
      row.eachCell({includeEmpty:true},(c,cn)=>{
       const slave=c.isMerged&&c.master&&c.master.address!==c.address;
       a[cn-1]=slave?'':cText(c);if(!slave&&cn<=3&&cStrike(c))st=true;
      });
      for(let i=0;i<a.length;i++)if(a[i]==null)a[i]='';
      if(!a.some(x=>x))return;
      if(st){struck.push(a.filter(Boolean).slice(0,2).join(' '));return}
      grid.push(a);
     });
     out.push({name:ws.name,grid,struck});
    });
    if(out.length)return out;
   }catch(e){out.length=0}
  }
  await sheetjs();
  const wb=XLSX.read(buf,{type:'array'});
  wb.SheetNames.forEach(n=>out.push({name:n,struck:[],
   grid:XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:'',blankrows:false}).map(r=>r.map(T)).filter(r=>r.some(x=>x))}));
  return out;
 }
 /* 엑셀파일 → {kind('mat'|'pur'|''), job, rows, grid, struck, sheet, nameBase}. want('mat'|'pur') 종류의 시트를 먼저 고른다.
    제목행이 없으면 첫 시트를 그대로 넘긴다(화면이 열 순서로 읽는다). 빈 파일이면 null */
 async function read(file,want){
  const ss=(await sheets(file)).filter(s=>s.grid.length);if(!ss.length)return null;
  const rs=ss.map(s=>{const r=norm(s.grid)||std(s.grid);return r?{...r,sheet:s.name,struck:s.struck}:null});
  let r=rs.find(x=>x&&x.kind===want)||rs.find(x=>x&&!x.kind)||rs.find(Boolean);
  if(!r){const s=ss[0];r={kind:'',job:job(s.grid),rows:s.grid.length,grid:s.grid,sheet:s.name,struck:s.struck}}
  if(!r.job)r.job=jobOfName(file.name);
  return {...r,nameBase:baseOfName(file.name)};
 }
 /* v459: 파일의 모든 시트를 종류(mat=원자재 · pur=표준품 · ''=모름)와 함께 돌려준다 — 화면에서 시트를 골라 넣을 수 있게 */
 /* 시트 종류 어림 — 제목이 「형식(TYPE)」「수량(Q'TY)」처럼 괄호가 붙어 std() 가 못 알아본 표, 또는 시트 이름(원자재·표준품)으로 */
 function guess(grid,name){
  for(let i=0;i<Math.min((grid||[]).length,25);i++){const t=(grid[i]||[]).map(T).filter(Boolean);
   if(!t.some(c=>/금\s*형\s*번\s*호|품\s*번|부품\s*번호|part\s*(no|number|code)|p\/?no|item\s*no/i.test(c)))continue;
   if(t.some(c=>/재\s*질|소\s*재|material/i.test(c)))return 'mat';
   if(t.some(c=>/형\s*식|type|maker|제\s*조\s*사|메이커/i.test(c)))return 'pur';}
  const n=String(name||'');
  if(/원\s*자\s*재|원\s*재\s*료|소\s*재|raw/i.test(n))return 'mat';
  if(/표\s*준\s*품|구\s*매\s*품|std|standard|purchase/i.test(n))return 'pur';
  return '';
 }
 async function all(file){
  const ss=(await sheets(file)).filter(s=>s.grid.length);
  return ss.map(s=>{const r=norm(s.grid)||std(s.grid);const o=r?{...r}:{kind:'',job:job(s.grid),rows:s.grid.length,grid:s.grid};
   return {...o,kind:o.kind||guess(s.grid,s.name),sheet:s.name,struck:s.struck,job:o.job||jobOfName(file.name),nameBase:baseOfName(file.name)}});
 }
 const tsv=g=>g.map(r=>r.map(c=>T(c)).join('\t')).join('\n');
 window.MESPLXL={norm,std,kindOf,read,all,guess,job,tsv,jobOfName,baseOfName};
})();
