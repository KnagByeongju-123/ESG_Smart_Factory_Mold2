const {chromium}=require('playwright');
/* 화면 찍기 도구 — ESG Smart Factory 소개영상
 * 사용: PIN=xxxx NAMES=<이름표.json> OUT=<폴더> [MOBILE=1] node capture.js 01_홈 <이름>=<주소> …
 *  - 이름표.json: [["실제","가상"],…] (저장소에 올리지 않음)
 *  - 회사 이름·로고·DITECH·실제 주소를 지우고 이름표대로 바꾼 뒤 찍음 → OUT/<이름>.png, OUT/txt/<이름>.txt
 *  - 찍은 뒤 남은 실제 이름이 있으면 BRAND: 로 알려 줌
 */
const MOB=!!process.env.MOBILE;const O=(process.env.OUT||'shots').replace(/\/?$/,'/');require('fs').mkdirSync(O+'txt',{recursive:true});
const B='https://knagbyeongju-123.github.io/smtec_main2/';
const K='https://kimsanggi85-del.github.io/', T='https://0528ohm-ui.github.io/TaeJin_ESG/';
const ALL={
 '02_생산현황':B+'mes_work.html','03a_생산일보':'https://kimsanggi85-del.github.io/Daily-Production-Report/','03b_OEE':B+'oee.html',
 '04_트윈팩토리':B+'twin_factory.html','05a_외관검사':B+'defect.html','05b_실시간공정능력':B+'spc_live.html','05c_SPC':B+'spc.html',
 '06_KPI':K+'ESG_KIP-Team-process/','07_SQ증빙맵':B+'sq_evidence.html','08_IATF':K+'TJ-IATF16949_Original/',
 '09a_일상점검종합':B+'check_dashboard.html','09b_금형일상점검':B+'P_mold_check.html','09c_온습도':T+'env_monitor.html',
 '10a_설비정기점검':K+'p_time-check/PM_checksheet.html','10b_검교정':K+'calibration/index.html','10c_5대표준류':B+'std_check.html',
 '11a_공정점검':B+'line_patrol.html','11b_4M':K+'4M_initial_flow_alarm-/',
 '12a_수입검사':B+'material_IQC.html','12b_출하SBC':B+'shipment_raceway.html','12c_식별표':B+'final_tag.html',
 '13a_치수추이':B+'QC_dim.html','13b_특별불량':K+'Special_Defect/special_defect_report.html',
 '14a_금형위치':K+'mold_location/','14b_예비품':B+'mask.html',
 '15a_주간회의':B+'weekly_report.html','15b_개선과제':B+'improvement_tasks.html','15c_안전보건':B+'safety_voice.html?pg=idash',
 '16_게시판':B+'board.html','12d_소재':B+'material_upload.html','12e_잔량':B+'QC_inventory.html','14c_금형부품':B+'mold_parts.html','14d_금형제작':'https://knagbyeongju-123.github.io/ESG_Smart_Factory_Mold2/','14e_금형QR':K+'mold_qr/','16b_전자열람':B+'doc_review.html','16c_마스터':B+'master_manage.html','03c_재가동':B+'restart_history.html','09d_공정흐름':B+'process_flow_check.html','03d_재고현황':'https://kimsanggi85-del.github.io/stock_ledger/','05d_치수검사':T+'qc_process_input.html','05e_평면도':B+'warp_measure.html','05f_검사기검사':T+'QC_machine_daily_report.html','05g_교육관리':K+'-Training-/','09e_취약시간':B+'weak_time.html','09f_월말결재':B+'approval_report.html','09g_생산설비':B+'P_machine_check.html','09h_측정기':T+'qc_measure_00_dashboard.html','09i_검사기':B+'QC_machine_check.html','09j_세척기':B+'wash_machine_check.html','09k_현장조도':T+'illuminance_report.html','09l_출하공정':B+'shipping_check.html','09m_로드모니터':B+'load_monitor_check.html','10d_숙련도':K+'skill_eval/','10e_금형정기':K+'mold_periodic_inspection/','10f_3정5S':K+'patrol_5s/','11c_안전점검':B+'safety_check.html','12f_소재오류':B+'material_error_admin.html','12g_출하씰':B+'request_outgoing.html','12h_출하일반':B+'shipment_general.html','12i_성적서':T+'qc_report_excel.html','12j_공정능력DL':T+'qc_cpk_excel.html','12k_레이스웨이':'https://knagbyeongju-123.github.io/raceway/','13c_유출불량':K+'quality_effectiveness/','14f_세팅표준':K+'press_setting/','15d_개선보고':B+'improvement_report.html','17a_회의록':B+'meeting.html','17b_화상회의':B+'videomeeting.html','18a_백업':B+'backup_supabase_archive.html','18b_QR생성':B+'mes_qr_generator.html','18c_QR심플':B+'qr_shortcut.html','18d_일정':B+'schedule.html','18e_차량':B+'cardcar.html','18f_근무':B+'leave_request_백업_연차.html','18g_부품발주':B+'purchase_order.html','18h_공구':B+'tool_rent.html','18i_작도기':'https://knagbyeongju-123.github.io/draw_tool/draw_tool3.html','18j_수동일보':B+'stop_time_counter.html','18k_엘리베이트':B+'el_call.html','19a_접속핀':B+'admin_pin.html'};
const only=process.argv.slice(2);
const PAIRS=JSON.parse(require('fs').readFileSync(process.env.NAMES,'utf8'));
const CLEAN=(PAIRS)=>{ const R=t=>{for(const [a,b] of PAIRS){if(t.includes(a))t=t.split(a).join(b)}return t}; try{
  const s=document.getElementById('nobrand')||document.createElement('style');s.id='nobrand';
  s.textContent='img[src*="logo" i],img[alt*="태진"]{visibility:hidden!important}';document.head&&document.head.appendChild(s);
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){let t=n.nodeValue;let r=R(t);if(/^\s*https?:\/\/\S+\s*$/.test(r))r='';if(r!==t){n.nodeValue=r;t=r;}if(/태진|TAEJIN|Taejin|TJ|DITECH|다이텍/i.test(t)){
    n.nodeValue=t.replace(/\(주\)\s*태진다이텍|태진다이텍|태진 다이텍|태진|TAEJIN|Taejin/gi,'').replace(/TJ-IATF/g,'IATF').replace(/\s*·?\s*DITECH\s*·?/gi,' ').replace(/다이텍/g,'').replace(/TJ(?=[A-Z0-9-])/g,'').replace(/\bTJ\b/g,'');}}
  document.querySelectorAll('input,textarea').forEach(e=>{if(/태진/.test(e.value))e.value=e.value.replace(/태진다이텍|태진/g,'')});document.querySelectorAll('input,textarea').forEach(e=>{const r=R(e.value);if(r!==e.value)e.value=r});document.querySelectorAll('[title]').forEach(e=>{e.title=R(e.title)});
 }catch(e){} };
(async()=>{const b=await chromium.launch();const {devices}=require('playwright');const ctx=await b.newContext(MOB?devices['iPhone 13']:{viewport:{width:1920,height:1080}});
const p=await ctx.newPage();
await p.goto(B+'index.html');await p.waitForTimeout(3500);
for(const k of process.env.PIN){await p.keyboard.press(k);await p.waitForTimeout(150);}
await p.waitForTimeout(5000);
const shoot=async(name)=>{for(const f of p.frames()){try{await f.evaluate(CLEAN,PAIRS)}catch(e){}}
  await p.evaluate(()=>{const a=document.getElementById('pcAv');if(a)a.textContent='관'});
  await p.waitForTimeout(300);if(MOB){for(const f of p.frames()){try{await f.evaluate(CLEAN,PAIRS)}catch(e){}}}await p.screenshot({path:O+name+'.png'});
  let bad=[];for(const f of p.frames()){try{const t=await f.evaluate(()=>document.body.innerText);bad.push(...(t.match(new RegExp('.{0,8}('+['태진','DITECH','다이텍'].concat(PAIRS.map(x=>x[0]).filter(x=>x.length>=3)).join('|')+').{0,8}','g'))||[]))}catch(e){}}
  console.log(name,bad.length?'BRAND:'+bad.slice(0,3).join('|'):'ok');
  let all='';for(const f of p.frames().slice(-1)){try{all+='\n### '+f.url()+'\n'+await f.evaluate(()=>document.body.innerText)}catch(e){}}
  require('fs').writeFileSync(O+'txt/'+name+'.txt',all);};

for(const a of only){if(a.includes('=')){const j=a.indexOf('=');ALL[a.slice(0,j)]=a.slice(j+1);}}
const sel=only.map(a=>a.split('=')[0]);
if(!sel.length||sel.includes('01_홈'))await shoot('01_홈');
let i=0;for(const [name,href] of Object.entries(ALL)){ if(sel.length&&!sel.includes(name))continue;
  if(MOB){await p.goto(href);}else{await p.evaluate(([id,l,h])=>pcOpenExt(id,'▣',l,h),['v'+(i++),name.slice(4),href]);}
  await p.waitForTimeout(9000);await shoot(name);}
await b.close();})();
