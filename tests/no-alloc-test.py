#!/usr/bin/env python3
"""اختبار إلغاء توزيع الدفع والمرتجع ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-no-alloc'
OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[{id:'s1',name:'مورد تجريبي',term:1,tx:[
  {id:'o1',ts:1,type:'open',no:'',date:d(60),amount:10000,note:''},
  {id:'i1',ts:2,type:'inv',no:'101',date:d(10),amount:1000,note:'فاتورة'},
  {id:'lr1',ts:3,type:'ret',no:'51',date:d(9),amount:100,note:'مرتجع قديم',alloc:[{tx:'ghost',amt:999}]},
  {id:'lp1',ts:4,type:'pay',no:'',date:d(8),amount:300,note:'دفع قديم',alloc:[{tx:'i1',amt:999},{tx:'i1',amt:999}]}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.14');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

TEST = r"""<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function $(s){return document.querySelector(s)}
 function $$(s){return [].slice.call(document.querySelectorAll(s))}
 function db(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
 function acc(){return db().accounts[0]}
 function byNote(note){return acc().tx.filter(function(t){return t.note===note})[0]}
 function noAllocDialog(){var d=document.getElementById('dlg'),t=(d&&d.style.display!=='none'?d.textContent:'')+document.getElementById('main').textContent;return !$('.allocIn')&&t.indexOf('حفظ بالتوزيع')===-1&&t.indexOf('توزيع الدفع')===-1&&t.indexOf('توزيع المرتجع')===-1}
 function dlgBtn(txt){return $$('.dbtn button').filter(function(x){return x.textContent.indexOf(txt)>-1})[0]}
 async function openAccount(){
  var nav=document.querySelector('.railbtn[data-appnav="accs"]');
  if(nav&&nav.offsetParent){nav.click();await wait(250);var co=document.querySelector('[data-accpage="co"]');if(co)co.click()}
  else{var accs=document.querySelector('.bbtn[data-appnav="accs"]');if(accs)accs.click();await wait(250);
   var sheet=document.querySelector('[data-navsheet="co"]');if(sheet)sheet.click()}
  await wait(350);
  var row=document.querySelector('#hb tr[data-id="s1"]');if(row)row.click();await wait(350);
 }
 try{
  await wait(2500);
  await openAccount();
  ok('account-open',!!$('.accActs'));
  ok('legacy-alloc-hidden',document.getElementById('main').textContent.indexOf('المسدد بالتوزيع')===-1&&document.getElementById('main').textContent.indexOf('موزع على')===-1);
  ok('legacy-balance-unchanged',document.getElementById('main').textContent.indexOf('10,600.00')>-1);
  ok('legacy-alloc-preserved',byNote('مرتجع قديم').alloc[0].amt===999&&byNote('دفع قديم').alloc.length===1&&byNote('دفع قديم').alloc[0].amt===999);

  /* صفحة الحساب: دفع ومرتجع يحفظان مباشرة */
  $('[data-entrytype="pay"]').click();await wait(150);
  $('#fAmt').value='500';$('#fNote').value='دفع حساب مباشر';$('#saveAll').click();await wait(250);
  ok('account-pay-direct',!!byNote('دفع حساب مباشر')&&!('alloc' in byNote('دفع حساب مباشر'))&&noAllocDialog());
  $('[data-entrytype="ret"]').click();await wait(150);
  $('#fNo').value='101';$('#fAmt').value='200';$('#fNote').value='مرتجع حساب مباشر';$('#saveAll').click();await wait(250);dlgBtn('تأكيد المرتجع').click();await wait(250);
  ok('account-ret-direct',!!byNote('مرتجع حساب مباشر')&&!('alloc' in byNote('مرتجع حساب مباشر'))&&noAllocDialog());

  /* تعديل دفع جديد، ثم تعديل مرتجع قديم فيه alloc */
  var pay=byNote('دفع حساب مباشر');
  document.querySelector('[data-edit="'+pay.id+'"]').click();await wait(250);
  $('#fAmt').value='550';$('#saveAll').click();await wait(250);
  ok('edit-pay-direct',byNote('دفع حساب مباشر').amount===550&&!('alloc' in byNote('دفع حساب مباشر'))&&noAllocDialog());
  document.querySelector('[data-edit="lr1"]').click();await wait(250);
  $('#fNo').value='101';$('#fAmt').value='120';$('#saveAll').click();await wait(250);dlgBtn('تأكيد المرتجع').click();await wait(250);
  var reason=$('#rsnIn');ok('old-edit-reason-only',!!reason&&noAllocDialog());
  if(reason){reason.value='تصحيح مبلغ';dlgBtn('تأكيد').click();await wait(300)}
  ok('edit-legacy-ret-direct',byNote('مرتجع قديم').amount===120&&byNote('مرتجع قديم').alloc[0].amt===999&&noAllocDialog());

  /* التسجيل السريع: أزرار الرئيسية على الكمبيوتر وورقة + على الموبايل */
  var home=document.querySelector('.railbtn[data-appnav="home"]')||document.querySelector('.bbtn[data-appnav="home"]');
  if(home)home.click();await wait(350);
  async function quick(type,amt,note,no){
   if(innerWidth<=1100){$('#fabAdd').click();await wait(250);document.querySelector('[data-act2="'+type+'"]').click()}
   else document.querySelector('[data-qt="'+type+'"]').click();
   await wait(300);
   $('#qtAcc').value='s1';$('#qtAmt').value=amt;$('#qtNote').value=note;if(no)$('#qtNo').value=no;
   dlgBtn('حفظ').click();await wait(300);var cb=dlgBtn('تأكيد المرتجع');if(cb){cb.click();await wait(300)}
  }
  await quick('pay','125','دفع سريع مباشر','');
  ok('quick-pay-direct',!!byNote('دفع سريع مباشر')&&!('alloc' in byNote('دفع سريع مباشر'))&&noAllocDialog());
  await quick('ret','75','مرتجع سريع مباشر','101');
  ok('quick-ret-direct',!!byNote('مرتجع سريع مباشر')&&!('alloc' in byNote('مرتجع سريع مباشر'))&&noAllocDialog());

  /* الإدخال السريع لعدة حركات */
  await openAccount();
  $('#qOpen').click();await wait(250);
  var qt=$('#qType');qt.value='pay';qt.dispatchEvent(new Event('change',{bubbles:true}));
  var rows=document.querySelectorAll('#qb tr');
  rows[0].querySelector('.qa').value='60';rows[0].querySelector('.qo').value='دفع جماعي 1';
  rows[1].querySelector('.qa').value='40';rows[1].querySelector('.qo').value='دفع جماعي 2';
  $('#qSave').click();await wait(350);
  ok('bulk-pay-direct',!!byNote('دفع جماعي 1')&&!!byNote('دفع جماعي 2')&&!('alloc' in byNote('دفع جماعي 1'))&&!('alloc' in byNote('دفع جماعي 2'))&&noAllocDialog());
  $('#qOpen').click();await wait(250);
  qt=$('#qType');qt.value='ret';qt.dispatchEvent(new Event('change',{bubbles:true}));
  rows=document.querySelectorAll('#qb tr');
  rows[0].querySelector('.qn').value='101';rows[0].querySelector('.qa').value='30';rows[0].querySelector('.qo').value='مرتجع جماعي 1';
  rows[1].querySelector('.qn').value='101';rows[1].querySelector('.qa').value='20';rows[1].querySelector('.qo').value='مرتجع جماعي 2';
  $('#qSave').click();await wait(350);dlgBtn('تأكيد المرتجع').click();await wait(350);
  ok('bulk-ret-direct',!!byNote('مرتجع جماعي 1')&&!!byNote('مرتجع جماعي 2')&&!('alloc' in byNote('مرتجع جماعي 1'))&&!('alloc' in byNote('مرتجع جماعي 2'))&&noAllocDialog());

  /* فحص الصحة في تقفيل اليوم لا ينبه على alloc القديم */
  var closeNav=document.querySelector('.railbtn[data-appnav="close"]');
  if(closeNav&&closeNav.offsetParent)closeNav.click();
  else{var more=document.querySelector('.bbtn[data-appnav="more"]');if(more)more.click();await wait(250);
   var sheet=document.querySelector('[data-navsheet="close"]');if(sheet)sheet.click()}
  await wait(400);
  var mainTxt=document.getElementById('main').textContent;
  ok('close-health-ignores-legacy-alloc',mainTxt.indexOf('توزيع')===-1&&!!$('#clGo')&&!$('#clGo').disabled);
  ok('close-page-visible',mainTxt.indexOf('راجع أثر اليوم على المديونية')>-1);

  /* لقطة أخيرة لكشف الحساب بعد حفظ الدفع والمرتجع */
  await openAccount();
  var f=$('#aFilter');if(f){f.value='all';f.dispatchEvent(new Event('change',{bubbles:true}));await wait(250)}
  ok('statement-after-saves',document.getElementById('main').textContent.indexOf('دفع حساب مباشر')>-1&&document.getElementById('main').textContent.indexOf('مرتجع حساب مباشر')>-1&&document.getElementById('main').textContent.indexOf('المسدد بالتوزيع')===-1);
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
 }catch(e){R.push('FAIL exc '+e.message)}
 var d=document.createElement('div');d.id='noalloctest';d.style.display='none';d.textContent='NOALLOCTEST '+R.join(' | ');document.body.appendChild(d);
})();
</script>"""

fails = 0
for label, size in [('desktop', '1440,900'), ('mobile', '390,844')]:
    page = HTML.replace('<div id="bootSplash"', SEED + '<div id="bootSplash"', 1)
    page = page.replace('</body>', TEST + '</body>')
    html_file = OUT / (label + '.html')
    png_file = OUT / (label + '.png')
    html_file.write_text(page, encoding='utf-8')
    dom = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                          '--window-size=' + size, '--virtual-time-budget=30000',
                          '--dump-dom', 'file://' + str(html_file)],
                         capture_output=True, text=True, timeout=180)
    m = re.search(r'id="noalloctest"[^>]*>NOALLOCTEST ([^<]*)', dom.stdout)
    out = m.group(1) if m else 'NOT FOUND'
    print(label, '::', out)
    fails += out.count('FAIL') + (0 if m else 1)
    shot = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                           '--window-size=' + size, '--virtual-time-budget=30000',
                           '--screenshot=' + str(png_file), 'file://' + str(html_file)],
                          capture_output=True, text=True, timeout=180)
    if shot.returncode or not png_file.exists():
        print(label, ':: FAIL screenshot', shot.stderr[-300:])
        fails += 1
print('no-alloc:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
