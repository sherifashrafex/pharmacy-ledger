#!/usr/bin/env python3
"""شارة يوم الشغل وتكرار إشعار التقفيل كل 5 دقائق — بيانات تجريبية فقط.
الاستخدام: python3 tests/workday-badge-forced-repeat-test.py [desktop|mobile|both|preview]"""
import hashlib, importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
PW_HASH = hashlib.pbkdf2_hmac('sha256', b'1234', b'testsalt', 100000).hex()

def seed(due, dark=False, palette='violet-gold'):
    return r"""<script>(function(){
 /* نمسك مؤقتات 5 دقائق بس عشان نثبت الميعاد وننفذ الرجوع من غير انتظار حقيقي */
 var realSet=window.setTimeout,realClear=window.clearTimeout,nextId=900000;
 window.__forcedTimers=[];
 window.setTimeout=function(fn,ms){
   if(ms===300000){var id=++nextId;window.__forcedTimers.push({id:id,ms:ms,fn:fn});return id}
   return realSet.apply(window,arguments)};
 window.clearTimeout=function(id){
   window.__forcedTimers=window.__forcedTimers.filter(function(t){return t.id!==id});
   return realClear.apply(window,arguments)};
 function d(off){var t=new Date();t.setDate(t.getDate()-off);
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var due=%DUE%;
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'04:00',dayEntryCheck:'23:30'},
  users:{rev:3,emps:[]},reviews:[],
  accounts:[{id:'s1',name:'مورد تجريبي',term:2,tx:[
    {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
    {id:'a2',ts:2,type:'inv',no:'101',date:d(3),amount:10000,note:''}]},
   {id:'o1',name:'مستلزمات تجريبية',kind:'oth',tx:[
    {id:'o1t',ts:1,type:'inv',no:'7',date:d(1),amount:1200,note:''}]}],
  trash:[],del:[],log:[],audit:[],dayCloses:[],archive:[],
  workday:{day:due?d(2):d(0),startedAt:Date.now()-(due?172800000:0)}};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.4');
 localStorage.setItem('ledger-theme','%THEME%');document.documentElement.setAttribute('data-theme','%THEME%');
 localStorage.setItem('ledger-palette','%PALETTE%');document.documentElement.setAttribute('data-palette','%PALETTE%');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH).replace('%DUE%', 'true' if due else 'false') \
        .replace('%THEME%', 'dark' if dark else 'light').replace('%PALETTE%', palette)

def page(due, dark=False, palette='violet-gold'):
    return HTML.replace('<nav class="rail', seed(due, dark, palette) + '<nav class="rail', 1)

TEST_NORMAL = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $$=s=>[].slice.call(document.querySelectorAll(s));
 const db=()=>JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const badge=()=>document.getElementById('workdayBadge');
 const badgeOk=()=>{const b=badge(),r=b&&b.getBoundingClientRect();
   if(innerWidth<=700)return !!b&&(getComputedStyle(b).display==='none'||getComputedStyle(b).display==='contents')&&getComputedStyle(b.querySelector('.wb-label')).display==='none'&&
     document.getElementById('workdayBadgeDate').textContent===db().workday.day;
   const tools=document.querySelector('#topbar .tools'),title=document.getElementById('pageTitle');
   return !!b&&b.textContent.indexOf('يوم الشغل:')>-1&&
     document.getElementById('workdayBadgeDate').textContent===db().workday.day&&
     r.width>100&&r.height>=26&&r.left>=-1&&r.right<=innerWidth+1&&
     getComputedStyle(b).display!=='none'&&tools.contains(b)&&
     r.right<title.getBoundingClientRect().left};
 const modal=()=>{const d=document.getElementById('dlg');
   return d&&d.style.display==='flex'?d.textContent:''};
 await wait(900);
 ok('badge home',badgeOk());
 if(innerWidth>700){const b=badge(),bs=getComputedStyle(b),ds=getComputedStyle(document.getElementById('workdayBadgeDate'));
  ok('desktop badge matches mobile pill',parseFloat(bs.borderTopLeftRadius)>=14&&bs.justifyContent==='center'&&ds.color!==bs.color&&bs.backgroundColor!==ds.color);
  ok('fullscreen icon removed',!document.getElementById('fsBtn'));}
 ok('no forced before deadline',modal().indexOf('لازم تقفّل')===-1);
 ok('no repeat timer before deadline',window.__forcedTimers.length===0);
 /* الموردين ثم حساب مورد */
 let nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(350);
 let pg=document.querySelector('[data-accpage="co"]');
 if(pg&&pg.offsetParent)pg.click();
 else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
 await wait(450);ok('badge suppliers',badgeOk());
 const row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(550);
 ok('badge account',badgeOk()&&document.body.textContent.indexOf('مورد تجريبي')>-1);
 /* حركة يوم */
 nav=$$('[data-appnav="day"]').filter(b=>b.offsetParent)[0];
 if(nav)nav.click();else{
   const more=$$('[data-appnav="more"]').filter(b=>b.offsetParent)[0];if(more)more.click();await wait(350);
   const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='day')[0];if(s)s.click()}
 await wait(500);ok('badge day page',badgeOk());
 /* تقفيل اليوم */
 nav=$$('[data-appnav="close"]').filter(b=>b.offsetParent)[0];
 if(nav)nav.click();else{
   const more=$$('[data-appnav="more"]').filter(b=>b.offsetParent)[0];if(more)more.click();await wait(350);
   const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='close')[0];if(s)s.click()}
 await wait(500);ok('badge close page',badgeOk());
 if(innerWidth<=700){
   const more=$$('[data-appnav="more"]').filter(b=>b.offsetParent)[0];
   if(more)more.click();await wait(450);
   const row=document.querySelector('#actSheet .workdayMore'),rr=row&&row.getBoundingClientRect();
   const rowStyle=row&&getComputedStyle(row),dateEl=row&&row.querySelector('.num'),
     dateStyle=dateEl&&getComputedStyle(dateEl),labelEl=row&&row.querySelector('span');
   ok('badge in more sheet',!!row&&row.textContent.indexOf('يوم الشغل:')>-1&&
     row.textContent.indexOf(db().workday.day)>-1&&rr.width>200&&rr.right<=innerWidth+1&&
     document.getElementById('actTitle').textContent==='المزيد');
   ok('more badge matches requested pill',!!row&&!row.querySelector('svg')&&
     rowStyle.justifyContent==='center'&&rr.height>=44&&rr.height<=52&&
     parseFloat(rowStyle.borderTopLeftRadius)>=14&&
     Math.abs(((labelEl.getBoundingClientRect().left+dateEl.getBoundingClientRect().right)/2)-
       (rr.left+rr.width/2))<3&&dateStyle.color!==rowStyle.color&&
     rowStyle.backgroundColor!==dateStyle.color);
   document.getElementById('actSheet').click();await wait(250);
 }
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('topbar inside viewport',document.getElementById('topbar').getBoundingClientRect().right<=innerWidth+1);
 return R.join('\n');
})()
"""

TEST_DUE = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $$=s=>[].slice.call(document.querySelectorAll(s));
 const db=()=>JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const modal=()=>{const d=document.getElementById('dlg');
   return d&&d.style.display==='flex'?d.textContent:''};
 const btn=t=>$$('.dbtn button').filter(b=>b.textContent.trim()===t)[0];
 const badgeOk=()=>{const b=document.getElementById('workdayBadge'),r=b.getBoundingClientRect();
   if(innerWidth<=700)return (getComputedStyle(b).display==='none'||getComputedStyle(b).display==='contents')&&getComputedStyle(b.querySelector('.wb-label')).display==='none'&&
     document.getElementById('workdayBadgeDate').textContent===db().workday.day;
   return b.textContent.indexOf(db().workday.day)>-1&&r.width>100&&r.right<=innerWidth+1&&
     r.right<document.getElementById('pageTitle').getBoundingClientRect().left};
 async function fireTimer(label){
   const t=window.__forcedTimers[window.__forcedTimers.length-1];
   ok(label+' scheduled exactly 5m',!!t&&t.ms===300000);
   if(t){window.__forcedTimers=window.__forcedTimers.filter(x=>x.id!==t.id);t.fn()}
   await wait(350);}
 await wait(1200);
 ok('badge overdue workday',badgeOk());
 ok('forced on open',modal().indexOf('لازم تقفّل يوم الشغل')>-1);
 ok('forced explains repeat',modal().indexOf('هيرجع بعد 5 دقائق')>-1);
 ok('one dialog only',$$('#dlg .dbox').length===1);
 /* مشاهدة بس -> يرجع بعد 5 دقائق */
 btn('مشاهدة بس').click();await wait(250);
 ok('view-only closes',modal()==='');
 await fireTimer('view-only');
 ok('forced returns after view-only',modal().indexOf('لازم تقفّل')>-1&&$$('#dlg .dbox').length===1);
 /* قفل بالضغط بره النافذة -> يرجع */
 document.getElementById('dlg').click();await wait(250);
 ok('backdrop closes',modal()==='');
 await fireTimer('backdrop');
 ok('forced returns after backdrop',modal().indexOf('لازم تقفّل')>-1);
 /* قفل بـEsc -> يرجع */
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 await wait(250);ok('esc closes',modal()==='');
 await fireTimer('esc');
 ok('forced returns after esc',modal().indexOf('لازم تقفّل')>-1);
 /* المنع لسه شغال: محاولة إضافة من حساب مورد */
 btn('مشاهدة بس').click();await wait(200);
 let nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(350);
 let pg=document.querySelector('[data-accpage="co"]');
 if(pg&&pg.offsetParent)pg.click();
 else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
 await wait(450);
 const row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(550);
 const before=db().accounts[0].tx.length;
 const no=document.getElementById('fNo'),amt=document.getElementById('fAmt');
 if(no&&amt){no.value='777';amt.value='100';document.getElementById('saveAll').click();await wait(400)}
 ok('add still blocked',db().accounts[0].tx.length===before&&modal().indexOf('لازم تقفّل')>-1);
 /* تقفيل فعلي: المؤقت القديم ما يرجعش الإشعار بعد التقفيل */
 btn('تقفيل اليوم دلوقتي').click();await wait(600);
 ok('close page opens',!!document.getElementById('clGo'));
 let guard=0;
 while(guard++<5){
   const go=document.getElementById('clGo');if(!go)break;
   go.click();await wait(450);
   const conf=btn('اعتماد التقفيل');if(conf)conf.click();await wait(650);
   const d=db(),dl=new Date(d.workday.day+'T00:00:00');dl.setDate(dl.getDate()+1);
   const p=d.settings.dayStart.split(':');dl.setHours(+p[0],+p[1],0,0);
   if(Date.now()<dl.getTime())break;
   if(modal().indexOf('لازم تقفّل')>-1){btn('تقفيل اليوم دلوقتي').click();await wait(500)}
 }
 ok('workday advanced',db().dayCloses.length>=1);
 const stale=window.__forcedTimers.slice();
 stale.forEach(t=>t.fn());await wait(400);
 ok('no forced after actual close',modal().indexOf('لازم تقفّل')===-1);
 ok('badge new workday',badgeOk());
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
for name, due, dark, palette in [('normal', False, False, 'violet-gold'),
                        ('due', True, False, 'violet-gold'),
                        ('normal-dark', False, True, 'violet-gold'),
                        ('ocean', False, False, 'ocean'),
                        ('ocean-dark', False, True, 'ocean')]:
    p = outdir / f'workday-badge-{name}.html'
    p.write_text(page(due, dark, palette), encoding='utf-8'); pages[name] = p

mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'preview':
    wait_font = ("(async function(){const wait=ms=>new Promise(r=>setTimeout(r,ms));"
                 "await wait(1000);"
                 "if(innerWidth<=700&&!document.querySelector('#dlg .dbox')){"
                 "const m=[].slice.call(document.querySelectorAll('[data-appnav=\"more\"]')).filter(b=>b.offsetParent)[0];"
                 "if(m){m.click();await wait(600)}}"
                 "const row=document.querySelector('#actSheet .workdayMore');"
                 "return (document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK ':'FONT? ')"
                 "+document.getElementById('workdayBadge').textContent.trim()"
                 "+(row?' | MORE:'+row.textContent.trim():'')"
                 "+' | COLORS:'+(function(){const el=innerWidth<=700?row:document.getElementById('workdayBadge');"
                 "if(!el)return '-';const cs=getComputedStyle(el),ds=getComputedStyle(el.querySelector('.num'));"
                 "return cs.backgroundColor+'/'+cs.borderTopColor+'/'+ds.color})();})()")
    shots = [
        ('preview-workday-badge-desktop.png', 'normal', '1920', '1080'),
        ('preview-workday-badge-mobile.png', 'normal', '360', '800'),
        ('preview-workday-badge-desktop-dark.png', 'normal-dark', '1920', '1080'),
        ('preview-workday-badge-mobile-dark.png', 'normal-dark', '360', '800'),
        ('preview-workday-badge-ocean-desktop.png', 'ocean', '1920', '1080'),
        ('preview-workday-badge-ocean-mobile.png', 'ocean', '360', '800'),
        ('preview-workday-badge-ocean-desktop-dark.png', 'ocean-dark', '1920', '1080'),
        ('preview-workday-badge-ocean-mobile-dark.png', 'ocean-dark', '360', '800'),
        ('preview-forced-close-repeat-desktop.png', 'due', '1920', '1080'),
        ('preview-forced-close-repeat-mobile.png', 'due', '360', '800'),
    ]
    for name, pg, w, h in shots:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = wait_font; env['SHOT'] = str(dest)
        r = subprocess.run(['node', '-e', CDP, CHROME, str(pages[pg]), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(name, r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)

sizes = []
if mode in ('desktop', 'both'): sizes.append(('desktop1920', '1920', '1080'))
if mode in ('mobile', 'both'): sizes.append(('reno6', '360', '800'))
fails = 0
for label, w, h in sizes:
    for pg, test in [('normal', TEST_NORMAL), ('due', TEST_DUE)]:
        env = dict(os.environ); env['TEST_JS'] = test
        r = subprocess.run(['node', '-e', CDP, CHROME, str(pages[pg]), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(f'== {label} {pg}'); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:]))
        fails += r.stdout.count('FAIL ') + (1 if 'exceptionDetails' in r.stdout or '"exceptionId"' in r.stdout else 0)
print('WORKDAY-BADGE-FORCED-REPEAT', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
