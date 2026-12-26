#!/usr/bin/env python3
"""اختبار ولقطات صفحة تقفيل اليوم ببيانات تجريبية فقط."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots-close-page'
OUT.mkdir(exist_ok=True)
HTML = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')

SEED = r"""<script>
(function(){
 var cfg=window.__CLOSE_CFG__||{};
 function wd(){var t=new Date();if(t.getHours()*60+t.getMinutes()<120)t.setDate(t.getDate()-1);return t}
 function d(off){var t=wd();t.setDate(t.getDate()-off);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')}
 var accounts,audit=[];
 if(cfg.scenario==='payonly'){
  accounts=[{id:'s1',name:'مورد تجريبي',term:1,tx:[
   {id:'o1',ts:1,type:'open',no:'',date:d(60),amount:20000,note:''},
   {id:'i1',ts:2,type:'inv',no:'204213',date:d(30),amount:1000,note:''},
   {id:'i2',ts:3,type:'inv',no:'204213',date:d(29),amount:1000,note:''},
   {id:'p1',ts:4,type:'pay',no:'',date:d(0),amount:4000,note:'دفعة أولى'},
   {id:'p2',ts:5,type:'pay',no:'',date:d(0),amount:3000,note:'دفعة ثانية'}]}];
  for(var i=0;i<15;i++)audit.push({id:'au'+i,ts:Date.now()-i*3600000,act:i%2?'تعديل حركة':'حذف حركة',u:'مدير تجريبي',acc:'مورد تجريبي',aid:'s1',txid:'x'+i,sensitive:true,reason:'',before:{type:'inv',no:'204213',date:d(30),amount:1000+i}});
 }else{
  accounts=[
   {id:'s1',name:'مورد عادي',term:1,tx:[
    {id:'o1',ts:1,type:'open',no:'',date:d(60),amount:10000,note:''},
    {id:'i1',ts:2,type:'inv',no:'101',date:d(1),amount:1000,note:''},
    {id:'r1',ts:3,type:'ret',no:'51',date:d(1),amount:100,note:''},
    {id:'p1',ts:4,type:'pay',no:'',date:d(0),amount:300,note:''},
    {id:'future1',ts:5,type:'inv',no:'102',date:d(0),amount:9999,note:'تنتمي لليوم التالي'}]},
   {id:'s2',name:'مورد مستثنى',invToday:true,term:1,tx:[
    {id:'o2',ts:1,type:'open',no:'',date:d(60),amount:5000,note:''},
    {id:'i2',ts:2,type:'inv',no:'201',date:d(0),amount:2000,note:''},
    {id:'r2',ts:3,type:'ret',no:'52',date:d(1),amount:200,note:''},
    {id:'p2',ts:4,type:'pay',no:'',date:d(0),amount:500,note:''},
    {id:'future2',ts:5,type:'ret',no:'53',date:d(0),amount:777,note:'ينتمي لليوم التالي'}]},
   {id:'o1',name:'مستلزمات أخرى',kind:'oth',tx:[
    {id:'o3',ts:1,type:'open',no:'',date:d(60),amount:1000,note:''},
    {id:'i3',ts:2,type:'inv',no:'301',date:d(0),amount:700,note:''},
    {id:'r3',ts:3,type:'ret',no:'54',date:d(0),amount:100,note:''},
    {id:'p3',ts:4,type:'pay',no:'',date:d(0),amount:200,note:''}]}];
 }
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:accounts,trash:[],del:[],log:[],dayCloses:[],audit:audit};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'h',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'h'}));
 localStorage.setItem('ledger-tour-v1','1');
 localStorage.setItem('ledger-seen-ver','2.0.5');
 localStorage.setItem('ledger-theme',cfg.theme||'light');
 localStorage.removeItem('ledger-sync-on');
 window.__PHARMACY_TEST__=1;
})();
</script>"""

TEST = r"""<script>
(async function(){
 var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 await wait(800);
 try{
  var nav=document.querySelector('.railbtn[data-appnav="close"]');
  if(nav&&nav.offsetParent)nav.click();
  else{var more=document.querySelector('.bbtn[data-appnav="more"]');if(more)more.click();await wait(250);
   var sheet=document.querySelector('[data-navsheet="close"]');if(sheet)sheet.click()}
  await wait(350);
  var main=document.getElementById('main'),txt=main.textContent;
  var cfg=window.__CLOSE_CFG__||{};
  ok('decision-heading',txt.indexOf('راجع أثر اليوم على المديونية')>-1);
  ok('details-secondary-closed',!!document.querySelector('.closeDetails')&&!document.querySelector('.closeDetails').open);
  ok('action-visible',!!document.getElementById('clGo'));
  ok('no-horizontal-overflow',document.documentElement.scrollWidth<=innerWidth+1);
  if(cfg.scenario==='payonly'){
   ok('pay-only-net',txt.indexOf('-7,000.00')>-1&&txt.indexOf('مديونية الموردين قلت 7,000.00')>-1);
   ok('debt-before-after',txt.indexOf('22,000.00')>-1&&txt.indexOf('15,000.00')>-1);
   ok('missing-invoices',txt.indexOf('لسه ما اتدخلتش فواتير يوم الشغل')>-1);
   ok('audit-grouped-once',document.querySelectorAll('.healthGroup').length===2&&txt.indexOf('عددها 15 عملية')>-1&&txt.indexOf('اتكرر 15 مرة')===-1);
   ok('dup-detail-useful',txt.indexOf('مورد تجريبي · فاتورة رقم 204213 اتكررت 2 مرات')>-1&&txt.indexOf('بمبلغ 1000.00')>-1);
   ok('audit-details-distinct',txt.indexOf('حذف حركة · حساب مورد تجريبي')>-1&&txt.indexOf('تعديل حركة · حساب مورد تجريبي')>-1&&txt.indexOf('بواسطة مدير تجريبي')>-1);
   ok('solve-buttons',document.querySelectorAll('[data-health-act="dup"],[data-health-act="audit"]').length===2);
   ok('health-details-closed',![].some.call(document.querySelectorAll('.healthDetails'),function(x){return x.open}));
  }else{
   ok('full-totals',txt.indexOf('3,700.00')>-1&&txt.indexOf('400.00')>-1&&txt.indexOf('1,000.00')>-1&&txt.indexOf('2,300.00')>-1);
   ok('supplier-debt-before-after',txt.indexOf('15,000.00')>-1&&txt.indexOf('16,900.00')>-1&&txt.indexOf('زادت 1,900.00')>-1);
   ok('account-balances',txt.indexOf('10,600.00')>-1&&txt.indexOf('6,300.00')>-1&&txt.indexOf('1,400.00')>-1);
   ok('groups-separated',txt.indexOf('الموردين')>-1&&txt.indexOf('موردين أخرى')>-1);
   ok('next-day-settlement',txt.indexOf('بنود تسوية مع الرئيسية')>-1&&txt.indexOf('9,999.00')>-1&&txt.indexOf('777.00')>-1&&txt.indexOf('9,222.00')>-1&&txt.indexOf('26,122.00')>-1);
  }
  document.querySelectorAll('.healthDetails').forEach(function(x){x.open=true});
  var hs=document.querySelector('.closeHealth');
  if(hs&&cfg.scenario==='payonly'){var mainEl=document.getElementById('main');mainEl.insertBefore(hs,mainEl.firstChild);window.scrollTo(0,0)}
 }catch(e){R.push('FAIL exc '+e.message)}
 var d=document.createElement('div');d.id='closetest';d.textContent='CLOSETEST '+R.join(' | ');document.body.appendChild(d);
})();
</script>"""

fails = 0
for scenario in ['payonly', 'full']:
    for theme in ['light', 'dark']:
        for label, size in [('desktop', '1440,900'), ('mobile', '390,844')]:
            cfg = f"<script>window.__CLOSE_CFG__={{scenario:'{scenario}',theme:'{theme}'}};</script>"
            page = HTML.replace('<div id="bootSplash"', cfg + SEED + '<div id="bootSplash"', 1)
            page = page.replace('</body>', TEST + '</body>')
            stem = f'{scenario}-{label}-{theme}'
            html_file = OUT / (stem + '.html')
            png_file = OUT / (stem + '.png')
            html_file.write_text(page, encoding='utf-8')
            dom = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                                  '--window-size=' + size, '--virtual-time-budget=30000',
                                  '--dump-dom', 'file://' + str(html_file)],
                                 capture_output=True, text=True, timeout=180)
            m = re.search(r'id="closetest">CLOSETEST ([^<]*)', dom.stdout)
            out = m.group(1) if m else 'NOT FOUND'
            print(stem, '::', out)
            fails += out.count('FAIL') + (0 if m else 1)
            shot = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox',
                                   '--window-size=' + size, '--virtual-time-budget=30000',
                                   '--screenshot=' + str(png_file), 'file://' + str(html_file)],
                                  capture_output=True, text=True, timeout=180)
            if shot.returncode or not png_file.exists():
                print(stem, ':: FAIL screenshot', shot.stderr[-300:])
                fails += 1
print('close-page:', 'FAIL' if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
