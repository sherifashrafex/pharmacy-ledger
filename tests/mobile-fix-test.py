#!/usr/bin/env python3
"""إصلاحات موبايل 2026-12-30 — بيانات تجريبية فقط.
الاستخدام: python3 tests/arrears-plan-test.py [both|preview]"""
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
 function d(off){var t=new Date();t.setDate(t.getDate()-off);
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var names=['الشفاء','الحياة','الوفاء','النيل','فيوتشر','الدولية','المحمدية','سومر','العربية','موستر','سيف لايف','العالمي'];
 var accs=names.map(function(nm,i){var tx=[{id:'o'+i,ts:1,type:'open',no:'',date:'2026-10-01',amount:80000-i*5000,note:''}];
  for(var j=0;j<6;j++){tx.push({id:'i'+i+'-'+j,ts:10+j,type:'inv',no:String(1000+i*10+j),date:'2026-12-'+String(2+j*4).padStart(2,'0'),amount:30000-i*1500,note:''});
   tx.push({id:'p'+i+'-'+j,ts:20+j,type:'pay',no:'',date:'2026-12-'+String(5+j*4).padStart(2,'0'),amount:20000-i*1000,note:''});}
  tx.push({id:'it'+i,ts:99,type:'inv',no:'900'+i,date:'2026-12-29',amount:5550,note:''});
  tx.push({id:'pt'+i,ts:100,type:'pay',no:'',date:'2026-12-30',amount:6550,note:''});
  return{id:'s'+i,name:nm,term:1,tx:tx}});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],accounts:accs,trash:[],del:[],log:[],audit:[],
  dayCloses:[],archive:[],workday:{day:'2026-12-30',startedAt:Date.now()},
  arrearsPlan:{id:'ap-old',start:'2026-12-26',days:10,createdAt:Date.now(),rows:[]}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.8');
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
 const vp=document.querySelector('meta[name=viewport]').content;
 ok('zoom locked',vp.includes('maximum-scale=1')&&vp.includes('user-scalable=no'));
 const inp=document.createElement('input');document.body.appendChild(inp);
 ok('input font>=16',parseFloat(getComputedStyle(inp).fontSize)>=16);inp.remove();
 ok('no dup h1 home',![...document.querySelectorAll('#main h1')].some(h=>getComputedStyle(h).display!=='none'&&h.textContent.includes('الرئيسية')));
 const hero=document.querySelector('.hcard.hero');
 ok('home hero compact',!hero||hero.getBoundingClientRect().height<190);
 ok('no horiz overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 // accounts direct
 document.querySelector('.bottomnav [data-appnav="accs"]').click();await wait(600);
 ok('accounts opens suppliers directly',document.body.innerText.includes('الموردين')&&!document.getElementById('actSheet').classList.contains('open'));
 ok('acc tabs inside page',!!document.querySelector('[data-htab="ot"]'));
 // report period via more>reports
 document.querySelector('[data-appnav="more"]').click();await wait(300);
 [...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('التقارير')).click();await wait(300);
 [...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('تقرير فترة')).click();await wait(600);
 const rows=[...document.querySelectorAll('.prRows tbody tr')];
 ok('report rows exist',rows.length>=10);
 ok('report row compact',rows.length&&rows[0].getBoundingClientRect().height<86);
 const tbl=document.querySelector('.prRows').getBoundingClientRect();
 R.push('INFO reportTableH='+Math.round(tbl.height)+' rowH='+(rows[0]?Math.round(rows[0].getBoundingClientRect().height):0));
 // total debt clipped numbers
 document.querySelector('[data-appnav="more"]').click();await wait(300);
 [...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('التقارير')).click();await wait(300);
 [...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('إجمالي المديونية')).click();await wait(600);
 const stats=[...document.querySelectorAll('.supSummary .stat b')];
 ok('summary numbers not clipped',stats.length===3&&stats.every(b=>b.scrollWidth<=b.clientWidth+2&&b.getBoundingClientRect().height<34));
 // settings tabs one row scrollable
 document.querySelector('[data-appnav="more"]').click();await wait(300);
 [...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('الإعدادات')).click();await wait(600);
 const st=document.querySelector('#setPanel .stabs');
 ok('settings tabs one row',st&&st.getBoundingClientRect().height<76);
 R.push('INFO stabsH='+(st?Math.round(st.getBoundingClientRect().height):0));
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
          "const okb=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='تمام');if(okb){okb.click();await wait(300);}"
          +extra+"window.scrollTo(0,0);await wait(300);"
          "return (document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK ':'FONT? ')"
          "+document.documentElement.dataset.theme+' '+document.documentElement.dataset.palette"
          "+' overflow='+(document.documentElement.scrollWidth-innerWidth);})()")
    MORE_REP=("[...document.querySelectorAll('[data-appnav=\"more\"]')].pop().click();await wait(300);"
      "[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('التقارير')).click();await wait(300);")
    shots=[
      ('preview-mobile-fix-home.png','360','800','light','violet-gold',navjs("")),
      ('preview-mobile-fix-report.png','360','800','light','violet-gold',navjs(MORE_REP+"[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('تقرير فترة')).click();await wait(600);")),
      ('preview-mobile-fix-total.png','360','800','light','violet-gold',navjs(MORE_REP+"[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('إجمالي المديونية')).click();await wait(600);")),
      ('preview-mobile-fix-settings.png','360','800','light','violet-gold',navjs("[...document.querySelectorAll('[data-appnav=\"more\"]')].pop().click();await wait(300);[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('الإعدادات')).click();await wait(600);")),
      ('preview-mobile-fix-plan.png','360','800','dark','burgundy-rose',navjs(MORE_REP+"[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('خطة سداد')).click();await wait(600);")),
      ('preview-mobile-fix-supplier.png','360','800','light','ocean',navjs("document.querySelector('.bottomnav [data-appnav=\"accs\"]').click();await wait(600);document.querySelector('#hTable tbody tr').click();await wait(700);")),
      ('preview-mobile-fix-close.png','360','800','light','violet-gold',navjs("[...document.querySelectorAll('[data-appnav=\"more\"]')].pop().click();await wait(300);[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('تقفيل اليوم')).click();await wait(700);")),
    ]
    for name,w,h,theme,pal,js in shots:
        p=outdir/f'mobilefix-{theme}-{pal}.html';p.write_text(page(theme,pal),encoding='utf-8')
        dest=pathlib.Path.home()/'workspace'/'your_files'/name;dest.parent.mkdir(parents=True,exist_ok=True)
        print(name,run(p,w,h,js,dest),dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)

fails = 0
for label, w, h, theme, pal in [
        ('reno6', '360', '800', 'light', 'violet-gold'),
        ('reno6-dark-burgundy', '360', '800', 'dark', 'burgundy-rose'),
        ('reno6-ocean', '360', '800', 'light', 'ocean')]:
    p = outdir / f'mobilefix-{theme}-{pal}.html'
    p.write_text(page(theme, pal), encoding='utf-8')
    out = run(p, w, h)
    print(f'== {label}'); print(out)
    fails += out.count('FAIL ') + (1 if 'exception' in out else 0)
print('MOBILE-FIX', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
