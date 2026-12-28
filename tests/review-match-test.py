#!/usr/bin/env python3
"""مطابقة مراجعة المورد حركة حركة — بيانات تجريبية فقط.
الاستخدام: python3 tests/review-match-test.py [desktop|mobile|both|preview]"""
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
    {id:'o1',ts:1,type:'open',no:'',date:d(40),amount:38600,note:''},
    {id:'i1',ts:2,type:'inv',no:'10480',date:d(6),amount:10000,note:''},
    {id:'i2',ts:3,type:'inv',no:'10481',date:d(5),amount:8000,note:''},
    {id:'i3',ts:4,type:'inv',no:'10482',date:d(4),amount:12400,note:''},
    {id:'p1',ts:5,type:'pay',no:'',date:d(3),amount:20000,note:''},
    {id:'r1',ts:6,type:'ret',no:'10482',date:d(2),amount:650,note:'تالف'}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[{id:'e1',user:'emp',name:'موظف تجريبي',salt:'testsalt',hash:'%HASH%',perms:{tx:1,edit:1,del:1,acc:1,delacc:0,exp:0}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.1');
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
 const fire=(el)=>{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 async function openSupplier(){
   const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(350);
   const pg=$('[data-accpage="co"]');
   if(pg&&pg.offsetParent)pg.click();
   else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
   await wait(350);
   const row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(500);}
 await wait(700);
 await openSupplier();
 /* رصيد البرنامج: 38600+10000+8000+12400-20000-650=48350، كشف المورد 68350 (الدفعة مش عنده) */
 document.getElementById('revNew').click();await wait(400);
 document.getElementById('revDate').value=window.__D(1);fire(document.getElementById('revDate'));await wait(200);
 ok('match rows 6',$$('[data-revcheck]').length===6);
 /* بحث برقم الفاتورة */
 const srch=document.getElementById('revSearch');srch.value='10482';fire(srch);await wait(200);
 ok('search invoice',$$('[data-revcheck]').length===2);
 srch.value='';fire(srch);await wait(200);
 /* تعليم الكل ثم إلغاء الدفعة */
 document.getElementById('revAll').click();await wait(200);
 ok('select all',$$('[data-revcheck]:checked').length===6);
 const payBox=document.querySelector('[data-revcheck="p1"]');payBox.click();await wait(200);
 ok('unmatched shown',document.getElementById('revMoves').textContent.indexOf('اللي ما اتعلمش')>-1);
 document.getElementById('revSup').value='68350';fire(document.getElementById('revSup'));await wait(200);
 ok('diff is payment',document.getElementById('revDiff').value==='-20000.00');
 dlgBtn('اعتماد المراجعة').click();await wait(300);
 ok('blocked without kind+note',db().reviews.length===0&&document.getElementById('revErr').textContent.indexOf('سبب الفرق')>-1);
 document.getElementById('revKind').value='timing';
 document.getElementById('revReason').value='الدفعة لسه ما ظهرتش عند المورد';
 dlgBtn('اعتماد المراجعة').click();await wait(600);
 const rv=db().reviews[0];
 ok('review saved pending payment old stmt date',db().reviews.length===1&&rv.date===window.__D(1)&&rv.pending&&!!rv.pending.p1&&rv.diffKind==='timing');
 ok('matched hidden pending visible',main().indexOf('10480')===-1&&main().indexOf('لسه ما ظهرتش عند المورد')>-1&&main().indexOf('عرض الأقدم')>-1);
 /* المراجعة الجاية: الدفعة المرحلة باينة، وفاتورة ناقصة عندنا تتضاف متعلمة، ومبلغ غلط يتصلح */
 document.getElementById('revNew').click();await wait(400);
 ok('pending carried to next review',!!document.querySelector('[data-revcheck="p1"]'));
 document.getElementById('revAddBtn').click();await wait(200);
 document.getElementById('revAddType').value='inv';
 document.getElementById('revAddDate').value=window.__D(1);
 document.getElementById('revAddNo').value='10490';
 document.getElementById('revAddAmt').value='5000';
 document.getElementById('revAddSave').click();await wait(400);
 const added=db().accounts[0].tx.filter(t=>t.no==='10490')[0];
 ok('missing invoice added+checked',!!added&&document.querySelector('[data-revcheck="'+added.id+'"]').checked);
 /* مبلغ غلط: فاتورة 10490 من 5000 لـ4500 */
 const amt=document.querySelector('[data-revamt="'+added.id+'"]');amt.value='4500';fire(amt);await wait(400);
 ok('amount edited in list',db().accounts[0].tx.filter(t=>t.id===added.id)[0].amount===4500);
 /* كشف النهاردة: الرصيد 48350+4500=52850، الدفعة ظهرت عند المورد دلوقتي */
 document.getElementById('revAll').click();await wait(200);
 document.getElementById('revSup').value='52850';fire(document.getElementById('revSup'));await wait(200);
 dlgBtn('اعتماد المراجعة').click();await wait(600);
 const rv2=db().reviews[1];
 ok('second review saved',db().reviews.length===2&&rv2.date===window.__D(0)&&rv2.diff===0&&Object.keys(rv2.pending).length===0);
 ok('all matched hidden',main().indexOf('10490')===-1&&main().indexOf('لسه ما ظهرتش')===-1);
 /* موظف: يشوف آخر مراجعة بس، من غير أزرار */
 window.__pharmTest.setRole('emp',false);await wait(600);
 ok('employee sees strip no buttons',!!document.getElementById('revStrip')&&!document.getElementById('revNew')&&!document.getElementById('revUndo'));
 window.__pharmTest.setRole('own',false);await wait(600);
 ok('manager buttons back',!!document.getElementById('revNew')&&!!document.getElementById('revUndo'));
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
 if(process.env.THEME)await send('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('ledger-theme','"+process.env.THEME+"')}catch(e){}"},sid);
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
out = ROOT / 'shots-review' / 'review-match.html'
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
    match = ("document.getElementById('revNew').click();await wait(500);"
             "document.getElementById('revAll').click();await wait(200);"
             "document.querySelector('[data-revcheck=\"p1\"]').click();await wait(200);"
             "document.getElementById('revSup').value='68350';"
             "document.getElementById('revSup').dispatchEvent(new Event('input',{bubbles:true}));await wait(300);")
    shots = [
        ('preview-review-match-desktop.png', '1920', '1080', match, ''),
        ('preview-review-match-mobile.png', '360', '800', match, ''),
        ('preview-review-match-desktop-dark.png', '1920', '1080', match, 'dark'),
        ('preview-review-match-mobile-dark.png', '360', '800', match, 'dark'),
        ('preview-guide-desktop.png', '1920', '1080',
         "window.__pharmTest.guide();await wait(600);"
         "const secs=[].slice.call(document.querySelectorAll('.guide section'));"
         "const sec=secs.filter(x=>x.textContent.indexOf('مراجعة المورد')>-1)[0];"
         "if(sec)sec.scrollIntoView({block:'start'});await wait(300);", ''),
    ]
    for name, w, h, extra, theme in shots:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = base % extra; env['SHOT'] = str(dest)
        if theme: env['THEME'] = theme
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
print('review-match:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
