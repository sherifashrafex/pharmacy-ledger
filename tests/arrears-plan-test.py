#!/usr/bin/env python3
"""خطة سداد المتأخرات — بيانات تجريبية فقط.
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
 var data=[['الشفاء',50000],['الحياة',32000],['الوفاء',18000],['النيل',10000],['فيوتشر',6000]];
 var accs=data.map(function(x,i){return{id:'s'+i,name:x[0],term:2,tx:[
  {id:'o'+i,ts:1,type:'open',no:'',date:'2026-10-01',amount:x[1],note:''}].concat(i===0?[{id:'pay-less',ts:2,type:'pay',no:'',date:'2026-12-28',amount:5000,note:'دفع أقل'}]:i===1?[{id:'pay-more',ts:3,type:'pay',no:'',date:'2026-12-28',amount:20000,note:'دفع أكتر'}]:[])}});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],accounts:accs,trash:[],del:[],log:[],audit:[],
  dayCloses:[],archive:[],workday:{day:'2026-12-30',startedAt:Date.now()},
  arrearsPlan:{id:'ap-old',start:'2027-01-02',days:10,createdAt:Date.now(),rows:[]}};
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
 const openPlan=async()=>{
   if(innerWidth>1100){
     document.getElementById('railRepBtn').click();await wait(200);
     document.querySelector('[data-reppage="ap"]').click();
   }else{
     document.querySelector('[data-appnav="more"]').click();await wait(300);
     const rep=[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('التقارير'));
     if(rep)rep.click();await wait(300);
     const ap=[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('خطة سداد'));
     if(ap)ap.click();
   }
   await wait(500);
 };
 await openPlan();
 let txt=document.body.innerText;
 ok('plan page opens',!!document.querySelector('.arrearsPlan'));
 ok('no forecast tab',!document.body.innerText.includes('توقع الدفعات'));
 ok('total snapshot 26-12 116000',txt.includes('116,000.00'));
 ok('daily adjusted 15166.67',txt.includes('15,166.67'));
 ok('less payer due 7500',txt.includes('7,500.00'));
 ok('more payer due 2000',txt.includes('2,000.00'));
 ok('paid actual shown',txt.includes('اتدفع فعلًا')&&txt.includes('25,000.00'));
 ok('nile due 1666.67',txt.includes('1,666.67'));
 ok('5 rows',document.querySelectorAll('.apRows tbody tr').length===5);
 ok('counter day 5 of 10',txt.includes('اليوم')&&txt.includes('5')&&txt.includes('10'));
 ok('elapsed 4 remaining 6',txt.includes('عدّى')&&txt.includes('4')&&txt.includes('باقي أيام الخطة'));
 const plan1=JSON.parse(localStorage.getItem('ledger-accounts-v1')).arrearsPlan;
 ok('future plan rebased to 2026-12-26',!!plan1&&plan1.start==='2026-12-26'&&plan1.rows.length===5);
 ok('snapshot excludes midweek payment',plan1.rows[0].arrears===50000&&plan1.rows[0].daily===5000);
 const db=window.__pharmTest.data();
 const a=db.accounts[0];
 const td=db.workday.day;
 a.tx.push({id:'pay-plan-1',ts:Date.now(),type:'pay',no:'',date:td,amount:5000,note:'دفعة خطة'});
 a.tx.push({id:'inv-plan-new',ts:Date.now()+1,type:'inv',no:'999',date:td,amount:70000,note:'فاتورة أثناء الخطة'});
 window.__pharmTest.save();await wait(300);
 await openPlan();
 txt=document.body.innerText;
 const plan2=JSON.parse(localStorage.getItem('ledger-accounts-v1')).arrearsPlan;
 ok('today payment deducted from due',txt.includes('10,166.67')&&txt.includes('2,500.00'));
 ok('paid actual includes today',txt.includes('30,000.00'));
 ok('snapshot unchanged',plan2.start==='2026-12-26'&&plan2.rows[0].arrears===50000&&plan2.rows[0].daily===5000);
 ok('new invoice excluded',txt.includes('116,000.00'));
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 const card=document.querySelector('.arrearsPlan').getBoundingClientRect();
 ok('card inside viewport',card.left>=-1&&card.right<=innerWidth+1);
 const cs=getComputedStyle(document.documentElement);
 R.push('INFO theme='+document.documentElement.dataset.theme+
   ' palette='+document.documentElement.dataset.palette+
   ' start='+plan2.start+' g='+cs.getPropertyValue('--g').trim()+
   ' payColor='+getComputedStyle(document.querySelector('.apPay')).color);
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
    nav = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
           "await wait(900);"
           "if(innerWidth>1100){document.getElementById('railRepBtn').click();await wait(200);"
           "document.querySelector('[data-reppage=\"ap\"]').click();}"
           "else{document.querySelector('[data-appnav=\"more\"]').click();await wait(300);"
           "[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('التقارير')).click();await wait(300);"
           "[...document.querySelectorAll('#actActs button')].find(b=>b.textContent.includes('خطة سداد')).click();}"
           "await wait(600);const okb=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='تمام');if(okb){okb.click();await wait(400);}const st=document.getElementById('apStart');if(st){st.click();await wait(600);}window.scrollTo(0,0);"
           "return (document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK ':'FONT? ')"
           "+document.documentElement.dataset.theme+' '+document.documentElement.dataset.palette"
           "+' overflow='+(document.documentElement.scrollWidth-innerWidth);})()")
    shots = [
        ('preview-arrears-plan-desktop.png', '1920', '1080', 'light', 'violet-gold'),
        ('preview-arrears-plan-mobile.png', '360', '800', 'light', 'violet-gold'),
        ('preview-arrears-plan-desktop-dark.png', '1920', '1080', 'dark', 'violet-gold'),
        ('preview-arrears-plan-mobile-dark.png', '360', '800', 'dark', 'violet-gold'),
        ('preview-arrears-plan-ocean-desktop.png', '1920', '1080', 'light', 'ocean'),
        ('preview-arrears-plan-burgundy-mobile-dark.png', '360', '800', 'dark', 'burgundy-rose'),
        ('preview-arrears-plan-pharmacy-desktop-dark.png', '1920', '1080', 'dark', 'pharmacy-green'),
    ]
    for name, w, h, theme, pal in shots:
        p = outdir / f'arrears-{theme}-{pal}.html'
        p.write_text(page(theme, pal), encoding='utf-8')
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        print(name, run(p, w, h, nav, dest), dest.stat().st_size if dest.exists() else 'MISSING')
    nav2 = nav.replace("window.scrollTo(0,0);",
        "document.querySelector('.apListHead').scrollIntoView();await wait(400);")
    dest = pathlib.Path.home() / 'workspace' / 'your_files' / 'preview-arrears-plan-mobile-table.png'
    print(dest.name, run(outdir / 'arrears-light-violet-gold.html', '360', '800', nav2, dest),
          dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)

fails = 0
for label, w, h, theme, pal in [
        ('desktop1920', '1920', '1080', 'light', 'violet-gold'),
        ('reno6', '360', '800', 'light', 'violet-gold'),
        ('desktop-dark-ocean', '1920', '1080', 'dark', 'ocean'),
        ('reno6-dark-burgundy', '360', '800', 'dark', 'burgundy-rose')]:
    p = outdir / f'arrears-{theme}-{pal}.html'
    p.write_text(page(theme, pal), encoding='utf-8')
    out = run(p, w, h)
    print(f'== {label}'); print(out)
    fails += out.count('FAIL ') + (1 if 'exception' in out else 0)
print('ARREARS-PLAN', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
