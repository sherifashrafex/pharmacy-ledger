#!/usr/bin/env node
/* فحص إلغاء اختيار الثيم من صفحة الدخول: لا منتقي، الدخول يتبع الثيم المحفوظ، عين 44 متوسطة، لا قص/تجاوز. بيانات تجريبية فقط. */
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'shots-login-no-theme'); fs.mkdirSync(OUT,{recursive:true});
const chrome=path.join(process.env.HOME,'.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const proc=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars','--remote-debugging-port=9363','--user-data-dir=/tmp/pharmacy-login-notheme','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let targets;
for(let i=0;i<60;i++){try{targets=await(await fetch('http://127.0.0.1:9363/json')).json();break}catch{await sleep(200)}}
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r); let id=0; const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
const send=(method,params={})=>new Promise(res=>{const i=++id;pending.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
await send('Page.enable'); await send('Runtime.enable');
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});
 if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,600));return r.result?.result?.value}
async function shot(name){const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
 fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(r.result.data,'base64'))}
const dist=fs.readFileSync(path.join(ROOT,'dist/index.html'),'utf8');
const seed=`<script>(function(){var q=new URLSearchParams(location.search);
 localStorage.setItem('ledger-accounts-v1',JSON.stringify({sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[],trash:[],del:[],log:[],dayCloses:[],audit:[]}));
 if(q.get('seed')==='setup')localStorage.removeItem('ledger-auth-v1');
 else localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.removeItem('ledger-session-v1');
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','1.2.0');localStorage.setItem('ledger-zoom-v4','100');
 if(q.get('theme'))localStorage.setItem('ledger-theme',q.get('theme'));else localStorage.removeItem('ledger-theme');
 if(q.get('palette'))localStorage.setItem('ledger-palette',q.get('palette'));else localStorage.removeItem('ledger-palette');
 window.__PHARMACY_TEST__=1})();</script>`;
const pageFile=path.join(OUT,'audit-page.html');
fs.writeFileSync(pageFile,dist.replace('<nav class="rail',seed+'<nav class="rail',1));
let seq=0;
async function goto(query,w,h,action=''){
 await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,screenWidth:w,screenHeight:h,deviceScaleFactor:1,mobile:w<720});
 const u=()=>'file://'+pageFile+'?'+query+'&r='+(++seq);
 await send('Page.navigate',{url:u()}); await sleep(300);
 await send('Page.navigate',{url:u()}); await sleep(560);
 if(action){await ev(action); await sleep(320)}
}
const MEASURE=`(()=>{const lock=document.getElementById('lock'),box=lock.querySelector('.box');
 const r=box?box.getBoundingClientRect():null;
 const eyes=[...lock.querySelectorAll('.peye')].map(e=>{const er=e.getBoundingClientRect();
  const inp=e.closest('.pwrap')?e.closest('.pwrap').querySelector('input'):null;
  const ir=inp?inp.getBoundingClientRect():null;
  return {w:er.width,h:er.height,dy:ir?Math.abs((er.top+er.height/2)-(ir.top+ir.height/2)):null}});
 return {mode:lock.dataset.mode,display:getComputedStyle(lock).display,
  picker:lock.querySelectorAll('[data-ltheme],[data-lmode],.lthemes').length,
  themeTxt:lock.textContent.includes('ثيم البرنامج'),
  palette:document.documentElement.getAttribute('data-palette'),
  theme:document.documentElement.getAttribute('data-theme'),
  overflowX:document.documentElement.scrollWidth-innerWidth,
  box:r?{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null,
  vw:innerWidth,vh:innerHeight,eyes,
  clipped:[...lock.querySelectorAll('button,h1,h2,label')].filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2).map(el=>el.textContent.trim().slice(0,30))}})()`;
const results=[]; const ok=(name,cond,extra={})=>{results.push({name,pass:!!cond,...extra});console.log((cond?'PASS ':'FAIL ')+name)};
const sizes=[[1440,900,'desktop1440'],[1280,800,'desktop1280'],[390,844,'mobile390'],[360,740,'mobile360']];
const palettes=['violet-gold','ocean','burgundy-rose','emerald-lime'];
let pi=0;
for(const [w,h,label] of sizes)for(const theme of ['light','dark']){
 const pal=palettes[pi++%palettes.length];
 await goto(`seed=login&theme=${theme}&palette=${pal}`,w,h);
 let m=await ev(MEASURE);
 ok(`pick ${label} ${theme} ${pal}`,m.mode==='pick'&&m.picker===0&&!m.themeTxt&&m.palette===pal&&m.theme===theme&&m.overflowX<=0&&m.box.left>=0&&m.box.right<=m.vw&&m.box.top>=-1&&m.box.bottom<=m.vh+1&&m.clipped.length===0,m);
 await shot(`pick-${label}-${theme}`);
 await ev(`document.querySelector('[data-pick="own"]').click()`); await sleep(320);
 m=await ev(MEASURE);
 ok(`pw ${label} ${theme} ${pal}`,m.mode==='pw'&&m.picker===0&&!m.themeTxt&&m.overflowX<=0&&m.box.left>=0&&m.box.right<=m.vw&&m.box.bottom<=m.vh+1&&m.eyes.length===1&&m.eyes[0].w>=44&&m.eyes[0].h>=44&&m.eyes[0].dy<=1.5&&m.clipped.length===0,m);
 await shot(`pw-${label}-${theme}`);
}
/* موظف + أول إعداد + افتراضي من غير محفوظ */
await goto('seed=login&theme=dark&palette=pharmacy-green',390,844,`document.querySelector('[data-pick="emp1"]').click()`);
let m=await ev(MEASURE);
ok('pw employee mobile dark',m.mode==='pw'&&m.picker===0&&m.palette==='pharmacy-green'&&m.eyes[0].w>=44&&m.eyes[0].dy<=1.5&&m.overflowX<=0,m);
await shot('pw-employee-mobile-dark');
for(const [w,h,label] of [[1440,900,'desktop1440'],[390,844,'mobile390']])for(const theme of ['light','dark']){
 await goto(`seed=setup&theme=${theme}&palette=royal-turquoise`,w,h);
 m=await ev(MEASURE);
 ok(`setup ${label} ${theme}`,m.mode==='setup'&&m.picker===0&&!m.themeTxt&&m.palette==='royal-turquoise'&&m.theme===theme&&m.overflowX<=0&&m.box.right<=m.vw&&m.box.bottom<=m.vh+1&&m.eyes.length===2&&m.eyes.every(e=>e.w>=44&&e.h>=44&&e.dy<=1.5)&&m.clipped.length===0,m);
 await shot(`setup-${label}-${theme}`);
}
await goto('seed=login',1280,800);
m=await ev(MEASURE);
ok('default violet-gold no picker',m.picker===0&&m.palette==='violet-gold',m);
await shot('pick-default-desktop');
fs.writeFileSync(path.join(OUT,'audit-report.json'),JSON.stringify(results,null,1));
const pass=results.filter(r=>r.pass).length;
console.log(`login-no-theme audit: ${pass}/${results.length}`);
proc.kill();
process.exit(pass===results.length?0:1);
