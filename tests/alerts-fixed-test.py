#!/usr/bin/env python3
"""نافذة الإشعارات ثابتة ملتصقة بالجرس ومش بتتحرك مع تمرير الصفحة.
بيانات تجريبية بس. الاستخدام: python3 tests/alerts-fixed-test.py [preview]"""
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
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'00:00'},
  users:{rev:3,emps:[]},reviews:[],
  accounts:[{id:'s1',name:'مورد تجريبي',term:2,debtLimit:1000,tx:[
    {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''}]}],
  trash:[],del:[],log:[],audit:[],dayCloses:[],archive:[],
  workday:{day:d(0),startedAt:Date.now()}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','%VER%');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH).replace('%VER%', build.config()[1])
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
out = ROOT / 'shots-review'; out.mkdir(exist_ok=True)
f = out / 'alerts-fixed.html'; f.write_text(page, encoding='utf-8')

JS = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(1000);
 document.body.insertAdjacentHTML('beforeend','<div id="testTall" style="height:3000px"></div>');
 /* الفتح بعد النزول في الصفحة هو الحالة اللي رجعت فيها المشكلة:
    قفل السكرول كان بيكسر التصاق الشريط العلوي فالنافذة تتحسب بره الشاشة */
 window.scrollTo(0,1400);await wait(200);
 const bell=document.getElementById('alBtn'),panel=document.getElementById('alPanel');
 bell.click();await wait(300);
 const r1=panel.getBoundingClientRect(),b1=bell.getBoundingClientRect();
 ok('panel open',panel.style.display==='block');
 ok('panel fixed',getComputedStyle(panel).position==='fixed');
 ok('panel attached under bell',Math.abs(r1.top-b1.bottom)<40&&r1.left>=-1&&r1.right<=innerWidth+1);
 ok('panel and bell inside viewport after scrolling down',
    r1.top>=0&&r1.bottom<=innerHeight+1&&b1.top>=-1&&b1.bottom<=innerHeight+1);
 /* تمرير الصفحة والنافذة مفتوحة بحالتها الحقيقية: المكان ما يتغيرش */
 window.scrollTo(0,2600);window.dispatchEvent(new Event('scroll'));
 document.dispatchEvent(new Event('scroll',{bubbles:true}));
 await wait(300);
 const r2=panel.getBoundingClientRect();
 ok('panel does not move with page scroll',
    Math.abs(r2.top-r1.top)<=1&&Math.abs(r2.left-r1.left)<=1);
 window.scrollTo(0,0);await wait(200);
 const r3=panel.getBoundingClientRect();
 ok('panel still fixed after scroll back',
    Math.abs(r3.top-r1.top)<=1&&Math.abs(r3.left-r1.left)<=1);
 ok('panel visible with content',r3.height>60&&panel.textContent.indexOf('الإشعارات')>-1&&
    getComputedStyle(panel).visibility!=='hidden'&&+getComputedStyle(panel).opacity>0);
 R.push('RECT top='+Math.round(r3.top)+' left='+Math.round(r3.left)+
        ' w='+Math.round(r3.width)+' h='+Math.round(r3.height)+
        ' styleTop='+panel.style.top+' scrollY='+Math.round(scrollY)+
        ' parent='+panel.parentNode.tagName+' zoom='+document.body.style.zoom+
        ' bellTop='+Math.round(bell.getBoundingClientRect().top));
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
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
 console.log(r&&r.exceptionDetails?JSON.stringify(r.exceptionDetails).slice(0,1200)
   :r&&r.result?r.result.value:'?');
 if(process.env.SHOT){const s=await send('Page.captureScreenshot',{format:'png'},sid);
  require('fs').writeFileSync(process.env.SHOT,Buffer.from(s.data,'base64'));}
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},120000);
"""
env = dict(os.environ, TEST_JS=JS)
fails = 0
shots = [('desktop1920', '1920', '1080', 'preview-alerts-fixed-desktop.png'),
         ('reno6', '360', '800', 'preview-alerts-fixed-mobile.png')]
for name, w, h, shot in shots:
    e = dict(env)
    if len(sys.argv) > 1 and sys.argv[1] == 'preview':
        e['SHOT'] = str(pathlib.Path.home() / 'workspace/your_files' / shot)
    d = subprocess.run(['node', '-e', CDP, CHROME, str(f), w, h],
                       capture_output=True, text=True, timeout=180, env=e)
    print('==', name); print(d.stdout.strip())
    if d.stderr.strip(): print(d.stderr.strip()[:500])
    fails += d.stdout.count('FAIL') + (0 if 'PASS' in d.stdout else 1)
print('ALERTS-FIXED', 'ALL PASS' if not fails else f'{fails} FAIL')
sys.exit(1 if fails else 0)
