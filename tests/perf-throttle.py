#!/usr/bin/env python3
"""قياس أداء بخنق معالج ومحاكاة رسم فعلي (إطارات) — بيانات تجريبية فقط.
الاستخدام: python3 tests/perf-throttle.py [حركات لكل مورد]"""
import importlib.util, pathlib, subprocess, sys, os
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
N = int(sys.argv[1]) if len(sys.argv) > 1 else 60
SEED = open(ROOT / 'tests/perf-suppliers.py', encoding='utf-8').read()
SEED = SEED[SEED.index('SEED = r"""') + 11:SEED.index('""".replace')].replace('__N__', str(N))
BENCH = r"""
(async function(){
 const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const click=s=>{const b=document.querySelector(s);if(b)b.click()};
 async function act(name,setup,fn,n){const ts=[];
  for(let i=0;i<n;i++){setup(i);await raf();const t0=performance.now();fn(i);
   await raf();ts.push(performance.now()-t0)}
  ts.sort((a,b)=>a-b);
  return name+' med='+Math.round(ts[ts.length>>1])+' p90='+Math.round(ts[Math.floor(ts.length*.9)])}
 async function scroll(name,setup){setup();await raf();window.scrollTo(0,0);await raf();
  const sc=document.scrollingElement;let frames=0,worst=0,long=0,last=performance.now();
  const tEnd=last+2000;
  await new Promise(done=>{function step(t){frames++;const d=t-last;
    if(frames>1){worst=Math.max(worst,d);if(d>34)long++}last=t;
    sc.scrollTop+=90;if(sc.scrollTop+innerHeight>=sc.scrollHeight-4)sc.scrollTop=0;
    if(t<tEnd)requestAnimationFrame(step);else done()}
   requestAnimationFrame(step)});
  return name+' fps='+Math.round(frames/2)+' worst='+Math.round(worst)+' longFrames='+long}
 const out=[];
 out.push(await act('home>suppliers',()=>click('.railbtn[data-appnav="home"]'),
   ()=>{click('#railAccBtn');click('[data-accpage="co"]')},10));
 out.push(await act('suppliers>home',()=>{click('#railAccBtn');click('[data-accpage="co"]')},
   ()=>click('.railbtn[data-appnav="home"]'),10));
 out.push(await act('suppliers>statement',()=>{click('#railAccBtn');click('[data-accpage="co"]')},
   ()=>{const r=document.querySelector('#hb tr[data-id="s0"]');if(r)r.click()},8));
 out.push(await scroll('scrollStatement',()=>{}));
 out.push(await scroll('scrollHome',()=>click('.railbtn[data-appnav="home"]')));
 out.push(await act('openAddModal',()=>click('.railbtn[data-appnav="home"]'),
   ()=>{const b=document.querySelector('[data-qact="inv"]')||[...document.querySelectorAll('button')].find(x=>x.textContent.includes('فاتورة +'));if(b)b.click()},8));
 return 'PERF '+out.join(' | ');
})()
"""
LITE = ("<style id=lite>*{box-shadow:none!important;transition:none!important;"
        "animation:none!important;backdrop-filter:none!important;filter:none!important}"
        ".rail,.stat.main,.fab,.blogo{background-image:none!important}</style>")
CDP = r"""
const {spawn}=require('child_process');
const [chrome,html,rate,w,h]=process.argv.slice(1);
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
 await send('Page.enable',{},sid);await send('Runtime.enable',{},sid);await send('Performance.enable',{},sid);
 if(+rate>1)await send('Emulation.setCPUThrottlingRate',{rate:+rate},sid);
 await send('Page.navigate',{url:'file://'+html},sid);
 await new Promise(r=>setTimeout(r,3000));
 const m0=await send('Performance.getMetrics',{},sid);
 const r=await send('Runtime.evaluate',
   {expression:process.env.BENCH,returnByValue:true,awaitPromise:true},sid);
 const m1=await send('Performance.getMetrics',{},sid);
 const g=(m,n)=>{const x=m.metrics.find(y=>y.name===n);return x?x.value:0};
 const dd=n=>Math.round((g(m1,n)-g(m0,n))*1000);
 console.log((r&&r.result?r.result.value:'?')+' || script='+dd('ScriptDuration')+' layout='+dd('LayoutDuration')+' style='+dd('RecalcStyleDuration')+' task='+dd('TaskDuration')+' layouts='+Math.round(g(m1,'LayoutCount')-g(m0,'LayoutCount'))+' styles='+Math.round(g(m1,'RecalcStyleCount')-g(m0,'RecalcStyleCount')));
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},120000);
"""
def run(label, page, rate, w=1920, h=1080):
    f = ROOT / 'shots-review' / 'perf-throttle.html'
    f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
    env = dict(os.environ); env['BENCH'] = BENCH
    r = subprocess.run(['node', '-e', CDP, CHROME, str(f), str(rate), str(w), str(h)],
                       capture_output=True, text=True, timeout=240, env=env)
    print(label, r.stdout.strip() or ('NO RESULT ' + r.stderr[-200:]))

page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
lite = page.replace('</head>', LITE + '</head>', 1)
import sys
if '--variants' in sys.argv:
    tf = page.replace('</head>', '<style>table{table-layout:fixed}</style></head>',1)
    cap = page.replace('</head>', '<style>.accStmt tbody tr:nth-child(n+51){display:none}</style></head>',1)
    both = page.replace('</head>', '<style>table{table-layout:fixed}.accStmt tbody tr:nth-child(n+51){display:none}</style></head>',1)
    run(f'tableFixed 1920 cpu6x tx={N}', tf, 6)
    run(f'rowCap50 1920 cpu6x tx={N}', cap, 6)
    run(f'both 1920 cpu6x tx={N}', both, 6)
    run(f'current 1920 cpu6x tx={N}', page, 6)
else:
    for rate in (1, 4, 6):
        run(f'current 1920 cpu{rate}x tx={N}', page, rate)
    run(f'liteMode 1920 cpu6x tx={N}', page.replace("localStorage.removeItem('ledger-sync-on')","localStorage.setItem('ledger-lite-v1','1');localStorage.removeItem('ledger-sync-on')"), 6)
    run(f'current 1024 cpu6x tx={N}', page, 6, 1024, 768)
