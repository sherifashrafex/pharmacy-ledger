#!/usr/bin/env python3
"""فرق كسور المراجعة أقل من جنيه — بيانات تجريبية فقط.
الاستخدام: python3 tests/review-fraction-test.py [desktop|mobile|both|preview]"""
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
 window.__D=d;
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'23:59',dayEntryCheck:'00:00'},
  workday:{day:d(0),startedAt:Date.now()},reviews:[],
  accounts:[{id:'s1',name:'مورد تجريبي',term:1,phone:'01001234567',tx:[
    {id:'o1',ts:1,type:'open',no:'',date:d(40),amount:10000,note:''},
    {id:'i1',ts:2,type:'inv',no:'101',date:d(30),amount:1000,note:'فاتورة أولى'},
    {id:'p1',ts:3,type:'pay',no:'',date:d(23),amount:300,note:'دفع أول'}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.2');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH)
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $=s=>document.querySelector(s),$$=s=>[].slice.call(document.querySelectorAll(s));
 const db=()=>JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const main=()=>document.getElementById('main').textContent;
 const dlgBtn=t=>$$('.dbtn button').filter(b=>b.textContent.indexOf(t)>-1)[0];
 async function openSupplier(){
   const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(350);
   const pg=$('[data-accpage="co"]');
   if(pg&&pg.offsetParent)pg.click();
   else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
   await wait(350);document.querySelector('#hb tr[data-id="s1"]').click();await wait(500);}
 async function openReview(sup){
   document.getElementById('revNew').click();await wait(350);
   document.getElementById('revDate').value=window.__D(0);
   document.getElementById('revDate').dispatchEvent(new Event('input',{bubbles:true}));
   const rs=document.getElementById('revSup');rs.value=String(sup);
   rs.dispatchEvent(new Event('input',{bubbles:true}));await wait(120);
   document.getElementById('revAll').click();await wait(120);}
 await wait(700);await openSupplier();
 /* الرصيد 10700، كشف المورد أقل بـ0.99: فرق +0.99 متجاهل */
 await openReview('10699.01');
 ok('0.99 diff shown',document.getElementById('revDiff').value==='0.99');
 ok('0.99 ignored note',!document.getElementById('revDiffNote').hidden&&
   document.getElementById('revDiffNote').textContent.indexOf('فرق كسور')>-1&&
   document.getElementById('revDiffNote').textContent.indexOf('متجاهل')>-1);
 ok('0.99 reason hidden',document.querySelector('.revReasonGrid').hidden);
 dlgBtn('اعتماد المراجعة').click();await wait(500);
 ok('0.99 approved no kind',db().reviews.length===1&&db().reviews[0].diff===0.99&&db().reviews[0].diffKind==='');
 ok('strip ignored fraction',main().indexOf('فرق كسور متجاهل')>-1);
 /* فاتورة 100: الرصيد 10800، فرق 1.00 بالظبط يقف من غير سبب */
 document.querySelector('[data-entrytype="inv"]').click();await wait(250);
 document.getElementById('fDate').value=window.__D(0);
 document.getElementById('fNo').value='401';
 document.getElementById('fAmt').value='100';
 document.getElementById('saveAll').click();await wait(500);
 await openReview('10799');
 ok('1.00 diff shown no ignored note',document.getElementById('revDiff').value==='1.00'&&
   document.getElementById('revDiffNote').hidden&&!document.querySelector('.revReasonGrid').hidden);
 dlgBtn('اعتماد المراجعة').click();await wait(300);
 ok('1.00 blocked without kind',db().reviews.length===1&&
   document.getElementById('revErr').textContent.indexOf('سبب الفرق')>-1);
 /* نفس النافذة: كشف المورد أعلى بـ0.50، فرق -0.50 متجاهل */
 const rs=document.getElementById('revSup');rs.value='10800.50';
 rs.dispatchEvent(new Event('input',{bubbles:true}));await wait(150);
 ok('-0.50 diff+ignored note',document.getElementById('revDiff').value==='-0.50'&&
   !document.getElementById('revDiffNote').hidden&&document.querySelector('.revReasonGrid').hidden);
 dlgBtn('اعتماد المراجعة').click();await wait(500);
 ok('-0.50 approved no kind',db().reviews.length===2&&db().reviews[1].diff===-0.5&&db().reviews[1].diffKind==='');
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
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
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
out = ROOT / 'shots-review' / 'review-fraction.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    base = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
            "await wait(700);"
            "const nav=[].slice.call(document.querySelectorAll('[data-appnav=\"accs\"]')).filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(400);"
            "const pg=document.querySelector('[data-accpage=\"co\"]');"
            "if(pg&&pg.offsetParent)pg.click();else{const s=[].slice.call(document.querySelectorAll('[data-navsheet]')).filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}"
            "await wait(400);document.querySelector('#hb tr[data-id=\"s1\"]').click();await wait(600);%s"
            "return document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK':'FONT?';})()")
    shots = [
        ('preview-review-fraction-desktop.png', '1920', '1080',
         "document.getElementById('revNew').click();await wait(500);"
         "document.getElementById('revSup').value='10699.01';"
         "document.getElementById('revSup').dispatchEvent(new Event('input',{bubbles:true}));await wait(200);"
         "document.getElementById('revAll').click();await wait(300);"),
        ('preview-review-fraction-mobile.png', '360', '800',
         "document.getElementById('revNew').click();await wait(500);"
         "document.getElementById('revSup').value='10699.01';"
         "document.getElementById('revSup').dispatchEvent(new Event('input',{bubbles:true}));await wait(200);"
         "document.getElementById('revAll').click();await wait(300);"),
    ]
    for name, w, h, extra in shots:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = base % extra; env['SHOT'] = str(dest)
        r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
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
    print('==', label); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:]))
    fails += r.stdout.count('FAIL ')
print('review-fraction:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
