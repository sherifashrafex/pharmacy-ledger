#!/usr/bin/env python3
"""حجم شاشة الدخول = حجم آخر مستخدم على الجهاز، ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد تجريبي',term:1,tx:[{id:'a1',ts:1,type:'inv',no:'1',date:'2026-12-20',amount:1000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'f7b223be8d5efae3f17140f784c769a217e70f8f93bca0cfe9d684ba6c77c11c',mname:'مدير تجريبي',
  emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'87e855c76c43717af21d93b4a9fd080fdcc92151f26c01755a2927403d2ee77f',perms:{tx:1}}]}));
 localStorage.removeItem('ledger-session-v1');sessionStorage.removeItem('ledger-session-v1');
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.3');
 var scen='%SCEN%';window.__SCEN=scen;
 var view={users:{own:{zoom:55,auto:false,preset:'wider',density:'compact'},
   'emp:emp1':{zoom:100,auto:false,preset:'comfortable',density:'comfortable'}}};
 if(scen==='last-own'){view.last='own';localStorage.setItem('ledger-lastuser-v1','test');
  localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'f7b223be8d5efae3f17140f784c769a217e70f8f93bca0cfe9d684ba6c77c11c'}))}
 else if(scen==='emp-session'){view.last='emp:emp1';localStorage.setItem('ledger-lastuser-v1','emp');
  localStorage.setItem('ledger-session-v1',JSON.stringify({u:'emp',h:'87e855c76c43717af21d93b4a9fd080fdcc92151f26c01755a2927403d2ee77f'}))}
 else if(scen==='upgrade'){localStorage.setItem('ledger-lastuser-v1','test')}
 else{localStorage.removeItem('ledger-lastuser-v1')}
 localStorage.setItem('ledger-view-v2',JSON.stringify(view));
 localStorage.removeItem('ledger-zoom-v4');
 window.__PHARMACY_TEST__=1;
})();
</script>"""
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
function z(){return Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom'))*100)}
function view(){return JSON.parse(localStorage.getItem('ledger-view-v2')||'{}')}
function dlgBtn(txt){return $$('.dbtn button').filter(function(x){return x.textContent.trim()===txt})[0]}
function pick(k){$('[data-pick="'+k+'"]').click()}
var scen=window.__SCEN;
var steps=scen==='first'?[
 function(){ok('first picker comfortable 100',z()===100&&document.body.classList.contains('locked'))},
 function(){pick('own');ok('first pick own applies 55 before pw',z()===55&&!!$('#lp'))},
 function(){$('#lbk').click();ok('first back comfortable 100',z()===100&&!!$('[data-pick]'))},
 function(){pick('emp1');ok('first pick emp applies 100',z()===100&&!!$('#lp'))},
 function(){$('#lbk').click();ok('first back again 100 no last saved',z()===100&&!view().last)}
]:scen==='emp-session'?[
 function(){ok('emp session unlock 100 last emp',z()===100&&view().last==='emp:emp1'&&!document.body.classList.contains('locked'))},
 function(){var b=$$('[data-appnav="out"]').filter(function(x){return x.offsetParent})[0]||$('[data-appnav="out"]');if(b)b.click()},
 function(){var b=dlgBtn('خروج');ok('emp logout asks',!!b);if(b)b.click()},
 function(){ok('logout after emp picker 100',z()===100&&document.body.classList.contains('locked')&&!!$('[data-pick]'))},
 function(){pick('own');ok('pick own applies 55 before pw',z()===55&&!!$('#lp'))},
 function(){$('#lbk').click();ok('back picker last emp 100 own untouched',z()===100&&view().users.own.zoom===55&&view().last==='emp:emp1')}
]:scen==='upgrade'?[
 function(){ok('upgrade picker last own 55',z()===55&&document.body.classList.contains('locked')&&!!$('[data-pick]'));
  ok('upgrade density compact from last',document.body.classList.contains('density-compact'))},
 function(){pick('emp1');ok('pick emp applies 100 before pw',z()===100&&!!$('#lp'));
  ok('pick does not save last yet',view().last!=='emp:emp1')},
 function(){$('#lbk').click();ok('back to picker last own 55',z()===55&&!!$('[data-pick]'))}
]:[
 function(){ok('session own unlock 55 last saved',z()===55&&view().last==='own'&&!document.body.classList.contains('locked'))},
 function(){$('#zIn').click();ok('change zoom in session 60 updates last',z()===60&&view().users.own.zoom===60&&view().last==='own')},
 function(){var b=$$('[data-appnav="out"]').filter(function(x){return x.offsetParent})[0]||$('[data-appnav="out"]');if(b)b.click()},
 function(){var b=dlgBtn('خروج');ok('logout asks',!!b);if(b)b.click()},
 function(){ok('logout picker keeps 60 not comfortable',z()===60&&document.body.classList.contains('locked')&&!!$('[data-pick]'))},
 function(){pick('emp1');ok('pick emp applies 100 before pw',z()===100&&!!$('#lp')&&document.body.classList.contains('density-comfortable'));
  ok('pick does not save last yet',view().last==='own')},
 function(){$('#lbk').click();ok('back picker last own 60',z()===60&&!!$('[data-pick]'));
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'+',ctrlKey:true,bubbles:true}));
  ok('ctrl zoom ignored while locked',z()===60&&view().users.own.zoom===60);
  ok('view store device only no db field',!JSON.parse(localStorage.getItem('ledger-accounts-v1')).view)}
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='LOGINSIZE '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,400)}
setTimeout(next,700);
"""
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
fails = 0
for scen in ['last-own', 'emp-session', 'upgrade', 'first']:
    seed = SEED.replace('%SCEN%', scen)
    page = html.replace('<nav class="rail', seed + '<nav class="rail', 1)
    page = page.replace('</body>', '<script>' + JS + '</script></body>')
    f = ROOT / ('shots/login-size-' + scen + '.html')
    f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
    for size in ['390,844', '1024,768']:
        d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                            '--window-size=' + size, '--virtual-time-budget=30000',
                            '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
        m = re.search(r'id="uitest">(LOGINSIZE[^<]*)', d.stdout)
        out = m.group(1) if m else 'LOGINSIZE NOT FOUND'
        print(scen, size, out)
        fails += out.count('FAIL') + (0 if m else 1)
sys.exit(1 if fails else 0)
