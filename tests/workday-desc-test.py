#!/usr/bin/env python3
"""وصف يوم الشغل ديناميكي مع الوقتين — بيانات تجريبية فقط.
الاستخدام: python3 tests/workday-desc-test.py [desktop|mobile|both|preview]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()
SEED = r"""<script>(function(){
 function d(off){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);
  t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]},
  accounts:[{id:'s1',name:'مورد تجريبي',term:2,phone:'0100',payRcpt:true,tx:[
    {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
    {id:'a2',ts:2,type:'inv',no:'101',date:d(2),amount:10000,note:''},
    {id:'a3',ts:3,type:'pay',no:'',date:d(0),amount:20000,note:'',rcpt:'55'}]},
   {id:'o1',name:'مستلزمات تجريبية',kind:'oth',tx:[
    {id:'o-t1',ts:1,type:'inv',no:'7',date:d(1),amount:1200,note:''}]}],
  trash:[{id:'x1',k:'tx',ts:Date.now(),aid:'s1',an:'مورد تجريبي',tx:{id:'a0',ts:0,type:'inv',no:'9',date:d(9),amount:50,note:''}}],
  del:['gone1'],log:[{ts:1,act:'إضافة',acc:'مورد تجريبي',txt:'',u:'مدير'}],
  audit:[{id:'au1',ts:1,act:'حذف حركة',u:'مدير',acc:'مورد تجريبي',aid:'s1',txid:'a0'}],
  dayCloses:[{id:'close-'+d(2),day:d(2),status:'closed',rev:1}],
  archive:[{id:'arch-2025',year:2025,end:'2025-12-31',ts:1,accs:[{id:'s1',name:'مورد تجريبي',carried:10,tx:[]}]}],
  workday:{day:d(0),startedAt:Date.now()},snooze:{s1:123},picks:{a2:{at:1,row:{id:'a2'}}}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.0');
 localStorage.setItem('ledger-bk-test','{"ts":1,"kind":"manual","json":"{}"}');
 localStorage.setItem('ledger-before-test','{}');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH)
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const desc=()=>document.getElementById('setWorkdayDesc').textContent;
 await wait(700);
 document.getElementById('setBtn').click();await wait(400);
 ok('desc reflects saved times',desc().indexOf('4:00 ص')>-1&&desc().indexOf('11:30 م')>-1);
 ok('desc has no static default',desc().indexOf('2 الفجر')===-1&&desc().indexOf('12 بالليل')===-1);
 const ds=document.getElementById('setDayStart'),dc=document.getElementById('setDayEntryCheck');
 ds.value='05:15';ds.dispatchEvent(new Event('input',{bubbles:true}));
 dc.value='22:45';dc.dispatchEvent(new Event('input',{bubbles:true}));
 await wait(200);
 ok('desc updates immediately on change',desc().indexOf('5:15 ص')>-1&&desc().indexOf('10:45 م')>-1);
 document.getElementById('setRevert').click();await wait(300);
 ok('revert restores desc',desc().indexOf('4:00 ص')>-1&&desc().indexOf('11:30 م')>-1);
 ds.value='03:30';ds.dispatchEvent(new Event('input',{bubbles:true}));
 dc.value='23:00';dc.dispatchEvent(new Event('input',{bubbles:true}));
 document.getElementById('setSave').click();await wait(500);
 const d=JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 ok('save persists times',d.settings.dayStart==='03:30'&&d.settings.dayEntryCheck==='23:00');
 ok('desc after save',desc().indexOf('3:30 ص')>-1&&desc().indexOf('11:00 م')>-1);
 document.getElementById('setClose').click();await wait(200);
 document.getElementById('helpBtn').click();await wait(300);
 document.querySelector('[data-h="g"]').click();await wait(600);
 const g=(document.querySelector('.page.guide')||document.body).textContent;
 ok('guide dynamic',g.indexOf('3:30 ص')>-1&&g.indexOf('11:00 م')>-1);
 ok('guide no static',g.indexOf('يوم الشغل بيخلص 2 الفجر')===-1);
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
 const r=await send('Runtime.evaluate',
   {expression:process.env.TEST_JS,returnByValue:true,awaitPromise:true},sid);
 console.log(r&&r.exceptionDetails?JSON.stringify(r.exceptionDetails).slice(0,800)
   :r&&r.result?r.result.value:'?');
 if(process.env.SHOT){const s=await send('Page.captureScreenshot',{format:'png'},sid);
  require('fs').writeFileSync(process.env.SHOT,Buffer.from(s.data,'base64'));}
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},120000);
"""
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
out = ROOT / 'shots-review' / 'workday-desc.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    base = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
            "await wait(700);document.getElementById('setBtn').click();await wait(500);"
            "document.getElementById('setCardWorkday').scrollIntoView({block:'center'});await wait(400);"
            "return document.getElementById('setWorkdayDesc').textContent;})()")
    dest = pathlib.Path.home() / 'workspace' / 'your_files' / 'preview-workday-desc.png'
    dest.parent.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ); env['TEST_JS'] = base; env['SHOT'] = str(dest)
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), '1920', '1080'],
                       capture_output=True, text=True, timeout=180, env=env)
    print('preview-workday-desc.png', r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    # فحص ثابت: مفيش وصف ثابت بره ملاحظات الإصدارات التاريخية
    core = (ROOT / 'ui/app-core.js').read_text()
    shell = (ROOT / 'ui/shell.html').read_text()
    guide = core[core.index('function guideHtml'):]
    tour = core[core.index('var TOUR='):core.index('function showHelp')]
    bad = ('2 الفجر' in shell) or ('2 الفجر' in guide) or ('2 الفجر' in tour) or ('12 بالليل' in shell)
    print('STATIC-SCAN', 'FAIL' if bad else 'PASS')
    sys.exit(1 if bad else 0)
sizes = []
if mode in ('desktop', 'both'): sizes.append(('desktop1920', '1920', '1080'))
if mode in ('mobile', 'both'): sizes.append(('reno6', '360', '800'))
fails = 0
for label, w, h in sizes:
    env = dict(os.environ); env['TEST_JS'] = TEST
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                       capture_output=True, text=True, timeout=180, env=env)
    print('==', label); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-300:]))
    fails += r.stdout.count('FAIL ')
print('WORKDAY-DESC', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
