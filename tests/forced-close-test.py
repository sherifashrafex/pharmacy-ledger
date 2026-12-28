#!/usr/bin/env python3
"""يوم الشغل اليدوي والمنع الإجباري بعد آخر وقت للتقفيل — بيانات تجريبية فقط.
الاستخدام: python3 tests/forced-close-test.py [desktop|mobile|both|preview]"""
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
  dayCloses:[{id:'close-'+d(5),day:d(5),status:'closed',rev:1}],
  archive:[{id:'arch-2025',year:2025,end:'2025-12-31',ts:1,accs:[{id:'s1',name:'مورد تجريبي',carried:10,tx:[]}]}],
  workday:{day:d(2),startedAt:Date.now()-172800000},snooze:{s1:123},picks:{a2:{at:1,row:{id:'a2'}}}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.2');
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
 const dlgBtn=t=>$$('.dbtn button').filter(b=>b.textContent.indexOf(t)>-1)[0]||{click:function(){R.push('FAIL missing button '+t)}};
 const modalTxt=()=>{const d=document.getElementById('dlg');return d&&d.style.display==='flex'?d.textContent:''};
 await wait(4000);
 ok('forced modal on open',modalTxt().indexOf('لازم تقفّل يوم الشغل')>-1);
 const wd0=db().workday.day;
 dlgBtn('مشاهدة بس').click();await wait(300);
 /* مشاهدة وبحث وتصدير شغالين */
 const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(400);
 const pg=document.querySelector('[data-accpage="co"]');
 if(pg&&pg.offsetParent)pg.click();else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
 await wait(400);
 const row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(500);
 ok('view account works',document.body.textContent.indexOf('مورد تجريبي')>-1);
 const exp=window.__pharmTest.statementExport('s1','all');
 ok('export data works',!!exp&&exp.rows.length>0);
 /* إضافة ممنوعة */
 const no=document.getElementById('fNo'),amt=document.getElementById('fAmt');
 if(no&&amt){no.value='777';amt.value='100';document.getElementById('saveAll').click();await wait(400);}
 ok('add blocked tx='+txN()+' form='+!!no+' modal='+modalTxt().slice(0,40),txN()===4&&modalTxt().indexOf('لازم تقفّل')>-1);
 dlgBtn('مشاهدة بس').click();await wait(200);
 /* حذف وتعديل ونقل وإدخال سريع واستيراد وإعدادات ممنوعين */
 window.__pharmTest.delTx('a2');await wait(300);
 ok('delete blocked',txN()===4&&modalTxt().indexOf('لازم تقفّل')>-1);
 dlgBtn('مشاهدة بس').click();await wait(200);
 const q=document.getElementById('qOpen');if(q)q.click();await wait(300);
 ok('quick blocked btn='+!!q+' modal='+modalTxt().slice(0,40),modalTxt().indexOf('لازم تقفّل')>-1);
 dlgBtn('مشاهدة بس').click();await wait(200);
 document.getElementById('setBtn').click();await wait(400);
 const ds=document.getElementById('setDayStart');ds.value='23:00';
 ds.dispatchEvent(new Event('input',{bubbles:true}));
 document.getElementById('setSave').click();await wait(400);
 ok('settings save blocked',db().settings.dayStart==='04:00'&&modalTxt().indexOf('لازم تقفّل')>-1);
 /* تقفيل اليوم من نافذة المنع يفك المنع ويبدأ يوم جديد */
 dlgBtn('تقفيل اليوم دلوقتي').click();await wait(600);
 ok('close page opens',!!document.getElementById('clGo'));
 let guard=0;
 while(guard++<4){
   const go=document.getElementById('clGo');if(!go)break;
   go.click();await wait(500);
   const conf=dlgBtn('اعتماد التقفيل');if(conf)conf.click();await wait(700);
   /* لو لسه يوم قديم عدّى آخر وقته، كمّل تقفيل */
   const d=db();const dl=new Date(d.workday.day+'T00:00:00');dl.setDate(dl.getDate()+1);
   const parts=d.settings.dayStart.split(':');dl.setHours(+parts[0],+parts[1],0,0);
   if(Date.now()<dl.getTime())break;
 }
 ok('workday advanced after close',db().workday.day>wd0);
 ok('day closed recorded',(db().dayCloses||[]).some(r=>r.day===wd0&&r.status==='closed'));
 /* إضافة بعد التقفيل تشتغل بتاريخ يوم الشغل الجديد */
 const nav2=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav2)nav2.click();await wait(400);
 const pg2=document.querySelector('[data-accpage="co"]');
 if(pg2&&pg2.offsetParent)pg2.click();else{const s2=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s2)s2.click()}
 await wait(400);
 const row2=document.querySelector('#hb tr[data-id="s1"]');if(row2)row2.click();await wait(500);
 const no2=document.getElementById('fNo'),amt2=document.getElementById('fAmt'),dt2=document.getElementById('fDate');
 ok('entry date is workday-1 for invoice',!!dt2&&dt2.value<db().workday.day);
 if(no2&&amt2){no2.value='778';amt2.value='250';document.getElementById('saveAll').click();await wait(600);}
 ok('add works after close',txN()===5);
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
out = ROOT / 'shots-review' / 'forced-close.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    base = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
            "await wait(2000);return document.getElementById('dlg').textContent.slice(0,80);})()")
    dest = pathlib.Path.home() / 'workspace' / 'your_files' / 'preview-forced-close.png'
    dest.parent.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ); env['TEST_JS'] = base; env['SHOT'] = str(dest)
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), '1920', '1080'],
                       capture_output=True, text=True, timeout=180, env=env)
    print('preview-forced-close.png', r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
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
print('FORCED-CLOSE', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
