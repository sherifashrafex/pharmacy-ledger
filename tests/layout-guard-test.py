#!/usr/bin/env python3
"""حارس تنسيق دائم لكل صفحات «دفتر الصيدلية» وتبويباته ونوافذه وقوائمه.

الاستخدام:
  python3 tests/layout-guard-test.py after          # الفحص الكامل (المعتاد قبل أي نشر)
  python3 tests/layout-guard-test.py before         # لقطات/قياسات قبل إصلاح
  python3 tests/layout-guard-test.py inject home,sum,close
      # عيب مقصود في نسخة تجريبية: لازم يفشل، لإثبات إن الحارس بيلقط العيب

بيفحص موبايل 360×800 بخط/زوم كبير و390×844، وكمبيوتر 1024 و1280
و1440، نهاري وليلي، بخط Shamel فعليًا وبيانات فاضية وقليلة وكتيرة
صعبة، ووضعي «مختصر» و«كل التفاصيل» في كل صفحة فيها المفتاح.
بيفشل لو فيه: تجاوز أفقي، كلام خارج الشاشة أو خارج صندوقه، قص غير
مقصود، جدول بيتمرر أفقيًا، تداخل أو كروت بينها أقل من 12px، أو
كارت/جدول/رسم/سطر شرح لازق في العنصر اللي تحته بأقل من 14px، أو فاصل
بصري ضعيف بين كروت الملخص والجدول/اللوحة اللي تحتها في أي ثيم من العشرة
نهاري وليلي (مسافة وحد وسطح باينين بالعين)، أو رسم أعمدته
صغيرة على مساحته، كارت
فارغ/إحصائي ضخم على محتواه، عنوان حقل مزنوق أو متداخل، تباين تبويب
نشط ضعيف، صناديق متداخلة، قائمة مفتوحة خارج الشاشة، أو أي PDF أو
طباعة أو تصدير Excel/CSV أو واتساب بره تبويب كشف الحساب.
يبني الصفحة في الذاكرة من المصدر الحالي، ولا يلمس dist أو build.json
أو بيانات حقيقية. اللقطات في shots-layout-guard/."""
import concurrent.futures, importlib.util, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
PHASE = sys.argv[1] if len(sys.argv) > 1 else 'after'
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != '-' else None
PALETTE = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != '-' else 'violet-gold'
SIZE_ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] != '-' else None
OUT = ROOT / 'shots-layout-guard'; OUT.mkdir(exist_ok=True)
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text()
FONT = (ROOT / 'ui' / 'assets' / 'ShamelSans.ttf').resolve()
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 var cfg=window.__LG_CFG__||{};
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
 db.archive=[{year:2025,accs:accounts.slice(0,3).map(function(a){return{id:a.id,name:a.name,carried:123456.78,tx:a.tx.slice(0,5)}})}];
 if(cfg.data==='none'){db.accounts=[];db.trash=[];db.log=[];db.audit=[];db.dayCloses=[];db.archive=[]}
 else if(cfg.data==='empty'){
  db.accounts=[{id:'a0',name:'مورد تجريبي بلا حركات',term:1,phone:'01001234567',rep:'',memo:'',tx:[]},
   {id:'a1',name:'حساب موردين أخرى بلا حركات',kind:'oth',phone:'',rep:'',memo:'',tx:[]}];
  db.trash=[];db.log=[];db.audit=[];db.dayCloses=[]}
 else if(cfg.data==='few'){
  db.accounts=[{id:'a0',name:'مورد تجريبي قليل الحركات',term:1,phone:'01001234567',rep:'مندوب',memo:'',tx:[
    {id:'f0',ts:1,type:'open',no:'',date:d(20),amount:1000,note:''},
    {id:'f1',ts:2,type:'inv',no:'101',date:d(1),amount:2500,note:'فاتورة قصيرة'},
    {id:'f2',ts:3,type:'pay',no:'',date:d(0),amount:700,note:''}]},
   {id:'a1',name:'مستلزمات تجريبية',kind:'oth',phone:'',rep:'',memo:'',tx:[
    {id:'f3',ts:4,type:'inv',no:'202',date:d(0),amount:900,note:''}]}];
  db.trash=[];db.log=[];db.audit=[];db.dayCloses=[]}
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 var emps=[0,1,2].map(function(i){return{id:'e'+i,user:'emp'+i,
  name:'موظف الحسابات التجريبي الطويل الاسم رقم '+(i+1)+' للمراجعة والمتابعة',
  salt:'x',hash:'h',perms:{tx:1,edit:1,del:1,acc:1,delacc:1,exp:1}}});
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',
  mname:'مدير الحسابات التجريبي باسم طويل للمراجعة',emps:emps}));
 if(cfg.login)localStorage.removeItem('ledger-session-v1');
 else localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.1.0');
 localStorage.setItem('ledger-lastuser-v1','test');
 localStorage.setItem('ledger-manual-view-v1',JSON.stringify({zoom:cfg.zoom||100}));
 localStorage.setItem('ledger-mode-v1',cfg.mode||'f');
 localStorage.setItem('ledger-theme',cfg.theme||'light');
 localStorage.setItem('ledger-palette',cfg.palette||'violet-gold');
 document.documentElement.setAttribute('data-palette',cfg.palette||'violet-gold');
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
 async function openAccount(tab,kind,id){
  await goAcc(kind||'co');
  click(document.querySelector('#hb tr[data-id="'+(id||'a0')+'"]'));await wait(450);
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
   nestedCards:[],textOutside:[],tabOut:[],statRows:[],emptyCards:[],tallCards:[],labelIssues:[],contrastIssues:[],summaryGaps:[],visualGaps:[],chartIssues:[],avatarIssues:[],railIssues:[],railSubIssues:[],timeIssues:[],stmtIssues:[],layoutIssues:[],scrollbarIssues:[],verticalText:[],orphanCards:[],monthIssues:[],settingsTabIssues:[],modeTitleIssues:[],modalIssues:[],paletteIssues:[],entryIssues:[],loginSizeIssues:[],themeIssues:[],chipIssues:[],closeBarIssues:[],movesIssues:[],fieldRowIssues:[],cardTitleIssues:[],dateIssues:[]};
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
  var zf=parseFloat(document.body.style.zoom)||1;
  var groups='.stats,.closeStats,.homeGrid,.page,.guide,.palette-gallery,.closeSnapGrid,'+
   '.closeChecksBar,.acts,.dbtn,.tabs,.seg,.fchips,.qacts,.accActs,.dayTools,.prTools,'+
   '.accountTools,.htool,.closeTools,.erow,.eact,.hlist,.homeExtra,.ins,.set-pages,.closeSnapGrid,.closeDebt,.acts';
  $$(groups).forEach(function(box){
   if(!vis(box))return;
   var kids=$$(':scope > *',box).filter(vis);
   for(var i=0;i<kids.length;i++)for(var j=i+1;j<kids.length;j++){
    var a=kids[i].getBoundingClientRect(),b=kids[j].getBoundingClientRect();
    var ox=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    var oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    if(ox>2&&oy>2)out.overlaps.push({a:label(kids[i]),b:label(kids[j]),ox:Math.round(ox),oy:Math.round(oy)});
    var cardLike=/\b(stat|hcard|card|closeStat|closeCheck|palette-card|act|settings-card|tw|dcard)\b/;
    if(cardLike.test(kids[i].className)&&cardLike.test(kids[j].className)){
     var gapX=Math.max(b.left-a.right,a.left-b.right);
     var gapY=Math.max(b.top-a.bottom,a.top-b.bottom);
     if((oy>10&&gapX>=-1&&gapX<12*zf)||(ox>10&&gapY>=-1&&gapY<12*zf))
      out.touching.push({a:label(kids[i]),b:label(kids[j]),gapX:Math.round(gapX),gapY:Math.round(gapY)})}}
   if(box.classList.contains('stats')||box.classList.contains('closeStats')){
    var rows={};kids.forEach(function(k){var r=k.getBoundingClientRect();
     var key=Math.round(r.top);(rows[key]=rows[key]||[]).push(Math.round(r.height))});
    Object.keys(rows).forEach(function(k){var hs=rows[k];
     out.statRows.push({top:+k,heights:hs,spread:Math.max.apply(null,hs)-Math.min.apply(null,hs)})})}
  });
  /* أي كتلة رئيسية فوق كتلة/عنوان/شرح: لازم فاصل بصري مريح، مش لزق.
     بنفحص الإخوات المباشرين جوه الكارت/الصفحة/النافذة عشان نلقط
     كارت→جدول، كروت→شرح، شرح→جدول، جدول→عنوان، كروت→رسم، رسم→جدول. */
  var major='.stats,.closeStats,.ins,.homeGrid,.homeExtra,.closeDebt,.closeChecksBar,'+
   '.tw,.dcard,.closeHealth,.closeAccounts,.closeSettle,.closeSnapshot,.closeDetails,'+
   '.closeHistory,.detSum,.supCharts,.chartCard,.hlist,.healthList,.healthGroup,.closeSnapGrid,details,section';
  var flow=major+',h1,h2,h3,p,.reportNote,.supSummaryHead,.monthAllHead,.closeSectionHead,.closeSettleNote';
  var visualPairs=[];
  $$('#main .card,#main .page,.dbox,.sheet,.closeAccounts,.closeSettle,.closeSnapshot').filter(vis).forEach(function(box){
   var kids=$$(':scope > *',box).filter(vis);
   for(var i=0;i+1<kids.length;i++){
    var el=kids[i],n=kids[i+1];
    if(!el.matches(flow)||!n.matches(flow))continue;
    if(!el.matches(major)&&!n.matches(major))continue;
    var a=el.getBoundingClientRect(),b=n.getBoundingClientRect();
    var ox=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    var gap=b.top-a.bottom;
    if(ox>20&&gap<14*zf-0.6)
     out.summaryGaps.push({el:label(el),next:label(n),gap:Math.round(gap*10)/10});
    var summarySel='.stats,.closeStats,.homeGrid,.homeExtra,.ins,.detSum,.closeDebt,.closeChecksBar';
    var panelSel='.tw,.dcard,.chartCard,.hlist,.healthList,.closeDebt';
    if(ox>20&&((el.matches(summarySel)&&n.matches(panelSel))||(el.matches(panelSel)&&n.matches(panelSel))))
     visualPairs.push({box:box,el:el,next:n,gap:gap})}});
  /* الغلافات الوسيطة زي #dRes في حركة يوم: الكروت والجدول إخوات جواها،
     فبنفحص الإخوات نفسهم مش أولاد الكارت المباشرين بس. */
  var summarySel2='.stats,.closeStats,.homeGrid,.homeExtra,.ins,.detSum,.closeDebt,.closeChecksBar';
  var panelSel2='.tw,.dcard,.chartCard,.hlist,.healthList,.closeDebt';
  $$('#main .stats,#main .closeStats,#main .homeGrid,#main .homeExtra,#main .ins,#main .detSum,#main .closeDebt,#main .closeChecksBar,'+
     '#main .tw,#main .dcard,#main .chartCard,#main .hlist,#main .healthList,.dbox .stats,.dbox .tw,.sheet .stats,.sheet .tw').filter(vis).forEach(function(el){
   var n=el.nextElementSibling;while(n&&!vis(n))n=n.nextElementSibling;
   if(!n)return;
   if(!((el.matches(summarySel2)&&n.matches(panelSel2))||(el.matches(panelSel2)&&n.matches(panelSel2))))return;
   if(visualPairs.some(function(q){return q.el===el&&q.next===n}))return;
   var a=el.getBoundingClientRect(),b=n.getBoundingClientRect();
   var ox=Math.min(a.right,b.right)-Math.max(a.left,b.left);
   if(ox>20)visualPairs.push({box:el.parentElement,el:el,next:n,gap:b.top-a.bottom})});
  /* الفاصل البصري نفسه في الثيمات العشرة: المسافة الرقمية لوحدها ما تكفيش
     لو سطح الجدول وحدّه نفس لون الكارت اللي حواليه فالعين تشوفهم لازقين. */
  var palettes=['violet-gold','ocean','burgundy-rose','petrol-mint','emerald-lime',
   'sunset-violet','charcoal-gold','royal-turquoise','berry-cream','pharmacy-green'];
  var origPalette=document.documentElement.getAttribute('data-palette')||'violet-gold';
  var minVisualGap=(innerWidth<=1100?18:20)*zf;
  palettes.forEach(function(palette){
   document.documentElement.setAttribute('data-palette',palette);
   visualPairs.forEach(function(pair){
    var parentBg=effBg(pair.box),nextBg=effBg(pair.next);
    var ncs=getComputedStyle(pair.next);
    var border=rgba(ncs.borderTopColor),borderW=parseFloat(ncs.borderTopWidth)||0;
    var borderRatio=border?ratio(border.rgb,parentBg):1;
    var surfaceRatio=ratio(nextBg,parentBg);
    var head=pair.next.querySelector('thead th');
    var headRatio=head?ratio(effBg(head),parentBg):0;
    var visible=borderW>=0.8&&(borderRatio>=2.2||(surfaceRatio>=1.18&&borderRatio>=1.8)||(headRatio>=1.18&&borderRatio>=1.8));
    if(pair.gap<minVisualGap-0.6||!visible)
     out.visualGaps.push({palette:palette,el:label(pair.el),next:label(pair.next),
      gap:Math.round(pair.gap*10)/10,minGap:minVisualGap,borderW:borderW,
      borderRatio:Math.round(borderRatio*100)/100,
      surfaceRatio:Math.round(surfaceRatio*100)/100,
      headRatio:Math.round(headRatio*100)/100})})});
  document.documentElement.setAttribute('data-palette',origPalette);
  /* فاصل الجانبي هادي بلون الثيم في المصغر والمكبر وكل الثيمات:
     لا مسار شريط تمرير أبيض محجوز على حافة القائمة، وحد واحد رفيع. */
  var rail=document.querySelector('.rail');
  if(rail&&vis(rail)&&innerWidth>1100){
   var palettes2=['violet-gold','ocean','burgundy-rose','petrol-mint','emerald-lime',
    'sunset-violet','charcoal-gold','royal-turquoise','berry-cream','pharmacy-green'];
   palettes2.forEach(function(palette){
    document.documentElement.setAttribute('data-palette',palette);
    var rcs=getComputedStyle(rail);
    var bw=parseFloat(rcs.borderInlineEndWidth)||0;
    var bc=rgba(rcs.borderInlineEndColor);
    var railBg=effBg(rail);
    var comp=bc?[0,1,2].map(function(i){return bc.rgb[i]*bc.a+railBg[i]*(1-bc.a)}):railBg;
    var bratio=ratio(comp,railBg);
    var gutter=Math.max(0,rail.offsetWidth-rail.clientWidth-bw);
    if(rcs.scrollbarWidth!=='none'||gutter>1.05/zf||bw<0.8/zf||bw>1.6/zf||bratio<1.12||bratio>3.2)
     out.railIssues.push({palette:palette,mini:document.body.classList.contains('railmini'),
      scrollbarWidth:rcs.scrollbarWidth,gutter:gutter,borderW:bw,
      borderColor:rcs.borderInlineEndColor,borderRatio:Math.round(bratio*100)/100})});
   document.documentElement.setAttribute('data-palette',origPalette)}
  /* قائمة فرعية واحدة بس، بحجم ومكان مظبوطين جنب أيقونتها، وتقفل بره/بغيرها */
  (window.__railSubProbe||[]).forEach(function(x){out.railSubIssues.push(x)});
  var openSubs=$$('.railsub').filter(vis);
  if(openSubs.length>1)out.railSubIssues.push({why:'two-open',n:openSubs.length});
  if(openSubs.length===1&&document.body.classList.contains('railmini')&&innerWidth>1100){
   var sr=openSubs[0].getBoundingClientRect(),railEl=document.querySelector('.rail');
   var rr2=railEl?railEl.getBoundingClientRect():null;
   var btnId=openSubs[0].id==='railAccTabs'?'railAccBtn':'railRepBtn';
   var br2=document.getElementById(btnId).getBoundingClientRect();
   var gap=rr2?Math.round((rr2.left-sr.right)*10)/10:0;
   if(sr.width>220||gap<2||gap>24||Math.abs(sr.top-br2.top)>70||sr.left<0||sr.bottom>innerHeight+1)
    out.railSubIssues.push({why:'place-size',w:Math.round(sr.width),gap:gap,
     topDiff:Math.round(sr.top-br2.top),left:Math.round(sr.left),bottom:Math.round(sr.bottom)})}
  /* كل وقت ظاهر 12 ساعة بصيغة ص/م، مش 24 */
  var bodyTxt=document.body.innerText||'';
  var m24=bodyTxt.match(/(?:^|\s)(?:1[3-9]|2[0-3]):[0-5]\d(?=\s|$)/g);
  if(m24)out.timeIssues.push({why:'24h-visible',hits:m24.slice(0,5)});
  var syTxt=document.querySelector('.sy-txt');
  if(syTxt&&vis(syTxt)&&/متزامن/.test(syTxt.textContent)&&
     !/\d{1,2}:\d{2} [صم]/.test(syTxt.textContent))
   out.timeIssues.push({why:'sync-chip-not-12h',text:syTxt.textContent});
  /* الرسم لازم يملأ مساحته: أطول عمود قريب من سقف منطقة الأعمدة، لا أعمدة صغيرة في فراغ */
  $$('.mc').filter(vis).forEach(function(mc){
   var bars=$$('.bars',mc).filter(vis),cols=$$('.bars i',mc).filter(vis);
   if(!bars.length||!cols.length)return;
   var bh=Math.max.apply(null,bars.map(function(x){return x.getBoundingClientRect().height}));
   var mh=Math.max.apply(null,cols.map(function(x){return x.getBoundingClientRect().height}));
   var mw=Math.max.apply(null,cols.map(function(x){return x.getBoundingClientRect().width}));
   if(bh>0&&(mh/bh<.55||mw<8||mc.getBoundingClientRect().height>240))
    out.chartIssues.push({el:label(mc),barsH:Math.round(bh),tallest:Math.round(mh),
     ratio:Math.round(mh/bh*100)/100,barW:Math.round(mw),h:Math.round(mc.getBoundingClientRect().height)})});
  /* أفاتار كارت المستخدم نفس أفاتار تسجيل الدخول: أيقونة شخص، لا دائرة حروف */
  var ra=document.getElementById('railAva');
  if(ra&&vis(ra)){
   var ua=ra.querySelector('.uava'),txt=(ra.textContent||'').trim();
   if(!ua||!ua.querySelector('svg')||txt)out.avatarIssues.push({el:label(ra),text:txt,hasUava:!!ua});
   else{var bg=getComputedStyle(ua).backgroundImage||'';
    if(bg.indexOf('gradient')>-1)out.avatarIssues.push({el:label(ua),why:'gradient-circle',bg:bg.slice(0,60)})}}
  $$('[data-st].on,#aTabs button.on,.tabs button.on,.seg button.on').filter(vis).forEach(function(el){
   var r=el.getBoundingClientRect(),box=el.closest('.stabs,.tabs,.seg');
   var br=box?box.getBoundingClientRect():null;
   if(r.left<-1||r.right>innerWidth+1||(br&&(r.left<br.left-1||r.right>br.right+1)))
    out.tabOut.push({el:label(el),left:Math.round(r.left),right:Math.round(r.right)})});
  var tb=document.getElementById('topbar'),bn=document.querySelector('.topbar .bname');
  var brandLines=0;
  if(bn&&vis(bn)){var lh=parseFloat(getComputedStyle(bn).lineHeight)||18;
   brandLines=Math.round(bn.getBoundingClientRect().height/(lh*(parseFloat(document.body.style.zoom)||1)))}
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
  var paperActs=['pdf','print','xlsx','csv','wa','waHome','expAllXlsx','expAllCsv'];
  out.paperTools=$$('button,a').filter(vis).filter(function(el){
   var t=(el.textContent||'').replace(/\s+/g,' ').trim();
   return paperActs.indexOf(el.dataset.act)>-1||/^(حفظ PDF|طباعة|تصدير Excel|تصدير CSV|نص واتساب|إرسال للمورد|تصدير كل الحركات \(Excel\)|تصدير كل الحركات \(CSV\))$/.test(t)||
    el.id==='expLedger'||el.id==='expLedgerCsv'}).map(function(el){
     return {act:el.dataset.act||el.id||'',text:(el.textContent||'').replace(/\s+/g,' ').trim()}});
  out.paperCount=out.paperTools.length;
  var modeBtn=$$('[data-mode].on').filter(vis)[0];
  out.mode=modeBtn?modeBtn.dataset.mode:'';
  out.title=($$('#main h1,.dbox h2,#setPanel h2,#alPanel h2,#lock h1').filter(vis)[0]||{}).textContent||'';
  /* كارت فارغ ضخم، وكارت إحصائي أطول بكتير من محتواه القصير */
  $$('.empty,.emp').filter(vis).forEach(function(el){
   var r=el.getBoundingClientRect(),box=el;
   var br=box.getBoundingClientRect();
   if(br.height>140*zf)out.emptyCards.push({el:label(el),box:label(box),h:Math.round(br.height),text:(el.textContent||'').trim().slice(0,60)})});
  $$('.stat,.hcard,.closeStat').filter(vis).forEach(function(el){
   var r=el.getBoundingClientRect(),txt=(el.textContent||'').replace(/\s+/g,' ').trim();
   var lim=(innerWidth<=700?(el.classList.contains('hero')?154:136):(el.classList.contains('hero')?168:152))*zf;
   /* الطول وحده مش عيب لو المحتوى الطويل مالئ الكارت؛ العيب فراغ داخلي كبير */
   var kids=$$(':scope > *',el).filter(vis),ct=1e9,cb=-1e9;
   kids.forEach(function(k){var q=k.getBoundingClientRect();ct=Math.min(ct,q.top);cb=Math.max(cb,q.bottom)});
   Array.prototype.forEach.call(el.childNodes,function(n){
    if(n.nodeType===3&&n.textContent.trim()){var rg=document.createRange();rg.selectNodeContents(n);
     var q=rg.getBoundingClientRect();if(q.height){ct=Math.min(ct,q.top);cb=Math.max(cb,q.bottom);kids.push(n)}}});
   var unused=kids.length?Math.round((ct-r.top)+(r.bottom-cb)):Math.round(r.height);
   if(r.height>lim&&txt.length<150&&unused>42*zf)
    out.tallCards.push({el:label(el),h:Math.round(r.height),lim:lim,unused:unused,text:txt.slice(0,70)})});
  /* عنوان/رقم/وصف أي كارت إحصائي جوه حدود كارته بالكامل:
     النص الحر جوه .shead كان بيخرج بره كروت اليوم الضيقة على
     الموبايل ومحدش لقطه لأنه مش عنصر لوحده؛ بنقيس مدى النص نفسه */
  $$('.hcard,.stat,.closeStat').filter(vis).forEach(function(card){
   var cr=card.getBoundingClientRect();
   $$('.shead,small,b',card).filter(vis).forEach(function(el){
    var r=el.getBoundingClientRect();
    if(r.left<cr.left-1||r.right>cr.right+1||el.scrollWidth>el.clientWidth+1)
     out.cardTitleIssues.push({why:'card-part-outside',el:label(el),card:label(card),
      left:Math.round(r.left),right:Math.round(r.right),
      cardLeft:Math.round(cr.left),cardRight:Math.round(cr.right),
      sw:el.scrollWidth,cw:el.clientWidth})});
   var walker=document.createTreeWalker(card,NodeFilter.SHOW_TEXT);
   var node;
   while(node=walker.nextNode()){
    if(!node.textContent.trim())continue;
    var rg=document.createRange();rg.selectNodeContents(node);
    var tr=rg.getBoundingClientRect();
    if(tr.width&&(tr.left<cr.left-1||tr.right>cr.right+1))
     out.cardTitleIssues.push({why:'card-text-outside',el:label(card),
      text:node.textContent.trim().slice(0,40),
      left:Math.round(tr.left),right:Math.round(tr.right),
      cardLeft:Math.round(cr.left),cardRight:Math.round(cr.right)})}});

  /* اليوم والتاريخ وحدة واحدة على سطر واحد، وصفوف الكشف بارتفاع موحد:
     كسر «الخميس» فوق التاريخ كان بيطوّل صف ويسيب اللي جنبه قصير */
  $$('.dtcell').filter(vis).forEach(function(el){
   var sm=el.querySelector('small'),nm=el.querySelector('.num');
   if(!nm)return;
   var r=el.getBoundingClientRect(),nr=nm.getBoundingClientRect();
   var lh=parseFloat(getComputedStyle(el).lineHeight)||nr.height;
   if(r.height>Math.max(lh,nr.height)*1.45)
    out.dateIssues.push({why:'date-wrapped',el:label(el),h:Math.round(r.height),lh:Math.round(lh)});
   if(sm&&vis(sm)){var sr=sm.getBoundingClientRect();
    if(Math.abs(sr.top-nr.top)>Math.max(sr.height,nr.height)*.7)
     out.dateIssues.push({why:'day-date-two-lines',el:label(el),
      dayTop:Math.round(sr.top),dateTop:Math.round(nr.top)})}});
  $$('.statementTable tbody.scr,.listRows tbody.scr').filter(vis).forEach(function(tb){
   var hs=$$(':scope > tr',tb).filter(vis).filter(function(tr){
    /* صف ملاحظته الطويلة بيلف البيان بطبيعته، مش عيب تاريخ */
    return $$(':scope > td',tr).every(function(td){
     return td.querySelector('.dtcell')||(td.textContent||'').trim().length<(td.dataset.label==='الرقم'?18:42)})})
    .map(function(tr){return tr.getBoundingClientRect().height});
   if(hs.length>2&&Math.max.apply(null,hs)-Math.min.apply(null,hs)>3*zf)
    out.dateIssues.push({why:'statement-row-heights',heights:hs.map(Math.round)})});
  /* عناوين الحقول: لا تتداخل مع حقلها أو عنوان جارها، ومسافتها من الحقل مريحة */
  var topBox=$$('.dbox,.sheet,#setPanel,#alPanel').filter(vis).pop();
  var labels=$$('label').filter(vis).filter(function(el){
   return !el.querySelector('input,select,textarea')&&(!topBox||topBox.contains(el))});
  labels.forEach(function(el,i){
   var r=el.getBoundingClientRect();
   if(r.height>54*zf)out.labelIssues.push({el:label(el),why:'label-too-tall',h:Math.round(r.height)});
   var wrap=el.closest('.f,.set-row,.danger-lock');
   var ctl=wrap?wrap.querySelector('input,select,textarea'):(el.nextElementSibling&&/^(INPUT|SELECT|TEXTAREA)$/.test(el.nextElementSibling.tagName)?el.nextElementSibling:null);
   if(ctl&&vis(ctl)&&!el.contains(ctl)){
    var cr=ctl.getBoundingClientRect();
    var ox=Math.min(r.right,cr.right)-Math.max(r.left,cr.left);
    var oy=Math.min(r.bottom,cr.bottom)-Math.max(r.top,cr.top);
    if(ox>4&&oy>2)out.labelIssues.push({el:label(el),why:'overlaps-control',ox:Math.round(ox),oy:Math.round(oy)});
    else if(ox>20&&cr.top>=r.bottom&&(cr.top-r.bottom<3*zf||cr.top-r.bottom>18*zf))
     out.labelIssues.push({el:label(el),why:'control-gap',gap:Math.round(cr.top-r.bottom)})}
   for(var j=i+1;j<labels.length;j++){
    var q=labels[j].getBoundingClientRect();
    var lx=Math.min(r.right,q.right)-Math.max(r.left,q.left);
    var ly=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);
    if(lx>4&&ly>2)out.labelIssues.push({el:label(el),why:'overlaps-label',other:label(labels[j]),ox:Math.round(lx),oy:Math.round(ly)})}});
  /* تباين التبويب النشط وغير النشط في السفلي والجانبي والمفاتيح */
  function rgba(v){v=String(v);
   var cm=v.match(/color\(srgb\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)(?:\s*\/\s*([0-9.]+))?\)/);
   if(cm)return{rgb:[+cm[1]*255,+cm[2]*255,+cm[3]*255],a:cm[4]===undefined?1:+cm[4]};
   var m=v.match(/rgba?\(([^)]+)\)/);if(!m)return null;
   var a=m[1].split(',').map(function(x){return parseFloat(x)});return{rgb:a.slice(0,3),a:a.length>3?a[3]:1}}
  function lum(c){return c.map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)})
   .reduce(function(sum,v,i){return sum+v*[.2126,.7152,.0722][i]},0)}
  function ratio(f,b){var x=lum(f),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
  function effBg(el){
   /* الخلفية الفعلية: تركيب الشفافية فوق الأب، والتدرج من أول لون فيه */
   var layers=[],n=el;
   while(n&&n!==document.documentElement){
    var cs=getComputedStyle(n),c=rgba(cs.backgroundColor);
    if(c&&c.a>0)layers.push(c);
    var g=String(cs.backgroundImage||'').match(/color\(srgb[^)]+\)|rgba?\([^)]+\)/);
    if(g){var gc=rgba(g[0]);if(gc&&gc.a>0)layers.push(gc)}
    if(layers.length&&layers[layers.length-1].a>=.98)break;
    n=n.parentElement}
   var base=[255,255,255];
   for(var i=layers.length-1;i>=0;i--){var L=layers[i];
    base=base.map(function(v,j){return Math.round(L.rgb[j]*L.a+v*(1-L.a))})}
   return base}
  $$('.bbtn,.railbtn,.mode-seg button,.tabs button,.fchips button,#aTabs button').filter(vis).forEach(function(el){
   var cs=getComputedStyle(el),fg=rgba(cs.color),bg=effBg(el);
   if(!fg)return;var rr=ratio(fg.rgb,bg);
   if(rr<4.5)out.contrastIssues.push({el:label(el),ratio:Math.round(rr*100)/100,color:cs.color,bg:'rgb('+bg.join(',')+')'})});

  /* كشف الحساب والصفحات المشابهة: لا صندوق كبير متداخل، لا كارت يتيم،
     كروت الصف بارتفاع واحد، الأدوات شريط واحد وعنوان الحقل فوقه من بدايته */
  $$('.page>.card').filter(vis).forEach(function(el){
   if(el.classList.contains('accHead')||el.id==='entry'||el.classList.contains('arDetails')||el.classList.contains('welcome'))return;
   var cs=getComputedStyle(el),bw=parseFloat(cs.borderTopWidth)||0,pad=parseFloat(cs.paddingTop)||0;
   if(bw>0||pad>0||cs.boxShadow!=='none'||(cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent'))
    out.stmtIssues.push({why:'nested-page-box',el:label(el),border:bw,padding:pad,bg:cs.backgroundColor,shadow:cs.boxShadow.slice(0,40)})});
  $$('.stats,.closeStats').filter(vis).forEach(function(box){
   var kids=$$(':scope > *',box).filter(vis);if(kids.length<3)return;
   var rows={};kids.forEach(function(k){var r=k.getBoundingClientRect();
    var key=Math.round(r.top);(rows[key]=rows[key]||[]).push(k)});
   var keys=Object.keys(rows).sort(function(x,y){return x-y});
   keys.forEach(function(k){var hs=rows[k].map(function(x){return x.getBoundingClientRect().height});
    if(hs.length>1&&Math.max.apply(null,hs)-Math.min.apply(null,hs)>3)
     out.stmtIssues.push({why:'stat-row-height',el:label(box),heights:hs.map(Math.round)})});
   var last=rows[keys[keys.length-1]];
   if(keys.length>1&&last.length===1){
    var lr=last[0].getBoundingClientRect(),br=box.getBoundingClientRect();
    if(lr.width<br.width*.6)
     out.stmtIssues.push({why:'stat-orphan',el:label(last[0]),w:Math.round(lr.width),boxW:Math.round(br.width)})}});
  $$('.accountTools,.dayTools,.prTools,.closeTools').filter(vis).forEach(function(bar){
   var cs=getComputedStyle(bar),bw=parseFloat(cs.borderTopWidth)||0;
   if(bw<.8||(cs.backgroundColor==='rgba(0, 0, 0, 0)'&&cs.backgroundImage==='none'))
    out.stmtIssues.push({why:'tools-not-one-bar',el:label(bar),border:bw});
   $$(':scope .f',bar).filter(vis).forEach(function(f){
    var fr=f.getBoundingClientRect();
    if(innerWidth>1100&&fr.width>285&&!f.classList.contains('dayNav'))
     out.stmtIssues.push({why:'tool-field-too-wide',el:label(f),w:Math.round(fr.width)});
    var lab=f.querySelector('label'),ctl=f.querySelector('input,select,textarea');
    if(lab&&ctl&&vis(lab)&&vis(ctl)){
     var tn=null;Array.prototype.forEach.call(lab.childNodes,function(n){
      if(!tn&&n.nodeType===3&&n.textContent.trim())tn=n});
     if(tn){var rg=document.createRange();rg.selectNodeContents(tn);
      var tr=rg.getBoundingClientRect(),cr=ctl.getBoundingClientRect();
      if(Math.abs(tr.right-cr.right)>7)
       out.stmtIssues.push({why:'label-not-above-field-start',el:label(lab),
        labelRight:Math.round(tr.right),ctlRight:Math.round(cr.right)})}}})});
  var aTabs=document.getElementById('aTabs');
  if(aTabs&&vis(aTabs)){
   var tw2=aTabs.getBoundingClientRect(),pw=aTabs.parentElement.getBoundingClientRect(),pcs=getComputedStyle(aTabs.parentElement),pcw=pw.width-parseFloat(pcs.paddingLeft)-parseFloat(pcs.paddingRight);
   if(Math.abs(tw2.width-pcw)>3.2*zf)
    out.stmtIssues.push({why:'tabs-not-full-width',w:Math.round(tw2.width),boxW:Math.round(pcw)})}
  var accActs=document.querySelector('.accActs');
  if(accActs&&vis(accActs)&&innerWidth>700){
   var tops=$$('button',accActs).filter(vis).map(function(b){return Math.round(b.getBoundingClientRect().top)});
   if(tops.length&&Math.max.apply(null,tops)-Math.min.apply(null,tops)>3)
    out.stmtIssues.push({why:'add-buttons-not-one-row',tops:tops})}

  /* تظبيط 1.2.10: فراغ الكارت الأفقي، أعمدة فاضية، أزرار عائمة، فراغ إعدادات، صحة مزنوقة */
  $$('.hcard,.stat,.closeStat').filter(vis).forEach(function(el){
   var r=el.getBoundingClientRect();if(r.width<520)return;
   var kids=$$(':scope > *',el).filter(vis);if(!kids.length)return;
   var cl=1e9,cr=-1e9;kids.forEach(function(k){var q=k.getBoundingClientRect();cl=Math.min(cl,q.left);cr=Math.max(cr,q.right)});
   if((cr-cl)<r.width*.42)out.layoutIssues.push({why:'card-horizontal-empty',el:label(el),w:Math.round(r.width),contentW:Math.round(cr-cl)})});
  $$('.tw table').filter(vis).forEach(function(tb){
   var tr=tb.getBoundingClientRect();if(tr.width<600)return;
   $$('thead th',tb).forEach(function(th,ci){
    var w=th.getBoundingClientRect().width;if(w<tr.width*.38)return;
    var cells=$$('tbody tr',tb).slice(0,8).map(function(row){var c=row.children[ci];return c?(c.textContent||'').trim().length:0});
    var avg=cells.length?cells.reduce(function(a,b){return a+b},0)/cells.length:0;
    if(avg<18)out.layoutIssues.push({why:'table-column-too-wide-empty',el:label(th),w:Math.round(w),tableW:Math.round(tr.width),avgText:Math.round(avg)})})});
  $$('.qacts,.accActs,.fchips').filter(vis).forEach(function(bar){
   if(innerWidth<=700)return;var br=bar.getBoundingClientRect();
   var btns=$$('button',bar).filter(vis);if(btns.length<2)return;
   var used=btns.reduce(function(a,b){return a+b.getBoundingClientRect().width},0);
   if(br.width>700&&used<br.width*.42)out.layoutIssues.push({why:'floating-buttons',el:label(bar),w:Math.round(br.width),used:Math.round(used)})});
  $$('.set-row').filter(vis).forEach(function(row){
   if(innerWidth<=700)return;var rt=row.querySelector('.set-rt'),rc=row.querySelector('.set-rc');
   if(!rt||!rc||!vis(rt)||!vis(rc))return;
   var a=rt.getBoundingClientRect(),b=rc.getBoundingClientRect();
   var gap=Math.max(b.left-a.right,a.left-b.right);
   if(gap>190)out.layoutIssues.push({why:'settings-row-gap',el:label(row),gap:Math.round(gap)})});
  $$('.healthGroup').filter(vis).forEach(function(g){
   var r=g.getBoundingClientRect(),txt=(g.textContent||'').replace(/\s+/g,' ').trim();
   if(txt.length>90&&r.height<54)out.layoutIssues.push({why:'health-squeezed',el:label(g),h:Math.round(r.height),len:txt.length})});

  /* v2.0.1: شريط تمرير مخفي، لا نص عمودي، لا يتيم، شهور وتبويبات كاملة */
  var rootCs=getComputedStyle(document.documentElement),bodyCs=getComputedStyle(document.body);
  if(rootCs.scrollbarWidth!=='none'||bodyCs.scrollbarWidth!=='none')
   out.scrollbarIssues.push({why:'root-scrollbar-visible',root:rootCs.scrollbarWidth,body:bodyCs.scrollbarWidth});
  $$('#setPanel .stabs,#setPanel .set-body,.dbox,.sheet,.tw,.rail,.ddm,#alPanel').filter(vis).forEach(function(el){
   var cs=getComputedStyle(el);
   if(cs.scrollbarWidth!=='none')out.scrollbarIssues.push({why:'panel-scrollbar-visible',el:label(el),w:cs.scrollbarWidth})});
  $$('button,td,th,.stat,.hcard,.closeStat,.reportNote').filter(function(el){return !el.closest('thead')}).filter(vis).forEach(function(el){
   var cs=getComputedStyle(el),txt=(el.textContent||'').replace(/\s+/g,' ').trim();
   if(cs.overflowWrap==='anywhere'||cs.wordBreak==='break-all')
    out.verticalText.push({el:label(el),why:'break-anywhere',overflowWrap:cs.overflowWrap,wordBreak:cs.wordBreak});
   var r=el.getBoundingClientRect();
   if(txt.length>=8&&r.width>0&&r.width<34*zf&&r.height>90*zf)
    out.verticalText.push({el:label(el),why:'narrow-tall-text',w:Math.round(r.width),h:Math.round(r.height),text:txt.slice(0,50),grid:getComputedStyle(el.parentElement).gridTemplateColumns,display:getComputedStyle(el.parentElement).display,col:cs.gridColumn,parentW:Math.round(el.parentElement.getBoundingClientRect().width)})});
  $$('.stats,.closeStats,.homeGrid').filter(vis).forEach(function(box){
   var kids=$$(':scope > *',box).filter(vis);if(kids.length<3)return;
   var rows={};kids.forEach(function(k){var key=Math.round(k.getBoundingClientRect().top);(rows[key]=rows[key]||[]).push(k)});
   var keys=Object.keys(rows).sort(function(a,b){return a-b});
   if(keys.length>1&&rows[keys[keys.length-1]].length===1){
    var last=rows[keys[keys.length-1]][0],lr=last.getBoundingClientRect(),br=box.getBoundingClientRect();
    if(lr.width>br.width*.62)out.orphanCards.push({el:label(last),w:Math.round(lr.width),boxW:Math.round(br.width)})}});
  $$('.mc small').filter(vis).forEach(function(el){
   var r=el.getBoundingClientRect(),cs=getComputedStyle(el);
   if(el.scrollWidth>el.clientWidth+1||cs.whiteSpace!=='nowrap'||r.height>24*zf)
    out.monthIssues.push({el:label(el),sw:el.scrollWidth,cw:el.clientWidth,h:Math.round(r.height),ws:cs.whiteSpace})});
  var stabs=document.querySelector('#setPanel .stabs');
  if(stabs&&vis(stabs)){
   var sr=stabs.getBoundingClientRect();
   $$('button',stabs).filter(vis).forEach(function(b){
    var r=b.getBoundingClientRect();
    if(innerWidth<=700&&(r.left<sr.left-1||r.right>sr.right+1))
     out.settingsTabIssues.push({el:label(b),left:Math.round(r.left),right:Math.round(r.right),boxLeft:Math.round(sr.left),boxRight:Math.round(sr.right)})})}
  var supHead=document.querySelector('.supHead h2');
  if(supHead&&vis(supHead)&&cfg.mode==='s'&&/تفاصيل/.test(supHead.textContent))
   out.modeTitleIssues.push({el:label(supHead),mode:cfg.mode});

  /* v2.0.2: نافذة الإعدادات والنوافذ الكبيرة متوسطة في مساحة المحتوى
     (شمال الجانبي اللي على اليمين)، وكروت الثيمات أعرض وكلامها مقروء */
  if(innerWidth>1100){
   var railEl=document.querySelector('.rail'),railW=railEl&&vis(railEl)?railEl.getBoundingClientRect().width:0;
   var contentCx=(innerWidth-railW)/2;
   var sp=document.getElementById('setPanel');
   if(sp&&vis(sp)){
    var sr2=sp.getBoundingClientRect(),scx=sr2.left+sr2.width/2;
    if(Math.abs(scx-contentCx)>4*zf)
     out.modalIssues.push({why:'settings-not-centered-in-content',el:label(sp),
      cx:Math.round(scx),contentCx:Math.round(contentCx),left:Math.round(sr2.left),
      right:Math.round(sr2.right),railW:Math.round(railW),mini:document.body.classList.contains('railmini')});
    var tbEl=document.querySelector('.topbar'),contentTop=tbEl&&vis(tbEl)?tbEl.getBoundingClientRect().bottom:0;
    var contentCy=(contentTop+innerHeight)/2,scy=sr2.top+sr2.height/2;
    if(Math.abs(scy-contentCy)>5*zf)
     out.modalIssues.push({why:'settings-not-centered-vertically',el:label(sp),
      cy:Math.round(scy),contentCy:Math.round(contentCy),top:Math.round(sr2.top),
      bottom:Math.round(sr2.bottom),contentTop:Math.round(contentTop)})}
   $$('.dbox').filter(vis).forEach(function(db){
    var dr=db.getBoundingClientRect(),dcx=dr.left+dr.width/2;
    if(Math.abs(dcx-contentCx)>5*zf)
     out.modalIssues.push({why:'dialog-not-centered-in-content',el:label(db),
      cx:Math.round(dcx),contentCx:Math.round(contentCx),left:Math.round(dr.left),
      right:Math.round(dr.right),railW:Math.round(railW)})})}
  $$('.palette-card').filter(vis).forEach(function(card){
   var cr=card.getBoundingClientRect();
   if(cr.width<118*zf)
    out.paletteIssues.push({why:'palette-card-too-narrow',el:label(card),w:Math.round(cr.width)});
   var pm=card.querySelector('.pm-card');
   if(pm&&vis(pm)&&pm.getBoundingClientRect().width<92*zf)
    out.paletteIssues.push({why:'palette-mini-too-narrow',el:label(card),
     w:Math.round(pm.getBoundingClientRect().width)});
   $$('.pm-card small,.pm-card b,.palette-meta b,.palette-card small.desc',card).filter(vis).forEach(function(el){
    var r=el.getBoundingClientRect(),cs=getComputedStyle(el);
    if(el.scrollWidth>el.clientWidth+1||cs.overflowWrap==='anywhere'||cs.wordBreak==='break-all'||
       (r.width<64*zf&&r.height>42*zf))
     out.paletteIssues.push({why:'palette-text-squeezed',el:label(el),
      w:Math.round(r.width),h:Math.round(r.height),sw:el.scrollWidth,cw:el.clientWidth})})});
  var accActsEl=document.querySelector('.accActs'),entryEl=document.getElementById('entry');
  if(accActsEl){
   var fType0=document.getElementById('fType');
   if(fType0&&fType0.value==='رصيد سابق'){
    if(vis(accActsEl))out.entryIssues.push({why:'open-balance-type-buttons-visible'});
    if(!entryEl||entryEl.hidden||!vis(entryEl))out.entryIssues.push({why:'entry-card-not-open'})}
   else if(!vis(accActsEl))out.entryIssues.push({why:'entry-type-buttons-hidden'});
   else if(!entryEl||entryEl.hidden||!vis(entryEl))out.entryIssues.push({why:'entry-card-not-open'});
   else{
    var typeBtns=$$('[data-entrytype]',accActsEl),activeBtns=typeBtns.filter(function(b){return b.classList.contains('on')&&b.getAttribute('aria-pressed')==='true'});
    if(typeBtns.length!==3||typeBtns.some(function(b){return !vis(b)}))
     out.entryIssues.push({why:'entry-type-buttons-not-visible',n:typeBtns.length});
    if(activeBtns.length!==1)out.entryIssues.push({why:'entry-active-type-count',n:activeBtns.length});
    var fType=document.getElementById('fType'),typeNames={inv:'فاتورة',pay:'دفع',ret:'مرتجع'};
    if(activeBtns.length===1&&fType&&typeNames[activeBtns[0].dataset.entrytype]!==fType.value)
     out.entryIssues.push({why:'entry-active-type-mismatch',active:activeBtns[0].dataset.entrytype,field:fType.value});
    var actT0=$$('[data-entrytype].on',accActsEl)[0];actT0=actT0?actT0.dataset.entrytype:null;
    ['fDate','fAmt','fNote','saveAll'].forEach(function(id){
     var el=document.getElementById(id);if(!el||!vis(el))out.entryIssues.push({why:'entry-field-hidden',id:id})});
    var fNoEl=document.getElementById('fNo');
    if((actT0==='inv'||actT0==='ret')&&(!fNoEl||!vis(fNoEl)))out.entryIssues.push({why:'entry-invoice-no-hidden',type:actT0});
    if(actT0==='pay'&&fNoEl&&vis(fNoEl))out.entryIssues.push({why:'entry-no-field-shown',type:actT0});
    var fAmtEl=document.getElementById('fAmt');
    if((actT0==='inv'||actT0==='ret')&&fNoEl&&fAmtEl&&vis(fNoEl)){
     var nr=fNoEl.getBoundingClientRect(),ar=fAmtEl.getBoundingClientRect();
     /* رقم الفاتورة قبل المبلغ: يمينه في نفس الصف، أو فوقه لو الصف اتقسم */
     if(!(nr.top<ar.top-4||(Math.abs(nr.top-ar.top)<=4&&nr.right>ar.right)))
      out.entryIssues.push({why:'entry-no-not-before-amount',type:actT0}) }
    var fNoteL=document.getElementById('fNoteL');
    if(actT0==='ret'&&(!fNoteL||fNoteL.textContent.indexOf('إجبارية')===-1))out.entryIssues.push({why:'entry-ret-note-not-required-label'})}}
  /* صف خانات سايب فراغ كبير: بعد حذف خانة لازم الباقي يتوزع على عرض الصف كله.
     بنجمع الخانات الظاهرة حسب صفها، وأي فراغ في آخر الصف (شمال في RTL)
     أو بين الخانات أكبر من فجوة الشبكة الطبيعية بكتير يبقى عيب. */
  $$('.qtg,#entry .erow').filter(vis).forEach(function(row){
   var cr=row.getBoundingClientRect();if(cr.width<80)return;
   var kids=[].slice.call(row.children).filter(vis);if(!kids.length)return;
   var rows={};
   kids.forEach(function(k){var r=k.getBoundingClientRect();
    var key=Math.round(r.top/6)*6;(rows[key]=rows[key]||[]).push(r)});
   Object.keys(rows).forEach(function(key){
    var rs=rows[key].sort(function(a,b){return a.left-b.left});
    var endGap=rs[0].left-cr.left;
    var maxGap=endGap;
    for(var i=1;i<rs.length;i++)maxGap=Math.max(maxGap,rs[i].left-rs[i-1].right);
    if(maxGap>Math.max(36*zf,cr.width*0.12))
     out.fieldRowIssues.push({why:'field-row-empty-gap',row:label(row),
      gap:Math.round(maxGap),rowW:Math.round(cr.width),kids:rs.length,
      kidW:rs.map(function(r){return Math.round(r.width)})})})});
  /* جدول كشف الحساب: عمود ملاحظة أو أعمدة فاضية واسعة تسيب فراغ في النص */
  if(innerWidth>700)$$('.statementTable,.listRows').filter(vis).forEach(function(tb){
   var tr=tb.getBoundingClientRect();if(tr.width<300)return;
   var ths=$$('thead th',tb).filter(vis);
   ths.forEach(function(th,i){var w=th.getBoundingClientRect().width;
    if(w>tr.width*0.45)out.fieldRowIssues.push({why:'statement-column-too-wide',col:i,
     colW:Math.round(w),tableW:Math.round(tr.width)})})});
  /* توحيد الأزرار: أزرار الشغل 48px وأزرار الصفوف 44px في كل صفحة */
  $$('button').filter(vis).forEach(function(btn){
   if(btn.closest('.hcard,.stat,#lock,.stabs')||btn.classList.contains('hcard')||btn.classList.contains('palette-card')||
      btn.classList.contains('ib')||btn.classList.contains('bbtn')||
      btn.classList.contains('fab')||btn.classList.contains('railbtn')||
      btn.classList.contains('railout')||btn.classList.contains('act'))return;
   if(document.querySelector('.dbox')&&!btn.closest('.dbox'))return;
   var h=btn.getBoundingClientRect().height;
   var want=(btn.closest('td')?44:48)*zf;
   if(h>want*1.8)
    out.fieldRowIssues.push({why:'button-height-not-unified',btn:label(btn),
     h:Math.round(h),want:want})});
  /* أزرار أفعال الصفوف: مجموعة مدمجة واحدة، أزرار متساوية ومتلاصقة
     بفواصل رفيعة ومحاذاة واحدة، ومفيش زر صف بره المجموعة */
  $$('.rowActions button').filter(vis).forEach(function(btn){
   if(!btn.closest('.ract'))
    out.fieldRowIssues.push({why:'row-action-outside-group',btn:label(btn)})});
  $$('.ract').filter(vis).forEach(function(g){
   var bs=$$('button',g).filter(vis);if(!bs.length)return;
   var rs=bs.map(function(b){return b.getBoundingClientRect()});
   var h0=rs[0].height,w0=rs[0].width,t0=rs[0].top;
   rs.forEach(function(r,i){
    if(Math.abs(r.height-h0)>1.5||Math.abs(r.top-t0)>1.5)
     out.fieldRowIssues.push({why:'row-action-misaligned',i:i,
      h:Math.round(r.height),h0:Math.round(h0),top:Math.round(r.top),t0:Math.round(t0)});
    if(bs.length>1&&Math.abs(r.width-w0)>1.5)
     out.fieldRowIssues.push({why:'row-action-unequal-width',i:i,
      w:Math.round(r.width),w0:Math.round(w0)});
    if(i>0){var gap=Math.abs(r.left-rs[i-1].right);
     var gap2=Math.abs(rs[i-1].left-r.right);
     if(Math.min(gap,gap2)>1.5)
      out.fieldRowIssues.push({why:'row-action-gap',i:i,gap:Math.round(Math.min(gap,gap2))})}});
   var wantH=(innerWidth<=700?44:40)*zf;
   if(h0<wantH-1.5)
    out.fieldRowIssues.push({why:'row-action-too-short',h:Math.round(h0),want:Math.round(wantH)})});
  /* v2.0.3: الإدخال السريع حسب نوع كارت الإضافة */
  var qBtn=document.getElementById('qOpen'),qNames={inv:'عدة فواتير',ret:'عدة مرتجعات',pay:'عدة دفعات'},
      qNoNames={inv:'رقم الفاتورة'};
  if(qBtn&&accActsEl){
   var actB=$$('[data-entrytype].on',accActsEl)[0],actT=actB?actB.dataset.entrytype:null;
   if(actT&&qBtn.textContent.indexOf(qNames[actT])===-1)
    out.entryIssues.push({why:'quick-button-label-mismatch',type:actT,label:qBtn.textContent});
   var qEl=document.getElementById('quick');
   if(qEl){
    var qT=document.getElementById('qType'),qTitle=document.getElementById('qTitle'),
        qNoL=document.getElementById('qNoL'),qPmL=document.getElementById('qPmL');
    if(!qT||qT.value!==actT)out.entryIssues.push({why:'quick-type-mismatch',q:qT?qT.value:null,act:actT});
    if(!qTitle||qTitle.textContent.indexOf(qNames[actT])===-1)
     out.entryIssues.push({why:'quick-title-mismatch',title:qTitle?qTitle.textContent:null});
    if(actT!=='pay'&&(!qNoL||qNoL.hidden||qNoL.textContent!=='رقم الفاتورة'))
     out.entryIssues.push({why:'quick-no-label-mismatch',label:qNoL?qNoL.textContent:null});
    if(actT==='pay'&&qNoL&&!qNoL.hidden)
     out.entryIssues.push({why:'quick-no-column-shown',type:actT});
    var qn0=document.querySelector('#qb .qn'),qa0=document.querySelector('#qb .qa');
    if(actT!=='pay'&&qn0&&qa0&&vis(qn0)&&qn0.getBoundingClientRect().right<=qa0.getBoundingClientRect().right)
     out.entryIssues.push({why:'quick-no-not-before-amount',type:actT});
    var qNoteL=document.getElementById('qNoteL');
    if(actT==='ret'&&(!qNoteL||qNoteL.textContent.indexOf('إجبارية')===-1))
     out.entryIssues.push({why:'quick-ret-note-not-required-label'});
    if(!qPmL||qPmL.hidden!==(actT!=='pay'))
     out.entryIssues.push({why:'quick-pm-column-mismatch',type:actT});
    if(actT==='pay'&&!$$('#qb .qpm').some(vis))
     out.entryIssues.push({why:'quick-pm-select-hidden'});
    var qpm0=document.querySelector('#qb .qpm');
    if(actT==='pay'&&qpm0&&qpm0.scrollWidth>qpm0.clientWidth+1)
     out.entryIssues.push({why:'quick-pm-text-clipped',sw:qpm0.scrollWidth,cw:qpm0.clientWidth})}}
  /* v2.0.3: كلام الواجهة ما يتحددش، والخانات وبيانات الجداول تتحدد */
  if(getComputedStyle(document.body).userSelect!=='none')
   out.entryIssues.push({why:'body-text-selectable'});
  var selBtn=document.querySelector('#main button');
  if(selBtn&&getComputedStyle(selBtn).userSelect!=='none')
   out.entryIssues.push({why:'button-text-selectable'});
  var selInp=document.querySelector('#main input:not([type=checkbox])');
  if(selInp&&getComputedStyle(selInp).userSelect!=='text')
   out.entryIssues.push({why:'input-not-selectable'});
  var selTd=document.querySelector('.tw td');
  if(selTd&&getComputedStyle(selTd).userSelect!=='text')
   out.entryIssues.push({why:'table-data-not-selectable'});
  /* العرض اليدوي المحفوظ على الجهاز يتطبق في الدخول، من غير اختيارات جاهزة ولا كثافة */
  if(cfg.login){
   var lz=Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom'))*100);
   if(lz!==(cfg.zoom||100))out.loginSizeIssues.push({why:'login-manual-zoom-mismatch',actual:lz,expect:cfg.zoom||100});
   if(!document.getElementById('setCardSize')||!document.getElementById('zoomModeSeg')||document.querySelector('[data-zpreset]')||document.getElementById('zReset')||document.getElementById('railSize'))out.loginSizeIssues.push({why:'manual-controls-wrong'})
   if(!document.body.classList.contains('locked'))out.loginSizeIssues.push({why:'login-not-locked'})}

  /* إصلاح صور 2.0.4: لا لون هوية قديمة في أي ثيم، فلاتر صف واحد،
     صندوق اعتماد مدور، وعرض الكل مربع تفاصيل. */
  function hexRgb(v){v=String(v||'').trim();var m=v.match(/^#([0-9a-f]{6})$/i);
   return m?[parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16)]:null}
  function rgbTxt(c){return c?'rgb('+c[0]+', '+c[1]+', '+c[2]+')':''}
  var chipBox=document.querySelector('.fchips');
  if(chipBox&&vis(chipBox)){
   var chipBtns=$$('button',chipBox).filter(vis);
   var chipTops=chipBtns.map(function(b){return b.getBoundingClientRect().top});
   var chipWidths=chipBtns.map(function(b){return b.getBoundingClientRect().width});
   if(chipBtns.length<3||Math.max.apply(null,chipTops)-Math.min.apply(null,chipTops)>2||
      Math.max.apply(null,chipWidths)-Math.min.apply(null,chipWidths)>2||
      getComputedStyle(chipBox).flexWrap!=='nowrap')
    out.chipIssues.push({why:'filters-not-one-equal-row',n:chipBtns.length,
     tops:chipTops.map(Math.round),widths:chipWidths.map(Math.round),
     wrap:getComputedStyle(chipBox).flexWrap})}
  var closeBar=document.querySelector('.closeActionBar');
  if(closeBar&&vis(closeBar)){
   var ccs=getComputedStyle(closeBar),cr2=closeBar.getBoundingClientRect();
   var card2=closeBar.closest('.card'),cardR=card2?card2.getBoundingClientRect():null;
   var inset=cardR?Math.min(cr2.left-cardR.left,cardR.right-cr2.right):0;
   if((parseFloat(ccs.borderTopLeftRadius)||0)<14||(parseFloat(ccs.borderTopWidth)||0)<1||inset<-1)
    out.closeBarIssues.push({why:'close-bar-not-rounded-card',radius:ccs.borderTopLeftRadius,
     border:ccs.borderTopWidth,inset:Math.round(inset),bg:ccs.backgroundImage.slice(0,90)})}
  if(page==='moves-detail'){
   var mvBox=document.querySelector('.dbox'),mvTitle=mvBox?mvBox.querySelector('h2'):null;
   var mvRows=mvBox?$$('.movesRows tbody tr',mvBox).length:0;
   var mvClose=mvBox?$$('.dbtn button',mvBox).filter(function(b){return b.textContent.trim()==='إغلاق'}).length:0;
   if(!mvBox||!vis(mvBox)||!mvTitle||mvTitle.textContent.trim()!=='أحدث الحركات'||
      mvRows<=5||mvClose!==1||!document.querySelector('.homeGrid')||
      document.querySelector('#main h1'))
    out.movesIssues.push({why:'moves-all-not-detail-dialog',title:mvTitle?mvTitle.textContent:'',
     rows:mvRows,close:mvClose,home:!!document.querySelector('.homeGrid'),
     pageTitle:(document.querySelector('#main h1')||{}).textContent||''})}
  if(['home','suppliers','others','close','set-ap','home-detail','moves-detail'].indexOf(page)>-1){
   var rootEl=document.documentElement,origTheme=rootEl.getAttribute('data-theme');
   var toastProbe=document.createElement('div');toastProbe.className='toast';
   toastProbe.textContent='فحص';toastProbe.style.visibility='hidden';document.body.appendChild(toastProbe);
   palettes.forEach(function(palette){['light','dark'].forEach(function(theme){
    rootEl.setAttribute('data-palette',palette);rootEl.setAttribute('data-theme',theme);
    var csRoot=getComputedStyle(rootEl);
    var bgVar=hexRgb(csRoot.getPropertyValue('--bg'));
    var deepVar=hexRgb(csRoot.getPropertyValue('--deep'));
    var deep2Var=hexRgb(csRoot.getPropertyValue('--deep2'));
    var sideMutedVar=hexRgb(csRoot.getPropertyValue('--side-muted'));
    var bodyBg=getComputedStyle(document.body).backgroundImage;
    var htmlBg=getComputedStyle(rootEl).backgroundColor;
    var toastBg=getComputedStyle(toastProbe).backgroundImage;
    var navEl=document.querySelector('.bottomnav .bbtn:not(.on)');
    var navColor=navEl?getComputedStyle(navEl).color:'';
    var scrimBad=['#dlg','#panelScrim','#actSheet'].some(function(sel){
     var el=document.querySelector(sel);return el&&getComputedStyle(el).backgroundColor==='rgba(4, 24, 19, 0.55)'});
    if(bodyBg.indexOf('rgb(10, 31, 25)')>-1||htmlBg!==rgbTxt(bgVar)||
       toastBg.indexOf(rgbTxt(deepVar))===-1&&toastBg.indexOf(rgbTxt(deep2Var))===-1||
       (navColor&&navColor!==rgbTxt(sideMutedVar))||scrimBad)
     out.themeIssues.push({palette:palette,theme:theme,htmlBg:htmlBg,expectBg:rgbTxt(bgVar),
      bodyOldGreen:bodyBg.indexOf('rgb(10, 31, 25)')>-1,toastBg:toastBg.slice(0,100),
      navColor:navColor,expectNav:rgbTxt(sideMutedVar),scrimBad:scrimBad})})});
   toastProbe.remove();
   rootEl.setAttribute('data-palette',origPalette);
   if(origTheme)rootEl.setAttribute('data-theme',origTheme);else rootEl.removeAttribute('data-theme')}
  out.statSpread=out.statRows.reduce(function(m,r){return Math.max(m,r.spread)},0);
  ['outside','clipped','tableScroll','overlaps','touching','nestedCards','textOutside','tabOut','emptyCards','tallCards','labelIssues','contrastIssues','summaryGaps','visualGaps','chartIssues','avatarIssues','railIssues','railSubIssues','timeIssues','stmtIssues','layoutIssues','scrollbarIssues','verticalText','orphanCards','monthIssues','settingsTabIssues','modeTitleIssues','modalIssues','paletteIssues','entryIssues','loginSizeIssues','themeIssues','chipIssues','closeBarIssues','movesIssues','fieldRowIssues','cardTitleIssues','dateIssues']
   .forEach(function(k){out[k+'Count']=out[k].length;out[k]=out[k].slice(0,14)});

  return out}
 try{
  await wait(1000);
  if(window.__pharmTest&&window.__pharmTest.syncPhase)window.__pharmTest.syncPhase('ok',false,Date.now()-60000);
  var p=page.replace(/-(s|f|empty|few|none)$/,'');
  if(p==='home'||p==='welcome'){nav('home');await wait(450)}
  else if(p==='railmini'){nav('home');await wait(300);if(innerWidth>1100){click(document.getElementById('railToggle'));await wait(350)}}
  else if(p==='set-ap-mini'){nav('home');await wait(300);if(innerWidth>1100){click(document.getElementById('railToggle'));await wait(350)}await openSettings('ap')}
  else if(p==='railsub'||p==='railsub-rep'){
   nav('day');await wait(350);
   if(innerWidth>1100){
    click(document.getElementById('railToggle'));await wait(350);
    window.__railSubProbe=[];
    function probe(step,expect){
     var open=$$('.railsub').filter(vis).map(function(x){return x.id});
     if(open.length!==expect.length||open.some(function(id,i){return id!==expect[i]}))
      window.__railSubProbe.push({step:step,open:open,expect:expect})}
    click(document.getElementById('railAccBtn'));await wait(300);probe('acc-open',['railAccTabs']);
    click(document.getElementById('railRepBtn'));await wait(300);probe('rep-replaces-acc',['railRepTabs']);
    click(document.querySelector('#main'));await wait(300);probe('outside-closes',[]);
    click(document.getElementById(p==='railsub'?'railAccBtn':'railRepBtn'));await wait(350);
    probe('final-open',[p==='railsub'?'railAccTabs':'railRepTabs'])}}
  else if(p==='suppliers')await goAcc('co');
  else if(p==='others')await goAcc('ot');
  else if(p==='statement')await openAccount('st');
  else if(p==='monthly')await openAccount('mo');
  else if(p==='entry'||p==='entry-other'||p==='entry-pay'||p==='entry-ret'||p==='entry-other-ret'||p==='quick'||p==='quick-ret'||p==='quick-pay'||p==='arrears'||p==='account-dialog'){
   await openAccount('st',p.indexOf('entry-other')===0?'ot':'co',p.indexOf('entry-other')===0?'a10':'a0');
   if(p.indexOf('entry')===0||p.indexOf('quick')===0){await wait(250);
    if(p.indexOf('quick')===0){
     if(p!=='quick'){click(document.querySelector('[data-entrytype="'+p.slice(6)+'"]'));await wait(350)}
     click(document.getElementById('qOpen'));await wait(450);
     var q=document.getElementById('quick');if(q)q.scrollIntoView({block:'start'})}
    else{if(p==='entry-pay'||p==='entry-ret'||p==='entry-other-ret'){click(document.querySelector('[data-entrytype="'+p.slice(-3)+'"]'));await wait(350)}var en=document.getElementById('entry');if(en)en.scrollIntoView({block:'start'})}}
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
  else if(p==='moves-detail'){nav('home');await wait(400);
   click(document.querySelector("[data-moves-all]"));await wait(500)}
  else if(p==='login-password'){
   click(document.querySelector('[data-pick]'));await wait(450)}

  else if(p==='archive'||p==='trash'){
   await openSettings('da');await wait(250);
   click(document.getElementById(p==='archive'?'archB':'bTrash'));await wait(550)}
  else if(p==='add-supplier'||p==='add-other'){
   await goAcc(p==='add-other'?'ot':'co');
   click(document.querySelector('[data-addacc="'+(p==='add-other'?'oth':'sup')+'"]'));await wait(550)}
  else if(p.indexOf('quick-tx')===0){nav('home');await wait(400);
   var qt=p==='quick-tx'?'inv':p.slice(9);
   if(innerWidth>1100)click(document.querySelector('[data-qt="'+qt+'"]'));
   else{click(document.getElementById('fabAdd'));await wait(350);
    click(document.querySelector('[data-act2="'+qt+'"]'))}
   await wait(550)}
  else if(p==='edit-tx'||p==='edit-type'||p==='edit-open'||p==='move-tx'||p==='delete-tx'){
   await openAccount('st');
   var sel=p==='edit-open'?'[data-edit="a0o"]':(p==='edit-tx'||p==='edit-type')?'[data-edit]':p==='move-tx'?'[data-move]':'[data-del]';
   click(document.querySelector(sel));await wait(550);
   if(p==='edit-type'){click(document.querySelector('[data-entrytype="pay"]'));await wait(450);
    var en2=document.getElementById('entry');if(en2)en2.scrollIntoView({block:'start'})}
   if(p==='edit-open'){var en3=document.getElementById('entry');if(en3)en3.scrollIntoView({block:'start'})}}
  else if(p==='wa-dialog'||p==='statement-menu'){
   await openAccount('st');
   if(p==='wa-dialog')click(document.querySelector('#aTools [data-act="wa"]'));
   else click(document.querySelector('#aTools [data-ddt]'));
   await wait(550)}
  else if(p==='settings-search'){
   await openSettings('ph');var sq=document.getElementById('setSearch');
   if(sq){sq.value='مقاس الورق';sq.dispatchEvent(new Event('input',{bubbles:true}));await wait(500)}}
  else if(p==='health-solve'){
   await openSettings('da');click(document.getElementById('healthBtn'));await wait(650);
   click(document.querySelector('[data-health-act]'));await wait(650)}
  $$('#main details,.dbox details').forEach(function(d){d.open=true});
  await wait(250);
  if(!/^(entry|entry-other|entry-pay|entry-ret|entry-other-ret|quick|quick-ret|quick-pay|arrears|edit-type|edit-open)$/.test(p))window.scrollTo(0,0);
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
  /* لمسة/hover لاصقة على التبويب النشط زي موبايل شريف: لازم يفضل مقروء */
  const navPt = await ev("(()=>{var e=document.querySelector('.bbtn.on');if(!e)return null;var r=e.getBoundingClientRect();return r.width&&r.height?{x:r.left+r.width/2,y:r.top+r.height/2}:null})()");
  if (navPt) await send('Input.dispatchMouseEvent',
    {type:'mouseMoved', x:navPt.x, y:navPt.y}, sid);
  await new Promise(r => setTimeout(r, 120));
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

CORE_STATES = ['home','suppliers','others','statement','monthly','entry','quick','arrears',
 'entry-other','sum','pr','fc','day','close','guide','set-ph','set-ap','set-ac','set-sy','set-da',
 'set-ab','set-dz','alerts','help','whatsnew','search','more-sheet',
 'reports-sheet','add-sheet','health','audit','employees','account-dialog',
 'home-detail','moves-detail','railmini','set-ap-mini','railsub','railsub-rep','login-picker','login-password']
# «مختصر» صريحًا؛ «كل التفاصيل» هي حالات CORE نفسها (seed mode=f)
MODE_STATES = ['suppliers-s','others-s','statement-s','monthly-s']
EXTRA_STATES = ['welcome-none','home-empty','suppliers-empty','others-empty',
 'statement-empty','monthly-empty','day-empty','day-few','sum-empty','pr-empty',
 'fc-empty','close-empty','home-few','suppliers-few','statement-few',
 'archive','trash','add-supplier','add-other','quick-tx','edit-tx','move-tx',
 'delete-tx','edit-type','edit-open','wa-dialog','statement-menu','settings-search','health-solve',
 'quick-ret','quick-pay','entry-pay','entry-ret','entry-other-ret','quick-tx-pay','quick-tx-ret']
STATES = CORE_STATES + MODE_STATES + EXTRA_STATES
if ONLY:
    STATES = [s for s in STATES if s in ONLY]

def page_html(page, theme, label=''):
    login = 'true' if page.startswith('login-') else 'false'
    mode = 's' if page.endswith('-s') else 'f'
    data = ('none' if page.endswith('-none') else 'empty' if page.endswith('-empty')
            else 'few' if page.endswith('-few') else 'many')
    zoom = 85 if label == 'desktop1024' else 100
    cfg = ("<script>window.__LG_CFG__={page:'%s',theme:'%s',palette:'%s',login:%s,mode:'%s',data:'%s',zoom:%d};</script>"
           % (page, theme, PALETTE, login, mode, data, zoom))
    p = HTML.replace('url(ShamelSans.ttf)', 'url(file://' + str(FONT) + ')')
    p = p.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
    if PHASE == 'inject':
        # عيب مقصود: كروت أعرض من صندوقها وكلام مزنوق، عشان نثبت الحارس بيلقطه
        p = p.replace('</body>', '<style>.stat,.hcard{width:125%!important}.hcard.day .shead{transform:translateX(-60px)!important}'
                      '.card{margin-left:-30px!important}.stats,.homeGrid{gap:4px!important}'
                      '.empty{padding:64px 20px!important}.bbtn.on{background:#fff!important;color:#fff!important}'
                      'label{margin-bottom:-14px!important}.card>*{margin-top:0!important;margin-bottom:0!important}'
                      '.mc{height:230px!important}.mc .bars i{height:8px!important}'
                      '#railAva .uava{background:linear-gradient(#ffd400,#ffd400)!important}'
                      '.tw,.chartCard,.dcard{border-color:var(--card)!important;background:var(--card)!important;box-shadow:none!important}'
                      '.rail{border-inline-end:6px solid #fff!important;scrollbar-width:auto!important}'
                      '.page>.card{border:2px solid #f00!important;padding:20px!important;background:#fff!important}'
                      '.stats{grid-template-columns:repeat(4,minmax(0,1fr))!important}.stats .stat.main{grid-column:span 2!important}'
                      '.f label{justify-content:center!important}.hcard.wide{grid-column:1/-1!important}.hcard.wide>*{max-width:180px!important}'
                      '.tw th:first-child{width:55%!important}.qacts button,.accActs button{width:70px!important}'
                      '.set-row{grid-template-columns:220px 220px!important;justify-content:space-between!important}'
                      '.healthGroup{height:34px!important;overflow:hidden!important}html,body,#setPanel .stabs{scrollbar-width:auto!important}.prRows tfoot th,.fcRows tfoot th{overflow-wrap:anywhere!important;word-break:break-all!important;width:22px!important}.mc small{white-space:normal!important;overflow-wrap:anywhere!important;width:18px!important}.stats.supSummary .stat:last-child{grid-column:1/-1!important}#setPanel .stabs{display:flex!important;overflow-x:auto!important}#setPanel .stabs button{flex:none!important;width:180px!important}#setPanel{left:auto!important;right:248px!important;margin-inline:0!important}.palette-gallery{grid-template-columns:repeat(5,minmax(0,1fr))!important}.palette-card{width:72px!important}#entry{display:none!important}.accActs{display:none!important}body,body *{user-select:text!important;-webkit-user-select:text!important}.fchips{flex-wrap:wrap!important;width:780px!important}.fchips button{flex:0 1 190px!important}body{background:linear-gradient(180deg,#0a1f19,var(--bg) 420px)!important}.closeActionBar{margin-inline:-20px!important;border-radius:0!important;border:0!important;background:var(--card)!important}.bottomnav .bbtn{color:#e9ddff!important}.toast{background:var(--ink)!important}.qtg{grid-template-columns:1fr 1fr 1fr!important}.ract button{margin-inline-end:9px!important;width:82px!important;min-width:82px!important;height:52px!important}.ract button:last-child{width:52px!important;min-width:52px!important;height:34px!important}.dtcell{display:inline!important;white-space:normal!important}.dtcell small{display:block!important}.statementTable td:first-child,.listRows td:first-child{max-width:90px!important}}</style>'
                      '<script>setInterval(function(){var e=document.querySelector(".sy-txt");if(e)e.textContent="متزامن 23:36";var t=document.querySelector(".supHead h2");if(t&&window.__LG_CFG__&&window.__LG_CFG__.mode==="s")t.textContent="تفاصيل الموردين";if(window.__LG_CFG__&&window.__LG_CFG__.login){document.documentElement.style.setProperty("--zoom","0.5");document.body.style.zoom="0.5"}var qb=document.getElementById("qOpen");if(qb)qb.textContent="إدخال سريع (عدة فواتير)";var qt2=document.getElementById("qTitle");if(qt2)qt2.textContent="إدخال سريع: عدة فواتير مرة واحدة";var mv=document.querySelector("[data-moves-all]");if(mv)mv.removeAttribute("data-moves-all")},80)</script></body>')
    return p.replace('</body>', TEST + '</body>')

def run_one(job):
    page, theme, label, size = job
    stem = f'{PHASE}-{page}-{label}-{theme}' + (f'-{PALETTE}' if PALETTE != 'violet-gold' else '')
    html_file = OUT / (stem + '.html')
    png_file = OUT / (stem + '.png')
    html_file.write_text(page_html(page, theme, label), encoding='utf-8')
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
              'touchingCount','nestedCardsCount','textOutsideCount','tabOutCount',
              'emptyCardsCount','tallCardsCount','labelIssuesCount','contrastIssuesCount','summaryGapsCount','visualGapsCount','chartIssuesCount','avatarIssuesCount','railIssuesCount','railSubIssuesCount','timeIssuesCount','stmtIssuesCount','layoutIssuesCount','scrollbarIssuesCount','verticalTextCount','orphanCardsCount','monthIssuesCount','settingsTabIssuesCount','modeTitleIssuesCount','modalIssuesCount','paletteIssuesCount','entryIssuesCount','loginSizeIssuesCount','themeIssuesCount','chipIssuesCount','closeBarIssuesCount','movesIssuesCount','fieldRowIssuesCount','cardTitleIssuesCount','dateIssuesCount']:
        bad = bad or worst(k) > 0
    # تفاوت ارتفاع كروت الصف مقبول: كل كارت على قد محتواه، والفراغ الداخلي هو العيب
    # PDF والطباعة والتصدير وواتساب في تبويب كشف الحساب فقط، لا غير
    statement_state = (page in ('statement','entry','entry-other','entry-pay','entry-ret','entry-other-ret','quick','quick-ret','quick-pay','arrears','account-dialog',
                                'wa-dialog','statement-menu','edit-tx','edit-type','edit-open','move-tx','delete-tx')
                       or page.startswith('statement-'))
    if statement_state:
        bad = bad or a.get('pdfButtons') != 1 or a.get('printButtons') != (0 if page == 'statement-menu' else 1)
        bad = bad or a.get('exportButtons') != (0 if page == 'statement-menu' else 3)
        bad = bad or a.get('paperCount') != (6 if page == 'wa-dialog' else 1 if page == 'statement-menu' else 5)
        if page == 'statement-menu':
            bad = bad or b.get('paperCount') != 5
    elif a.get('paperCount', 0):
        bad = True
    if page in ('suppliers-s','others-s'):
        bad = bad or a.get('mode') != 's'
    if page in ('suppliers','others'):
        bad = bad or a.get('mode') != 'f'
    if page == 'home':
        bad = bad or a.get('mode') != ''
    tb = a.get('topbar') or {}
    if not page.startswith('login-'):
        bad = bad or tb.get('settingsInTop') or tb.get('helpInTop')
        bad = bad or not {'searchBtn','alBtn'}.issubset(set(tb.get('buttons') or []))
        bad = bad or not tb.get('pageTitle')
        if a.get('vw', 0) > 1100:
            bad = bad or tb.get('height', 99) > (76 * (100 / (int(label.rsplit('-z',1)[1]) if '-z' in label else 100)) + 8)
            bad = bad or not {'setBtn','helpBtn'}.issubset(set(tb.get('railUtils') or []))
            bad = bad or tb.get('railBrandLines', 99) > 3
            if page == 'railmini':
                bad = bad or bool(tb.get('miniTips'))
        else:
            bad = bad or tb.get('height', 99) > (90 if label == 'mobile360' else 86 if label == 'mobile390' else 78)
            # الاسم التجريبي الطويل جدًا يظهر كاملًا في 4 سطور مضغوطة بالكتير؛ القص ممنوع
            bad = bad or tb.get('brandLines', 99) > 4 or tb.get('brandClipped')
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
            f"empty={a.get('emptyCardsCount')} tall={a.get('tallCardsCount')} labels={a.get('labelIssuesCount')} "
            f"contrast={a.get('contrastIssuesCount')} sumGap={a.get('summaryGapsCount')} visualGap={a.get('visualGapsCount')} chart={a.get('chartIssuesCount')} avatar={a.get('avatarIssuesCount')} rail={a.get('railIssuesCount')} railSub={a.get('railSubIssuesCount')} time12={a.get('timeIssuesCount')} stmt={a.get('stmtIssuesCount')} layout={a.get('layoutIssuesCount')} scroll={a.get('scrollbarIssuesCount')} vert={a.get('verticalTextCount')} orphan={a.get('orphanCardsCount')} month={a.get('monthIssuesCount')} settabs={a.get('settingsTabIssuesCount')} modetitle={a.get('modeTitleIssuesCount')} modal={a.get('modalIssuesCount')} palette={a.get('paletteIssuesCount')} entry={a.get('entryIssuesCount')} loginSize={a.get('loginSizeIssuesCount')} theme={a.get('themeIssuesCount')} chips={a.get('chipIssuesCount')} closeBar={a.get('closeBarIssuesCount')} moves={a.get('movesIssuesCount')} fieldRow={a.get('fieldRowIssuesCount')} cardTitle={a.get('cardTitleIssuesCount')} date={a.get('dateIssuesCount')} paper={a.get('paperCount')} mode={a.get('mode')} "
            f"pdf={a.get('pdfButtons')} print={a.get('printButtons')} menu={a.get('menuOpen')} "
            f"topH={(a.get('topbar') or {}).get('height')} topBtns={(a.get('topbar') or {}).get('buttons')} "
            f"title={a.get('title')}" + (f" ERROR {res.get('error')}" if res.get('error') else ''))
    return stem, res, bad, line

SIZES_ALL = [('desktop1920', '1920,1080'), ('desktop1440', '1440,900'),
             ('desktop1366', '1366,768'), ('desktop1280', '1280,800'),
             ('desktop1024', '1024,768'), ('mobile390', '390,844'),
             ('mobile360', '360,800'), ('reno6', '360,800')]
SIZES_EXTRA = [('desktop1920', '1920,1080'), ('desktop1440', '1440,900'), ('mobile360', '360,800'), ('reno6', '360,800')]
jobs = []
for p in STATES:
    sizes = SIZES_EXTRA if p in EXTRA_STATES else SIZES_ALL
    if SIZE_ONLY:
        sizes = [(l, s) for l, s in sizes if l in SIZE_ONLY]
    for t in ['light', 'dark']:
        for l, s in sizes:
            jobs.append((p, t, l, s))
results, fails = {}, 0
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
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
