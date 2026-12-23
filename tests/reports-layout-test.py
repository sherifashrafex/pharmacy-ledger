#!/usr/bin/env python3
"""فحص تنسيق صفحات التقارير ببيانات تجريبية صعبة، ولقطات قبل/بعد بخط Shamel.
الاستخدام: python3 tests/reports-layout-test.py [before|after]
يبني الصفحة في الذاكرة من المصدر الحالي، ولا يلمس dist أو build.json."""
import importlib.util, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
PHASE = sys.argv[1] if len(sys.argv) > 1 else 'after'
OUT = ROOT / 'shots-reports-layout'; OUT.mkdir(exist_ok=True)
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
   term:i%4===0?14:(i%3)+1,phone:'01001234567',tx:[]};
  if(oth)a.kind='oth';
  if(i===1)a.invToday=1;
  if(i===2)a.debtLimit=1000;
  a.tx.push({id:'a'+i+'o',ts:1,type:'open',no:'OPEN-'+i,date:dm(7,3),amount:big?-1234567.89:987654.32,note:longNote});
  for(var mo=6;mo>=0;mo--){
   a.tx.push({id:'a'+i+'i'+mo,ts:10+mo,type:'inv',no:'INV-2026-'+i+'-'+mo+'-987654321',date:dm(mo,8),amount:big?12345678.90:765432.10,note:mo===0?longNote:''});
   a.tx.push({id:'a'+i+'r'+mo,ts:20+mo,type:'ret',no:'RET-2026-'+i+'-'+mo+'-123456789',date:dm(mo,12),amount:big?123456.78:12345.67,note:''});
   a.tx.push({id:'a'+i+'p'+mo,ts:30+mo,type:'pay',no:'PAY-2026-'+i+'-'+mo,date:dm(mo,15),amount:big?9876543.21:543210.98,note:mo===0?longNote:'',pm:mo%2?'trf':''});
  }
  /* حركات يوم الشغل بكل التواريخ: عادي امبارح، مستثناة النهاردة، أخرى النهاردة */
  a.tx.push({id:'a'+i+'di',ts:90,type:'inv',no:'DAY-INV-'+i,date:oth||i===1?d(0):d(1),amount:big?123456789.12:1234567.89,note:longNote});
  a.tx.push({id:'a'+i+'dr',ts:91,type:'ret',no:'DAY-RET-'+i,date:oth?d(0):d(1),amount:big?1234567.89:12345.67,note:longNote});
  a.tx.push({id:'a'+i+'dp',ts:92,type:'pay',no:'DAY-PAY-'+i,date:d(0),amount:big?98765432.10:987654.32,note:longNote,pm:i%2?'trf':''});
  /* تسوية: رصيد سابق بتاريخ اليوم وفاتورة عادية بتاريخ اليوم */
  if(i<3){
   a.tx.push({id:'a'+i+'so',ts:93,type:'open',no:'',date:d(0),amount:555555.55,note:longNote});
   a.tx.push({id:'a'+i+'si',ts:94,type:'inv',no:'SETTLE-'+i,date:d(0),amount:777777.77,note:longNote});
  }
  accounts.push(a);
 }
 /* رقم مكرر لتنبيه صحة في التقفيل */
 accounts[0].tx.push({id:'dup1',ts:95,type:'inv',no:'204213',date:d(20),amount:111111.11,note:longNote});
 accounts[0].tx.push({id:'dup2',ts:96,type:'inv',no:'204213',date:d(19),amount:222222.22,note:longNote});
 var db={sel:null,grace:7,pname:'صيدلية الشفاء الكبرى لخدمات الدواء والمستلزمات الطبية على مدار الساعة',
  settings:{dayStart:'02:00',dayEntryCheck:'00:00'},accounts:accounts,trash:[],del:[],log:[],
  audit:[{id:'au1',ts:Date.now()-3600000,act:'حذف حركة',u:'مدير الحسابات التجريبي',acc:longName,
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
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.2.10');
 localStorage.setItem('ledger-zoom-v4','100');
 var cfg=window.__RL_CFG__||{};
 localStorage.setItem('ledger-theme',cfg.theme||'light');
 document.documentElement.setAttribute('data-theme',cfg.theme||'light');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

# تنقل + قياسات + فتح القوائم والتفاصيل، ويرجع JSON في #rltest
TEST = r"""<script>
(async function(){
 var cfg=window.__RL_CFG__||{},page=cfg.page;
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
 function vis(el){if(!el)return false;var r=el.getBoundingClientRect(),cs=getComputedStyle(el);
  return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'}
 function nav(k){var b=$$('[data-appnav="'+k+'"]').filter(vis)[0];if(b)b.click()}
 async function goReports(p){
  if(innerWidth>1100){nav('reports');await wait(200);
   var b=document.querySelector('[data-reppage="'+p+'"]');if(b)b.click()}
  else{nav('more');await wait(200);
   var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='sum'})[0];if(s)s.click();await wait(200);
   var s2=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet===p})[0];if(s2)s2.click()}
  await wait(450)}
 async function goClose(){
  if(innerWidth>1100)nav('close');
  else{nav('more');await wait(200);
   var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='close'})[0];if(s)s.click()}
  await wait(450)}
 async function goMonthly(){
  nav('accs');await wait(250);
  var b=$$('[data-accpage="co"]').filter(vis)[0];
  if(b)b.click();
  else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(s)s.click()}
  await wait(350);
  var row=document.querySelector('#hb tr[data-id="a0"]');if(row)row.click();await wait(450);
  var mo=document.querySelector('#aTabs [data-tab="mo"]');if(mo)mo.click();await wait(450)}
 function label(el){
  var t=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,42);
  return el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ').join('.'):'')+' «'+t+'»'}
 function metrics(){
  var main=document.getElementById('main'),out={page:page,vw:innerWidth,vh:innerHeight,
   docOverflow:document.documentElement.scrollWidth-innerWidth,
   mainOverflow:main.scrollWidth-main.clientWidth,
   outside:[],clipped:[],tableScroll:[],overlaps:[],nestedCards:[],statRows:[]};
  var els=$$('#main *').filter(vis);
  els.forEach(function(el){
   var r=el.getBoundingClientRect(),cs=getComputedStyle(el);
   if(r.left<-1||r.right>innerWidth+1){
    if(!el.closest('.tw')||el.classList.contains('tw'))
     out.outside.push({el:label(el),left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width)})}
   var clipX=el.scrollWidth>el.clientWidth+1&&(cs.overflowX==='hidden'||cs.textOverflow==='ellipsis');
   var clipY=el.scrollHeight>el.clientHeight+1&&cs.overflowY==='hidden';
   if((clipX||clipY)&&el.children.length===0&&(el.textContent||'').trim())
    out.clipped.push({el:label(el),sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight});
   if(el.classList.contains('tw')&&el.scrollWidth>el.clientWidth+1)
    out.tableScroll.push({el:label(el),sw:el.scrollWidth,cw:el.clientWidth});
   if(el.classList.contains('card')&&el.parentElement&&el.parentElement.closest('.card')){
    var b=parseFloat(cs.borderTopWidth)||0,p=parseFloat(cs.paddingTop)||0;
    if(b>0&&p>0)out.nestedCards.push({el:label(el),border:b,padding:p})}
  });
  /* تداخل عناصر شقيقة ظاهرة (أزرار/كروت/إحصائيات) */
  $$('#main .stats,#main .dayTools,#main .prTools,#main .accountTools,#main .closeTools,#main .closeStats,#main .closeChecksBar,#main .closeSnapGrid').forEach(function(box){
   var kids=$$(':scope > *',box).filter(vis);
   for(var i=0;i<kids.length;i++)for(var j=i+1;j<kids.length;j++){
    var a=kids[i].getBoundingClientRect(),b=kids[j].getBoundingClientRect();
    var ox=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    var oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    if(ox>2&&oy>2)out.overlaps.push({a:label(kids[i]),b:label(kids[j]),ox:Math.round(ox),oy:Math.round(oy)})}
   if(box.classList.contains('stats')||box.classList.contains('closeStats')){
    var rows={};kids.forEach(function(k){var r=k.getBoundingClientRect();
     var key=Math.round(r.top);(rows[key]=rows[key]||[]).push(Math.round(r.height))});
    Object.keys(rows).forEach(function(k){var hs=rows[k];
     out.statRows.push({top:+k,heights:hs,spread:Math.max.apply(null,hs)-Math.min.apply(null,hs)})})}
  });
  out.pdfButtons=$$('#main [data-act="pdf"]').length;
  out.printButtons=$$('#main [data-act="print"]').length;
  out.title=(document.querySelector('#main h1')||{}).textContent||'';
  ['outside','clipped','tableScroll','overlaps','nestedCards'].forEach(function(k){
   out[k+'Count']=out[k].length;out[k]=out[k].slice(0,14)});
  return out}
 try{
  await wait(1000);
  if(page==='sum'||page==='pr'||page==='fc')await goReports(page);
  else if(page==='day'){nav('day');await wait(500)}
  else if(page==='close')await goClose();
  else if(page==='monthly')await goMonthly();
  /* افتح التفاصيل والقوائم عشان تتقاس وهي مفتوحة */
  $$('#main details').forEach(function(d){d.open=true});
  await wait(250);
  var before=metrics();
  var dd=document.querySelector('#main .dd [data-ddt]');
  if(dd){dd.scrollIntoView({block:'center'});await wait(200);dd.click();await wait(350)}
  var after=metrics();
  after.menuOpen=!!document.querySelector('#main .dd.open .ddm');
  var menu=document.querySelector('#main .dd.open .ddm');
  if(menu){var mr=menu.getBoundingClientRect();
   after.menuRect={left:Math.round(mr.left),right:Math.round(mr.right),top:Math.round(mr.top),bottom:Math.round(mr.bottom)}}
  window.__RL_RESULT__={before:before,after:after};
 }catch(e){window.__RL_RESULT__={error:String(e&&e.message||e),page:page}}
 var d=document.createElement('div');d.id='rlready';d.textContent='READY';document.body.appendChild(d);
})();
</script>"""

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
  for (let i=0;i<60;i++){
    const r = await send('Runtime.evaluate',
      {expression:"!!document.getElementById('rlready')", returnByValue:true}, sid);
    if (r && r.result && r.result.value) break;
    await new Promise(r2 => setTimeout(r2, 300));
  }
  const fe = await send('Runtime.evaluate', {expression:
    "document.fonts.load('16px ShamelSans').then(function(){return document.fonts.check('16px ShamelSans')})",
    awaitPromise:true, returnByValue:true}, sid);
  const fontOk = fe && fe.result && fe.result.value === true;
  console.log('FONT ShamelSans loaded=' + fontOk);
  if (!fontOk) { ws.close(); proc.kill(); process.exit(2); }
  const res = await send('Runtime.evaluate',
    {expression:"JSON.stringify(window.__RL_RESULT__||{})", returnByValue:true}, sid);
  console.log('RLRESULT ' + (res && res.result ? res.result.value : '{}'));
  await send('Runtime.evaluate', {expression:"window.scrollTo(0,0)"}, sid);
  await new Promise(r => setTimeout(r, 250));
  const shot = await send('Page.captureScreenshot', {format:'png'}, sid);
  fs.writeFileSync(png, Buffer.from(shot.data, 'base64'));
  ws.close(); proc.kill(); process.exit(0);
});
setTimeout(() => { proc.kill(); process.exit(1); }, 60000);
"""

def page_html(page, theme):
    cfg = "<script>window.__RL_CFG__={page:'%s',theme:'%s'};</script>" % (page, theme)
    p = HTML.replace('url(ShamelSans.ttf)', 'url(file://' + str(FONT) + ')')
    p = p.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
    return p.replace('</body>', TEST + '</body>')

PAGES = ['sum', 'pr', 'fc', 'monthly', 'day', 'close']
results, fails = {}, 0
for page in PAGES:
    for theme in ['light', 'dark']:
        for label, size in [('desktop', '1440,900'), ('mobile', '390,844')]:
            stem = f'{PHASE}-{page}-{label}-{theme}'
            html_file = OUT / (stem + '.html')
            png_file = OUT / (stem + '.png')
            html_file.write_text(page_html(page, theme), encoding='utf-8')
            w, h = size.split(',')
            run = subprocess.run(['node', '-e', CDP_JS, CHROME, str(html_file), str(png_file), w, h],
                                 capture_output=True, text=True, timeout=180)
            font = [l for l in run.stdout.splitlines() if l.startswith('FONT')]
            raw = [l[9:] for l in run.stdout.splitlines() if l.startswith('RLRESULT ')]
            try:
                res = json.loads(raw[0]) if raw else {'error': 'no result'}
            except Exception as e:
                res = {'error': 'bad json ' + str(e)}
            results[stem] = res
            a = res.get('after') or {}
            bad = (res.get('error') or a.get('docOverflow', 99) > 1 or a.get('outsideCount', 99)
                   or a.get('clippedCount', 99) or a.get('overlapsCount', 99)
                   or a.get('nestedCardsCount', 99))
            # الورق كله في كشف الحساب بس: ولا صفحة تقارير فيها PDF أو طباعة
            if a.get('pdfButtons', 0) or a.get('printButtons', 0):
                bad = True
            if run.returncode or not png_file.exists() or png_file.stat().st_size < 5000:
                bad = True
            print(stem, font, 'docOv=', a.get('docOverflow'), 'outside=', a.get('outsideCount'),
                  'clipped=', a.get('clippedCount'), 'tableScroll=', a.get('tableScrollCount'),
                  'overlaps=', a.get('overlapsCount'), 'nested=', a.get('nestedCardsCount'),
                  'pdf=', a.get('pdfButtons'), 'print=', a.get('printButtons'),
                  'menu=', a.get('menuOpen'), 'title=', a.get('title'),
                  ('ERROR ' + str(res.get('error'))) if res.get('error') else '')
            if bad:
                fails += 1
(OUT / (PHASE + '-metrics.json')).write_text(
    json.dumps(results, ensure_ascii=False, indent=1), encoding='utf-8')
print('REPORTS-LAYOUT', PHASE, 'ALL PASS' if fails == 0 else f'{fails} FAILING STATES')
sys.exit(1 if fails else 0)
