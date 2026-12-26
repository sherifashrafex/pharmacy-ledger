#!/usr/bin/env python3
"""الإدخال السريع حسب النوع: عدة فواتير/مرتجعات/دفعات، ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد تجريبي',term:1,tx:[{id:'a1',ts:1,type:'inv',no:'900',date:'2026-12-20',amount:100000,note:''}]},
  {id:'s2',name:'مستثنى تجريبي',invToday:true,tx:[{id:'b1',ts:1,type:'inv',no:'901',date:'2026-12-20',amount:100000,note:''}]},
  {id:'o1',name:'أخرى تجريبي',kind:'oth',tx:[{id:'e1',ts:1,type:'inv',no:'5',date:'2026-12-20',amount:100000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.5');
 window.__PHARMACY_TEST__=1;
})();
</script>"""
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
function db(){return JSON.parse(localStorage.getItem('ledger-accounts-v1'))}
function acc(id){return db().accounts.filter(function(a){return a.id===id})[0]}
function byNote(id,n){return acc(id).tx.filter(function(t){return t.note===n})[0]}
function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
function openAcc(id){var r=$('#hb tr[data-id="'+id+'"]');if(r)r.click()}
function wd(off){var d=new Date();if(d.getHours()*60+d.getMinutes()<120)d.setDate(d.getDate()-1);
 d.setDate(d.getDate()+(off||0));
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function rows(){return $$('#qb tr')}
function fill(i,amt,no,note,pm){var r=rows()[i];r.querySelector('.qa').value=amt;
 r.querySelector('.qn').value=no;r.querySelector('.qo').value=note;
 if(pm!==undefined&&r.querySelector('.qpm'))r.querySelector('.qpm').value=pm}
var steps=[
 function(){nav('accs');var b=$('[data-accpage="co"]');if(b&&b.offsetParent)b.click();
  else{var sh=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(sh)sh.click()}},
 function(){openAcc('s1');ok('acc open',!!$('#qOpen'));
  ok('button inv label',$('#qOpen').textContent.indexOf('عدة فواتير')>-1);
  ok('ui text not selectable',getComputedStyle(document.body).userSelect==='none'&&
   getComputedStyle($('#qOpen')).userSelect==='none'&&getComputedStyle($('h1')).userSelect==='none');
  ok('input and statement data selectable',getComputedStyle($('#fAmt')).userSelect==='text'&&
   getComputedStyle($('.tw td')).userSelect==='text')},
 function(){$('[data-entrytype=ret]').click();
  ok('button ret label',$('#qOpen').textContent.indexOf('عدة مرتجعات')>-1);
  $('#qOpen').click()},
 function(){ok('quick ret title',$('#qTitle').textContent.indexOf('عدة مرتجعات')>-1);
  ok('quick ret date yesterday',$('#qDate').value===wd(-1));
  ok('quick ret invoice no column shown',!$('#qNoL').hidden&&!rows()[0].querySelector('.qnw').hidden&&$('#qNoteL').textContent.indexOf('إجبارية')>-1);
  ok('quick ret pm hidden',$('#qPmL').hidden&&rows()[0].querySelector('.qpmw').hidden);
  fill(0,'10','900','مرتجع جماعي أ');fill(1,'20','900','مرتجع جماعي ب')},
 function(){$('#qSave').click();var cb=$$('.dbtn button').filter(function(x){return x.textContent.indexOf('تأكيد المرتجع')>-1})[0];ok('bulk ret confirm shown',!!cb);if(cb)cb.click()},
 function(){var a=byNote('s1','مرتجع جماعي أ'),b=byNote('s1','مرتجع جماعي ب');
  ok('ret same inv no saved no dup warn',!!a&&!!b&&a.type==='ret'&&b.type==='ret'&&a.no==='900'&&b.no==='900'&&a.date===wd(-1));
  ok('ret audit',db().audit.some(function(x){return x.act&&x.act.indexOf('إدخال سريع')>-1}))},
 function(){$('[data-entrytype=pay]').click();
  ok('button pay label',$('#qOpen').textContent.indexOf('عدة دفعات')>-1);
  $('#qOpen').click()},
 function(){ok('quick pay title',$('#qTitle').textContent.indexOf('عدة دفعات')>-1);
  ok('quick pay date today',$('#qDate').value===wd(0));
  ok('quick pay pm shown',!$('#qPmL').hidden&&!rows()[0].querySelector('.qpmw').hidden);
  fill(0,'30','','دفع جماعي كاش','');fill(1,'40','77','دفع جماعي تحويل','trf')},
 function(){$('#qSave').click()},
 function(){var a=byNote('s1','دفع جماعي كاش'),b=byNote('s1','دفع جماعي تحويل');
  ok('pay rows saved pm per row',!!a&&!!b&&a.type==='pay'&&!a.pm&&b.pm==='trf'&&b.no===''&&a.date===wd(0))},
 function(){$('[data-entrytype=inv]').click();$('#qOpen').click()},
 function(){ok('quick inv date yesterday',$('#qDate').value===wd(-1));
  fill(0,'50','900','فاتورة مكررة');$('#qSave').click()},
 function(){var dlg=document.body.textContent;
  ok('inv dup warned not saved',dlg.indexOf('مكررة')>-1&&!byNote('s1','فاتورة مكررة'));
  var c=$$('.dbtn button').filter(function(x){return x.textContent.indexOf('إلغاء')>-1})[0];if(c)c.click()},
 function(){var qt=$('#qType');qt.value='ret';qt.dispatchEvent(new Event('change',{bubbles:true}));
  ok('qtype change syncs card+date',$('#fType').value==='مرتجع'&&$('#qDate').value===wd(-1)&&
   $('#qOpen').textContent.indexOf('عدة مرتجعات')>-1);
  fill(0,'15','900','مرتجع بعد تبديل');
  $('[data-entrytype=pay]').click()},
 function(){ok('entry switch keeps quick draft',!!$('#quick')&&rows()[0].querySelector('.qa').value==='15'&&
   $('#qTitle').textContent.indexOf('عدة دفعات')>-1&&$('#qDate').value===wd(0));
  $('#qClose').click()},
 /* مستثنى: فاتورة النهاردة، مرتجع امبارح */
 function(){nav('accs');var b=$('[data-accpage="co"]');if(b&&b.offsetParent)b.click();
  else{var sh=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(sh)sh.click()}},
 function(){openAcc('s2');$('#qOpen').click()},
 function(){ok('exempt inv date today',$('#qDate').value===wd(0));
  var qt=$('#qType');qt.value='ret';qt.dispatchEvent(new Event('change',{bubbles:true}));
  ok('exempt ret date yesterday',$('#qDate').value===wd(-1));$('#qClose').click()},
 /* موردين أخرى: الكل النهاردة */
 function(){nav('accs');var b=$('[data-accpage="ot"]');if(b&&b.offsetParent)b.click();
  else{var sh=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='ot'})[0];if(sh)sh.click()}},
 function(){var t=$('[data-htab="ot"]');if(t&&!$('#hb tr[data-id="o1"]'))t.click()},
 function(){openAcc('o1');$('[data-entrytype=ret]').click();$('#qOpen').click()},
 function(){ok('oth ret date today',$('#qDate').value===wd(0)&&
   $('#qTitle').textContent.indexOf('عدة مرتجعات')>-1);
  fill(0,'25','5','مرتجع أخرى جماعي');$('#qSave').click();var cb=$$('.dbtn button').filter(function(x){return x.textContent.indexOf('تأكيد المرتجع')>-1})[0];if(cb)cb.click()},
 function(){var a=byNote('o1','مرتجع أخرى جماعي');
  ok('oth ret saved today',!!a&&a.type==='ret'&&a.date===wd(0))}
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='QUICKTYPE '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,400)}
setTimeout(next,700);
"""
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
page = html.replace('<nav class="rail', SEED + '<nav class="rail', 1)
page = page.replace('</body>', '<script>' + JS + '</script></body>')
f = ROOT / 'shots/quick-type.html'
f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
fails = 0
for size in ['390,844', '1024,768']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=30000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(QUICKTYPE[^<]*)', d.stdout)
    out = m.group(1) if m else 'QUICKTYPE NOT FOUND'
    print(size, out)
    fails += out.count('FAIL') + (0 if m else 1)
sys.exit(1 if fails else 0)
