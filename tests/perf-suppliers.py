#!/usr/bin/env python3
"""قياس فتح صفحة الموردين والتنقل ببيانات تجريبية (لا يلمس بيانات حقيقية).
الاستخدام: python3 tests/perf-suppliers.py [حركات لكل مورد]"""
import importlib.util, pathlib, subprocess, sys, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
N = int(sys.argv[1]) if len(sys.argv) > 1 else 60
SEED = r"""<script>(function(){
function d(o){var t=new Date();t.setDate(t.getDate()-o);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
var accounts=[];
for(var i=0;i<6;i++){var tx=[{id:'s'+i+'o',ts:1,type:'open',no:'',date:d(400),amount:20000,note:''}];
 for(var k=0;k<__N__;k++){var ty=k%5===4?'pay':(k%11===10?'ret':'inv');
  tx.push({id:'s'+i+'t'+k,ts:k,type:ty,no:String(170000+k),date:d(390-k%380),amount:900+(k*37)%3800,note:ty==='ret'?'مرتجع':''});}
 accounts.push({id:'s'+i,name:'مورد '+(i+1),term:2,tx:tx});}
for(var j=0;j<3;j++)accounts.push({id:'o'+j,name:'أخرى '+(j+1),kind:'oth',term:1,tx:[
 {id:'o'+j+'a',ts:1,type:'inv',no:'1',date:d(2),amount:3000,note:''}]});
localStorage.setItem('ledger-accounts-v1',JSON.stringify({sel:null,grace:7,pname:'صيدلية تجريبية',
 settings:{dayStart:'02:00',dayEntryCheck:'00:00'},accounts:accounts,trash:[],del:[],log:[],audit:[],dayCloses:[],archive:[]}));
localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير',emps:[]}));
localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','2.0.13');
localStorage.setItem('ledger-lastuser-v1','test');
localStorage.setItem('ledger-manual-view-v1',JSON.stringify({zoom:100}));
localStorage.setItem('ledger-mode-v1','f');
localStorage.setItem('ledger-theme','light');localStorage.setItem('ledger-palette','burgundy-rose');
document.documentElement.setAttribute('data-palette','burgundy-rose');
document.documentElement.setAttribute('data-theme','light');
localStorage.removeItem('ledger-sync-on');window.__PHARMACY_TEST__=1;
})();</script>""".replace('__N__', str(N))
BENCH = r"""
(function(){
 function click(sel){var b=document.querySelector(sel);if(b)b.click()}
 function bench(name,fn,n){var t0=performance.now();
  for(var i=0;i<n;i++){fn(i);void document.body.offsetHeight}
  return name+'='+Math.round((performance.now()-t0)/n*10)/10+'ms'}
 var out=[];
 out.push(bench('suppliersCycle',function(){click('.railbtn[data-appnav="home"]');
   click('#railAccBtn');click('[data-accpage="co"]')},20));
 out.push(bench('homeCycle',function(){click('#railAccBtn');click('[data-accpage="co"]');
   click('.railbtn[data-appnav="home"]')},20));
 out.push(bench('dayCycle',function(){click('.railbtn[data-appnav="home"]');
   click('.railbtn[data-appnav="day"]')},20));
 out.push(bench('statementCycle',function(){click('#railAccBtn');click('[data-accpage="co"]');
   var r=document.querySelector('#hb tr[data-id="s0"]');if(r)r.click()},10));
 return 'PERF '+out.join(' ');
})()
"""
CDP = r"""
const {spawn}=require('child_process');
const [chrome,html]=process.argv.slice(1);
const proc=spawn(chrome,['--headless=new','--disable-gpu','--no-sandbox',
 '--remote-debugging-port=0','--window-size=1920,1080','about:blank'],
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
 const ev=async expr=>{const r=await send('Runtime.evaluate',
   {expression:expr,returnByValue:true,awaitPromise:true},sid);
   return r&&r.result?r.result.value:undefined};
 await send('Page.enable',{},sid);await send('Runtime.enable',{},sid);
 await send('Page.navigate',{url:'file://'+html},sid);
 await new Promise(r=>setTimeout(r,2500));
 console.log(await ev(process.env.BENCH));
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},60000);
"""
page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
f = ROOT / 'shots-review' / 'perf.html'; f.parent.mkdir(exist_ok=True)
f.write_text(page, encoding='utf-8')
import os
env = dict(os.environ); env['BENCH'] = BENCH
run = subprocess.run(['node', '-e', CDP, CHROME, str(f)],
                     capture_output=True, text=True, timeout=180, env=env)
print((run.stdout.strip() + ' txPerSup=%d' % N) if 'PERF' in run.stdout
      else 'NO RESULT\n' + run.stdout[-300:] + run.stderr[-300:])
