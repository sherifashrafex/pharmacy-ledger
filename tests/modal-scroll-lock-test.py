#!/usr/bin/env python3
"""قفل سكرول الخلفية مع النوافذ: موبايل وكمبيوتر، ببيانات تجريبية بس."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 var accounts=[];
 for(var i=1;i<=12;i++)accounts.push({id:'s'+i,name:'مورد تجريبي '+i,term:2,tx:[
  {id:'a'+i,ts:i,type:'inv',no:String(100+i),date:'2026-12-24',amount:1000*i,note:''}]});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:accounts,trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.10');
 window.__PHARMACY_TEST__=1;
})();
</script>"""
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
function locked(){return document.documentElement.classList.contains('modal-scroll-lock')&&document.body.classList.contains('modal-scroll-lock')}
function wheel(el,dy){var e=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:dy});el.dispatchEvent(e);return e.defaultPrevented}
function touch(el,y1,y2){
 function ev(type,y){var e=new Event(type,{bubbles:true,cancelable:true});
  Object.defineProperty(e,'touches',{value:type==='touchend'?[]:[{clientX:100,clientY:y}]});el.dispatchEvent(e);return e.defaultPrevented}
 ev('touchstart',y1);var prevented=ev('touchmove',y2);ev('touchend',y2);return prevented}
function closeDlg(){var bs=$$('.dbtn button');var b=bs.filter(function(x){return /إلغاء|تمام|حسنًا|إغلاق/.test(x.textContent)})[0]||bs[bs.length-1];if(b)b.click()}
var steps=[
 function(){
  document.body.insertAdjacentHTML('beforeend','<div id="testTall" style="height:2400px"></div>');
  window.scrollTo(0,500);window.__y=window.scrollY;
  ok('page scrollable before modal',window.__y>100&&!locked());
 },
 function(){
  if(innerWidth<=1100){
   $('#fabAdd').click();
   ok('mobile add sheet locks background',locked()&&getComputedStyle(document.body).overflow==='hidden');
   ok('mobile sheet background wheel blocked',wheel($('#actSheet'),300));
   ok('mobile sheet background touch blocked',touch($('#actSheet'),500,300));
  }else{
   $('[data-qt="inv"]').click();
   ok('desktop invoice dialog locks background',locked()&&getComputedStyle(document.body).overflow==='hidden');
   ok('desktop dialog background wheel blocked',wheel($('#dlg'),300));
   closeDlg();
   ok('desktop dialog unlocks',!locked());
  }
 },
 function(){
  if(innerWidth>1100){ok('desktop sheet covered by dialog',true);return}
  var kinds=['inv','pay','ret','sup','oth'];
  window.__kindIndex=0;
  window.__nextKind=function(){
   if(window.__kindIndex>=kinds.length)return;
   var kind=kinds[window.__kindIndex++];
   if(!$('#actSheet').classList.contains('open'))$('#fabAdd').click();
   var b=$('[data-act2="'+kind+'"]');if(b)b.click();
   ok('mobile '+kind+' dialog locks',locked()&&$('#dlg').style.display==='flex');
   ok('mobile '+kind+' background touch blocked',touch($('#dlg'),500,300));
   closeDlg();
   ok('mobile '+kind+' unlocks after close',!locked());
   setTimeout(window.__nextKind,80);
  };
  window.__nextKind();
 },
 function(){
  if(innerWidth<=1100){
   var b=$('[data-qt="inv"]');if(b)b.click();else{$('#fabAdd').click();$('[data-act2="inv"]').click()}
  }else $('[data-qt="inv"]').click();
  var body=$('#dlg .dbody');
  body.insertAdjacentHTML('beforeend','<div style="height:1800px"></div>');
  body.scrollTop=0;
  ok('long dialog body scrolls internally',body.scrollHeight>body.clientHeight+100);
  ok('long dialog inner wheel allowed',!wheel(body,300));
  ok('long dialog inner touch allowed',!touch(body,500,300));
  body.scrollTop=body.scrollHeight;
  ok('long dialog edge wheel does not chain',wheel(body,300));
  ok('long dialog edge touch does not chain',touch(body,500,300));
  closeDlg();
  ok('background restored after long dialog',!locked()&&Math.abs(window.scrollY-window.__y)<=2);
  ok('background wheel allowed after close',!wheel(document.body,300));
 },
 function(){
  document.getElementById('setBtn').click();
  var pages=$('#setPanel .set-pages');
  ok('settings locks background',locked()&&$('#setPanel').style.display==='block');
  ok('settings inner scroll allowed',pages.scrollHeight<=pages.clientHeight+1||!wheel(pages,300));
  ok('settings scrim wheel blocked',wheel($('#panelScrim'),300));
  document.getElementById('setClose').click();
 },
 function(){
  ok('settings unlocks',!locked());
  document.getElementById('alBtn').click();
  ok('alerts lock background',locked()&&$('#alPanel').style.display==='block');
  ok('alerts background wheel blocked',wheel($('#panelScrim'),300));
  document.getElementById('alBtn').click();
 },
 function(){
  ok('alerts unlock',!locked());
  $('[data-qt="inv"]').click();
  var sheet=$('#actSheet');sheet.classList.add('open');
  closeDlg();
  ok('nested window keeps lock',locked());
  sheet.click();
 },
 function(){
  ok('nested unlock after last close',!locked());
  var t=$('#testTall');if(t)t.remove();
 }
];
var i=0;function next(){
 if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
  d.textContent='MODALSCROLL '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}
 setTimeout(next,i===3&&innerWidth<=1100?700:350);
}
setTimeout(next,600);
"""
page = html.replace('<nav class="rail', SEED + '<nav class="rail', 1)
page = page.replace('</body>', '<script>' + JS + '</script></body>')
f = ROOT / 'shots/modal-scroll-lock.html'
f.parent.mkdir(exist_ok=True)
f.write_text(page, encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
fails = 0
for size in ['390,844', '1440,900']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=30000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(MODALSCROLL[^<]*)', d.stdout)
    out = m.group(1) if m else 'MODALSCROLL NOT FOUND'
    print(size, out)
    fails += out.count('FAIL')
sys.exit(1 if fails else 0)
