#!/usr/bin/env python3
"""تنسيق السجل المرجعي — بيانات تجريبية شبه صورة شريف.
الاستخدام: python3 tests/audit-layout-test.py [desktop|mobile|both|preview]"""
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
 var now=Date.now();
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'23:59',dayEntryCheck:'00:00'},
  workday:{day:d(0),startedAt:now},reviews:[],
  accounts:[{id:'s1',name:'مورد تجريبي',term:1,tx:[]}],
  trash:[],del:[],dayCloses:[],
  audit:[
   {id:'a1',ts:now,act:'فتح منطقة الخطر',u:'manager',acc:'manager',before:null,after:null,reason:'',sensitive:false},
   {id:'a2',ts:now-360000,u:'manager',act:'إضافة دفع',acc:'بيور تجريبي',before:null,
    after:{type:'pay',no:'4220',amount:3000,date:d(0)},reason:'',sensitive:false},
   {id:'a3',ts:now-720000,u:'manager',act:'تعديل مبلغ',acc:'الهضبة تجريبي',
    before:{type:'inv',no:'14983',amount:2500,date:d(1)},
    after:{type:'inv',no:'14983',amount:3000,date:d(1)},reason:'تصحيح مبلغ',sensitive:true}],
  log:[
   {ts:now-180000,u:'manager',act:'إضافة دفع',acc:'بيور تجريبي',
    txt:'دفع | 3000 | '+d(0)},
   {ts:now-540000,u:'manager',act:'إضافة مرتجع',acc:'فيوتشر تجريبي',
    txt:'مرتجع 10482 | 650 | '+d(1)+'  ←  مرتجع 10482 | 700 | '+d(1)}]};
 if(!localStorage.getItem('ledger-accounts-v1'))
  localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.4');
 localStorage.setItem('ledger-palette','burgundy-rose');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH)
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $$=s=>[].slice.call(document.querySelectorAll(s));
 window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message||e.error)));
 await wait(900);
 if(window.__AUDIT_DARK__){document.documentElement.setAttribute('data-theme','dark')}
 document.getElementById('bLog').click();await wait(500);
 const rows=$$('.auditRows tbody tr');
 ok('rows shown',rows.length===5);
 ok('audit dialog wide',!!document.querySelector('.dbox.auditBox'));
 const times=$$('.auditTime');
 ok('time one line',times.length===5&&times.every(t=>t.getBoundingClientRect().height<30));
 const vals=$$('.auditVal');
 ok('values structured',vals.length>=5);
 ok('value chunks nowrap',$$('.auditChunk').every(c=>getComputedStyle(c).whiteSpace==='nowrap'));
 ok('no pipe breaks',document.querySelector('.auditRows').textContent.indexOf('|')<0);
 ok('amount formatted',document.querySelector('.auditRows').textContent.indexOf('3,000.00')>-1);
 const dlg=document.querySelector('.dbox.auditBox').getBoundingClientRect();
 ok('dialog inside viewport',dlg.left>=-1&&dlg.right<=innerWidth+1);
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no page errors',window.__errs.length===0);
 return R.join('\n')+(window.__errs.length?'\nERRORS '+window.__errs.join(' | '):'');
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
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},120000);
"""
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
out = ROOT / 'shots-review' / 'audit-layout.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    for name, w, h, dark in [
            ('preview-audit-desktop.png','1920','1080',False),
            ('preview-audit-mobile.png','360','800',False),
            ('preview-audit-desktop-dark.png','1920','1080',True),
            ('preview-audit-mobile-dark.png','360','800',True)]:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ)
        env['TEST_JS'] = ('window.__AUDIT_DARK__=1;' if dark else '') + TEST
        env['SHOT'] = str(dest)
        r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(name, 'FAIL' if 'FAIL ' in r.stdout else 'PASS',
              dest.stat().st_size if dest.exists() else 'MISSING')
        if 'FAIL ' in r.stdout: print(r.stdout)
    sys.exit(0)
sizes = []
if mode in ('desktop', 'both'): sizes += [('desktop1920','1920','1080',False),
                                          ('desktop1920-dark','1920','1080',True),
                                          ('desktop1024','1024','768',False)]
if mode in ('mobile', 'both'): sizes += [('reno6','360','800',False),
                                         ('reno6-dark','360','800',True)]
fails = 0
for label, w, h, dark in sizes:
    env = dict(os.environ)
    env['TEST_JS'] = ('window.__AUDIT_DARK__=1;' if dark else '') + TEST
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                       capture_output=True, text=True, timeout=180, env=env)
    print('==', label); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:]))
    fails += r.stdout.count('FAIL ')
print('audit-layout:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
