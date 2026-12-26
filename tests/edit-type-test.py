#!/usr/bin/env python3
"""تغيير نوع الحركة أثناء التعديل وتظبيط التاريخ، ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 function d(off){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 window.__today=d(0);window.__yesterday=d(1);
 var db={sel:'s1',grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد عادي',term:2,tx:[
   {id:'op',ts:1,type:'open',no:'',date:d(60),amount:50000,note:''},
   {id:'old',ts:2,type:'inv',no:'50',date:d(40),amount:1000,note:'قديمة'},
   {id:'i1',ts:3,type:'inv',no:'101',date:d(1),amount:2000,note:'قابلة للتعديل'},
   {id:'i2',ts:4,type:'inv',no:'999',date:d(1),amount:3000,note:''},
   {id:'r1',ts:5,type:'ret',no:'101',date:d(1),amount:100,note:'مرتجع بنفس رقم الفاتورة'}]},
  {id:'s3',name:'مورد مستثنى',invToday:true,term:1,tx:[
   {id:'ei',ts:1,type:'inv',no:'9',date:d(0),amount:900,note:''}]},
  {id:'o1',name:'مستلزمات',kind:'oth',tx:[
   {id:'oop',ts:0,type:'open',no:'',date:d(10),amount:5000,note:''},
   {id:'oi',ts:1,type:'inv',no:'7',date:d(0),amount:700,note:''},
   {id:'oi2',ts:2,type:'inv',no:'8',date:d(0),amount:800,note:''}]}
 ],trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[{id:'emp1',user:'emp',name:'موظف تعديل فقط',salt:'y',hash:'h2',perms:{edit:1}}]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify(%SESSION%));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.5');
 window.__EMP=%EMP%;
 window.__PHARMACY_TEST__=1;
})();
</script>"""
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
function dlgBtn(txt){return $$('.dbtn button').filter(function(x){return x.textContent.indexOf(txt)>-1})[0]}
function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
function db(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
function tx(aid,id){return db().accounts.filter(function(a){return a.id===aid})[0].tx.filter(function(t){return t.id===id})[0]}
function edit(id){$('[data-edit="'+id+'"]').click()}
function openSup(id){nav('accs');var b=$('[data-accpage="co"]');
 if(b&&b.offsetParent)b.click();else{var sh=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(sh)sh.click()}
 var row=$('#hb tr[data-id="'+id+'"]');if(row)row.click()}
var steps=window.__EMP?[
 function(){openSup('s1')},
 function(){ok('emp entry hidden without tx',getComputedStyle($('#entry')).display==='none');
  edit('i1');ok('emp edit entry visible',getComputedStyle($('#entry')).display!=='none'&&$('#fType').value==='فاتورة')},
 function(){$('[data-entrytype=pay]').click();
  ok('emp edit-only can switch type',$('#fType').value==='دفع'&&$('#fDate').value===window.__today&&$('#entry').classList.contains('editing'));
  $('#saveAll').click();ok('emp type change saved',tx('s1','i1').type==='pay'&&tx('s1','i1').date===window.__today);
  ok('emp entry hidden after edit save',getComputedStyle($('#entry')).display==='none')}
]:[
 function(){openSup('s1')},
 function(){ok('entry open invoice',!$('#entry').hidden&&$('#fType').value==='فاتورة');edit('i1');
  ok('editing invoice',$('#entry').classList.contains('editing')&&$('#fAmt').value==='2000')},
 function(){$('[data-entrytype=pay]').click();
  ok('edit inv to pay date today',$('#fType').value==='دفع'&&$('#fDate').value===window.__today&&$('[data-entrytype=pay]').classList.contains('on'));
  ok('edit switch preserves fields',$('#fAmt').value==='2000'&&$('#fNo').value==='101'&&$('#fNote').value==='قابلة للتعديل'&&$('#entry').classList.contains('editing'));
  $('#fDate').value=window.__yesterday;
  $('[data-entrytype=ret]').click();
  ok('edit pay to ret date yesterday',$('#fType').value==='مرتجع'&&$('#fDate').value===window.__yesterday);
  $('[data-entrytype=inv]').click();
  ok('edit ret to inv date yesterday',$('#fType').value==='فاتورة'&&$('#fDate').value===window.__yesterday);
  $('#fDate').value=window.__today;$('#saveAll').click();
  ok('manual date after auto kept',tx('s1','i1').type==='inv'&&tx('s1','i1').date===window.__today)},
 function(){edit('i1');$('[data-entrytype=pay]').click();$('#saveAll').click();
  var a=db().audit.filter(function(x){return x.txid==='i1'}).pop();
  ok('inv changed to pay saved',tx('s1','i1').type==='pay'&&tx('s1','i1').date===window.__today);
  ok('audit before after type',a&&a.before.type==='inv'&&a.after.type==='pay');
  ok('entry open pay after edit save',!$('#entry').hidden&&$('#fType').value==='دفع')},
 function(){edit('i1');$('[data-entrytype=ret]').click();$('#fNo').value='999';$('#saveAll').click();var cb=dlgBtn('تأكيد المرتجع');if(cb)cb.click();
  ok('pay changed to ret saved',tx('s1','i1').type==='ret'&&tx('s1','i1').date===window.__yesterday)},
 function(){edit('i1');$('[data-entrytype=inv]').click();$('#fNo').value='999';$('#saveAll').click();
  ok('ret to inv duplicate warns',document.body.textContent.indexOf('رقم الفاتورة 999 موجود')>-1);
  var back=dlgBtn('رجوع');if(back)back.click()},
 function(){$('#fNo').value='101';$('#saveAll').click();
  ok('ret changed to inv saved',tx('s1','i1').type==='inv'&&tx('s1','i1').no==='101')},
 function(){edit('r1');$('[data-entrytype=ret]').click();$('#saveAll').click();var cb=dlgBtn('تأكيد المرتجع');if(cb)cb.click();
  ok('return same invoice number no warning',tx('s1','r1').type==='ret'&&!dlgBtn('حفظ رغم ذلك'))},
 function(){edit('old');$('[data-entrytype=pay]').click();
  ok('old inv to pay date today',$('#fDate').value===window.__today);$('#saveAll').click();
  ok('old type change asks reason',!!$('#rsnIn'));
  if($('#rsnIn')){$('#rsnIn').value='كانت دفع واتسجلت فاتورة';dlgBtn('تأكيد').click()}},
 function(){var a=db().audit.filter(function(x){return x.txid==='old'}).pop();
  ok('old type change saved sensitive',tx('s1','old').type==='pay'&&tx('s1','old').date===window.__today&&a&&a.sensitive&&a.reason.indexOf('دفع')>-1&&a.before.type==='inv'&&a.after.type==='pay')},
 function(){edit('op');
  ok('open balance type buttons hidden',getComputedStyle($('.accActs')).display==='none'&&$('#fType').value==='رصيد سابق');
  $('[data-entrytype=pay]').click();
  ok('open balance type fixed',$('#fType').value==='رصيد سابق'&&tx('s1','op').type==='open');
  var c=$('[data-cancel]');if(c)c.click()},
 function(){nav('accs');var b=$('[data-accpage="ot"]');
  if(b&&b.offsetParent)b.click();else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='ot'})[0];if(s)s.click()}},
 function(){var row=$('#hb tr[data-id="o1"]');ok('oth row',!!row);if(row)row.click();
  ok('oth entry open',!$('#entry').hidden&&$('#fType').value==='فاتورة')},
 function(){edit('oi');$('[data-entrytype=ret]').click();
  ok('oth inv to ret date today',$('#fDate').value===window.__today);
  $('[data-entrytype=pay]').click();
  ok('oth ret to pay date today',$('#fDate').value===window.__today);
  $('[data-entrytype=inv]').click();
  ok('oth pay to inv date today',$('#fDate').value===window.__today);
  $('[data-entrytype=ret]').click();$('#fNo').value='8';$('#fNote').value='مرتجع أخرى';$('#saveAll').click();var cb=dlgBtn('تأكيد المرتجع');if(cb)cb.click();
  ok('oth type change saved',tx('o1','oi').type==='ret'&&tx('o1','oi').date===window.__today)},
 function(){nav('accs');var b=$('[data-accpage="co"]');
  if(b&&b.offsetParent)b.click();else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(s)s.click()}},
 function(){var row=$('#hb tr[data-id="s3"]');ok('exempt row',!!row);if(row)row.click();
  ok('exempt entry inv today',!$('#entry').hidden&&$('#fDate').value===window.__today)},
 function(){edit('ei');$('[data-entrytype=ret]').click();
  ok('exempt inv to ret yesterday',$('#fDate').value===window.__yesterday);
  $('[data-entrytype=pay]').click();
  ok('exempt ret to pay today',$('#fDate').value===window.__today);
  $('[data-entrytype=inv]').click();
  ok('exempt pay to inv today',$('#fDate').value===window.__today);
  var c=$('[data-cancel]');if(c)c.click();
  ok('exempt cancel keeps original',tx('s3','ei').type==='inv'&&tx('s3','ei').date===window.__today)}
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='EDITTYPE '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,350)}
setTimeout(next,600);
"""
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
fails = 0
for emp in [False, True]:
    seed = SEED.replace('%SESSION%', "{u:'emp',h:'h2'}" if emp else "{u:'test',h:'h'}").replace('%EMP%', 'true' if emp else 'false')
    page = html.replace('<nav class="rail', seed + '<nav class="rail', 1)
    page = page.replace('</body>', '<script>' + JS + '</script></body>')
    f = ROOT / ('shots/edit-type-emp.html' if emp else 'shots/edit-type.html')
    f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
    for size in ['390,844', '1440,900']:
        d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                            '--window-size=' + size, '--virtual-time-budget=30000',
                            '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
        m = re.search(r'id="uitest">(EDITTYPE[^<]*)', d.stdout)
        out = m.group(1) if m else 'EDITTYPE NOT FOUND'
        print(('emp ' if emp else 'mgr ') + size, out)
        fails += out.count('FAIL')
sys.exit(1 if fails else 0)
