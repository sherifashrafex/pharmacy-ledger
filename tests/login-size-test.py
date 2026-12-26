#!/usr/bin/env python3
"""العرض اليدوي على الجهاز: يترحّل من حجم آخر مستخدم قديم مرة واحدة، ببيانات تجريبية فقط."""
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
 localStorage.setItem('ledger-seen-ver','2.0.5');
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
var expZ=scen==='emp-session'?100:55;
function manual(){return JSON.parse(localStorage.getItem('ledger-manual-view-v1')||'{}')}
var steps=[
 function(){ok('migrated manual zoom applied',z()===expZ&&manual().zoom===expZ);
  ok('density removed',!document.getElementById('densitySeg')&&!document.body.className.includes('density-')&&manual().density===undefined)},
 function(){var b=$('[data-pick="emp1"]')||$('[data-pick="own"]');if(b)b.click();
  ok('pick user keeps device manual',z()===expZ)},
 function(){var b=$('#lbk');if(b)b.click();ok('back keeps device manual',z()===expZ&&manual().zoom===expZ);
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
