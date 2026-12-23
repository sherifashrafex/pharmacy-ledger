#!/usr/bin/env python3
"""حارس تنسيق دائم لكل صفحات «دفتر الصيدلية» وتبويباته ونوافذه وقوائمه.

الاستخدام:
  python3 tests/layout-guard-test.py after          # الفحص الكامل (المعتاد قبل أي نشر)
  python3 tests/layout-guard-test.py before         # لقطات/قياسات قبل إصلاح
  python3 tests/layout-guard-test.py inject home,sum,close
      # عيب مقصود في نسخة تجريبية: لازم يفشل، لإثبات إن الحارس بيلقط العيب

بيفحص كمبيوتر 1440 وموبايل 390، نهاري وليلي، بخط Shamel فعليًا وبيانات
تجريبية صعبة (أسماء وملاحظات طويلة، مبالغ كبيرة، حسابات كتير، وضع
«كل التفاصيل»). بيفشل لو فيه: تجاوز أفقي، كلام خارج الشاشة أو خارج
صندوقه، قص غير مقصود، جدول بيتمرر أفقيًا، تداخل أو كروت لازقة بلا
مسافة، صناديق متداخلة، تبويب نشط خارج مكانه، كروت إحصائيات غير
متساوية في الصف، قائمة مفتوحة خارج الشاشة، أو PDF بره كشف الحساب.
يبني الصفحة في الذاكرة من المصدر الحالي، ولا يلمس dist أو build.json
أو بيانات حقيقية. اللقطات في shots-layout-guard/."""
import concurrent.futures, importlib.util, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
PHASE = sys.argv[1] if len(sys.argv) > 1 else 'after'
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
OUT = ROOT / 'shots-layout-guard'; OUT.mkdir(exist_ok=True)
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text()
FONT = (ROOT / 'ui' / 'assets' / 'ShamelSans.ttf').resolve()
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 function dm(mo,day){var t=wd();t.setDate(1);t.setMonth(t.getMonth()-mo);t.setDate(Math.min(day||10,28));
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var longName='شركة النيل الكبرى لتوزيع الأدوية والمستلزمات الطبية والصيدلانية بالجملة والقطاعي فرع القاهرة الكبرى';
 var longNote='ملاحظة طويلة جدًا للمراجعة مع الحسابات قبل نهاية الشهر: تم الاتفاق على تأجيل جزء من المبلغ ومراجعة الفواتير المكررة والمرتجعات غير المسجلة مع مندوب الشركة في الزيارة القادمة، ولا يتم السداد إلا بعد اعتماد كشف الحساب كاملًا.';
 var accounts=[];
 for(var i=0;i<14;i++){
  var oth=i>=10, big=(i%3===0);
  var a={id:'a'+i,name:(i===0?longName:(oth?'حساب مستلزمات ومصروفات تشغيل طويل الاسم رقم ':'مورد أدوية ومستحضرات تجميل وعناية شخصية رقم ')+(i+1)),
   term:i%4===0?14:(i%3)+1,phone:'01001234567',rep:'مندوب الشركة الطويل الاسم للمراجعة والمتابعة',memo:longNote,tx:[]};
  if(oth)a.kind='oth';
  if(i===1)a.invToday=1;
  if(i===2)a.debtLimit=1000;
  a.tx.push({id:'a'+i+'o',ts:1,type:'open',no:'OPEN-'+i,date:dm(7,3),amount:big?-1234567.89:987654.32,note:longNote});
  for(var mo=6;mo>=0;mo--){
   a.tx.push({id:'a'+i+'i'+mo,ts:10+mo,type:'inv',no:'INV-2026-'+i+'-'+mo+'-987654321',date:dm(mo,8),amount:big?12345678.90:765432.10,note:mo===0?longNote:''});
   a.tx.push({id:'a'+i+'r'+mo,ts:20+mo,type:'ret',no:'RET-2026-'+i+'-'+mo+'-123456789',date:dm(mo,12),amount:big?123456.78:12345.67,note:''});
   a.tx.push({id:'a'+i+'p'+mo,ts:30+mo,type:'pay',no:'PAY-2026-'+i+'-'+mo,date:dm(mo,15),amount:big?9876543.21:543210.98,note:mo===0?longNote:'',pm:mo%2?'trf':''});
  }
  a.tx.push({id:'a'+i+'di',ts:90,type:'inv',no:'DAY-INV-'+i,date:oth||i===1?d(0):d(1),amount:big?123456789.12:1234567.89,note:longNote});
  a.tx.push({id:'a'+i+'dr',ts:91,type:'ret',no:'DAY-RET-'+i,date:oth?d(0):d(1),amount:big?1234567.89:12345.67,note:longNote});
  a.tx.push({id:'a'+i+'dp',ts:92,type:'pay',no:'DAY-PAY-'+i,date:d(0),amount:big?98765432.10:987654.32,note:longNote,pm:i%2?'trf':''});
  if(i<3){
   a.tx.push({id:'a'+i+'so',ts:93,type:'open',no:'',date:d(0),amount:555555.55,note:longNote});
   a.tx.push({id:'a'+i+'si',ts:94,type:'inv',no:'SETTLE-'+i,date:d(0),amount:777777.77,note:longNote});
  }
  accounts.push(a);
 }
 accounts[0].tx.push({id:'dup1',ts:95,type:'inv',no:'204213',date:d(20),amount:111111.11,note:longNote});
 accounts[0].tx.push({id:'dup2',ts:96,type:'inv',no:'204213',date:d(19),amount:222222.22,note:longNote});
 var db={sel:null,grace:7,pname:'صيدلية الشفاء الكبرى لخدمات الدواء والمستلزمات الطبية على مدار الساعة',
  settings:{dayStart:'02:00',dayEntryCheck:'00:00'},accounts:accounts,
  trash:[{id:'tr1',k:'tx',ts:Date.now()-3600000,aid:'a0',an:longName,
   tx:{id:'trx1',ts:1,type:'inv',no:'204213',date:d(1),amount:1234567.89,note:longNote}}],
  del:[],log:[{ts:Date.now()-3600000,act:'حذف حركة',who:'مدير الحسابات التجريبي باسم طويل',detail:longName+' — '+longNote}],
  audit:[{id:'au1',ts:Date.now()-3600000,act:'حذف حركة',u:'مدير الحسابات التجريبي باسم طويل للمراجعة',acc:longName,
   before:{type:'inv',no:'204213',amount:1234567.89,date:d(1)},after:null,reason:'',sensitive:true}],
  dayCloses:[{id:'close-'+d(0),day:d(0),status:'closed',closedBy:'مدير الحسابات التجريبي باسم طويل للمراجعة',
   closedAt:Date.now()-7200000,
   summary:{inv:123456789.12,ret:1234567.89,pay:98765432.10,net:23456789.13,n:42,
    supNet:20000000.00,othNet:3456789.13,debtBefore:-12345678.90,debtAfter:7654321.10,
    settleSup:3999999.96,homeSup:11654321.06,
    accounts:accounts.slice(0,6).map(function(a,i){return{id:a.id,name:a.name,kind:a.kind||'sup',
     inv:1234567.89,ret:12345.67,pay:987654.32,net:234567.90,n:3,before:-1111111.11,after:-876543.21,settle:555555.55}}),
    health:{blockers:0,warnings:2},sync:'المزامنة تمام — آخر مزامنة من ساعتين'},
   history:[{act:'close',at:Date.now()-7200000,by:'مدير الحسابات التجريبي باسم طويل للمراجعة',reason:'اعتماد تقفيل اليوم بعد مراجعة كل الفواتير والدفعات والمرتجعات والتنبيهات'},
            {act:'reopen',at:Date.now()-7000000,by:'مدير الحسابات التجريبي',reason:'إعادة فتح للمراجعة بسبب فاتورة وصلت متأخرًا من المورد وتحتاج تسجيلًا قبل الاعتماد النهائي'},
            {act:'close',at:Date.now()-6900000,by:'مدير الحسابات التجريبي',reason:'اعتماد نهائي'}]}]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 var cfg=window.__LG_CFG__||{};
 var emps=[0,1,2].map(function(i){return{id:'e'+i,user:'emp'+i,
  name:'موظف الحسابات التجريبي الطويل الاسم رقم '+(i+1)+' للمراجعة والمتابعة',
  salt:'x',hash:'h',perms:{tx:1,edit:1,del:1,acc:1,delacc:1,exp:1}}});
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',
  mname:'مدير الحسابات التجريبي باسم طويل للمراجعة',emps:emps}));
 if(cfg.login)localStorage.removeItem('ledger-session-v1');
 else localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.2.7');
 localStorage.setItem('ledger-zoom-v4','100');
 localStorage.setItem('ledger-mode-v1','f');
 localStorage.setItem('ledger-theme',cfg.theme||'light');
 document.documentElement.setAttribute('data-theme',cfg.theme||'light');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

TEST = r"""<script>
(async function(){
 var cfg=window.__LG_CFG__||{},page=cfg.page;
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
 function vis(el){if(!el)return false;var r=el.getBoundingClientRect(),cs=getComputedStyle(el);
  return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'}
 function click(el){if(el)el.click()}
 function nav(k){click($$('[data-appnav="'+k+'"]').filter(vis)[0])}
 function sheet(k){click($$('[data-navsheet]').filter(function(x){return x.dataset.navsheet===k})[0])}
 async function goAcc(kind){
  if(innerWidth>1100){nav('accs');await wait(200);
   click(document.querySelector('[data-accpage="'+kind+'"]'))}
  else{nav('accs');await wait(250);sheet(kind)}
  await wait(450)}
 async function goReports(p){
  if(innerWidth>1100){nav('reports');await wait(200);
   click(document.querySelector('[data-reppage="'+p+'"]'))}
  else{nav('more');await wait(200);sheet('sum');await wait(200);sheet(p)}
  await wait(450)}
 async function goClose(){
  if(innerWidth>1100)nav('close');
  else{nav('more');await wait(200);sheet('close')}
  await wait(450)}
 async function openAccount(tab){
  await goAcc('co');
  click(document.querySelector('#hb tr[data-id="a0"]'));await wait(450);
  if(tab){click(document.querySelector('#aTabs [data-tab="'+tab+'"]'));await wait(450)}}
 async function openSettings(tab){
  click(document.getElementById('setBtn'));await wait(350);
  if(tab){click(document.querySelector('[data-st="'+tab+'"]'));await wait(400)}}
 function label(el){
  var t=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,42);
  return el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ').join('.'):'')+' «'+t+'»'}
 function metrics(){
  var out={page:page,vw:innerWidth,vh:innerHeight,
   docOverflow:document.documentElement.scrollWidth-innerWidth,
   outside:[],clipped:[],tableScroll:[],overlaps:[],touching:[],
   nestedCards:[],textOutside:[],tabOut:[],statRows:[]};
  var els=$$('body *').filter(vis);
  els.forEach(function(el){
   var r=el.getBoundingClientRect(),cs=getComputedStyle(el);
   var inScroll=el.closest('.tw,.stabs,.mc');
   if((r.left<-1||r.right>innerWidth+1)&&!inScroll)
    out.outside.push({el:label(el),left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width)});
   var leaf=el.children.length===0&&(el.textContent||'').trim()&&
     !/^(INPUT|SELECT|TEXTAREA|OPTION|SVG|PATH|I)$/.test(el.tagName)&&
     true; /* لا استثناء: اسم الصيدلية والصفحة لازم يظهروا كاملين من غير قص */
   var clipX=el.scrollWidth>el.clientWidth+1&&(cs.overflowX==='hidden'||cs.textOverflow==='ellipsis');
   var clipY=el.scrollHeight>el.clientHeight+1&&cs.overflowY==='hidden';
   if(leaf&&(clipX||clipY))
    out.clipped.push({el:label(el),sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight});
   if(leaf&&!inScroll&&el.id!=='alBadge'&&!el.classList.contains('sy-badge')){
    var box=el.closest('.card,.stat,.hcard,.closeStat,.closeDebt,.settings-card,.dbox,#setPanel,#alPanel,.sheet,button,td,th');
    if(box&&box!==el){var br=box.getBoundingClientRect();
     if(r.left<br.left-2||r.right>br.right+2)
      out.textOutside.push({el:label(el),box:label(box),left:Math.round(r.left),right:Math.round(r.right),
       boxLeft:Math.round(br.left),boxRight:Math.round(br.right)})}}
   if(el.classList.contains('tw')&&el.scrollWidth>el.clientWidth+1)
    out.tableScroll.push({el:label(el),sw:el.scrollWidth,cw:el.clientWidth});
   if(el.classList.contains('card')&&el.parentElement&&el.parentElement.closest('.card')){
    var b=parseFloat(cs.borderTopWidth)||0,p=parseFloat(cs.paddingTop)||0;
    if(b>0&&p>0)out.nestedCards.push({el:label(el),border:b,padding:p})}
  });
  var groups='.stats,.closeStats,.homeGrid,.page,.guide,.palette-gallery,.closeSnapGrid,'+
   '.closeChecksBar,.acts,.dbtn,.tabs,.seg,.fchips,.qacts,.accActs,.dayTools,.prTools,'+
   '.accountTools,.htool,.closeTools,.erow,.eact,.hlist,.homeExtra,.ins';
  $$(groups).forEach(function(box){
   if(!vis(box))return;
   var kids=$$(':scope > *',box).filter(vis);
   for(var i=0;i<kids.length;i++)for(var j=i+1;j<kids.length;j++){
    var a=kids[i].getBoundingClientRect(),b=kids[j].getBoundingClientRect();
    var ox=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    var oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    if(ox>2&&oy>2)out.overlaps.push({a:label(kids[i]),b:label(kids[j]),ox:Math.round(ox),oy:Math.round(oy)});
    var cardLike=/\b(stat|hcard|card|closeStat|closeCheck|palette-card|act|settings-card)\b/;
    if(cardLike.test(kids[i].className)&&cardLike.test(kids[j].className)){
     var gapX=Math.max(b.left-a.right,a.left-b.right);
     var gapY=Math.max(b.top-a.bottom,a.top-b.bottom);
     if((oy>10&&gapX>=-1&&gapX<6)||(ox>10&&gapY>=-1&&gapY<6))
      out.touching.push({a:label(kids[i]),b:label(kids[j]),gapX:Math.round(gapX),gapY:Math.round(gapY)})}}
   if(box.classList.contains('stats')||box.classList.contains('closeStats')){
    var rows={};kids.forEach(function(k){var r=k.getBoundingClientRect();
     var key=Math.round(r.top);(rows[key]=rows[key]||[]).push(Math.round(r.height))});
    Object.keys(rows).forEach(function(k){var hs=rows[k];
     out.statRows.push({top:+k,heights:hs,spread:Math.max.apply(null,hs)-Math.min.apply(null,hs)})})}
  });
  $$('[data-st].on,#aTabs button.on,.tabs button.on,.seg button.on').filter(vis).forEach(function(el){
   var r=el.getBoundingClientRect(),box=el.closest('.stabs,.tabs,.seg');
   var br=box?box.getBoundingClientRect():null;
   if(r.left<-1||r.right>innerWidth+1||(br&&(r.left<br.left-1||r.right>br.right+1)))
    out.tabOut.push({el:label(el),left:Math.round(r.left),right:Math.round(r.right)})});
  var tb=document.getElementById('topbar'),bn=document.querySelector('.topbar .bname');
  var brandLines=0;
  if(bn&&vis(bn)){var lh=parseFloat(getComputedStyle(bn).lineHeight)||18;
   brandLines=Math.round(bn.getBoundingClientRect().height/lh)}
  var rb=document.querySelector('.railbrand .bname2'),ru=document.getElementById('railUser');
  var railBrandLines=0,railUserLines=0,miniTips=[];
  if(rb&&vis(rb))railBrandLines=Math.round(rb.getBoundingClientRect().height/(parseFloat(getComputedStyle(rb).lineHeight)||18));
  if(ru&&vis(ru))railUserLines=Math.round(ru.getBoundingClientRect().height/(parseFloat(getComputedStyle(ru).lineHeight)||18));
  if(document.body.classList.contains('railmini'))
   miniTips=$$('.railbtn,.railout').filter(vis).filter(function(x){return !(x.dataset.tip||x.title||x.getAttribute('aria-label'))})
    .map(function(x){return x.id||x.dataset.appnav||label(x)});
  out.topbar={height:tb?Math.round(tb.getBoundingClientRect().height):0,
   brandClipped:!!(bn&&vis(bn)&&(bn.scrollHeight>bn.clientHeight+1||bn.scrollWidth>bn.clientWidth+1)),
   railBrandLines:railBrandLines,railUserLines:railUserLines,miniTips:miniTips,
   buttons:$$('#topbar button').filter(vis).map(function(x){return x.id}),
   settingsInTop:!!document.querySelector('#topbar #setBtn'),
   helpInTop:!!document.querySelector('#topbar #helpBtn'),
   pageTitle:(document.getElementById('pageTitle')||{}).textContent||'',
   brandLines:brandLines,
   syncText:vis(document.querySelector('#syncRefresh .sy-txt')),
   railUtils:$$('.railutil').filter(vis).map(function(x){return x.id}),
   moreEntries:$$('[data-navsheet]').filter(vis).map(function(x){return x.dataset.navsheet})};
  out.pdfButtons=$$('[data-act="pdf"]').filter(vis).length;
  out.printButtons=$$('[data-act="print"]').filter(vis).length;
  out.exportButtons=$$('[data-act="xlsx"],[data-act="csv"],[data-act="wa"]').filter(vis).length;
  out.title=(document.querySelector('#main h1,.dbox h2,#setPanel h2,#alPanel h2,#lock h1')||{}).textContent||'';
  ['outside','clipped','tableScroll','overlaps','touching','nestedCards','textOutside','tabOut']
   .forEach(function(k){out[k+'Count']=out[k].length;out[k]=out[k].slice(0,14)});
  out.statSpread=out.statRows.reduce(function(m,r){return Math.max(m,r.spread)},0);
  return out}
 try{
  await wait(1000);
  if(window.__pharmTest&&window.__pharmTest.syncPhase)window.__pharmTest.syncPhase('ok',false,Date.now()-60000);
  var p=page;
  if(p==='home'){nav('home');await wait(450)}
  else if(p==='railmini'){nav('home');await wait(300);if(innerWidth>1100){click(document.getElementById('railToggle'));await wait(350)}}
  else if(p==='suppliers')await goAcc('co');
  else if(p==='others')await goAcc('ot');
  else if(p==='statement')await openAccount('st');
  else if(p==='monthly')await openAccount('mo');
  else if(p==='entry'||p==='quick'||p==='arrears'||p==='account-dialog'){
   await openAccount('st');
   if(p==='entry'||p==='quick'){click(document.querySelector('[data-entrytype="inv"]'));await wait(450);
    if(p==='quick'){click(document.getElementById('qOpen'));await wait(450);
     var q=document.getElementById('quick');if(q)q.scrollIntoView({block:'start'})}
    else{var en=document.getElementById('entry');if(en)en.scrollIntoView({block:'start'})}}
   else if(p==='arrears'){click(document.querySelector('[data-ar-toggle]'));await wait(450);
    var ar=document.getElementById('arrearsDetails');if(ar)ar.scrollIntoView({block:'start'})}
   else{click(document.getElementById('editAccBtn'));await wait(450)}}
  else if(p==='sum'||p==='pr'||p==='fc')await goReports(p);
  else if(p==='day'){nav('day');await wait(500)}
  else if(p==='close')await goClose();
  else if(p==='guide'||p==='whatsnew'){
   click(document.getElementById('helpBtn'));await wait(400);
   click(document.querySelector('[data-h="'+(p==='guide'?'g':'n')+'"]'));await wait(500)}
  else if(p.indexOf('set-')===0)await openSettings(p.slice(4));
  else if(p==='alerts'){click(document.getElementById('alBtn'));await wait(450)}
  else if(p==='help'){click(document.getElementById('helpBtn'));await wait(450)}
  else if(p==='search'){click(document.getElementById('searchBtn'));await wait(400);
   var gq=document.getElementById('gq');
   if(gq){gq.value='شركة النيل الكبرى لتوزيع الأدوية';gq.dispatchEvent(new Event('input',{bubbles:true}));await wait(450)}}
  else if(p==='more-sheet'||p==='reports-sheet'||p==='add-sheet'){
   if(innerWidth>1100){
    if(p==='add-sheet'){click(document.querySelector('[data-qt="inv"]'));await wait(500)}
    else{nav('accs');await wait(200);nav('reports');await wait(400)}}
   else if(p==='add-sheet'){click(document.getElementById('fabAdd'));await wait(450)}
   else{nav('more');await wait(300);
    if(p==='reports-sheet'){sheet('sum');await wait(400)}}}
  else if(p==='health'||p==='audit'||p==='employees'){
   await openSettings(p==='employees'?'ac':'da');
   click(document.getElementById(p==='health'?'healthBtn':p==='audit'?'bLog':'empBtn'));
   await wait(600)}
  else if(p==='home-detail'){nav('home');await wait(400);
   click(document.querySelector('[data-hcard="arrears"]'));await wait(500)}
  else if(p==='login-password'){
   click(document.querySelector('[data-pick]'));await wait(450)}
  $$('#main details,.dbox details').forEach(function(d){d.open=true});
  await wait(250);
  if(!/^(entry|quick|arrears)$/.test(p))window.scrollTo(0,0);
  await wait(150);
  var before=metrics();
  window.__LG_SHOT__=1;
  for(var i=0;i<100&&!window.__LG_CONTINUE__;i++)await wait(200);
  var dd=document.querySelector('.dd [data-ddt]');
  if(dd&&vis(dd)){dd.scrollIntoView({block:'center'});await wait(200);dd.click();await wait(350)}
  var after=metrics();
  after.menuOpen=!!document.querySelector('.dd.open .ddm');
  var menu=document.querySelector('.dd.open .ddm');
  if(menu){var mr=menu.getBoundingClientRect();
   after.menuRect={left:Math.round(mr.left),right:Math.round(mr.right),
    top:Math.round(mr.top),bottom:Math.round(mr.bottom)}}
  window.__LG_RESULT__={before:before,after:after};
 }catch(e){window.__LG_RESULT__={error:String(e&&e.message||e),page:page}}
 var d=document.createElement('div');d.id='lgready';d.textContent='READY';document.body.appendChild(d);
})();
</script>"""

CDP_JS = r"""
const {spawn} = require('child_process');
const fs = require('fs');
const [chrome, html, png, w, h] = process.argv.slice(1);
const proc = spawn(chrome, ['--headless=new','--disable-gpu','--no-sandbox',
  '--remote-debugging-port=0','--window-size='+w+','+h,'about:blank'],
  {stdio:['ignore','ignore','pipe']});
let buf='';
proc.stderr.on('data', async d => {
  buf += d;
  const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
  if (!m || proc._started) return; proc._started = true;
  const ws = new WebSocket(m[1]);
  let id = 0; const pending = new Map();
  const send = (method, params, sessionId) => new Promise(res => {
    const i = ++id; pending.set(i, res);
    ws.send(JSON.stringify({id:i, method, params:params||{}, sessionId}));
  });
  ws.onmessage = e => { const j = JSON.parse(e.data);
    if (j.id && pending.has(j.id)) { pending.get(j.id)(j.result); pending.delete(j.id); } };
  await new Promise(r => ws.onopen = r);
  const t = await send('Target.createTarget', {url:'about:blank'});
  const a = await send('Target.attachToTarget', {targetId:t.targetId, flatten:true});
  const sid = a.sessionId;
  const ev = async expr => {
    const r = await send('Runtime.evaluate',
      {expression:expr, returnByValue:true, awaitPromise:true}, sid);
    return r && r.result ? r.result.value : undefined;
  };
  await send('Page.enable', {}, sid);
  await send('Runtime.enable', {}, sid);
  await send('Emulation.setDeviceMetricsOverride',
    {width:+w, height:+h, deviceScaleFactor:1, mobile:+w<=700}, sid);
  await send('Page.navigate', {url:'file://'+html}, sid);
  for (let i=0;i<90;i++){
    if (await ev("!!(window.__LG_SHOT__||document.getElementById('lgready'))")) break;
    await new Promise(r => setTimeout(r, 300));
  }
  const fontOk = await ev(
    "document.fonts.load('16px ShamelSans').then(function(){return document.fonts.check('16px ShamelSans')})");
  console.log('FONT ShamelSans loaded=' + (fontOk === true));
  if (fontOk !== true) { ws.close(); proc.kill(); process.exit(2); }
  await new Promise(r => setTimeout(r, 250));
  const shot = await send('Page.captureScreenshot', {format:'png'}, sid);
  fs.writeFileSync(png, Buffer.from(shot.data, 'base64'));
  await ev("window.__LG_CONTINUE__=1");
  for (let i=0;i<90;i++){
    if (await ev("!!document.getElementById('lgready')")) break;
    await new Promise(r => setTimeout(r, 300));
  }
  const res = await ev("JSON.stringify(window.__LG_RESULT__||{})");
  console.log('LGRESULT ' + (res || '{}'));
  ws.close(); proc.kill(); process.exit(0);
});
setTimeout(() => { proc.kill(); process.exit(1); }, 90000);
"""

STATES = ['home','suppliers','others','statement','monthly','entry','quick','arrears',
 'sum','pr','fc','day','close','guide','set-ph','set-ap','set-ac','set-sy','set-da',
 'set-pr','set-ab','set-dz','alerts','help','whatsnew','search','more-sheet',
 'reports-sheet','add-sheet','health','audit','employees','account-dialog',
 'home-detail','railmini','login-picker','login-password']
if ONLY:
    STATES = [s for s in STATES if s in ONLY]

def page_html(page, theme):
    login = 'true' if page.startswith('login-') else 'false'
    cfg = "<script>window.__LG_CFG__={page:'%s',theme:'%s',login:%s};</script>" % (page, theme, login)
    p = HTML.replace('url(ShamelSans.ttf)', 'url(file://' + str(FONT) + ')')
    p = p.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
    if PHASE == 'inject':
        # عيب مقصود: كروت أعرض من صندوقها وكلام مزنوق، عشان نثبت الحارس بيلقطه
        p = p.replace('</body>', '<style>.stat,.hcard{width:125%!important}'
                      '.card{margin-left:-30px!important}</style></body>')
    return p.replace('</body>', TEST + '</body>')

def run_one(job):
    page, theme, label, size = job
    stem = f'{PHASE}-{page}-{label}-{theme}'
    html_file = OUT / (stem + '.html')
    png_file = OUT / (stem + '.png')
    html_file.write_text(page_html(page, theme), encoding='utf-8')
    w, h = size.split(',')
    try:
        run = subprocess.run(['node', '-e', CDP_JS, CHROME, str(html_file), str(png_file), w, h],
                             capture_output=True, text=True, timeout=180)
        out, rc = run.stdout, run.returncode
    except Exception as e:
        out, rc = '', str(e)
    font_ok = 'FONT ShamelSans loaded=true' in out
    raw = [l[9:] for l in out.splitlines() if l.startswith('LGRESULT ')]
    try:
        res = json.loads(raw[0]) if raw else {'error': 'no result'}
    except Exception as e:
        res = {'error': 'bad json ' + str(e)}
    a = res.get('after') or {}
    b = res.get('before') or {}
    def worst(k):
        return max(a.get(k, 99), b.get(k, 99))
    bad = bool(res.get('error')) or not font_ok or rc != 0
    bad = bad or worst('docOverflow') > 1
    for k in ['outsideCount','clippedCount','tableScrollCount','overlapsCount',
              'touchingCount','nestedCardsCount','textOutsideCount','tabOutCount']:
        bad = bad or worst(k) > 0
    bad = bad or worst('statSpread') > 2
    # PDF في كشف الحساب فقط، وقوائم الموردين وموردين أخرى بلا ورق خالص
    if page in ('statement','entry','quick','arrears','account-dialog'):
        # دي حالات جوه تبويب كشف الحساب نفسه، فزر PDF الواحد مشروع
        bad = bad or a.get('pdfButtons') != 1
    elif a.get('pdfButtons', 0):
        bad = True
    if page in ('suppliers', 'others'):
        bad = bad or a.get('printButtons', 0) or a.get('exportButtons', 0)
    tb = a.get('topbar') or {}
    if not page.startswith('login-'):
        bad = bad or tb.get('settingsInTop') or tb.get('helpInTop')
        bad = bad or not {'searchBtn','alBtn','syncRefresh'}.issubset(set(tb.get('buttons') or []))
        bad = bad or not tb.get('pageTitle')
        if a.get('vw', 0) > 1100:
            bad = bad or tb.get('height', 99) > 72
            bad = bad or not {'setBtn','helpBtn'}.issubset(set(tb.get('railUtils') or []))
            bad = bad or not tb.get('syncText')
            bad = bad or tb.get('railBrandLines', 99) > 3
            if page == 'railmini':
                bad = bad or bool(tb.get('miniTips'))
        else:
            bad = bad or tb.get('height', 99) > 74
            # الاسم التجريبي الطويل جدًا يظهر كاملًا في 3 سطور مضغوطة؛ القص ممنوع
            bad = bad or tb.get('brandLines', 99) > 3 or tb.get('brandClipped')
            if page == 'more-sheet':
                bad = bad or not {'settings','help'}.issubset(set(tb.get('moreEntries') or []))
    mr = a.get('menuRect')
    if mr and (mr['left'] < 0 or mr['right'] > a.get('vw', 0) + 1):
        bad = True
    if not png_file.exists() or png_file.stat().st_size < 5000:
        bad = True
    line = (f"{stem} font={font_ok} docOv={a.get('docOverflow')} outside={a.get('outsideCount')} "
            f"clipped={a.get('clippedCount')} tableScroll={a.get('tableScrollCount')} "
            f"overlaps={a.get('overlapsCount')} touching={a.get('touchingCount')} "
            f"nested={a.get('nestedCardsCount')} textOut={a.get('textOutsideCount')} "
            f"tabOut={a.get('tabOutCount')} statSpread={a.get('statSpread')} "
            f"pdf={a.get('pdfButtons')} print={a.get('printButtons')} menu={a.get('menuOpen')} "
            f"topH={(a.get('topbar') or {}).get('height')} topBtns={(a.get('topbar') or {}).get('buttons')} "
            f"title={a.get('title')}" + (f" ERROR {res.get('error')}" if res.get('error') else ''))
    return stem, res, bad, line

jobs = [(p, t, l, s) for p in STATES for t in ['light', 'dark']
        for l, s in [('desktop', '1440,900'), ('mobile', '390,844')]]
results, fails = {}, 0
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
    for stem, res, bad, line in ex.map(run_one, jobs):
        results[stem] = res
        print(line, 'FAIL' if bad else 'ok', flush=True)
        if bad:
            fails += 1
(OUT / (PHASE + '-metrics.json')).write_text(
    json.dumps(results, ensure_ascii=False, indent=1), encoding='utf-8')
print('LAYOUT-GUARD', PHASE, f'{len(jobs)} states',
      'ALL PASS' if fails == 0 else f'{fails} FAILING STATES')
sys.exit(1 if fails else 0)
