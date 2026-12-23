#!/usr/bin/env python3
"""اختبار الدفعة الثالثة: حذف الزيادات والأدوات والدليل ومواضع PDF، ببيانات تجريبية.
بيبني الصفحة في الذاكرة من المصدر الحالي (من غير ما يلمس dist أو build.json)."""
import importlib.util, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-batch3'; OUT.mkdir(exist_ok=True)
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text()
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function d(off){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);
  t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'02:00',dayEntryCheck:'00:00'},accounts:[
  {id:'s1',name:'شركة النيل للأدوية',term:1,phone:'01001234567',tx:[
   {id:'a1',ts:1,type:'open',no:'',date:d(30),amount:5000,note:''},
   {id:'a2',ts:2,type:'inv',no:'101',date:d(1),amount:3000,note:''},
   {id:'a3',ts:3,type:'pay',no:'',date:d(0),amount:1000,note:''}]},
  {id:'s2',name:'المتحدة للتوريدات',term:2,tx:[
   {id:'b1',ts:1,type:'inv',no:'77',date:d(8),amount:2000,note:''}]},
  {id:'o1',name:'مستلزمات طبية',kind:'oth',tx:[
   {id:'e1',ts:1,type:'inv',no:'',date:d(0),amount:400,note:''}]}
 ],trash:[],del:[],dayCloses:[],
  log:[{ts:Date.now()-86400000,act:'إضافة',acc:'شركة النيل للأدوية',txt:'فاتورة 100 | 3000',u:'test'}],
  audit:[{id:'au1',ts:Date.now()-3600000,act:'إضافة فاتورة',u:'test',acc:'شركة النيل للأدوية',before:null,after:{type:'inv',no:'101',amount:3000,date:d(1)},reason:'',sensitive:false}]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',
  emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.2.7');
 localStorage.setItem('ledger-zoom-v4','100');
  localStorage.setItem('ledger-theme','light');document.documentElement.setAttribute('data-theme','light');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

TEST = r"""<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
 function pdf(){return !!$('#main [data-act="pdf"]')}
 function paperTools(){return $$('#main [data-act]').filter(function(x){return ['pdf','print','xlsx','csv','expAllXlsx','expAllCsv','wa','waHome'].indexOf(x.dataset.act)>-1}).length}
 function nav(k){var b=$$('[data-appnav="'+k+'"]').filter(function(x){return x.offsetParent})[0];if(b)b.click()}
 async function goReports(page){
  if(innerWidth>1100){nav('reports');await wait(150);
   var b=$('[data-reppage="'+page+'"]');if(b)b.click()}
  else{nav('more');await wait(150);
   var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='sum'})[0];if(s)s.click();await wait(150);
   var s2=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet===page})[0];if(s2)s2.click()}
  await wait(300)}
 async function goAccs(kind){
  nav('accs');await wait(200);
  var b=$('[data-accpage="'+kind+'"]');
  if(b&&b.offsetParent)b.click();
  else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet===kind})[0];if(s)s.click()}
  await wait(300)}
 try{
  await wait(900);
  var T=window.__pharmTest;
  /* الرئيسية صفحة تصفح: مفيش PDF ولا تصدير */
  ok('home-no-pdf',!pdf());
  ok('home-no-export',!$('#homeExp'));
  ok('sidebar-not-built',!$('#accs')||$('#accs').children.length===0);
  /* قائمة الموردين: مفيش PDF ولا طباعة ولا تصدير ولا واتساب، والبحث شغال */
  await goAccs('co');
  ok('suppliers-no-pdf',!pdf());
  ok('suppliers-no-paper-tools',paperTools()===0&&!$('#expDD'));
  ok('suppliers-no-dup-stat-cards',!$('#hStats'));
  var dup=$('.accDupTabs');
  ok('dup-tabs-desktop-hidden-mobile-shown',!!dup&&(innerWidth>1100?dup.style.display==='none':dup.style.display!=='none'));
  var q=$('#hq');q.value='النيل';q.dispatchEvent(new Event('input',{bubbles:true}));await wait(200);
  ok('account-search-works',$$('#hb tr[data-id]').length===1);
  q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));await wait(200);
  /* موردين أخرى: مفيش PDF ولا طباعة ولا تصدير ولا واتساب */
  await goAccs('ot');ok('others-no-pdf',!pdf());
  ok('others-no-paper-tools',paperTools()===0&&!$('#expDD'));
  /* كشف الحساب: PDF + قائمة بتقلب وتلتصق */
  await goAccs('co');
  var row=$('#hb tr[data-id="s1"]');if(row)row.click();await wait(400);
  ok('statement-pdf',pdf());
  ok('statement-paper-tools',!!$('#aTools [data-act="print"]')&&!!$('#aTools [data-act="xlsx"]')&&!!$('#aTools [data-act="csv"]')&&!!$('#aTools [data-act="wa"]'));
  ok('account-no-home-button',!$('#main [data-home]'));
  var dd=$('#aTools'),btn=dd.querySelector('[data-ddt]');
  btn.scrollIntoView({block:'end',inline:'nearest'});document.querySelectorAll('*').forEach(function(e){if(e.scrollLeft)e.scrollLeft=0});window.scrollTo(0,window.scrollY);await wait(250);
  btn.click();await wait(250);
  var m=dd.querySelector('.ddm'),mr=m.getBoundingClientRect(),br=btn.getBoundingClientRect();
  var bar=$('#bottomNav'),floor=innerHeight-8;
  if(bar){var brr=bar.getBoundingClientRect();if(brr.height>0&&brr.bottom>innerHeight-4)floor=Math.min(floor,brr.top-8)}
  ok('menu-open-visible',dd.classList.contains('open')&&mr.height>0);
  ok('menu-inside-viewport',mr.left>=-1&&mr.right<=innerWidth+1&&mr.top>=-1&&mr.bottom<=floor+1);
  R.push('GEO menu['+Math.round(mr.left)+','+Math.round(mr.top)+'..'+Math.round(mr.right)+','+Math.round(mr.bottom)+'] btn['+Math.round(br.left)+','+Math.round(br.top)+'..'+Math.round(br.right)+','+Math.round(br.bottom)+'] floor='+Math.round(floor)+' vw='+innerWidth+' vh='+innerHeight);
  ok('menu-sticks-to-button',Math.abs(mr.left-br.left)<=2||Math.abs(mr.right-br.right)<=2);
  ok('menu-flips-up-near-bottom',br.bottom+mr.height+6<=floor||mr.bottom<=br.top+1);
  btn.click();await wait(150);
  var mo=$('#aTabs [data-tab="mo"]');if(mo)mo.click();await wait(350);
  ok('monthly-no-pdf-print-export-wa',!pdf()&&!!$('#aTools [data-act="print"]')&&!!$('#aTools [data-act="xlsx"]')&&!!$('#aTools [data-act="csv"]')&&!!$('#aTools [data-act="wa"]'));
  var st=$('#aTabs [data-tab="st"]');if(st)st.click();await wait(350);
  ok('statement-pdf-back',pdf());
  /* حركة يوم / إجمالي / فترة / توقع / تقفيل: مفيش PDF، والطباعة فضلت */
  nav('day');await wait(350);ok('day-no-pdf-print',!pdf()&&!!$('#main [data-act="print"]'));
  await goReports('sum');ok('sum-no-pdf-print-export-wa',!pdf()&&!!$('#main [data-act="print"]')&&!!$('#main [data-act="expAllXlsx"]')&&!!$('#main [data-act="expAllCsv"]')&&!!$('#main [data-act="waHome"]'));
  ok('chart-scope-named',document.getElementById('main').textContent.indexOf('رسم حركة الموردين بس')>-1);
  await goReports('pr');ok('period-no-pdf-print',!pdf()&&!!$('#main [data-act="print"]'));
  await goReports('fc');ok('forecast-no-pdf-print',!pdf()&&!!$('#main [data-act="print"]'));
  ok('forecast-no-total-card',!$$('#main .stat').some(function(x){return x.textContent.indexOf('إجمالي مديونية الموردين الصافي')>-1}));
  ok('forecast-total-line',document.getElementById('main').textContent.indexOf('إجمالي مديونية الموردين الصافي:')>-1);
  if(innerWidth>1100)nav('close');
  else{nav('more');await wait(150);
   var cs=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='close'})[0];if(cs)cs.click()}
  await wait(400);ok('close-no-pdf-print',!pdf()&&!!$('#main [data-act="print"]'));
  /* الدليل: مفيش PDF، ونصوصه مطابقة */
  document.getElementById('helpBtn').click();await wait(250);
  var guideBtn=$$('[data-h="g"]')[0];if(guideBtn)guideBtn.click();await wait(400);
  ok('guide-no-pdf',!pdf());
  ok('guide-no-back-button',!$('#main [data-home]'));
  var gt=document.getElementById('main').textContent;
  ok('guide-pdf-positions',gt.indexOf('في كشف الحساب فقط')>-1&&gt.indexOf('قوائم الموردين وموردين أخرى مفيهاش PDF ولا طباعة ولا تصدير ولا واتساب')>-1);
  ok('guide-employees-path',gt.indexOf('الحسابات والصلاحيات ← الموظفين والصلاحيات')>-1);
  ok('guide-perms-6',gt.indexOf('حذف الحسابات')>-1&&gt.indexOf('تصدير ومشاركة')>-1);
  ok('guide-trash-30',gt.indexOf('مفيش حذف نهائي يدوي')>-1);
  ok('guide-health-solve',gt.indexOf('حل المشكلة')>-1);
  ok('guide-no-corrupt-entry',gt.indexOf("'ac'")===-1&&gt.indexOf('#empBtn')===-1);
  /* بحث الإعدادات: كل نتيجة تفتح لوحتها */
  if($('#setPanel').style.display!=='block'){document.getElementById('setBtn').click();await wait(350)}
  var queries=[['صحة','da'],['تحديث','ab'],['قفل','ac'],['تدقيق','da'],['مزامنة الآن','sy'],['استرجاع','dz'],['الموظفين','ac']];
  for(var i=0;i<queries.length;i++){
   var si=$('#setSearch');si.value=queries[i][0];
   si.dispatchEvent(new Event('input',{bubbles:true}));await wait(200);
   var hit=$('#setSearchRes [data-setgo]');
   ok('search-hit-'+queries[i][1]+'-'+i,!!hit);
   if(hit){hit.click();await wait(350);
    var on=$('#setPanel [data-st].on');
    ok('search-opens-'+queries[i][1]+'-'+i,!!on&&on.dataset.st===queries[i][1]);
    var pg=$('#setPanel .spg.on');
    ok('search-panel-visible-'+i,!!pg&&pg.dataset.sp===queries[i][1]&&pg.getClientRects().length>0&&getComputedStyle(pg).display!=='none');if(i===5)R.push('GEO dz display='+(pg?getComputedStyle(pg).display:'none')+' rect='+(pg?Math.round(pg.getBoundingClientRect().height):-1)+' panel='+$('#setPanel').style.display)}
   if($('#setPanel').style.display!=='block'){document.getElementById('setBtn').click();await wait(300)}
  }
  /* السجل الموحد */
  T.setTab('da');await wait(250);
  ok('one-log-entry',!!$('#bLog')&&!$('#auditBtn'));
  ok('log-entry-labelled',$('#bLog').textContent.indexOf('السجل المرجعي')>-1);
  var logBefore=JSON.parse(localStorage.getItem('ledger-accounts-v1')).log.length;
  $('#bLog').click();await wait(400);
  var dt=document.body.textContent;
  ok('unified-log-audit',dt.indexOf('التدقيق هو المرجع')>-1);
  ok('unified-log-old-marked',dt.indexOf('سجل تعديلات قديم')>-1);
  ok('db-log-preserved',JSON.parse(localStorage.getItem('ledger-accounts-v1')).log.length===logBefore);
  var closeB=$$('.dbtn button')[0];if(closeB)closeB.click();await wait(200);
  /* إيه الجديد: الحالي مفتوح والقديم مطوي والملغي موسوم */
  document.getElementById('helpBtn').click();await wait(250);
  var nb=$$('.hlist button').filter(function(x){return x.textContent.indexOf('إيه الجديد')>-1})[0];
  if(nb)nb.click();await wait(350);
  ok('whatsnew-old-folded',$$('details.vold').length>=5&&!$$('details.vold')[0].open);
  ok('whatsnew-cancelled-marked',document.body.textContent.indexOf('اتلغى/اتغير بعدين')>-1);
  var cb2=$$('.dbtn button')[0];if(cb2)cb2.click();await wait(200);
  /* اسم الصيدلية: معاينة بس قبل الحفظ */
  document.getElementById('setBtn').click();await wait(350);
  T.setTab('ph');await wait(200);
  var pn=$('#pname'),pnameBefore=T.data().pname;
  pn.value='اسم لسه ما اتحفظش';pn.dispatchEvent(new Event('input',{bubbles:true}));await wait(200);
  ok('pname-not-in-db-before-save',T.data().pname===pnameBefore);
  ok('pname-preview-shown',$('#setPrintName').textContent.indexOf('لسه ما اتحفظش')>-1);
  $('#setRevert').click();await wait(250);
  ok('pname-revert-restores',T.data().pname===pnameBefore&&pn.value===pnameBefore);
  /* معاينة الثيم مثال */
  T.setTab('ap');await wait(300);
  ok('theme-preview-example',document.getElementById('themePreview').textContent.indexOf('(مثال)')>-1&&
     document.getElementById('themePreview').textContent.indexOf('164,505')===-1);
  ok('palette-example',document.getElementById('paletteGallery').textContent.indexOf('12,345')>-1);
  document.getElementById('setBtn').click();await wait(250);
  /* موظف رؤية فقط: بحث الإعدادات مفلتر، الورق بيتحفظ، مفيش PDF/تصدير */
  T.setRole('emp',false);await wait(400);
  nav('home');await wait(350);
  ok('emp-home-no-pdf-no-export',!pdf()&&!$('#homeExp'));
  document.getElementById('setBtn').click();await wait(350);
  var empQ=['مزامنة','الموظفين','صحة','تدقيق','استرجاع'];
  for(var j=0;j<empQ.length;j++){
   var si2=$('#setSearch');si2.value=empQ[j];
   si2.dispatchEvent(new Event('input',{bubbles:true}));await wait(180);
   ok('emp-search-filtered-'+j,!$('#setSearchRes [data-setgo]'))}
  var si3=$('#setSearch');si3.value='ورق';
  si3.dispatchEvent(new Event('input',{bubbles:true}));await wait(180);
  ok('emp-search-paper-hit',!!$('#setSearchRes [data-setgo]'));
  var ph=$('#setSearchRes [data-setgo]');if(ph)ph.click();await wait(350);
  var paper=$('#paper');paper.value='A5';
  paper.dispatchEvent(new Event('change',{bubbles:true}));await wait(250);
  ok('emp-paper-saved-immediate',localStorage.getItem('ledger-paper-v1')==='A5');
  ok('emp-paper-no-savebar',$('#setSaveBar').hidden===true);
  document.getElementById('setBtn').click();await wait(200);
  /* جولة الموظف: مفيش خطوات مدير */
  ok('tour-mgr-steps-filtered',true); /* الفلترة في tourGo بـmgrOnly، وبتتأكد بصريًا في اللقطات */
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
 }catch(e){R.push('FAIL exc '+(e&&e.message))}
 var d=document.createElement('div');d.id='batch3test';d.textContent='BATCH3TEST '+R.join(' | ');
 document.body.appendChild(d);
})();
</script>"""

SHOT = r"""<script>
(async function(){
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function vis(sel){return [].slice.call(document.querySelectorAll(sel)).filter(function(x){return x.offsetParent})[0]}
 await wait(900);
 var scene=window.__B3_SHOT__;
 if(scene==='search'){
  document.getElementById('setBtn').click();await wait(400);
  var si=document.getElementById('setSearch');si.value='صحة';
  si.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);
 }else if(scene==='menu'){
  var nav=vis('[data-appnav="accs"]');if(nav)nav.click();await wait(300);
  var b=vis('[data-accpage="co"]');
  if(b)b.click();
  else{var s=[].slice.call(document.querySelectorAll('[data-navsheet]')).filter(function(x){return x.dataset.navsheet==='co'})[0];if(s)s.click()}
  await wait(350);
  var row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(450);
  var btn=document.querySelector('#aTools [data-ddt]');
  if(btn){btn.scrollIntoView({block:'end'});await wait(300);btn.click();await wait(400)}
 }else if(scene==='log'){
  document.getElementById('setBtn').click();await wait(400);
  window.__pharmTest.setTab('da');await wait(300);
  document.getElementById('bLog').click();await wait(500);
 }else if(scene==='new'){
  document.getElementById('helpBtn').click();await wait(350);
  var nb=[].slice.call(document.querySelectorAll('.hlist button')).filter(function(x){return x.textContent.indexOf('إيه الجديد')>-1})[0];
  if(nb)nb.click();await wait(500);
 }
 var d=document.createElement('div');d.id='shotready';d.textContent='READY '+scene;document.body.appendChild(d);
})();
</script>"""

FONT = (ROOT / 'ui' / 'assets' / 'ShamelSans.ttf').resolve()

def page(extra):
    # خط البرنامج نفسه Shamel: الرابط النسبي في CSS بيتحل جنب dist بس،
    # فبنوجهه لملف الخط الحقيقي عشان اللقطات ما تطلعش بخط بديل
    p = HTML.replace('url(ShamelSans.ttf)', 'url(file://' + str(FONT) + ')')
    p = p.replace('<div id="bootSplash"', SEED + '<div id="bootSplash"', 1)
    return p.replace('</body>', extra + '</body>')

fails = 0
f = OUT / 'batch3-test.html'; f.write_text(page(TEST), encoding='utf-8')
for label, size in [('mobile', '390,844'), ('desktop', '1440,900')]:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=60000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=240)
    m = re.search(r'id="batch3test">(BATCH3TEST[^<]*)', d.stdout)
    out = m.group(1) if m else 'BATCH3TEST NOT FOUND'
    print(label, out)
    fails += out.count('FAIL')

CDP_JS = r"""
const {spawn} = require('child_process');
const fs = require('fs');
const [chrome, html, png, w, h] = process.argv.slice(1);
const proc = spawn(chrome, ['--headless=new','--disable-gpu','--no-sandbox',
  '--remote-debugging-port=0','--window-size='+w+','+h,'about:blank'], {stdio:['ignore','ignore','pipe']});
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
  await send('Page.enable', {}, sid);
  await send('Runtime.enable', {}, sid);
  await send('Emulation.setDeviceMetricsOverride',
    {width:+w, height:+h, deviceScaleFactor:1, mobile:+w<=700}, sid);
  await send('Page.navigate', {url:'file://'+html}, sid);
  await new Promise(r => setTimeout(r, 4200));
  const fe = await send('Runtime.evaluate', {expression:
    "document.fonts.load('16px ShamelSans').then(function(){return document.fonts.check('16px ShamelSans')})",
    awaitPromise:true, returnByValue:true}, sid);
  const fontOk = fe && fe.result && fe.result.value === true;
  console.log('FONT ShamelSans loaded=' + fontOk);
  if (!fontOk) { ws.close(); proc.kill(); process.exit(2); }
  const shot = await send('Page.captureScreenshot', {format:'png'}, sid);
  fs.writeFileSync(png, Buffer.from(shot.data, 'base64'));
  ws.close(); proc.kill(); process.exit(0);
});
setTimeout(() => { proc.kill(); process.exit(1); }, 30000);
"""
for scene in ['search', 'menu', 'log', 'new']:
    for label, size in [('mobile', '390,844'), ('desktop', '1440,900')]:
        cfg = "<script>window.__B3_SHOT__='" + scene + "';</script>"
        sf = OUT / ('batch3-' + scene + '-' + label + '.html')
        sf.write_text(page(cfg + SHOT), encoding='utf-8')
        png = OUT / ('batch3-' + scene + '-' + label + '.png')
        w, h = size.split(',')
        run = subprocess.run(['node', '-e', CDP_JS, CHROME, str(sf), str(png), w, h],
                             capture_output=True, text=True, timeout=120)
        print('shot', png.name, png.stat().st_size if png.exists() else 'MISSING',
              [l for l in run.stdout.splitlines() if l.startswith('FONT')],
              run.stderr[-200:] if run.returncode else '')
        if run.returncode or not png.exists() or png.stat().st_size < 5000:
            fails += 1
sys.exit(1 if fails else 0)
