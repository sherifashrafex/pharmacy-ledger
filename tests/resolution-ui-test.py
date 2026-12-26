#!/usr/bin/env python3
"""عرض يدوي على الجهاز من غير كثافة، وتلقائي بلا تغيير أو دقة محددة."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد تجريبي',term:1,tx:[{id:'a1',ts:1,type:'inv',no:'1',date:'2026-12-20',amount:1000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'f7b223be8d5efae3f17140f784c769a217e70f8f93bca0cfe9d684ba6c77c11c',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'f7b223be8d5efae3f17140f784c769a217e70f8f93bca0cfe9d684ba6c77c11c'}));
 localStorage.setItem('ledger-lastuser-v1','test');localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.3-trial');
 localStorage.setItem('ledger-manual-view-v1',JSON.stringify({zoom:85,density:'compact'}));
 window.__choices=[];window.__statusCb=null;window.__zoomSets=[];
 window.pharmacyZoom={get:function(){return Promise.resolve({factor:.85})},set:function(f){window.__zoomSets.push(f);return Promise.resolve({factor:f})}};
 window.pharmacyResolution={
  getChoice:function(){return Promise.resolve({choice:'auto',status:{desired:null,applied:null,original:{width:1024,height:768},error:''}})},
  setChoice:function(c){window.__choices.push(c);var m=c==='auto'?null:{width:+c.split('x')[0],height:+c.split('x')[1]};
   return Promise.resolve({desired:m,applied:m,original:{width:1024,height:768},error:''})},
  listModes:function(){return Promise.resolve({ok:true,modes:[{width:1920,height:1080,tested:true},{width:1600,height:900,tested:true},{width:1366,height:768,tested:false},{width:1024,height:768,tested:true}]})},
  getStatus:function(){return Promise.resolve({})},
  onStatus:function(cb){window.__statusCb=cb}
 };
 window.__PHARMACY_TEST__=1;
})();
</script>"""
main_js = (ROOT / 'desktop/main.js').read_text(encoding='utf-8')
assert 'return resolution.setDesired(null);' in main_js, 'auto must request no resolution'
assert 'modes[0].width' not in main_js, 'auto must not pick largest/recommended mode'
assert 'w / 1180' in main_js, 'desktop zoom cap keeps CSS viewport above mobile breakpoint'
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
assert 'data-form' in html and 'window.pharmacyZoom?"desktop"' in html, 'form factor locked before first paint'
assert 'html[data-form="desktop"] .bottomnav' in html, 'desktop form never shows bottom nav'
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}
var steps=[
 function(){
  ok('saved manual zoom 85 applied',document.documentElement.style.getPropertyValue('--zoom')==='0.85'&&$('#zv').textContent==='85%');
  ok('old saved density ignored+removed',!document.body.className.includes('density-')&&!$('#densitySeg'));
  ok('manual settings, no presets or density',!!$('#setCardSize')&&!$('#densitySeg')&&!document.querySelector('[data-density]')&&!document.querySelector('[data-zpreset]')&&!$('#zReset')&&!$('#railSize'));
  ok('resolution choice exists auto default',!!$('#resolutionSel')&&$('#resolutionSel').value==='auto');
  ok('manual line shows screen resolution only',!!$('#zEff')&&$('#zEff').textContent.indexOf('دقة الشاشة الطبيعية')>=0&&$('#zEff').textContent.indexOf('الفعّال')<0&&$('#zEff').textContent.indexOf('1017')<0);
 },
 function(){$('#setBtn').click();var ap=$('[data-st="ap"]');if(ap)ap.click();
  ok('appearance manual+resolution+theme',!!$('#setCardSize')&&!!$('#setCardResolution')&&!!$('#setCardTheme'))},
 function(){$('#zOut').click();
  ok('manual step down to 80 sent+persisted',window.__zoomSets[window.__zoomSets.length-1]===.8&&JSON.parse(localStorage.getItem('ledger-manual-view-v1')).zoom===80);
  ok('manual stays applied for login, density not saved',document.documentElement.style.getPropertyValue('--zoom')==='0.8'&&JSON.parse(localStorage.getItem('ledger-manual-view-v1')).density===undefined);
  var autoBtn=document.querySelector('[data-zoom-mode=auto]');
  ok('auto button named تلقائي only',!!autoBtn&&autoBtn.textContent.trim()==='تلقائي');
  autoBtn.click();
  var expAuto=window.screen.width<=700?100:Math.min(100,Math.max(50,Math.round(window.screen.width/1920*20)*5));
  ok('auto zoom by screen applied+persisted',Math.round(parseFloat(document.documentElement.style.getPropertyValue('--zoom'))*100)===expAuto&&JSON.parse(localStorage.getItem('ledger-manual-view-v1')).auto===true&&$('#zIn').disabled);
  document.querySelector('[data-zoom-mode=manual]').click();
  ok('back to manual keeps auto percent',Math.round(parseFloat(document.documentElement.style.getPropertyValue('--zoom'))*100)===expAuto&&JSON.parse(localStorage.getItem('ledger-manual-view-v1')).auto===false&&!$('#zIn').disabled)},
 function(){var vals=[].map.call(document.querySelectorAll('#resolutionSel option'),function(o){return o.value});
  ok('only tested resolutions listed',vals.indexOf('1600x900')>=0&&vals.indexOf('1366x768')<0);
  var sel=$('#resolutionSel');sel.value='1600x900';sel.dispatchEvent(new Event('change',{bubbles:true}));
  ok('specific choice sent',window.__choices[window.__choices.length-1]==='1600x900')},
 function(){var sel=$('#resolutionSel');sel.value='auto';sel.dispatchEvent(new Event('change',{bubbles:true}));
  ok('back to auto sent',window.__choices[window.__choices.length-1]==='auto');
  ok('auto means no change',document.querySelector('#resolutionSel option[value=auto]').textContent.indexOf('من غير تغيير')>=0)},
 function(){if(window.__statusCb)window.__statusCb({error:'الدقة دي مش مدعومة على الشاشة، فالبرنامج فضل على دقتها الأصلية.'})},
 function(){var t=$('.toast');ok('unsupported message shown',!!t&&t.textContent.indexOf('مش مدعومة')>=0)}
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='MANUALUI '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,450)}
setTimeout(next,800);
"""
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
page = html.replace('<nav class="rail', SEED + '<nav class="rail', 1)
page = page.replace('</body>', '<script>' + JS + '</script></body>')
f = ROOT / 'shots/manual-ui.html'; f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
fails = 0
for size in ['1920,1080', '1024,768']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox','--window-size=' + size,
                        '--virtual-time-budget=30000','--dump-dom', 'file://' + str(f)],
                       capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(MANUALUI[^<]*)', d.stdout)
    out = m.group(1) if m else 'MANUALUI NOT FOUND'
    print(size, out); fails += out.count('FAIL') + (0 if m else 1)
shot_js = "setTimeout(function(){var b=document.getElementById('setBtn');if(b)b.click();var ap=document.querySelector('[data-st=\"ap\"]');if(ap)ap.click();},900);"
shot_page = html.replace('<nav class="rail', SEED + '<nav class="rail', 1)
shot_page = shot_page.replace('</body>', '<script>' + shot_js + '</script></body>')
sf = ROOT / 'shots/manual-settings.html'; sf.write_text(shot_page, encoding='utf-8')
shot = ROOT / 'shots/manual-settings-1920.png'
subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox','--window-size=1920,1080',
                '--virtual-time-budget=10000','--screenshot=' + str(shot), 'file://' + str(sf)],
               capture_output=True, text=True, timeout=180)
print('screenshot', shot, shot.stat().st_size if shot.exists() else 'missing')
fails += 0 if shot.exists() and shot.stat().st_size > 10000 else 1
sys.exit(1 if fails else 0)
