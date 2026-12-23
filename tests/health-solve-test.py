#!/usr/bin/env python3
"""اختبار حل تنبيهات فحص الصحة من مكانها، ببيانات تجريبية فقط.

سيناريو edit: تعديل رقم مكرر + كتابة سبب لاحق لعملية حساسة.
سيناريو delete: حذف الحركة المكررة بسبب مكتوب.
اللقطات قبل/بعد في shots-health-solve/.
"""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-health-solve'
OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var audit=[];
 for(var i=0;i<15;i++)audit.push({id:'au'+i,ts:Date.now()-i*3600000,act:i%2?'تعديل حركة':'حذف حركة',
  u:'مدير تجريبي',acc:'مورد تجريبي',aid:'s1',txid:'x'+i,sensitive:true,reason:'',
  before:{type:'inv',no:'204213',date:d(30),amount:1000+i}});
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[{id:'s1',name:'مورد تجريبي',term:1,tx:[
   {id:'o1',ts:1,type:'open',no:'',date:d(60),amount:20000,note:''},
   {id:'i1',ts:2,type:'inv',no:'204213',date:d(30),amount:1000,note:''},
   {id:'i2',ts:3,type:'inv',no:'204213',date:d(29),amount:1250,note:''},
   {id:'p1',ts:4,type:'pay',no:'',date:d(0),amount:7000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:audit};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.2.10');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

TEST = r"""<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function txt(){return document.getElementById('main').textContent}
 function stored(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
 await wait(800);
 try{
  var nav=document.querySelector('.railbtn[data-appnav="close"]');
  if(nav&&nav.offsetParent)nav.click();
  else{var more=document.querySelector('.bbtn[data-appnav="more"]');if(more)more.click();await wait(250);
   var sheet=document.querySelector('[data-navsheet="close"]');if(sheet)sheet.click()}
  await wait(350);
  var cfg=window.__HEALTH_CFG__||{};
  ok('before-dup-detail',txt().indexOf('فاتورة رقم 204213 اتكررت 2 مرات')>-1&&txt().indexOf('1250.00')>-1);
  ok('before-15-sensitive',txt().indexOf('اتكرر 15 مرة')>-1);
  ok('before-solve-buttons',!!document.querySelector('[data-health-act="dup"]')&&
     document.querySelectorAll('[data-health-act="audit"]').length===15);
  document.querySelectorAll('.healthDetails').forEach(function(x){x.open=true});
  var hs=document.querySelector('.closeHealth');
  if(hs){var main=document.getElementById('main');main.insertBefore(hs,main.firstChild);window.scrollTo(0,0)}
  await wait(600);
  window.__healthBefore=true;
  /* اللقطة «قبل» بتتاخد في تشغيل منفصل بـshot=before؛ هنا نكمل الحل */
  if(cfg.shot==='before'){var d0=document.createElement('div');d0.id='healthtest';
   d0.textContent='HEALTHTEST '+R.join(' | ');document.body.appendChild(d0);return}
  document.querySelector('[data-health-act="dup"]').click();await wait(300);
  ok('dup-dialog-rows',document.querySelectorAll('.healthDupRow').length===2);
  if(cfg.scenario==='delete'){
   document.querySelector('[data-hdup-del="1"]').click();await wait(300);
   var rs=document.getElementById('rsnIn');ok('delete-asks-reason',!!rs);
   rs.value='فاتورة مكررة اتسجلت بالغلط';
   document.querySelectorAll('#dlg [data-b]')[1].click();await wait(400);
   ok('dup-gone-after-delete',txt().indexOf('رقم مكرر')===-1);
   var db1=stored();
   ok('deleted-in-trash',db1.trash.length===1&&db1.accounts[0].tx.length===3);
   ok('delete-audited',db1.audit.some(function(e){return e.act==='حذف حركة'&&e.reason.indexOf('مكررة')>-1}));
  }else{
   var inp=document.getElementById('hdNo1');inp.value='204214';
   document.querySelector('[data-hdup-edit="1"]').click();await wait(400);
   ok('dup-gone-after-edit',txt().indexOf('رقم مكرر')===-1);
   var db2=stored();
   ok('number-edited',db2.accounts[0].tx.some(function(t){return t.no==='204214'}));
   ok('edit-audited',db2.audit.some(function(e){return e.act==='تعديل رقم حركة'}));
   /* كتابة سبب لاحق لأول عملية حساسة */
   var ab=document.querySelector('[data-health-act="audit"]');ok('audit-solve-still-there',!!ab);
   ab.click();await wait(300);
   var ha=document.getElementById('haReason');ok('late-reason-input',!!ha);
   ha.value='اتحذفت بالغلط واترجعت في نفس اليوم';
   var btns=document.querySelectorAll('#dlg [data-b]');
   btns[btns.length-1].click();await wait(400);
   ok('sensitive-14-after',txt().indexOf('اتكرر 14 مرة')>-1);
   var db3=stored();
   ok('original-audit-kept',db3.audit.some(function(e){return e.id==='au14'&&!e.reason}));
   ok('late-reason-recorded',db3.audit.some(function(e){return e.refId==='au14'&&
      e.act==='إضافة سبب لاحقًا'&&e.reason.indexOf('بالغلط')>-1&&e.after&&e.after.late===true}));
   /* نفس الحل من إعدادات فحص الصحة */
   document.getElementById('setBtn').click();await wait(300);
   document.querySelector('[data-st="da"]').click();await wait(300);
   document.getElementById('healthBtn').click();await wait(300);
   var dlgTxt=document.getElementById('dlg').textContent;
   ok('settings-health-dialog',dlgTxt.indexOf('اتكرر 14 مرة')>-1&&
      !!document.querySelector('#dlg [data-health-act="audit"]'));
   document.querySelector('#dlg [data-health-act="audit"]').click();await wait(300);
   document.getElementById('haReason').value='راجعتها من الإعدادات والسبب مكتوب دلوقتي';
   var btns2=document.querySelectorAll('#dlg [data-b]');
   btns2[btns2.length-2].click();await wait(400);
   ok('settings-solve-refresh',document.getElementById('dlg').textContent.indexOf('اتكرر 13 مرة')>-1&&txt().indexOf('اتكرر 13 مرة')>-1);
   document.querySelectorAll('#dlg [data-b]')[0].click();await wait(200);
   document.getElementById('setClose').click();await wait(200);
  }
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
  document.querySelectorAll('.healthDetails').forEach(function(x){x.open=true});
  var hs2=document.querySelector('.closeHealth');
  if(hs2){var main2=document.getElementById('main');main2.insertBefore(hs2,main2.firstChild);window.scrollTo(0,0)}
  await wait(600);
 }catch(e){R.push('FAIL exc '+e.message)}
 var d=document.createElement('div');d.id='healthtest';d.textContent='HEALTHTEST '+R.join(' | ');
 document.body.appendChild(d);
})();
</script>"""

fails = 0
for scenario in ['edit', 'delete']:
    for label, size in [('desktop', '1440,900'), ('mobile', '390,844')]:
        for shot in (['before', 'after'] if scenario == 'edit' else ['after']):
            cfg = f"<script>window.__HEALTH_CFG__={{scenario:'{scenario}',shot:'{shot}'}};</script>"
            page = HTML.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
            page = page.replace('</body>', TEST + '</body>')
            stem = f'{scenario}-{label}-{shot}'
            html_file = OUT / (stem + '.html')
            png_file = OUT / (stem + '.png')
            html_file.write_text(page, encoding='utf-8')
            dom = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                                  '--window-size=' + size, '--virtual-time-budget=30000',
                                  '--dump-dom', 'file://' + str(html_file)],
                                 capture_output=True, text=True, timeout=180)
            m = re.search(r'id="healthtest">HEALTHTEST ([^<]*)', dom.stdout)
            out = m.group(1) if m else 'NOT FOUND'
            print(stem, '::', out)
            fails += out.count('FAIL') + (0 if m else 1)
            shot_run = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                                       '--window-size=' + size, '--virtual-time-budget=30000',
                                       '--screenshot=' + str(png_file), 'file://' + str(html_file)],
                                      capture_output=True, text=True, timeout=180)
            if shot_run.returncode or not png_file.exists():
                print(stem, ':: FAIL screenshot', shot_run.stderr[-300:])
                fails += 1
print('health-solve:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
