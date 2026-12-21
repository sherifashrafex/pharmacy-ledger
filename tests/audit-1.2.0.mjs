#!/usr/bin/env node
/* تدقيق تنسيق 1.2.0 ثلاث جولات: لقطات، قياسات آلية، تفاعل.
   بيانات تجريبية فقط، بلا مزامنة وبلا بيانات حقيقية.
   الاستخدام: node tests/audit-1.2.0.mjs [all|shots|measure|interact] */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(ROOT, 'shots-1.2.0-audit');
fs.mkdirSync(OUT, { recursive: true });
const mode = process.argv[2] || 'all';
const home = process.env.HOME;
const chrome = path.join(home, '.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const proc = spawn(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--hide-scrollbars', '--remote-debugging-port=9357', '--user-data-dir=/tmp/pharmacy-120-audit', 'about:blank'],
  { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60; i++) {
  try { targets = await (await fetch('http://127.0.0.1:9357/json')).json(); break; }
  catch { await sleep(200); }
}
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable'); await send('Runtime.enable');
async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800));
  return r.result?.result?.value;
}

/* صفحة بذرة: بيانات تجريبية + جلسة مدير/موظف/فارغ حسب ?seed= */
const dist = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
const seed = `<script>
(function(){
 var q=new URLSearchParams(location.search), kind=q.get('seed')||'mgr';
 function d(off){var t=new Date();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db=kind==='empty'?{sel:null,grace:7,pname:'صيدلية النور التجريبية',accounts:[],trash:[],del:[],log:[],dayCloses:[],audit:[]}:
 {sel:null,grace:7,pname:'صيدلية النور التجريبية',accounts:[
  {id:'s1',name:'شركة النيل للأدوية والمستلزمات الطبية الحديثة',term:2,debtLimit:100000,phone:'01001234567',rep:'أستاذ كريم',tx:[
   {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
   {id:'a2',ts:2,type:'inv',no:'101',date:d(40),amount:184250,note:''},
   {id:'a3',ts:3,type:'pay',no:'',date:d(5),amount:50000,note:'تحويل',pm:'trf',alloc:[{tx:'a1',amt:50000}]},
   {id:'a4',ts:4,type:'ret',no:'55',date:d(3),amount:4320,note:''},
   {id:'a5',ts:5,type:'inv',no:'102',date:d(1),amount:18450,note:''},
   {id:'a6',ts:6,type:'pay',no:'',date:d(0),amount:3000,note:'',alloc:[{tx:'a2',amt:3000}]}]},
  {id:'s2',name:'المتحدة للتوريدات الطبية',term:4,tx:[
   {id:'b1',ts:1,type:'inv',no:'77',date:d(35),amount:96480,note:''},
   {id:'b2',ts:2,type:'pay',no:'',date:d(0),amount:25000,note:''}]},
  {id:'s3',name:'ابن سينا فارما',invToday:true,tx:[{id:'c1',ts:1,type:'inv',no:'9',date:d(0),amount:38610,note:''}]},
  {id:'o1',name:'مستلزمات طبية',kind:'oth',tx:[{id:'e1',ts:1,type:'inv',no:'',date:d(1),amount:1200,note:''}]},
  {id:'o2',name:'مستحضرات تجميل',kind:'oth',tx:[
   {id:'e2',ts:1,type:'inv',no:'',date:d(6),amount:7400,note:''},
   {id:'e3',ts:2,type:'pay',no:'',date:d(0),amount:2000,note:''}]}
 ],trash:[],del:[],log:[{ts:Date.now(),act:'إضافة',acc:'شركة النيل',txt:'فاتورة 102',u:'test'}],
 dayCloses:[],audit:[{id:'au1',ts:Date.now()-3600000,u:'مدير تجريبي',act:'حذف حركة',acc:'المتحدة',aid:'s2',txid:'b9',before:{type:'inv',no:'70',amount:1000,date:d(9)},after:null,reason:'اتسجلت مرتين',sensitive:true}]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',
  emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 if(kind==='login')localStorage.removeItem('ledger-session-v1');
 else if(kind==='emp')localStorage.setItem('ledger-session-v1',JSON.stringify({u:'emp',h:'h2'}));
 else localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');localStorage.setItem('ledger-seen-ver','1.2.0');
 localStorage.setItem('ledger-zoom-v4','100');
 var th=q.get('theme');if(th)localStorage.setItem('ledger-theme',th);else localStorage.removeItem('ledger-theme');
 var pal=q.get('palette');if(pal)localStorage.setItem('ledger-palette',pal);else localStorage.removeItem('ledger-palette');
 window.__PHARMACY_TEST__=1;
})();
</script>`;
const pageFile = path.join(OUT, 'audit-page.html');
fs.writeFileSync(pageFile, dist.replace('<nav class="rail', seed + '<nav class="rail', 1));
const base = 'file://' + pageFile;
let navSeq = 0;

async function goto(query, w, h, action = '') {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: w, screenHeight: h, deviceScaleFactor: 1, mobile: w < 720 });
  const u = () => base + '?' + (query ? query + '&' : '') + 'r=' + (++navSeq);
  await send('Page.navigate', { url: u() });
  await sleep(300);
  await send('Page.navigate', { url: u() });
  await sleep(520);
  if (action) { await evalJs(action); await sleep(340); }
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64'));
}
async function clipShot(name, selector) {
  const box = await evalJs(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});
    if(!el)return null;el.scrollIntoView({block:'center'});
    const r=el.getBoundingClientRect();
    return {x:Math.max(0,r.left-8),y:Math.max(0,r.top-8),width:Math.min(innerWidth,r.width+16),height:Math.min(innerHeight,r.height+16)}})()`);
  if (!box) return false;
  await sleep(160);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, clip: { ...box, scale: 2 } });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64'));
  return true;
}

const MEASURE = `(()=>{
 const vis=el=>{const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
  return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'};
 const label=el=>(el.getAttribute('aria-label')||el.innerText||el.value||el.tagName).trim().replace(/[ ]+/g,' ').slice(0,40);
 const out={overflowX:document.documentElement.scrollWidth-innerWidth,clipped:[],smallTouch:[],eye:[],cards:[],pdf:[],contrast:[]};
 [...document.querySelectorAll('button:not(.icon-btn):not(.ib),h1,h2,h3,.stat b,.hcard b,.hcard small,.stat small,.ltheme small')]
  .filter(vis).forEach(el=>{
   if(el.scrollWidth>el.clientWidth+1&&getComputedStyle(el).overflowX!=='auto'&&getComputedStyle(el).textOverflow!=='ellipsis')
    out.clipped.push({el:label(el),sw:el.scrollWidth,cw:el.clientWidth})});
 out.clipped=out.clipped.slice(0,10);
 [...document.querySelectorAll('button,input,select,textarea,a[href]')].filter(vis).forEach(el=>{
  if(el.type==='checkbox'||el.type==='radio')return;
  if(el.offsetWidth<44||el.offsetHeight<44)out.smallTouch.push({el:label(el),w:el.offsetWidth,h:el.offsetHeight})});
 out.smallTouch=out.smallTouch.slice(0,14);
 [...document.querySelectorAll('.peye')].filter(vis).forEach(eye=>{
  const inp=eye.parentElement.querySelector('input'),er=eye.getBoundingClientRect(),ir=inp.getBoundingClientRect();
  out.eye.push({w:eye.offsetWidth,h:eye.offsetHeight,dy:Math.round(((er.top+er.height/2)-(ir.top+ir.height/2))*10)/10,
   gapRight:Math.round(er.left-ir.left),padLeft:parseFloat(getComputedStyle(inp).paddingLeft)})});
 const groups={'.hcard':'.homeGrid','.stat':'.stats','.ccard':'.closeChecks','.ltheme':'.lt-grid','.palette-card':'#paletteGallery'};
 Object.keys(groups).forEach(sel=>{
  const els=[...document.querySelectorAll(sel)].filter(vis);if(els.length<2)return;
  const rows={};els.forEach(el=>{const r=el.getBoundingClientRect(),k=Math.round(r.top/8);
   (rows[k]=rows[k]||[]).push({h:Math.round(r.height),w:Math.round(r.width),el:label(el)})});
  Object.values(rows).forEach(row=>{if(row.length<2)return;
   const hs=row.map(x=>x.h),diff=Math.max(...hs)-Math.min(...hs);
   if(diff>2)out.cards.push({sel,row:row.map(x=>x.el+':'+x.h+'x'+x.w),diff})})});
 [...document.querySelectorAll('.printActions')].filter(vis).forEach(p=>{
  const a=p.querySelector('.pdfBtn'),b=p.querySelector('.printMore');if(!a||!b)return;
  const pr=p.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();
  out.pdf.push({h:Math.round(pr.height),ah:Math.round(ar.height),bh:Math.round(br.height),
   gap:Math.round(Math.abs(ar.right-br.left)<Math.abs(br.right-ar.left)?br.left-ar.right:ar.left-br.right)})});
 function lum(c){const m=c.match(/[\\d.]+/g);if(!m)return null;let[r,g,b]=m.slice(0,3).map(Number);if(Math.max(r,g,b)<=1){r*=255;g*=255;b*=255}
  const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};
  return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)}
 function bgOf(el){let n=el;while(n){const cs=getComputedStyle(n);
   if(cs.backgroundImage&&cs.backgroundImage!=='none')return null;
   const c=cs.backgroundColor;
   if(c&&c!=='transparent'){const mm=c.match(/[0-9.]+/g);
    if(!mm||mm.length<4||parseFloat(mm[3])>=0.9)return c}
   n=n.parentElement}return 'rgb(255,255,255)'}
 [...document.querySelectorAll('p,small,label,td,th,.stat,.hcard small,.ccard p,.lt-note')]
  .filter(vis).filter(el=>el.innerText&&el.innerText.trim()).slice(0,220).forEach(el=>{
   if(el.closest('.stat,.hcard,.palette-card,.rail,.bnav,.topbar'))return;
   const bgc=bgOf(el);if(!bgc)return;const fg=lum(getComputedStyle(el).color),bg=lum(bgc);
   if(fg==null||bg==null)return;
   const ratio=(Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
   if(ratio<4.5)out.contrast.push({el:label(el),ratio:Math.round(ratio*100)/100,fg:getComputedStyle(el).color,bg:bgc})});
 out.contrast=out.contrast.slice(0,10);
 return out})()`;

const THEMES = ['violet-gold', 'ocean', 'burgundy-rose', 'petrol-mint', 'emerald-lime',
  'sunset-violet', 'charcoal-gold', 'royal-turquoise', 'berry-cream', 'pharmacy-green'];
const NAV = k => `(()=>{const b=document.querySelector('.railbtn[data-appnav="${k}"]');
  if(b&&b.offsetParent){b.click();return}
  const m=document.querySelector('.bbtn[data-appnav="more"]');if(m)m.click();
  setTimeout(()=>{const s=document.querySelector('[data-navsheet="${k}"]');if(s)s.click()},60)})()`;
const REP = k => `(()=>{const b=document.querySelector('[data-reppage="${k}"]');
  if(b&&b.offsetParent){b.click();return}
  const r=document.querySelector('.railbtn[data-appnav="reports"]');
  if(r&&r.offsetParent){r.click();setTimeout(()=>{const b2=document.querySelector('[data-reppage="${k}"]');if(b2)b2.click()},60);return}
  const m=document.querySelector('.bbtn[data-appnav="more"]');if(m)m.click();
  setTimeout(()=>{const s=document.querySelector('[data-navsheet="sum"]');if(s)s.click();
   setTimeout(()=>{const s2=document.querySelector('[data-navsheet="${k}"]');if(s2)s2.click()},80)},60)})()`;
const ACC = k => `(()=>{const b=document.querySelector('[data-accpage="${k}"]');
  if(b&&b.offsetParent){b.click();return}
  const a=document.querySelector('.railbtn[data-appnav="accs"]');
  if(a&&a.offsetParent){a.click();setTimeout(()=>{const b2=document.querySelector('[data-accpage="${k}"]');if(b2)b2.click()},60);return}
  const m=document.querySelector('.bbtn[data-appnav="accs"]');if(m)m.click();
  setTimeout(()=>{const s=document.querySelector('[data-navsheet="${k}"]');if(s)s.click()},60)})()`;
const SUP = `(()=>{const a=document.querySelector('.railbtn[data-appnav="accs"]');
  if(a&&a.offsetParent){a.click();setTimeout(()=>{document.querySelector('[data-accpage="co"]').click();
   setTimeout(()=>document.querySelector('#hb tr[data-id]').click(),80)},60);return}
  const m=document.querySelector('.bbtn[data-appnav="accs"]');if(m)m.click();
  setTimeout(()=>{document.querySelector('[data-navsheet="co"]').click();
   setTimeout(()=>document.querySelector('#hb tr[data-id]').click(),80)},60)})()`;

const states = [];
/* دخول: الثيمات العشرة نهاري وليلي كمبيوتر وموبايل */
for (const pal of THEMES) for (const th of ['light', 'dark']) {
  states.push({ name: `login-pick-${pal}-${th}-desktop`, q: `seed=login&theme=${th}&palette=${pal}`, w: 1440, h: 900 });
  states.push({ name: `login-pick-${pal}-${th}-mobile`, q: `seed=login&theme=${th}&palette=${pal}`, w: 390, h: 844 });
}
states.push(
  { name: 'login-pw-light-desktop', q: 'seed=login&theme=light', w: 1440, h: 900, act: `document.querySelector('[data-pick="own"]').click()` },
  { name: 'login-pw-dark-mobile', q: 'seed=login&theme=dark', w: 390, h: 844, act: `document.querySelector('[data-pick="own"]').click()` },
  { name: 'login-pw-emp-mobile', q: 'seed=login&theme=light', w: 360, h: 780, act: `document.querySelector('[data-pick="emp1"]').click()` },
  { name: 'login-setup-desktop', q: 'seed=login&theme=light', w: 1280, h: 800, act: `localStorage.removeItem('ledger-auth-v1');location.reload()` },
);
/* صفحات البرنامج */
const pages = [
  ['home', ''], ['suppliers', ACC('co')], ['other', ACC('ot')], ['supplier', SUP],
  ['day', NAV('day')], ['sum', REP('sum')], ['period', REP('pr')], ['forecast', REP('fc')],
  ['close', NAV('close')], ['guide', `document.querySelector('#helpBtn').click();
    setTimeout(()=>{const b=[...document.querySelectorAll('.hlist button')].find(x=>x.textContent.includes('عن البرنامج'));if(b)b.click();
     setTimeout(()=>{const g=document.querySelector('#abGuide');if(g)g.click()},80)},80)`],
];
for (const [name, act] of pages) {
  states.push({ name: `${name}-desktop-light`, q: 'theme=light', w: 1440, h: 900, act });
  states.push({ name: `${name}-desktop1280-light`, q: 'theme=light', w: 1280, h: 800, act });
  states.push({ name: `${name}-mobile-light`, q: 'theme=light', w: 390, h: 844, act });
  states.push({ name: `${name}-mobile360-light`, q: 'theme=light', w: 360, h: 780, act });
  states.push({ name: `${name}-desktop-dark`, q: 'theme=dark', w: 1440, h: 900, act });
  states.push({ name: `${name}-mobile-dark`, q: 'theme=dark', w: 390, h: 844, act });
}
states.push(
  { name: 'home-full-desktop', q: 'theme=light', w: 1440, h: 900, act: `document.querySelector('[data-mode="f"]').click()` },
  { name: 'home-full-mobile', q: 'theme=dark', w: 390, h: 844, act: `document.querySelector('[data-mode="f"]').click()` },
  { name: 'railmini-desktop', q: 'theme=light', w: 1440, h: 900, act: `document.querySelector('#railToggle').click()` },
  { name: 'empty-home-desktop', q: 'seed=empty&theme=light', w: 1440, h: 900 },
  { name: 'empty-home-mobile', q: 'seed=empty&theme=dark', w: 390, h: 844 },
  { name: 'emp-home-mobile', q: 'seed=emp&theme=light', w: 390, h: 844 },
  { name: 'emp-close-desktop', q: 'seed=emp&theme=light', w: 1440, h: 900, act: NAV('close') },
  { name: 'supplier-entry-pay-desktop', q: 'theme=light', w: 1440, h: 900, act: SUP + `;setTimeout(()=>document.querySelector('[data-entrytype="pay"]').click(),220)` },
  { name: 'supplier-docs-mobile', q: 'theme=light', w: 390, h: 844, act: SUP + `;setTimeout(()=>document.querySelector('[data-tab="docs"]').click(),220)` },
  { name: 'supplier-monthly-desktop', q: 'theme=dark', w: 1280, h: 800, act: SUP + `;setTimeout(()=>document.querySelector('[data-tab="mo"]').click(),220)` },
  { name: 'day-oth-mobile', q: 'theme=light', w: 390, h: 844, act: NAV('day') + `;setTimeout(()=>{const k=document.querySelector('#dKind');k.value='oth';k.dispatchEvent(new Event('change',{bubbles:true}))},160)` },
);
/* إعدادات: كل التبويبات */
for (const tab of ['ph', 'ap', 'ac', 'sy', 'da', 'pr', 'ab', 'dz']) {
  const act = `document.querySelector('#setBtn').click();setTimeout(()=>document.querySelector('[data-st="${tab}"]').click(),80)`;
  states.push({ name: `settings-${tab}-desktop`, q: 'theme=light', w: 1440, h: 900, act });
  states.push({ name: `settings-${tab}-mobile`, q: 'theme=light', w: 390, h: 844, act });
}
states.push(
  { name: 'settings-ap-dark-desktop', q: 'theme=dark', w: 1440, h: 900, act: `document.querySelector('#setBtn').click();setTimeout(()=>document.querySelector('[data-st="ap"]').click(),80)` },
  { name: 'settings-dz-open-desktop', q: 'theme=light', w: 1440, h: 900, act: `document.querySelector('#setBtn').click();setTimeout(()=>document.querySelector('[data-st="dz"]').click(),80)` },
);
/* مربعات وقوائم */
const dialogs = [
  ['alloc', SUP + `;setTimeout(()=>{document.querySelector('[data-entrytype="pay"]').click();
    document.querySelector('#fAmt').value='5000';document.querySelector('#saveAll').click()},240)`],
  ['quick-ret', `document.querySelector('[data-qt="ret"]').click()`],
  ['add-acc', `document.querySelector('[data-addacc="sup"]').click()`],
  ['search', `document.querySelector('#searchBtn').click()`],
  ['alerts', `document.querySelector('#alBtn').click()`],
  ['help', `document.querySelector('#helpBtn').click()`],
  ['whatsnew', `document.querySelector('#helpBtn').click();setTimeout(()=>{const b=[...document.querySelectorAll('.hlist button')].find(x=>x.textContent.includes('إيه الجديد'));if(b)b.click()},80)`],
  ['audit', `document.querySelector('#setBtn').click();setTimeout(()=>{document.querySelector('[data-st="da"]').click();
    setTimeout(()=>document.querySelector('#auditBtn').click(),80)},80)`],
  ['health', `document.querySelector('#setBtn').click();setTimeout(()=>{document.querySelector('[data-st="da"]').click();
    setTimeout(()=>document.querySelector('#healthBtn').click(),80)},80)`],
  ['pdf-menu', `document.querySelector('.printMore').click()`],
  ['home-detail', `document.querySelector('[data-hcard="arrears"]').click()`],
  ['sheet-mobile', `document.querySelector('#fabAdd').click()`],
  ['more-mobile', `document.querySelector('.bbtn[data-appnav="more"]').click()`],
];
for (const [name, act] of dialogs) {
  states.push({ name: `dlg-${name}-desktop`, q: 'theme=light', w: 1440, h: 900, act });
  states.push({ name: `dlg-${name}-mobile`, q: 'theme=light', w: 390, h: 844, act });
  states.push({ name: `dlg-${name}-mobile-dark`, q: 'theme=dark', w: 360, h: 780, act });
}

const report = { states: [], problems: [] };
if (mode === 'all' || mode === 'shots' || mode === 'measure') {
  for (const st of states) {
    await goto(st.q, st.w, st.h, st.act || '');
    if (mode !== 'measure') await shot(st.name);
    const m = await evalJs(MEASURE);
    const bad = [];
    if (m.overflowX > 1) bad.push(`overflowX=${m.overflowX}`);
    if (m.clipped.length) bad.push('clipped=' + JSON.stringify(m.clipped));
    if (st.w <= 1100 && m.smallTouch.length) bad.push('smallTouch=' + JSON.stringify(m.smallTouch));
    m.eye.forEach(e => { if (e.w < 44 || e.h < 44 || Math.abs(e.dy) > 1.5 || e.padLeft < e.w + e.gapRight) bad.push('eye=' + JSON.stringify(e)); });
    if (m.cards.length) bad.push('cardRows=' + JSON.stringify(m.cards));
    m.pdf.forEach(p => { if (p.ah !== p.bh || Math.abs(p.gap) > 1) bad.push('pdf=' + JSON.stringify(p)); });
    if (m.contrast.length) bad.push('contrast=' + JSON.stringify(m.contrast));
    report.states.push({ name: st.name, ...m, bad });
    if (bad.length) report.problems.push({ name: st.name, bad });
    console.log((bad.length ? 'BAD ' : 'OK  ') + st.name + (bad.length ? ' :: ' + bad.join(' ; ') : ''));
  }
  /* لقطات مقربة: كروت متجاورة وعين كلمة السر */
  await goto('theme=light', 1440, 900); await clipShot('closeup-home-cards-desktop', '.homeGrid');
  await goto('theme=light', 390, 844); await clipShot('closeup-home-cards-mobile', '.homeGrid');
  await goto('seed=login&theme=light', 1440, 900, `document.querySelector('[data-pick="own"]').click()`);
  await clipShot('closeup-eye-login-desktop', '.pwrap');
  await goto('seed=login&theme=dark', 390, 844, `document.querySelector('[data-pick="own"]').click()`);
  await clipShot('closeup-eye-login-mobile-dark', '.pwrap');
  await goto('theme=light', 1440, 900, NAV('close')); await clipShot('closeup-close-cards-desktop', '.closeChecks');
  await goto('theme=light', 390, 844, NAV('close')); await clipShot('closeup-close-cards-mobile', '.stats');
}

/* الجولة الثالثة: تفاعل وحالات مفتوحة */
const inter = [];
async function check(name, query, w, h, script) {
  await goto(query, w, h);
  const r = await evalJs(script);
  inter.push({ name, pass: !!r });
  console.log((r ? 'PASS ' : 'FAIL ') + name);
}
if (mode === 'all' || mode === 'interact') {
  await check('login theme persists to app', 'seed=login&theme=light', 1280, 800, `(async()=>{
    document.querySelector('[data-ltheme="ocean"]').click();
    return document.documentElement.getAttribute('data-palette')==='ocean'&&localStorage.getItem('ledger-palette')==='ocean'})()`);
  await check('login mode dark applies', 'seed=login&theme=light', 390, 844, `(async()=>{
    document.querySelector('[data-lmode="dark"]').click();
    await new Promise(r=>setTimeout(r,250));
    return document.documentElement.getAttribute('data-theme')==='dark'})()`);
  await check('day filter oth only', 'theme=light', 1280, 800, `(async()=>{
    ${NAV('day')};await new Promise(r=>setTimeout(r,250));
    const k=document.querySelector('#dKind');k.value='oth';k.dispatchEvent(new Event('change',{bubbles:true}));
    await new Promise(r=>setTimeout(r,150));
    const t=document.querySelector('#dRes').textContent;
    return t.includes('مستحضرات')&&!t.includes('النيل')})()`);
  await check('alloc manual invalid blocked', 'theme=light', 1280, 800, `(async()=>{
    ${SUP};await new Promise(r=>setTimeout(r,420));
    document.querySelector('[data-entrytype="pay"]').click();
    document.querySelector('#fAmt').value='100';document.querySelector('#saveAll').click();
    await new Promise(r=>setTimeout(r,200));
    const inp=document.querySelector('.allocIn');inp.value='999999';inp.dispatchEvent(new Event('input',{bubbles:true}));
    [...document.querySelectorAll('.dbtn button')].find(b=>b.textContent.includes('حفظ بالتوزيع')).click();
    await new Promise(r=>setTimeout(r,150));
    return !!document.querySelector('#allocErr')&&document.querySelector('#allocErr').textContent.length>0})()`);
  await check('close then add blocked then reopen', 'theme=light', 1280, 800, `(async()=>{
    ${NAV('close')};await new Promise(r=>setTimeout(r,250));
    document.querySelector('#clGo').click();await new Promise(r=>setTimeout(r,150));
    [...document.querySelectorAll('.dbtn button')].find(b=>b.textContent.includes('اعتماد التقفيل')).click();
    await new Promise(r=>setTimeout(r,200));
    const db1=JSON.parse(localStorage.getItem('ledger-accounts-v1'));
    const closed=db1.dayCloses.some(r=>r.status==='closed');
    document.querySelector('#clReopen').click();await new Promise(r=>setTimeout(r,150));
    document.querySelector('#rsnIn').value='تصحيح'; 
    [...document.querySelectorAll('.dbtn button')].find(b=>b.textContent==='تأكيد').click();
    await new Promise(r=>setTimeout(r,200));
    const db2=JSON.parse(localStorage.getItem('ledger-accounts-v1'));
    return closed&&db2.dayCloses.some(r=>r.status==='open')&&db2.audit.some(x=>x.act==='إعادة فتح يوم'&&x.sensitive)})()`);
  await check('employee cannot close', 'seed=emp&theme=light', 1280, 800, `(async()=>{
    ${NAV('close')};await new Promise(r=>setTimeout(r,250));
    const b=document.querySelector('#clGo');return !!b&&b.disabled})()`);
  await check('sync error state visible', 'theme=light', 1280, 800, `(async()=>{
    window.__pharmTest.syncPhase('error',true,Date.now()-86400000);
    await new Promise(r=>setTimeout(r,200));
    const chip=document.querySelector('#syncRefresh');
    return !!chip&&chip.style.display!=='none'})()`);
  await check('forecast numbers present', 'theme=light', 1280, 800, `(async()=>{
    ${REP('fc')};await new Promise(r=>setTimeout(r,350));
    const t=document.querySelector('#main').textContent;
    return t.includes('خلال 7 أيام')&&t.includes('خلال 30 يوم')})()`);
}
report.interactions = inter;
fs.writeFileSync(path.join(OUT, 'audit-report.json'), JSON.stringify(report, null, 1));
const badStates = report.problems.length;
const badInter = inter.filter(x => !x.pass).length;
console.log(`\nSTATES ${report.states.length} bad=${badStates} | INTERACTIONS ${inter.length} failed=${badInter}`);
ws.close(); proc.kill();
process.exit(badStates || badInter ? 1 : 0);
