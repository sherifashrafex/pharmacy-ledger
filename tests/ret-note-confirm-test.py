#!/usr/bin/env python3
"""رقم الدفع اتشال، والمرتجع مرتبط بفاتورة بيع عند نفس المورد برقم
إجباري قبل المبلغ، وملاحظته إجبارية مع تأكيد قبل إتمامه.

بيانات تجريبية فقط. بيختبر: الإضافة والتعديل وتغيير النوع والإدخال السريع
ونافذة الإضافة من الرئيسية، ورفض الرقم الفاضي أو اللي مش عند المورد،
وقبول مرتجعات كتير على نفس الرقم، وظهور رقم فاتورة المرتجع في العروض
والبحث والتصدير والواتساب مع بقاء رقم الدفع القديم مخفيًا في البيانات.
وبيطلع 4 صور معاينة موبايل بخط Shamel في ~/workspace/your_files/.
"""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots'
OUT.mkdir(exist_ok=True)
PREVIEW = pathlib.Path.home() / 'workspace' / 'your_files'
PREVIEW.mkdir(parents=True, exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
# خط البرنامج جنب صفحة الاختبار عشان الصور تطلع بـShamel فعلًا
(OUT / 'ShamelSans.ttf').write_bytes((ROOT / 'dist' / 'ShamelSans.ttf').read_bytes())

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'شركة النيل للأدوية',term:2,phone:'01001234567',tx:[
   {id:'op',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
   {id:'i1',ts:2,type:'inv',no:'101111',date:d(1),amount:20000,note:'فاتورة تجريبية'},
   {id:'i2',ts:3,type:'inv',no:'101222',date:d(1),amount:9000,note:'فاتورة تانية'},
   {id:'p1',ts:3,type:'pay',no:'777001',date:d(1),amount:1000,note:'دفعة قديمة'},
   {id:'r1',ts:4,type:'ret',no:'888001',date:d(1),amount:500,note:'مرتجع قديم'}]},
  {id:'o1',name:'حساب مستلزمات تجريبي',kind:'oth',tx:[
   {id:'oi',ts:1,type:'inv',no:'202222',date:d(1),amount:9000,note:''},
   {id:'opay',ts:2,type:'pay',no:'777002',date:d(0),amount:700,note:'دفعة أخرى قديمة'},
   {id:'oret',ts:3,type:'ret',no:'888002',date:d(0),amount:300,note:'مرتجع أخرى قديم'}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[],archive:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.11');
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
 function dlgBtn(txt){return $$('.dbtn button').filter(function(x){return x.textContent.indexOf(txt)>-1})[0]}
 function dlgTxt(){var x=document.getElementById('dlg');return x&&x.style.display!=='none'?x.textContent:''}
 function mainTxt(){return document.getElementById('main').textContent}
 function stored(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
 function acc(id){return stored().accounts.filter(function(a){return a.id===id})[0]}
 function byNote(id,n){return acc(id).tx.filter(function(t){return t.note===n})[0]}
 function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
 async function openAcc(id,oth){
  nav('accs');await wait(300);
  var b=$('[data-accpage="'+(oth?'ot':'co')+'"]');
  if(b&&b.offsetParent)b.click();
  else{var sh=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet===(oth?'ot':'co')})[0];if(sh)sh.click()}
  await wait(350);
  var row=$('#hb tr[data-id="'+id+'"]');if(row)row.click();await wait(350);
 }
 async function quickTx(type){
  nav('home');await wait(350);
  if(innerWidth<=1100){$('#fabAdd').click();await wait(250);
   document.querySelector('[data-act2="'+type+'"]').click()}
  else document.querySelector('[data-qt="'+type+'"]').click();
  await wait(350);
 }
 try{
  await wait(900);
  ok('font-shamel',document.fonts&&document.fonts.check('16px ShamelSans'));
  /* الرئيسية: الأرقام القديمة مش باينة، ورقم الفاتورة باين */
  ok('home-hides-old-pay-no-shows-ret-no',mainTxt().indexOf('777001')===-1&&mainTxt().indexOf('888001')>-1);
  ok('home-shows-invoice-no',mainTxt().indexOf('101111')>-1);

  await openAcc('s1',false);
  ok('statement-hides-pay-no-shows-ret-no',mainTxt().indexOf('777001')===-1&&mainTxt().indexOf('888001')>-1&&mainTxt().indexOf('101111')>-1);
  ok('old-no-kept-in-data',acc('s1').tx.filter(function(t){return t.id==='p1'})[0].no==='777001'&&
     acc('s1').tx.filter(function(t){return t.id==='r1'})[0].no==='888001');
  var f=$('#aFilter');
  f.value='pay';f.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
  ok('pay-list-no-number-column',mainTxt().indexOf('رقم الدفع')===-1&&mainTxt().indexOf('777001')===-1);
  f=$('#aFilter');f.value='ret';f.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
  ok('ret-list-invoice-number-column',mainTxt().indexOf('رقم الفاتورة')>-1&&mainTxt().indexOf('888001')>-1);
  f=$('#aFilter');f.value='all';f.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);

  /* إضافة دفع من كارت الحساب: بلا خانة رقم */
  $('[data-entrytype="pay"]').click();await wait(200);
  ok('entry-pay-no-field-hidden',getComputedStyle($('#fNoW')).display==='none');
  $('#fAmt').value='500';$('#fNote').value='دفع جديد بلا رقم';$('#saveAll').click();await wait(350);
  var np=byNote('s1','دفع جديد بلا رقم');
  ok('entry-pay-saved-no-number',!!np&&np.type==='pay'&&np.no==='');

  /* إضافة مرتجع: ملاحظة إجبارية ثم تأكيد، والإلغاء ما يحفظش */
  $('[data-entrytype="ret"]').click();await wait(200);
  ok('entry-ret-invoice-no-field-shown',getComputedStyle($('#fNoW')).display!=='none'&&$('#fNoL').textContent==='رقم الفاتورة');
  ok('entry-ret-no-before-amount',$('#fNo').getBoundingClientRect().top<$('#fAmt').getBoundingClientRect().top-4||
     $('#fNo').getBoundingClientRect().right>$('#fAmt').getBoundingClientRect().right);
  ok('entry-ret-note-required-label',$('#fNoteL').textContent.indexOf('إجبارية')>-1);
  $('#fAmt').value='200';$('#fNote').value='مرتجع جديد مؤكد';$('#saveAll').click();await wait(350);
  ok('ret-empty-invoice-no-rejected',dlgTxt().indexOf('اكتب رقم الفاتورة المرتبطة')>-1&&$('#fNo').classList.contains('reqErr')&&!byNote('s1','مرتجع جديد مؤكد'));
  dlgBtn('حسنًا').click();await wait(250);
  $('#fNo').value='999999';$('#saveAll').click();await wait(350);
  ok('ret-unknown-invoice-no-rejected',dlgTxt().indexOf('مش موجود عند المورد ده')>-1&&$('#fNo').classList.contains('reqErr')&&!byNote('s1','مرتجع جديد مؤكد'));
  dlgBtn('حسنًا').click();await wait(250);
  $('#fNo').value='101111';$('#fNote').value='   ';$('#saveAll').click();await wait(350);
  ok('ret-spaces-note-rejected',dlgTxt().indexOf('ملاحظة المرتجع إجبارية')>-1&&!byNote('s1','مرتجع جديد مؤكد'));
  ok('ret-note-field-marked',$('#fNote').classList.contains('reqErr'));
  dlgBtn('حسنًا').click();await wait(250);
  $('#fNote').value='مرتجع جديد مؤكد';
  $('#fNote').dispatchEvent(new Event('input',{bubbles:true}));
  ok('ret-note-mark-cleared-on-type',!$('#fNote').classList.contains('reqErr'));
  $('#saveAll').click();await wait(350);
  var ct=dlgTxt();
  ok('ret-confirm-shows-details',ct.indexOf('تأكيد المرتجع')>-1&&ct.indexOf('شركة النيل')>-1&&
     ct.indexOf('101111')>-1&&ct.indexOf('200')>-1&&ct.indexOf('مرتجع جديد مؤكد')>-1&&!!dlgBtn('تأكيد المرتجع')&&!!dlgBtn('إلغاء'));
  dlgBtn('إلغاء').click();await wait(300);
  ok('ret-confirm-cancel-not-saved',!byNote('s1','مرتجع جديد مؤكد')&&$('#fNo').value==='101111'&&$('#fAmt').value==='200'&&$('#fNote').value==='مرتجع جديد مؤكد');
  $('#saveAll').click();await wait(350);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  var nr=byNote('s1','مرتجع جديد مؤكد');
  ok('ret-confirm-saved-with-invoice-no',!!nr&&nr.type==='ret'&&nr.no==='101111'&&nr.amount===200);
  /* مرتجع تاني على نفس رقم الفاتورة مسموح من غير تنبيه تكرار */
  $('#fNo').value='101111';$('#fAmt').value='50';$('#fNote').value='مرتجع تاني نفس الفاتورة';$('#saveAll').click();await wait(350);
  ok('ret-second-same-invoice-confirm',dlgTxt().indexOf('تأكيد المرتجع')>-1&&dlgTxt().indexOf('مكرر')===-1);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  ok('ret-second-same-invoice-saved',!!byNote('s1','مرتجع تاني نفس الفاتورة')&&byNote('s1','مرتجع تاني نفس الفاتورة').no==='101111');

  /* تعديل مرتجع قديم: الرقم يفضل في البيانات ومش باين، والتأكيد لازم */
  document.querySelector('[data-edit="r1"]').click();await wait(300);
  ok('edit-ret-old-no-in-field',getComputedStyle($('#fNoW')).display!=='none'&&$('#fType').value==='مرتجع'&&$('#fNo').value==='888001');
  $('#fAmt').value='550';$('#saveAll').click();await wait(350);
  ok('edit-ret-unmatched-no-rejected',dlgTxt().indexOf('مش موجود عند المورد ده')>-1&&$('#fNo').classList.contains('reqErr'));
  dlgBtn('حسنًا').click();await wait(250);
  $('#fNo').value='101222';$('#saveAll').click();await wait(350);
  ok('edit-ret-confirm-shown',dlgTxt().indexOf('تأكيد المرتجع')>-1&&dlgTxt().indexOf('101222')>-1);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  var r1=acc('s1').tx.filter(function(t){return t.id==='r1'})[0];
  ok('edit-ret-corrected-no-saved-shown',r1.amount===550&&r1.no==='101222'&&mainTxt().indexOf('101222')>-1);

  /* تغيير نوع: فاتورة لدفع بلا رقم، ودفع لمرتجع بملاحظة وتأكيد */
  document.querySelector('[data-edit="i1"]').click();await wait(300);
  $('[data-entrytype="pay"]').click();await wait(200);
  ok('edit-inv-to-pay-no-field',getComputedStyle($('#fNoW')).display==='none');
  $('#saveAll').click();await wait(350);
  var i1=acc('s1').tx.filter(function(t){return t.id==='i1'})[0];
  ok('edit-inv-to-pay-saved',i1.type==='pay');
  document.querySelector('[data-edit="i1"]').click();await wait(300);
  $('[data-entrytype="ret"]').click();await wait(200);
  $('#fNo').value='101222';
  $('#fNote').value='اتحولت مرتجع';$('#saveAll').click();await wait(350);
  ok('edit-pay-to-ret-confirm',dlgTxt().indexOf('تأكيد المرتجع')>-1&&dlgTxt().indexOf('اتحولت مرتجع')>-1);
  dlgBtn('إلغاء').click();await wait(300);
  ok('edit-pay-to-ret-cancel-keeps-pay',acc('s1').tx.filter(function(t){return t.id==='i1'})[0].type==='pay');
  $('#saveAll').click();await wait(350);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  ok('edit-pay-to-ret-saved',acc('s1').tx.filter(function(t){return t.id==='i1'})[0].type==='ret');
  /* رجّعها فاتورة برقمها عشان باقي الفحوص */
  document.querySelector('[data-edit="i1"]').click();await wait(300);
  $('[data-entrytype="inv"]').click();await wait(200);
  ok('edit-ret-to-inv-no-field-back',getComputedStyle($('#fNoW')).display!=='none'&&$('#fNo').value==='101222');
  $('#fNo').value='101111';
  $('#saveAll').click();await wait(350);
  ok('edit-ret-to-inv-saved',acc('s1').tx.filter(function(t){return t.id==='i1'})[0].type==='inv');

  /* نافذة الإضافة من الرئيسية: دفع ومرتجع */
  await quickTx('pay');
  ok('quicktx-pay-no-field',!$('#qtNo')&&dlgTxt().indexOf('رقم الدفع')===-1);
  $('#qtAcc').value='s1';$('#qtAmt').value='125';$('#qtNote').value='دفع سريع بلا رقم';
  dlgBtn('حفظ').click();await wait(350);
  var qp=byNote('s1','دفع سريع بلا رقم');
  ok('quicktx-pay-saved',!!qp&&qp.no==='');
  await quickTx('ret');
  ok('quicktx-ret-invoice-no-field-note-required',!!$('#qtNo')&&dlgTxt().indexOf('رقم الفاتورة')>-1&&dlgTxt().indexOf('ملاحظة (إجبارية)')>-1);
  ok('quicktx-ret-no-before-amount',$('#qtNo').getBoundingClientRect().right>$('#qtAmt').getBoundingClientRect().right||
     $('#qtNo').getBoundingClientRect().top<$('#qtAmt').getBoundingClientRect().top-4);
  $('#qtAcc').value='s1';$('#qtAmt').value='75';$('#qtNote').value='مرتجع سريع مؤكد';
  dlgBtn('حفظ').click();await wait(300);
  ok('quicktx-ret-empty-no-rejected',dlgTxt().indexOf('اكتب رقم الفاتورة المرتبطة')>-1&&$('#qtNo').classList.contains('reqErr'));
  $('#qtNo').value='999999';dlgBtn('حفظ').click();await wait(300);
  ok('quicktx-ret-unknown-no-rejected',dlgTxt().indexOf('مش موجود عند المورد ده')>-1&&$('#qtNo').classList.contains('reqErr'));
  $('#qtNo').value='101111';$('#qtNote').value='';
  dlgBtn('حفظ').click();await wait(300);
  ok('quicktx-ret-note-rejected',dlgTxt().indexOf('ملاحظة المرتجع إجبارية')>-1&&$('#qtNote').classList.contains('reqErr')&&!byNote('s1','مرتجع سريع مؤكد'));
  $('#qtNote').value='مرتجع سريع مؤكد';
  dlgBtn('حفظ').click();await wait(350);
  ok('quicktx-ret-confirm',dlgTxt().indexOf('تأكيد المرتجع')>-1&&dlgTxt().indexOf('101111')>-1&&dlgTxt().indexOf('مرتجع سريع مؤكد')>-1);
  dlgBtn('إلغاء').click();await wait(350);
  ok('quicktx-ret-cancel-restores-form',!!$('#qtNote')&&$('#qtNo').value==='101111'&&$('#qtNote').value==='مرتجع سريع مؤكد'&&!byNote('s1','مرتجع سريع مؤكد'));
  dlgBtn('حفظ').click();await wait(350);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  var qr=byNote('s1','مرتجع سريع مؤكد');
  ok('quicktx-ret-saved',!!qr&&qr.no==='101111');

  /* الإدخال السريع لعدة مرتجعات: تأكيد واحد مجمع */
  await openAcc('s1',false);
  $('[data-entrytype="ret"]').click();await wait(200);
  $('#qOpen').click();await wait(300);
  ok('bulk-ret-invoice-no-column',!document.getElementById('qNoL').hidden&&
     getComputedStyle(document.querySelector('#qb .qnw')).display!=='none'&&
     document.getElementById('qNoteL').textContent.indexOf('إجبارية')>-1);
  ok('bulk-ret-no-before-amount',document.querySelector('#qb .qn').getBoundingClientRect().right>
     document.querySelector('#qb .qa').getBoundingClientRect().right);
  var rows=document.querySelectorAll('#qb tr');
  rows[0].querySelector('.qn').value='101111';
  rows[0].querySelector('.qa').value='30';rows[0].querySelector('.qo').value='مرتجع جماعي أول';
  rows[1].querySelector('.qa').value='20';rows[1].querySelector('.qo').value='مرتجع جماعي تاني';
  $('#qSave').click();await wait(350);
  ok('bulk-ret-row-empty-no-rejected',dlgTxt().indexOf('اكتب رقم الفاتورة المرتبطة')>-1&&
     rows[1].querySelector('.qn').classList.contains('reqErr')&&!byNote('s1','مرتجع جماعي أول'));
  dlgBtn('حسنًا').click();await wait(250);
  rows[1].querySelector('.qn').value='999999';
  $('#qSave').click();await wait(350);
  ok('bulk-ret-row-unknown-no-rejected',dlgTxt().indexOf('مش موجود عند المورد ده')>-1&&
     rows[1].querySelector('.qn').classList.contains('reqErr')&&!byNote('s1','مرتجع جماعي أول'));
  dlgBtn('حسنًا').click();await wait(250);
  rows[1].querySelector('.qn').value='101111';rows[1].querySelector('.qo').value='';
  $('#qSave').click();await wait(350);
  ok('bulk-ret-row-note-rejected',dlgTxt().indexOf('ملاحظة المرتجع إجبارية')>-1&&
     rows[1].querySelector('.qo').classList.contains('reqErr')&&!byNote('s1','مرتجع جماعي أول'));
  dlgBtn('حسنًا').click();await wait(250);
  rows[1].querySelector('.qo').value='مرتجع جماعي تاني';
  $('#qSave').click();await wait(350);
  var bt=dlgTxt();
  ok('bulk-ret-one-confirm-all-rows',bt.indexOf('تأكيد المرتجعات')>-1&&bt.indexOf('مرتجع جماعي أول')>-1&&
     bt.indexOf('مرتجع جماعي تاني')>-1&&bt.indexOf('101111')>-1&&bt.indexOf('50')>-1);
  dlgBtn('إلغاء').click();await wait(300);
  ok('bulk-ret-cancel-not-saved',!byNote('s1','مرتجع جماعي أول')&&!!$('#quick'));
  $('#qSave').click();await wait(350);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  ok('bulk-ret-saved-same-invoice-no',!!byNote('s1','مرتجع جماعي أول')&&!!byNote('s1','مرتجع جماعي تاني')&&
     byNote('s1','مرتجع جماعي أول').no==='101111'&&byNote('s1','مرتجع جماعي تاني').no==='101111');

  /* إدخال سريع دفعات: بلا عمود رقم */
  $('[data-entrytype="pay"]').click();await wait(200);
  $('#qOpen').click();await wait(300);
  ok('bulk-pay-no-column',document.getElementById('qNoL').hidden&&
     getComputedStyle(document.querySelector('#qb .qnw')).display==='none');
  rows=document.querySelectorAll('#qb tr');
  rows[0].querySelector('.qa').value='60';rows[0].querySelector('.qo').value='دفع جماعي بلا رقم';
  $('#qSave').click();await wait(350);
  var bp=byNote('s1','دفع جماعي بلا رقم');
  ok('bulk-pay-saved-no-number',!!bp&&bp.no==='');

  /* موردين أخرى: نفس القواعد */
  await openAcc('o1',true);
  ok('oth-statement-hides-pay-no-shows-ret-no',mainTxt().indexOf('777002')===-1&&mainTxt().indexOf('888002')>-1&&mainTxt().indexOf('202222')>-1);
  $('[data-entrytype="ret"]').click();await wait(200);
  ok('oth-entry-ret-invoice-no-field',getComputedStyle($('#fNoW')).display!=='none');
  $('#fNo').value='101111';
  $('#fAmt').value='90';$('#fNote').value='مرتجع أخرى مؤكد';$('#saveAll').click();await wait(350);
  ok('oth-ret-other-supplier-invoice-rejected',dlgTxt().indexOf('مش موجود عند المورد ده')>-1&&!byNote('o1','مرتجع أخرى مؤكد'));
  dlgBtn('حسنًا').click();await wait(250);
  $('#fNo').value='202222';$('#saveAll').click();await wait(350);
  ok('oth-ret-confirm',dlgTxt().indexOf('تأكيد المرتجع')>-1);
  dlgBtn('تأكيد المرتجع').click();await wait(350);
  ok('oth-ret-saved',!!byNote('o1','مرتجع أخرى مؤكد')&&byNote('o1','مرتجع أخرى مؤكد').no==='202222');
  $('[data-entrytype="pay"]').click();await wait(200);
  $('#fAmt').value='80';$('#fNote').value='دفع أخرى بلا رقم';$('#saveAll').click();await wait(350);
  ok('oth-pay-saved',!!byNote('o1','دفع أخرى بلا رقم')&&byNote('o1','دفع أخرى بلا رقم').no==='');

  /* البحث العام: الرقم القديم ما يطلعش نتيجة */
  var sb=$('#searchBtn');if(sb)sb.click();await wait(350);
  var gq=$('#gq');
  if(gq){gq.value='777001';gq.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
   ok('search-hides-old-pay-no',document.getElementById('gr').textContent.indexOf('777001')===-1);
   gq.value='101222';gq.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
   ok('search-ret-invoice-no-works',document.getElementById('gr').textContent.indexOf('101222')>-1);
   gq.value='101111';gq.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
   ok('search-invoice-no-works',document.getElementById('gr').textContent.indexOf('101111')>-1);
   dlgBtn('إغلاق').click();await wait(250);
  }else ok('search-open',false);

  /* حركة يوم وتقفيل اليوم: الأرقام القديمة مش باينة */
  nav('day');await wait(400);
  ok('day-hides-pay-no-shows-ret-no',mainTxt().indexOf('777001')===-1&&
     mainTxt().indexOf('777002')===-1&&mainTxt().indexOf('101111')>-1);
  nav('close');await wait(500);
  ok('close-hides-pay-no',mainTxt().indexOf('777001')===-1);
  ok('close-health-no-number-warning',mainTxt().indexOf('رقم مكرر')===-1&&mainTxt().indexOf('فاتورة بلا رقم')===-1);

  /* التصدير والواتساب من كشف الحساب */
  await openAcc('s1',false);
  var T=window.__pharmTest;
  ok('export-wa-helpers',!!(T&&T.statementExport&&T.waText));
  if(T&&T.statementExport){
   var all=T.statementExport('s1','all'),pay=T.statementExport('s1','pay'),ret=T.statementExport('s1','ret');
   var flat=function(v){return JSON.stringify(v.rows)};
   ok('export-all-hides-pay-no-shows-ret-no',flat(all).indexOf('777001')===-1&&flat(all).indexOf('101111')>-1);
   ok('export-pay-no-number-column',pay.rows[0].indexOf('الرقم')===-1&&flat(pay).indexOf('777001')===-1);
   ok('export-ret-invoice-number-column',ret.rows[0].indexOf('الرقم')>-1&&flat(ret).indexOf('101111')>-1);
   var wa=T.waText('s1');
   ok('whatsapp-hides-pay-no',wa.indexOf('777001')===-1);
  }
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
 }catch(e){R.push('FAIL exc '+e.message)}
 var d=document.createElement('div');d.id='uitest';d.style.display='none';
 d.textContent='RETNOTE '+R.join(' | ');document.body.appendChild(d);
})();
</script>"""

SHOTS = {
    'pharmacy-pay-window-mobile.png': r"""
     navHome();openQt('pay');
     setTimeout(function(){
      document.getElementById('qtAcc').value='s1';
      document.getElementById('qtAmt').value='1500';
      document.getElementById('qtNote').value='دفعة من حساب الأسبوع';
     },1700);""",
    'pharmacy-ret-window-mobile.png': r"""
     navHome();openQt('ret');
     setTimeout(function(){
      document.getElementById('qtAcc').value='s1';
      document.getElementById('qtNo').value='101111';
      document.getElementById('qtAmt').value='450';
      document.getElementById('qtNote').value='أصناف تالفة رجعت للمورد';
     },1700);""",
    'pharmacy-ret-confirm-mobile.png': r"""
     navHome();openQt('ret');
     setTimeout(function(){
      document.getElementById('qtAcc').value='s1';
      document.getElementById('qtNo').value='101111';
      document.getElementById('qtAmt').value='450';
      document.getElementById('qtNote').value='أصناف تالفة رجعت للمورد';
      dlgBtn('حفظ').click();
     },1700);""",
    'pharmacy-ret-note-required-mobile.png': r"""
     navHome();openQt('ret');
     setTimeout(function(){
      document.getElementById('qtAcc').value='s1';
      document.getElementById('qtNo').value='101111';
      document.getElementById('qtAmt').value='450';
      dlgBtn('حفظ').click();
     },1700);""",
}
SHOT_JS = r"""<script>
function navHome(){var b=document.querySelector('.bbtn[data-appnav="home"]')||
 document.querySelector('.railbtn[data-appnav="home"]');if(b)b.click()}
function openQt(type){setTimeout(function(){
 if(innerWidth<=1100){document.getElementById('fabAdd').click();
  setTimeout(function(){document.querySelector('[data-act2="'+type+'"]').click()},300)}
 else document.querySelector('[data-qt="'+type+'"]').click();
},600)}
function dlgBtn(txt){return [].slice.call(document.querySelectorAll('.dbtn button'))
 .filter(function(x){return x.textContent.indexOf(txt)>-1})[0]}
setTimeout(function(){ %s },500);
</script>"""


def build_page(extra):
    page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1)
    return page.replace('</body>', extra + '</body>')


fails = 0
page = build_page(TEST)
f = OUT / 'ret-note-confirm.html'
f.write_text(page, encoding='utf-8')
for size in ['390,844', '1440,900']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=60000',
                        '--dump-dom', 'file://' + str(f)],
                       capture_output=True, text=True, timeout=240)
    m = re.search(r'id="uitest"[^>]*>(RETNOTE[^<]*)', d.stdout)
    out = m.group(1) if m else 'RETNOTE NOT FOUND'
    print(size, out)
    fails += out.count('FAIL') + (0 if m else 1)

for name, action in SHOTS.items():
    sp = OUT / ('shot-' + name.replace('.png', '.html'))
    sp.write_text(build_page(SHOT_JS % action), encoding='utf-8')
    png = PREVIEW / name
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=360,800', '--force-device-scale-factor=3',
                        '--virtual-time-budget=15000',
                        '--screenshot=' + str(png), 'file://' + str(sp)],
                       capture_output=True, text=True, timeout=180)
    ok = png.exists() and png.stat().st_size > 10000
    print('shot', name, png.stat().st_size if png.exists() else 'missing')
    if not ok:
        fails += 1
        print(d.stderr[-300:])

sys.exit(1 if fails else 0)
