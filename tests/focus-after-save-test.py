#!/usr/bin/env python3
"""تركيز الخانة الأولى بعد الحفظ: فاتورة/مرتجع رقم الفاتورة، دفع إيصال لو ظاهر وإلا المبلغ.
بيانات تجريبية، بلا مزامنة وبلا بيانات حقيقية. موبايل وكمبيوتر."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 function d(off){var t=new Date();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد بالإيصال',term:2,payRcpt:true,tx:[
   {id:'a1',ts:1,type:'inv',no:'101',date:d(10),amount:100000,note:''}]},
  {id:'s2',name:'مورد من غير إيصال',term:2,tx:[
   {id:'b1',ts:1,type:'inv',no:'77',date:d(10),amount:100000,note:''}]}
 ],trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','9.9.9');
 window.__PHARMACY_TEST__=1;
})();
</script>"""
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n+'['+(document.activeElement&&(document.activeElement.id||document.activeElement.className)||'none')+']')}
function $(s){return document.querySelector(s)}function $$(s){return [].slice.call(document.querySelectorAll(s))}
function dlgBtn(txt){return $$('.dbtn button').filter(function(x){return x.textContent.indexOf(txt)>-1})[0]}
function nav(k){var b=$('.railbtn[data-appnav="'+k+'"]');if(!b||!b.offsetParent)b=$('.bbtn[data-appnav="'+k+'"]');if(b)b.click()}
function openAcc(id){nav('accs');var b=$('[data-accpage="co"]');if(b&&b.offsetParent)b.click();
 else{var s=$$('[data-navsheet]').filter(function(x){return x.dataset.navsheet==='co'})[0];if(s)s.click()}
 var row=$('#hb tr[data-id="'+id+'"]');if(row)row.click()}
function act(){return document.activeElement&&document.activeElement.id}
var steps=[
 function(){openAcc('s1');ok('supplier open entry',!!$('#entry'))},
 function(){$('#fNo').value='201';$('#fAmt').value='100';$('#saveAll').click()},
 function(){ok('after inv save focus invoice no',act()==='fNo'&&$('#fNo').value==='');
  $('#fNo').value='202';$('#fAmt').value='110';$('#saveAll').click()},
 function(){ok('after 2nd inv save focus invoice no',act()==='fNo');
  $('[data-entrytype=ret]').click()},
 function(){ok('switch ret focus invoice no',act()==='fNo');
  $('#fNo').value='201';$('#fAmt').value='50';$('#fNote').value='مرتجع تجريبي';$('#saveAll').click();
  var cb=dlgBtn('تأكيد المرتجع');if(cb)cb.click()},
 function(){ok('after ret save focus invoice no',act()==='fNo');
  $('[data-entrytype=pay]').click()},
 function(){ok('switch pay rcpt focus receipt',act()==='fRcpt'&&getComputedStyle($('#fRcptW')).display!=='none');
  $('#fRcpt').value='RC-1';$('#fAmt').value='200';$('#saveAll').click()},
 function(){ok('after pay rcpt save focus receipt',act()==='fRcpt'&&$('#fRcpt').value==='');
  openAcc('s2')},
 function(){$('[data-entrytype=pay]').click()},
 function(){ok('switch pay no rcpt focus amount',act()==='fAmt'&&getComputedStyle($('#fRcptW')).display==='none');
  $('#fAmt').value='300';$('#saveAll').click()},
 function(){ok('after pay no rcpt save focus amount',act()==='fAmt');
  openAcc('s1')},
 function(){$('[data-entrytype=inv]').click();$('#qOpen').click()},
 function(){ok('bulk inv open focus first no',document.activeElement===document.querySelector('#qb .qn'));
  var r=document.querySelectorAll('#qb tr')[0];r.querySelector('.qn').value='301';r.querySelector('.qa').value='120';
  $('#qSave').click()},
 function(){ok('after bulk inv save focus invoice no',act()==='fNo');
  $('[data-entrytype=pay]').click();$('#qOpen').click()},
 function(){ok('bulk pay rcpt open focus first receipt',document.activeElement===document.querySelector('#qb .qn'));
  var r=document.querySelectorAll('#qb tr')[0];r.querySelector('.qn').value='RC-2';r.querySelector('.qa').value='130';
  $('#qSave').click()},
 function(){ok('after bulk pay save focus receipt',act()==='fRcpt');
  $('[data-entrytype=ret]').click();$('#qOpen').click()},
 function(){var r=document.querySelectorAll('#qb tr')[0];r.querySelector('.qn').value='301';r.querySelector('.qa').value='40';r.querySelector('.qo').value='مرتجع سريع';
  $('#qSave').click();var cb=dlgBtn('تأكيد المرتجع');if(cb)cb.click()},
 function(){ok('after bulk ret save focus invoice no',act()==='fNo');
  nav('home');$('[data-qt="inv"]').click()},
 function(){ok('dialog inv open focus account',act()==='qtAcc');
  $('#qtAcc').value='s1';$('#qtAcc').dispatchEvent(new Event('change',{bubbles:true}));
  ok('dialog inv select acc focus invoice no',act()==='qtNo');
  $('#qtNo').value='401';$('#qtAmt').value='140';dlgBtn('حفظ').click()},
 function(){nav('home');$('[data-qt="inv"]').click()},
 function(){ok('dialog inv reopen focus account',act()==='qtAcc');
  $('#qtAcc').value='s1';$('#qtAcc').dispatchEvent(new Event('change',{bubbles:true}));
  ok('dialog inv reopen select focus invoice no',act()==='qtNo');
  var cb=dlgBtn('إلغاء');if(cb)cb.click();$('[data-qt="pay"]').click()},
 function(){$('#qtAcc').value='s1';$('#qtAcc').dispatchEvent(new Event('change',{bubbles:true}));
  ok('dialog pay rcpt focus receipt',act()==='qtRcpt');
  $('#qtDate').focus();$('#qtDate').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  ok('dialog pay enter date to receipt',act()==='qtRcpt');
  $('#qtRcpt').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  ok('dialog pay enter receipt to amount',act()==='qtAmt');
  var cb=dlgBtn('إلغاء');if(cb)cb.click();$('[data-qt="ret"]').click()},
 function(){$('#qtAcc').value='s1';$('#qtAcc').dispatchEvent(new Event('change',{bubbles:true}));
  ok('dialog ret focus invoice no',act()==='qtNo');
  var cb=dlgBtn('إلغاء');if(cb)cb.click()}
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='FOCUS '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,320)}
setTimeout(next,600);
"""
page = html.replace('<nav class="rail', SEED + '<nav class="rail', 1)
page = page.replace('</body>', '<script>' + JS + '</script></body>')
outdir = ROOT / 'shots'; outdir.mkdir(exist_ok=True)
f = outdir / 'focus-after-save.html'; f.write_text(page, encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
fails = 0
for size in ['390,844', '1440,900']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                        '--window-size=' + size, '--virtual-time-budget=30000',
                        '--dump-dom', 'file://' + str(f)], capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(FOCUS[^<]*)', d.stdout)
    out = m.group(1) if m else 'FOCUS NOT FOUND'
    print(size, out)
    fails += out.count('FAIL')
sys.exit(1 if fails else 0)
