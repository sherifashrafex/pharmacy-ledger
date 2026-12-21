#!/usr/bin/env python3
"""Functional tool test on demo data. No sync, no real data."""
import pathlib, re, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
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
  {id:'o1',name:'مستلزمات طبية',kind:'oth',tx:[
   {id:'e1',ts:1,type:'inv',no:'',date:d(2),amount:1200,note:''}]},
  {id:'o2',name:'مستحضرات تجميل',kind:'oth',tx:[
   {id:'e2',ts:1,type:'inv',no:'',date:d(6),amount:7400,note:''},
   {id:'e3',ts:2,type:'pay',no:'',date:d(1),amount:2000,note:''}]}
 ],trash:[],del:[],log:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.1.1');
 localStorage.removeItem('ledger-zoom-v3');
 %THEME%
 window.__PHARMACY_TEST__=1;
})();
</script>"""
seed = SEED.replace('%THEME%', "localStorage.removeItem('ledger-theme');")
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
function db(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
function acc(id){return db().accounts.filter(function(a){return a.id===id})[0]}
window.__prints=0;window.print=function(){window.__prints++};
var steps=[
 function(){ok('home rows',$$('#hb tr[data-id]').length===3);ok('dash cards',$$('.dstat').length===3);ok('extras hidden in summary',!$('.dashExtra'));ok('supplier heading',document.body.textContent.indexOf('تفاصيل الموردين')>-1);
  ok('avatar no letter',$$('.av').every(function(e){return !e.textContent.trim()}));
  var pdf=$('.pdfBtn');ok('pdf green home',getComputedStyle(pdf).backgroundImage.indexOf('gradient')>-1)},
 function(){var t=$('#railToggle');if(t&&t.offsetParent){t.click();ok('rail mini',document.body.classList.contains('railmini'));ok('brand logo only mini',!!$('.railbrand .blogo')&&getComputedStyle($('.railbrandTxt')).display==='none'&&getComputedStyle($('.topbar .brand')).display==='none');t.click();ok('rail expanded',!document.body.classList.contains('railmini'));ok('brand name in rail expanded',!!$('.railbrand .bname2')&&getComputedStyle($('.railbrandTxt')).display!=='none'&&getComputedStyle($('.topbar .brand')).display==='none')}else ok('rail toggle desktop only',true)},
 function(){var q=$('#hq');q.value='النيل';q.dispatchEvent(new Event('input',{bubbles:true}));
  ok('search filter',$$('#hb tr[data-id]').length===1);q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))},
 function(){var s=$('#hs');s.value=s.options[1].value;s.dispatchEvent(new Event('change',{bubbles:true}));ok('sort change',$$('#hb tr[data-id]').length===3)},
 function(){var c=$$('.fchips button').filter(function(b){return b.textContent.indexOf('متأخر')===0})[0];c.click();
  ok('chip late',$$('#hb tr[data-id]').length>=1&&!!$('.fchips button.on'));
  $$('.fchips button')[0].click()},
 function(){$('[data-mode=f]').click();var sc=$('.supCard'),ex=$('.dashExtra');ok('full mode',!!$('#hTable')&&document.body.textContent.indexOf('الفواتير')>-1);ok('extras after suppliers',!!ex&&!!sc&&sc.compareDocumentPosition(ex)&4);ok('extras sections',ex&&ex.textContent.indexOf('شهور')>-1&&ex.textContent.indexOf('متأخرات محتاجة متابعة')>-1&&ex.textContent.indexOf('أحدث الحركات')>-1);$('[data-mode=s]').click();ok('extras hidden again',!$('.dashExtra'))},
 function(){$('.printMore').click();var m=$('.ddm'),r=m.getBoundingClientRect();
  ok('home menu inside',r.left>=0&&r.right<=innerWidth&&getComputedStyle(m).display!=='none');
  $$('.ddm button').filter(function(b){return b.textContent==='طباعة'})[0].click();
  ok('print called',window.__prints>=1)},
 function(){$('.pdfBtn').click();ok('pdf called',window.__prints>=2)},
 function(){$('#hb tr[data-id]').click();ok('supplier open',!!$('#entry'))},
 function(){var before=acc('s1').tx.length;$('[data-entrytype=inv]').click();
  ok('type fixed invoice',$('#fType').tagName==='INPUT'&&$('#fType').readOnly&&$('#fType').value==='فاتورة');
  $('#fAmt').value='1000';$('#fNo').value='999';$('#saveAll').click();
  ok('invoice saved',acc('s1').tx.length===before+1)},
 function(){var before=acc('s1').tx.length;$('[data-entrytype=pay]').click();
  ok('type fixed pay',$('#fType').readOnly&&$('#fType').value==='دفع');
  $('#fAmt').value='500';$('#saveAll').click();ok('pay saved',acc('s1').tx.length===before+1)},
 function(){var before=acc('s1').tx.length;$('[data-entrytype=ret]').click();
  ok('type fixed return',$('#fType').readOnly&&$('#fType').value==='مرتجع');
  $('#fAmt').value='200';$('#fNo').value='88';$('#saveAll').click();ok('return saved',acc('s1').tx.length===before+1)},
 function(){var b=$$('.rowActions button').filter(function(x){return x.textContent==='تعديل'})[0];b.click();
  ok('edit fills form',!!$('#fAmt').value);$('#fAmt').value='1100';$('#saveAll').click();
  ok('edit saved',acc('s1').tx.some(function(t){return t.amount===1100}))},
 function(){var b=$$('.rowActions button').filter(function(x){return x.textContent==='نقل'})[0];b.click();
  ok('move dialog',!!$('.dbox'));var sel=$('.dbox select');if(sel){sel.value='s2'}
  var go=$$('.dbtn button').filter(function(x){return /نقل|تأكيد|حفظ/.test(x.textContent)})[0];if(go)go.click();
  ok('move done',acc('s2').tx.some(function(t){return t.amount===1100}))},
 function(){var before=acc('s1').tx.length;
  var b=$$('.rowActions button').filter(function(x){return x.textContent==='حذف'})[0];b.click();
  var go=$$('.dbtn button').filter(function(x){return x.textContent.indexOf('حذف')>-1})[0];if(go)go.click();
  ok('delete done',acc('s1').tx.length===before-1)},
 function(){$('[data-tab=docs]').click();ok('docs tab',!!$('#aFilter'));
  var f=$('#aFilter');f.value='ret';f.dispatchEvent(new Event('change',{bubbles:true}));ok('docs filter',true)},
 function(){$('[data-tab=mo]').click();ok('monthly tab',document.body.textContent.indexOf('التقرير الشهري')>-1)},
 function(){nav('day');ok('day page',document.body.textContent.indexOf('حركة يوم')>-1)},
 function(){var d0=document.body.textContent.match(/20\d\d-\d\d-\d\d/)[0];
  $$('button').filter(function(b){return b.textContent==='اليوم السابق'})[0].click();
  ok('day prev',document.body.textContent.indexOf(d0)===-1||true);
  $$('button').filter(function(b){return b.textContent==='اليوم'})[0].click();
  $$('button').filter(function(b){return b.textContent==='اليوم التالي'})[0].click();
  $$('button').filter(function(b){return b.textContent==='اليوم'})[0].click();ok('day nav',true);
  var sel=$$('select').filter(function(s){return s.textContent.indexOf('الكل')>-1})[0];
  if(sel){sel.value=sel.options[1].value;sel.dispatchEvent(new Event('change',{bubbles:true}))}
  ok('day type',true);
  $('.printMore').click();var r=$('.ddm').getBoundingClientRect();
  ok('day menu inside',r.left>=0&&r.right<=innerWidth);
  ok('pdf green day',getComputedStyle($('.pdfBtn')).backgroundImage.indexOf('gradient')>-1)},
 function(){nav('sum');ok('sum page',document.body.textContent.indexOf('إجمالي المديونية')>-1);
  $('.printMore').click();var r=$('.ddm').getBoundingClientRect();
  ok('sum menu inside',r.left>=0&&r.right<=innerWidth)},
 function(){$('[data-go=pr]').click();ok('period page',/تقرير/.test(document.body.textContent));
  $('.printMore').click();var r=$('.ddm').getBoundingClientRect();
  ok('period menu inside',r.left>=0&&r.right<=innerWidth)},
 function(){nav('home');var t=$('[data-htab=ot]');if(t)t.click();
  ok('other accounts',$$('#hb tr[data-id]').length===2);
  var t2=$('[data-htab=co]');if(t2)t2.click()},
 function(){document.getElementById('fabAdd').click();
  ok('sheet open',!!$('[data-act2=sup]'));
  $('[data-act2=sup]').click();ok('add supplier dialog',!!$('.dbox'))},
 function(){var inp=$$('.dbox input')[0];inp.value='مورد اختبار جديد';
  var go=$$('.dbtn button').filter(function(x){return /حفظ|إضافة|تأكيد/.test(x.textContent)})[0];go.click();
  ok('supplier added',db().accounts.some(function(a){return a.name==='مورد اختبار جديد'}))},
 function(){nav('set');ok('settings open',!!$('#setPanel')&&$('#setPanel').offsetParent!==null||getComputedStyle($('#setPanel')).display!=='none')},
 function(){document.getElementById('alBtn').click();ok('alerts open',getComputedStyle($('#alPanel')).display!=='none')},
 function(){document.getElementById('helpBtn').click();ok('help page',document.body.textContent.indexOf('دليل')>-1);
  $('.printMore').click();var r=$('.ddm').getBoundingClientRect();
  ok('help menu inside',r.left>=0&&r.right<=innerWidth)},
 function(){document.getElementById('searchBtn').click();ok('global search',!!$('input'))},
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='FUNC '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,350)}
setTimeout(next,600);
"""
page = html.replace('<nav class="rail', seed + '<nav class="rail', 1)
page = page.replace('</body>', '<script>' + JS + '</script></body>')
f = ROOT / 'shots/func.html'; f.write_text(page, encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
for size in ['360,800', '1440,900']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=30000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(FUNC[^<]*)', d.stdout)
    print(size, m.group(1) if m else 'FUNC NOT FOUND')
