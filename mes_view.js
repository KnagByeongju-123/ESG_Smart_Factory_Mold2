/* IP mes - 화면 보기 방식 (v411~): 자동 / PC / 모바일
 * 모바일용 꾸밈은 <style data-mesm="(max-width:700px)" media="(max-width:700px)"> 처럼 따로 적는다.
 *   자동   : 적힌 폭 조건 그대로 (휴대폰이면 모바일, PC 면 PC)
 *   모바일 : 폭과 상관없이 항상 켠다
 *   PC     : 항상 끈다 (휴대폰에서는 메인 화면이 넓은 화면처럼 축소되어 보인다)
 * 고른 값은 이 기기(브라우저)에만 저장된다. */
(function(){
  var K='mes_view_mode';
  function mode(){try{var m=localStorage.getItem(K);return m==='pc'||m==='mobile'?m:'auto'}catch(e){return 'auto'}}
  function narrow(){try{return window.matchMedia('(max-width:700px)').matches}catch(e){return false}}
  function isMobile(){var m=mode();return m==='mobile'||(m==='auto'&&narrow())}
  function apply(){
    var m=mode();
    document.querySelectorAll('style[data-mesm]').forEach(function(s){
      s.media=m==='mobile'?'all':m==='pc'?'not all':s.getAttribute('data-mesm')});
    document.documentElement.classList.toggle('mes-m',isMobile());
    if(window.top===window){   /* 메인 화면: 휴대폰에서 PC 보기를 고르면 넓은 화면처럼 보이게 */
      var vp=document.querySelector('meta[name="viewport"]');
      if(vp)vp.setAttribute('content',m==='pc'&&Math.min(screen.width,screen.height)<800?'width=1280':'width=device-width,initial-scale=1');
    }
    try{window.dispatchEvent(new Event('mesview'))}catch(e){}
  }
  function set(m){
    try{if(m==='pc'||m==='mobile')localStorage.setItem(K,m);else localStorage.removeItem(K)}catch(e){}
    apply();
    for(var i=0;i<window.frames.length;i++){try{window.frames[i].MESVIEW&&window.frames[i].MESVIEW.apply()}catch(e){}}
  }
  /* ── v412: 공통 모바일 배치 ─ <script src="mes_view.js" data-base data-tap="#표 tr"> 로 부른 화면에만 적용
   *   data-base : 화면 공통 뼈대(.screen/.filters/.panes/.foot, 우클릭 창)를 세로로 길게·크게
   *   data-tap  : 모바일 보기에서 그 행을 한 번 누르면 우클릭과 같은 창이 열린다 (휴대폰에는 우클릭이 없다) */
  var SC=document.currentScript;
  if(SC&&SC.hasAttribute('data-base')){
    var st=document.createElement('style');st.setAttribute('data-mesm','(max-width:700px)');st.media='(max-width:700px)';
    st.textContent=[
    'html,body{height:auto!important;min-height:100%}body{overflow:auto!important;font-size:13px}',
    '.screen{height:auto!important;min-height:100%}',
    '.title{height:auto!important;padding:8px 10px 6px!important}.title h1{font-size:18px!important}.title small{display:none}',
    '.filters{display:grid!important;grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr)!important;padding:8px!important;gap:6px!important;align-items:center;height:auto!important}',
    '.filters>.label{font-size:12px;white-space:nowrap;margin:0!important}',
    '.filters>.field,.filters>.mescb{width:100%!important;min-width:0!important;max-width:none!important;height:38px!important;font-size:16px}',
    '.filters>* .field,.filters>.mescb input{width:100%!important;min-width:0!important;height:38px!important;font-size:16px}',
    '.filters>label{margin:0!important;font-size:14px;min-height:34px}.filters>label input{width:20px;height:20px}',
    '.filters>.btn{grid-column:span 2;height:38px!important;min-width:0!important;padding:0 4px;font-size:13px;white-space:nowrap}',
    '.filters>.hint,.filters>.ctxhint,.filters>.vftag,.filters>.note{grid-column:1/-1;white-space:normal!important;margin:0!important;font-size:12px;line-height:1.5;border-radius:8px}',
    '.filters>:not(.label):not(.field):not(.mescb):not(.btn):not(label){grid-column:1/-1;white-space:normal!important;min-width:0!important;margin:0!important}',
    /* 찾기 줄이 .frow 줄로 나뉜 화면(발주입고현황 등) */
    '.filters>.frow{display:flex!important;flex-wrap:wrap;gap:6px;align-items:center;height:auto!important}',
    '.frow>.label{flex:0 0 auto;font-size:12px;white-space:nowrap;margin:0!important}',
    '.frow>.field,.frow>.mescb{flex:1 1 34%;width:auto!important;min-width:0!important;height:38px!important;font-size:16px}.frow .mescb input,.frow .mescb .field{width:100%!important;min-width:0!important;height:38px!important;font-size:16px}',
    '.frow>.btn{flex:1 1 28%;height:38px!important}.frow .radios{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:14px}.frow .radios input{width:20px;height:20px;vertical-align:-4px}',
    /* v415: 입력 양식(이름표+입력칸 격자)은 한 줄에 한 쌍 — 공용 스크립트가 넣은 고정 폭을 푼다 */
    '.mes-grid-fit{grid-template-columns:auto minmax(0,1fr)!important;width:auto!important;min-width:0!important;gap:6px!important;height:auto!important}',
    '.mes-grid-fit>*{grid-column:auto!important;min-width:0!important;max-width:100%;height:auto;min-height:34px;flex-wrap:wrap!important;white-space:normal!important}',
    '.mes-grid-fit>.field,.mes-grid-fit>.mescb,.mes-grid-fit>input:not([type=checkbox]):not([type=radio]),.mes-grid-fit>select,.mes-grid-fit>textarea{width:100%!important;height:38px;font-size:16px}',
    '.mes-grid-fit>textarea{height:auto;min-height:70px}.mes-grid-fit .mescb input,.mes-grid-fit>* .field{max-width:100%;height:38px;font-size:16px}',
    '.mes-grid-fit>.lb,.mes-grid-fit>.label{font-size:12px;white-space:nowrap!important;width:auto!important}',
    /* 화면 본문이 좌우로 나뉜 곳은 위아래로 쌓는다 */
    '.screen>section:not(.filters):not(.panes):not(.filt),.screen>.body,.screen>.wrap,.screen>.main,.screen>.content{display:block!important;height:auto!important;min-height:0;overflow-x:auto!important;overflow-y:visible!important}',
    '.screen>section:not(.filters):not(.panes):not(.filt)>*,.screen>.body>*,.screen>.wrap>*,.screen>.main>*,.screen>.content>*{width:auto!important;min-width:0!important;max-width:100%!important;height:auto!important;margin-bottom:8px}',
    '.screen>section>* .mes-grid-fit,.screen>.body .mes-grid-fit{width:auto!important}',
    '.filt{flex-wrap:wrap!important;height:auto!important;padding:8px!important;gap:6px!important}.filt>*{min-width:0;max-width:100%}',
    '.filt .opts,.filt .fgrp,.filt [style*="nowrap"],.screen section [style*="nowrap"]{flex-wrap:wrap!important;white-space:normal!important;height:auto!important;max-width:100%}',
    '.filt .field,.filt .btn{height:38px}.filt input.field,.filt select.field{font-size:16px;max-width:100%}',
    '.mes-fit{max-width:100%!important;min-width:0!important}.screen section,.screen .panel{max-width:100%!important;min-width:0!important}.screen .panel{overflow-x:auto!important}',
    '.mes-ralign{text-align:left!important;justify-content:flex-start!important}.screen .caption,.screen .cap{flex-wrap:wrap!important;height:auto!important;min-height:30px}.screen .caption>*,.screen .cap>*{white-space:normal!important;min-width:0;max-width:100%}',
    '.filters.mes-grid-fit{grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr)!important}',
    /* v421: 찾기 줄이 격자 맞춤(mes-grid-fit)일 때도 단추는 두 칸, 안내문은 한 줄 전체 — 안 그러면 안내문이 이름 칸을 넓혀 입력칸이 0 폭이 된다(월간보고서) */
    '.filters.mes-grid-fit>.btn{grid-column:span 2!important;white-space:nowrap!important}',
    '.filters.mes-grid-fit>:not(.label):not(.lb):not(.field):not(.mescb):not(.btn):not(label):not(input):not(select){grid-column:1/-1!important}',
    /* v421: 날짜 범위(시작 ~ 끝) — 물결표는 숨기고 두 날짜 칸을 이름 옆 한 줄씩 넓게 (칸이 16px 로 찌그러지던 문제) */
    '.screen>.page-title{display:none!important}','.searchline select{min-width:96px}',   /* v421: 화면 이름이 위에 이미 있어 두 번 나오던 큰 제목 */
    '.mes-tilde{display:none!important}.filters>.mes-rng,.filters.mes-grid-fit>.mes-rng{grid-column:2/-1!important}',
    /* v421: 격자 맞춤이 걸린 .filt 줄의 단추·체크 이름표도 두 칸 */
    '.filt.mes-grid-fit>.btn,.filt.mes-grid-fit>label{grid-column:span 2!important;white-space:nowrap!important}',
    /* v453: 이름표가 줄 끝에 혼자 남고 입력칸만 다음 줄로 넘어가던 것 — 그 이름표 앞에서 줄을 바꾼다 (아래 fixOrphans 가 .mes-brk 를 끼워 넣음) */
    '.mes-brk{display:block!important;flex:0 0 100%!important;width:100%!important;height:0!important;min-height:0!important;margin:-3px 0!important;padding:0!important;border:0!important;grid-column:1/-1!important;overflow:hidden!important}',
    '.filt>.field,.filt>.mescb,.filt .opts>.field,.filt .opts>.mescb{flex:1 1 auto}.filt>.mescb input,.filt .opts>.mescb input{width:100%!important;min-width:0!important}',
    /* v421: 표 위 찾기 줄(.searchbar)의 [찾기][지우기] — 글자가 한 줄로 */
    '.searchbar{display:flex!important;gap:4px;align-items:center}.searchbar input{flex:1 1 auto;min-width:0;height:36px;font-size:16px}.searchbar button{flex:0 0 auto;white-space:nowrap;height:36px!important;padding:0 10px;font-size:13px}',
    /* v421: 바닥 단추 줄이 .bottom 인 화면 */
    '.screen>.bottom{height:auto!important;display:flex;flex-wrap:wrap!important;padding:6px 8px!important;gap:6px!important}.screen>.bottom .btn{flex:1 1 auto;white-space:nowrap;padding:0 10px;font-size:13px}.screen>.bottom .msg,.screen>.bottom .status{flex:1 1 100%;margin:0!important}.screen>.bottom .spacer{display:none}',
    '.screen>.footer{height:auto!important;flex-wrap:wrap!important;padding:6px 8px!important;gap:6px!important}.screen>.footer>*{margin-left:0!important;min-width:0;max-width:100%;white-space:normal!important;flex-wrap:wrap}',
    '.btn{height:38px;min-width:0}',
    '.gridbox{display:block!important;margin:8px!important;min-width:0!important;height:auto!important}.gridbox .tablewrap{max-height:56vh}',
    '.panes{display:block!important;height:auto!important;padding:8px 8px 0!important}',
    '.panes>.box,.panes>.pane{display:block!important;width:auto!important;height:auto!important;min-width:0!important;margin:0 0 8px!important}',
    '.box-title,.ph{height:auto!important;min-height:30px;flex-wrap:wrap;padding:4px 6px;font-size:13px}',
    '.tablewrap,.pb{max-height:44vh;overflow:auto!important;-webkit-overflow-scrolling:touch}',
    'th,td{height:36px;font-size:13px}td input[type=checkbox],th input[type=checkbox]{width:20px;height:20px}',
    '.searchbar{height:40px}.searchbar input{height:32px!important;font-size:16px}',
    '.midbar{flex-wrap:wrap;padding:6px 8px!important;justify-content:flex-start!important}.midbar .field{height:38px;font-size:16px;flex:1 1 40%}.midbar .btn{flex:1 1 28%}',
    '.reqbox{margin:0 8px 8px!important;min-height:0}.reqbox .tablewrap{max-height:44vh}',
    '.foot{height:auto!important;flex-wrap:wrap;padding:6px 8px!important;gap:6px!important}',
    '.foot .btn{flex:1 1 auto;padding:0 8px;white-space:nowrap;font-size:13px}.foot .msg,.foot #message{flex:1 1 100%;order:9;margin:2px 0 0!important;line-height:1.4;writing-mode:horizontal-tb}.foot .right{margin-left:0!important}',
    /* 우클릭 창(발주·입고·실적): 화면 폭에 맞추고 입력칸을 크게 */
    '#ctxPop,#oxPop,#sxPop,#hxPop{left:6px!important;right:6px!important;top:6px!important;bottom:auto!important;width:auto!important;max-width:none!important;max-height:calc(100% - 12px)!important;overflow:auto;font-size:13px}',
    '#ctxPop .ch,#oxPop .ch,#sxPop .ch,#hxPop .ch{height:40px;font-size:14px;position:sticky;top:0;z-index:2}',
    '#ctxPop .ch .x,#oxPop .ch .x,#sxPop .ch .x,#hxPop .ch .x{font-size:20px;padding:0 8px}',
    '#oxPop .g,#sxPop .g,#hxPop .g{grid-template-columns:72px minmax(0,1fr)!important}#oxPop .g .full,#sxPop .g .full,#hxPop .g .full,#oxPop .g .chk,#sxPop .g .chk,#hxPop .g .chk{grid-column:2/3!important}',
    '#oxPop .g input,#oxPop .g select,#sxPop .g input,#sxPop .g select,#hxPop .g input,#hxPop .g select,#oxPop .sel1,#sxPop .sel1,#hxPop .sel1{height:38px!important;font-size:16px}',
    '#oxPop .cf,#sxPop .cf,#hxPop .cf{position:sticky;bottom:0}#oxPop .cf .btn,#sxPop .cf .btn,#hxPop .cf .btn{height:40px!important;flex:1 1 40%;font-size:13px}',
    '#oxPop table,#sxPop table,#hxPop table{display:block;overflow-x:auto}'
    ].join('\n');
    if(SC.getAttribute('data-tap'))st.textContent+='\n.filters .hint,.filters .ctxhint,.filters .note,.sxhint,.oxhint{display:none!important}'+
      '\n.filters:after{content:"행을 한 번 누르면 PC의 우클릭 창(발주 · 입고 · 실적 등)이 열립니다";display:block;grid-column:1/-1;margin-top:2px;font-size:12px;color:#4a6b88}';
    (document.head||document.documentElement).appendChild(st);
  }
  var TAP=SC&&SC.getAttribute('data-tap');
  if(TAP)document.addEventListener('click',function(e){
    if(!isMobile()||!e.isTrusted&&!e.detail)return;var t=e.target;
    if(!t||!t.closest||t.closest('input,button,select,textarea,a,label,.dwgi'))return;
    if(!t.closest(TAP))return;var x=e.clientX,y=e.clientY;
    setTimeout(function(){var el=t.isConnected?t:document.elementFromPoint(x,y);if(!el||!el.closest||!el.closest(TAP))return;
      el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,view:window,clientX:x,clientY:y}))},30);
  });
  /* v421: 찾기 줄의 "날짜 ~ 날짜" 를 찾아 표시해 둔다 (꾸밈은 모바일 보기에서만 먹는다) */
  function markRanges(){var q=document.querySelectorAll('.filters>span,.frow>span');for(var i=0;i<q.length;i++){var e=q[i];if(e.className||e.textContent.trim()!=='~')continue;
    var a=e.previousElementSibling,b=e.nextElementSibling;if(!a||!b)continue;e.classList.add('mes-tilde');a.classList.add('mes-rng');b.classList.add('mes-rng')}}
  if(SC&&SC.hasAttribute('data-base')){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',markRanges);else markRanges()}
  /* v453: 휴대폰 보기 — 찾기 줄에서 이름표(관리제번·제번·품번 …)와 그 입력칸이 서로 다른 줄로 갈라지면,
   *   이름표 앞에 줄바꿈(.mes-brk)을 끼워 이름표와 입력칸이 항상 한 줄에 나란히 오게 한다.
   *   (관리제번 칸이 나중에 끼워지는 화면이 많아 화면마다 손보지 않고 여기서 한 번에 맞춘다. PC 보기에서는 모두 뺀다) */
  var ORPH_BUSY=false,ORPH_T=0;
  function fixOrphans(){
    if(!document.body)return;ORPH_BUSY=true;
    try{
      var old=document.querySelectorAll('.mes-brk');for(var i=0;i<old.length;i++)old[i].remove();
      if(!isMobile())return;
      var vis=function(e){if(!e||e.tagName==='DATALIST'||e.classList.contains('mes-brk')||e.classList.contains('mes-tilde'))return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0};
      var nextVis=function(e){e=e.nextElementSibling;while(e&&!vis(e))e=e.nextElementSibling;return e};
      var prevVis=function(e){e=e.previousElementSibling;while(e&&!vis(e))e=e.previousElementSibling;return e};
      var sameRow=function(a,b){var x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.bottom>y.top+2&&y.bottom>x.top+2};
      var boxes=document.querySelectorAll('.filters,.filt,.frow,.opts,.fgrp');
      for(var b=0;b<boxes.length;b++){var kids=[].slice.call(boxes[b].children);
        for(var k=0;k<kids.length;k++){var l=kids[k];
          if(l.tagName!=='SPAN'||!/(^|\s)(label|lb|lab)(\s|$)/.test(l.className)||!vis(l))continue;
          var f=nextVis(l);if(!f||sameRow(l,f))continue;            /* 이미 나란히 있으면 그대로 */
          var pv=prevVis(l);if(!pv||!sameRow(pv,l))continue;         /* 이름표가 줄 맨 앞이면 더 할 것이 없다 */
          var br=document.createElement('i');br.className='mes-brk';br.setAttribute('aria-hidden','true');boxes[b].insertBefore(br,l)}}
    }catch(e){}
    setTimeout(function(){ORPH_BUSY=false},0);
  }
  function orphLater(ms){clearTimeout(ORPH_T);ORPH_T=setTimeout(fixOrphans,ms||120)}
  function orphInit(){fixOrphans();[400,1200,2500,5000].forEach(function(t){setTimeout(fixOrphans,t)});
    try{new MutationObserver(function(ms){if(ORPH_BUSY)return;
      for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t&&t.closest&&t.closest('.filters,.filt,.frow,.opts,.fgrp')){orphLater(150);return}}
    }).observe(document.body,{childList:true,subtree:true})}catch(e){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',orphInit);else orphInit();
  window.addEventListener('resize',function(){orphLater(200)});
  window.MESVIEW={mode:mode,isMobile:isMobile,apply:apply,set:set,fixOrphans:fixOrphans};
  apply();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);
  window.addEventListener('storage',function(e){if(!e||e.key===K)apply()});
  window.addEventListener('resize',function(){document.documentElement.classList.toggle('mes-m',isMobile())});
})();
