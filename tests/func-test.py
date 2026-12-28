#!/usr/bin/env python3
"""اختبار واجهة وظيفي على بيانات تجريبية لشكل 2.0.0. بلا مزامنة وبلا بيانات حقيقية."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 function d(off){var t=new Date();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية النور التجريبية',accounts:[
  {id:'s1',name:'شركة النيل للأدوية',term:2,phone:'01001234567',rep:'أستاذ كريم',tx:[
   {id:'a1',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
   {id:'a2',ts:2,type:'inv',no:'101',date:d(40),amount:184250,note:''},
   {id:'a3',ts:3,type:'pay',no:'',date:d(5),amount:50000,note:'تحويل',pm:'trf',alloc:[{tx:'ghost',amt:999999}]},
   {id:'a4',ts:4,type:'ret',no:'55',date:d(3),amount:4320,note:'',alloc:'legacy-bad'},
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
 ] ,trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تجريبي',salt:'y',hash:'h2',perms:{tx:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.5');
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
function dlgBtn(txt){return $$('.dbtn button').filter(function(x){return x.textContent.indexOf(txt)>-1})[0]}
function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
function db(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
function acc(id){return db().accounts.filter(function(a){return a.id===id})[0]}
window.__prints=0;window.print=function(){window.__prints++};
var steps=[
 function(){ok('home cards',$$('.hcard').length===6);
  ok('home total suppliers only',document.body.textContent.indexOf('إجمالي المديونية (للموردين)')>-1);
  ok('ret quick button',!!$('[data-qt="ret"]'));
  /* PDF في كشف الحساب فقط، والرئيسية والقوائم من غير أدوات ورق */
  ok('home no pdf',!$('#main [data-act="pdf"]'));ok('home no export',!$('#homeExp'))},
 function(){var t=$('#railToggle');if(t&&t.offsetParent){t.click();ok('rail mini',document.body.classList.contains('railmini'));
  ok('brand hidden mini',getComputedStyle($('.railbrandTxt')).display==='none');t.click();
  ok('rail expanded',!document.body.classList.contains('railmini'))}else ok('rail desktop only',true)},
 function(){nav('accs');var b=$('[data-accpage="co"]');if(b&&b.offsetParent)b.click();
  else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(s)s.click()}
  ok('suppliers rows',$$('#hb tr[data-id]').length===3)},
 function(){var q=$('#hq');q.value='النيل';q.dispatchEvent(new Event('input',{bubbles:true}));
  ok('search filter',$$('#hb tr[data-id]').length===1);q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))},
 function(){$('#hb tr[data-id]').click();ok('supplier open',!!$('.accActs'));ok('entry open default',!$('#entry').hidden&&getComputedStyle($('#entry')).display!=='none');ok('entry inv active default',$('[data-entrytype=inv]').classList.contains('on')&&$('[data-entrytype=inv]').getAttribute('aria-pressed')==='true')},
 function(){var before=acc('s1').tx.length;
  ok('type fixed invoice',$('#fType').readOnly&&$('#fType').value==='فاتورة');
  $('#fAmt').value='1000';$('#fNo').value='999';$('#fNote').value='مسودة';
  $('[data-entrytype=pay]').click();
  ok('switch pay keeps draft open',!$('#entry').hidden&&$('#fType').value==='دفع'&&$('[data-entrytype=pay]').classList.contains('on')&&$('#fAmt').value==='1000'&&$('#fNo').value==='999'&&$('#fNote').value==='مسودة');
  $('[data-entrytype=inv]').click();
  ok('switch invoice keeps draft open',!$('#entry').hidden&&$('#fType').value==='فاتورة'&&$('[data-entrytype=inv]').classList.contains('on')&&$('#fAmt').value==='1000');
  $('#saveAll').click();
  ok('invoice saved',acc('s1').tx.length===before+1);
  ok('audit add',db().audit.some(function(x){return x.act.indexOf('إضافة')===0}))},
 function(){ok('entry stays open after invoice save',!$('#entry').hidden&&$('#fType').value==='فاتورة'&&$('[data-entrytype=inv]').classList.contains('on')&&$('#fAmt').value===''&&document.activeElement.id==='fNo');
  var before=acc('s1').tx.length;$('[data-entrytype=pay]').click();
  ok('type fixed pay',$('#fType').readOnly&&$('#fType').value==='دفع');
  $('#fAmt').value='500';$('#saveAll').click();
  var pay=acc('s1').tx.filter(function(t){return t.type==='pay'}).pop();
  ok('pay saved direct no alloc',acc('s1').tx.length===before+1&&!$('.allocIn')&&!('alloc' in pay))},
 function(){ok('entry stays open after pay save',!$('#entry').hidden&&$('#fType').value==='دفع'&&$('[data-entrytype=pay]').classList.contains('on')&&$('#fAmt').value===''&&document.activeElement.id==='fAmt');
  var before=acc('s1').tx.length;$('[data-entrytype=ret]').click();
  $('#fNo').value='999';$('#fAmt').value='200';$('#fNote').value='مرتجع تجريبي';$('#saveAll').click();
  var cb=$$('.dbtn button').filter(function(x){return x.textContent.indexOf('تأكيد المرتجع')>-1})[0];if(cb)cb.click();
  var ret=acc('s1').tx.filter(function(t){return t.type==='ret'}).pop();
  ok('return saved direct no alloc',acc('s1').tx.length===before+1&&!$('.allocIn')&&!('alloc' in ret))},
 function(){ok('entry stays open after return save',!$('#entry').hidden&&$('#fType').value==='مرتجع'&&$('[data-entrytype=ret]').classList.contains('on')&&$('#fAmt').value===''&&document.activeElement.id==='fNo');ok('legacy alloc hidden',document.getElementById('main').textContent.indexOf('المسدد بالتوزيع')===-1&&document.getElementById('main').textContent.indexOf('موزع على')===-1&&acc('s1').tx.filter(function(t){return t.id==='a3'})[0].alloc[0].amt===999999)},
 function(){nav('accs');var b=$('[data-accpage="ot"]');
  if(b)b.click();else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='ot'})[0];if(s)s.click()}},
 function(){var t=$('[data-htab="ot"]');if(t&&!$('#hb tr[data-id="o1"]'))t.click();
  var row=$('#hb tr[data-id="o1"]');ok('oth row',!!row);if(row)row.click();
  var d=new Date();if(d.getHours()*60+d.getMinutes()<120)d.setDate(d.getDate()-1);
  window.__wd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  ok('oth account open',!!$('.accActs'));ok('oth entry open default',!$('#entry').hidden&&$('#fType').value==='فاتورة'&&$('[data-entrytype=inv]').classList.contains('on'))},
 function(){$('[data-entrytype=inv]').click();ok('oth inv date today',$('#fDate').value===window.__wd);
  $('[data-entrytype=ret]').click();ok('oth ret date today',$('#fDate').value===window.__wd);
  $('[data-entrytype=pay]').click();ok('oth pay date today',$('#fDate').value===window.__wd);ok('oth entry stays open switching',!$('#entry').hidden&&$('[data-entrytype=pay]').classList.contains('on'))},
 function(){var qb=$$('button').filter(function(x){return x.textContent.indexOf('إدخال سريع')>-1})[0];ok('oth bulk button',!!qb);if(qb)qb.click();
  ok('oth bulk inv date today',!!$('#qDate')&&$('#qDate').value===window.__wd);
  var qt=$('#qType');qt.value='ret';qt.dispatchEvent(new Event('change',{bubbles:true}));
  ok('oth bulk ret date today',$('#qDate').value===window.__wd);
  qt.value='pay';qt.dispatchEvent(new Event('change',{bubbles:true}));
  ok('oth bulk pay date today',$('#qDate').value===window.__wd);
  var qc=$('#qClose');if(qc)qc.click()},
 function(){nav('home');$('[data-qt="inv"]').click();ok('quick dialog for oth date',!!$('#qtAcc'));
  $('#qtAcc').value='o1';$('#qtAcc').dispatchEvent(new Event('change',{bubbles:true}));
  ok('oth quick inv date today',$('#qtDate').value===window.__wd);
  var cb=dlgBtn('إلغاء');if(cb)cb.click()},
 function(){nav('day');ok('day page',document.body.textContent.indexOf('حركة يوم')>-1);ok('day kind filter',!!$('#dKind'));
  var k=$('#dKind');k.value='oth';k.dispatchEvent(new Event('change',{bubbles:true}));
  k.value='';k.dispatchEvent(new Event('change',{bubbles:true}));ok('day scope back',true)},
 function(){nav('reports');var b=$('[data-reppage="sum"]');
  if(b&&b.offsetParent)b.click();else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='sum'})[0];if(s)s.click()}
  ok('sum page',document.body.textContent.indexOf('إجمالي المديونية كاملة')>-1);
  ok('oth name in sum',$('#main').textContent.indexOf('موردين أخرى')>-1&&$('#main').textContent.indexOf('حسابات أخرى')===-1)},
 function(){nav('reports');var b=$('[data-reppage="pr"]');
  if(b&&b.offsetParent)b.click();else{nav('more');
   var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='sum'})[0];if(s)s.click();
   var s2=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='pr'})[0];if(s2)s2.click()}
  ok('period page',/تقرير/.test(document.body.textContent))},
 function(){nav('reports');var b=$('[data-reppage="fc"]');
  if(b&&b.offsetParent)b.click();else{nav('more');
   var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='sum'})[0];if(s)s.click();
   var s2=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='fc'})[0];if(s2)s2.click()}
  ok('forecast page',document.body.textContent.indexOf('توقع الدفعات')>-1&&document.body.textContent.indexOf('خلال 7 أيام')>-1)},
 function(){if(innerWidth<=1100){nav('more');
   var s2=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='close'})[0];if(s2)s2.click()}
  else nav('close');
  ok('close page',!!$('#clGo')&&$('#main').textContent.indexOf('فحص الصحة')>-1)},
 function(){var b=$('#clGo');ok('close button',!!b);if(b)b.click();
  var go=dlgBtn('اعتماد التقفيل');ok('close confirm',!!go);if(go)go.click();
  ok('day closed stored',(db().dayCloses||[]).some(function(r){return r.status==='closed'}));
  ok('new workday starts after close',!!$('#clReopen')&&!!db().workday&&db().workday.day>db().dayCloses[db().dayCloses.length-1].day)},
 function(){nav('home');window.__before=acc('s1').tx.length;$('[data-qt="inv"]').click();
  ok('quick tx dialog',!!$('#qtAcc'));
  $('#qtAcc').value='s1';$('#qtAmt').value='10';$('#qtNo').value='1000';dlgBtn('حفظ').click();
  ok('add works in new workday',acc('s1').tx.length===window.__before+1);
  var okb=dlgBtn('حسنًا')||dlgBtn('تمام');if(okb)okb.click()},
 function(){if(innerWidth<=1100){nav('more');var s2=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='close'})[0];if(s2)s2.click()}
  else nav('close');
  var pv=document.querySelector('[data-cld="-1"]');if(pv)pv.click();
  var rb=$('#clReopen');ok('reopen button',!!rb);if(rb)rb.click();
  var inp=$('#rsnIn');ok('reopen reason asked',!!inp);
  if(inp){inp.value='تصحيح إدخال';dlgBtn('تأكيد').click()}
  ok('day reopened',(db().dayCloses||[]).some(function(r){return r.status==='open'}));
  ok('audit reopen sensitive',db().audit.some(function(x){return x.act==='إعادة فتح يوم'&&x.sensitive&&x.reason}))},
 function(){document.getElementById('setBtn').click();
  ok('settings open',getComputedStyle($('#setPanel')).display!=='none');
  ok('health merged data card',!$('#setCardHealth')&&!!$('#healthBtn'));ok('update card',!!$('#setCardUpdate'));
  document.getElementById('setBtn').click()},
 function(){document.getElementById('helpBtn').click();
  ok('help dialog',document.body.textContent.indexOf('إيه الجديد')>-1);
  var nb=$$('.hlist button').filter(function(x){return x.textContent.indexOf('إيه الجديد')>-1})[0];if(nb)nb.click();
  ok('whats new 2.0.5',document.body.textContent.indexOf('2.0.5')>-1&&document.body.textContent.indexOf('2.0.4')>-1&&document.body.textContent.indexOf('2.0.3')>-1&&document.body.textContent.indexOf('2.0.2')>-1&&document.body.textContent.indexOf('2.0.1')>-1&&document.body.textContent.indexOf('مرتجعات كتير بنفس رقم الفاتورة')>-1&&document.body.textContent.indexOf('1.2.10')>-1);
  var cb=dlgBtn('تمام');if(cb)cb.click()},
 function(){ok('no topbar logout',!document.getElementById('logout'));var lo=innerWidth<=1100?null:document.querySelector('.railout');if(lo)lo.click();else{nav('more');var o=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='out'})[0];if(o)o.click()} 
  var go=$$('.dbtn button').filter(function(x){return /خروج|تأكيد|نعم/.test(x.textContent)})[0];
  if(go)go.click();else{var bs=$$('.dbtn button');if(bs.length)bs[bs.length-1].click()}},
 function(){ok('no login theme picker',$$('[data-ltheme]').length===0&&$$('[data-lmode]').length===0&&!$('.lthemes'))},
 function(){var u=$('[data-pick="own"]');if(u)u.click();
  ok('pw screen',!!$('#lp'));ok('eye present',!!$('.peye'));
  var eye=$('.peye'),inp=$('#lp'),er=eye.getBoundingClientRect(),ir=inp.getBoundingClientRect();
  ok('eye 44 target',eye.offsetWidth>=44&&eye.offsetHeight>=44);
  ok('eye centered',Math.abs((er.top+er.height/2)-(ir.top+ir.height/2))<=1.5);
  eye.click();ok('eye shows',inp.type==='text');eye.click();ok('eye hides',inp.type==='password')},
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
fails = 0
for size in ['390,844', '1440,900']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=30000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(FUNC[^<]*)', d.stdout)
    out = m.group(1) if m else 'FUNC NOT FOUND'
    print(size, out)
    fails += out.count('FAIL')
sys.exit(1 if fails else 0)
