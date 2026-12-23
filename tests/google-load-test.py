#!/usr/bin/env python3
"""اختبار تجديد Google وقت Load بمحاكاة GIS. بيانات تجريبية، بلا شبكة وبلا Drive حقيقي."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = """<script>
(function(){
 var cfg=window.__GL__||{};
 var db={sel:null,grace:7,pname:'تجريبي',accounts:[],trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',
  emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 if(cfg.session)localStorage.setItem('ledger-session-v1',JSON.stringify(cfg.session));
 else localStorage.removeItem('ledger-session-v1');
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.2.10');
 if(cfg.syncOn)localStorage.setItem('ledger-sync-on','1');else localStorage.removeItem('ledger-sync-on');
 if(cfg.token)localStorage.setItem('ledger-sync-tokens',JSON.stringify(cfg.token));
 else localStorage.removeItem('ledger-sync-tokens');
 window.__gisCalls=0;
 var plan=(cfg.plan||[]).slice();
 window.google={accounts:{oauth2:{initTokenClient:function(o){
   return {requestAccessToken:function(){
     window.__gisCalls++;
     var step=plan.length?plan.shift():'fail';
     setTimeout(function(){
       if(step==='ok')o.callback({access_token:'tok-new',expires_in:3600});
       else o.error_callback({type:'popup_failed_to_open',message:'blocked'});
     },10);
   }};
 }}}};
 var realFetch=window.fetch;
 window.fetch=function(url,opt){
   if(String(url).indexOf('googleapis.com')>-1)
     return Promise.resolve(new Response(JSON.stringify({files:[]}),
       {status:200,headers:{'Content-Type':'application/json'}}));
   return realFetch(url,opt);
 };
})();
</script>"""

# cfg + steps injected per scenario; steps write GLTEST result div
SCEN = [
  ("fresh-token-no-request",
   "{session:{u:'test',h:'h'},syncOn:1,plan:['ok'],token:{access_token:'t',expires_at:Date.now()+3600000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls0',window.__gisCalls===0);ok('unlocked',!document.body.classList.contains('locked'))"),
  ("expired-load-silent-ok",
   "{session:{u:'test',h:'h'},syncOn:1,plan:['ok'],token:{access_token:'t',expires_at:Date.now()-1000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls1',window.__gisCalls===1);ok('fresh',JSON.parse(localStorage.getItem('ledger-sync-tokens')).expires_at>Date.now());ok('unlocked',!document.body.classList.contains('locked'))"),
  ("load-fail-login-tap-ok-no-repeat",
   "{syncOn:1,plan:['fail','ok'],token:{access_token:'t',expires_at:Date.now()-1000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls1-after-load',window.__gisCalls===1);ok('locked-login',document.body.classList.contains('locked'));"
   "var u=document.querySelector('[data-pick=\"own\"]');if(u)u.click();"
   "await wait(200);var b=document.getElementById('lgo');if(b)b.click();await wait(400);"
   "ok('calls2-after-login-tap',window.__gisCalls===2);"
   "ok('fresh',JSON.parse(localStorage.getItem('ledger-sync-tokens')).expires_at>Date.now());"
   "if(b)b.click();await wait(300);ok('no-repeat',window.__gisCalls===2)"),
  ("saved-session-first-touch-ok-no-repeat",
   "{session:{u:'test',h:'h'},syncOn:1,plan:['fail','ok'],token:{access_token:'t',expires_at:Date.now()-1000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls1-after-load',window.__gisCalls===1);ok('unlocked',!document.body.classList.contains('locked'));"
   "document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await wait(400);"
   "ok('calls2-after-touch',window.__gisCalls===2);"
   "document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await wait(300);"
   "ok('no-repeat',window.__gisCalls===2)"),
  ("sync-off-no-request",
   "{session:{u:'test',h:'h'},syncOn:0,plan:['ok'],token:{access_token:'t',expires_at:Date.now()-1000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls0',window.__gisCalls===0);ok('unlocked',!document.body.classList.contains('locked'))"),
  ("not-connected-no-request",
   "{session:{u:'test',h:'h'},syncOn:1,plan:['ok'],token:null}",
   "ok('calls0',window.__gisCalls===0);ok('unlocked',!document.body.classList.contains('locked'))"),
  ("google-fails-app-usable-no-repeat",
   "{session:{u:'test',h:'h'},syncOn:1,plan:['fail','fail','ok'],token:{access_token:'t',expires_at:Date.now()-1000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls1',window.__gisCalls===1);ok('unlocked',!document.body.classList.contains('locked'));"
   "ok('home-visible',document.body.textContent.indexOf('إجمالي المديونية')>-1);"
   "document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await wait(400);"
   "ok('calls2',window.__gisCalls===2);"
   "document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await wait(300);"
   "ok('no-third-auto',window.__gisCalls===2);ok('still-unlocked',!document.body.classList.contains('locked'))"),
  ("employee-saved-session-renew-existing",
   "{session:{u:'emp',h:'h2'},syncOn:1,plan:['ok'],token:{access_token:'t',expires_at:Date.now()-1000,account:{email:'a@b.c',name:'A'}}}",
   "ok('calls1',window.__gisCalls===1);ok('isemp',document.body.classList.contains('isemp'));"
   "var tab=document.querySelector('#setPanel .stabs [data-st=\"sy\"]');"
   "ok('sync-tab-hidden-emp',!!tab&&getComputedStyle(tab).display==='none')"),
]

fails = 0
for name, cfg, steps in SCEN:
    runner = """<script>
window.__GL__=%s;
</script>""" % cfg
    test = """<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 await wait(900);
 try{ %s }catch(e){R.push('FAIL exc '+e.message)}
 var d=document.createElement('div');d.id='gltest';
 d.textContent='GLTEST '+R.join(' | ');document.body.appendChild(d);
})();
</script>""" % steps
    page = HTML.replace('<div id="bootSplash"', runner + SEED + '<div id="bootSplash"', 1)
    page = page.replace('</body>', test + '</body>')
    f = ROOT / 'shots' / ('gl-' + name + '.html')
    f.parent.mkdir(exist_ok=True)
    f.write_text(page, encoding='utf-8')
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=390,844', '--virtual-time-budget=30000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
    m = re.search(r'id="gltest">GLTEST ([^<]*)', d.stdout)
    out = m.group(1) if m else 'NOT FOUND'
    print(name, '::', out)
    fails += out.count('FAIL') + (0 if m else 1)
print('google-load:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
