#!/usr/bin/env python3
"""اختبار الدفعة الثانية: تقفيل وتقارير وتصدير وواتساب وإشعارات، ببيانات تجريبية."""
import pathlib, re, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-batch2'; OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 var cfg=window.__B2_CFG__||{};
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var accounts,settings={dayStart:'02:00',dayEntryCheck:'00:00'};
 if(cfg.scenario==='oth'){
  var now=new Date(),start=new Date(now.getTime()+2*3600000),chk=new Date(now.getTime()-3600000);
  function hm(x){return String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0')}
  settings={dayStart:hm(start),dayEntryCheck:hm(chk)};
  var wd0=new Date(now);if(now.getHours()*60+now.getMinutes()<start.getHours()*60+start.getMinutes())wd0.setDate(wd0.getDate()-1);var t0=wd0.getFullYear()+'-'+String(wd0.getMonth()+1).padStart(2,'0')+'-'+String(wd0.getDate()).padStart(2,'0');
  accounts=[{id:'c1',name:'مستلزمات فقط',kind:'oth',tx:[
   {id:'i1',ts:1,type:'inv',no:'1',date:t0,amount:300,note:''},
   {id:'p1',ts:2,type:'pay',no:'',date:t0,amount:100,note:''}]}];
 }else{
  accounts=[
   {id:'a1',name:'مورد ألف',term:1,phone:'01000000000',tx:[
    {id:'o1',ts:1,type:'open',no:'',date:d(0),amount:1000,note:'رصيد سابق اليوم'},
    {id:'i1',ts:2,type:'inv',no:'101',date:d(1),amount:500,note:''},
    {id:'p1',ts:3,type:'pay',no:'',date:d(0),amount:200,note:''},
    {id:'i2',ts:4,type:'inv',no:'102',date:d(0),amount:700,note:'تنتمي لليوم التالي'},
    {id:'r1',ts:5,type:'ret',no:'51',date:d(0),amount:100,note:'ينتمي لليوم التالي'}]},
   {id:'b1',name:'مورد باء',term:1,tx:[
    {id:'p2',ts:1,type:'pay',no:'',date:d(5),amount:500,note:'دفع فقط'}]},
   {id:'c1',name:'مستلزمات أخرى',kind:'oth',tx:[
    {id:'i3',ts:1,type:'inv',no:'301',date:d(0),amount:300,note:''},
    {id:'p3',ts:2,type:'pay',no:'',date:d(0),amount:100,note:''}]}];
 }
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',settings:settings,accounts:accounts,trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','1.2.10');
 localStorage.setItem('ledger-theme',cfg.theme||'light');document.documentElement.setAttribute('data-theme',cfg.theme||'light');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
 window.__DL__=[];
 var oc=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){
  if(this.download){window.__DL__.push({name:this.download,href:this.href});return}
  return oc.call(this)};
})();
</script>"""

TEST = r"""<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function txt(){return document.getElementById('main').textContent}
 function nav(key){var b=document.querySelector('[data-appnav="'+key+'"]');if(b)b.click()}
 await wait(800);
 try{
  var cfg=window.__B2_CFG__||{};
  if(cfg.scenario==='close'){
   nav('close');await wait(400);var t=txt();
   /* قبل -500 + صافي الموردين 300 = بعد -200، تسوية 1600، رئيسية 1400، أخرى صافي 200 */
   ok('equation',t.indexOf('-500.00')>-1&&t.indexOf('-200.00')>-1&&t.indexOf('1,600.00')>-1&&t.indexOf('1,400.00')>-1);
   ok('settlement-items',t.indexOf('بنود تسوية مع الرئيسية')>-1&&t.indexOf('رصيد سابق بتاريخ اليوم')>-1&&t.indexOf('700.00')>-1);
   ok('net-note-separated',t.indexOf('موردين أخرى صافيها 200.00')>-1&&t.indexOf('مديونية الموردين زادت 300.00')>-1);
   var go=document.getElementById('clGo');ok('close-action',!!go);
   if(go){go.click();await wait(300);
    var btns=[].slice.call(document.querySelectorAll('.dlg button, .modal button, button'));
    var conf=btns.filter(function(b){return b.textContent.trim()==='اعتماد التقفيل'})[0];
    ok('confirm-dialog',!!conf);if(conf)conf.click();await wait(500);t=txt();
    ok('snapshot-shown',t.indexOf('لقطة التقفيل المحفوظة')>-1&&t.indexOf('حركات اليوم')>-1);
    var db=JSON.parse(localStorage.getItem('ledger-accounts-v1'));
    var rec=(db.dayCloses||[])[0]||{},sm=rec.summary||{};
    ok('snapshot-saved',sm.debtBefore===-500&&sm.supNet===300&&sm.debtAfter===-200&&sm.othNet===200&&
      sm.settleSup===1600&&sm.homeSup===1400&&(sm.accounts||[]).length===2&&(rec.history||[]).length===1);
   }
  }else if(cfg.scenario==='period'){
   var pr=document.querySelector('[data-reppage="pr"]');if(pr)pr.click();await wait(400);
   var pay=document.querySelector('[data-prk="pay"]');if(pay)pay.click();await wait(400);
   var t=txt(),rows=document.querySelectorAll('table.mobileRows tbody tr');
   ok('period-rows',rows.length===3);
   ok('period-serial',rows.length&&rows[0].cells.length===5&&rows[0].cells[0].textContent.trim()==='1'&&rows[2].cells[0].textContent.trim()==='3');
   /* دفع الفترة: موردين 200+0، أخرى 100، إجمالي 300؛ صافي الفترة 500+300-100-300=400 */
   ok('period-totals',t.indexOf('إجمالي الموردين')>-1&&t.indexOf('إجمالي موردين أخرى')>-1&&t.indexOf('صافي الفترة')>-1&&t.indexOf('400.00')>-1);
   ok('period-no-overflow',document.documentElement.scrollWidth<=innerWidth+1);
  }else if(cfg.scenario==='wa'){
   document.querySelector('[data-accpage="co"]').click();await wait(400);
   var row=document.querySelector('tr[data-id="a1"]');if(row)row.click();await wait(400);
   var f=document.getElementById('aFilter');if(f){f.value='pay';f.dispatchEvent(new Event('change',{bubbles:true}))}await wait(400);
   var wa=document.querySelector('#aTools [data-act="wa"]');ok('wa-button',!!wa);
   if(wa){wa.click();await wait(400);
    var ta=document.querySelector('.waPreview'),v=ta?ta.value:'';
    ok('wa-filter-pay',v.indexOf('الدفع فقط')>-1&&v.indexOf('200')>-1&&v.indexOf('الرصيد الحالي النهارده: 1900')>-1);
    var close=[].slice.call(document.querySelectorAll('button')).filter(function(b){return b.textContent.trim()==='إغلاق'})[0];
    if(close)close.click();await wait(300);}
   document.querySelector('[data-accpage="co"]').click();await wait(400);
   ok('list-no-paper-tools',!document.getElementById('expDD')&&!document.querySelector('#main [data-act="pdf"],#main [data-act="print"],#main [data-act="expAllXlsx"],#main [data-act="expAllCsv"],#main [data-act="waHome"]'));
   var sumBtn=document.querySelector('[data-reppage="sum"]');if(sumBtn)sumBtn.click();await wait(400);
   ok('sum-no-paper-tools',!document.querySelector('#main [data-act="pdf"],#main [data-act="print"],#main [data-act="xlsx"],#main [data-act="csv"],#main [data-act="wa"],#main [data-act="waHome"],#main [data-act="expAllXlsx"],#main [data-act="expAllCsv"]'));
   /* التصدير من كشف الحساب بس، وحسب فلتر الدفع الظاهر */
   document.querySelector('[data-accpage="co"]').click();await wait(400);
   var row2=document.querySelector('tr[data-id="a1"]');if(row2)row2.click();await wait(400);
   var f2=document.getElementById('aFilter');if(f2){f2.value='pay';f2.dispatchEvent(new Event('change',{bubbles:true}))}await wait(400);
   var csv=document.querySelector('#aTools [data-act="csv"]');
   ok('statement-csv-option',!!csv);if(csv)csv.click();await wait(600);
   var dl=window.__DL__[0]||{};ok('csv-download',/مورد ألف/.test(dl.name||''));
   var body='';
   if(dl.href){try{body=await (await fetch(dl.href)).text()}catch(e){}}
   ok('csv-scope-statement-pay-only',body.indexOf('200')>-1&&body.indexOf('مورد باء')===-1&&body.indexOf('مستلزمات أخرى')===-1);
   var db=JSON.parse(localStorage.getItem('ledger-accounts-v1'));
   ok('csv-log-name',(db.log||[]).some(function(x){return x.act==='تصدير CSV'}));
  }else if(cfg.scenario==='oth'){
   nav('close');await wait(400);var t=txt();
   ok('oth-no-missing-nag',t.indexOf('لسه ما اتدخلتش')===-1&&t.indexOf('فواتير ودفعات اليوم متدخلة')>-1);
   var bell=document.getElementById('alBtn');if(bell)bell.click();await wait(400);
   ok('oth-no-entry-alert',document.getElementById('alPanel').textContent.indexOf('لسه مدخلتش')===-1);
  }
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
 }catch(e){R.push('FAIL exc '+e.message)}
 var d=document.createElement('div');d.id='b2test';d.textContent='B2TEST '+R.join(' | ');document.body.appendChild(d);
})();
</script>"""

fails = 0
for scenario in ['close', 'period', 'wa', 'oth']:
    for theme in ['light', 'dark']:
        for label, size in [('desktop', '1440,900'), ('mobile', '390,844')]:
            if scenario in ('wa', 'oth') and not (theme == 'light' and label == 'desktop'):
                continue
            cfg = f"<script>window.__B2_CFG__={{scenario:'{scenario}',theme:'{theme}'}};</script>"
            page = HTML.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
            page = page.replace('</body>', TEST + '</body>')
            stem = f'{scenario}-{label}-{theme}'
            html_file = OUT / (stem + '.html'); png_file = OUT / (stem + '.png')
            html_file.write_text(page, encoding='utf-8')
            dom = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                                  '--window-size=' + size, '--virtual-time-budget=30000',
                                  '--dump-dom', 'file://' + str(html_file)],
                                 capture_output=True, text=True, timeout=180)
            m = re.search(r'id="b2test">B2TEST ([^<]*)', dom.stdout)
            out = m.group(1) if m else 'NOT FOUND'
            print(stem, '::', out)
            fails += out.count('FAIL') + (0 if m else 1)
            if scenario in ('close', 'period'):
                subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                                '--window-size=' + size, '--virtual-time-budget=30000',
                                '--screenshot=' + str(png_file), 'file://' + str(html_file)],
                               capture_output=True, text=True, timeout=180)
print('BATCH2', 'ALL PASS' if fails == 0 else f'{fails} FAILURES')
raise SystemExit(1 if fails else 0)
