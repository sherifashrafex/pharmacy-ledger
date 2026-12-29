#!/usr/bin/env python3
"""قائمتا الرئيسية: أحدث الحركات تمتلئ بعدد الموردين — بيانات تجريبية فقط.
الاستخدام: python3 tests/home-lists-fill-test.py [both|preview]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()

def seed(nsup):
    return r"""<script>(function(){
 function d(off){var t=new Date();t.setDate(t.getDate()-off);
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var names=['فيوتشر','ابن سينا','المتحدة','فارما أوفرسيز','رامكو','سوبر فارم','الأندلس','النيل','الشرق','الوفاء','الحياة','الشفاء'];
 var accs=[];
 for(var i=0;i<%NSUP%;i++){
  var tx=[{id:'o'+i,ts:1,type:'open',no:'',date:d(90),amount:20000+i*7000,note:''}];
  for(var j=0;j<6;j++){
   var tp=j%3===0?'inv':(j%3===1?'pay':'inv');
   tx.push({id:'t'+i+'_'+j,ts:100+i*10+j,type:tp,no:String(1000+i*10+j),
     date:d(j+i%4),amount:3000+((i*7+j*13)%40)*250,note:''});
  }
  accs.push({id:'s'+i,name:names[i%names.length],term:2,tx:tx});
 }
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],accounts:accs,
  trash:[],del:[],log:[],audit:[],dayCloses:[],archive:[],
  workday:{day:d(0),startedAt:Date.now()}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.5');
 localStorage.setItem('ledger-theme','light');document.documentElement.setAttribute('data-theme','light');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH).replace('%NSUP%', str(nsup))

def page(nsup):
    return HTML.replace('<nav class="rail', seed(nsup) + '<nav class="rail', 1)

TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(1000);
 const rank=document.querySelector('.rankCard'),moves=document.querySelector('.movesCard');
 ok('both cards exist',!!rank&&!!moves);
 const rr=rank?rank.querySelectorAll('.drow').length:0;
 const mr=moves?moves.querySelectorAll('.drow').length:0;
 R.push('INFO rankRows='+rr+' moveRows='+mr);
 ok('move rows fill rank rows (min 5)',mr===Math.max(5,rr));
 if(innerWidth>1100&&rank&&moves){
  const rh=rank.getBoundingClientRect().height,mh=moves.getBoundingClientRect().height;
  R.push('INFO heights rank='+Math.round(rh)+' moves='+Math.round(mh));
  ok('cards equal height',Math.abs(rh-mh)<=2);
  const last=moves.querySelectorAll('.drow')[mr-1];
  const gap=moves.getBoundingClientRect().bottom-last.getBoundingClientRect().bottom;
  R.push('INFO bottomGap='+Math.round(gap));
  ok('no empty bottom in moves',gap<40);
 }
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

outdir = ROOT / 'shots-review'; outdir.mkdir(exist_ok=True)
pages = {}
for name, n in [('many', 12), ('few', 3)]:
    p = outdir / f'home-lists-{name}.html'
    p.write_text(page(n), encoding='utf-8'); pages[name] = p

mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    scroll = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
              "await wait(900);const el=innerWidth<=700?document.querySelector('.movesCard'):document.getElementById('homeExtra');"
              "if(el)el.scrollIntoView({block:'start'});await wait(500);"
              "return (document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK ':'FONT? ')"
              "+'rank='+document.querySelectorAll('.rankCard .drow').length"
              "+' moves='+document.querySelectorAll('.movesCard .drow').length;})()")
    for name, w, h in [('preview-home-lists-desktop.png', '1920', '1080'),
                       ('preview-home-lists-mobile.png', '360', '800')]:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = scroll; env['SHOT'] = str(dest)
        r = subprocess.run(['node', '-e', CDP, CHROME, str(pages['many']), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(name, r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)

fails = 0
for label, w, h in [('desktop1920', '1920', '1080'), ('reno6', '360', '800')]:
    for pg in ['many', 'few']:
        env = dict(os.environ); env['TEST_JS'] = TEST
        r = subprocess.run(['node', '-e', CDP, CHROME, str(pages[pg]), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(f'== {label} {pg}'); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:]))
        fails += r.stdout.count('FAIL ') + (1 if 'exception' in r.stdout else 0)
print('HOME-LISTS-FILL', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
