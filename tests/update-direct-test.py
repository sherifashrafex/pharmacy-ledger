#!/usr/bin/env python3
"""التحديث المباشر من GitHub جوه البرنامج (2.2.0) — بيانات تجريبية فقط.
الاستخدام: python3 tests/update-direct-test.py [both|preview]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()
DIGEST = 'a' * 64

def seed(theme='light', palette='violet-gold'):
    return r"""<script>(function(){
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],accounts:[{id:'s0',name:'الشفاء',term:2,tx:[
   {id:'o0',ts:1,type:'open',no:'',date:'2026-10-01',amount:50000,note:''}]}],
  trash:[],del:[],log:[],audit:[],dayCloses:[],archive:[],
  workday:{day:'2026-12-30',startedAt:Date.now()}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.2.0');
 localStorage.setItem('ledger-theme','%THEME%');localStorage.setItem('ledger-palette','%PAL%');
 document.documentElement.setAttribute('data-theme','%THEME%');
 document.documentElement.setAttribute('data-palette','%PAL%');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
 /* محاكاة GitHub Release أحدث + جسور كمبيوتر وموبايل */
 var rel={tag_name:'v9.9.9',html_url:'https://github.com/sherifashrafex/pharmacy-ledger/releases/tag/v9.9.9',
  assets:[
   {name:'PharmacyLedger-Setup-9.9.9.exe',size:84000000,digest:'sha256:%DIG%',
    browser_download_url:'https://github.com/sherifashrafex/pharmacy-ledger/releases/download/v9.9.9/PharmacyLedger-Setup-9.9.9.exe'},
   {name:'PharmacyLedger-9.9.9.apk',size:132408,digest:'sha256:%DIG%',
    browser_download_url:'https://github.com/sherifashrafex/pharmacy-ledger/releases/download/v9.9.9/PharmacyLedger-9.9.9.apk'}]};
 var of=window.fetch;
 window.fetch=function(u,o){if(String(u).indexOf('api.github.com')>-1)
   return Promise.resolve({ok:true,json:function(){return Promise.resolve(rel)}});
  return of(u,o)};
 window.__updCalls=[];
 if(innerWidth>1100){window.pharmacyApp={version:function(){return Promise.resolve('2.2.0')}};
  window.pharmacyUpdate={_cb:null,
   onProgress:function(cb){this._cb=cb},
   downloadInstall:function(a){window.__updCalls.push(a);
    var cb=this._cb;cb({pct:40});cb({pct:80});
    return new Promise(function(r){setTimeout(function(){r({ok:true})},300)})}};}
 else{Object.defineProperty(navigator,'userAgent',{get:function(){return 'Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile'}});
  window.PharmacyAndroidUpdate={downloadInstall:function(url,name,size,digest){
   window.__updCalls.push({url:url,name:name,size:size,digest:digest});
   setTimeout(function(){window.__updProgress(55)},100);
   setTimeout(function(){window.__updDone(true,'')},400)}};}
})();</script>""".replace('%HASH%', PW_HASH).replace('%THEME%', theme).replace('%PAL%', palette).replace('%DIG%', DIGEST)

def page(theme='light', palette='violet-gold'):
    return HTML.replace('<nav class="rail', seed(theme, palette) + '<nav class="rail', 1)

TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(1000);
 /* افتح الإعدادات ← حول البرنامج */
 const setBtn=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('الإعدادات'));
 if(setBtn)setBtn.click();await wait(500);
 const ab=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('حول البرنامج'));
 if(ab)ab.click();await wait(400);
 ok('update card present',!!document.getElementById('updBtn'));
 ok('card text direct update',document.body.innerText.includes('نزّله وثبّته من جوه البرنامج'));
 document.getElementById('updBtn').click();await wait(700);
 let txt=document.body.innerText;
 ok('dialog newer 9.9.9',txt.includes('فيه تحديث جديد')&&txt.includes('9.9.9'));
 ok('install button label',txt.includes('نزّل وثبّت التحديث'));
 ok('no browser wording',!txt.includes('صفحة الإصدار'));
 const btn=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='نزّل وثبّت التحديث');
 ok('button found',!!btn);btn.click();
 await wait(250);
 ok('progress visible',document.getElementById('updProg').style.display==='block');
 await wait(900);
 txt=document.body.innerText;
 const call=window.__updCalls[0]||{};
 ok('bridge called once',window.__updCalls.length===1);
 if(innerWidth>1100){
   ok('exe asset chosen',call.name==='PharmacyLedger-Setup-9.9.9.exe');
   ok('size+digest passed',call.size===84000000&&call.digest==='%DIG%');
   ok('installer opening text',txt.includes('المثبت بيفتح'));
 }else{
   ok('apk asset chosen',call.name==='PharmacyLedger-9.9.9.apk');
   ok('size+digest passed',call.size===132408&&call.digest==='%DIG%');
   ok('android confirm text',txt.includes('أكّد التثبيت من أندرويد'));
 }
 ok('progress 100',document.getElementById('updBar').style.width==='100%');
 ok('backup audit recorded',JSON.stringify(window.__pharmTest.data().audit).includes('تحديث مباشر'));
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 const dlg=document.querySelector('.dlg,.dialog,[role=dialog]');
 R.push('INFO theme='+document.documentElement.dataset.theme+' palette='+document.documentElement.dataset.palette);
 return R.join('\n');
})()
""".replace('%DIG%', DIGEST)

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
    nav = TEST.replace("await wait(900);", "await wait(450);")
    shots = [
        ('preview-update-direct-desktop.png', '1920', '1080', 'light', 'violet-gold'),
        ('preview-update-direct-mobile.png', '360', '800', 'light', 'violet-gold'),
        ('preview-update-direct-desktop-dark.png', '1920', '1080', 'dark', 'violet-gold'),
        ('preview-update-direct-mobile-dark.png', '360', '800', 'dark', 'violet-gold'),
        ('preview-update-direct-ocean-desktop.png', '1920', '1080', 'light', 'ocean'),
        ('preview-update-direct-burgundy-mobile-dark.png', '360', '800', 'dark', 'burgundy-rose'),
        ('preview-update-direct-pharmacy-desktop-dark.png', '1920', '1080', 'dark', 'pharmacy-green'),
    ]
    for name, w, h, theme, pal in shots:
        p = outdir / f'upd-{theme}-{pal}.html'
        p.write_text(page(theme, pal), encoding='utf-8')
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        print(name, run(p, w, h, nav, dest).splitlines()[-1:], dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)

fails = 0
for label, w, h, theme, pal in [
        ('desktop1920', '1920', '1080', 'light', 'violet-gold'),
        ('reno6', '360', '800', 'light', 'violet-gold'),
        ('desktop-dark-ocean', '1920', '1080', 'dark', 'ocean'),
        ('reno6-dark-burgundy', '360', '800', 'dark', 'burgundy-rose')]:
    p = outdir / f'upd-{theme}-{pal}.html'
    p.write_text(page(theme, pal), encoding='utf-8')
    out = run(p, w, h)
    print(f'== {label}'); print(out)
    fails += out.count('FAIL ') + (1 if 'exception' in out else 0)
print('UPDATE-DIRECT', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
