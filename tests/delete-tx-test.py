#!/usr/bin/env python3
"""حذف معاملة من أول مرة في كل أماكنه — بيانات تجريبية فقط، بلا مزامنة.
الاستخدام: python3 tests/delete-tx-test.py [desktop|mobile|both]"""
import importlib.util, os, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
SEED = r"""<script>(function(){
 function d(off){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);
  t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var tx=[];for(var i=0;i<30;i++)tx.push({id:'t'+i,ts:i+1,type:i%3===0?'inv':i%3===1?'pay':'ret',
  no:i%3===1?'':String(1000+i),date:d(30-i),amount:100+i,note:i%3===2?'مرتجع تجريبي':''});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:{dayStart:'02:00',dayEntryCheck:'00:00'},
  accounts:[{id:'s1',name:'مورد تجريبي',term:2,tx:tx},
            {id:'o1',name:'مستلزمات تجريبية',kind:'oth',tx:[
             {id:'o-t1',ts:1,type:'inv',no:'7',date:d(1),amount:50,note:''},
             {id:'o-t2',ts:2,type:'pay',no:'',date:d(0),amount:20,note:''}]}],
  trash:[],del:[],log:[],audit:[],dayCloses:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.0.14');
 localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>"""
TEST = r"""
(async function(){
 const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const $=s=>document.querySelector(s),$$=s=>[].slice.call(document.querySelectorAll(s));
 const db=()=>JSON.parse(localStorage.getItem('ledger-accounts-v1'));
 const has=id=>db().accounts.some(a=>a.tx.some(t=>t.id===id));
 const inTrash=id=>(db().trash||[]).some(x=>x.k==='tx'&&x.tx.id===id);
 const dlgBtn=t=>$$('.dbtn button').filter(b=>b.textContent.indexOf(t)>-1)[0];
 const delBtn=id=>document.querySelector('[data-del="'+id+'"]');
 async function openAcc(id){
   const nav=$$('[data-appnav="accs"]').filter(b=>b.offsetParent)[0];if(nav)nav.click();await wait(250);
   const kind=id==='o1'?'ot':'co';
   const pg=document.querySelector('[data-accpage="'+kind+'"]');
   if(pg&&pg.offsetParent)pg.click();
   else{const s=$$('[data-navsheet]').filter(x=>x.dataset.navsheet===kind)[0];if(s)s.click()}
   await wait(350);
   const row=document.querySelector('#hb tr[data-id="'+id+'"]');if(row)row.click();
   await wait(400);await raf();await wait(120);}
 async function delFlow(id,reason){
   const b=delBtn(id);if(!b)return 'no-button';
   b.click();await wait(200);
   if(!dlgBtn('حذف الحركة'))return 'no-confirm';
   const inp=document.getElementById('delTxReason');if(!inp)return 'no-reason';
   inp.value=reason;dlgBtn('حذف الحركة').click();await wait(300);await raf();await wait(150);
   return 'done';}
 await wait(600);
 await openAcc('s1');
 ok('statement rows rendered',$$('#scrRows [data-del]').length>0);
 /* إلغاء التأكيد: الحركة تفضل */
 delBtn('t29').click();await wait(200);dlgBtn('إلغاء').click();await wait(200);
 ok('cancel confirm keeps tx',has('t29')&&!inTrash('t29'));
 /* سبب قصير: يقف بتنبيه والحركة تفضل، وبعدين سبب صحيح يحذف من نفس النافذة */
 delBtn('t29').click();await wait(200);
 ok('one dialog confirm+reason',!!document.getElementById('delTxReason')&&!!dlgBtn('حذف الحركة'));
 document.getElementById('delTxReason').value='غلط'.slice(0,2);dlgBtn('حذف الحركة').click();await wait(200);
 ok('short reason blocked with error',has('t29')&&!!document.getElementById('delTxErr').textContent);
 document.getElementById('delTxReason').value='اتسجلت بالغلط';dlgBtn('حذف الحركة').click();
 await wait(350);await raf();await wait(150);
 ok('delete first time statement',!has('t29')&&inTrash('t29')&&!delBtn('t29'));
 /* تراجع من التوست يرجعها، وحذفها تاني يشتغل */
 const undo=$$('.toast button')[0];ok('undo toast shown',!!undo);
 if(undo){undo.click();await wait(350);await raf();await wait(150)}
 ok('undo restores tx',has('t29')&&!inTrash('t29')&&!!delBtn('t29'));
 ok('delete again after undo',(await delFlow('t29','حذف نهائي للتجربة'))==='done'&&!has('t29')&&inTrash('t29'));
 /* فلاتر الكشف: فواتير ومرتجعات ودفع */
 for(const [kind,id] of [['inv','t27'],['ret','t26'],['pay','t28']]){
   const f=document.getElementById('aFilter');f.value=kind;
   f.dispatchEvent(new Event('change',{bubbles:true}));
   await wait(350);await raf();await wait(150);
   ok('delete filter '+kind,(await delFlow(id,'حذف من فلتر '+kind))==='done'&&!has(id)&&inTrash(id));}
 const f=document.getElementById('aFilter');f.value='all';
 f.dispatchEvent(new Event('change',{bubbles:true}));await wait(350);await raf();
 /* حذف سريع متتالي من غير انتظار طويل بين كل واحدة */
 let seq=true;
 for(const id of ['t24','t23','t22']){if((await delFlow(id,'حذف متتالي'))!=='done'||has(id))seq=false}
 ok('sequential deletes',seq);
 /* موردين أخرى */
 await openAcc('o1');
 ok('delete other account',(await delFlow('o-t2','حذف دفع موردين أخرى'))==='done'&&!has('o-t2')&&inTrash('o-t2'));
 /* سلة المحذوفات: استرجاع من أول مرة */
 const trashBefore=(db().trash||[]).length;
 const bt=document.getElementById('bTrash');if(bt)bt.click();
 await wait(300);
 const rb=document.querySelector('[data-r]');ok('trash dialog rows',!!rb);
 if(rb){rb.click();await wait(400)}
 ok('trash restore first time',(db().trash||[]).length===trashBefore-1);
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
 console.log(r&&r.exceptionDetails?JSON.stringify(r.exceptionDetails).slice(0,500)
   :r&&r.result?r.result.value:'?');
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},120000);
"""
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
out = ROOT / 'shots-review' / 'delete-tx.html'
out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf-8')
mode = sys.argv[1] if len(sys.argv) > 1 else 'both'
sizes = []
if mode in ('desktop', 'both'): sizes.append(('desktop1920', '1920', '1080'))
if mode in ('mobile', 'both'): sizes.append(('reno6', '360', '800'))
fails = 0
for label, w, h in sizes:
    env = dict(os.environ); env['TEST_JS'] = TEST
    r = subprocess.run(['node', '-e', CDP, CHROME, str(out), w, h],
                       capture_output=True, text=True, timeout=180, env=env)
    print('==', label); print(r.stdout.strip() or ('NO RESULT ' + r.stderr[-300:]))
    fails += r.stdout.count('FAIL ')
print('DELETE-TX', 'ALL PASS' if fails == 0 else f'{fails} FAIL')
sys.exit(1 if fails else 0)
