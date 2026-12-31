#!/usr/bin/env python3
"""زوم يدوي برقم مكتوب: 63 تتطبق وتتحفظ زي ما هي، و+ و− خمسة من الحالي."""
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = """<script>
(function(){
 var db={sel:null,grace:7,pname:'صيدلية تجريبية',accounts:[
  {id:'s1',name:'مورد تجريبي',term:1,tx:[{id:'a1',ts:1,type:'inv',no:'1',date:'2026-12-20',amount:1000,note:''}]}],
  trash:[],del:[],log:[],dayCloses:[],audit:[]};
 localStorage.setItem('ledger-accounts-v1',JSON.stringify(db));
 localStorage.setItem('ledger-auth-v1',JSON.stringify({user:'test',salt:'x',hash:'f7b223be8d5efae3f17140f784c769a217e70f8f93bca0cfe9d684ba6c77c11c',mname:'مدير تجريبي',emps:[]}));
 localStorage.setItem('ledger-session-v1',JSON.stringify({u:'test',h:'f7b223be8d5efae3f17140f784c769a217e70f8f93bca0cfe9d684ba6c77c11c'}));
 localStorage.setItem('ledger-lastuser-v1','test');localStorage.setItem('ledger-tour-v1','1');
 if(!localStorage.getItem('ledger-manual-view-v1'))
  localStorage.setItem('ledger-manual-view-v1',JSON.stringify({zoom:100,auto:true}));
 window.__zoomSets=[];
 window.pharmacyZoom={get:function(){return Promise.resolve({factor:1})},
  set:function(f){window.__zoomSets.push(f);return Promise.resolve({factor:f})}};
 window.__PHARMACY_TEST__=1;
})();
</script>"""
main_js = (ROOT / 'desktop/main.js').read_text(encoding='utf-8')
assert 'Math.round(zc.manual * 100) / 100' in main_js, 'desktop read keeps 63'
assert 'Math.round(f * 100) / 100' in main_js, 'desktop save keeps 63'
assert '* 20) / 20' not in main_js, 'no round-to-5 left in desktop zoom'
html = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
assert 'id="zv"' in html and 'inputmode="numeric"' in html, 'zoom number input exists'
JS = r"""
var R=[];function ok(n,c){R.push((c?'PASS ':'FAIL ')+n)}
function $(s){return document.querySelector(s)}
function saved(){return JSON.parse(localStorage.getItem('ledger-manual-view-v1'))}
function typeZoom(v){var z=$('#zv');z.focus();z.value=v;
 z.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));}
var steps=[
 function(){var b=$('#setBtn');if(b)b.click();var ap=$('[data-st="ap"]');if(ap)ap.click();
  ok('starts auto',saved().auto===true&&$('#zIn').disabled)},
 function(){typeZoom('63');
  ok('typed 63 applied exact',document.documentElement.style.getPropertyValue('--zoom')==='0.63');
  ok('typed 63 saved exact manual',saved().zoom===63&&saved().auto===false);
  ok('typed 63 sent to desktop',window.__zoomSets[window.__zoomSets.length-1]===0.63);
  ok('input shows 63',$('#zv').value==='63'&&!$('#zIn').disabled)},
 function(){$('#zIn').click();
  ok('plus 63->68',saved().zoom===68&&$('#zv').value==='68')},
 function(){$('#zOut').click();
  ok('minus 68->63',saved().zoom===63&&$('#zv').value==='63')},
 function(){$('#zOut').click();
  ok('minus 63->58',saved().zoom===58&&$('#zv').value==='58')},
 function(){typeZoom('٦٣');
  ok('arabic digits 63',saved().zoom===63&&$('#zv').value==='63')},
 function(){typeZoom('');
  ok('empty reverts',saved().zoom===63&&$('#zv').value==='63')},
 function(){typeZoom('abc');
  ok('invalid reverts',saved().zoom===63&&$('#zv').value==='63')},
 function(){typeZoom('200');
  ok('over range clamped 150',saved().zoom===150&&$('#zv').value==='150')},
 function(){typeZoom('10');
  ok('under range clamped 50',saved().zoom===50&&$('#zv').value==='50')},
 function(){var z=$('#zv');z.focus();z.value='6';
  window.dispatchEvent(new Event('resize'));
  ok('not overwritten while typing',z.value==='6');z.blur()},
 function(){document.querySelector('[data-zoom-mode=auto]').click();
  var expAuto=window.screen.width<=700?100:Math.min(100,Math.max(50,Math.round(window.screen.width/1920*20)*5));
  ok('auto still works',saved().auto===true&&Math.round(parseFloat(document.documentElement.style.getPropertyValue('--zoom'))*100)===expAuto&&$('#zIn').disabled)},
 function(){typeZoom('63');
  ok('typing from auto switches manual 63',saved().zoom===63&&saved().auto===false)}
];
var i=0;function next(){if(i>=steps.length){var d=document.createElement('div');d.id='uitest';
 d.textContent='ZOOMMANUAL '+R.join(' | ');document.body.appendChild(d);return}
 try{steps[i++]()}catch(e){R.push('FAIL step'+i+' '+e.message)}setTimeout(next,400)}
setTimeout(next,800);
"""
CHROME = str(pathlib.Path.home() / '.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell')
page = html.replace('<nav class="rail', SEED + '<nav class="rail', 1)
page = page.replace('</body>', '<script>' + JS + '</script></body>')
f = ROOT / 'shots/zoom-manual.html'; f.parent.mkdir(exist_ok=True); f.write_text(page, encoding='utf-8')
fails = 0
for size in ['1920,1080', '1024,768', '360,800']:
    d = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-sandbox', '--window-size=' + size,
                        '--virtual-time-budget=30000', '--dump-dom', 'file://' + str(f)],
                       capture_output=True, text=True, timeout=180)
    m = re.search(r'id="uitest">(ZOOMMANUAL[^<]*)', d.stdout)
    out = m.group(1) if m else 'ZOOMMANUAL NOT FOUND'
    print(size, out); fails += out.count('FAIL') + (0 if m else 1)
sys.exit(1 if fails else 0)
