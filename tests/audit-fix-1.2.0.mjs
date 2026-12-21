#!/usr/bin/env node
/* فحص إصلاح 1.2.0: صفحة بدء بالثيمات، إشعارات جنب الجرس، خروج واحد. بيانات تجريبية فقط. */
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'shots-fix-1.2.0'); fs.mkdirSync(OUT,{recursive:true});
const chrome=path.join(process.env.HOME,'.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const proc=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--hide-scrollbars','--remote-debugging-port=9361','--user-data-dir=/tmp/pharmacy-fix120','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let targets;
for(let i=0;i<60;i++){try{targets=await(await fetch('http://127.0.0.1:9361/json')).json();break}catch{await sleep(200)}}
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r); let id=0; const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
const send=(method,params={})=>new Promise(res=>{const i=++id;pending.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
await send('Page.enable'); await send('Runtime.enable');
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});
 if(r.result?.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,600));return r.result?.result?.value}
async function shot(name){const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
 fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(r.result.data,'base64'))}
async function metrics(w,h){await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,screenWidth:w,screenHeight:h,deviceScaleFactor:1,mobile:w<720})}
const results=[]; const ok=(name,cond,extra={})=>results.push({name,pass:!!cond,...extra});
/* --- صفحة بدء Windows: 10 ثيمات × نهاري/ليلي --- */
const palettes=['violet-gold','ocean','burgundy-rose','petrol-mint','emerald-lime','sunset-violet','charcoal-gold','royal-turquoise','berry-cream','pharmacy-green'];
await metrics(1280,720);
for(const mode of ['light','dark'])for(const p of palettes){
 await send('Page.navigate',{url:`file://${ROOT}/desktop/splash.html?palette=${p}&mode=${mode}`}); await sleep(260);
 const m=await ev(`(()=>({palette:document.documentElement.dataset.palette,mode:document.documentElement.dataset.mode,
  bg1:getComputedStyle(document.documentElement).getPropertyValue('--bg1').trim(),
  font:getComputedStyle(document.querySelector('h1')).fontFamily,
  title:document.querySelector('h1').textContent}))()`);
 ok(`splash ${p} ${mode}`,m.palette===p&&m.mode===mode&&m.font.includes('ShamelSans')&&m.title.includes('دفتر'),m);
 await shot(`splash-${mode}-${p}`);
}
/* الافتراضي من غير اختيار: بنفسجي ليلي */
await send('Page.navigate',{url:`file://${ROOT}/desktop/splash.html`}); await sleep(260);
const def=await ev(`(()=>({palette:document.documentElement.dataset.palette,mode:document.documentElement.dataset.mode}))()`);
ok('splash default violet dark',def.palette==='violet-gold'&&def.mode==='dark',def);
/* --- صفحة البرنامج ببيانات تجريبية --- */
const dist=fs.readFileSync(path.join(ROOT,'dist/index.html'),'utf8');
const seed=`<script>(function(){var q=new URLSearchParams(location.search);
 function d(o){var t=new Date();t.setDate(t.getDate()-o);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية النور التجريبية',accounts:[
 {id:'s1',name:'شركة النيل للأدوية',term:2,debtLimit:1000,tx:[{id:'a1',ts:1,type:'open',no:'',date:d(40),amount:50000,note:''},{id:'a2',ts:2,type:'inv',no:'101',date:d(1),amount:18450,note:''}]},
 {id:'o1',name:'مستلزمات طبية',kind:'oth',tx:[{id:'e1',ts:1,type:'inv',no:'',date:d(1),amount:1200,note:''}]}],
 trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify(q.get('seed')==='emp'?{u:'emp',h:'h2'}:{u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','1.2.0');localStorage.setItem('ledger-zoom-v4','100');
 if(q.get('theme'))localStorage.setItem('ledger-theme',q.get('theme'));else localStorage.removeItem('ledger-theme');
 if(q.get('palette'))localStorage.setItem('ledger-palette',q.get('palette'));else localStorage.removeItem('ledger-palette');
 window.__PHARMACY_TEST__=1})();</script>`;
const pageFile=path.join(OUT,'audit-page.html');
fs.writeFileSync(pageFile,dist.replace('<nav class="rail',seed+'<nav class="rail',1));
let seq=0;
async function goto(query,w,h,action=''){
 await metrics(w,h); const u=()=>'file://'+pageFile+'?'+query+'&r='+(++seq);
 await send('Page.navigate',{url:u()}); await sleep(300);
 await send('Page.navigate',{url:u()}); await sleep(560);
 if(action){await ev(action); await sleep(320)}
}
const ALERT_MEASURE=`(()=>{const b=document.getElementById('alBtn').getBoundingClientRect();
 const p=document.getElementById('alPanel'),r=p.getBoundingClientRect();
 return {bell:{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width},
 panel:{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height},
 gap:r.top-b.bottom,display:getComputedStyle(p).display,vw:innerWidth,vh:innerHeight,
 topbarLogout:!!document.getElementById('logout'),
 railOut:[...document.querySelectorAll('.railout')].filter(x=>x.offsetParent).length}})()`;
for(const [w,h,label] of [[1440,900,'desktop1440'],[1280,800,'desktop1280']])
 for(const theme of ['light','dark'])for(const mini of [false,true]){
  await goto(`theme=${theme}&palette=violet-gold`,w,h,
   `${mini?"document.getElementById('railToggle').click();":''}document.getElementById('alBtn').click()`);
  const m=await ev(ALERT_MEASURE);
  ok(`alerts ${label} ${theme} ${mini?'mini':'expanded'}`,
   m.display!=='none'&&Math.abs(m.gap-8)<=1.5&&m.panel.left>=8&&m.panel.right<=m.vw-8&&m.panel.bottom<=m.vh-4&&
   Math.abs(m.panel.left-Math.max(12,Math.min(m.bell.left,m.vw-m.panel.width-12)))<=1.5&&!m.topbarLogout&&m.railOut===1,m);
  await shot(`alerts-${label}-${theme}-${mini?'mini':'expanded'}`);
 }
for(const [w,h,label] of [[390,844,'mobile390'],[360,740,'mobile360']])
 for(const theme of ['light','dark']){
  await goto(`theme=${theme}&palette=ocean`,w,h,`document.getElementById('alBtn').click()`);
  const m=await ev(ALERT_MEASURE);
  ok(`alerts ${label} ${theme}`,
   m.display!=='none'&&Math.abs(m.gap-8)<=1.5&&m.panel.left>=8&&m.panel.right<=m.vw-8&&m.panel.bottom<=m.vh-4&&!m.topbarLogout,m);
  await shot(`alerts-${label}-${theme}`);
  /* خروج الموبايل من المزيد بس */
  await ev(`document.getElementById('alBtn').click();document.querySelector('.bbtn[data-appnav="more"]').click()`); await sleep(320);
  const lo=await ev(`(()=>({out:[...document.querySelectorAll('[data-navsheet="out"]')].filter(x=>x.offsetParent).length,
   topbar:!!document.getElementById('logout')}))()`);
  ok(`logout ${label} ${theme}`,lo.out===1&&!lo.topbar,lo);
  await shot(`logout-${label}-${theme}`);
 }
/* موظف محدود: خروج واحد كمبيوتر وموبايل */
await goto('seed=emp&theme=light',1440,900);
let m=await ev(`(()=>({railOut:[...document.querySelectorAll('.railout')].filter(x=>x.offsetParent).length,topbar:!!document.getElementById('logout')}))()`);
ok('logout employee desktop',m.railOut===1&&!m.topbar,m); await shot('logout-employee-desktop');
await goto('seed=emp&theme=dark',390,844,`document.querySelector('.bbtn[data-appnav="more"]').click()`);
m=await ev(`(()=>({out:[...document.querySelectorAll('[data-navsheet="out"]')].filter(x=>x.offsetParent).length,topbar:!!document.getElementById('logout')}))()`);
ok('logout employee mobile',m.out===1&&!m.topbar,m); await shot('logout-employee-mobile');
/* قوائم الشريط العلوي والجانبي المصغر */
await goto('theme=light',1440,900,`document.getElementById('setBtn').click()`);
m=await ev(`(()=>{const r=document.getElementById('setPanel').getBoundingClientRect();
 return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,vw:innerWidth,vh:innerHeight,display:getComputedStyle(document.getElementById('setPanel')).display}})()`);
ok('settings panel on screen',m.display!=='none'&&m.left>=-1&&m.right<=m.vw+1&&m.top>=-1&&m.bottom<=m.vh+1,m);
await shot('settings-desktop-light');
await goto('theme=dark',1440,900,`document.getElementById('railToggle').click();document.querySelector('[data-appnav="accs"]').click()`);
m=await ev(`(()=>{const b=document.getElementById('railAccBtn').getBoundingClientRect(),t=document.getElementById('railAccTabs'),r=t.getBoundingClientRect();
 return {hidden:t.hidden,btnLeft:b.left,btnRight:b.right,tabLeft:r.left,tabRight:r.right,top:r.top,bottom:r.bottom,vw:innerWidth,vh:innerHeight}})()`);
ok('railmini submenu adjacent',!m.hidden&&m.tabRight<=m.btnLeft+2&&m.tabLeft>=0&&m.bottom<=m.vh,m);
await shot('railmini-submenu-dark');
/* boot overlay attrs + removal */
await goto('theme=dark&palette=berry-cream',390,844);
m=await ev(`(()=>({palette:document.documentElement.dataset.palette,bootMode:document.documentElement.dataset.bootMode,bootGone:!document.getElementById('bootSplash')}))()`);
ok('web boot theme attrs',m.palette==='berry-cream'&&m.bootMode==='dark'&&m.bootGone,m);
const failed=results.filter(r=>!r.pass);
fs.writeFileSync(path.join(OUT,'audit-report.json'),JSON.stringify({total:results.length,passed:results.length-failed.length,failed,results},null,2));
console.log(`fix audit: ${results.length-failed.length}/${results.length} passed`);
failed.forEach(f=>console.log('FAIL',f.name,JSON.stringify(f)));
ws.close(); proc.kill();
process.exit(failed.length?1:0);
