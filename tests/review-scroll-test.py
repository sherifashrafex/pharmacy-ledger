#!/usr/bin/env python3
"""ثبات مكان قائمة مراجعة المورد مع قائمة طويلة — بيانات تجريبية فقط.
الاستخدام: python3 tests/review-scroll-test.py [desktop|mobile|both|preview]"""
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
 var tx=[{id:'o1',ts:1,type:'open',no:'',date:d(60),amount:10000,note:''}];
 for(var i=1;i<=45;i++)tx.push({id:'i'+i,ts:i+1,type:'inv',no:String(20000+i),
  date:d(46-i),amount:1000+i*10,note:i%7?'':'ملاحظة تجريبية'});
 tx.push({id:'p1',ts:99,type:'pay',no:'',date:d(0),amount:5000,note:''});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'23:59',dayEntryCheck:'00:00'},
  workday:{day:d(0),startedAt:Date.now()},reviews:[],
  accounts:[{id:'s1',name:'مورد تجريبي',term:1,tx:tx}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'testsalt',hash:'%HASH%',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'%HASH%'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.1.2');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('%HASH%', PW_HASH)
OPEN = r"""
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const $$=s=>[].slice.call(document.querySelectorAll(s));
 await wait(700);
 const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(400);
 const pg=document.querySelector('[data-accpage="co"]');
 if(pg&&pg.offsetParent)pg.click();
 else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet==='co')[0];if(s)s.click()}
 await wait(400);
 document.querySelector('#hb tr[data-id="s1"]').click();await wait(600);
 document.getElementById('revNew').click();await wait(500);
"""
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 %OPEN%
 const list=()=>document.querySelector('#revMoves .revList');
 const body=()=>document.querySelector('#dlg .dbody');
 ok('long list 47',document.querySelectorAll('[data-revcheck]').length===47);
 ok('header once no row repeat',
   document.querySelectorAll('.revListHead').length===1&&
   document.querySelector('.revListHead').textContent.indexOf('موجودة في')>-1&&
   document.querySelector('#revMoves .revList').textContent.indexOf('موجودة في كشف المورد')===-1);
 /* انزل لنص القائمة وعلّم على حركة باينة */
 list().scrollTop=Math.floor((list().scrollHeight-list().clientHeight)/2);
 body().scrollTop=body().scrollHeight;
 await wait(150);
 const y0=list().scrollTop,b0=body().scrollTop;
 const lr=list().getBoundingClientRect();
 const vis=$$('[data-revcheck]').filter(c=>{const r=c.getBoundingClientRect();
   return r.top>lr.top+10&&r.bottom<lr.bottom-10})[0];
 ok('scrolled middle y='+y0,y0>200&&!!vis);
 const id=vis.dataset.revcheck;
 const row0=vis.closest('[data-revrow]'),list0=list();
 const scrolls0={win:scrollY,dlg:document.getElementById('dlg').scrollTop,
   box:document.querySelector('#dlg .dbox').scrollTop,body:b0,list:y0};
 vis.focus();vis.click();await wait(250);
 const scrolls1={win:scrollY,dlg:document.getElementById('dlg').scrollTop,
   box:document.querySelector('#dlg .dbox').scrollTop,body:body().scrollTop,list:list().scrollTop};
 R.push('MEASURE check before='+JSON.stringify(scrolls0)+' after='+JSON.stringify(scrolls1));
 ok('check keeps list place y='+list().scrollTop,Math.abs(list().scrollTop-y0)<=3);
 ok('check keeps dialog place',Math.abs(body().scrollTop-b0)<=3);
 ok('check keeps every scroll',JSON.stringify(scrolls0)===JSON.stringify(scrolls1));
 ok('check does not rebuild row/list',list()===list0&&
   document.querySelector('[data-revcheck="'+id+'"]')===vis&&
   vis.closest('[data-revrow]')===row0);
 ok('check keeps focus',document.activeElement&&document.activeElement.dataset.revcheck===id);
 ok('checked state',document.querySelector('[data-revcheck="'+id+'"]').checked);
 /* إلغاء التعليم من نفس المكان */
 document.querySelector('[data-revcheck="'+id+'"]').click();await wait(250);
 ok('uncheck keeps list place y='+list().scrollTop,Math.abs(list().scrollTop-y0)<=3);
 /* تعليم الكل وإلغاء التعليم */
 document.getElementById('revAll').click();await wait(250);
 ok('mark all keeps place+all checked',Math.abs(list().scrollTop-y0)<=3&&
   document.querySelectorAll('[data-revcheck]:checked').length===47);
 document.getElementById('revNone').click();await wait(250);
 ok('mark none keeps place+none checked',Math.abs(list().scrollTop-y0)<=3&&
   document.querySelectorAll('[data-revcheck]:checked').length===0);
 /* بحث برقم فاتورة في نص القائمة: التركيز يفضل في البحث والمكان ما يرجعش للأول */
 const srch=document.getElementById('revSearch');
 srch.focus();srch.value='2002';
 srch.dispatchEvent(new Event('input',{bubbles:true}));await wait(250);
 ok('search rows+focus',document.querySelectorAll('[data-revcheck]').length===10&&
   document.activeElement===srch);
 srch.value='';srch.dispatchEvent(new Event('input',{bubbles:true}));await wait(250);
 ok('clear search keeps focus+rows',document.querySelectorAll('[data-revcheck]').length===47&&
   document.activeElement===srch);
 /* آخر تعليم: سبب الفرق يختفي والملخص يتغير، وبرضه مفيش سكرول يتحرك */
 document.getElementById('revSame').click();await wait(200);
 document.getElementById('revAll').click();await wait(200);
 list().scrollTop=Math.floor((list().scrollHeight-list().clientHeight)/2);
 body().scrollTop=body().scrollHeight;await wait(150);
 const lr2=list().getBoundingClientRect();
 const vis2=$$('[data-revcheck]').filter(c=>{const r=c.getBoundingClientRect();
   return r.top>lr2.top+10&&r.bottom<lr2.bottom-10})[0];
 vis2.click();await wait(250);
 const sA={win:scrollY,body:body().scrollTop,list:list().scrollTop};
 const elA=document.querySelector('[data-revcheck="'+vis2.dataset.revcheck+'"]');
 elA.focus();elA.click();await wait(300);
 const sB={win:scrollY,body:body().scrollTop,list:list().scrollTop};
 R.push('MEASURE last-check before='+JSON.stringify(sA)+' after='+JSON.stringify(sB));
 ok('last check keeps every scroll',JSON.stringify(sA)===JSON.stringify(sB));
 ok('last check same element+focus',
   document.querySelector('[data-revcheck="'+vis2.dataset.revcheck+'"]')===elA&&
   document.activeElement===elA);
 ok('no horizontal overflow',document.documentElement.scrollWidth<=innerWidth+1);
 ok('font loaded',document.fonts&&document.fonts.check('16px ShamelSans'));
 return R.join('\n');
})()
""".replace('%OPEN%', OPEN)
PREVIEW = r"""
(async function(){
 %OPEN%
 const list=document.querySelector('#revMoves .revList');
 list.scrollTop=Math.floor((list.scrollHeight-list.clientHeight)/2);
 await wait(200);
 const lr=list.getBoundingClientRect();
 const vis=[].slice.call(document.querySelectorAll('[data-revcheck]')).filter(c=>{
   const r=c.getBoundingClientRect();return r.top>lr.top+10&&r.bottom<lr.bottom-10});
 vis.slice(0,1).forEach(c=>c.click());
 await wait(300);
 document.querySelector('#dlg .dbody').scrollTop=document.getElementById('revMoves').offsetTop-64;
 await wait(200);
 return (document.fonts&&document.fonts.check('16px ShamelSans')?'FONT-OK':'FONT?')+
   ' scroll='+document.querySelector('#revMoves .revList').scrollTop;
})()
""".replace('%OPEN%', OPEN)
BA = r"""
(async function(){
 %OPEN%
 const list=document.querySelector('#revMoves .revList');
 const body=document.querySelector('#dlg .dbody');
 list.scrollTop=Math.floor((list.scrollHeight-list.clientHeight)/2);
 body.scrollTop=document.getElementById('revMoves').offsetTop-64;
 await wait(200);
 const lr=list.getBoundingClientRect();
 const vis=[].slice.call(document.querySelectorAll('[data-revcheck]')).filter(c=>{
   const r=c.getBoundingClientRect();return r.top>lr.top+10&&r.bottom<lr.bottom-10})[0];
 const before={win:scrollY,body:body.scrollTop,list:list.scrollTop,id:vis.dataset.revcheck};
 if('%PHASE%'==='after'){vis.focus();vis.click();await wait(300)}
 const after={win:scrollY,body:body.scrollTop,list:list.scrollTop,
   checked:document.querySelector('[data-revcheck="'+before.id+'"]').checked,
   sameEl:document.querySelector('[data-revcheck="'+before.id+'"]')===vis};
 return 'BA %PHASE% before='+JSON.stringify(before)+' after='+JSON.stringify(after)+
   ' font='+(document.fonts&&document.fonts.check('16px ShamelSans'));
})()
""".replace('%OPEN%', OPEN)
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
out = ROOT / 'shots-review' / 'review-scroll.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
if mode == 'ba':
    for label, w, h in [('desktop1920', '1920', '1080'), ('desktop1024', '1024', '768'), ('mobile', '360', '800')]:
        for phase in ('before', 'after'):
            dest = pathlib.Path.home() / 'workspace' / 'your_files' / f'preview-review-check-{label}-{phase}.png'
            dest.parent.mkdir(parents=True, exist_ok=True)
            env = dict(os.environ); env['TEST_JS'] = BA.replace('%PHASE%', phase); env['SHOT'] = str(dest)
            r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                               capture_output=True, text=True, timeout=180, env=env)
            print(label, phase, r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)
if mode == 'preview':
    shots = [
        ('preview-review-scroll-desktop.png', '1920', '1080', ''),
        ('preview-review-scroll-mobile.png', '360', '800', ''),
        ('preview-review-scroll-desktop-dark.png', '1920', '1080', 'dark'),
        ('preview-review-scroll-mobile-dark.png', '360', '800', 'dark'),
    ]
    for name, w, h, theme in shots:
        dest = pathlib.Path.home() / 'workspace' / 'your_files' / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ); env['TEST_JS'] = PREVIEW; env['SHOT'] = str(dest)
        if theme: env['THEME'] = theme
        r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                           capture_output=True, text=True, timeout=180, env=env)
        print(name, r.stdout.strip(), dest.stat().st_size if dest.exists() else 'MISSING')
    sys.exit(0)
sizes = []
if mode in ('desktop', 'both'): sizes += [('desktop1920', '1920', '1080'), ('desktop1024', '1024', '768')]
if mode in ('mobile', 'both'): sizes.append(('reno6', '360', '800'))
fails = 0
for label, w, h in sizes:
    env = dict(os.environ); env['TEST_JS'] = TEST
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                       capture_output=True, text=True, timeout=180, env=env)
    print('==', label); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-500:]))
    fails += r.stdout.count('FAIL ')
print('review-scroll:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
