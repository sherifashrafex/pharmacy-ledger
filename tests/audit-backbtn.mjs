#!/usr/bin/env node
/* فحص زر رجوع الصفحات + إلغاء أنيميشن التنقل. بيانات تجريبية فقط. */
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'shots-backbtn'); fs.mkdirSync(OUT,{recursive:true});
const chrome=path.join(process.env.HOME,'.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const proc=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars','--remote-debugging-port=9367','--user-data-dir=/tmp/pharmacy-backbtn','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let targets;
for(let i=0;i<60;i++){try{targets=await(await fetch('http://127.0.0.1:9367/json')).json();break}catch{await sleep(200)}}
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r); let id=0; const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
const send=(method,params={})=>new Promise(res=>{const i=++id;pending.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
await send('Page.enable'); await send('Runtime.enable');
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});
 if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,800));return r.result?.result?.value}
async function shot(name){const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
 fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(r.result.data,'base64'))}
const seed=`<script>(function(){var q=new URLSearchParams(location.search);
 function d(off){var t=new Date();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var accs=[];for(var i=1;i<=14;i++)accs.push({id:'s'+i,name:'مورد تجريبي '+i,term:2,tx:[{id:'a'+i,ts:i,type:'inv',no:String(100+i),date:d(20),amount:1000*i,note:''},{id:'p'+i,ts:50+i,type:'pay',no:'',date:d(2),amount:100*i,note:''}]});
 accs.push({id:'o1',name:'مستلزمات تجريبية',kind:'oth',tx:[{id:'e1',ts:1,type:'inv',no:'',date:d(3),amount:1200,note:''}]});
 localStorage.setItem('ledger-accounts-v1',JSON.stringify({sel:null,grace:7,pname:'صيدلية تجريبية',accounts:accs,trash:[],del:[],log:[],dayCloses:[],audit:[]}));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','1.2.5');localStorage.setItem('ledger-zoom-v4','100');
 localStorage.setItem('ledger-theme',q.get('theme')||'dark');localStorage.removeItem('ledger-palette');
 localStorage.setItem('ledger-rail-mini',q.get('mini')==='1'?'1':'0');
 window.__PHARMACY_TEST__=1})();</script>`;
function pageFileFor(html,name){const f=path.join(OUT,name);fs.writeFileSync(f,html.replace('<nav class="rail',seed+'<nav class="rail',1));return f}
const dist=fs.readFileSync(path.join(ROOT,'dist/index.html'),'utf8');
const pageFile=pageFileFor(dist,'audit-page.html');
let seq=0;
async function goto(file,query,w,h){await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,screenWidth:w,screenHeight:h,deviceScaleFactor:1,mobile:w<720});
 const u=()=>'file://'+file+'?'+query+'&r='+(++seq);
 await send('Page.navigate',{url:u()});await sleep(300);await send('Page.navigate',{url:u()});await sleep(650)}
const results=[];const ok=(name,cond,extra={})=>{results.push({name,pass:!!cond,...extra});console.log((cond?'PASS ':'FAIL ')+name+(extra.v!==undefined?' = '+JSON.stringify(extra.v):''))};
const STATE=`(()=>{var b=document.getElementById('backBtn'),r=b?b.getBoundingClientRect():null;
 var brand=document.querySelector('.topbar .brand'),br=brand?brand.getBoundingClientRect():null;
 var tools=document.querySelector('.topbar .tools'),tr=tools?tools.getBoundingClientRect():null;
 var page=document.querySelector('.page');
 return {title:(document.querySelector('#main h1')||{}).textContent||'',acc:!!document.querySelector('.accActs'),
  back:b?{disabled:b.disabled,w:r.width,h:r.height,left:r.left,right:r.right,top:r.top}:null,
  brand:br?{left:br.left,right:br.right}:null,tools:tr?{left:tr.left,right:tr.right}:null,
  anim:page?getComputedStyle(page).animationName+'/'+getComputedStyle(page).animationDuration:'none',
  overflowX:document.documentElement.scrollWidth-innerWidth,scrollY:window.scrollY,
  hq:(document.getElementById('hq')||{}).value||'',rows:document.querySelectorAll('#hb tr[data-id]').length,
  setOpen:document.getElementById('setPanel').style.display==='block',
  setTab:(document.querySelector('#setPanel [data-st].on')||{}).dataset?.st||'',
  locked:document.body.classList.contains('locked')}})()`;
const click=sel=>ev(`(()=>{var e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.click();return true})()`);
async function navPage(k){ // desktop rail or mobile sheet
 await ev(`(()=>{var b=document.querySelector('.railbtn[data-appnav="${k}"],.bbtn[data-appnav="${k}"]');if(b)b.click()})()`);await sleep(180)}
async function accPage(k){await navPage('accs');await sleep(120);
 await ev(`(()=>{var b=document.querySelector('[data-accpage="${k}"]');if(b&&b.offsetParent){b.click();return}
  var s=[...document.querySelectorAll('[data-navsheet]')].find(x=>x.dataset.navsheet==='${k}');if(s)s.click()})()`);await sleep(220)}
async function repPage(k){await ev(`(()=>{var b=document.querySelector('.railbtn[data-appnav="reports"]');if(b&&b.offsetParent)b.click();
  else{var m=document.querySelector('.bbtn[data-appnav="more"]');if(m)m.click()}})()`);await sleep(180);
 await ev(`(()=>{var b=document.querySelector('[data-reppage="${k}"]');if(b&&b.offsetParent){b.click();return}
  var s=[...document.querySelectorAll('[data-navsheet]')].find(x=>x.dataset.navsheet==='${k}');if(s)s.click();
  else{var s2=[...document.querySelectorAll('[data-navsheet]')].find(x=>x.dataset.navsheet==='sum');if(s2)s2.click()}})()`);await sleep(220);
 await ev(`(()=>{var s=[...document.querySelectorAll('[data-navsheet]')].find(x=>x.dataset.navsheet==='${k}');if(s&&document.getElementById('actSheet').classList.contains('open'))s.click()})()`);await sleep(220)}
const back=async()=>{await click('#backBtn');await sleep(220)};

const sizes=[[1440,900,'desktop1440'],[1280,800,'desktop1280'],[390,844,'mobile390'],[360,740,'mobile360']];
for(const [w,h,label] of sizes)for(const theme of ['dark','light']){
 const mini=(label==='desktop1280')?'&mini=1':'';
 await goto(pageFile,'theme='+theme+mini,w,h);
 let st=await ev(STATE);
 ok(`${label} ${theme} first page back disabled`,st.back&&st.back.disabled===true,{v:st.back});
 ok(`${label} ${theme} back 44+ no overlap`,st.back.w>=44&&st.back.h>=44&&st.overflowX<=0&&(!st.brand||st.back.left>=st.brand.right-1||st.back.right<=st.brand.left+1),{v:{back:st.back,brand:st.brand,tools:st.tools}});
 ok(`${label} ${theme} no page animation`,st.anim.startsWith('none'),{v:st.anim});
 // suppliers -> search -> supplier -> back (same search)
 await accPage('co');
 await ev(`(()=>{var q=document.getElementById('hq');q.value='مورد تجريبي 3';q.dispatchEvent(new Event('input',{bubbles:true}))})()`);await sleep(150);
 st=await ev(STATE); ok(`${label} ${theme} search rows`,st.rows===1,{v:st.rows});
 await ev(`document.querySelector('#hb tr[data-id]').click()`);await sleep(250);
 st=await ev(STATE); ok(`${label} ${theme} supplier open back on`,st.acc&&st.back.disabled===false);
 if(label==='desktop1440'&&theme==='dark')await shot('supplier-desktop-dark');
 if(label==='mobile390'&&theme==='dark')await shot('supplier-mobile-dark');
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back to suppliers same search`,!st.acc&&st.hq==='مورد تجريبي 3'&&st.rows===1,{v:{hq:st.hq,rows:st.rows}});
 // clear search, scroll, open supplier, back restores scroll
 await ev(`(()=>{var q=document.getElementById('hq');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));window.scrollTo(0,300)})()`);await sleep(250);
 await ev(`(()=>{var r=document.querySelectorAll('#hb tr[data-id]')[5];if(r)r.click()})()`);await sleep(250);
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back restores scroll`,!st.acc&&st.scrollY>120,{v:st.scrollY});
 // home -> reports sum -> pr (data-go) -> back -> back
 await navPage('home');await repPage('sum');
 st=await ev(STATE);ok(`${label} ${theme} sum page`,st.title.includes('إجمالي المديونية'),{v:st.title});
 await ev(`(()=>{var b=document.querySelector('[data-go="pr"]');if(b)b.click()})()`);await sleep(250);
 st=await ev(STATE);const prTitle=st.title;
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back pr->sum`,st.title.includes('إجمالي المديونية'),{v:{prTitle,now:st.title}});
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back sum->home-ish`,!st.title.includes('إجمالي المديونية كاملة'),{v:st.title});
 // settings tabs chain
 await click('#setBtn');await sleep(350);
 await ev(`document.querySelector('#setPanel [data-st="ap"]').click()`);await sleep(200);
 st=await ev(STATE);ok(`${label} ${theme} settings ap`,st.setOpen&&st.setTab==='ap');
 if(label==='mobile390'&&theme==='light')await shot('settings-mobile-light');
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back settings tab`,st.setOpen&&st.setTab==='ph',{v:{tab:st.setTab,open:st.setOpen,nav:await ev('window.__navState&&window.__navState()')}});
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back closes settings to page`,!st.setOpen);
 // day + close pages reachable and back
 await navPage('day');st=await ev(STATE);
 ok(`${label} ${theme} day page`,st.title.includes('حركة يوم'),{v:st.title});
 await back();st=await ev(STATE);
 ok(`${label} ${theme} back from day`,!st.title.includes('حركة يوم'),{v:st.title});
}
// logout/login resets (desktop dark)
await goto(pageFile,'theme=dark',1440,900);
await accPage('co');await ev(`document.querySelector('#hb tr[data-id]').click()`);await sleep(250);
await ev(`document.querySelector('.railout[data-appnav="out"]').click()`);await sleep(300);
await ev(`(()=>{var b=[...document.querySelectorAll('.dbtn button')].find(x=>x.textContent.includes('خروج'));if(b)b.click()})()`);await sleep(400);
let st=await ev(STATE);
ok('logout locked back disabled',st.locked&&st.back.disabled===true,{v:st});
await ev(`(()=>{localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));location.reload()})()`);await sleep(900);
st=await ev(STATE);
ok('login again back disabled (reset)',!st.locked&&st.back.disabled===true,{v:st.back});
// dialog open: back does not close it
await accPage('co');await ev(`document.querySelector('#hb tr[data-id]').click()`);await sleep(250);
await click('#searchBtn');await sleep(300);
const dlgBefore=await ev(`document.getElementById('dlg').style.display`);
await click('#backBtn');await sleep(200);
const dlgAfter=await ev(`document.getElementById('dlg').style.display`);
st=await ev(STATE);
ok('back ignored while dialog open',dlgBefore==='flex'&&dlgAfter==='flex'&&st.acc,{v:{dlgBefore,dlgAfter}});
await ev(`(()=>{var b=[...document.querySelectorAll('.dbtn button')].find(x=>x.textContent.includes('إغلاق'));if(b)b.click()})()`);await sleep(150);
// timing: click-to-content median, after (new) 
async function timing(file,label){
 await goto(file,'theme=dark',1440,900);
 const times=await ev(`(async()=>{var out=[];var sleep=ms=>new Promise(r=>setTimeout(r,ms));
  for(var i=0;i<7;i++){var t0=performance.now();
   var b=document.querySelector('.railbtn[data-appnav="day"]');b.click();
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   out.push(Math.round(performance.now()-t0));
   document.querySelector('.railbtn[data-appnav="home"]').click();
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}
  var page=document.querySelector('.page');
  return {times:out,anim:page?getComputedStyle(page).animationName+'/'+getComputedStyle(page).animationDuration:'none'}})()`);
 const sorted=[...times.times].sort((a,b)=>a-b);const med=sorted[Math.floor(sorted.length/2)];
 console.log(`TIMING ${label}: median ${med}ms times=${times.times.join(',')} anim=${times.anim}`);
 return {med,...times}}
const after=await timing(pageFile,'after');
let before=null;
if(fs.existsSync('/tmp/dist-before-backbtn.html')){
 const bf=pageFileFor(fs.readFileSync('/tmp/dist-before-backbtn.html','utf8'),'audit-before.html');
 before=await timing(bf,'before')}
ok('animation removed (computed)',after.anim.startsWith('none'),{v:after.anim});
const fails=results.filter(r=>!r.pass);
fs.writeFileSync(path.join(OUT,'audit-report.json'),JSON.stringify({results,timing:{before,after}},null,1));
console.log(`\n${results.length-fails.length}/${results.length} passed`);
proc.kill();process.exit(fails.length?1:0);
