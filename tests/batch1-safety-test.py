#!/usr/bin/env python3
"""اختبار الدفعة الأولى (بيانات/نسخ/صلاحيات/إدخال سريع/إقفال سنة) ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-batch1'
OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد تجريبي',term:7,tu:'d',phone:'01001234567',tx:[
   {id:'o1',ts:1,type:'open',no:'',date:d(60),amount:20000,note:''},
   {id:'i1',ts:2,type:'inv',no:'101',date:d(3),amount:1000,note:''}]},
  {id:'oth1',name:'حساب أخرى تجريبي',kind:'oth',tx:[
   {id:'a1',ts:3,type:'inv',no:'',date:d(1),amount:100,note:''},
   {id:'a2',ts:4,type:'inv',no:'',date:d(1),amount:200,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[],archive:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',
  emps:[{id:'e1',user:'emp1',name:'موظف رؤية',salt:'s',hash:'eh',perms:{}}]}));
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
 async function waitFor(fn,ms){var t=0;while(t<(ms||30000)){if(fn())return true;await wait(250);t+=250}return fn()}
 function stored(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
 function dlgTxt(){var x=document.getElementById('dlg');return x?x.textContent:''}
 await wait(800);
 var T=window.__pharmTest;function D(){return T.data()}
 try{
  /* 1) سلة: حذف حركة ثم الحساب، استرجاع الحركة أولًا */
  T.sel('oth1');await wait(200);
  T.delTx('a1');await wait(200);
  var c1=document.querySelectorAll('#dlg [data-b]');c1[c1.length-1].click();await wait(300);
  document.getElementById('rsnIn').value='حذف تجريبي للاختبار';
  c1=document.querySelectorAll('#dlg [data-b]');c1[c1.length-1].click();await wait(300);
  ok('trash-tx-added',D().trash.length===1&&D().trash[0].id&&D().trash[0].accMeta&&D().trash[0].accMeta.kind==='oth');
  T.delAcc();await wait(200);
  document.getElementById('delReason').value='حذف حساب تجريبي';
  document.getElementById('delOk').value='حذف';
  var c2=document.querySelectorAll('#dlg [data-b]');c2[c2.length-1].click();await wait(300);
  ok('trash-acc-added',!D().accounts.some(function(a){return a.id==='oth1'})&&D().trash.length===2);
  var ti=D().trash.findIndex(function(x){return x.k==='tx'});
  T.restoreT(ti);await wait(300);
  var oth=D().accounts.find(function(a){return a.id==='oth1'});
  ok('restore-tx-keeps-rest',!!oth&&oth.kind==='oth'&&oth.tx.length===2&&
     oth.tx.some(function(t){return t.amount===100})&&oth.tx.some(function(t){return t.amount===200}));
  ok('trash-empty-after-restore',D().trash.length===0);

  /* 2) إدخال سريع بعد رصيد سابق */
  T.sel('s1');await wait(200);
  T.setFtype('open');T.openQuick();await wait(200);
  ok('quick-type-valid',['inv','ret','pay'].indexOf(T.getQtype())>-1);
  document.querySelector('#qb .qa').value='777';document.querySelector('#qb .qn').value='7771';
  T.qSave();await wait(300);
  var s1=D().accounts.find(function(a){return a.id==='s1'});
  ok('quick-no-empty-type',s1.tx.every(function(t){return ['inv','ret','pay','open'].indexOf(t.type)>-1})&&
     s1.tx.some(function(t){return t.amount===777&&t.type==='inv'}));

  /* 3) استرجاع ملف تالف يترفض كله */
  var before=JSON.stringify(D().accounts);
  var bad=JSON.parse(JSON.stringify(D()));
  bad.accounts[0].tx.push({id:'bad1',type:'xxx',date:'2026-02-31',amount:'abc'});
  T.restore(JSON.stringify(bad));await wait(300);
  ok('bad-restore-rejected',dlgTxt().indexOf('مشكلة')>-1&&JSON.stringify(D().accounts)===before);
  document.querySelectorAll('#dlg [data-b]')[0].click();await wait(200);
  /* معاينة استرجاع سليم + سبب إجباري */
  var good=JSON.parse(JSON.stringify(D()));good.accounts[0].tx=good.accounts[0].tx.slice(0,1);
  T.restore(JSON.stringify(good));await wait(300);
  ok('restore-preview',dlgTxt().indexOf('معاينة استرجاع')>-1&&!!document.getElementById('rsReason'));
  var rb=document.querySelectorAll('#dlg [data-b]');rb[rb.length-1].click();await wait(200);
  ok('restore-reason-required',document.getElementById('rsErr').textContent.length>0);
  document.getElementById('rsReason').value='اختبار استرجاع تجريبي';
  rb=document.querySelectorAll('#dlg [data-b]');rb[rb.length-1].click();await waitFor(function(){return D().accounts[0].tx.length===1},40000);
  ok('restore-applied-audited',D().accounts[0].tx.length===1&&
     D().audit.some(function(e){return e.act==='استرجاع نسخة احتياطية'&&e.reason.indexOf('تجريبي')>-1}));

  /* 4) نسخة محلية قابلة للاسترجاع من القائمة */
  var saved=await T.bkSaveNow(JSON.stringify(D()),'manual');
  var locals=await T.bkLocalList();
  ok('local-backup-listed',saved===true&&locals.length>=1&&locals[0].json.length>10);
  document.getElementById('bkList').click();await waitFor(function(){return !!document.querySelector('[data-bkl]')},90000);
  ok('backup-center-shows['+dlgTxt().slice(0,80)+']',dlgTxt().indexOf('النسخ المحفوظة')>-1&&!!document.querySelector('[data-bkl]'));
  if(window.__B1_SHOT==='restore'){await wait(600);throw {shotOnly:true}}
  document.querySelectorAll('#dlg [data-b]')[0].click();await wait(200);
  /* شاشة قرار تعارض المزامنة */
  T.setEngine({conflicts:function(){return[
   {id:'c1',kind:'num-opposite',field:'amount',accName:'مورد تجريبي',rowName:'فاتورة 101',original:1000,devA:'كمبيوتر',valA:1100,tsA:Date.now()-3600000,devB:'موبايل',valB:1200,tsB:Date.now()-1800000},
   {id:'c2',kind:'close-tx',day:'2026-12-22',txKind:'add',accName:'مورد تجريبي',closeBy:'مدير تجريبي',devA:'كمبيوتر',valA:'closed',devB:'موبايل',valB:'tx'},
   {id:'c3',kind:'del-edit',field:'amount',accName:'مورد تجريبي',original:1000,devA:'كمبيوتر',valA:null,devB:'موبايل',valB:1150,move:{fromAccName:'مورد تجريبي',toAccName:'حساب أخرى تجريبي'}}]},
   resolve:function(){},log:function(){return[]},resolutions:function(){return[]}});
  T.opsUI().conflict();await wait(400);
  ok('conflict-dialog-labels',dlgTxt().indexOf('التقفيل يفضل')>-1&&dlgTxt().indexOf('النقل يفضل')>-1&&dlgTxt().indexOf('1100')>-1&&dlgTxt().indexOf('1200')>-1);
  if(window.__B1_SHOT==='conflict'){await wait(600);throw {shotOnly:true}}
  document.querySelectorAll('#dlg [data-b]')[0].click();await wait(200);

  /* 5) إقفال سنة: مرتجع 31 ديسمبر + منع التكرار */
  var y=new Date().getFullYear()-1;
  var ydb=JSON.parse(JSON.stringify(D()));
  ydb.accounts=[{id:'y1',name:'مورد سنة',term:7,tu:'d',tx:[
   {id:'yopen',type:'open',no:'',date:(y-1)+'-12-01',amount:5000,note:''},
   {id:'yret',type:'ret',no:'',date:y+'-12-31',amount:300,note:''},
   {id:'yinv',type:'inv',no:'9',date:y+'-12-30',amount:1000,note:''}]}];
  ydb.archive=[];
  window.__pharmTest.setData(ydb);await wait(300);
  var rec=T.closeYear(y,false);await wait(200);
  var ya=D().accounts.find(function(a){return a.id==='y1'});
  var ybal=ya.tx.reduce(function(r,t){return r+((t.type==='inv'||t.type==='open')?t.amount:-t.amount)},0);
  ok('year-close-ret-kept-visible',!!rec&&ya.tx.some(function(t){return t.id==='yret'})&&ybal===5700);
  ok('year-close-repeat-blocked',T.closeYear(y,false)===null&&D().archive.length===1);

  /* 6) صلاحيات موظف رؤية فقط */
  T.setRole('emp',false);await wait(300);
  T.sel('s1');await wait(200);
  var mainTxt=document.getElementById('main').textContent;
  ok('emp-no-export-menu',mainTxt.indexOf('تصدير Excel')===-1&&mainTxt.indexOf('نص واتساب')===-1);
  T.expCsv();T.waSend();T.syncNow();await wait(200);
  ok('emp-export-exec-denied',dlgTxt().indexOf('مش مسموح')>-1||document.body.textContent.indexOf('مش مسموح')>-1);
  document.getElementById('setBtn').click();await wait(300);
  var si=document.getElementById('setSearch');si.value='مزامنة';
  si.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
  var sr=document.getElementById('setResults');
  ok('emp-settings-search-no-sync',!sr||sr.textContent.indexOf('مزامنة')===-1);
  T.setTab('sy');await wait(200);
  ok('emp-settings-tab-blocked',document.querySelector('[data-st="sy"]')===null||
     !document.querySelector('[data-st="sy"]').classList.contains('on'));
  window.__batchShot='perms';
  await wait(500);
  /* تحديث جلسة الموظف فورًا */
  T.auth().emps[0].perms={exp:1};T.usersAdopt();await wait(200);
  ok('emp-session-live-update',T.can('exp')===true);
  T.auth().emps[0].perms={};T.usersAdopt();await wait(200);
  ok('emp-session-live-revoke',T.can('exp')===false);
  /* مدير مؤقت: أزرار المدير تشتغل */
  T.setRole('emp',true);await wait(200);
  ok('elev-is-manager',T.isMgr()===true&&T.can('exp')===true);
  T.setTab('sy');await wait(200);
  ok('elev-settings-tab-open',!!document.querySelector('[data-st="sy"]')&&
     document.querySelector('[data-st="sy"]').classList.contains('on'));
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
 }catch(e){if(!e||!e.shotOnly)R.push('FAIL exc '+(e&&e.message))}
 var d=document.createElement('div');d.id='batch1test';d.textContent='BATCH1TEST '+R.join(' | ');
 document.body.appendChild(d);
})();
</script>"""

fails = 0
for label, size in [('desktop', '1440,900'), ('mobile', '390,844')]:
  for shot in ['full', 'conflict', 'restore']:
    cfg = "<script>window.__B1_SHOT='" + shot + "';</script>"
    page = HTML.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
    page = page.replace('</body>', TEST + '</body>')
    stem = 'batch1-' + label + '-' + shot
    html_file = OUT / (stem + '.html')
    png_file = OUT / (stem + '.png')
    html_file.write_text(page, encoding='utf-8')
    dom = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                          '--window-size=' + size, '--virtual-time-budget=600000',
                          '--dump-dom', 'file://' + str(html_file)],
                         capture_output=True, text=True, timeout=180)
    m = re.search(r'id="batch1test">BATCH1TEST ([^<]*)', dom.stdout)
    out = m.group(1) if m else 'NOT FOUND'
    print(stem, '::', out)
    fails += out.count('FAIL') + (0 if m else 1)
    run = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                           '--window-size=' + size, '--virtual-time-budget=600000',
                           '--screenshot=' + str(png_file), 'file://' + str(html_file)],
                          capture_output=True, text=True, timeout=180)
    if run.returncode or not png_file.exists():
        print(stem, ':: FAIL screenshot', run.stderr[-300:])
        fails += 1
print('batch1-safety:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
