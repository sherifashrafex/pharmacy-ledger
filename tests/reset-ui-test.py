#!/usr/bin/env python3
"""تصفير كل البيانات من منطقة الخطر — بيانات تجريبية فقط، بلا مزامنة.
الاستخدام: python3 tests/reset-ui-test.py [desktop|mobile|both|preview]"""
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
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'02:00',dayEntryCheck:'00:00'},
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
  reviews:[{id:'rv1',aid:'s1',date:d(2),balance:1000,supplierBalance:1000,diff:0,reason:'',ts:1,by:'مدير',tx:{}}],
  archive:[{id:'arch-2025',year:2025,end:'2025-12-31',ts:1,accs:[{id:'s1',name:'مورد تجريبي',carried:10,tx:[]}]}],
  workday:{day:d(0),startedAt:Date.now()},snooze:{s1:123},picks:{a2:{at:1,row:{id:'a2'}}}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.1');
 localStorage.setItem('ledger-bk-test','{"ts":1,"kind":"manual","json":"{}"}');
 localStorage.setItem('ledger-before-test','{}');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH)
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $=s=>document.querySelector(s),$$=s=>[].slice.call(document.querySelectorAll(s));
 const db=()=>JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const txN=()=>db().accounts.reduce((s,a)=>s+a.tx.length,0);
 const dlgBtn=t=>$$('.dbtn button').filter(b=>b.textContent.indexOf(t)>-1)[0];
 async function openDanger(pw){
   document.getElementById('setBtn').click();await wait(300);
   const tab=$('[data-st="dz"]');if(tab)tab.click();await wait(300);
   const inp=document.getElementById('dzPw');if(inp)inp.value=pw;
   const b=document.getElementById('dzOpen');if(b)b.click();await wait(900);}
 await wait(700);
 ok('seed tx present',txN()===4);
 /* كلمة سر غلط: منطقة الخطر تفضل مقفولة */
 await openDanger('9999');
 ok('wrong pw keeps danger locked',document.getElementById('dzBody').hidden===true);
 /* كلمة السر الصح تفتح وزر التصفير باين */
 document.getElementById('dzPw').value='1234';document.getElementById('dzOpen').click();await wait(900);
 ok('danger opens',document.getElementById('dzBody').hidden===false);
 ok('reset button visible',!!document.getElementById('dzReset')&&document.getElementById('dzReset').offsetParent!==null);
 /* نافذة التأكيد: شرح وكلمة وكلمة سر */
 document.getElementById('dzReset').click();await wait(300);
 ok('confirm dialog explains',document.body.textContent.indexOf('هيتمسح بلا استثناء')>-1&&
    document.body.textContent.indexOf('هيفضل زي ما هو')>-1&&!!document.getElementById('dzResetWord'));
 document.getElementById('dzResetWord').value='امسح';
 document.getElementById('dzResetPw').value='1234';
 dlgBtn('تصفير كل البيانات').click();await wait(400);
 ok('wrong word blocked',txN()===4&&document.getElementById('dzResetErr').textContent.length>0);
 document.getElementById('dzResetWord').value='تصفير';
 document.getElementById('dzResetPw').value='9999';
 dlgBtn('تصفير كل البيانات').click();await wait(900);
 ok('wrong pw blocked',txN()===4&&document.getElementById('dzResetErr').textContent.length>0);
 dlgBtn('إلغاء').click();await wait(300);
 ok('cancel keeps data',txN()===4);
 /* موظف غير مدير: ما يقدرش يوصل للتصفير */
 window.__pharmTest.setRole('emp');await wait(400);
 document.getElementById('setBtn').click();await wait(300);
 const dzTab=$('[data-st="dz"]');if(dzTab)dzTab.click();await wait(300);
 ok('employee cannot open danger',document.getElementById('dzBody').hidden===true);
 window.__pharmTest.setRole('own');await wait(400);
 document.getElementById('setBtn').click();await wait(200);
 /* التنفيذ الصح: ضغطة واحدة بعد التأكيد */
 await openDanger('1234');
 document.getElementById('dzReset').click();await wait(300);
 document.getElementById('dzResetWord').value='تصفير';
 document.getElementById('dzResetPw').value='1234';
 dlgBtn('تصفير كل البيانات').click();await wait(1200);
 const d=db();
 ok('tx wiped',txN()===0);
 ok('logs wiped',d.trash.length===0&&d.log.length===0&&d.audit.length===0&&
    d.dayCloses.length===0&&d.reviews.length===0&&d.archive.length===0&&d.del.length===0&&
    Object.keys(d.snooze||{}).length===0&&Object.keys(d.picks||{}).length===0);
 ok('accounts kept with settings',d.accounts.length===2&&d.accounts[0].name==='مورد تجريبي'&&
    d.accounts[0].term===2&&d.accounts[0].payRcpt===true&&d.accounts[1].kind==='oth');
 ok('settings/users kept',d.pname==='صيدلية تجريبية'&&d.settings.dayStart==='02:00'&&
    d.users.emps.length===1&&d.users.emps[0].user==='emp');
 ok('epoch stamped',!!(d.epoch&&d.epoch.id));
 ok('local backups purged',localStorage.getItem('ledger-bk-test')===null&&
    localStorage.getItem('ledger-before-test')===null);
 /* إضافة حركة جديدة بعد التصفير تشتغل */
 const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(350);
 const pg=document.querySelector('[data-accpage="co"]');
 if(pg&&pg.offsetParent)pg.click();
 else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
 await wait(350);
 const row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(450);
 const no=document.getElementById('fNo'),amt=document.getElementById('fAmt');
 ok('entry form ready',!!(no&&amt&&document.getElementById('saveAll')));
 if(no&&amt){no.value='1';amt.value='400';document.getElementById('saveAll').click();await wait(500);}
 ok('new tx after reset saved',txN()===1&&db().accounts[0].tx[0].amount===400);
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
out = ROOT / 'shots-review' / 'reset-ui.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    # معاينتان بخط Shamel وبيانات تجريبية ووقت حقيقي: منطقة الخطر، ونافذة التأكيد
    base = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
            "await wait(700);document.getElementById('setBtn').click();await wait(400);"
            "document.querySelector('[data-st=\"dz\"]').click();await wait(400);"
            "document.getElementById('dzPw').value='1234';"
            "document.getElementById('dzOpen').click();await wait(1500);%s"
            "return document.getElementById('dzBody').hidden?'LOCKED':'OPEN';})()")
    shots = [
        ('preview-reset-danger-zone.png',
         "document.getElementById('dzReset').scrollIntoView({block:'center'});await wait(300);"),
        ('preview-reset-confirm.png',
         "document.getElementById('dzReset').click();await wait(500);"),
    ]
    for name, extra in shots:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = base % extra; env['SHOT'] = str(dest)
        r = subprocess.run(['node', '-e', CDP, CHROME, str(out), '1920', '1080'],
                           capture_output=True, text=True, timeout=180, env=env)
        print(name, r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)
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
print('RESET-UI', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
