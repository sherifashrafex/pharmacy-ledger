#!/usr/bin/env python3
"""أيقونة المزامنة جنب شارة يوم الشغل — بيانات تجريبية فقط.
الاستخدام: python3 tests/sync-topbar-test.py [before|after|check]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()

def seed(dark=False, palette='violet-gold'):
    return r"""<script>(function(){
 function d(off){var t=new Date();t.setDate(t.getDate()-off);
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],
  accounts:[{id:'s1',name:'مورد تجريبي',term:1,tx:[
    {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''}]}],
  trash:[],del:[],log:[],audit:[],dayCloses:[],archive:[],
  workday:{day:d(0),startedAt:Date.now()}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.2.0');
 localStorage.setItem('ledger-theme','%THEME%');document.documentElement.setAttribute('data-theme','%THEME%');
 localStorage.setItem('ledger-palette','%PALETTE%');document.documentElement.setAttribute('data-palette','%PALETTE%');
 window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH) \
        .replace('%THEME%', 'dark' if dark else 'light').replace('%PALETTE%', palette)

def page(dark=False, palette='violet-gold'):
    return HTML.replace('<nav class="rail', seed(dark, palette) + '<nav class="rail', 1)

JS = r"""
(async function(){
 const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);
 window.__pharmTest.syncPhase('ok',false,Date.now()-5*60000);await wait(300);
 const sy=document.getElementById('syncRefresh'),wb=document.getElementById('workdayBadge');
 const sr=sy.getBoundingClientRect(),wr=wb.getBoundingClientRect();
 const ss=getComputedStyle(sy),ws=getComputedStyle(wb);
 const dot=sy.querySelector('.sy-dot'),badge=sy.querySelector('.sy-badge');
 const R=[];
 const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 ok('sync visible',sr.width>=32&&sr.height>=32&&ss.display!=='none');
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('sync inside workday badge',wb.contains(sy));
 ok('status dot, no floating badge',!!dot&&!badge);
 ok('short sync text hidden, time in tooltip',sy.querySelector('.sy-txt').textContent==='متزامن'&&getComputedStyle(sy.querySelector('.sy-txt')).display==='none'&&/آخر مزامنة/.test(sy.title));
 if(innerWidth>700){
  ok('icon on left inside badge',sr.left-wr.left>=4&&sr.left-wr.left<=12&&sr.top>=wr.top&&sr.bottom<=wr.bottom+1);
  ok('icon small',sr.width<=36&&sr.height<=36);
  ok('icon theme color = date color',ss.color===getComputedStyle(document.getElementById('workdayBadgeDate')).color);
  window.__pharmTest.syncPhase('idle',true,Date.now());await wait(200);
  ok('wait state dot',sy.dataset.state==='wait'&&!!sy.querySelector('.sy-dot'));
  window.__pharmTest.syncPhase('error',false,Date.now());await wait(200);
  ok('err state dot',sy.dataset.state==='err'&&!!sy.querySelector('.sy-dot'));
  window.__pharmTest.syncPhase('syncing',false,Date.now());await wait(200);
  ok('busy spins quietly',sy.dataset.state==='busy'&&getComputedStyle(sy.querySelector('.sy-main')).animationName==='sySpin');
  window.__pharmTest.syncPhase('ok',false,Date.now()-5*60000);await wait(200);
 } else {
  ok('mobile icon 44 in topbar',sr.width>=44&&sr.width<=48&&sr.height>=44);
  ok('mobile workday label hidden',getComputedStyle(wb.querySelector('.wb-label')).display==='none');
 }
 return R.join('\n')+'\nINFO sync '+Math.round(sr.width)+'x'+Math.round(sr.height)+' r='+ss.borderTopLeftRadius+
  ' bg='+ss.backgroundColor+' | workday '+Math.round(wr.width)+'x'+Math.round(wr.height)+
  ' r='+ws.borderTopLeftRadius+' bg='+ws.backgroundColor+' | txt='+sy.textContent.trim();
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

outdir = ROOT / 'shots-review'; outdir.mkdir(exist_ok=True)
pages = {}
for name, dark, palette in [('normal', False, 'violet-gold'),
                        ('normal-dark', True, 'violet-gold'),
                        ('ocean', False, 'ocean'),
                        ('burgundy-dark', True, 'burgundy')]:
    p = outdir / f'sync-topbar-{name}.html'
    p.write_text(page(dark, palette), encoding='utf-8'); pages[name] = p

mode = sys.argv[1] if len(sys.argv) > 1 else 'check'
shots = [
    (f'preview-sync-topbar-{mode}-desktop.png', 'normal', '1920', '1080'),
    (f'preview-sync-topbar-{mode}-mobile.png', 'normal', '360', '800'),
    (f'preview-sync-topbar-{mode}-desktop-dark.png', 'normal-dark', '1920', '1080'),
    (f'preview-sync-topbar-{mode}-mobile-dark.png', 'normal-dark', '360', '800'),
    (f'preview-sync-topbar-{mode}-ocean-desktop.png', 'ocean', '1920', '1080'),
    (f'preview-sync-topbar-{mode}-burgundy-mobile-dark.png', 'burgundy-dark', '360', '800'),
]
fails = 0
for fname, pname, w, h in shots:
    env = dict(os.environ, TEST_JS=JS,
               SHOT=str(pathlib.Path.home() / 'workspace/your_files' / fname))
    r = subprocess.run(['node', '-e', CDP, CHROME, str(pages[pname]), w, h],
                       capture_output=True, text=True, env=env, timeout=130)
    print('==', fname); print(r.stdout.strip())
    if 'FAIL' in r.stdout: fails += 1
print('FAILS', fails)
sys.exit(1 if fails else 0)
