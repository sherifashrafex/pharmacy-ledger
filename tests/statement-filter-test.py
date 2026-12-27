#!/usr/bin/env python3
"""اختبار فلتر كشف الحساب الكامل ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-statement-filter'
OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 window.__D=d;
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[{id:'s1',name:'مورد تجريبي',term:1,tx:[
  {id:'o1',ts:1,type:'open',no:'',date:d(60),amount:10000,note:''},
  {id:'i1',ts:2,type:'inv',no:'101',date:d(10),amount:1000,note:'فاتورة قديمة'},
  {id:'r1',ts:3,type:'ret',no:'51',date:d(9),amount:100,note:'مرتجع قديم'},
  {id:'p1',ts:4,type:'pay',no:'',date:d(8),amount:300,note:'دفع قديم'},
  {id:'i2',ts:5,type:'inv',no:'102',date:d(2),amount:500,note:'فاتورة الفترة'},
  {id:'r2',ts:6,type:'ret',no:'52',date:d(1),amount:50,note:'مرتجع الفترة'},
  {id:'p2',ts:7,type:'pay',no:'',date:d(0),amount:200,note:'دفع الفترة'}]}],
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
 function txt(){return document.getElementById('main').textContent}
 function setFilter(v){var f=$('#aFilter');f.value=v;f.dispatchEvent(new Event('change',{bubbles:true}))}
 await wait(800);
 try{
  var nav=document.querySelector('.railbtn[data-appnav="accs"]');
  if(nav&&nav.offsetParent){nav.click();await wait(250);var co=document.querySelector('[data-accpage="co"]');if(co)co.click()}
  else{var accs=document.querySelector('.bbtn[data-appnav="accs"]');if(accs)accs.click();await wait(250);
   var sheet=document.querySelector('[data-navsheet="co"]');if(sheet)sheet.click()}
  await wait(350);
  var row=document.querySelector('#hb tr[data-id="s1"]');ok('supplier-row',!!row);if(row)row.click();await wait(350);
  var opts=[].map.call(document.querySelectorAll('#aFilter option'),function(o){return o.value+':'+o.textContent});
  ok('four-options',opts.join('|')==='all:كل الحركات|inv:الفواتير فقط|ret:المرتجعات فقط|pay:الدفع فقط');
  var from=$('#from'),to=$('#to');from.value=window.__D(5);from.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);
  to=$('#to');to.value=window.__D(0);to.dispatchEvent(new Event('change',{bubbles:true}));await wait(250);

  var cases=[
   ['all','كشف حساب','10,850.00','500.00','50.00','200.00','كشف-حساب-'],
   ['inv','الفواتير','500.00','102','كشف-فواتير-'],
   ['ret','المرتجعات','50.00','52','كشف-مرتجعات-'],
   ['pay','الدفع','200.00','دفع الفترة','كشف-مدفوعات-']];
  window.__downloads=[];window.__pdfs=[];window.__prints=0;
  var anchorClick=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(this.download){window.__downloads.push({n:this.download,href:this.href});return}return anchorClick.call(this)};
  window.pharmacyPDF={save:function(n){window.__pdfs.push(n);return Promise.resolve({ok:true})}};
  window.print=function(){window.__prints++};
  for(var i=0;i<cases.length;i++){
   var c=cases[i];setFilter(c[0]);await wait(200);
   var t=txt(),pr=document.querySelector('.accountPrintTitle').textContent;
   var prn=document.querySelector('tbody.prn')?document.querySelector('tbody.prn').textContent:'';
   ok(c[0]+'-selected',$('#aFilter').value===c[0]);
   ok(c[0]+'-title-total',pr.indexOf(c[1])>-1&&t.indexOf(c[2])>-1);
   if(c[0]==='all')ok('all-period-totals',t.indexOf('10,600.00')>-1&&t.indexOf(c[3])>-1&&t.indexOf(c[4])>-1&&t.indexOf(c[5])>-1);
   else ok(c[0]+'-only-row',t.indexOf(c[3])>-1&&t.indexOf('فاتورة قديمة')===-1&&t.indexOf('مرتجع قديم')===-1&&t.indexOf('دفع قديم')===-1);
   document.querySelector('#aTools [data-act="pdf"]').click();await wait(100);
   ok(c[0]+'-pdf-name',window.__pdfs[window.__pdfs.length-1].indexOf(c[c.length-1])===0);
   var before=window.__prints;document.querySelector('#aTools [data-act="print"]').click();await wait(100);
   prn=document.querySelector('tbody.prn')?document.querySelector('tbody.prn').textContent:'';
   ok(c[0]+'-print-rows',prn.indexOf(c[0]==='all'?'فاتورة الفترة':c[3])>-1);
   ok(c[0]+'-print-call',window.__prints===before+1);
   document.querySelector('#aTools [data-act="xlsx"]').click();await wait(100);
   document.querySelector('#aTools [data-act="csv"]').click();await wait(150);
   var x=window.__downloads[window.__downloads.length-2],csv=window.__downloads[window.__downloads.length-1];
   ok(c[0]+'-export-names',x.n.indexOf('كشف-')===0&&csv.n.indexOf('كشف-')===0);
   var csvText=await (await fetch(csv.href)).text();
   ok(c[0]+'-export-total',csvText.indexOf(c[0]==='all'?'10850.00':c[2])>-1);
  }
  ok('export-file-kinds',window.__downloads.filter(function(x){return x.n.slice(-5)==='.xlsx'}).map(function(x){return x.n.split('-')[1]}).join('|')==='حساب|فواتير|مرتجعات|مدفوعات');
  /* تبويبان بس، والروابط القديمة للفواتير/المرتجعات تروح لفلتر كشف الحساب */
  var tabNames=[].map.call(document.querySelectorAll('#aTabs [data-tab]'),function(b){return b.dataset.tab+':'+b.textContent});
  ok('two-tabs-only',tabNames.join('|')==='st:كشف الحساب|mo:التقرير الشهري'&&!document.querySelector('[data-tab="docs"]'));
  document.querySelector('[data-tab="mo"]').click();await wait(200);
  ok('monthly-tab',txt().indexOf('التقرير الشهري')>-1||!!document.querySelector('[data-tab="mo"].on'));
  document.querySelector('[data-entrytype="inv"]').click();await wait(200);
  ok('old-invoice-link-filter',$('#aFilter').value==='inv'&&document.querySelector('[data-tab="st"].on')&&txt().indexOf('102')>-1);
  document.querySelector('[data-tab="mo"]').click();await wait(200);
  document.querySelector('[data-entrytype="ret"]').click();await wait(200);
  ok('old-return-link-filter',$('#aFilter').value==='ret'&&document.querySelector('[data-tab="st"].on')&&txt().indexOf('52')>-1);
  setFilter('pay');await wait(200);
  ok('statement-keeps-pay',$('#aFilter').value==='pay');
  /* الرجوع يحفظ اختيار كشف الحساب والفترة */
  setFilter('ret');await wait(200);
  var home=document.querySelector('.railbtn[data-appnav="home"]')||document.querySelector('.bbtn[data-appnav="home"]');
  if(home)home.click();await wait(350);
  var back=document.getElementById('backBtn');ok('back-enabled',!!back&&!back.disabled);
  if(back)back.click();await wait(350);
  ok('back-keeps-filter-period',!!$('#aFilter')&&$('#aFilter').value==='ret'&&$('#from').value===window.__D(5)&&$('#to').value===window.__D(0)&&txt().indexOf('50.00')>-1);
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
 }catch(e){R.push('FAIL exc '+e.message)}
 var f=$('#aFilter');if(f)f.scrollIntoView({block:'center'});await wait(150);
 var d=document.createElement('div');d.id='statementtest';d.style.display='none';d.textContent='STATEMENTTEST '+R.join(' | ');document.body.appendChild(d);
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
    m = re.search(r'id="statementtest"[^>]*>STATEMENTTEST ([^<]*)', dom.stdout)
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
print('statement-filter:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
