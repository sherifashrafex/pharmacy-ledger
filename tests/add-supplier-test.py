#!/usr/bin/env python3
"""إضافة مورد ومورد أخرى — بيانات تجريبية فقط.
الاستخدام: python3 tests/add-supplier-test.py [desktop|mobile|both|preview]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()
SEED = r"""<script>(function(){
 function d(off){var t=new Date();t.setDate(t.getDate()-off);
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'23:59',dayEntryCheck:'00:00'},
  workday:{day:d(0),startedAt:Date.now()},reviews:[],
  accounts:[{id:'s1',name:'مورد موجود',term:1,tx:[
    {id:'i1',ts:2,type:'inv',no:'101',date:d(1),amount:1000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 if(!localStorage.getItem('ledger-accounts-v1'))
  localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.4');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH)
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $=s=>document.querySelector(s),$$=s=>[].slice.call(document.querySelectorAll(s));
 const db=()=>JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const main=()=>document.getElementById('main').textContent;
 const dlgBtn=t=>$$('.dbtn button').filter(b=>b.textContent.trim()===t)[0];
 window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message||e.error)));
 async function accounts(kind){
   const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(350);
   const pg=$('[data-accpage="'+kind+'"]');
   if(pg&&pg.offsetParent)pg.click();
   else{const t=$('[data-htab="'+kind+'"]');if(t)t.click();
    else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet===kind)[0];if(s)s.click()}}
   await wait(400);}
 async function openAdd(kind){
   await accounts(kind==='oth'?'ot':'co');
   const b=document.querySelector('[data-addacc="'+kind+'"]');
   ok('add button '+kind,!!b);if(b)b.click();await wait(400);
   ok('dialog '+kind,!!document.getElementById('naName'));}
 await wait(800);
 /* اسم فاضي ومكرر: رسالة واضحة والنافذة تفضل مفتوحة */
 await openAdd('sup');
 dlgBtn('إضافة').click();await wait(250);
 ok('empty name blocked',db().accounts.length===1&&!!document.getElementById('naName')&&
   document.getElementById('naErr').textContent.indexOf('اكتب الاسم')>-1);
 document.getElementById('naName').value='مورد موجود';
 dlgBtn('إضافة').click();await wait(250);
 ok('duplicate name blocked',db().accounts.length===1&&!!document.getElementById('naName')&&
   document.getElementById('naErr').textContent.indexOf('موجود قبل كده')>-1);
 /* مورد عادي جديد مع تفعيل رقم الإيصال */
 document.getElementById('naName').value='مورد جديد تجريبي';
 document.getElementById('naRcpt').checked=true;
 dlgBtn('إضافة').click();await wait(600);
 let a=db().accounts.filter(x=>x.name==='مورد جديد تجريبي')[0];
 ok('supplier saved',!!a&&a.kind!=='oth'&&a.payRcpt===true);
 ok('supplier opened',main().indexOf('مورد جديد تجريبي')>-1);
 ok('no page errors supplier',window.__errs.length===0);
 /* مورد أخرى جديد */
 await openAdd('oth');
 document.getElementById('naName').value='مستلزمات تجريبية';
 dlgBtn('إضافة').click();await wait(600);
 a=db().accounts.filter(x=>x.name==='مستلزمات تجريبية')[0];
 ok('other saved',!!a&&a.kind==='oth');
 ok('other opened',main().indexOf('مستلزمات تجريبية')>-1);
 ok('no page errors other',window.__errs.length===0);
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 return R.join('\n')+(window.__errs.length?'\nERRORS '+window.__errs.join(' | '):'');
})()
"""
REOPEN = r"""
(async function(){
 const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);
 const db=JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const names=db.accounts.map(a=>a.name);
 const R=[];
 R.push(((names.indexOf('مورد جديد تجريبي')>-1)?'PASS ':'FAIL ')+'supplier after reopen');
 R.push(((names.indexOf('مستلزمات تجريبية')>-1)?'PASS ':'FAIL ')+'other after reopen');
 return R.join('\n');
})()
"""
CDP = r"""
const {spawn}=require('child_process');
const [chrome,html,w,h]=process.argv.slice(1);
const proc=spawn(chrome,['--headless=new','--no-sandbox',
 '--remote-debugging-port=0','--window-size='+w+','+h,'about:blank'],
 {stdio:['ignore','ignore','pipe']});
let buf='';
proc.stderr.on('data',async d=>{buf+=d;
 const m=buf.match(/DevTools listening on (ws:\/\/\S+)/);
 if(!m||proc._s)return;proc._s=true;
 const ws=new WebSocket(m[1]);let id=0;const pend=new Map();
 const send=(method,params,sid)=>new Promise(r=>{const i=++id;pend.set(i,r);
  ws.send(JSON.stringify({id:i,method,params:params||{},sessionId:sid}))});
 ws.onmessage=e=>{const j=JSON.parse(e.data);
  if(j.id&&pend.has(j.id)){pend.get(j.id)(j.result);pend.delete(j.id)}};
 await new Promise(r=>ws.onopen=r);
 const t=await send('Target.createTarget',{url:'about:blank'});
 const a=await send('Target.attachToTarget',{targetId:t.targetId,flatten:true});
 const sid=a.sessionId;
 await send('Page.enable',{},sid);await send('Runtime.enable',{},sid);
 await send('Emulation.setDeviceMetricsOverride',
   {width:+w,height:+h,deviceScaleFactor:1,mobile:+w<=700},sid);
 await send('Page.navigate',{url:'file://'+html},sid);
 await new Promise(r=>setTimeout(r,2500));
 const run=async expr=>{
  const r=await send('Runtime.evaluate',
   {expression:expr,returnByValue:true,awaitPromise:true},sid);
  console.log(r&&r.exceptionDetails?JSON.stringify(r.exceptionDetails).slice(0,1200)
   :r&&r.result?r.result.value:'?');};
 await run(process.env.TEST_JS);
 if(process.env.SHOT){const s=await send('Page.captureScreenshot',{format:'png'},sid);
  require('fs').writeFileSync(process.env.SHOT,Buffer.from(s.data,'base64'));}
 if(process.env.TEST_JS2){
  await send('Page.reload',{ignoreCache:true},sid);
  await new Promise(r=>setTimeout(r,2500));
  await run(process.env.TEST_JS2);}
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},120000);
"""
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
out = ROOT / 'shots-review' / 'add-supplier.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    base = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
            "await wait(800);"
            "const nav=[].slice.call(document.querySelectorAll('[data-appnav=\"accs\"]')).filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(400);"
            "const pg=document.querySelector('[data-accpage=\"co\"]');"
            "if(pg&&pg.offsetParent)pg.click();else{const s=[].slice.call(document.querySelectorAll('[data-navsheet]')).filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}"
            "await wait(400);document.querySelector('[data-addacc=\"sup\"]').click();await wait(500);"
            "document.getElementById('naName').value='مورد جديد تجريبي';"
            "document.getElementById('naRcpt').checked=true;await wait(250);"
            "return document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK':'FONT?';})()")
    for name, w, h in [('preview-add-supplier-desktop.png','1920','1080'),
                       ('preview-add-supplier-mobile.png','360','800')]:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = base; env['SHOT'] = str(dest)
        r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(name, r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)
sizes = []
if mode in ('desktop', 'both'): sizes.append(('desktop1920', '1920', '1080'))
if mode in ('mobile', 'both'): sizes.append(('reno6', '360', '800'))
fails = 0
for label, w, h in sizes:
    env = dict(os.environ); env['TEST_JS'] = TEST; env['TEST_JS2'] = REOPEN
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                       capture_output=True, text=True, timeout=180, env=env)
    print('==', label); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:]))
    fails += r.stdout.count('FAIL ')
print('add-supplier:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
