#!/usr/bin/env python3
"""Identity preview screenshots + functional checks. Demo data only, no sync."""
import pathlib, subprocess, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
assert "APPV='1.0.0-dev'" in html
SEED = """<script>
(function(){
 function d(off){var t=new Date();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية النور التجريبية',accounts:[
  {id:'s1',name:'شركة النيل للأدوية',term:2,phone:'01001234567',rep:'أستاذ كريم',tx:[
   {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
   {id:'a2',ts:2,type:'inv',no:'101',date:d(40),amount:184250,note:''},
   {id:'a3',ts:3,type:'pay',no:'',date:d(5),amount:50000,note:'تحويل',pm:'trf'},
   {id:'a4',ts:4,type:'ret',no:'55',date:d(3),amount:4320,note:''},
   {id:'a5',ts:5,type:'inv',no:'102',date:d(1),amount:18450,note:''}]},
  {id:'s2',name:'المتحدة للتوريدات الطبية',term:4,tx:[
   {id:'b1',ts:1,type:'inv',no:'77',date:d(35),amount:96480,note:''},
   {id:'b2',ts:2,type:'pay',no:'',date:d(0),amount:25000,note:''}]},
  {id:'s3',name:'ابن سينا فارما',invToday:true,tx:[
   {id:'c1',ts:1,type:'inv',no:'9',date:d(10),amount:38610,note:''}]},
  {id:'s4',name:'الجمهورية للأدوية',term:3,tx:[
   {id:'d1',ts:1,type:'inv',no:'31',date:d(20),amount:41200,note:''}]}
 ],trash:[],del:[],log:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'شريف',emps:[{id:'emp1',user:'ahmed',name:'أحمد محمود',salt:'y',hash:'h2',perms:{tx:1}},{id:'emp2',user:'sara',name:'سارة خالد',salt:'z',hash:'h3',perms:{}}]}));
 %SESSION%
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.0.0-dev');
 localStorage.removeItem('ledger-zoom-v3');
 %THEME%
 window.__PHARMACY_TEST__=1;
})();
</script>"""
GEO = """
function geo(extra){
 var out=['vw:'+window.innerWidth,'sw:'+document.documentElement.scrollWidth,'font:'+(document.fonts&&document.fonts.check('16px ShamelSans')?'ShamelSans':'FALLBACK')];
 var bad=[];
 document.querySelectorAll('.page *,.bottomnav *,.topbar *,#dlg *,#setPanel *,#alPanel *,#lock *,.rail *').forEach(function(e){
  var r=e.getBoundingClientRect();
  if(r.width>0&&(r.left<-1||r.right>window.innerWidth+1)&&getComputedStyle(e).position!=='fixed')
   bad.push((e.tagName+'.'+(e.className&&e.className.baseVal!==undefined?'svg':e.className)).slice(0,40)+'['+Math.round(r.left)+'..'+Math.round(r.right)+']')});
 out.push('out:'+(bad.slice(0,8).join(';')||'none'));
 if(extra)out.push(extra);
 var d=document.createElement('div');d.id='uitest';d.textContent='UITEST '+out.join(' | ');document.body.appendChild(d);
}
"""
NAV = """function nav(k){var b=document.querySelector('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=document.querySelector('.bbtn[data-appnav="'+k+'"]');if(b)b.click();return !!b}"""
SHOTS = {
 'login-mobile-light': (False, False, '390,844', "geo('urows:'+document.querySelectorAll('.urow').length+' badges:'+document.querySelectorAll('.ubadge').length)"),
 'login-mobile-dark': (False, True, '390,844', "geo('urows:'+document.querySelectorAll('.urow').length)"),
 'login-desktop-light': (False, False, '1440,900', "geo('urows:'+document.querySelectorAll('.urow').length)"),
 'home-mobile-light': (True, False, '390,1400', "geo('dots:'+document.querySelectorAll('.nameCell .av').length)"),
 'home-mobile-dark': (True, True, '390,1400', "geo('dots:'+document.querySelectorAll('.nameCell .av').length)"),
 'home-desktop-light': (True, False, '1440,1200', "geo('dots:'+document.querySelectorAll('.nameCell .av').length)"),
 'home-desktop-dark': (True, True, '1440,1200', "geo('dots:'+document.querySelectorAll('.nameCell .av').length)"),
 'home-full-mobile': (True, False, '390,2200', "document.querySelector('[data-mode=f]').click();setTimeout(function(){geo('stamps:'+document.querySelectorAll('.stamp').length)},300)"),
 'home-full-desktop': (True, False, '1440,2000', "document.querySelector('[data-mode=f]').click();setTimeout(function(){geo('stamps:'+document.querySelectorAll('.stamp').length)},300)"),
 'day-mobile': (True, False, '390,1200', NAV+"nav('day');setTimeout(function(){geo('day:'+(document.body.textContent.indexOf('حركة يوم')>-1))},300)"),
 'sum-mobile': (True, False, '390,1800', NAV+"nav('sum');setTimeout(function(){geo('sum:'+(document.body.textContent.indexOf('إجمالي المديونية كاملة')>-1))},300)"),
 'sum-desktop': (True, False, '1440,1600', NAV+"nav('sum');setTimeout(function(){geo('sum:'+(document.body.textContent.indexOf('إجمالي المديونية كاملة')>-1))},300)"),
 'supplier-mobile': (True, False, '390,1400', "document.querySelector('#hb tr[data-id]').click();setTimeout(function(){geo('supplier:'+(document.body.textContent.indexOf('شركة النيل')>-1))},300)"),
 'supplier-desktop': (True, False, '1440,1200', "document.querySelector('#hb tr[data-id]').click();setTimeout(function(){geo('supplier:'+(document.body.textContent.indexOf('شركة النيل')>-1))},300)"),
 'settings-mobile': (True, False, '390,1200', NAV+"nav('set');setTimeout(function(){geo('settings:'+!!document.querySelector('#setPanel'))},400)"),
 'search-mobile': (True, False, '390,844', "var b=document.getElementById('searchBtn');if(b)b.click();setTimeout(function(){geo('search:'+document.body.textContent.length)},300)"),
 'func-pick-user': (False, False, '390,844',
   "document.querySelectorAll('.urow')[1].click();setTimeout(function(){var pw=!!document.getElementById('lp');"
   "document.getElementById('lbk').click();setTimeout(function(){document.querySelectorAll('.urow')[0].click();"
   "setTimeout(function(){geo('empPw:'+pw+' mgrPw:'+!!document.getElementById('lp'))},200)},200)},200)"),
}
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
outdir = ROOT / 'shots'; outdir.mkdir(exist_ok=True)
(outdir / 'ShamelSans.ttf').write_bytes((ROOT / 'ui/assets/ShamelSans.ttf').read_bytes())
import sys
only = sys.argv[1:] or list(SHOTS)
for name in only:
    session, dark, size, action = SHOTS[name]
    seed = SEED.replace('%SESSION%',
        "localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));" if session
        else "localStorage.removeItem('ledger-session-v1');")
    seed = seed.replace('%THEME%',
        "localStorage.setItem('ledger-theme','dark');document.documentElement.setAttribute('data-theme','dark');" if dark
        else "localStorage.removeItem('ledger-theme');document.documentElement.setAttribute('data-theme','light');")
    page = html.replace('<nav class="rail', seed + '<nav class="rail', 1)
    act = "setTimeout(function(){try{%s}catch(e){var d=document.createElement('div');d.id='uitest';d.textContent='UITEST ERROR '+e.message;document.body.appendChild(d)}},600);" % (GEO + action)
    page = page.replace('</body>', '<script>' + act + '</script></body>')
    f = outdir / (name + '.html'); f.write_text(page, encoding='utf-8')
    shot = outdir / (name + '.png')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                    '--window-size=' + size, '--virtual-time-budget=8000',
                    '--screenshot=' + str(shot), 'file://' + str(f)],
                   capture_output=True, text=True, timeout=120)
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=8000',
                        '--dump-dom', 'file://' + str(f)],
                       capture_output=True, text=True, timeout=120)
    m = re.search(r'id="uitest">(UITEST[^<]*)', d.stdout)
    print(name, shot.stat().st_size if shot.exists() else 'MISSING', '|', m.group(1) if m else 'UITEST NOT FOUND')
