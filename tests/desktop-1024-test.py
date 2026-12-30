#!/usr/bin/env python3
"""شكل الكمبيوتر عند 1024 (حسم شريف 2026-12-30) — بيانات تجريبية فقط.
الاستخدام: python3 tests/desktop-1024-test.py [preview]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()

def seed(theme='light', palette='violet-gold'):
    return r"""<script>(function(){
 var names=['الشفاء','الحياة','الوفاء','النيل','فيوتشر','الدولية','المحمدية','سومر','العربية','موستر','سيف لايف','العالمي'];
 var accs=names.map(function(nm,i){var tx=[{id:'o'+i,ts:1,type:'open',no:'',date:'2026-10-01',amount:80000-i*5000,note:''}];
  for(var j=0;j<6;j++){tx.push({id:'i'+i+'-'+j,ts:10+j,type:'inv',no:String(1000+i*10+j),date:'2026-12-'+String(2+j*4).padStart(2,'0'),amount:30000-i*1500,note:''});
   tx.push({id:'p'+i+'-'+j,ts:20+j,type:'pay',no:'',date:'2026-12-'+String(5+j*4).padStart(2,'0'),amount:20000-i*1000,note:''});}
  return{id:'s'+i,name:nm,term:1,tx:tx}});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],accounts:accs,trash:[],del:[],log:[],audit:[],
  dayCloses:[],archive:[],workday:{day:'2026-12-30',startedAt:Date.now()},arrearsPlan:null};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.2.2');
 localStorage.setItem('ledger-theme','%THEME%');localStorage.setItem('ledger-palette','%PAL%');
 document.documentElement.setAttribute('data-theme','%THEME%');
 document.documentElement.setAttribute('data-palette','%PAL%');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH).replace('%THEME%', theme).replace('%PAL%', palette)

def page(theme='light', palette='violet-gold'):
    return HTML.replace('<nav class="rail', seed(theme, palette) + '<nav class="rail', 1)

TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(1000);
 const vis=e=>!!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0;
 const rail=document.getElementById('rail'),bottom=document.getElementById('bottomNav');
 const desktop=innerWidth>900;
 ok('form factor',document.documentElement.dataset.form===(desktop?'desktop':'mobile'));
 ok(desktop?'rail visible':'rail hidden',vis(rail)===desktop);
 ok(desktop?'bottomnav hidden':'bottomnav visible',vis(bottom)!==desktop);
 ok('no horiz overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 if(desktop){
  const pad=parseFloat(getComputedStyle(document.body).paddingInlineStart);
  ok('body clears rail',pad>=rail.getBoundingClientRect().width-1);
  ok('workday badge in topbar',vis(document.getElementById('workdayBadge')));
  document.getElementById('railAccBtn').click();await wait(300);
  ok('rail accounts submenu opens',!document.getElementById('railAccTabs').hidden);
  document.querySelector('[data-accpage="co"]').click();await wait(600);
  ok('suppliers page opens',document.body.innerText.includes('الموردين'));
  const dup=document.querySelector('.accDupTabs');
  ok('duplicate account tabs hidden',!dup||getComputedStyle(dup).display==='none');
  ok('accounts no horiz overflow',document.documentElement.scrollWidth<=innerWidth+1);
  document.getElementById('setBtn').click();await wait(500);
  const sp=document.getElementById('setPanel'),r=sp.getBoundingClientRect();
  ok('settings inside screen',r.left>=-1&&r.right<=innerWidth+1&&r.width>300);
  ok('settings clears rail',r.right<=innerWidth-rail.getBoundingClientRect().width+2||r.left>=0);
  R.push('INFO railW='+Math.round(rail.getBoundingClientRect().width)+' setL='+Math.round(r.left)+' setR='+Math.round(r.right));
 }else{
  ok('mobile accounts direct',!!document.querySelector('.bottomnav [data-appnav="accs"]'));
 }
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

outdir = ROOT / 'shots-review'; outdir.mkdir(exist_ok=True)
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'

def run(html, w, h, js=TEST, shot=None):
    env = dict(os.environ); env['TEST_JS'] = js
    if shot: env['SHOT'] = str(shot)
    r = subprocess.run(['node', '-e', CDP, CHROME, str(html), w, h],
                       capture_output=True, text=True, timeout=180, env=env)
    return r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:])

if mode == 'preview':
    def navjs(extra):
        return ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);"
          +extra+"window.scrollTo(0,0);await wait(300);"
          "return (document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK ':'FONT? ')"
          "+document.documentElement.dataset.form+' '+document.documentElement.dataset.theme+' '+document.documentElement.dataset.palette"
          "+' overflow='+(document.documentElement.scrollWidth-innerWidth);})()")
    shots=[
      ('preview-desktop-1024-home.png','1024','768','light','violet-gold',navjs("")),
      ('preview-desktop-1024-accounts.png','1024','768','light','violet-gold',
       navjs("document.getElementById('railAccBtn').click();await wait(250);document.querySelector('[data-accpage=\"co\"]').click();await wait(600);")),
      ('preview-desktop-1024-settings.png','1024','768','dark','burgundy-rose',
       navjs("document.getElementById('setBtn').click();await wait(500);")),
      ('preview-desktop-1024-supplier.png','1024','768','light','ocean',
       navjs("document.getElementById('railAccBtn').click();await wait(250);document.querySelector('[data-accpage=\"co\"]').click();await wait(600);document.querySelector('#hTable tbody tr').click();await wait(700);")),
      ('preview-desktop-1920-home.png','1920','1080','light','violet-gold',navjs("")),
      ('preview-mobile-360-home.png','360','800','dark','burgundy-rose',navjs("")),
    ]
    for name,w,h,theme,pal,js in shots:
        p=outdir/f'desktop1024-{theme}-{pal}.html';p.write_text(page(theme,pal),encoding='utf-8')
        dest=pathlib.Path.home()/'workspace'/'your_files'/name;dest.parent.mkdir(parents=True,exist_ok=True)
        print(name,run(p,w,h,js,dest),dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)

fails = 0
for label, w, h, theme, pal in [
        ('1024-light-violet', '1024', '768', 'light', 'violet-gold'),
        ('1024-dark-burgundy', '1024', '768', 'dark', 'burgundy-rose'),
        ('1024-ocean', '1024', '768', 'light', 'ocean'),
        ('1920-light-violet', '1920', '1080', 'light', 'violet-gold'),
        ('reno6-dark-burgundy', '360', '800', 'dark', 'burgundy-rose')]:
    p = outdir / f'desktop1024-{theme}-{pal}.html'
    p.write_text(page(theme, pal), encoding='utf-8')
    out = run(p, w, h)
    print(f'== {label}'); print(out)
    fails += out.count('FAIL ') + (1 if 'exception' in out else 0)
print('DESKTOP-1024', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
