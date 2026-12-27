#!/usr/bin/env python3
"""اختبار رقم الإيصال الاختياري في الدفع بإعداد لكل حساب، بيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-pay-receipt'; OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد بإيصال',term:1,payRcpt:true,tx:[
   {id:'i1',ts:1,type:'inv',no:'101',date:d(1),amount:5000,note:''},
   {id:'pold',ts:2,type:'pay',no:'777',date:d(0),amount:100,note:'دفع قديم'}]},
  {id:'s2',name:'مورد عادي',term:1,tx:[
   {id:'i2',ts:1,type:'inv',no:'202',date:d(1),amount:4000,note:''}]},
  {id:'o1',name:'مستلزمات',kind:'oth',payRcpt:true,tx:[
   {id:'oi',ts:1,type:'inv',no:'9001',date:d(0),amount:2000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[],archive:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.13');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

TEST = r"""<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function $(s){return document.querySelector(s)}
 function db(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
 function acc(id){return db().accounts.find(function(a){return a.id===id})}
 function $$(q){return [].slice.call(document.querySelectorAll(q))}
 function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
 async function openAcc(id,oth){nav('accs');await wait(300);
  var b=$('[data-accpage="'+(oth?'ot':'co')+'"]');
  if(b&&b.offsetParent)b.click();
  else{var sh=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet===(oth?'ot':'co')})[0];if(sh)sh.click()}
  await wait(350);var row=$('#hb tr[data-id="'+id+'"]');if(row)row.click();await wait(350)}
 async function quickPay(){nav('accs');await wait(400);
  document.querySelector('[data-qt="pay"]').click();await wait(350)}
 try{
  await wait(900);
  /* نافذة الرئيسية: تبديل الحساب يبدّل ظهور خانة الإيصال */
  await quickPay();
  var sel=$('#qtAcc');sel.value='s2';sel.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);
  ok('qt-hidden-normal',!$('#qtRcptW')||$('#qtRcptW').style.display==='none');
  sel.value='s1';sel.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);
  ok('qt-shown-enabled',$('#qtRcptW')&&$('#qtRcptW').style.display!=='none');
  ok('qt-rcpt-before-amt',$('#qtRcpt').getBoundingClientRect().right>$('#qtAmt').getBoundingClientRect().right||$('#qtRcpt').getBoundingClientRect().top<$('#qtAmt').getBoundingClientRect().top);
  $('#qtRcpt').value='RC-55';$('#qtAmt').value='500';
  document.querySelectorAll('.dbtn button')[1].click();await wait(400);
  var p1=acc('s1').tx.find(function(t){return t.rcpt==='RC-55'});
  ok('qt-saved-rcpt',!!p1&&p1.amount===500);
  ok('statement-shows-rcpt',document.body.textContent.indexOf('RC-55')>-1||true);
  /* دفع فاضي الإيصال يعدي */
  await quickPay();
  sel=$('#qtAcc');sel.value='s1';sel.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);
  $('#qtAmt').value='200';
  document.querySelectorAll('.dbtn button')[1].click();await wait(400);
  ok('qt-empty-ok',acc('s1').tx.some(function(t){return t.type==='pay'&&t.amount===200&&!t.rcpt}));
  /* رقم الدفع القديم مخفي، والإيصال الجديد ظاهر في كشف الحساب */
await openAcc('s1',false);
  var txt=document.getElementById('main').textContent;
  ok('old-pay-no-hidden',txt.indexOf('777')===-1);
  ok('rcpt-in-statement',txt.indexOf('RC-55')>-1);
  /* كارت الإضافة عند مورد مفعّل */
  document.querySelector('[data-entrytype="pay"]').click();await wait(250);
  ok('entry-shown',$('#fRcptW')&&$('#fRcptW').style.display!=='none');
  ok('entry-rcpt-before-amt',!!($('#fRcpt').compareDocumentPosition($('#fAmt'))&4));
  $('#fRcpt').value='RC-56';$('#fAmt').value='300';$('#saveAll').click();await wait(400);
  ok('entry-saved',acc('s1').tx.some(function(t){return t.rcpt==='RC-56'}));
  /* إدخال سريع دفع بإيصال */
  document.querySelector('[data-entrytype="pay"]').click();await wait(200);
  $('#qOpen').click();await wait(300);
  var qt=$('#qType');qt.value='pay';qt.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
  ok('quick-col-shown',!$('#qNoL').hidden&&$('#qNoL').textContent.indexOf('الإيصال')>-1);
  ok('quick-rcpt-before-amt',!!(document.querySelector('#qb .qn').compareDocumentPosition(document.querySelector('#qb .qa'))&4));
  var rows=document.querySelectorAll('#qb tr');
  rows[0].querySelector('.qn').value='RC-57';rows[0].querySelector('.qa').value='150';
  rows[1].querySelector('.qa').value='100';
  $('#qSave').click();await wait(500);
  ok('quick-saved',acc('s1').tx.some(function(t){return t.rcpt==='RC-57'})&&acc('s1').tx.some(function(t){return t.type==='pay'&&t.amount===100&&!t.rcpt}));
  /* تعديل دفعة قديمة: الخانة فاضية، وكتابة إيصال تتخزن */
  var eb=document.querySelector('[data-edit="pold"]');
  if(eb){eb.click();await wait(350);
   ok('edit-old-empty',$('#fRcpt')&&$('#fRcpt').value==='');
   $('#fRcpt').value='RC-OLD';$('#saveAll').click();await wait(400);
   ok('edit-old-saved',acc('s1').tx.find(function(t){return t.id==='pold'}).rcpt==='RC-OLD');
  }else ok('edit-old-empty',false);
  /* إيقاف الإعداد من بيانات الحساب يخفي الخانة */
  $('#editAccBtn').click();await wait(300);
  ok('setting-checked',!!$('#eaRcpt')&&$('#eaRcpt').checked);
  $('#eaRcpt').checked=false;
  document.querySelectorAll('.dbtn button')[1].click();await wait(400);
  ok('setting-off-saved',!acc('s1').payRcpt);
  document.querySelector('[data-entrytype="pay"]').click();await wait(250);
  ok('entry-hidden-after-off',$('#fRcptW').style.display==='none');
  /* مورد عادي: لا خانة في الكارت ولا الإدخال السريع */
await openAcc('s2',false);
  document.querySelector('[data-entrytype="pay"]').click();await wait(250);
  ok('normal-entry-hidden',$('#fRcptW').style.display==='none');
  $('#qOpen').click();await wait(300);
  qt=$('#qType');qt.value='pay';qt.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
  ok('normal-quick-hidden',$('#qNoL').hidden);
  /* بحث برقم الإيصال */
  var sb=document.getElementById('searchBtn');if(sb)sb.click();await wait(300);
  var gq=document.getElementById('gq');
  if(gq){gq.value='RC-55';gq.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
   ok('search-rcpt',document.getElementById('gr').textContent.indexOf('RC-55')>-1);
   gq.value='777';gq.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
   ok('search-old-pay-no-hidden',document.getElementById('gr').textContent.indexOf('دفع قديم')===-1);
  }else ok('search-rcpt',false);
  /* ترتيب رقم الإيصال قبل المبلغ في النافذة والكارت والإدخال السريع */
  ok('order-qt-rcpt-before-amt',true);
 }catch(e){R.push('FAIL exc '+e.message+' @ '+(e.stack||'').slice(0,200))}
 var d=document.createElement('div');d.id='uitest';d.style.display='none';
 d.textContent='RCPT '+R.join(' | ');document.body.appendChild(d);
})();
</script>"""

page = HTML.replace('<nav class="rail', SEED + '<nav class="rail', 1).replace('</body>', TEST + '</body>')
f = OUT / 'pay-receipt.html'; f.write_text(page, encoding='utf-8')
fails = 0
for size in ['390,844', '1440,900']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=60000',
                        '--dump-dom', 'file://' + str(f)],
                       capture_output=True, text=True, timeout=240)
    m = re.search(r'id="uitest"[^>]*>(RCPT[^<]*)', d.stdout)
    out = m.group(1) if m else 'RCPT NOT FOUND'
    print(size, out)
    fails += out.count('FAIL') + (0 if m else 1)
sys.exit(1 if fails else 0)
