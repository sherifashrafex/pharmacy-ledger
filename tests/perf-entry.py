#!/usr/bin/env python3
"""قياس زمن الدخول على كل صفحة بخنق معالج — بيانات تجريبية فقط.
الاستخدام: python3 tests/perf-entry.py [حركات لكل مورد] [rates csv] [lite|normal|both]"""
import importlib.util, pathlib, subprocess, sys, os
ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build', ROOT / 'build.py')
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)
HTML = build.build_text().replace('url(ShamelSans.ttf)',
    'url(file://' + str((ROOT / 'ui/assets/ShamelSans.ttf').resolve()) + ')')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
N = int(sys.argv[1]) if len(sys.argv) > 1 else 60
RATES = [float(x) for x in (sys.argv[2].split(',') if len(sys.argv) > 2 else ['4', '6'])]
MODE = sys.argv[3] if len(sys.argv) > 3 else 'both'
SEED = open(ROOT / 'tests/perf-suppliers.py', encoding='utf-8').read()
SEED = SEED[SEED.index('SEED = r"""') + 11:SEED.index('""".replace')].replace('__N__', str(N))
BENCH = r"""
(async function(){
 const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const click=s=>{const b=document.querySelector(s);if(b)b.click()};
 const home=()=>{const sp=document.getElementById('setPanel');if(sp)sp.style.display='none';
   click('.railbtn[data-appnav="home"]')};
 const sup=()=>{click('#railAccBtn');click('[data-accpage="co"]')};
 const pages=[
  ['home',sup,()=>click('.railbtn[data-appnav="home"]')],
  ['suppliers',home,sup],
  ['others',home,()=>{click('#railAccBtn');click('[data-accpage="ot"]')}],
  ['statement',sup,()=>{const r=document.querySelector('#hb tr[data-id="s0"]');if(r)r.click()}],
  ['day',home,()=>click('.railbtn[data-appnav="day"]')],
  ['reports',home,()=>{click('#railRepBtn');click('[data-reppage="sum"]')}],
  ['close',home,()=>click('.railbtn[data-appnav="close"]')],
  ['settings',home,()=>click('#setBtn')],
 ];
 const med=a=>{a.sort((x,y)=>x-y);return Math.round(a[a.length>>1])};
 const out=[];
 for(const [name,setup,fn] of pages){
  const tot=[],scr=[],lay=[];
  for(let i=0;i<8;i++){setup();await raf();await new Promise(r=>setTimeout(r,30));
   const t0=performance.now();fn();const t1=performance.now();
   void document.body.offsetHeight;const t2=performance.now();
   await new Promise(r=>requestAnimationFrame(r));const t3=performance.now();
   await raf();
   if(i>0){scr.push(t1-t0);lay.push(t2-t1);tot.push(t3-t0)}}
  out.push(name+' tot='+med(tot)+' script='+med(scr)+' layout='+med(lay)+
   ' dom='+document.querySelectorAll('*').length);
 }
 return 'ENTRY '+out.join(' | ');
})()
"""
CDP = r"""
const {spawn}=require('child_process');
const [chrome,html,rate]=process.argv.slice(1);
const proc=spawn(chrome,['--headless=new','--no-sandbox',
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
 await send('Page.enable',{},sid);await send('Runtime.enable',{},sid);
 await send('Performance.enable',{},sid);
 if(+rate>1)await send('Emulation.setCPUThrottlingRate',{rate:+rate},sid);
 await send('Page.navigate',{url:'file://'+html},sid);
 await new Promise(r=>setTimeout(r,3000));
 const m0=await send('Performance.getMetrics',{},sid);
 const r=await send('Runtime.evaluate',
   {expression:process.env.BENCH,returnByValue:true,awaitPromise:true},sid);
 const m1=await send('Performance.getMetrics',{},sid);
 const g=(m,n)=>{const x=m.metrics.find(y=>y.name===n);return x?x.value:0};
 const dd=n=>Math.round((g(m1,n)-g(m0,n))*1000);
 console.log((r&&r.exceptionDetails?JSON.stringify(r.exceptionDetails).slice(0,300):r&&r.result?r.result.value:'?')+' || script='+dd('ScriptDuration')+
  ' layout='+dd('LayoutDuration')+' style='+dd('RecalcStyleDuration')+
  ' task='+dd('TaskDuration'));
 ws.close();proc.kill();process.exit(0);});
setTimeout(()=>{proc.kill();process.exit(1)},180000);
"""
def run(label, page, rate):
    f = ROOT / 'shots-review' / 'perf-entry.html'
    f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
    env = dict(os.environ)
    env['BENCH'] = open(os.environ['BENCH_JS'], encoding='utf-8').read() if os.environ.get('BENCH_JS') else BENCH
    r = subprocess.run(['node', '-e', CDP, CHROME, str(f), str(rate)],
                       capture_output=True, text=True, timeout=240, env=env)
    print(label, r.stdout.strip() or ('NO RESULT ' + r.stderr[-200:]), flush=True)

page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
if os.environ.get('STRIP_THEMES'):
    import re
    page = re.sub(r'[^{}]*data-palette[^{}]*\{[^{}]*\}', '', page)
    page = re.sub(r'color-mix\([^()]*(\([^()]*\)[^()]*)*\)', 'var(--card)', page)
if os.environ.get('EXTRA_CSS'):
    page = page.replace('</head>', '<style>' + os.environ['EXTRA_CSS'] + '</style></head>', 1)
lite = page.replace("localStorage.removeItem('ledger-sync-on')",
    "localStorage.setItem('ledger-lite-v1','1');localStorage.removeItem('ledger-sync-on')")
for rate in RATES:
    if MODE in ('normal', 'both'):
        run(f'normal cpu{rate:g}x tx={N}', page, rate)
    if MODE in ('lite', 'both'):
        run(f'lite cpu{rate:g}x tx={N}', lite, rate)
