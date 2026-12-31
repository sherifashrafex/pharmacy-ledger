
/* صفحة سياسة الخصوصية: نفس الملف، بدون أي حاجة زيادة. تفتح بالرابط ?privacy=1
   ومحتاجاها لمزامنة Google (Google بتطلب رابط سياسة خصوصية عام). */
function showPrivacyPage(){
 var h='<div style="max-width:760px;margin:0 auto;padding:28px 18px;font-family:system-ui,\'Segoe UI\',Tahoma,sans-serif;line-height:1.9;color:#14201f;direction:rtl">'+
 '<h1 style="font-size:22px;margin:0 0 6px">سياسة الخصوصية — برنامج @@APP_NAME@@</h1>'+
 '<p style="color:#5b6b69;font-size:13px;margin:0 0 18px">آخر تحديث: ديسمبر 2026</p>'+
 '<p>البرنامج ده تطبيق لحسابات الموردين بيعمل على الكمبيوتر والموبايل. الصفحة دي بتقول بالظبط البرنامج بيعمل إيه ببيانات Google.</p>'+
 '<h2 style="font-size:16px;color:#0b7a6c;margin:22px 0 6px">البرنامج بيقرا إيه</h2>'+
 '<p>صلاحية واحدة بس: <code style="direction:ltr;display:inline-block">drive.file</code>. معناها إن البرنامج بيقدر يشوف ويعدّل الملفات اللي هو نفسه عملها في Google Drive، ومش بيشوف غيرها. عمليًا دي ملفات البرنامج نفسه جوه مجلد اسمه «دفتر الصيدلية — مزامنة»: سجل عمليات لكل جهاز، وملف بيانات مرآة، ونسخ احتياطية ونسخ تعارض لو حصل تعارض بين جهازين.</p>'+
 '<h2 style="font-size:16px;color:#0b7a6c;margin:22px 0 6px">البرنامج مابيعملهوش</h2>'+
 '<p>مابيشوفش أي ملف تاني في Drive، ومابيقراش البريد ولا جهات الاتصال ولا التقويم، ومابيبعتش البيانات لأي سيرفر تابع للبرنامج، ومفيش إعلانات ولا تتبع.</p>'+
 '<h2 style="font-size:16px;color:#0b7a6c;margin:22px 0 6px">البيانات بتتحفظ فين</h2>'+
 '<p>على جهاز المستخدم، وفي حساب Google بتاعه جوه Google Drive. مفيش مكان تالت.</p>'+
 '<h2 style="font-size:16px;color:#0b7a6c;margin:22px 0 6px">تسجيل الدخول</h2>'+
 '<p>بيتم عند Google مباشرةً. البرنامج مابياخدش ولا بيحتفظ بكلمة سر حساب Google.</p>'+
 '<h2 style="font-size:16px;color:#0b7a6c;margin:22px 0 6px">إلغاء الوصول</h2>'+
 '<p>من صفحة أذونات حسابك على Google: <a href="https://myaccount.google.com/permissions">myaccount.google.com/permissions</a> تقدر تشيل وصول البرنامج في أي وقت، وبعدها البرنامج مابيقدرش يوصل لحاجة في Drive.</p>'+
 '</div>';
 document.body.className='';document.body.innerHTML=h;
}
(function(){
if(/[?&]privacy/.test(location.search)){showPrivacyPage();return}
/* القواعد كلها من core/ وusers/ وreports/ (بيتبنوا قبل الملف ده في البناء) —
   الملف ده عرض وتفاعل بس، ومفيش نسخة تانية من منطق التواريخ أو الحسابات هنا. */
var Dates=window.PharmacyDates,Accounts=window.PharmacyAccounts,Perms=window.PharmacyPermissions,Reports=window.PharmacyReports,Integ=window.PharmacyIntegration;
var APPV='@@APP_VERSION@@';
/* قفل سكرول الخلفية طول ما أي نافذة مفتوحة: إضافة سريعة، حوار، أو إعدادات.
   السكرول مسموح جوه محتوى النافذة الطويل بس، وممنوع يسرّب للصفحة اللي وراها عند الحواف.
   نافذة الإشعارات بره القفل قصدًا: قفل السكرول (overflow:hidden على html/body)
   بيكسر التصاق الشريط العلوي، فالجرس يرجع لمكانه في أول الصفحة والنافذة
   تتحسب فوق الشاشة وتتحرك مع الصفحة. هي قائمة ثابتة ملتصقة بالجرس،
   والصفحة تتمرير عادي وهي مفتوحة من غير ما مكانها يتغير. */
var _modalLockY=null,_modalTouch=null;
function modalOpenNow(){
 var d=document.getElementById('dlg'),s=document.getElementById('actSheet'),
     p=document.getElementById('setPanel');
 return !!((d&&d.style.display==='flex')||(s&&s.classList.contains('open'))||
  (p&&p.style.display==='block'))}
function modalScrollSync(){
 var open=modalOpenNow(),locked=document.documentElement.classList.contains('modal-scroll-lock');
 if(open&&!locked){
  _modalLockY=window.scrollY||0;
  document.documentElement.classList.add('modal-scroll-lock');
  document.body.classList.add('modal-scroll-lock');
 }else if(!open&&locked){
  document.documentElement.classList.remove('modal-scroll-lock');
  document.body.classList.remove('modal-scroll-lock');
  _modalTouch=null;
  if(_modalLockY!=null&&Math.abs((window.scrollY||0)-_modalLockY)>1)window.scrollTo(0,_modalLockY);
  _modalLockY=null;
 }
}
function modalScroller(el){
 while(el&&el!==document.body&&el!==document.documentElement){
  var st=window.getComputedStyle(el);
  if(((st.overflowY==='auto'||st.overflowY==='scroll')&&el.scrollHeight>el.clientHeight+1)||
     ((st.overflowX==='auto'||st.overflowX==='scroll')&&el.scrollWidth>el.clientWidth+1))return el;
  if(el.id==='dlg'||el.id==='actSheet'||el.id==='setPanel'||el.id==='alPanel')return null;
  el=el.parentElement;
 }
 return null;
}
function modalCanScroll(el,dx,dy){
 if(!el)return false;
 if(Math.abs(dy)>=Math.abs(dx)&&dy!==0){
  return dy>0?el.scrollTop+el.clientHeight<el.scrollHeight-1:el.scrollTop>0;
 }
 return dx!==0&&el.scrollWidth>el.clientWidth+1;
}
document.addEventListener('wheel',function(e){
 if(!document.documentElement.classList.contains('modal-scroll-lock'))return;
 if(!modalCanScroll(modalScroller(e.target),e.deltaX,e.deltaY))e.preventDefault();
},{capture:true,passive:false});
document.addEventListener('touchstart',function(e){
 if(!document.documentElement.classList.contains('modal-scroll-lock')||!e.touches||e.touches.length!==1){_modalTouch=null;return}
 _modalTouch={x:e.touches[0].clientX,y:e.touches[0].clientY};
},{capture:true,passive:true});
document.addEventListener('touchmove',function(e){
 if(!document.documentElement.classList.contains('modal-scroll-lock')||!e.touches||e.touches.length!==1||!_modalTouch)return;
 var dx=_modalTouch.x-e.touches[0].clientX,dy=_modalTouch.y-e.touches[0].clientY;
 _modalTouch={x:e.touches[0].clientX,y:e.touches[0].clientY};
 if(!modalCanScroll(modalScroller(e.target),dx,dy))e.preventDefault();
},{capture:true,passive:false});
document.addEventListener('touchend',function(){_modalTouch=null},{capture:true,passive:true});
document.addEventListener('touchcancel',function(){_modalTouch=null},{capture:true,passive:true});
['setPanel','alPanel','actSheet'].forEach(function(id){
 var el=document.getElementById(id);
 if(el&&window.MutationObserver)new MutationObserver(modalScrollSync).observe(el,{attributes:true,attributeFilter:['style','class']});
});
modalScrollSync();
var KEY='ledger-accounts-v1',db={accounts:[],sel:null};
var FS=window.pharmacyDB,_src='main',_corrupt='',_mirror=false,_stored=null,_tabHeld=!!FS,_localProblem='';
try{var _l=FS&&FS.load();
 if(_l&&typeof _l==='object'){_src=String(_l.source||'main');_corrupt=String(_l.corrupt||'');_l=typeof _l.data==='string'?_l.data:''}
 else _l=typeof _l==='string'?_l:'';
 if(!_l){try{_stored=localStorage.getItem(KEY);_l=_stored||'';if(_l)_mirror=true}catch(e){}}
 if(_l)db=JSON.parse(_l);
}catch(e){}
db=cleanDb(db);
setTimeout(cutWarnShow,600);
db.sel=null;
if(typeof db.grace!=='number')db.grace=7;
function mig(){db.accounts.forEach(function(a){(a.tx||[]).forEach(function(t){if(t.type==='open'&&t.note==='رصيد من البرنامج السابق')t.note=''})})}
mig();db.trash=(db.trash||[]).filter(function(x){return Date.now()-x.ts<2592e6});
/* أول تشغيل بالمنطق اليدوي: يوم الشغل الحالي يثبت من دلوقتي ويتحفظ،
   فما يتقدّمش لوحده بعد آخر وقت للتقفيل */
if(!db.workday||!okDate(db.workday.day)){
 db.workday={day:Dates.workday(new Date(),(db.settings&&db.settings.dayStart)||'02:00'),startedAt:Date.now()};
 setTimeout(function(){try{save()}catch(e){}},0)}
var _svT,_dirty=false,_dbV=0,_svTry=0,_svTmr=null,_svWarn=0;
/* الحذف بيتسجل في الملف نفسه، فالجهاز التاني ينفذه من غير ما يسأل */
function delMark(id){var s=id==null?'':String(id);if(!s)return;db.del=Array.isArray(db.del)?db.del:[];if(db.del.indexOf(s)<0)db.del.push(s);if(db.del.length>500)db.del=db.del.slice(-500)}
function delUnmark(id){var s=id==null?'':String(id);if(db.del&&db.del.length)db.del=db.del.filter(function(x){return x!==s})}
function save(){_dbV++;_dirty=true;return flushSave()}
function localWrite(j){
 if(!FS){
  if(!_tabHeld){localIssue('البرنامج مفتوح في تبويب تاني أو المتصفح مش بيسمح بقفل الكتابة. الحفظ متوقف هنا.');return false}
  try{if(localStorage.getItem(KEY)!==_stored){localIssue('البيانات اتحفظت من تبويب تاني. ما كتبناش فوقها. نزّل نسختك قبل ما تعمل تحديث.');return false}}
  catch(e){localIssue('المتصفح مش سامح للوصول للتخزين. الحفظ متوقف.');return false}
 }
 try{localStorage.setItem(KEY,j);_stored=j}catch(e){if(!FS){localIssue('ما اتحفظتش التغييرات. مساحة المتصفح خلصت أو التخزين غير متاح. نزّل نسخة قبل ما تقفل.');return false}}
 try{if(FS&&FS.save(j)===false)return false}catch(e){return false}
 localIssue('');return true;
}
function localIssue(text){
 _localProblem=text;
 var b=document.getElementById('localSaveWarning');if(!text){if(b)b.remove();return}
 if(!b){b=document.createElement('section');b.id='localSaveWarning';b.className='np';b.setAttribute('role','alert');b.style.cssText='position:sticky;top:0;z-index:101;background:var(--al);color:var(--am);padding:8px;text-align:center;';
 var t=document.createElement('span');b.appendChild(t);var x=document.createElement('button');x.type='button';x.textContent='تنزيل نسخة البيانات';x.className='sec';x.style.marginInlineStart='8px';x.onclick=function(){if(document.body.classList.contains('locked')||!can('acc'))return;dl(JSON.stringify(db),'application/json','ledger-recovery-'+today()+'.json')};b.appendChild(x);document.body.prepend(b)}
 b.firstChild.textContent=text;
}
if(!FS){
 if(navigator.locks)navigator.locks.request('ledger-ledger-writer-v1',{mode:'exclusive',ifAvailable:true},function(lock){
  if(!lock){localIssue('البرنامج مفتوح في تبويب تاني. التبويب ده للعرض فقط. اقفل التبويب التاني واعمل تحديث لو عايز تكتب هنا.');return}
  _tabHeld=true;
  try{if(localStorage.getItem(KEY)!==_stored){_tabHeld=false;localIssue('البيانات اتغيرت. اعمل تحديث قبل الكتابة.');return}}
  catch(e){_tabHeld=false;localIssue('التخزين غير متاح. الحفظ متوقف.');return}
  if(_dirty)flushSave();else{localIssue('');try{syncStartQuiet()}catch(e){}if(db.accounts.some(function(a){return a.tx.some(function(t){return t.dateReview})})&&_stored&&_stored!==JSON.stringify(db))save()}
  return new Promise(function(){});
 }).catch(function(){localIssue('ما قدرناش نأمّن الحفظ. اعمل تحديث أو افتح في Chrome.');});
 else localIssue('المتصفح لا يدعم الحفظ الآمن. افتح البرنامج في Chrome حديث.');
 window.addEventListener('storage',function(e){if(e.key===KEY||e.key===null){if(e.newValue!==_stored)localIssue('فيه بيانات أحدث في تبويب تاني. ما تقفلش لو عندك تغييرات لسه؛ نزّل نسخة أو اعمل تحديث للعرض.')}});
}
window.addEventListener('beforeunload',function(e){if(!flushSave()){e.preventDefault();e.returnValue=''}});window.addEventListener('pagehide',function(){flushSave()});
/* A failed write keeps the data marked unsaved: it is retried a few times, and again on the next save. */
function flushSave(){
 if(!_dirty)return true;
 clearTimeout(_svT);clearTimeout(_svTmr);
 var j=JSON.stringify(db),ok=localWrite(j);
 if(ok){_dirty=false;_svTry=0;try{syncTouch()}catch(e){}}
 else{
  _dirty=true;
  if(_svTry<5){_svTry++;var w=_svTry*2000;_svTmr=setTimeout(function(){flushSave()},w)}
  var now=Date.now();
  if(FS&&(!_svWarn||now-_svWarn>15000)){_svWarn=now;localIssue('تعذر حفظ البيانات على القرص. نزّل نسخة قبل ما تقفل.')}
 }
 if(ok)schedBackup();return ok;
}
if(window.__PHARMACY_TEST__)window.__pharmTest={setEngine:function(e){syncEngine=e},opsUI:function(){return {conflict:opsConflictDialog,log:opsLogDialog}},save:save,flush:flushSave,dirty:function(){return _dirty},tries:function(){return _svTry},src:function(){return _src},corrupt:function(){return _corrupt},mirror:function(){return _mirror},data:function(){return db},setData:function(d){db=cleanDb(d);render();save()},elev:function(){return ELEV},elevLeft:function(){return ELEV_UNTIL-Date.now()},elevTo:function(ms){ELEV_UNTIL=Date.now()+ms},restore:function(txt){restoreTxt(txt)},bkSaveNow:function(j,k){return bkSaveNow(j,k)},syncConnected:function(){syncAccount={email:'t@example.com',name:'t'};syRender()},syncPhase:function(ph,pend,last){syncAccount={email:'t@example.com',name:'t'};try{localStorage.setItem('ledger-sync-on','1')}catch(e){}syncStatus={phase:ph,pending:!!pend,busy:ph==='syncing',lastAt:last||0};syncChip()},syncConflict:function(name,unique,missing){syncStatus={phase:name?'conflict':'ok',lastResult:name?'conflict':'none',conflict:name?{name:String(name),unique:unique!==false,missing:missing||[]}:null};syRender()},conflictShown:function(){return syncConflictShown()},conflictHidden:function(){return syncHiddenConflict()},conflictFields:function(name,fields){syncStatus={phase:'conflict',lastResult:'conflict',conflict:{name:String(name),unique:true,missing:[],clash:{years:[],rows:[],fields:fields||[]}}};syRender()},
 delTx:delTx,delAcc:delAccount,restoreT:restoreT,openQuick:openQuick,qSave:qSave,openReview:openReview,undoReview:undoReview,reviewState:function(id){var a=db.accounts.find(function(x){return x.id===id});return a?reviewState(a):null},
 setFtype:function(v){ftype=v},getQtype:function(){var e=document.getElementById('qType');return e?e.value:''},
 bkLocalList:bkLocalList,closeYear:closeYear,can:can,isMgr:isMgr,usersAdopt:usersAdopt,
 setTab:setTab,expCsv:expCsv,waSend:waSend,syncNow:syncNow,render:render,applyPerms:applyPerms,
 auth:function(){return auth},setRole:function(r,elev){ROLE=r;EMP=r==='emp'?auth.emps[0]:null;ELEV=!!elev;applyPerms();render()},
 sel:function(id){db.sel=id;render()},guide:function(){db.sel=null;htab='guide';render()},tour:function(){return TOUR.map(function(t){return t[1]})},
 statementExport:function(id,kind){var a=db.accounts.filter(function(x){return x.id===id})[0];
  db.sel=id;tab='st';statementKind=kind;from=to='';return statementExport(a,false)},
 waText:function(id){var a=db.accounts.filter(function(x){return x.id===id})[0];
  db.sel=id;tab='st';statementKind='all';from=to='';return waText(a)}};
function calcVal(v){
 var s=String(v==null?'':v).trim().replace(/[٠-٩۰-۹]/g,function(c){var n=c.charCodeAt(0);return n-(n<1776?1632:1776)}).replace(/[×xX]/g,'*').replace(/÷/g,'/');
 if(!s||s.length>160||/\d\s+\d/.test(s))return NaN;
 s=s.replace(/\s+/g,'');var i=0;
 function ex(){var r=te();while(s[i]==='+'||s[i]==='-'){var o=s[i++],t=te();r=[r[0]*t[1]+(o==='+'?1n:-1n)*t[0]*r[1],r[1]*t[1]]}return r}
 function te(){var r=fa();while(s[i]==='*'||s[i]==='/'){var o=s[i++],t=fa();r=o==='*'?[r[0]*t[0],r[1]*t[1]]:[r[0]*t[1],r[1]*t[0]]}return r}
 function fa(){if(s[i]==='-'||s[i]==='+'){var neg=s[i++]==='-',t=fa();return [neg?-t[0]:t[0],t[1]]}if(s[i]==='('){i++;var r=ex();if(s[i++]!==')')throw 0;return r}
  var m=/^[\d.,٬٫،]+/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;var a=m[0];
  if(a.includes('٬')){if(!/^\d{1,3}(٬\d{3})+(?:[٫.]\d+)?$/.test(a))throw 0;a=a.replace(/٬/g,'')}
  if(a.includes(',')){if(/^\d{1,3}(,\d{3})+\.\d+$/.test(a)||/^\d{1,3}(,\d{3}){2,}$/.test(a))a=a.replace(/,/g,'');
   else if(/^\d+,[0-9]{1,2}$/.test(a))a=a.replace(',','.');else throw 0}
  a=a.replace(/[٫،]/g,'.');if(!/^(?:\d+\.?\d*|\.\d+)$/.test(a))throw 0;
  var d=a.split('.'),n=d[1]||'';return [BigInt(d[0]+n),10n**BigInt(n.length)];}
 try{var r=ex();if(i!==s.length||!r[1])return NaN;
  var neg=(r[0]<0n)!==(r[1]<0n),a=(r[0]<0n?-r[0]:r[0])*100n,b=r[1]<0n?-r[1]:r[1],c=a/b;
  if(a%b*2n>=b)c++;if(c>9007199254740991n)return NaN;return (neg?-1:1)*Number(c)/100;
 }catch(e){return NaN}}
function isExpr(v){v=dig(v);return /[+*/×÷xX()]/.test(v)||/[\d.]\s*-/.test(v)}
function dig(v){return Dates.dig(v)}
function okDate(v){return Dates.okDate(v)}
function r2(x){return Accounts.r2(x)}
function cleanTx(t,ids){
 if(!t||typeof t!=='object'||!({inv:1,ret:1,pay:1,open:1})[t.type])return null;
 var am=parseFloat(t.amount);if(!isFinite(am))return null;
 var id=String(t.id==null?'':t.id);if(!/^[A-Za-z0-9_-]{1,40}$/.test(id)||ids[id])id=uid();ids[id]=1;
 var dt=okDate(t.date)?t.date:(/^\d{4}-\d{2}-\d{2}$/.test(String(t.date))?ymdL(pd(t.date)):today());
 var o={id:id,ts:isFinite(+t.ts)?+t.ts:Date.now(),type:t.type,no:String(t.no==null?'':t.no),date:dt,amount:r2(am),note:String(t.note==null?'':t.note)};if(t.dateReview===true||dt>today())o.dateReview=true;var pm=t.type==='pay'&&(t.pm==='chq'||t.pm==='trf')?t.pm:'';if(pm){o.pm=pm;if(pm==='chq'&&okDate(t.chq))o.chq=t.chq}if(t.type==='pay'&&t.rcpt!=null&&String(t.rcpt).trim())o.rcpt=String(t.rcpt).trim();if(isFinite(+t.up)&&+t.up>0)o.up=+t.up;
 if(/^[A-Za-z0-9_-]{1,40}$/.test(String(t.movedFrom||'')))o.movedFrom=String(t.movedFrom);
 if(/^[A-Za-z0-9_-]{1,40}$/.test(String(t.movedFromAcc||'')))o.movedFromAcc=String(t.movedFromAcc);
 if((t.type==='pay'||t.type==='ret')&&Array.isArray(t.alloc)){var al=[],seenA={};
  t.alloc.forEach(function(e){if(!e||typeof e!=='object')return;var tg=String(e.tx==null?'':e.tx),av=r2(parseFloat(e.amt));
   if(!/^[A-Za-z0-9_-]{1,40}$/.test(tg)||seenA[tg]||!(av>0))return;seenA[tg]=1;al.push({tx:tg,amt:av})});
  if(al.length)o.alloc=al}
 return o}
/* القيمة الطويلة ما بتتقصّش في السكوت: بتتحفظ زي ما هي وبتتنبّه. الحدود نفسها
   بتتفرض عند الإدخال والاستيراد، مش بتشيل حاجة من بياناته من وراه. */
var _cutWarn=[];
function cutWarn(what,v,max){var s=String(v==null?'':v);if(s.length<=max)return;_cutWarn=_cutWarn||[];_cutWarn.push(what+' ('+s.length+' حرف، المسموح '+max+')')}
function cutWarnShow(){if(!_cutWarn||!_cutWarn.length)return;var l=_cutWarn.slice(0,3);_cutWarn=[];notify('فيه قيمة أطول من المسموح، ومحتفظ بيها زي ما هي: '+l.join(' · '))}
function cleanAcc(a,ids){
 if(!a||typeof a!=='object')return null;
 var id=String(a.id==null?'':a.id);if(!/^[A-Za-z0-9_-]{1,40}$/.test(id)||ids['a'+id])id=uid();ids['a'+id]=1;
 var o={id:id,name:(String(a.name==null?'':a.name)||'بدون اسم'),tx:[]};if(a.kind==='oth')o.kind='oth';cutWarn('اسم الحساب',o.name,200);
 ['phone','rep','memo'].forEach(function(k){if(a[k]!=null&&String(a[k]).trim()){o[k]=String(a[k]);cutWarn(k==='memo'?'الملاحظة الثابتة':(k==='phone'?'التليفون':'المندوب'),o[k],k==='memo'?500:100)}});var tm=parseInt(a.term,10);if(a.tu==='d'){o.tu='d';o.term=(tm>=1&&tm<=365)?tm:1}else if(tm>1&&tm<=52)o.term=tm;if(a.invToday===true)o.invToday=true;if(a.payRcpt===true)o.payRcpt=true;var dl=parseFloat(a.debtLimit);if(isFinite(dl)&&dl>0)o.debtLimit=r2(dl);
 (Array.isArray(a.tx)?a.tx:[]).forEach(function(t){var c=cleanTx(t,ids);if(c)o.tx.push(c)});return o}
/* صف موجود في الحساب ما ينفعش يفضل في السلة ولا عليه علامة حذف: لو فضل، بيترجع تاني
   والمبلغ بيتضاعف. القاعدة بتقرا الصف نفسه، مش أي وقت. */
function tidyMarks(d){
 var live={},accs=Array.isArray(d.accounts)?d.accounts:[];
 accs.forEach(function(a){if(!a)return;if(a.id!=null)live['a'+a.id]=1;(Array.isArray(a.tx)?a.tx:[]).forEach(function(t){if(t&&t.id!=null)live['t'+t.id]=1})});
 if(Array.isArray(d.trash)){var seen={},keep=[];
  for(var i=d.trash.length-1;i>=0;i--){var x=d.trash[i],k=x&&x.k==='acc'?('a'+(x.acc&&x.acc.id)):(x&&x.k==='tx'?('t'+(x.tx&&x.tx.id)):null);
   if(!k||seen[k]||(x.id&&seen['id'+x.id]))continue;
   if(x.k==='tx'&&live[k])continue;
   if(x.k==='acc'&&live[k]){var la=accs.find(function(a){return a&&a.id===(x.acc&&x.acc.id)});
    var missing=(x.acc.tx||[]).some(function(t){return !(la.tx||[]).some(function(z){return z.id===t.id})});
    if(!missing)continue}
   seen[k]=1;if(x.id)seen['id'+x.id]=1;keep.push(x)}
  d.trash=keep.reverse()}
 if(Array.isArray(d.del))d.del=d.del.filter(function(id){return !live['t'+id]&&!live['a'+id]});
 return d}
function cleanDb(d){
 if(!d||typeof d!=='object'||!Array.isArray(d.accounts))return{accounts:[],sel:null};
 delete d._ops;
 var ids={},accs=[];d.accounts.forEach(function(a){var c=cleanAcc(a,ids);if(c)accs.push(c)});d.accounts=accs;
 d.trash=(Array.isArray(d.trash)?d.trash:[]).map(function(x){
  if(!x||typeof x!=='object'||typeof x.ts!=='number')return null;
  var tid=/^[A-Za-z0-9_-]{1,40}$/.test(String(x.id||''))?String(x.id):uid();
  if(x.k==='acc'){var a=cleanAcc(x.acc,ids);return a?{id:tid,k:'acc',ts:x.ts,acc:a}:null}
  if(x.k==='tx'){var t=cleanTx(x.tx,{});if(!t)return null;
   var o={id:tid,k:'tx',ts:x.ts,aid:String(x.aid==null?'':x.aid),an:String(x.an==null?'':x.an),tx:t};
   if(x.accMeta&&typeof x.accMeta==='object'){var m=cleanAcc(Object.assign({},x.accMeta,{id:o.aid||'x',name:o.an||'بدون اسم',tx:[]}),{});
    if(m){delete m.tx;delete m.id;delete m.name;o.accMeta=m}}
   return o}
  return null}).filter(Boolean);
 d.log=(Array.isArray(d.log)?d.log:[]).filter(function(x){return x&&typeof x==='object'});
 d.del=(Array.isArray(d.del)?d.del:[]).filter(function(x){return typeof x==='string'&&x}).slice(-500);
 if(!d.snooze||typeof d.snooze!=='object'||Array.isArray(d.snooze))d.snooze={};
 if(typeof d.grace!=='number'||!isFinite(d.grace)||d.grace<0)d.grace=7;
 if(d.pname!=null&&typeof d.pname!=='string')d.pname=String(d.pname);
 d.settings=(d.settings&&typeof d.settings==='object'&&!Array.isArray(d.settings))?{dayStart:Dates.validClock(d.settings.dayStart,'02:00'),dayEntryCheck:Dates.validClock(d.settings.dayEntryCheck,'00:00')}:{dayStart:'02:00',dayEntryCheck:'00:00'};
 if(typeof d.logo!=='string'||d.logo.indexOf('data:image/')!==0)delete d.logo;else cutWarn('اللوجو',d.logo,800000);
 d.archive=(Array.isArray(d.archive)?d.archive:[]).filter(function(r){return r&&typeof r==='object'&&Array.isArray(r.accs)}).map(function(r){return{id:String(r.id||('arch-'+(+r.year||0))),year:+r.year||0,end:String(r.end||''),ts:+r.ts||0,accs:r.accs.filter(function(x){return x&&typeof x==='object'}).map(function(x){return{id:String(x.id||''),name:String(x.name||''),kind:x.kind==='oth'?'oth':'',carried:+x.carried||0,tx:(Array.isArray(x.tx)?x.tx:[]).map(function(t){return cleanTx(t,{})}).filter(Boolean)}})}});
 d.dayCloses=(Array.isArray(d.dayCloses)?d.dayCloses:[]).filter(function(r){return r&&typeof r==='object'&&okDate(r.day)&&(r.status==='closed'||r.status==='open')}).map(function(r){
  var o={id:'close-'+r.day,day:r.day,status:r.status,rev:isFinite(+r.rev)?+r.rev:1};
  ['closedAt','reopenedAt'].forEach(function(k){if(isFinite(+r[k])&&+r[k]>0)o[k]=+r[k]});
  ['closedBy','reopenedBy','reopenReason'].forEach(function(k){if(r[k]!=null&&String(r[k]))o[k]=String(r[k]).slice(0,500)});
  if(r.summary&&typeof r.summary==='object'&&!Array.isArray(r.summary)){
   var sm={},num=function(v){v=+v;return isFinite(v)?Math.round(v*100)/100:0};
   ['inv','ret','pay','net','supNet','othNet','debtBefore','debtAfter','othBefore','othAfter','settleSup','settleOth','recon','homeSup'].forEach(function(k){if(r.summary[k]!=null)sm[k]=num(r.summary[k])});
   sm.n=Math.max(0,Math.floor(+r.summary.n||0));
   if(Array.isArray(r.summary.accounts))sm.accounts=r.summary.accounts.filter(function(g){return g&&typeof g==='object'}).slice(0,500).map(function(g){
    return{id:String(g.id||'').slice(0,60),name:String(g.name||'').slice(0,200),kind:g.kind==='oth'?'oth':'sup',
     inv:num(g.inv),ret:num(g.ret),pay:num(g.pay),net:num(g.net),n:Math.max(0,Math.floor(+g.n||0)),
     before:num(g.before),after:num(g.after),settle:num(g.settle)}});
   if(r.summary.health&&typeof r.summary.health==='object')sm.health={blockers:Math.max(0,Math.floor(+r.summary.health.blockers||0)),warnings:Math.max(0,Math.floor(+r.summary.health.warnings||0))};
   if(r.summary.sync)sm.sync=String(r.summary.sync).slice(0,200);
   o.summary=sm}
  if(Array.isArray(r.history))o.history=r.history.filter(function(x){return x&&typeof x==='object'}).slice(-50);
  return o});
 if(window.PharmacyIntegration)d.dayCloses=window.PharmacyIntegration.mergeDayCloses(d.dayCloses,[]);
 d.audit=(Array.isArray(d.audit)?d.audit:[]).filter(function(x){return x&&typeof x==='object'&&x.id}).map(function(x){
  var o={id:String(x.id).slice(0,60),ts:isFinite(+x.ts)?+x.ts:0,u:String(x.u||''),act:String(x.act||''),acc:String(x.acc||''),aid:String(x.aid||''),txid:String(x.txid||''),before:x.before==null?null:x.before,after:x.after==null?null:x.after,reason:String(x.reason||''),sensitive:!!x.sensitive};
  if(x.device)o.device=String(x.device);if(x.refId)o.refId=String(x.refId).slice(0,60);return o});
 if(window.PharmacyIntegration)d.audit=window.PharmacyIntegration.mergeAudit(d.audit,[]);
 if(d.epoch&&typeof d.epoch==='object'&&typeof d.epoch.id==='string'&&d.epoch.id){
  var ep={id:d.epoch.id.slice(0,60),at:isFinite(+d.epoch.at)?+d.epoch.at:0};
  if(typeof d.epoch.d==='string'&&d.epoch.d)ep.d=d.epoch.d.slice(0,60);
  if(isFinite(+d.epoch.s)&&+d.epoch.s>0)ep.s=+d.epoch.s;
  d.epoch=ep}else delete d.epoch;
 if(!d.picks||typeof d.picks!=='object'||Array.isArray(d.picks))d.picks={};
 if(d.workday&&typeof d.workday==='object'&&okDate(d.workday.day)){
  var _wd={day:d.workday.day};
  if(isFinite(+d.workday.startedAt)&&+d.workday.startedAt>0)_wd.startedAt=+d.workday.startedAt;
  if(isFinite(+d.workday.deadlineOverride)&&+d.workday.deadlineOverride>0)_wd.deadlineOverride=+d.workday.deadlineOverride;
  d.workday=_wd}else delete d.workday;
 d.reviews=(Array.isArray(d.reviews)?d.reviews:[]).filter(function(r){return r&&typeof r==='object'&&r.id&&r.aid&&okDate(r.date)}).map(function(r){
  var cleanMap=function(m){var o={};if(m&&typeof m==='object'&&!Array.isArray(m))Object.keys(m).slice(0,20000).forEach(function(k){
   if(/^[A-Za-z0-9_-]{1,40}$/.test(k)&&Array.isArray(m[k]))o[k]=m[k].slice(0,7).map(function(v){return typeof v==='number'?v:String(v==null?'':v).slice(0,500)})});return o};
  return{id:String(r.id).slice(0,60),aid:String(r.aid).slice(0,60),date:r.date,
   balance:r2(parseFloat(r.balance)||0),supplierBalance:r2(parseFloat(r.supplierBalance)||0),
   diff:r2(parseFloat(r.diff)||0),reason:String(r.reason||'').slice(0,500),
   diffKind:['timing','ours','supplier'].indexOf(r.diffKind)>-1?r.diffKind:'',
   ts:isFinite(+r.ts)?+r.ts:0,by:String(r.by||'').slice(0,200),tx:cleanMap(r.tx),pending:cleanMap(r.pending)}});
 if(d.arrearsPlan&&typeof d.arrearsPlan==='object'&&!Array.isArray(d.arrearsPlan)&&okDate(d.arrearsPlan.start)){
  var _ap=d.arrearsPlan,_apDays=Math.max(1,Math.min(365,parseInt(_ap.days,10)||10));
  d.arrearsPlan={id:String(_ap.id||('ap-'+_ap.start)).slice(0,60),start:_ap.start,days:_apDays,
   createdAt:isFinite(+_ap.createdAt)&&+_ap.createdAt>0?+_ap.createdAt:0,future:_ap.future===true,
   rows:(Array.isArray(_ap.rows)?_ap.rows:[]).filter(function(r){return r&&typeof r==='object'&&r.aid&&isFinite(+r.arrears)&&+r.arrears>0}).slice(0,1000).map(function(r){
    var ar=r2(+r.arrears);return{aid:String(r.aid).slice(0,60),name:String(r.name||'').slice(0,200),arrears:ar,daily:r2(isFinite(+r.daily)&&+r.daily>0?+r.daily:ar/_apDays)}})};
 }else delete d.arrearsPlan;
 d.sel=null;tidyMarks(d);return d}
var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var _dnC={};function dayName(s){if(!okDate(s))return '';if(!_dnC)_dnC={};var r=_dnC[s];if(r===undefined){if(Object.keys(_dnC).length>800)_dnC={};r=_dnC[s]=DAYS[pd(s).getDay()]}return r}
function D(s){var n=dayName(s);return '<span class="dtcell">'+(n?'<small>'+n+'</small> ':'')+'<span class="num">'+esc(s)+'</span></span>'}
function parseDate(v){return Dates.parseEntryDate(v,today())}
function wdUpd(el){var w=el.parentNode.querySelector('.wd');if(w)w.textContent=dayName(parseDate(el.value))}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function workCfg(){var c=(db&&db.settings)||{};return{dayStart:Dates.validClock(c.dayStart,'02:00'),dayEntryCheck:Dates.validClock(c.dayEntryCheck,'00:00')}}
/* وصف يوم الشغل ديناميكي دايمًا من الإعدادات الحالية، مش نص ثابت */
function clock12(v){var m=/^(\d{2}):(\d{2})$/.exec(Dates.validClock(v,'02:00'));var h=+m[1];return (h%12||12)+':'+m[2]+' '+(h<12?'ص':'م')}
function workdayDesc(ds,dc){return 'يوم الشغل مفتوح لحد ما تقفّله بنفسك، واليوم الجديد يبدأ من لحظة التقفيل. لو عدّت '+clock12(ds)+' واليوم لسه مفتوح، هيظهر إشعار إجباري ويرجع كل 5 دقائق لو اخترت «مشاهدة بس» أو قفلته، ومش هتقدر تغيّر أي حاجة لحد ما تقفّل اليوم فعلًا. وإشعار نقص الإدخال يفحص من '+clock12(dc)+'.'}
function wdDescUpd(ds,dc){var e=document.getElementById('setWorkdayDesc');if(e)e.textContent=workdayDesc(ds,dc)}
/* «النهاردة» في البرنامج كله = يوم الشغل: قبل تبديل اليوم (02:00) يفضل امبارح التقويمي */
var _tdC={k:'',v:''};
function closedDaySet(){var s={};(db&&db.dayCloses||[]).forEach(function(r){if(r&&r.status==='closed')s[r.day]=1});return s}
/* يوم الشغل يدوي: يبدأ من لحظة تقفيل اليوم اللي قبله ويفضل مفتوحًا لحد
   تقفيله بنفسك. db.workday هو المرجع وبيتزامن، فتقفيل جهاز يقدّم اليوم
   عند التاني. لو اليوم الحالي مقفول أصلًا (وصل بالمزامنة) نتقدّم للي بعده. */
function currentWorkday(now){
 now=now||new Date();
 var wd=(db&&db.workday&&okDate(db.workday.day))?db.workday.day:Dates.workday(now,workCfg().dayStart);
 var closed=closedDaySet(),guard=0;
 while(closed[wd]&&guard++<3700)wd=Dates.addDays(wd,1);
 return wd}
function today(){
 if(!_tdC)_tdC={k:'',v:''};
 var n=new Date(),ds=(db&&db.settings&&db.settings.dayStart)||'';
 var k=n.getFullYear()+'-'+n.getMonth()+'-'+n.getDate()+' '+n.getHours()+':'+n.getMinutes()+'|'+ds+'|'+_dbV;
 if(_tdC.k===k)return _tdC.v;
 var v=currentWorkday(n);_tdC={k:k,v:v};return v}
function forcedCloseDue(now){
 if(!db||!db.accounts)return false;
 var wd=today();
 if(closedDaySet()[wd])return false;
 var ov=(db.workday&&db.workday.day===wd)?db.workday.deadlineOverride:0;
 return Dates.forcedCloseDue(now||new Date(),wd,workCfg().dayStart,ov)}
var _forcedNextAt=0,_forcedTimer=null,_forcedOpenFor='';
function forcedDlgOpen(){return _forcedOpenFor===today()&&typeof dlgEl!=='undefined'&&!!dlgEl&&dlgEl.style.display==='flex'}
function anyDlgOpen(){return typeof dlgEl!=='undefined'&&!!dlgEl&&dlgEl.style.display==='flex'}
function whatsNewDlgOpen(){return anyDlgOpen()&&dlgEl.textContent.indexOf('قائمة إيه الجديد')>-1}
function forcedSchedule(ms){
 if(_forcedTimer)clearTimeout(_forcedTimer);
 _forcedNextAt=Date.now()+ms;
 _forcedTimer=setTimeout(function(){_forcedTimer=null;_forcedNextAt=0;forcedMaybeShow()},ms)}
function forcedReset(){
 if(_forcedTimer)clearTimeout(_forcedTimer);
 _forcedTimer=null;_forcedNextAt=0;_forcedOpenFor=''}
function forcedMaybeShow(){
 if(document.body.classList.contains('locked')){forcedSchedule(30000);return}
 if(!forcedCloseDue()){forcedReset();return}
 if(forcedDlgOpen())return;
 if(anyDlgOpen()&&!whatsNewDlgOpen()){forcedSchedule(30000);return}
 if(Date.now()<_forcedNextAt){forcedSchedule(_forcedNextAt-Date.now());return}
 showForcedClose()}
function showForcedClose(){
 if(!forcedCloseDue()||forcedDlgOpen())return;
 if(anyDlgOpen()&&!whatsNewDlgOpen()){forcedSchedule(30000);return}
 var wd=today();
 if(_forcedTimer)clearTimeout(_forcedTimer);
 _forcedTimer=null;_forcedNextAt=0;_forcedOpenFor=wd;
 dlg('لازم تقفّل يوم الشغل الأول',
  '<p style="margin:0;line-height:1.9">عدّى آخر وقت لتقفيل يوم الشغل <b class="num">'+wd+'</b> ('+clock12(workCfg().dayStart)+') واليوم لسه مفتوح.</p>'+
  '<p style="margin:8px 0 0;line-height:1.9">لحد ما تقفّل اليوم، مش هتقدر تضيف أو تعدّل أو تحذف أو تنقل أي حاجة. المشاهدة والبحث والطباعة والتصدير شغالين عادي. ولو اخترت «مشاهدة بس» أو قفلت الإشعار، هيرجع بعد 5 دقائق لحد ما تقفّل اليوم فعلًا.</p>',
  [['مشاهدة بس'],['تقفيل اليوم دلوقتي','',function(){closeDaySel=wd;htab='close';db.sel=null;render();window.scrollTo(0,0)}]],1);
 dlgEl._onClose=function(){
  if(_forcedOpenFor===wd)_forcedOpenFor='';
  if(forcedCloseDue())forcedSchedule(5*60*1000);else forcedReset()}}
/* منع كل تغيير بعد آخر وقت للتقفيل لحد تقفيل اليوم */
function guardMutate(){
 if(!forcedCloseDue())return false;
 showForcedClose();return true}
/* التاريخ الأساسي: للموردين الدفع النهارده والفواتير والمرتجعات امبارح (المستثناة فواتيرها النهارده)، وموردين أخرى كل حركتها النهارده */
function entryDate(t,a){return Dates.entryDate(t,a,today())}
var FUTURE_DATE='التاريخ ده في المستقبل. اختار تاريخ النهارده أو يوم قبله.';
function pastDate(d){return Dates.pastDate(d,today())}
function posted(a,cutoff){return Accounts.posted(a,cutoff||today())}
var _fmtF=null;function fmt(n){var v=Math.round(Number(n||0)*100)/100;if(!isFinite(v))v=0;if(v===0)v=0;
 if(!_fmtF)_fmtF=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:true});
 return '<span class="num">'+_fmtF.format(v)+'</span>'}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function acc(){return db.accounts.find(function(a){return a.id===db.sel})}
var NAME={inv:'فاتورة',ret:'مرتجع',pay:'دفع',open:'رصيد سابق'};
/* رقم الدفع اتشال من الإدخال والعرض كله بقرار شريف: الرقم القديم يفضل
   في البيانات زي ما هو، بس ما يظهرش في أي شاشة أو بحث أو تصدير.
   رقم المرتجع هو رقم فاتورة البيع المرتبطة بيه، فبيظهر زي رقم الفاتورة. */
function dispNo(t){if(!t)return '';if(t.type==='pay')return String(t.rcpt||'');return (t.type==='inv'||t.type==='ret'||t.type==='open')?String(t.no||''):''}
function cellNo(t){var n=dispNo(t);return n?esc(n):(t&&(t.type==='inv'||t.type==='ret')?'—':'')}
/* المرتجع مرتبط بفاتورة بيع عند نفس الحساب: الرقم لازم يطابق فاتورة
   مسجلة عنده، ومرتجعات كتير على نفس الرقم مسموحة. */
function retInvOk(a,no,excludeId){no=String(no||'').trim();if(!a||!no)return false;
 return a.tx.some(function(x){return x.type==='inv'&&x.id!==excludeId&&String(x.no||'').trim()===no})}
function retNoErr(a,no,excludeId){
 if(!String(no||'').trim())return 'اكتب رقم الفاتورة المرتبطة بالمرتجع';
 if(!retInvOk(a,no,excludeId))return 'رقم الفاتورة ده مش موجود عند المورد ده، راجعه';
 return ''}
function markReq(el){if(!el)return;el.classList.add('reqErr');el.setAttribute('aria-invalid','true');el.focus()}
function clearReq(el){if(!el)return;el.classList.remove('reqErr');el.removeAttribute('aria-invalid')}
function confirmRet(a,items,date,go,onCancel){
 var total=r2(items.reduce(function(r,x){return r+x.amt},0));
 var rows=[['الحساب','<b>'+esc(a.name)+'</b>'],['التاريخ',D(date)]];
 if(items.length===1){
  rows.push(['رقم الفاتورة','<span class="num">'+esc(items[0].no||'')+'</span>'],
   ['المبلغ','<b class="c-ret">'+fmt(items[0].amt)+'</b>'],
   ['ملاحظة (إجبارية)',esc(items[0].note)]);
 }else{
  rows.push(['عدد المرتجعات','<span class="num">'+items.length+'</span>'],
   ['الإجمالي','<b class="c-ret">'+fmt(total)+'</b>']);
 }
 var body=delInfo(rows,'راجع المرتجع قبل ما يتم. الحفظ مش هيحصل غير لما تدوس «تأكيد المرتجع».');
 if(items.length>1){
  body+='<div class="tw kvWrap"><table class="kvTable"><tbody>'+items.map(function(x,i){
   return '<tr><th><span class="num">'+(i+1)+'</span> · فاتورة <span class="num">'+esc(x.no||'')+'</span> · <b class="c-ret">'+fmt(x.amt)+'</b></th><td>'+esc(x.note)+'</td></tr>'}).join('')+
   '</tbody></table></div>';
 }
 dlg(items.length>1?'تأكيد المرتجعات':'تأكيد المرتجع',body,
  [['إلغاء','sec',function(){if(onCancel)onCancel()}],['تأكيد المرتجع','',go]],items.length>1?1:0)}
function sign(t){return (t.type==='inv'||t.type==='open')?t.amount:-t.amount}
var _totC=new WeakMap();
function totals(a){var td=today(),c=_totC.get(a);
 if(c&&c.v===_dbV&&c.d===td&&c.n===a.tx.length)return c.r;
 var r=Accounts.totals(a,td);_totC.set(a,{v:_dbV,d:td,n:a.tx.length,r:r});return r}
var from='',to='',tab='st',listKind='inv',statementKind='all',arrearsOpen=false,editId=null,pgAll=false,PGN=15,hfl='',entryOpen=true;

var hq='';
function isO(a){return a.kind==='oth'}
function sups(){return Reports.suppliers(db.accounts)}
function oths(){return Reports.others(db.accounts)}
function selAcc(id){db.sel=id;pgAll=false;listKind='inv';statementKind='all';arrearsOpen=false;entryOpen=true;ftype='inv'}
/* تبويب الفواتير والمرتجعات اتلغى: أي حالة قديمة docs تتحول لكشف الحساب بالفلتر المناسب */
function normAccTab(){if(tab==='docs'){tab='st';statementKind=listKind==='ret'?'ret':'inv'}if(tab!=='mo')tab='st';if(['all','inv','ret','pay'].indexOf(statementKind)<0)statementKind='all'}
var _sortC=new WeakMap();
function sorted(a){var c=_sortC.get(a);
 if(c&&c.v===_dbV&&c.n===a.tx.length)return c.r;
 var r=posted(a).sort(function(x,y){return x.date<y.date?-1:x.date>y.date?1:(x.type==='open'?0:1)-(y.type==='open'?0:1)||x.ts-y.ts});
 _sortC.set(a,{v:_dbV,n:a.tx.length,r:r});return r}
function inRange(t){return !(from&&t.date<from)&&t.date<=(to||today())}
function statementRows(a){var open=0,run=0,list=[],sum={inv:0,ret:0,pay:0};sorted(a).forEach(function(t){var d=sign(t);if(t.date>(to||today()))return;run=r2(run+d);if(from&&t.date<from){open=run;return}list.push({t:t,run:run});var k=t.type==='open'?(t.amount>=0?'inv':'pay'):t.type;sum[k]=r2(sum[k]+Math.abs(t.amount))});return {open:open,last:run,list:list,sum:sum}}

var _prnRows=false;
/* دخول الصفحة: أول 15 صف يترسموا على طول والباقي على دفعات بعد أول رسم،
   عشان لحظة الدخول ما تقفش على رسم 40 صف مرة واحدة. الطباعة بتبني الكل. */
var _defQ=[],_defTok=0;
function deferChunks(id,rows){
 /* أول دفعة على طول عشان الصفحة ما تفتحش فاضية والضغطة السريعة ما تضيعش،
    والباقي على دفعات بعد أول رسم. */
 var chunks=[];for(var i=0;i<rows.length;i+=15)chunks.push(rows.slice(i,i+15).join(''));
 if(chunks.length>1)_defQ.push({id:id,html:chunks.slice(1)});
 return chunks[0]||''}
function flushDefer(){
 var tok=++_defTok,q=_defQ;_defQ=[];if(!q.length)return;
 var step=function(){if(tok!==_defTok)return;var job=q[0];if(!job)return;
  var el=document.getElementById(job.id);
  if(!el){q.shift();step();return}
  var chunk=job.html.shift();if(chunk)el.insertAdjacentHTML('beforeend',chunk);
  if(!job.html.length)q.shift();
  if(q.length)requestAnimationFrame(step)};
 requestAnimationFrame(step)}

/* مراجعة المورد: آخر مرجع بتاريخ كشف المورد ورصيده، من غير معاد ثابت.
   المطابقة حركة حركة: المتعلّم عليه بس يروح «الأقدم»، واللي ما اتعلّمش
   يفضل باين ويترحّل للمراجعة الجاية. اللقطة بتحفظ بصمة كل حركة، فأي
   إضافة أو تعديل أو حذف بعدها في فترة المراجعة يبان تنبيه وما يضيعش. */
function revFp(t){return [t.date,t.type,r2(t.amount),String(t.no||''),String(t.rcpt||''),String(t.note||''),String(t.pm||'')]}
function revList(a){return (db.reviews||[]).filter(function(r){return r.aid===a.id})
 .sort(function(x,y){return x.ts-y.ts||(x.date<y.date?-1:1)})}
function lastReview(a){var l=revList(a);return l.length?l[l.length-1]:null}
var REV_KIND={timing:'توقيت',ours:'غلط عندنا',supplier:'غلط عند المورد'};
/* فرق الكسور أقل من جنيه ما يتحسبش: ما يوقفش الاعتماد ولا يطلب سبب */
function revSmallDiff(diff){return diff!==0&&Math.abs(diff)<1}
function reviewState(a){
 var rev=lastReview(a),clean={},pending={},alerts=[];
 if(!rev)return{rev:null,clean:clean,pending:pending,alerts:alerts};
 var seen={};
 a.tx.forEach(function(t){
  if(t.date>today())return;
  var fp=rev.tx&&rev.tx[t.id],pp=rev.pending&&rev.pending[t.id];
  if(fp){
   seen[t.id]=1;
   if(JSON.stringify(fp)===JSON.stringify(revFp(t)))clean[t.id]=1;
   else alerts.push({kind:'changed',t:t});
  }else if(pp){
   seen[t.id]=1;
   if(JSON.stringify(pp)===JSON.stringify(revFp(t)))pending[t.id]=1;
   else alerts.push({kind:'changed',t:t});
  }else if(t.date<=rev.date)alerts.push({kind:'added',t:t});
 });
 [rev.tx||{},rev.pending||{}].forEach(function(m){
  Object.keys(m).forEach(function(id){
   if(!seen[id]&&!a.tx.some(function(t){return t.id===id}))
    alerts.push({kind:'missing',id:id,fp:m[id]});
  })});
 return{rev:rev,clean:clean,pending:pending,alerts:alerts};
}
function revAlertIds(rs){var o={};rs.alerts.forEach(function(x){if(x.t)o[x.t.id]=1});return o}
function balanceAt(a,date){var run=0;sorted(a).forEach(function(t){if(t.date<=date)run=r2(run+sign(t))});return run}
function revDaysAgo(date){var ms=pd(today())-pd(date);return Math.max(0,Math.round(ms/86400000))}
function reviewStrip(a){
 if(isO(a))return '';
 var rs=reviewState(a),rev=rs.rev,pendN=Object.keys(rs.pending).length;
 var info=rev?D(rev.date)+' · الرصيد وقتها '+fmt(rev.balance)+' · من <span class="num">'+revDaysAgo(rev.date)+'</span> يوم'
   +(rev.diff?(revSmallDiff(rev.diff)&&!rev.diffKind?' · فرق كسور متجاهل '+fmt(rev.diff):' · فرق '+fmt(rev.diff)+(rev.diffKind?' ('+REV_KIND[rev.diffKind]+')':'')+(rev.reason?' — '+esc(rev.reason):'')):'')
   +(pendN?' · <span class="num">'+pendN+'</span> حركة لسه ما ظهرتش عند المورد':'')
  :'لسه مفيش مراجعة مع المورد ده';
 var mgr=(typeof isMgr==='function'&&isMgr());
 var h='<div class="np revStrip" id="revStrip"><div class="revInfo"><b>آخر مراجعة</b><small>'+info+'</small></div>'+
  (mgr?'<div class="revActs">'+(rev?'<button type="button" class="sec" id="revUndo">تراجع عن آخر مراجعة</button>':'')+
  '<button type="button" class="sec revNew" id="revNew">مراجعة جديدة</button></div>':'')+'</div>';
 if(rs.alerts.length){
  var names=rs.alerts.slice(0,4).map(function(x){
   if(x.kind==='missing')return 'حركة اتحذفت أو اتنقلت بعد المراجعة ('+esc(x.fp[0]||'')+')';
   return (x.kind==='added'?'حركة اتضافت بتاريخ قبل آخر مراجعة: ':'حركة اتعدلت بعد آخر مراجعة: ')+esc(fmtTx(x.t));
  }).join(' · ');
  h+='<div class="np revAlert" role="alert"><b>تنبيه بعد آخر مراجعة:</b> '+names+
   (rs.alerts.length>4?' · و'+(rs.alerts.length-4)+' غيرها':'')+
   '<small>الحركات دي باينة في الكشف ومش هتروح في «الأقدم» لحد ما تراجع تاني أو تتراجع عن آخر مراجعة.</small></div>';
 }
 return h;
}
function openReview(){
 if(guardMutate())return;
 var a=acc();if(!a||isO(a))return;
 if(!isMgr()){deny();return}
 var rs=reviewState(a),rev=rs.rev,checked={};
 var body='<p class="revIntro">علّم على كل حركة موجودة في كشف المورد. اللي ما يتعلمش هو الفرق، وهيفضل باين ويترحّل للمراجعة الجاية. المراجعة بتغطي من بعد آخر مرجع لحد تاريخ الكشف، مهما كانت المدة.</p>'+
  '<div class="revGrid">'+
  '<div class="f"><label>تاريخ كشف المورد<small class="wd">'+dayName(today())+'</small></label><input class="en dt" id="revDate" maxlength="10" value="'+today()+'"></div>'+
  '<div class="f"><label>رصيد البرنامج في التاريخ ده</label><input class="en" id="revProg" readonly tabindex="-1"></div>'+
  '<div class="f"><label for="revSup">رصيد كشف المورد</label><div class="revSupRow"><input class="en" id="revSup" inputmode="decimal" placeholder="0.00">'+
  '<button type="button" class="sec" id="revSame" title="ملء رصيد كشف المورد برصيد البرنامج الحالي">مطابق</button></div></div>'+
   '<div class="f"><label>الفرق</label><input class="en" id="revDiff" readonly tabindex="-1"></div></div>'+
  '<div id="revDiffNote" class="revDiffNote" role="status" hidden></div>'+
  '<div class="revTools"><div class="f revSearch"><label for="revSearch">بحث برقم الفاتورة</label><input id="revSearch" inputmode="numeric" placeholder="اكتب رقم الفاتورة"></div>'+
  '<button type="button" class="sec" id="revAll">تعليم الكل</button>'+
  '<button type="button" class="sec" id="revNone">إلغاء التعليم</button>'+
  '<button type="button" class="sec" id="revAddBtn">إضافة حركة ناقصة</button></div>'+
  '<div id="revAdd" class="revAdd" hidden>'+
   '<div class="f"><label>النوع</label><select id="revAddType"><option value="inv">فاتورة</option><option value="pay">دفع</option><option value="ret">مرتجع</option></select></div>'+
   '<div class="f"><label>التاريخ<small class="wd"></small></label><input class="en dt" id="revAddDate" maxlength="10"></div>'+
   '<div class="f"><label id="revAddNoL">رقم الفاتورة</label><input id="revAddNo"></div>'+
   '<div class="f"><label>المبلغ</label><input class="en" id="revAddAmt" inputmode="decimal" placeholder="0.00"></div>'+
   '<div class="f revAddNote"><label>ملاحظة</label><input id="revAddNote"></div>'+
   '<label class="revCheckLbl"><input type="checkbox" id="revAddInSup" checked> موجودة في كشف المورد</label>'+
   '<button type="button" class="sec" id="revAddSave">إضافة الحركة</button></div>'+
  '<div id="revMoves" class="revMoves"></div>'+
  '<div class="revReasonGrid"><div class="f"><label for="revKind">سبب الفرق</label><select id="revKind"><option value="">اختار السبب</option>'+
  '<option value="timing">توقيت</option><option value="ours">غلط عندنا</option><option value="supplier">غلط عند المورد</option></select></div>'+
  '</div>'+
  '<div id="revErr" class="revErr"></div>';
 function periodMoves(date){
  return sorted(a).filter(function(t){return t.date<=date&&!rs.clean[t.id]});
 }
 dlg('مراجعة جديدة — '+esc(a.name),body,[['إلغاء'],['اعتماد المراجعة','',function(){
   var date=parseDate(document.getElementById('revDate').value);
   var supRaw=document.getElementById('revSup').value.trim();
   var sup=r2(calcVal(supRaw));
   var kind=document.getElementById('revKind').value;
   var err=document.getElementById('revErr');
   if(!okDate(date)||date>today()){err.textContent='اكتب تاريخ كشف صحيح، النهارده أو قبله';return false}
   if(rev&&date<rev.date){err.textContent='تاريخ الكشف قبل آخر مراجعة، راجعه';return false}
   if(!supRaw||isNaN(sup)){err.textContent='اكتب رصيد كشف المورد';document.getElementById('revSup').focus();return false}
   var moves=periodMoves(date);
   var unmatched=moves.filter(function(t){return !checked[t.id]});
   var bal=balanceAt(a,date),diff=r2(bal-sup);
   if((Math.abs(diff)>=1||unmatched.length)&&!kind){
    err.textContent='فيه فرق أو حركات ما اتعلمتش، اختار سبب الفرق قبل الاعتماد';
    document.getElementById('revKind').focus();return false}
   var tx={},pending={};
   a.tx.forEach(function(t){
    if(t.date<=date&&rs.clean[t.id])tx[t.id]=revFp(t)});
   moves.forEach(function(t){
    if(checked[t.id])tx[t.id]=revFp(t);else pending[t.id]=revFp(t)});
   var rec={id:'rev-'+uid(),aid:a.id,date:date,balance:bal,supplierBalance:sup,diff:diff,
    diffKind:(Math.abs(diff)>=1||unmatched.length)?kind:'',reason:'',
    ts:Date.now(),by:curU(),tx:tx,pending:pending};
   (db.reviews=db.reviews||[]).push(rec);
   lg('مراجعة مورد',a.name,date+' · رصيد '+bal+' · متطابق '+(moves.length-unmatched.length)+'/'+moves.length+
    (diff?(rec.diffKind?' · فرق '+diff+' · '+REV_KIND[rec.diffKind]:' · فرق كسور متجاهل '+diff):''));
   audit('مراجعة مورد',a,null,rev?{date:rev.date,balance:rev.balance}:null,
    {date:date,balance:bal,supplierBalance:sup,diff:diff,diffKind:rec.diffKind,unmatched:unmatched.length},rec.diffKind?REV_KIND[rec.diffKind]:'',false);
   pgAll=false;save();render();toast('اتعتمدت المراجعة وبقت آخر مرجع');
  }]],1);
 var upd=function(){
  var dateEl=document.getElementById('revDate');if(!dateEl)return;
  /* إعادة بناء القائمة كانت بترجع التمرير لأولها مع كل تعليم.
     نحفظ مكان قائمة الحركات وجسم النافذة والعنصر اللي عليه التركيز،
     ونرجعهم بعد الرسم عشان شريف يفضل في مكانه. */
  var oldList=document.querySelector('#revMoves .revList');
  var oldBody=document.querySelector('#dlg .dbody');
  var keepList=oldList?oldList.scrollTop:0,keepBody=oldBody?oldBody.scrollTop:0;
  var keepWin=window.scrollY||0;
  var dlgBox=document.querySelector('#dlg .dbox'),keepBox=dlgBox?dlgBox.scrollTop:0;
  var keepDlg=dlgEl?dlgEl.scrollTop:0;
  var act=document.activeElement,keepFocus=null;
  if(act&&act.dataset&&act.dataset.revcheck)keepFocus='[data-revcheck="'+act.dataset.revcheck+'"]';
  else if(act&&act.dataset&&act.dataset.revamt)keepFocus='[data-revamt="'+act.dataset.revamt+'"]';
  var anchor=null,anchorOff=0;
  if(oldList){
   var lr=oldList.getBoundingClientRect();
   var rows0=oldList.querySelectorAll('[data-revrow]');
   for(var ai=0;ai<rows0.length;ai++){
    var rr=rows0[ai].getBoundingClientRect();
    if(rr.bottom>lr.top+1){anchor=rows0[ai].dataset.revrow;anchorOff=rr.top-lr.top;break}
   }
  }
  var date=parseDate(dateEl.value);
  var ok=okDate(date)&&date<=today();
  var bal=ok?balanceAt(a,date):0;
  document.getElementById('revProg').value=ok?bal.toFixed(2):'';
  var supRaw=document.getElementById('revSup').value.trim(),sup=r2(calcVal(supRaw));
  var diffNow=(ok&&supRaw&&!isNaN(sup))?r2(bal-sup):null;
  document.getElementById('revDiff').value=diffNow===null?'':diffNow.toFixed(2);
  var diffNote=document.getElementById('revDiffNote');
  if(diffNote){
   var small=diffNow!==null&&revSmallDiff(diffNow);
   diffNote.hidden=!small;
   diffNote.innerHTML=small?'فرق كسور <b>'+fmt(diffNow)+'</b> أقل من جنيه، متجاهل ومش هيوقف الاعتماد ولا هيطلب سبب فرق.':'';
  }
  var q=(document.getElementById('revSearch').value||'').trim();
  var moves=ok?periodMoves(date):[];
  var shown=q?moves.filter(function(t){return String(dispNo(t)||t.no||'').indexOf(q)>-1}):moves;
  var unmatched=moves.filter(function(t){return !checked[t.id]});
  var reasonGrid=document.querySelector('#dlg .revReasonGrid');
  if(reasonGrid)reasonGrid.hidden=!(diffNow===null||Math.abs(diffNow)>=1||unmatched.length);
  var unSum=r2(unmatched.reduce(function(r,t){return r+sign(t)},0));
  /* التعليم نفسه ما يعيدش بناء القائمة أصلًا: إعادة البناء بتشيل الصف
     اللي عليه التركيز وبتخلي المتصفح يحرّك السكرول، وحفظ المكان بعدها
     ما نفعش على جهاز شريف. لو نفس الحركات معروضة، نحدّث الصفوف
     والعدادات في مكانها من غير لمس أي عنصر أو سكرول. */
  var shownRev=shown.slice().reverse();
  var oldRows=oldList?oldList.querySelectorAll('[data-revrow]'):[];
  var sameSet=!!oldList&&oldRows.length===shownRev.length&&shownRev.every(function(t,i){
   return oldRows[i].dataset.revrow===t.id});
  var countEl=document.getElementById('revCount'),sumEl=document.getElementById('revSummary');
  if(sameSet&&countEl&&sumEl){
   shownRev.forEach(function(t,i){
    var on=!!checked[t.id],row=oldRows[i];
    row.classList.toggle('on',on);row.classList.toggle('off',!on);
    var cb=row.querySelector('[data-revcheck]');if(cb&&cb.checked!==on)cb.checked=on;
    var am=row.querySelector('[data-revamt]');
    if(am&&document.activeElement!==am)am.value=Math.abs(t.amount).toFixed(2);
   });
   countEl.innerHTML='حركات الفترة من بعد آخر مراجعة لحد تاريخ الكشف: <span class="num">'+moves.length+'</span>'+
    ' · متعلم <span class="num">'+(moves.length-unmatched.length)+'</span>';
   sumEl.innerHTML=unmatched.length?'<div class="revUnmatched" role="status">اللي ما اتعلمش: <b class="num">'+unmatched.length+'</b> حركة بمبلغ <b>'+fmt(unSum)+'</b> — دي الفرق، وهتفضل باينة وتترحّل للمراجعة الجاية لحد ما تظهر عند المورد أو تتصلح.</div>'
    :(moves.length?'<div class="revMatched" role="status">كل حركات الفترة متعلمة وموجودة في كشف المورد.</div>':'');
   return;
  }
  var rows=shownRev.map(function(t){
   var on=!!checked[t.id];
   return '<div class="revRow'+(on?' on':' off')+'" data-revrow="'+t.id+'">'+
    '<label class="revTick" title="موجودة في كشف المورد"><input type="checkbox" data-revcheck="'+t.id+'" aria-label="موجودة في كشف المورد"'+(on?' checked':'')+'></label>'+
    '<div class="revRowMain"><b class="c-'+t.type+'">'+NAME[t.type]+(dispNo(t)?' <span class="num">'+esc(dispNo(t))+'</span>':'')+'</b>'+
    '<small>'+D(t.date)+(rs.pending[t.id]?' · لسه ما ظهرتش عند المورد':'')+(t.note?' · '+esc(t.note):'')+'</small></div>'+
    '<label class="revAmt"><input class="en" inputmode="decimal" aria-label="المبلغ" data-revamt="'+t.id+'" value="'+Math.abs(t.amount).toFixed(2)+'"></label></div>'}).join('');
  document.getElementById('revMoves').innerHTML=
   '<b id="revCount">حركات الفترة من بعد آخر مراجعة لحد تاريخ الكشف: <span class="num">'+moves.length+'</span>'+
   ' · متعلم <span class="num">'+(moves.length-unmatched.length)+'</span></b>'+
   (rows?'<div class="revListHead" aria-hidden="true"><span>موجودة في كشف المورد</span><span>المبلغ</span></div><div class="revList">'+rows+'</div>'
    :'<p class="revNone">'+(q?'مفيش حركة برقم الفاتورة ده في الفترة.':'مفيش حركات جديدة بعد آخر مراجعة لحد التاريخ ده.')+'</p>')+
   '<div id="revSummary">'+
   (unmatched.length?'<div class="revUnmatched" role="status">اللي ما اتعلمش: <b class="num">'+unmatched.length+'</b> حركة بمبلغ <b>'+fmt(unSum)+'</b> — دي الفرق، وهتفضل باينة وتترحّل للمراجعة الجاية لحد ما تظهر عند المورد أو تتصلح.</div>'
    :(moves.length?'<div class="revMatched" role="status">كل حركات الفترة متعلمة وموجودة في كشف المورد.</div>':''))+'</div>';
  var newList=document.querySelector('#revMoves .revList');
  if(newList){
   var anchorRow=anchor?newList.querySelector('[data-revrow="'+anchor+'"]'):null;
   if(anchorRow){
    var nlr=newList.getBoundingClientRect(),nrr=anchorRow.getBoundingClientRect();
    newList.scrollTop+=nrr.top-nlr.top-anchorOff;
   }else newList.scrollTop=Math.min(keepList,Math.max(0,newList.scrollHeight-newList.clientHeight));
  }
  var restoreScroll=function(){
   var nl=document.querySelector('#revMoves .revList');
   if(nl&&anchor){var ar=nl.querySelector('[data-revrow="'+anchor+'"]');
    if(ar){var lr2=nl.getBoundingClientRect(),rr2=ar.getBoundingClientRect();
     nl.scrollTop+=rr2.top-lr2.top-anchorOff}}
   var nb=document.querySelector('#dlg .dbody');if(nb)nb.scrollTop=keepBody;
   var bx=document.querySelector('#dlg .dbox');if(bx)bx.scrollTop=keepBox;
   if(dlgEl)dlgEl.scrollTop=keepDlg;
   if(Math.abs((window.scrollY||0)-keepWin)>0)window.scrollTo(0,keepWin);
  };
  restoreScroll();
  if(keepFocus){
   var nf=document.querySelector('#revMoves '+keepFocus);
   if(nf)nf.focus({preventScroll:true});
  }
  /* المتصفح ممكن يحرّك السكرول بعد الرسم بسبب تثبيت التمرير،
     فنرجّع الأماكن مرة كمان في الإطار اللي بعده */
  requestAnimationFrame(restoreScroll);
 };
 ['revDate','revSup','revSearch'].forEach(function(id){
  var e=document.getElementById(id);e.addEventListener('input',upd);e.addEventListener('change',upd)});
 document.getElementById('revAll').onclick=function(){
  var date=parseDate(document.getElementById('revDate').value);
  if(okDate(date))periodMoves(date).forEach(function(t){checked[t.id]=1});upd()};
 document.getElementById('revNone').onclick=function(){checked={};upd()};
 document.getElementById('revSame').onclick=function(){
  var date=parseDate(document.getElementById('revDate').value);
  var err=document.getElementById('revErr');
  if(!okDate(date)||date>today()){err.textContent='اكتب تاريخ كشف صحيح الأول';return}
  document.getElementById('revSup').value=balanceAt(a,date).toFixed(2);
  err.textContent='';upd()};
 document.getElementById('revMoves').addEventListener('change',function(e){
  var c=e.target.closest&&e.target.closest('[data-revcheck]');
  if(c){if(c.checked)checked[c.dataset.revcheck]=1;else delete checked[c.dataset.revcheck];upd();return}
  var am=e.target.closest&&e.target.closest('[data-revamt]');
  if(am){
   var t=a.tx.find(function(x){return x.id===am.dataset.revamt});if(!t)return;
   var v=r2(calcVal(am.value)),err=document.getElementById('revErr');
   if(!(v>0)){err.textContent='اكتب مبلغًا أكبر من صفر';am.value=Math.abs(t.amount).toFixed(2);return}
   if(v!==Math.abs(t.amount)){
    var old=txSnap(t);t.amount=t.type==='open'?(t.amount<0?-v:v):v;t.up=Date.now();
    lg('تعديل حركة من المراجعة',a.name,fmtTx(t));
    audit('تعديل حركة من المراجعة',a,t,old,txSnap(t),'تصحيح مبلغ أثناء مطابقة كشف المورد',false);
    save();err.textContent='';toast('اتعدل المبلغ')}
   upd()}
 });
 var addBox=document.getElementById('revAdd');
 document.getElementById('revAddBtn').onclick=function(){
  addBox.hidden=!addBox.hidden;
  if(!addBox.hidden){
   var dEl=document.getElementById('revAddDate');
   if(!dEl.value)dEl.value=parseDate(document.getElementById('revDate').value)||today();
   wdUpd(dEl);document.getElementById('revAddNo').focus()}};
 document.getElementById('revAddType').onchange=function(e){
  document.getElementById('revAddNoL').textContent=e.target.value==='pay'?'رقم الإيصال (اختياري)':'رقم الفاتورة'};
 document.getElementById('revAddSave').onclick=function(){
  var err=document.getElementById('revErr');
  var type=document.getElementById('revAddType').value;
  var date=parseDate(document.getElementById('revAddDate').value);
  var stmtDate=parseDate(document.getElementById('revDate').value);
  var no=document.getElementById('revAddNo').value.trim();
  var amt=r2(calcVal(document.getElementById('revAddAmt').value));
  var note=document.getElementById('revAddNote').value.trim();
  if(!okDate(date)||date>today()){err.textContent='اكتب تاريخ حركة صحيح، النهارده أو قبله';return}
  if(okDate(stmtDate)&&date>stmtDate){err.textContent='تاريخ الحركة بعد تاريخ كشف المورد، راجعه';return}
  if(!(amt>0)){err.textContent='اكتب مبلغًا أكبر من صفر';return}
  if(type==='inv'&&!no){err.textContent='اكتب رقم الفاتورة';return}
  if(type==='ret'){var rne=retNoErr(a,no,null);if(rne){err.textContent=rne;return}
   if(!note){err.textContent='ملاحظة المرتجع إجبارية، اكتبها الأول';return}}
  if(!guardTx(a,{type:type,date:date}))return;
  var nt={id:uid(),ts:Date.now(),type:type,no:type==='pay'?'':no,date:date,amount:amt,note:note};
  if(type==='pay'&&no)nt.rcpt=no;
  a.tx.push(nt);
  if(document.getElementById('revAddInSup').checked)checked[nt.id]=1;
  lg('إضافة حركة من المراجعة',a.name,fmtTx(nt));
  audit('إضافة '+NAME[type]+' من المراجعة',a,nt,null,txSnap(nt),'حركة ناقصة ظهرت في مطابقة كشف المورد',false);
  save();err.textContent='';
  document.getElementById('revAddNo').value='';document.getElementById('revAddAmt').value='';
  document.getElementById('revAddNote').value='';addBox.hidden=true;upd();toast('اتضافت الحركة في المطابقة')};
 upd();
 var sup=document.getElementById('revSup');if(sup)sup.focus();
}
function undoReview(){
 if(guardMutate())return;
 var a=acc();if(!a)return;
 if(!isMgr()){deny();return}
 var rev=lastReview(a);if(!rev)return;
 ask('التراجع عن آخر مراجعة بتاريخ '+rev.date+'؟ الحركات اللي اتراجعت هترجع تبان في الكشف.',function(){
  db.reviews=(db.reviews||[]).filter(function(r){return r.id!==rev.id});
  lg('تراجع عن مراجعة مورد',a.name,rev.date);
  audit('تراجع عن مراجعة مورد',a,null,{date:rev.date,balance:rev.balance},null,'تراجع عن آخر مراجعة',true);
  pgAll=false;save();render();toast('اتراجعت عن آخر مراجعة');
 },'تراجع عن المراجعة','dng');
}
function statement(a){
 var v=statementRows(a),open=v.open,list=v.list,s=v.sum,last=v.last;
 var h='<div class="tw mobileRowsWrap"><table class="statementTable mobileRows"><colgroup><col style="width:18%"><col style="width:12%"><col style="width:10%"><col style="width:11%"><col style="width:11%"><col style="width:11%"><col style="width:13%"><col style="width:14%"></colgroup><thead><tr><th>التاريخ</th><th>البيان</th><th>الرقم</th><th>فواتير</th><th>مرتجعات</th><th>دفع</th><th>الرصيد</th><th class="np"></th></tr></thead>';
 var rs=reviewState(a),alertIds=revAlertIds(rs);
 var hideRev=!!(rs.rev&&!pgAll&&!from&&!to&&!_prnRows);
 var vis=hideRev?list.filter(function(x){return !rs.clean[x.t.id]}):list;
 var revHidden=hideRev?list.length-vis.length:0;
 if(hideRev){s={inv:0,ret:0,pay:0};vis.forEach(function(x){var k=x.t.type==='open'?(x.t.amount>=0?'inv':'pay'):x.t.type;s[k]=r2(s[k]+Math.abs(x.t.amount))})}
 var openRow=from?'<tr><td>'+D(from)+'</td><td>رصيد سابق</td><td></td><td></td><td></td><td></td><td data-label="الرصيد"><b>'+fmt(open)+'</b></td><td class="np"></td></tr>'
  :(hideRev?'<tr class="revOpenRow"><td>'+D(rs.rev.date)+'</td><td>رصيد آخر مراجعة</td><td></td><td></td><td></td><td></td><td data-label="الرصيد"><b>'+fmt(rs.rev.balance)+'</b></td><td class="np"></td></tr>':'');
 var pageHide=(!pgAll&&vis.length>PGN)?vis.length-PGN:0;
 var hideN=revHidden+pageHide;
 var rowH=function(x,btn){var q=x.t,ck=q.type==='open'?(q.amount>=0?'inv':'pay'):q.type,av=Math.abs(q.amount);
  return '<tr><td data-label="التاريخ">'+D(q.date)+'</td><td data-label="البيان">'+NAME[q.type]+pmTxt(q)+(alertIds[q.id]?' <span class="revBadge">بعد المراجعة</span>':rs.pending[q.id]?' <span class="revBadge revPend">لسه ما ظهرتش عند المورد</span>':'')+(q.note?' - '+esc(q.note):'')+'</td><td data-label="الرقم">'+cellNo(q)+'</td>'+
  ['inv','ret','pay'].map(function(k){return '<td class="c-'+k+'" data-label="'+NAME[k]+'">'+(ck===k?fmt(av):'')+'</td>'}).join('')+
  '<td data-label="الرصيد"><b>'+fmt(x.run)+'</b></td><td class="np rowActions">'+(btn?'<span class="ract"><button class="del ed" data-edit="'+q.id+'">تعديل</button>'+(q.type==='open'?'':'<button class="del ed" data-move="'+q.id+'">نقل</button>')+'<button class="del" data-del="'+q.id+'">حذف</button></span>':'')+'</td></tr>'};
 if(!vis.length&&!from)h+='<tbody><tr><td colspan="8" class="empty">'+emp(hideRev?'لا توجد حركات بعد آخر مراجعة':'لا توجد حركات بعد',hideRev?'اللي اتراجع موجود في «عرض الأقدم» تحت':'سجّل أول فاتورة أو دفعة من كارت «إضافة حركة» اللي فوق')+'</td></tr>'+(hideRev?openRow:'')+'</tbody>';
 else{
  /* على الشاشة: الأحدث فوق | في الطباعة والـPDF: الأقدم فوق (ترتيب طبيعي) */
  var scrRows=[],prn='',k;
  for(k=vis.length-1;k>=pageHide;k--)scrRows.push(rowH(vis[k],1));
  if(_prnRows)for(k=0;k<list.length;k++)prn+=rowH(list[k],0);
  var scr=_prnRows?scrRows.join(''):deferChunks('scrRows',scrRows);
  h+='<tbody class="scr" id="scrRows">'+scr+'</tbody>'+(openRow?'<tbody class="scr">'+openRow+'</tbody>':'')+'<tbody class="prn">'+openRow+prn+'</tbody>';
 }
 h+='<tfoot><tr><th colspan="3">'+(hideRev?'الإجمالي بعد آخر مراجعة':'الإجمالي في الفترة')+'</th><th data-label="فواتير">'+fmt(s.inv)+'</th><th data-label="مرتجعات">'+fmt(s.ret)+'</th><th data-label="دفع">'+fmt(s.pay)+'</th><th data-label="الرصيد">'+fmt(last)+'</th><th class="np"></th></tr></tfoot></table></div>'+(hideN?'<div class="np" style="text-align:center;margin:8px"><button class="sec" data-pg="1">عرض الأقدم ('+hideN+' حركة)</button></div>'
  :(pgAll&&rs.rev&&!from&&!to?'<div class="np" style="text-align:center;margin:8px"><button class="sec" data-pghide="1">إخفاء المراجَع والأقدم</button></div>':''));
 return h;
}

function listMatch(t,type){return t.type===type||(t.type==='open'&&((type==='inv'&&t.amount>0)||(type==='pay'&&t.amount<0)))}
function listOf(a,type){
 var l=sorted(a).filter(function(t){return listMatch(t,type)&&inRange(t)}),sum=0,hasNo=(type==='inv'||type==='ret'||(type==='pay'&&(a.payRcpt||l.some(function(t){return t.rcpt})))),noLbl=type==='pay'?'رقم الإيصال':'رقم الفاتورة';
 var h='<div class="tw mobileRowsWrap"><table class="mobileRows listRows"><colgroup>'+(hasNo?'<col style="width:20%"><col style="width:14%"><col style="width:14%"><col style="width:32%"><col style="width:20%">':'<col style="width:22%"><col style="width:17%"><col style="width:41%"><col style="width:20%">')+'</colgroup><thead><tr><th>التاريخ</th><th>المبلغ</th>'+(hasNo?'<th>'+noLbl+'</th>':'')+'<th>ملاحظة</th><th class="np"></th></tr></thead>';
 var rs=reviewState(a),alertIds=revAlertIds(rs);
 var hideRev=!!(rs.rev&&!pgAll&&!from&&!to&&!_prnRows);
 var vis=hideRev?l.filter(function(q){return !rs.clean[q.id]}):l;
 var revHidden=hideRev?l.length-vis.length:0;
 var pageHide=(!pgAll&&vis.length>PGN)?vis.length-PGN:0;
 var hN=revHidden+pageHide;
 vis.forEach(function(q){sum+=Math.abs(q.amount)});
 var rowH=function(q,btn){var av=Math.abs(q.amount);
  return '<tr><td data-label="التاريخ">'+D(q.date)+'</td><td class="c-'+type+'" data-label="المبلغ">'+fmt(av)+'</td>'+(hasNo?'<td data-label="'+noLbl+'">'+(q.type==='open'?'رصيد سابق':cellNo(q))+'</td>':'')+'<td data-label="ملاحظة">'+(alertIds[q.id]?'<span class="revBadge">بعد المراجعة</span> ':rs.pending[q.id]?'<span class="revBadge revPend">لسه ما ظهرتش عند المورد</span> ':'')+esc(q.note)+'</td><td class="np rowActions">'+(btn?'<span class="ract"><button class="del ed" data-edit="'+q.id+'">تعديل</button>'+(q.type==='open'?'':'<button class="del ed" data-move="'+q.id+'">نقل</button>')+'<button class="del" data-del="'+q.id+'">حذف</button></span>':'')+'</td></tr>'};
 if(!vis.length)h+='<tbody><tr><td colspan="'+(hasNo?5:4)+'" class="empty">'+emp(hideRev?'لا توجد حركات بعد آخر مراجعة':'لا توجد بيانات',hideRev?'اللي اتراجع موجود في «عرض الأقدم» تحت':'')+'</td></tr></tbody>';
 else{
  var scrRows=[],prn='',k;
  for(k=vis.length-1;k>=pageHide;k--)scrRows.push(rowH(vis[k],1));
  if(_prnRows)for(k=0;k<l.length;k++)prn+=rowH(l[k],0);
  var scr=_prnRows?scrRows.join(''):deferChunks('scrRows',scrRows);
  h+='<tbody class="scr" id="scrRows">'+scr+'</tbody><tbody class="prn">'+prn+'</tbody>';
 }
 return h+'<tfoot><tr><th>الإجمالي</th><th data-label="المبلغ">'+fmt(sum)+'</th><th colspan="'+(hasNo?3:2)+'"></th></tr></tfoot></table></div>'+(hN?'<div class="np" style="text-align:center;margin:8px"><button class="sec" data-pg="1">عرض الأقدم ('+hN+' سطر)</button></div>'
  :(pgAll&&rs.rev&&!from&&!to?'<div class="np" style="text-align:center;margin:8px"><button class="sec" data-pghide="1">إخفاء المراجَع والأقدم</button></div>':''));
}

/* بحث الحسابات الحقيقي (#hq) بيتنقل لصفحة القوائم بس، وبراها بيتركن مخفي
   في #searchPark من غير ما البحث أو قيمته يضيعوا. */
function parkAccountSearch(){
 var box=document.getElementById('accountSearch');if(!box)return;
 var park=document.getElementById('searchPark');
 if(!park){park=document.createElement('div');park.id='searchPark';document.body.appendChild(park)}
 park.hidden=true;park.appendChild(box)}
function renderMain(){
 normAccTab();
 var a=acc(),m=document.getElementById('main');
 parkAccountSearch();
 if(!a){renderHome(m);return}
 var o=isO(a),t=totals(a),ag0=o?{arrears:0}:aging(a);
 var h='<div class="page"><div class="card np accHead"><div class="accHeadMain"><h1>'+esc(a.name)+'</h1>'+accInfoH(a)+'</div><div class="accHeadActs"><button class="sec" id="editAccBtn">بيانات الحساب</button><button class="del" id="delAcc">حذف الحساب</button></div></div>';
 var lp=lastOf(a,'pay'),detail='<button type="button" class="sec np arToggle" data-ar-toggle="1" aria-expanded="'+arrearsOpen+'" aria-controls="arrearsDetails">'+(arrearsOpen?'إخفاء تفاصيل المتأخرات':'تفاصيل المتأخرات')+'</button>';
 if(fullMode)h+='<div class="stats np" id="aStats"><div class="stat main">الرصيد الحالي'+(t.b<0?' (لصالحك)':'')+'<b>'+fmt(Math.abs(t.b))+'</b></div>'+(o?'':'<div class="stat r">المتأخرات'+'<b>'+fmt(ag0.arrears)+'</b>'+detail+'</div>')+'<div class="stat c-inv">إجمالي الفواتير<b>'+fmt(t.inv)+'</b>'+(t.op?'<small>شامل رصيد سابق '+fmt(t.op)+'</small>':'')+'</div><div class="stat c-ret">إجمالي المرتجعات<b>'+fmt(t.ret)+'</b></div><div class="stat c-pay">إجمالي الدفع<b>'+fmt(t.pay)+'</b></div></div>';
 else h+='<div class="stats np" id="aStats"><div class="stat main">الرصيد الحالي'+(t.b<0?' (لصالحك)':'')+'<b>'+fmt(Math.abs(t.b))+'</b><small>'+(t.b<0?'رصيد ليك عند الحساب':'اللي عليك للحساب دلوقتي')+'</small></div>'+(o?'':'<div class="stat r">المتأخرات'+'<b>'+fmt(ag0.arrears)+'</b><small>'+(ag0.arrears>0?'عدّى ميعاد دفعها':'مفيش متأخرات')+'</small>'+detail+'</div>')+'<div class="stat c-pay">آخر دفع<b>'+(lp?fmt(lp.sum):'—')+'</b><small>'+(lp?D(lp.date):'لسه مفيش دفع')+'</small></div></div>';
 if(!o)h+='<section class="card arDetails" id="arrearsDetails" '+(arrearsOpen?'':'hidden')+'>'+(arrearsOpen?'<h2>تفاصيل المتأخرات</h2>'+arrears(a):'')+'</section>';
 var editTx=editId?a.tx.find(function(x){return x.id===editId}):null,editOpen=!!(editTx&&editTx.type==='open');
 h+='<div class="accActs np" role="group" aria-label="نوع الحركة"'+(editOpen?' hidden':'')+'>'+[['inv','+ فاتورة'],['pay','+ دفع'],['ret','+ مرتجع']].map(function(x){var on=ftype===x[0];return '<button type="button" class="sec'+(on?' on':'')+'" data-entrytype="'+x[0]+'" aria-pressed="'+on+'">'+x[1]+'</button>'}).join('')+'</div>';
 h+='<div class="card np" id="entry"><div class="entryHead"><h2>'+(editId?'تعديل حركة':'إضافة حركة')+'</h2><small>'+(editId?(editOpen?'الرصيد السابق نوعه ثابت ومش بيتبدل لفاتورة أو دفع أو مرتجع.':'تقدر تغيّر نوع الحركة من أزرار فاتورة ودفع ومرتجع، والتاريخ هيتظبط تلقائيًا على النوع الجديد وتقدر تعدّله يدويًا بعدها.'):'الكارت جاهز على طول: اختار النوع واكتب المبلغ، وبعد الحفظ يفضل مفتوح للي بعدها.')+'</small></div><div class="erow">'+
 '<div class="f" style="flex:1 1 140px"><label>النوع</label><input id="fType" readonly tabindex="-1" aria-readonly="true" value="'+NAME[ftype]+'"></div>'+
 '<div class="f" style="flex:1 1 165px"><label>التاريخ<small class="wd">'+dayName(entryDate(ftype,a))+'</small></label><input class="en dt" inputmode="numeric" placeholder="24 أو 24/11 أو 24/11/2026" maxlength="10" id="fDate" value="'+entryDate(ftype,a)+'"></div>'+
 '<div class="f" id="fNoW" style="flex:1 1 140px"><label id="fNoL">رقم الفاتورة</label><input id="fNo"></div>'+
 '<div class="f" id="fRcptW" style="flex:1 1 140px;display:none"><label>رقم الإيصال (اختياري)</label><input id="fRcpt"></div>'+
 '<div class="f" style="flex:1 1 140px"><label>المبلغ</label><input class="en" inputmode="decimal" placeholder="0.00" id="fAmt"></div>'+
 '<div class="f" id="fPmW" style="flex:1 1 120px;display:none"><label>طريقة الدفع</label><select id="fPm"><option value="">كاش</option><option value="trf">تحويل</option></select></div>'+
 '<div class="f" style="flex:2 1 190px"><label id="fNoteL">ملاحظة</label><input id="fNote"></div>'+
 '</div><div class="eact"><button class="sec" id="qOpen">إدخال سريع ('+(QNAME[ftype]||QNAME.inv)+')</button>'+(editId?'':'<button class="sec" id="entryCancel">مسح الخانات</button>')+'<button id="saveAll">حفظ</button></div></div><div id="qslot"></div>';
 var tabs=[['st','كشف الحساب'],['mo','التقرير الشهري']];
 h+='<div class="card accStmt"><div class="tabs np" id="aTabs">'+tabs.map(function(x){return '<button data-tab="'+x[0]+'" class="'+(tab===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>';
 var viewFilter=tab==='mo'?'':'<div class="f"><label for="aFilter">عرض</label><select id="aFilter">'+[['all','كل الحركات'],['inv','الفواتير فقط'],['ret','المرتجعات فقط'],['pay','الدفع فقط']].map(function(x){return '<option value="'+x[0]+'"'+(statementKind===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></div>';
 var dates=tab==='mo'?'':'<div class="f"><label for="from">من تاريخ<small class="wd">'+dayName(from)+'</small></label><input class="en dt" inputmode="numeric" placeholder="24/11/2026" maxlength="10" id="from" value="'+from+'"></div><div class="f"><label for="to">إلى تاريخ<small class="wd">'+dayName(to)+'</small></label><input class="en dt" inputmode="numeric" placeholder="24/11/2026" maxlength="10" id="to" value="'+to+'"></div><button class="sec" id="clr">كل الفترة</button>';
 if(tab==='st')h+='<div class="np accountTools">'+viewFilter+dates+printMenu('aTools')+'</div>'+reviewStrip(a);
 var aTitle=tab==='mo'?'التقرير الشهري':(statementKind==='inv'?'الفواتير':statementKind==='ret'?'المرتجعات':statementKind==='pay'?'الدفع':'كشف حساب');
 if(tab==='st')h+='<div class="pr"><h1 class="accountPrintTitle">'+aTitle+': <span class="accountPrintName">'+esc(a.name)+'</span></h1>'+(tab==='mo'?'':'<div>الفترة: '+(from||'البداية')+' إلى '+(to||today())+'</div>')+'<div>تاريخ الطباعة: '+today()+'</div><div>'+(tab!=='mo'?'رصيد نهاية الفترة (حتى '+(to||today())+'): <b>'+fmt(statementRows(a).last)+'</b>'+(statementKind!=='all'?' (لكل الحركات)':'')+' | ':'')+'الرصيد الحالي النهارده: <b>'+fmt(Math.abs(t.b))+'</b>'+(t.b<0?' (لصالحك)':'')+(o?'':' | المتأخرات (اليوم): '+fmt(ag0.arrears))+'</div><br></div>';
 h+=tab==='mo'?monthlyHtml(a):statementKind==='all'?statement(a):listOf(a,statementKind);
 m.innerHTML=h+'</div></div>';flushDefer();
 setType(ftype);fillEdit();
}

function fillEdit(){
 if(!editId)return;
 var a=acc(),t=a&&a.tx.find(function(x){return x.id===editId});
 if(!t){editId=null;return}
 var g=function(k){return document.getElementById('f'+k)};
 setType(t.type);g('No').value=t.no;if(g('Rcpt'))g('Rcpt').value=t.rcpt||'';g('Date').value=t.date;g('Amt').value=t.amount;g('Note').value=t.note||'';if(g('Pm')){if(t.pm==='chq'&&!g('Pm').querySelector('[value=chq]'))g('Pm').insertAdjacentHTML('beforeend','<option value="chq">شيك (قديم)</option>');g('Pm').value=t.pm||'';pmSync()}
 var b=document.getElementById('saveAll'),c=document.getElementById('entry');
 b.textContent='حفظ التعديل';c.style.borderColor='var(--g)';c.classList.add('editing');
 var x=document.createElement('button');x.className='sec';x.dataset.cancel='1';x.textContent='إلغاء التعديل';b.after(x);if(t.dateReview||t.date>today()){var y=document.createElement('button');y.className='sec';y.dataset.del=t.id;y.textContent='حذف الحركة';x.after(y)}
 c.scrollIntoView({block:'center'});g('Amt').focus();
}
function pd(s){return Dates.pd(s)}
function ymdL(d){return Dates.ymd(d)}
var _adC={};function addDays(s,n){var q=s+'|'+n,r=_adC[q];if(r!==undefined)return r;return(_adC[q]=Dates.addDays(s,n))}
var _agC=new WeakMap();
function aging(a){var td=today(),c=_agC.get(a);if(c&&c.v===_dbV&&c.d===td&&c.n===a.tx.length)return c.r;var r=Accounts.aging(a,td);_agC.set(a,{v:_dbV,d:td,n:a.tx.length,r:r});return r}
function arrears(a){
 var ag=aging(a),ST={paid:['مسدد','ok'],late:['متأخر','due'],cur:['لم يحن موعده','c-ret']};
 var h='<div class="tw ar mobileRowsWrap"><table class="mobileRows arrearsRows"><colgroup><col style="width:30%"><col style="width:17%"><col style="width:15%"><col style="width:13%"><col style="width:13%"><col style="width:12%"></colgroup><thead><tr><th>'+(termU(a)==='d'?'تاريخ الفاتورة':'الأسبوع (جمعة - خميس)')+'</th><th>آخر يوم سداد</th><th>الفواتير</th><th>المسدد</th><th>المتأخر</th><th>الحالة</th></tr></thead><tbody>';
 if(!ag.weeks.length)h+='<tr><td colspan="6" class="empty">'+emp('لا توجد فواتير','')+'</td></tr>';
 ag.weeks.forEach(function(w){var s=ST[w.st];
  h+='<tr><td>'+(w.open?'رصيد سابق':(w.unit==='d'?D(w.start):D(w.start)+' إلى '+D(addDays(w.start,6))))+'</td><td data-label="آخر يوم سداد">'+(w.open?'-':D(w.due))+'</td><td data-label="الفواتير">'+fmt(w.tot)+'</td><td data-label="المسدد" class="c-pay">'+fmt(w.tot-w.rem)+'</td><td data-label="المتبقي"><b class="'+s[1]+'">'+fmt(w.rem)+'</b></td><td data-label="الحالة" class="'+s[1]+'">'+s[0]+'</td></tr>'});
 h+='</tbody><tfoot><tr><th colspan="5">إجمالي المتأخرات</th><th class="due" data-label="المتأخرات" style="font-size:16px">'+fmt(ag.arrears)+'</th><th></th></tr>';
 if(ag.current>0)h+='<tr><th colspan="4">مستحق لم يحن موعده</th><th data-label="المستحق">'+fmt(ag.current)+'</th><th></th></tr>';
 return h+'</tfoot></table></div>';
}
function createAcc(n,op,kind,tr,limit,payRcpt){if(guardMutate())return;var a={id:uid(),name:n,tx:[]};if(payRcpt)a.payRcpt=true;if(kind==='oth')a.kind='oth';else if(tr)setTerm(a,tr.n,tr.u);if(kind!=='oth'&&limit>0)a.debtLimit=r2(limit);op=r2(op);if(op)a.tx.push({id:uid(),ts:Date.now(),type:'open',no:'',date:today(),amount:op,note:''});db.accounts.push(a);lg('إضافة حساب',n,op?'رصيد سابق '+op:'');audit('إضافة حساب',a,null,null,JSON.parse(JSON.stringify(a)),'',false);htab=kind==='oth'?'ot':'co';selAcc(a.id);from=to='';tab='st';editId=null;save();render()}
var ftype='inv',NOL={inv:'رقم الفاتورة',ret:'رقم الفاتورة',open:'مرجع (اختياري)'},QNAME={inv:'عدة فواتير',ret:'عدة مرتجعات',pay:'عدة دفعات'};
function setType(t){ftype=t;var x=document.getElementById('fType');if(x)x.value=NAME[t];var l=document.getElementById('fNoL');if(l)l.textContent=NOL[t]||'رقم الفاتورة';var nw=document.getElementById('fNoW');if(nw)nw.style.display=(t==='pay')?'none':'';var rw=document.getElementById('fRcptW');if(rw){var ca=acc();rw.style.display=(t==='pay'&&ca&&ca.payRcpt)?'':'none'}var nl=document.getElementById('fNoteL');if(nl)nl.textContent=t==='ret'?'ملاحظة (إجبارية)':'ملاحظة';var nn=document.getElementById('fNote');if(nn&&t!=='ret')clearReq(nn);var nno=document.getElementById('fNo');if(nno&&t!=='ret')clearReq(nno);var qb=document.getElementById('qOpen');if(qb&&QNAME[t])qb.textContent='إدخال سريع ('+QNAME[t]+')';var am=document.getElementById('fAmt');if(am)am.placeholder=t==='open'?'5000 (عليك) أو -500 (لك)':'0.00';document.querySelectorAll('[data-entrytype]').forEach(function(b){var on=b.dataset.entrytype===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});pmSync()}
var _focusEntryT=null;
function focusEntryFirst(delay){if(!can('tx')&&!editId)return;clearTimeout(_focusEntryT);_focusEntryT=setTimeout(function(){
 var id='fAmt';
 if(ftype==='inv'||ftype==='ret')id='fNo';
 else if(ftype==='pay'){var rw=document.getElementById('fRcptW');if(rw&&rw.style.display!=='none')id='fRcpt'}
 var f=document.getElementById(id);if(f)f.focus()},delay||60)}
function switchEntryType(type,scroll){
 if(editId){
  if(!can('edit')){deny();return}
  var a=acc(),et=a&&a.tx.find(function(x){return x.id===editId});
  if(!et){editId=null;renderMain();return}
  if(et.type==='open'){notify('الرصيد السابق نوعه ثابت ومش بيتبدل');return}
  if(!({inv:1,ret:1,pay:1})[type])return;
  entryOpen=true;setType(type);
  var fd0=document.getElementById('fDate');if(fd0){fd0.value=entryDate(type,a);wdUpd(fd0)}
  var en0=document.getElementById('entry');if(en0){en0.hidden=false;if(scroll)en0.scrollIntoView({block:'center'})}
  focusEntryFirst(scroll?250:60);return}
 if(!can('tx')){deny();return}
 var draft=null,g=function(k){return document.getElementById('f'+k)};
 if(g('Amt'))draft={amt:g('Amt').value,no:g('No').value,note:g('Note').value,pm:g('Pm')?g('Pm').value:''};
 var needRender=tab==='mo'||(statementKind!=='all'&&statementKind!==type);
 var qDraft=document.getElementById('quick')?qCapture():null;
 entryOpen=true;showEntryType(type);if(needRender){renderMain();navObserve()}
 setType(type);var fd=document.getElementById('fDate');if(fd){fd.value=entryDate(ftype,acc());wdUpd(fd)}
 if(qDraft){if(!document.getElementById('quick'))openQuick();qRestore(qDraft);qSyncType(type)}
 if(draft){var q=function(k){return document.getElementById('f'+k)};q('Amt').value=draft.amt;q('No').value=draft.no;q('Note').value=draft.note;if(q('Pm')){q('Pm').value=draft.pm;pmSync()}}
 var en=document.getElementById('entry');if(en){en.hidden=false;if(scroll)en.scrollIntoView({block:'center'})}focusEntryFirst(scroll?250:60)}
var _lastC=new WeakMap();
function lastOf(a,type){var td=today(),cc=_lastC.get(a);
 if(cc&&cc.v===_dbV&&cc.d===td&&cc.n===a.tx.length&&cc[type]!==undefined)return cc[type];
 var r=lastOfCalc(a,type);
 if(!cc||cc.v!==_dbV||cc.d!==td||cc.n!==a.tx.length)cc={v:_dbV,d:td,n:a.tx.length};
 cc[type]=r;_lastC.set(a,cc);return r}
function lastOfCalc(a,type){var d='',l=[];posted(a).forEach(function(t){if(t.type!==type)return;if(t.date>d){d=t.date;l=[t]}else if(t.date===d)l.push(t)});
 if(!d)return null;var sm=0;l.forEach(function(t){sm+=t.amount});return{date:d,sum:r2(sm),n:l.length,l:l}}
function lastCell(a,type){var x=lastOf(a,type);if(!x)return '<td class="lc none" data-label="'+(type==='inv'?'آخر فواتير':'آخر دفع')+'">—</td>';
 return '<td class="lc" data-label="'+(type==='inv'?'آخر فواتير':'آخر دفع')+'" data-last="'+type+'" data-id="'+a.id+'" title="اضغط لعرض التفاصيل"><b class="c-'+type+'">'+fmt(x.sum)+'</b><div class="ld">'+D(x.date)+(x.n>1?' · <span class="num">'+x.n+'</span> '+(type==='inv'?'فواتير':'دفعات'):'')+'</div></td>'}
function showLast(id,type){var a=db.accounts.find(function(z){return z.id===id}),x=a&&lastOf(a,type);if(!x)return;
 var tt=type==='inv'?'فواتير':'دفعات',hasNo=type==='inv'||x.l.some(function(t){return t.rcpt}),noLbl=type==='inv'?'رقم الفاتورة':'رقم الإيصال',rows=x.l.slice().sort(function(p,q){return (p.ts||0)-(q.ts||0)}).map(function(t){return '<tr>'+(hasNo?'<td data-label="'+noLbl+'">'+cellNo(t)+'</td>':'')+'<td class="c-'+type+'" data-label="المبلغ">'+fmt(t.amount)+'</td><td data-label="ملاحظة">'+esc(t.note||'')+'</td></tr>'}).join('');
 dlg('آخر '+tt+' — '+esc(a.name),'<div style="margin-bottom:8px">'+D(x.date)+' — عدد: <span class="num">'+x.n+'</span></div><div class="tw mobileRowsWrap" style="max-height:50vh;overflow:auto"><table class="mobileRows detRows"><colgroup>'+(hasNo?'<col style="width:28%"><col style="width:28%"><col style="width:44%">':'<col style="width:38%"><col style="width:62%">')+'</colgroup><thead><tr>'+(hasNo?'<th>'+noLbl+'</th>':'')+'<th>المبلغ</th><th>ملاحظة</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><th>الإجمالي</th><th data-label="المبلغ">'+fmt(x.sum)+'</th><th></th></tr></tfoot></table></div>',[['إغلاق'],['فتح الحساب','',function(){selAcc(id);from=to='';tab='st';editId=null;render()}]],1)}
var FMK='ledger-mode-v1',fullMode=false;
try{fullMode=localStorage.getItem(FMK)==='f'}catch(e){}
var TIP_AR='فواتير كل أسبوع (من الجمعة للخميس) ميعاد دفعها لحد الجمعة اللي بعدها. اللي عدّى ميعاده ولسه ما اتدفعش هو المتأخرات.',
 TIP_B='اللي عليك للحساب دلوقتي: الفواتير والرصيد السابق ناقص المرتجعات والدفع. لو الرقم بالسالب يبقى ليك عنده.';
function hintH(t){return '<button type="button" class="hint np" aria-label="شرح" data-tip="'+t+'"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16.5v-5M12 8h.01"/></svg></button>'}
function visibleAccounts(q,o){
 q=(q||'').trim().toLowerCase();
 return (o?oths():sups()).filter(function(a){return a.name.toLowerCase().indexOf(q)>-1}).map(function(a){var g=o?null:aging(a);return{a:a,t:totals(a),ar:g?g.arrears:0}}).filter(function(x){return hfl==='late'?x.ar>0:hfl==='bal'?x.t.b>0:hfl==='cr'?x.t.b<0:true}).sort(function(x,y){return sortFn(o,x,y)});
}
function homeRows(q,o){
 var src=o?oths():sups(),X=fullMode,nc=(o?2:5)+(X?4:0),l=visibleAccounts(q,o);
 var S={inv:0,ret:0,pay:0,b:0,ar:0},h='';
 if(!l.length)h='<tr><td colspan="'+nc+'" class="empty">'+(src.length?emp('لا توجد نتائج','جرّب تغيير البحث أو الفلتر'):emp(o?'لا توجد موردين أخرى بعد':'لا يوجد موردين بعد','اضغط زرار «'+(o?'+ مورد آخر جديد':'+ مورد جديد')+'» اللي فوق'))+'</td></tr>';
 l.forEach(function(x){var t=x.t,ar=x.ar;S.ar+=ar;S.inv+=t.inv;S.ret+=t.ret;S.pay+=t.pay;S.b+=t.b;
  h+='<tr data-id="'+x.a.id+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td><span class="nameCell">'+avHtml(x.a.id)+'<b>'+esc(x.a.name)+'</b></span></td>'+(X?'<td data-label="الحركات"><span class="num">'+x.a.tx.length+'</span></td><td class="c-inv" data-label="الفواتير">'+fmt(t.inv)+'</td><td class="c-ret" data-label="المرتجعات">'+fmt(t.ret)+'</td><td class="c-pay" data-label="الدفع">'+fmt(t.pay)+'</td>':'')+(o?'':lastCell(x.a,'inv')+lastCell(x.a,'pay')+'<td data-label="المتأخرات"><b class="'+(ar>0?'due':'ok')+'">'+fmt(ar)+'</b></td>')+'<td class="bcol" data-label="الرصيد الحالي"><b class="'+(t.b>0?'bd':'ok')+'">'+fmt(t.b)+'</b></td></tr>'});
 var f='<tr><th>الإجمالي (<span class="num">'+l.length+'</span> '+(o?'حساب':'مورد')+')</th>'+(X?'<th></th><th data-label="الفواتير">'+fmt(S.inv)+'</th><th data-label="المرتجعات">'+fmt(S.ret)+'</th><th data-label="الدفع">'+fmt(S.pay)+'</th>':'')+(o?'':'<th></th><th></th><th data-label="المتأخرات">'+fmt(S.ar)+'</th>')+'<th data-label="الرصيد الحالي" style="font-size:16px">'+fmt(S.b)+'</th></tr>';
 return [h,f];
}
var htab='home',hday=today(),hdt='',hs='',hkind='';
function dayTx(day){return Dates.dayTransactions(db.accounts,day).map(function(x){return{a:x.account,t:x.tx}})}
function dayHtml(){
 var all0=dayTx(hday),all=all0.filter(function(x){return !hkind||(hkind==='oth'?isO(x.a):!isO(x.a))}),S={inv:0,ret:0,pay:0},N={inv:0,ret:0,pay:0};
 all.forEach(function(x){S[x.t.type]+=x.t.amount;N[x.t.type]++});
 var net=Math.round((S.inv-S.ret-S.pay)*100)/100;
 var h='<div class="stats"><div class="stat main">صافي اليوم'+(net<0?' (لصالحك)':'')+'<b>'+fmt(Math.abs(net))+'</b><small>فواتير - مرتجعات - دفع</small></div>'+
  '<div class="stat c-inv">فواتير اليوم<b>'+fmt(S.inv)+'</b><small>عدد: <span class="num">'+N.inv+'</span></small></div>'+
  '<div class="stat c-ret">مرتجعات اليوم<b>'+fmt(S.ret)+'</b><small>عدد: <span class="num">'+N.ret+'</span></small></div>'+
  '<div class="stat c-pay">دفع اليوم<b>'+fmt(S.pay)+'</b><small>عدد: <span class="num">'+N.pay+'</span></small></div></div>';
 var l=all.filter(function(x){return !hdt||x.t.type===hdt}),sum=0,hasNote=l.some(function(x){return x.t.note});
 h+='<div class="tw mobileRowsWrap"><table class="mobileRows dayRows'+(hasNote?'':' noNote')+'"><thead><tr><th>النوع</th><th>الحساب</th><th>تاريخ الحركة</th><th>الرقم</th><th>المبلغ</th>'+(hasNote?'<th>ملاحظة</th>':'')+'</tr></thead><tbody>';
 if(!l.length)h+='<tr><td colspan="'+(hasNote?6:5)+'" class="empty">'+(all0.length?'لا توجد حركات بالنطاق ده في اليوم ده':'لا توجد حركات في اليوم ده')+'</td></tr>';
 l.forEach(function(x){var k=x.t.type;sum+=x.t.amount;
  h+='<tr data-id="'+x.a.id+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td class="c-'+k+'"><b>'+NAME[k]+'</b></td><td data-label="الحساب"><b>'+esc(x.a.name)+'</b>'+(isO(x.a)?' <small>(مورد أخرى)</small>':'')+'</td><td data-label="تاريخ الحركة">'+D(x.t.date)+'</td><td data-label="الرقم">'+cellNo(x.t)+'</td><td class="c-'+k+'" data-label="المبلغ">'+fmt(x.t.amount)+'</td>'+(hasNote?'<td data-label="ملاحظة">'+esc(x.t.note)+'</td>':'')+'</tr>'});
 h+='</tbody>'+(hdt&&l.length?'<tfoot><tr><th colspan="4">إجمالي '+({inv:'الفواتير',ret:'المرتجعات',pay:'الدفع'})[hdt]+'</th><th data-label="الإجمالي">'+fmt(sum)+'</th>'+(hasNote?'<th></th>':'')+'</tr></tfoot>':'')+'</table></div>';
 return h}
function dayCard(){
 var TS=[['','الكل'],['inv','فواتير'],['ret','مرتجعات'],['pay','دفع']];
 return ''+
  '<div class="np dayTools">'+
  '<div class="f dayDate"><label>اليوم<small class="wd">'+dayName(hday)+'</small></label><input class="en dt" inputmode="numeric" placeholder="24 أو 24/11 أو 24/11/2026" maxlength="10" id="dDate" value="'+hday+'"></div>'+
  '<div class="f dayScope"><label>النطاق</label><select id="dKind">'+[['','الكل'],['sup','الموردين بس'],['oth','موردين أخرى بس']].map(function(o){return '<option value="'+o[0]+'"'+(hkind===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></div>'+
  '<div class="f dayType"><label>النوع</label><select id="dType">'+TS.map(function(o){return '<option value="'+o[0]+'"'+(hdt===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></div>'+
  '<div class="f dayNav"><label>التنقل</label><div class="dayNavBtns"><button class="sec" data-dd="-1">اليوم السابق</button><button class="sec" data-dd="t">اليوم</button><button class="sec" data-dd="1">اليوم التالي</button></div></div></div>'+
  '<div id="dRes">'+dayHtml()+'</div>'}
function dayUpd(){var el=document.getElementById('dDate');if(!el)return;var v=parseDate(el.value);
 if(!okDate(v)||!pastDate(v)){el.value=hday;wdUpd(el);notify(okDate(v)?FUTURE_DATE:'اكتب التاريخ بالشكل ده: 2026-11-23');return}
 hday=v;el.value=v;wdUpd(el);var r=document.getElementById('dRes');if(r)r.innerHTML=dayHtml()}
function debtGroups(){
 var G={sup:{n:0,inv:0,ret:0,pay:0,b:0,ar:0,gross:0,credit:0},oth:{n:0,inv:0,ret:0,pay:0,b:0,ar:0,gross:0,credit:0}};
 db.accounts.forEach(function(a){var g=G[isO(a)?'oth':'sup'],t=totals(a);g.n++;g.inv+=t.inv;g.ret+=t.ret;g.pay+=t.pay;g.b+=t.b;g.gross+=Math.max(t.b,0);g.credit+=Math.max(-t.b,0)});
 ['sup','oth'].forEach(function(k){var g=G[k];['inv','ret','pay','b','gross','credit'].forEach(function(f){g[f]=r2(g[f])})});
 return G;
}
function sumHtml(){
 var G=debtGroups(),T={n:G.sup.n+G.oth.n,inv:G.sup.inv+G.oth.inv,ret:G.sup.ret+G.oth.ret,pay:G.sup.pay+G.oth.pay,b:G.sup.b+G.oth.b};
 var h='';
 function row(nm,g){return '<tr><td><b>'+nm+'</b></td><td data-label="عدد الحسابات"><span class="num">'+g.n+'</span></td><td class="c-inv" data-label="الفواتير">'+fmt(g.inv)+'</td><td class="c-ret" data-label="المرتجعات">'+fmt(g.ret)+'</td><td class="c-pay" data-label="الدفع">'+fmt(g.pay)+'</td><td data-label="الإجمالي"><b class="'+(g.b>0?'bd':'ok')+'" style="font-size:16px">'+fmt(g.b)+'</b></td></tr>'}
 h+='<div class="tw mobileRowsWrap"><table class="mobileRows sumRows"><thead><tr><th>القسم</th><th>عدد الحسابات</th><th>الفواتير</th><th>المرتجعات</th><th>الدفع</th><th>الإجمالي</th></tr></thead><tbody>'+
  row('الموردين',G.sup)+row('موردين أخرى',G.oth)+
  '</tbody><tfoot><tr><th>الإجمالي الكلي</th><th data-label="عدد الحسابات"><span class="num">'+T.n+'</span></th><th data-label="الفواتير">'+fmt(T.inv)+'</th><th data-label="المرتجعات">'+fmt(T.ret)+'</th><th data-label="الدفع">'+fmt(T.pay)+'</th><th data-label="الإجمالي" style="font-size:16px">'+fmt(T.b)+'</th></tr></tfoot></table></div>';
 var c=sups().length?monthChart():'';
 if(sups().length)h+='<h2 class="np supSummaryHead">ملخص الموردين (بتاريخ الحركة)</h2>'+kpiHtml()+(c?'<div class="ins supCharts np">'+c+'</div>':'');
 h+=monthAllHtml();return h;
}
function welcomeHtml(){return '<div class="card welcome"><h1>أهلاً بيك في @@APP_NAME@@</h1><p>البرنامج بيحسب اللي عليك لكل مورد، وبينبّهك لو مديونية مورد عدّت حدّها أو ناقص إدخال فواتير ودفعات اليوم. ابدأ بالخطوات دي:</p><ol class="wsteps"><li><b>أضف أول مورد</b><span>اكتب اسمه، ولو عليك له فلوس من قبل اكتبها كرصيد سابق.</span></li><li><b>سجّل الفواتير</b><span>كل فاتورة بتستلمها: تاريخها ومبلغها ورقمها.</span></li><li><b>سجّل الدفع</b><span>كل مبلغ بتدفعه للمورد، والبرنامج يحسب الباقي والمتأخر لوحده.</span></li></ol><div class="row np"><button id="wAdd" data-addacc="sup">+ أضف أول مورد</button></div></div>'}

/* ---- لوحة المعاينة (عرض فقط، قراءة من البيانات الموجودة، ما بتكتبش أي بيانات) ---- */
var AVC=['#0e7c66','#1d6fb8','#c26a12','#7c4dbd','#c22a6d','#0e7d8c','#5d8a1e','#b42318','#8a6d1c','#2f5aa8','#a03d8f','#3f7d4e'];
function avColor(id){var s=String(id||''),h=0;for(var i=0;i<s.length;i++)h=((h<<5)-h+s.charCodeAt(i))|0;return AVC[Math.abs(h)%AVC.length]}
function avHtml(id){var c=avColor(id);
 return '<span class="av" style="--ac:'+c+';background:'+c+'" aria-hidden="true"></span>'}
function uavaHtml(id,mgr){var c=avColor(id);
 return '<span class="uava" style="--uc:'+c+'" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>'+(mgr?'<span class="ubadge"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z"/></svg></span>':'')+'</span>'}

/* ---- مختصر / كل التفاصيل: مفتاح منزلق في الموردين وموردين أخرى بس؛ الرئيسية على كل التفاصيل على طول ---- */
function modeSegHtml(badge){
 var icS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h9M8 18h5M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
     icF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>';
 return '<div class="mode-seg" data-active="'+(fullMode?'f':'s')+'" role="group" aria-label="مختصر أو كل التفاصيل"><span class="mode-thumb" aria-hidden="true"></span>'+
  '<button type="button" data-mode="s" class="'+(fullMode?'':'on')+'" aria-pressed="'+(!fullMode)+'">'+icS+'مختصر</button>'+
  '<button type="button" data-mode="f" class="'+(fullMode?'on':'')+'" aria-pressed="'+fullMode+'">'+icF+'كل التفاصيل<span class="mode-badge">'+badge+'</span></button></div>'}
function qActsHtml(o){
 return '<div class="qacts" id="qaBar"><button data-qt="inv">+ فاتورة</button><button data-qt="pay" class="sec">+ دفع</button><button data-qt="ret" class="sec">+ مرتجع</button><button class="sec" data-addacc="'+(o?'oth':'sup')+'">'+(o?'+ مورد آخر جديد':'+ مورد جديد')+'</button></div>'}
/* ترتيب أكبر المديونات: كل الموردين من الأكبر للأصغر، والضغط على صف يفتح حسابه */
function rankHtml(){
 var l=sups().map(function(a){return{a:a,b:totals(a).b}}).sort(function(x,y){return y.b-x.b||x.a.name.localeCompare(y.a.name,'ar')});
 var mx=l.length?Math.max(l[0].b,0):0;
 return '<div class="card dcard rankCard"><div class="dhead"><h2>ترتيب أكبر المديونات</h2><small>كل الموردين من الأكبر مديونية للأصغر</small></div>'+
  (l.length?l.map(function(x,i){
   var w=mx>0&&x.b>0?Math.max(2,Math.round(x.b/mx*100)):0;
   return '<div class="drow rankRow" data-id="'+x.a.id+'" role="button" tabindex="0" title="اضغط لفتح الحساب"><span class="rank-no num">'+(i+1)+'</span><div class="dmain"><b>'+esc(x.a.name)+'</b><span class="rank-bar"><i style="width:'+w+'%"></i></span></div><b class="'+(x.b>0?'bd':'ok')+'">'+fmt(x.b)+'</b></div>'}).join('')
  :emp('لا يوجد موردين بعد',''))+'</div>'}
function recentMoves(){
 var moves=[];
 sups().forEach(function(a){posted(a).forEach(function(t){if(t.type!=='open')moves.push({a:a,t:t})})});
 moves.sort(function(x,y){return x.t.date<y.t.date?1:x.t.date>y.t.date?-1:(y.t.ts||0)-(x.t.ts||0)});
 return moves}
function movesHtml(){
 var moves=recentMoves();
 if(!moves.length)return '';
 /* عدد الحركات قد عدد الموردين في ترتيب أكبر المديونات (بحد أدنى 5)،
    عشان الكارتين يكبروا مع بعض ويمتلوا من غير فراغ لما الموردين يكترّوا */
 var want=Math.max(5,sups().length);
 return '<div class="card dcard movesCard"><div class="dhead"><h2>أحدث الحركات</h2><button type="button" class="sec dheadBtn" data-moves-all="1" aria-haspopup="dialog">عرض الكل</button></div>'+
  moves.slice(0,want).map(function(x){var t=x.t,sg=t.type==='inv'?'+':'−';
   return '<div class="drow" data-id="'+x.a.id+'" role="button" tabindex="0" title="اضغط لفتح الحساب">'+avHtml(x.a.id)+'<div class="dmain"><b>'+esc(x.a.name)+'</b><small><span class="dchip t-'+t.type+'">'+NAME[t.type]+(dispNo(t)?' <span class="num">'+esc(dispNo(t))+'</span>':'')+'</span> '+D(t.date)+'</small></div><b class="'+(t.type==='inv'?'bd':'ok')+'"><span class="num">'+sg+'</span>'+fmt(t.amount)+'</b></div>'}).join('')+'</div>'}
/* «عرض الكل» في أحدث الحركات: مربع تفاصيل فوق الرئيسية زي كارت فواتير اليوم،
   مش نقل لصفحة تانية. الصف يفتح حساب المورد، والإغلاق تحت بس. */
function showMovesDetail(){
 var moves=recentMoves();
 var net=r2(moves.reduce(function(r,x){return r+(x.t.type==='inv'?x.t.amount:-x.t.amount)},0));
 var rows=moves.map(function(x){var t=x.t,sg=t.type==='inv'?'+':'−';
  return '<tr class="detRow" data-id="'+x.a.id+'" title="اضغط لفتح الحساب"><td><b>'+esc(x.a.name)+'</b><small class="detDate">'+D(t.date)+'</small></td>'+
   '<td data-label="النوع"><span class="dchip t-'+t.type+'">'+NAME[t.type]+'</span></td>'+
   '<td data-label="الرقم">'+cellNo(t)+'</td>'+
   '<td data-label="المبلغ" class="c-'+t.type+'"><b><span class="num">'+sg+'</span>'+fmt(t.amount)+'</b></td>'+
   '<td data-label="ملاحظة">'+esc(t.note||'')+'</td></tr>'}).join('');
 var body='<div class="detSum"><span>صافي الحركات<small class="detCnt">عدد: <span class="num">'+moves.length+'</span></small></span><b>'+fmt(net)+'</b></div>'+
  (rows?'<div class="tw mobileRowsWrap"><table class="mobileRows detRows movesRows"><thead><tr><th>المورد</th><th>النوع</th><th>الرقم</th><th>المبلغ</th><th>ملاحظة</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
       :emp('مفيش حركات لسه',''));
 dlg('أحدث الحركات',body,[['إغلاق']],1);
 var db2=dlgEl.querySelector('.dbody');
 if(db2)db2.onclick=function(e){var r=e.target.closest('.detRow[data-id]');if(!r)return;dclose();selAcc(r.dataset.id);from=to='';tab='st';editId=null;render()};
}
/* مربع تفاصيل كروت الرئيسية: فوق الصفحة، بزر إغلاق تحت بس ومن غير X */
function showHomeDetail(kind){
 var td=today(),title='',sumLabel='',sumVal=0,count=0,head='',rows='';
 if(kind==='arrears'){
  title='المتأخرات';
  var late=[];
  sups().forEach(function(a){var g=aging(a);if(g.arrears<=0)return;
   var dues=g.weeks.filter(function(w){return w.st==='late'}).map(function(w){return w.open?'':w.due}).sort();
   late.push({a:a,ar:g.arrears,b:totals(a).b,oldest:dues.length?dues[0]:''})});
  late.sort(function(x,y){return (x.oldest||'0')<(y.oldest||'0')?-1:(x.oldest||'0')>(y.oldest||'0')?1:y.ar-x.ar});
  count=late.length;sumVal=r2(late.reduce(function(r,x){return r+x.ar},0));sumLabel='إجمالي المتأخرات';
  head='<th>المورد</th><th>أقدم ميعاد سداد</th><th>المتأخرات</th><th>الرصيد</th>';
  rows=late.map(function(x){return '<tr class="detRow" data-id="'+x.a.id+'" title="اضغط لفتح الحساب"><td><b>'+esc(x.a.name)+'</b></td><td data-label="أقدم ميعاد سداد">'+(x.oldest?D(x.oldest):'رصيد سابق')+'</td><td data-label="المتأخرات"><b class="due">'+fmt(x.ar)+'</b></td><td data-label="إجمالي المستحق">'+fmt(x.b)+'</td></tr>'}).join('');
 }else{
  var NM={inv:'فواتير اليوم',pay:'دفعات اليوم',ret:'مرتجعات اليوم'};
  title=NM[kind];sumLabel='إجمالي '+NM[kind];
  var l=dayTx(td).filter(function(x){return x.t.type===kind&&!isO(x.a)});
  count=l.length;sumVal=r2(l.reduce(function(r,x){return r+x.t.amount},0));
  head='<th>المورد</th><th>الرقم</th><th>المبلغ</th><th>ملاحظة</th>';
  rows=l.map(function(x){return '<tr class="detRow" data-id="'+x.a.id+'" title="اضغط لفتح الحساب"><td><b>'+esc(x.a.name)+'</b><small class="detDate">'+D(x.t.date)+'</small></td><td data-label="الرقم">'+cellNo(x.t)+'</td><td data-label="المبلغ" class="c-'+kind+'"><b>'+fmt(x.t.amount)+'</b></td><td data-label="ملاحظة">'+esc(x.t.note||'')+'</td></tr>'}).join('');
 }
 var body='<div class="detSum'+(kind==='arrears'?' red':'')+'"><span>'+sumLabel+'<small class="detCnt">عدد: <span class="num">'+count+'</span></small></span><b>'+fmt(sumVal)+'</b></div>'+
  (rows?'<div class="tw mobileRowsWrap"><table class="mobileRows detRows"><thead><tr>'+head+'</tr></thead><tbody>'+rows+'</tbody></table></div>'
       :emp('مفيش حاجة هنا لسه',''));
 dlg(title,body,[['إغلاق']],1);
 var db2=dlgEl.querySelector('.dbody');
 if(db2)db2.onclick=function(e){var r=e.target.closest('.detRow[data-id]');if(!r)return;dclose();selAcc(r.dataset.id);from=to='';tab='st';editId=null;render()};
}
function homeHtml(){
 var G=debtGroups(),kp=kpiVals(),dash=Dates.dashToday(db.accounts,today());
 var ico=function(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
 var h='<div class="page homePage">';
 h+='<div class="homeBar np">'+qActsHtml(false)+'</div>';
 h+='<section class="homeGrid np" aria-label="ملخص الحسابات">';
 h+='<button type="button" class="hcard hero" data-hcard="total"><span class="shead"><span class="sic">'+ico('<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>')+'</span>إجمالي المديونية الصافي (للموردين)</span><b>'+fmt(G.sup.b)+'</b><small>'+(G.sup.credit?'عليك '+fmt(G.sup.gross)+' وليك عند موردين '+fmt(G.sup.credit)+' — الصافي اللي فوق':'اللي عليك لكل الموردين')+' — اضغط لفتح الموردين</small></button>';
 h+='<button type="button" class="hcard r" data-hcard="arrears"><span class="shead"><span class="sic">'+ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')+'</span>المتأخرات</span><b>'+fmt(kp.ar)+'</b><small>'+(kp.lateN?'<span class="num">'+kp.lateN+'</span> مورد متأخر':'مفيش موردين متأخرين')+'</small></button>';
 h+='<button type="button" class="hcard wide" data-hcard="other"><span class="shead"><span class="sic">'+ico('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>')+'</span>موردين أخرى</span><b>'+fmt(G.oth.b)+'</b><small><span class="num">'+G.oth.n+'</span> حساب — تصريف / مستحضرات / مستلزمات</small></button>';
 h+='<button type="button" class="hcard day c-inv" data-hcard="inv"><span class="shead"><span class="sic">'+ico('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6"/>')+'</span>فواتير اليوم</span><b>'+fmt(dash.inv)+'</b><small><span class="num">'+dash.invN+'</span> فاتورة</small></button>';
 h+='<button type="button" class="hcard day c-pay" data-hcard="pay"><span class="shead"><span class="sic">'+ico('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>')+'</span>دفعات اليوم</span><b>'+fmt(dash.pay)+'</b><small><span class="num">'+dash.payN+'</span> دفعة</small></button>';
 h+='<button type="button" class="hcard day c-ret" data-hcard="ret"><span class="shead"><span class="sic">'+ico('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>')+'</span>مرتجعات اليوم</span><b>'+fmt(dash.ret)+'</b><small><span class="num">'+dash.retN+'</span> مرتجع</small></button>';
 h+='</section>';
 h+='<section class="homeExtra np" id="homeExtra" aria-label="كل التفاصيل">'+rankHtml()+movesHtml()+'</section>';
 return h+'</div>'}
function accountsPage(o){
 var r=homeRows(hq,o),X=fullMode;
 var head='<div class="hhead np"><h1 style="margin:0">'+(o?'موردين أخرى':'الموردين')+'</h1></div>';
 var bar='<div class="hbar np"><div class="tabs accDupTabs" style="margin:0'+(window.innerWidth>900?';display:none':'')+'"><button data-htab="co" class="'+(htab==='co'?'on':'')+'">الموردين<span class="cnt num">'+sups().length+'</span></button><button data-htab="ot" class="'+(htab==='ot'?'on':'')+'">موردين أخرى<span class="cnt num">'+oths().length+'</span></button></div>'+qActsHtml(o)+'</div>';
 var SO=[['',o?'ترتيب: الأعلى رصيد':'ترتيب: الأكثر متأخرات'],['bal','ترتيب: الأعلى مديونية'],['name','ترتيب: الاسم (أ-ي)'],['last','ترتيب: الأحدث حركة']];
 var tool='<div class="np htool"><div class="searchSlot" id="homeSearch"></div><select id="hs" title="ترتيب" aria-label="ترتيب القائمة">'+SO.map(function(q){return '<option value="'+q[0]+'"'+(hs===q[0]?' selected':'')+'>'+q[1]+'</option>'}).join('')+'</select>'+modeSegHtml('+4')+'</div>'+chipsHtml(o);
 var tbl='<div class="tw mobileRowsWrap'+(o&&!X?' compact2':'')+'" id="hTable"><table class="mobileRows"><thead><tr><th>'+(o?'الحساب':'المورد')+'</th>'+(X?'<th>الحركات</th><th>الفواتير</th><th>المرتجعات</th><th>الدفع</th>':'')+(o?'':'<th>آخر فواتير</th><th>آخر دفع</th><th>المتأخرات</th>')+'<th>الرصيد الحالي</th></tr></thead><tbody id="hb">'+r[0]+'</tbody><tfoot id="hf">'+r[1]+'</tfoot></table></div>';
 return '<div class="page">'+head+bar+ '<div class="card supCard"><div class="supHead np"><h2>'+(X?(o?'تفاصيل موردين أخرى':'تفاصيل الموردين'):(o?'موردين أخرى':'الموردين'))+'</h2></div>'+tool+tbl+'</div></div>'}
function renderHome(m){
 if(htab==='sum'){m.innerHTML='<div class="page"><div class="card"><h1>إجمالي المديونية كاملة</h1>'+sumHtml()+'</div></div>';return}
 if(htab==='day'){m.innerHTML='<div class="page dayPage"><div class="card"><h1>حركة يوم</h1>'+dayCard()+'</div></div>';return}
 if(htab==='pr'){m.innerHTML=prCard();return}
 if(htab==='ap'){m.innerHTML=arrearsPlanHtml();bindArrearsPlan();return}
 if(htab==='close'){m.innerHTML=closeHtml();return}
 if(htab==='guide'){m.innerHTML=guideHtml();return}
 if(!db.accounts.length){m.innerHTML=welcomeHtml();return}
 if(htab==='co'||htab==='ot'){
  m.innerHTML=accountsPage(htab==='ot');flushDefer();
  document.getElementById('homeSearch').appendChild(document.getElementById('accountSearch'));return}
 m.innerHTML=homeHtml();flushDefer()}

function renderBar(){
 var ac=acc();
 var cur=ac?(isO(ac)?'ot':'co'):htab==='day'?'day':htab==='sum'||htab==='pr'||htab==='ap'?'reports':htab==='close'?'close':htab==='guide'?'help':htab==='co'?'co':htab==='ot'?'ot':'home';
 document.querySelectorAll('[data-appnav]').forEach(function(x){
  var k=x.dataset.appnav;
  x.classList.toggle('on',k===cur||(k==='accs'&&(cur==='co'||cur==='ot'))||(k==='more'&&(cur==='reports'||cur==='close')))});
 document.querySelectorAll('[data-accpage]').forEach(function(x){
  x.classList.toggle('on',x.dataset.accpage===cur)});
 document.querySelectorAll('[data-reppage]').forEach(function(x){
  x.classList.toggle('on',x.dataset.reppage===htab&&!acc())});
 var pt=document.getElementById('pageTitle'),ps=document.getElementById('pageSub');
 if(pt&&ps){
  var ctx;
  if(ac)ctx=[tab==='mo'?'التقرير الشهري':'كشف الحساب',ac.name+' · '+(isO(ac)?'موردين أخرى':'الموردين')];
  else if(htab==='co')ctx=['الموردين','الحسابات'];
  else if(htab==='ot')ctx=['موردين أخرى','الحسابات'];
  else if(htab==='day')ctx=['حركة يوم','اليوم المختار '+hday];
  else if(htab==='sum')ctx=['إجمالي المديونية','التقارير'];
  else if(htab==='pr')ctx=['تقرير فترة','التقارير'];
  else if(htab==='ap')ctx=['خطة سداد المتأخرات','التقارير'];
  else if(htab==='close')ctx=['تقفيل اليوم','اليوم المختار '+closeDaySel];
  else if(htab==='guide')ctx=['دليل الاستخدام','المساعدة'];
  else ctx=['الرئيسية',''];
  pt.textContent=ctx[0];pt.title=ctx[0];ps.textContent=ctx[1];ps.title=ctx[1];ps.style.display=ctx[1]?'':'none'}
 var wb=document.getElementById('workdayBadgeDate'),wbd=document.getElementById('workdayBadge');
 if(wb)wb.textContent=today();
 if(wbd){wbd.title='يوم الشغل الحالي '+today();wbd.setAttribute('aria-label','يوم الشغل الحالي '+today())}
 var hb=document.getElementById('helpBtn');if(hb)hb.classList.toggle('on',cur==='help');
 var rt=document.getElementById('railRepTabs'),rb=document.getElementById('railRepBtn');
 var tabs=document.getElementById('railAccTabs'),ab=document.getElementById('railAccBtn');
 /* قائمة فرعية واحدة بس مفتوحة في المرة، مصغر ومكبر */
 if(!document.body.classList.contains('railmini')){
  if(rt&&cur==='reports'){rt.hidden=false;if(rb)rb.setAttribute('aria-expanded','true');
   if(tabs)tabs.hidden=true;if(ab)ab.setAttribute('aria-expanded','false')}
  else if(tabs&&(cur==='co'||cur==='ot')){tabs.hidden=false;if(ab)ab.setAttribute('aria-expanded','true');
   if(rt)rt.hidden=true;if(rb)rb.setAttribute('aria-expanded','false')}}
 paintRail()}
var _alT;function schedAlerts(){clearTimeout(_alT);_alT=setTimeout(function(){if(window.requestIdleCallback)requestIdleCallback(renderAlerts,{timeout:600});else renderAlerts()},250)}
function render(){renderMain();renderBar();schedAlerts();dateReviewBanner();navObserve()}
/* ---------- زر رجوع الصفحات: سجل تنقل حقيقي خطوة خطوة ---------- */
var navStack=[],navCur=null,navLock=false,navArmed=false;
function navSetTab(){var b=sp&&sp.querySelector('[data-st].on');return b?b.dataset.st:'ph'}
function navSnap(){
 normAccTab();
 var setOpen=typeof sp!=='undefined'&&sp&&sp.style.display==='block';
 var key=setOpen?'set:'+navSetTab():(db.sel?'acc:'+db.sel:'page:'+htab);
 return {key:key,htab:htab,sel:db.sel||null,tab:tab,listKind:listKind,statementKind:statementKind,
  from:from,to:to,hq:hq,hfl:hfl,hs:hs,hday:hday,hdt:hdt,hkind:hkind,
  prF:(typeof prF!=='undefined'?prF:''),prT:(typeof prT!=='undefined'?prT:''),prK:(typeof prK!=='undefined'?prK:'pay'),
  closeDaySel:(typeof closeDaySel!=='undefined'?closeDaySel:''),
  set:setOpen?navSetTab():null,scroll:(typeof navCur!=='undefined'&&navCur)?navCur.scroll||0:0}}
function navBtnSync(){
 var b=document.getElementById('backBtn');if(!b)return;
 var on=navStack.length>0&&!document.body.classList.contains('locked');
 b.disabled=!on;
 b.title=on?'رجوع للصفحة اللي قبلها':'مفيش صفحة قبل كده';
 b.setAttribute('data-tip',b.title)}
function navObserve(){
 if(document.body.classList.contains('locked')){navBtnSync();return}
 var snap=navSnap();
 if(!navCur){navCur=snap;navBtnSync();return}
 if(snap.key===navCur.key){var sc=navCur.scroll;navCur=snap;if(navLock)navCur.scroll=sc;navBtnSync();return}
 if(!navLock){
  var top=navStack[navStack.length-1];
  if(!top||top.key!==navCur.key)navStack.push(navCur);
  if(navStack.length>50)navStack.splice(0,navStack.length-50)}
 navCur=snap;navBtnSync()}
function navReset(){navStack=[];navCur=null;navBtnSync()}
function navValid(snap){return !snap.sel||db.accounts.some(function(a){return a.id===snap.sel})}
function goBack(){
 if(document.body.classList.contains('locked'))return false;
 var dlgOpen=typeof dlgEl!=='undefined'&&dlgEl&&dlgEl.style.display==='flex';
 var sheet=document.getElementById('actSheet');
 if(dlgOpen||(sheet&&sheet.classList.contains('open')))return false;
 var snap=null;
 while(navStack.length){snap=navStack.pop();if(navValid(snap))break;snap=null}
 if(!snap){navBtnSync();return false}
 navLock=true;
 htab=snap.htab;db.sel=snap.sel;tab=snap.tab;listKind=snap.listKind;statementKind=snap.statementKind;normAccTab();
 from=snap.from;to=snap.to;hq=snap.hq;hfl=snap.hfl;hs=snap.hs;
 hday=snap.hday;hdt=snap.hdt;hkind=snap.hkind;
 if(typeof prF!=='undefined'){prF=snap.prF;prT=snap.prT;prK=snap.prK}
 if(typeof closeDaySel!=='undefined')closeDaySel=snap.closeDaySel;
 editId=null;entryOpen=true;arrearsOpen=false;
 if(typeof alp!=='undefined'&&alp)alp.style.display='none';
 closeSheet();
 if(snap.set){setSnapshot();sp.style.display='block';setTab(snap.set)}
 else if(typeof sp!=='undefined'&&sp)sp.style.display='none';
 var q=document.getElementById('hq');if(q)q.value=hq;
 render();
 navCur=navSnap();navCur.scroll=snap.scroll;
 window.scrollTo(0,snap.scroll||0);
 navLock=false;navBtnSync();
 return true}
function navArm(){
 window.__navState=function(){return{stack:navStack.map(function(x){return x.key}),cur:navCur?navCur.key:null}};
 if(navArmed)return;navArmed=true;
 try{history.pushState({ledgerNav:1},'')}catch(e){}
 window.addEventListener('popstate',function(){
  if(document.body.classList.contains('locked'))return;
  if(goBack()){try{history.pushState({ledgerNav:1},'')}catch(e){}}});
 var b=document.getElementById('backBtn');
 if(b)b.onclick=function(e){e.stopPropagation();goBack()};
 document.addEventListener('keydown',function(e){
  if(e.altKey&&e.key==='ArrowRight'&&!document.body.classList.contains('locked')){e.preventDefault();goBack()}});
 var tick=false;
 window.addEventListener('scroll',function(){
  if(tick||navLock)return;tick=true;
  requestAnimationFrame(function(){tick=false;if(navCur&&!navLock)navCur.scroll=window.scrollY||0})},{passive:true});
 document.addEventListener('input',function(e){
  if(e.target&&e.target.id==='hq'&&navCur)navCur.hq=e.target.value},true)}

var _drC=null;
function dateReviewBanner(){
 var _k=_dbV+'|'+today();
 if(_drC&&_drC.k===_k&&!_drC.n)return;
 var list=[];db.accounts.forEach(function(a){a.tx.forEach(function(t){if(t.dateReview||t.date>today())list.push([a,t])})});
 _drC={k:_k,n:list.length};
 var old=document.getElementById('dateReviewBanner');if(!list.length||document.body.classList.contains('locked')){if(old)old.remove();return}
 if(!old){old=document.createElement('section');old.id='dateReviewBanner';old.className='np';old.setAttribute('role','alert');document.body.prepend(old)}
 old.textContent='فيه '+list.length+' حركة بتاريخ مستقبلي من نسخة قديمة. مش محسوبة؛ راجع تاريخها أو احذفها. ';
 var b=document.createElement('button');b.type='button';b.className='sec';b.textContent='راجع الحركات';b.onclick=function(){
   if(document.body.classList.contains('locked'))return;
   dlg('حركات محتاجة مراجعة التاريخ','<div style="max-height:55vh;overflow:auto">'+list.map(function(pair,i){return '<div class="acc"><span>'+esc(pair[0].name)+' · '+esc(fmtTx(pair[1]))+'</span><span class="ract"><button class="del ed" data-date-review="'+i+'">فتح</button></span></div>'}).join('')+'</div>',[['إغلاق']],true);
   dlgEl.querySelector('.dbody').onclick=function(e){var k=e.target.closest('[data-date-review]');if(!k)return;var pair=list[Number(k.dataset.dateReview)];if(!pair)return;
    if(!can('edit')){deny();return}dclose();selAcc(pair[0].id);from=to='';tab='st';editId=pair[1].id;render()};
 };old.appendChild(b);
}

function showEntryType(type){
 normAccTab();
 if(tab==='st'){if(statementKind!=='all'&&statementKind!==type)statementKind='all';return}
 tab='st';statementKind=(type==='inv'||type==='ret'||type==='pay')?type:'all';
}
function saveAll(){if(guardMutate())return;
 var a=acc();if(!a)return;if(editId?!can('edit'):!can('tx')){deny();return}
 var g=function(k){return document.getElementById('f'+k)};
 var type=ftype,amt=r2(calcVal(g('Amt').value)),note=g('Note').value.trim();
 var etPre=editId&&a.tx.find(function(x){return x.id===editId});
 /* الدفع بلا خانة رقم: الجديد رقمه فاضي، وتعديل القديم يحتفظ برقمه
    في البيانات من غير ما يظهر. الفاتورة والمرتجع رقمهما من الخانة،
    ورقم المرتجع هو رقم فاتورة البيع المرتبطة بيه عند نفس الحساب. */
 var no=(type==='pay')?(etPre?String(etPre.no||''):'' ):g('No').value.trim();
 if(!({inv:1,ret:1,pay:1,open:1})[type]){notify('نوع الحركة مش واضح، اختار فاتورة أو دفع أو مرتجع');return}
 var et0=editId&&a.tx.find(function(x){return x.id===editId});
 var date=parseDate(g('Date').value)||(et0?et0.date:'');
 if(!date){notify('اكتب التاريخ');return}
 if(type==='open'?(isNaN(amt)||amt===0):!(amt>0)){notify(type==='open'?'اكتب مبلغ الرصيد (موجب = عليك، سالب = لك)':'اكتب مبلغًا أكبر من صفر');return}
 if(!okDate(date)){notify('اكتب التاريخ بالشكل ده: 2026-11-23');return}
 if(date>today()){notify(FUTURE_DATE);return}
 if(type==='inv'&&!no){notify('اكتب رقم الفاتورة');return}
 if(type==='ret'){var rne=retNoErr(a,no,etPre?etPre.id:null);
  if(rne){markReq(g('No'));notify(rne);return}clearReq(g('No'))}
 if(type==='ret'&&!note){markReq(g('Note'));notify('ملاحظة المرتجع إجبارية، اكتبها الأول');return}
 clearReq(g('Note'));
 var et=editId&&a.tx.find(function(x){return x.id===editId});
 if(et&&((et.type==='open')!==(type==='open'))){notify('الرصيد السابق نوعه ثابت ومش بيتبدل');return}
 var pm=type==='pay'&&g('Pm')?g('Pm').value:'',chq=(pm==='chq'&&et&&et.chq)?et.chq:'';
 var rcpt=type==='pay'?((a.payRcpt&&g('Rcpt'))?g('Rcpt').value.trim():(et?String(et.rcpt||''):'')):'';
 if(et?!guardOldNew(a,et,{type:type,date:date}):!guardTx(a,{type:type,date:date}))return;
 var W=type==='open'?[]:entryWarns(a,type,amt,date,no,et?et.id:null);
 var sensitive=!!(et&&isOldTx(a,et)&&(et.type!==type||r2(et.amount)!==amt||et.date!==date));
 var commit=function(reason){
  if(et){var old=txSnap(et);lg('تعديل حركة',a.name,fmtTx(et)+'  ←  '+fmtTx({type:type,no:no,amount:amt,date:date}));
   et.type=type;et.no=no;et.date=date;delete et.dateReview;et.amount=amt;et.note=note;et.up=Date.now();
   if(pm)et.pm=pm;else delete et.pm;if(chq)et.chq=chq;else delete et.chq;if(rcpt)et.rcpt=rcpt;else delete et.rcpt;
   if(type!=='pay'&&type!=='ret')delete et.alloc;
   audit('تعديل حركة',a,et,old,txSnap(et),reason,sensitive);
   editId=null;entryOpen=true;ftype=type;showEntryType(type);save();render();focusEntryFirst();toastUndo('تم حفظ التعديل',function(){undoTx(a.id,old)});return}
  lg('إضافة',a.name,fmtTx({type:type,no:no,amount:amt,date:date}));
  var nt={id:uid(),ts:Date.now(),type:type,no:no,date:date,amount:amt,note:note};if(pm)nt.pm=pm;if(chq)nt.chq=chq;if(rcpt)nt.rcpt=rcpt;
  a.tx.push(nt);
  audit('إضافة '+NAME[type],a,nt,null,txSnap(nt),'',false);
  showEntryType(type);
  entryOpen=true;ftype=type;save();render();focusEntryFirst();
  toast('تم الحفظ')};
 var go0=function(){
  if(sensitive){var parts=[];if(et.type!==type)parts.push('النوع من '+NAME[et.type]+' إلى '+NAME[type]);if(r2(et.amount)!==amt)parts.push('المبلغ');if(et.date!==date)parts.push('التاريخ');askReason('تغيير حركة قديمة','<p style="margin:0;line-height:1.8">دي حركة من يوم شغل فات وبتغيّر '+parts.join(' و')+'. التغيير حساس وبيتسجل قبل وبعد.</p>',commit)}
  else commit('')};
 var go=function(){if(type==='ret')confirmRet(a,[{no:no,amt:amt,note:note}],date,go0);else go0()};
 if(W.length)askW(W,go);else go();
}
document.getElementById('main').onclick=function(e){
 var d=e.target.dataset,id=e.target.id,cl=function(q){return e.target.closest?e.target.closest(q):null},x;
 if(cl('[data-del]')&&!can('del')||cl('[data-edit]')&&!can('edit')||cl('[data-move]')&&(!can('edit')||!can('del'))||id==='delAcc'&&!can('delacc')||(id==='editAccBtn'||cl('[data-addacc]'))&&!can('acc')||(id==='qOpen'||cl('[data-qt]'))&&!can('tx')){deny();return}
 if((x=cl('[data-ddt]'))){menuSet(x.parentNode,!x.parentNode.classList.contains('open'));return}
 if((x=cl('.dd'))&&cl('.ddm')){menuSet(x,false);x.querySelector('[data-ddt]').focus({preventScroll:true})}
 if((x=cl('[data-ar-toggle]'))){
  arrearsOpen=!arrearsOpen;x.setAttribute('aria-expanded',String(arrearsOpen));x.textContent=arrearsOpen?'إخفاء تفاصيل المتأخرات':'تفاصيل المتأخرات';
  var arBox=document.getElementById('arrearsDetails');arBox.hidden=!arrearsOpen;
  arBox.innerHTML=arrearsOpen?'<h2>تفاصيل المتأخرات</h2>'+arrears(acc()):'';return
 }
 if((x=cl('[data-addacc]'))){openAddAcc(x.dataset.addacc);return}
 if((x=cl('[data-qt]'))){openQuickTx(x.dataset.qt);return}
 if((x=cl('[data-entrytype]'))){switchEntryType(x.dataset.entrytype,false);return}
 if((x=cl('[data-mode]'))){fullMode=x.dataset.mode==='f';try{localStorage.setItem(FMK,fullMode?'f':'s')}catch(_){}renderMain();document.querySelector('[data-mode="'+(fullMode?'f':'s')+'"]').focus({preventScroll:true});return}
 if((x=cl('.hint'))){e.stopPropagation();dlg('شرح',esc(x.dataset.tip),[['فهمت','']]);return}
 if(d.prk){prK=d.prk;renderMain();return}
 if((x=cl('[data-health-act]'))){healthAct(x.dataset.healthAct,+x.dataset.hi);return}
 if(id==='clGo'){doCloseDay();return}
 if(id==='clReopen'){doReopenDay();return}
 if(id==='clSync'){if(!isMgr()){notify('المزامنة للمدير بس');return}try{syncNow()}catch(e){notify('المزامنة مش متاحة دلوقتي')}return}
 if(id==='clBk'){if(!isMgr()){notify('حفظ النسخة للمدير بس');return}bkSaveNow(JSON.stringify(db),'manual').then(function(ok){toast(ok?'اتحفظت نسخة احتياطية':'تعذر حفظ النسخة')});return}
 if(d.cld){var bd2=okDate(closeDaySel)?closeDaySel:today(),nd2=d.cld==='t'?today():addDays(bd2,+d.cld);if(nd2>today()){notify(FUTURE_DATE);return}closeDaySel=nd2;renderMain();return}
 if(cl('[data-moves-all]')){showMovesDetail();return}
 if((x=cl('[data-hcard]'))){var hk=x.dataset.hcard;if(hk==='total'){htab='co';hfl='';render();window.scrollTo(0,0)}else if(hk==='other'){htab='ot';hfl='';render();window.scrollTo(0,0)}else showHomeDetail(hk);return}
 if(d.htab){htab=d.htab;hfl='';render();return}
  if(d.hfl!==undefined){hfl=d.hfl;renderMain();return}
  if(d.pg){pgAll=true;renderMain();return}
  if(d.pghide){pgAll=false;renderMain();return}
  if(id==='revNew'){openReview();return}
  if(id==='revUndo'){undoReview();return}
  if(d.act){var AC=d.act;
   /* أدوات الورق كلها في تبويب كشف الحساب فقط، في الواجهة والتنفيذ */
   if(AC==='print'){if(!acc()||tab!=='st'){deny();return}prepPrint();window.print();return}
   if(['pdf','wa','xlsx','csv'].indexOf(AC)>-1){
    if(!can('exp')||!acc()||tab!=='st'){deny();return}
    if(AC==='pdf')savePdf();else if(AC==='wa')showWaText();
    else if(AC==='xlsx')expXlsx();else expCsv();return}
   if(['waHome','expAllXlsx','expAllCsv'].indexOf(AC)>-1){deny();return}
  }
 var lc=e.target.closest&&e.target.closest('[data-last]');if(lc&&!db.sel){showLast(lc.dataset.id,lc.dataset.last);return}
 if(d.dd){var bd=okDate(hday)?hday:today(),nd=d.dd==='t'?today():addDays(bd,+d.dd);if(nd>today()){notify(FUTURE_DATE);return}hday=nd;renderMain();return}
 var row=e.target.closest('[data-id]');
 if(row&&!db.sel){selAcc(row.dataset.id);from=to='';tab='st';editId=null;render();return}
 if(id==='entryCancel'){editId=null;entryOpen=true;renderMain();focusEntryFirst();return}
 if(id==='saveAll'){saveAll();return}
 if(id==='csv'){if(!can('exp')||!acc()||tab!=='st'){deny();return}expCsv();return}
 if(id==='qOpen'){openQuick();return}
 if(id==='qAdd'){qAddRow();return}
 if(id==='qClose'){closeQuick();return}
 if(id==='qSave'){qSave();return}
 else if(d.tab){tab=d.tab==='mo'?'mo':'st';pgAll=false;renderMain();navObserve()}
 else if(d.edit){editId=d.edit;renderMain()}
 else if(d.cancel){editId=null;entryOpen=true;renderMain();focusEntryFirst()}
 else if(id==='clr'){from=to='';renderMain();navObserve()}
 else if(id==='delAcc'){delAccount()}
 else if(id==='editAccBtn'){editAcc()}
 else if(d.move){moveTx(d.move)}
 else if(d.del){delTx(d.del)}};
document.getElementById('main').oninput=function(e){
 if(e.target.classList&&e.target.classList.contains('reqErr')&&e.target.value.trim())clearReq(e.target);
 if(e.target.classList&&e.target.classList.contains('dt')){wdUpd(e.target);return}
 if(e.target.closest&&e.target.closest('#quick')){qSum();return}};
document.getElementById('main').onkeydown=function(e){
 var tg=e.target;if((e.key==='ArrowUp'||e.key==='ArrowDown')&&tg.classList&&tg.classList.contains('dt')&&tg.id!=='from'&&tg.id!=='to'){var cd=parseDate(tg.value);if(okDate(cd)){e.preventDefault();var nd=addDays(cd,e.key==='ArrowUp'?1:-1);if(nd>today()){notify(FUTURE_DATE);return}tg.value=nd;wdUpd(tg);if(tg.id==='dDate')dayUpd()}return}
 if(e.key!=='Enter')return;if(e.target.closest&&e.target.closest('#quick')){qEnter(e);return}if(e.target.id==='dDate'){dayUpd();return}if(e.target.tagName==='INPUT'&&e.target.closest&&e.target.closest('#entry')){var rw2=document.getElementById('fRcptW'),rcOn=rw2&&rw2.style.display!=='none';var nx2=(ftype==='pay'?(rcOn?{fDate:'fRcpt',fRcpt:'fAmt',fAmt:'fNote'}:{fDate:'fAmt',fAmt:'fNote'}):{fDate:'fNo',fNo:'fAmt',fAmt:'fNote'})[e.target.id];if(nx2&&!e.ctrlKey){e.preventDefault();document.getElementById(nx2).focus()}else saveAll()}};
document.getElementById('main').onchange=function(e){
 if(e.target.id==='aFilter'){statementKind=e.target.value;pgAll=false;renderMain();navObserve();document.getElementById('aFilter').focus({preventScroll:true});return}
 if(e.target.id==='hs'){hs=e.target.value;renderMain();return}
 if(e.target.id==='fPm'){pmSync();return}
 if(e.target.id==='dDate'){dayUpd();return}
 if(e.target.id==='clDate'){var cv=parseDate(e.target.value);if(!okDate(cv)||cv>today()){e.target.value=closeDaySel||today();wdUpd(e.target);notify(okDate(cv)?FUTURE_DATE:'اكتب التاريخ بالشكل ده: 2026-11-23');return}closeDaySel=cv;renderMain();return}
 if(e.target.id==='dType'){hdt=e.target.value;var dr=document.getElementById('dRes');if(dr)dr.innerHTML=dayHtml();return}
 if(e.target.id==='dKind'){hkind=e.target.value;var dr2=document.getElementById('dRes');if(dr2)dr2.innerHTML=dayHtml();return}
 if(e.target.classList&&e.target.classList.contains('dt')&&e.target.id!=='from'&&e.target.id!=='to'){e.target.value=parseDate(e.target.value);wdUpd(e.target);return}
 if(e.target.id==='qType'){var qtv=e.target.value;qSyncType(qtv);setType(qtv);var fdq=document.getElementById('fDate');if(fdq){fdq.value=entryDate(qtv,acc());wdUpd(fdq)}return}
 /* db.grace محفوظ في البيانات والمزامنة للتوافق بس، ومفيش خانة إدخال له ولا بيأثر في المتأخرات. */
 if(e.target.id==='from'||e.target.id==='to'){var f=e.target.id==='from',v=parseDate(e.target.value),msg='';
  if(v&&!okDate(v))msg='اكتب التاريخ بالشكل ده: 2026-11-23';else if(v>today())msg=FUTURE_DATE;
  else if(v&&(f?v>(to||today()):from&&from>v))msg='تاريخ البداية لازم يكون قبل تاريخ النهاية أو في نفس اليوم.';
  if(msg){e.target.value=f?from:to;wdUpd(e.target);notify(msg);return}
  if(f)from=v;else to=v;renderMain();navObserve()}};

function toast(m){if(_localProblem&&_dirty)return;document.querySelectorAll('.toast').forEach(function(x){x.remove()});var t=document.createElement('div');t.textContent=m;t.className='np toast';document.body.appendChild(t);setTimeout(function(){t.remove()},2600)}

/* ===== quick weekly entry ===== */
function qRowHtml(i){return '<tr><td><span class="num">'+i+'</span></td><td class="qnw"><input class="qn"></td><td><input class="en qa" inputmode="decimal" placeholder="0.00"></td><td class="qpmw" hidden><select class="qpm" aria-label="طريقة الدفع"><option value="">كاش</option><option value="trf">تحويل</option></select></td><td><input class="qo"></td></tr>'}
function qHelp(type){
 if(type==='inv')return 'اكتب رقم الفاتورة ثم المبلغ واضغط Enter للسطر اللي بعده. تقدر تلصق (Paste) أسطر منسوخة من Excel: رقم ثم مبلغ.';
 if(type==='ret')return 'اكتب رقم فاتورة البيع المرتبطة بالمرتجع ثم المبلغ ثم الملاحظة، والرقم لازم يكون فاتورة موجودة عند المورد ده والملاحظة إجبارية في كل سطر، واضغط Enter للسطر اللي بعده. قبل الحفظ هيطلع تأكيد واحد بكل السطور. تقدر تلصق (Paste) أسطر منسوخة من Excel: رقم فاتورة ثم مبلغ ثم ملاحظة.';
 var ca=acc();if(ca&&ca.payRcpt)return 'اكتب رقم الإيصال (اختياري) ثم المبلغ واضغط Enter للسطر اللي بعده. طريقة الدفع لكل سطر لوحدها: كاش أو تحويل. تقدر تلصق (Paste) أسطر منسوخة من Excel: رقم إيصال ثم مبلغ ثم ملاحظة.';
 return 'اكتب المبلغ واضغط Enter للسطر اللي بعده. طريقة الدفع لكل سطر لوحدها: كاش أو تحويل. تقدر تلصق (Paste) أسطر منسوخة من Excel: مبلغ ثم ملاحظة.'}
function qSyncType(type){
 var t=document.getElementById('qTitle');if(t)t.textContent='إدخال سريع: '+QNAME[type]+' مرة واحدة';
 var ca=acc(),rcOn=type==='pay'&&ca&&ca.payRcpt;
 var l=document.getElementById('qNoL');if(l){l.textContent=rcOn?'رقم الإيصال (اختياري)':'رقم الفاتورة';l.hidden=type==='pay'&&!rcOn}
 document.querySelectorAll('#qb .qnw').forEach(function(c){c.hidden=type==='pay'&&!rcOn});
 var qnl=document.getElementById('qNoteL');if(qnl)qnl.textContent=type==='ret'?'ملاحظة (إجبارية)':'ملاحظة';
 var h=document.getElementById('qHelp');if(h)h.textContent=qHelp(type);
 var pm=document.getElementById('qPmL');if(pm)pm.hidden=type!=='pay';
 document.querySelectorAll('#qb .qpmw').forEach(function(c){c.hidden=type!=='pay'});
 var qt=document.getElementById('qType');if(qt&&qt.value!==type)qt.value=type;
 var qd=document.getElementById('qDate');if(qd){qd.value=entryDate(type,acc());wdUpd(qd)}
 var qb=document.getElementById('qOpen');if(qb)qb.textContent='إدخال سريع ('+QNAME[type]+')'}
function qCapture(){var rows=[];document.querySelectorAll('#qb tr').forEach(function(r){
  rows.push({amt:r.querySelector('.qa').value,no:r.querySelector('.qn').value,
   note:r.querySelector('.qo').value,pm:r.querySelector('.qpm')?r.querySelector('.qpm').value:''})});return rows}
function qRestore(rows){var b=document.getElementById('qb');if(!b)return;
 while(b.rows.length<rows.length)qAddRow();
 rows.forEach(function(x,i){var r=b.rows[i];r.querySelector('.qa').value=x.amt;r.querySelector('.qn').value=x.no;
  r.querySelector('.qo').value=x.note;if(r.querySelector('.qpm'))r.querySelector('.qpm').value=x.pm||''});qSum()}
function qAddRow(n){var b=document.getElementById('qb');if(!b)return;for(var k=0;k<(n||1);k++)b.insertAdjacentHTML('beforeend',qRowHtml(b.rows.length+1));
 var qt=document.getElementById('qType');if(qt){var ca=acc();document.querySelectorAll('#qb .qnw').forEach(function(c){c.hidden=qt.value==='pay'&&!(ca&&ca.payRcpt)})}}
function closeQuick(){var s=document.getElementById('qslot');if(s)s.innerHTML=''}
function openQuick(){if(guardMutate())return;
 if(!can('tx')){deny();return}
 var qtype=({inv:1,ret:1,pay:1})[ftype]?ftype:'inv';
 var slot=document.getElementById('qslot');if(!slot)return;
 if(document.getElementById('quick')){closeQuick();return}
 slot.innerHTML='<div class="card np" id="quick" style="border-color:var(--g);margin-bottom:12px"><h2 id="qTitle">إدخال سريع: '+QNAME[qtype]+' مرة واحدة</h2>'+
 '<div class="row" style="flex-wrap:wrap;align-items:flex-end"><div class="f" style="flex:1 1 170px"><label>التاريخ (لكل السطور)<small class="wd">'+dayName(entryDate(qtype,acc()))+'</small></label><input class="en dt" inputmode="numeric" placeholder="24 أو 24/11 أو 24/11/2026" maxlength="10" id="qDate" value="'+entryDate(qtype,acc())+'"></div>'+
 '<div class="f" style="flex:1 1 150px"><label>النوع</label><select id="qType"><option value="inv">فاتورة</option><option value="ret">مرتجع</option><option value="pay">دفع</option></select></div></div>'+
 '<div class="tw"><table class="qtable"><thead><tr><th>#</th><th id="qNoL">'+NOL[qtype]+'</th><th>المبلغ</th><th id="qPmL" hidden>طريقة الدفع</th><th id="qNoteL">ملاحظة</th></tr></thead><tbody id="qb"></tbody></table></div>'+
 '<div class="row" style="margin-top:8px;align-items:center;flex-wrap:wrap"><button class="sec" id="qAdd">+ سطر</button><span>عدد السطور: <b id="qCnt">0</b></span><span>الإجمالي: <b id="qSum">0.00</b></span><button id="qSave">حفظ الكل</button><button class="sec" id="qClose">إغلاق</button></div>'+
 '<div id="qHelp" style="color:var(--mute);font-size:13px">'+qHelp(qtype)+'</div></div>';
 document.getElementById('qType').value=qtype;
 qAddRow(8);qSyncType(qtype);
 clearTimeout(_focusEntryT);var ca2=acc(),f=document.querySelector(qtype==='pay'&&!(ca2&&ca2.payRcpt)?'#qb .qa':'#qb .qn');if(f)f.focus();
 document.getElementById('quick').scrollIntoView({block:'nearest'});
}
function qSum(){
 var rows=document.querySelectorAll('#qb tr'),s=0,c=0;
 rows.forEach(function(r){var v=calcVal(r.querySelector('.qa').value);if(v>0){s+=v;c++}});
 var a=document.getElementById('qSum'),b=document.getElementById('qCnt');
 if(a)a.innerHTML=fmt(s);if(b)b.textContent=c;
}
function qEnter(e){
 var t=e.target;if(t.tagName!=='INPUT')return;
 var tr=t.closest('tr');if(!tr)return;
 e.preventDefault();
 var qtype=document.getElementById('qType')?document.getElementById('qType').value:'inv';
 if(t.classList.contains('qn')){tr.querySelector('.qa').focus();return}
 if(t.classList.contains('qa')){tr.querySelector('.qo').focus();return}
 var nx=tr.nextElementSibling;if(!nx){qAddRow();nx=tr.nextElementSibling}
 var ca=acc();nx.querySelector(qtype==='pay'&&!(ca&&ca.payRcpt)?'.qa':'.qn').focus();
}
function qSave(){if(guardMutate())return;
 var a=acc();if(!a)return;if(!can('tx')){deny();return}
 var type=document.getElementById('qType').value,date=parseDate(document.getElementById('qDate').value);
 if(!({inv:1,ret:1,pay:1})[type]){notify('اختار نوع الحركة: فاتورة أو مرتجع أو دفع');return}
 if(okDate(date)&&!guardTx(a,{type:type,date:date}))return;
 if(!date){notify('اكتب التاريخ');return}
 if(!okDate(date)){notify('اكتب التاريخ بالشكل ده: 2026-11-23');return}
 if(date>today()){notify(FUTURE_DATE);return}
 var items=[],rows=document.getElementById('qb').rows;
 for(var i=0;i<rows.length;i++){
  var r=rows[i],no=type==='pay'?'':r.querySelector('.qn').value.trim(),rcpt=type==='pay'&&a.payRcpt?r.querySelector('.qn').value.trim():'',raw=r.querySelector('.qa').value.trim(),note=r.querySelector('.qo').value.trim(),pm=type==='pay'&&r.querySelector('.qpm')?r.querySelector('.qpm').value:'';
  if(raw===''&&!no&&!rcpt&&!note)continue;
  var amt=r2(calcVal(raw));
  if(!(amt>0)){notify('سطر '+(i+1)+': اكتب مبلغًا أكبر من صفر');return}
  if(type==='inv'&&!no){notify('سطر '+(i+1)+': اكتب رقم الفاتورة');return}
  if(type==='ret'){var rne2=retNoErr(a,no,null);
   if(rne2){markReq(r.querySelector('.qn'));notify('سطر '+(i+1)+': '+rne2);return}
   clearReq(r.querySelector('.qn'))}
  if(type==='ret'&&!note){markReq(r.querySelector('.qo'));notify('سطر '+(i+1)+': ملاحظة المرتجع إجبارية، اكتبها الأول');return}
  clearReq(r.querySelector('.qo'));
  items.push({no:no,amt:amt,note:note,pm:pm,rcpt:rcpt});
 }
 if(!items.length){notify('مفيش سطور فيها مبالغ');return}
  var W=[];
  if(type==='inv'){
   var seen={},dups=[];
   items.forEach(function(x){if(seen[x.no]||Accounts.duplicateNumber(a,'inv',x.no))dups.push(x.no);seen[x.no]=1});
   if(dups.length)W.push('أرقام فواتير مكررة أو موجودة من قبل: '+dups.join(', '));
  }
  var qt=r2(items.reduce(function(r,x){return r+x.amt},0));
  if(type==='pay'||type==='ret'){var cb=Math.max(totals(a).b,0);if(Accounts.overpayWarning(a,type,qt,today(),{balance:cb,tolerance:0.005}))W.push('إجمالي ال'+NAME[type]+' ('+n2(qt)+') أكبر من المديونية الحالية ('+n2(cb)+').')}
  var dw=dateWarn(date);if(dw)W.push(dw);
  var go0=function(){var now=Date.now();lg('إدخال سريع',a.name,items.length+' '+NAME[type]);
 items.forEach(function(x,n){var nt={id:uid(),ts:now+n,type:type,no:x.no,date:date,amount:x.amt,note:x.note};if(x.pm)nt.pm=x.pm;if(x.rcpt)nt.rcpt=x.rcpt;
  a.tx.push(nt);audit('إضافة '+NAME[type]+' (إدخال سريع)',a,nt,null,txSnap(nt),'',false)});
 ftype=type;showEntryType(type);
 save();render();focusEntryFirst();toast('تم حفظ '+items.length+' ('+NAME[type]+')');};
 var go=function(){if(type==='ret')confirmRet(a,items,date,go0);else go0()};
 if(W.length)askW(W,go);else go();
}
document.getElementById('main').addEventListener('focusin',function(e){var t=e.target;if(t.tagName==='INPUT'&&t.classList.contains('dt'))t.select()});
document.getElementById('main').onpaste=function(e){
 var t=e.target;if(!t.closest||!t.closest('#quick')||!t.closest('#qb'))return;
 var txt=(e.clipboardData||window.clipboardData).getData('text');
 var lines=txt.split(/\r?\n/).filter(function(l){return l.trim()!==''});
 if(lines.length<2)return;
 e.preventDefault();
 var b=document.getElementById('qb'),idx=t.closest('tr').rowIndex-1;
 lines.forEach(function(l,k){
  var parts=l.split('\t');
  if(parts.length<2){var m=l.trim().match(/^(.*?)[\s,;]+([\d.,\u0660-\u0669\u066B]+)$/);parts=m?[m[1],m[2]]:[l,'']}
  while(b.rows.length<=idx+k)qAddRow();
  var r=b.rows[idx+k],pt=document.getElementById('qType')?document.getElementById('qType').value:'inv';
  var ca=acc();
  if(pt==='inv'||pt==='ret'||(pt==='pay'&&ca&&ca.payRcpt)){r.querySelector('.qn').value=parts[0].trim();r.querySelector('.qa').value=parts[1]||'';
   if(parts[2])r.querySelector('.qo').value=parts.slice(2).join(' ').trim()}
  else{r.querySelector('.qa').value=parts[0].trim();
   if(parts[1])r.querySelector('.qo').value=parts.slice(1).join(' ').trim()}
 });
 qSum();
};

/* ===== automatic backup ===== */
var bk={mode:'none',dir:null},bt=null; /* مفيش وضع فولدر متصفح (FSA): النسخ يا Electron يا مركز محلي على الجهاز */
function bkParts(n){var m=/^ledger-backup-(\d{4}-\d{2}-\d{2})(?:-(\d{2})(\d{2})(\d{2}))?(?:-\d+)?\.json$/.exec(String(n||''));return m?{date:m[1],time:m[2]?m[2]+':'+m[3]+':'+m[4]:''}:null}
function bkLabel(n){var p=bkParts(n);if(!p)return esc(String(n||''));return D(p.date)+(p.time?' <span class="num" style="color:var(--mute)">'+p.time+'</span>':'')}
function idb(){return new Promise(function(res,rej){var done=false,to=setTimeout(function(){if(!done){done=true;rej(new Error('idb timeout'))}},2000);var r;try{r=indexedDB.open('ledger-bk',1)}catch(e){clearTimeout(to);rej(e);return}r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){if(!done){done=true;clearTimeout(to);res(r.result)}};r.onerror=function(){if(!done){done=true;clearTimeout(to);rej(r.error)}};r.onblocked=function(){if(!done){done=true;clearTimeout(to);rej(new Error('idb blocked'))}}})}
function idbGet(k){return idb().then(function(d){return new Promise(function(res,rej){var q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})})}
function idbSet(k,v){return idb().then(function(d){return new Promise(function(res,rej){var tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)}})})}
function idbKeys(){return idb().then(function(d){return new Promise(function(res,rej){var q=d.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=function(){res(q.result||[])};q.onerror=function(){rej(q.error)}})})}
function idbDel(k){return idb().then(function(d){return new Promise(function(res,rej){var tx=d.transaction('kv','readwrite');tx.objectStore('kv').delete(k);tx.oncomplete=function(){res()};tx.onerror=function(){rej(tx.error)}})})}
/* مركز نسخ محلي على الويب/الموبايل: كل نسخة بمفتاحها ووقتها ونوعها، وقائمة
   الاسترجاع بتقراها فعلًا. النسخ القديمة بمفتاح ledger-before-* بتتقرأ كمان. */
function bkLocalList(){return idbKeys().then(function(keys){
 var mine=keys.filter(function(k){return /^ledger-(bk|before)-/.test(String(k))});
 return Promise.all(mine.map(function(k){return idbGet(k).then(function(v){
  var meta=null;try{meta=typeof v==='string'?JSON.parse(v):v}catch(e){}
  if(meta&&meta.json)return{key:String(k),ts:+meta.ts||0,kind:meta.kind||'manual',size:String(meta.json).length,json:meta.json};
  if(typeof v==='string'&&v)return{key:String(k),ts:0,kind:String(k).replace('ledger-before-',''),size:v.length,json:v};
  return null}).catch(function(){return null})}))
  .then(function(l){return l.filter(Boolean)})}).catch(function(){return[]})
 .then(function(l){var seen={};l.forEach(function(x){seen[x.key]=1});
  try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
   if(!/^ledger-bk-/.test(k)||seen[k])continue;var v=localStorage.getItem(k),meta=null;
   try{meta=JSON.parse(v)}catch(e){}
   if(meta&&meta.json)l.push({key:k,ts:+meta.ts||0,kind:meta.kind||'manual',size:String(meta.json).length,json:meta.json})}}catch(e){}
  return l.sort(function(a,b){return b.ts-a.ts})})}
function bkLocalPrune(keep){return bkLocalList().then(function(l){
 var extra=l.slice(keep||10);extra.forEach(function(x){try{localStorage.removeItem(x.key)}catch(e){}});return Promise.all(extra.map(function(x){return idbDel(x.key).catch(function(){})}))}).catch(function(){})}
function bkKindTxt(k){return{restore:'قبل استرجاع',manual:'يدوية',update:'قبل تحديث',daily:'يومية',auto:'تلقائية'}[k]||k}
function bkMark(){try{localStorage.setItem('ledger-lastbackup',String(Date.now()))}catch(e){}bkShow();try{renderAlerts()}catch(e){}}
function bkShow(){
 var st=document.getElementById('bkStat'),bn=document.getElementById('bkSet');if(!st||!bn)return;
 var ts=0;try{ts=parseInt(localStorage.getItem('ledger-lastbackup'),10)||0}catch(e){}
 var days=ts?Math.floor((Date.now()-ts)/86400000):null;
 if(bk.mode==='electron'){
  st.textContent='نسخ تلقائي كل يوم في: '+(bk.dir||'')+(ts?' | آخر نسخة: '+(days===0?'النهارده':'من '+days+' يوم'):' | لسه مفيش نسخة.');
  st.style.color=(!ts||days>=3)?'var(--red)':'var(--mute)';
  bn.style.display='block';bn.textContent='تغيير فولدر النسخ';return;
 }
 /* على الموبايل/الويب النسخ المحلية على الجهاز وتتسترجع من قائمة النسخ، ونسخة Drive بتتحدث مع كل حفظ. */
 var sl=(syncStatus&&syncStatus.lastAt)||0,sd=sl?Math.floor((Date.now()-sl)/86400000):null;
 st.textContent='النسخ المحلية محفوظة على الجهاز وتقدر تسترجعها من «استرجاع من النسخ» في منطقة الخطر، ونسخة Google Drive بتتحدّث مع كل حفظ.'+(sl?(' | آخر تحديث: '+(sd===0?'النهارده':'من '+sd+' يوم')):(syncAccount?' | لسه مفيش تحديث.':' | المزامنة مش متصلة.'));
 st.style.color=sl?'var(--mute)':'var(--red)';
 bn.style.display='none';
}
/* نسخة إجبارية قبل أي استرجاع أو استيراد. بترجع true لو فيه نسخة اتحفظت فعلاً. */
function bkSaveNow(json,kind){
 if(window.pharmacyBackup&&window.pharmacyBackup.save){
  return window.pharmacyBackup.save(json,kind).then(function(r){return !!(r&&r.ok)}).catch(function(){return false});
 }
 var key='ledger-bk-'+Date.now()+'-'+(kind||'manual')+'-'+Math.random().toString(36).slice(2,7);
 var payload=JSON.stringify({ts:Date.now(),kind:kind||'manual',json:json});
 return idbSet(key,payload).then(function(){return idbGet(key)}).then(function(v){
  if(v!==payload)throw new Error('verify');bkMark();return bkLocalPrune(10).then(function(){return true})})
 .catch(function(){/* IndexedDB مش متاح أو اتأخر: نسخة في localStorage بنفس المفتاح،
    وتتقرأ من نفس قائمة الاسترجاع، ونتحقق منها قبل أي رسالة نجاح. */
  try{localStorage.setItem(key,payload);
   if(localStorage.getItem(key)!==payload)return false;
   bkMark();return bkLocalPrune(10).then(function(){return true})}catch(e){return false}});
}
function autoBackup(){
 if(!db.accounts.length)return;
 var json=JSON.stringify(db);
 if(bk.mode==='electron'){
  window.pharmacyBackup.save(json).then(function(r){if(r&&r.ok)bkMark();else toast('تعذر النسخ التلقائي')}).catch(function(){});
 }else{
  var dayKey='ledger-bk-auto-day',todayKey=new Date().toDateString(),last='';
  try{last=localStorage.getItem(dayKey)||''}catch(e){}
  if(last!==todayKey)bkSaveNow(json,'daily').then(function(ok){if(ok){try{localStorage.setItem(dayKey,todayKey)}catch(e){}}});
 }
}
function schedBackup(){clearTimeout(bt);bt=setTimeout(autoBackup,4000)}
function bkInit(){
 if(window.pharmacyBackup){
  bk.mode='electron';
  window.pharmacyBackup.info().then(function(i){bk.dir=i.dir;bkShow();setTimeout(autoBackup,1500)}).catch(function(){bkShow()});
  return;
 }
 /* على الموبايل (نسخة الويب) مفيش نسخة على فولدر في الجهاز: النسخة الاحتياطية هي المزامنة على Drive.
    كده مفيش نافذة إذن من المتصفح ولا سؤال كل مرة. النسخة على فولدر فضلت في نسخة الكمبيوتر بس. */
 bkShow();
}
document.getElementById('bkSet').onclick=function(){
 if(!isMgr()){deny();return}
 if(bk.mode==='electron'){
  window.pharmacyBackup.choose().then(function(d){if(d){bk.dir=d;bkShow();autoBackup()}});
 }
};

/* ===== login ===== */
var AK='ledger-auth-v1',auth=null,tries=0,lockUntil=0,lockN=0,lockEl=document.getElementById('lock'),LKK='ledger-lock-v1';
try{var lq=JSON.parse(localStorage.getItem(LKK));if(lq){lockUntil=lq.until||0;lockN=lq.n||0}}catch(e){}
function lkSave(){try{localStorage.setItem(LKK,JSON.stringify({n:lockN,until:lockUntil}))}catch(e){}}
function badTry(){if(++tries>=5){tries=0;lockN++;lockUntil=Date.now()+Math.min(30000*Math.pow(2,lockN-1),600000);lkSave()}}
function waitTxt(w){return w>=60000?Math.ceil(w/60000)+' دقيقة':Math.ceil(w/1000)+' ثانية'}
try{auth=JSON.parse(localStorage.getItem(AK))}catch(e){}
if(!auth||!auth.hash)auth=null;
if(auth&&auth.emp&&!Array.isArray(auth.emps)){var oe=auth.emp;auth.emps=[{id:rnd(4),user:oe.user,name:oe.user,salt:oe.salt,hash:oe.hash,perms:{}}];delete auth.emp;try{localStorage.setItem(AK,JSON.stringify(auth))}catch(e){}}
if(auth&&!Array.isArray(auth.emps))auth.emps=[];
if(auth&&!auth.mname)auth.mname='مدير الحسابات';
if(auth&&!auth.rev)auth.rev=Date.now();
function hex(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return('0'+x.toString(16)).slice(-2)}).join('')}
function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return hex(a)}
function hashPw(pw,salt){var e=new TextEncoder();return crypto.subtle.importKey('raw',e.encode(pw),'PBKDF2',false,['deriveBits']).then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',salt:e.encode(salt),iterations:100000,hash:'SHA-256'},k,256)}).then(hex)}
var ROLE='own',EMP=null,SK='ledger-session-v1',UK='ledger-lastuser-v1';
/* ---- an eye on every password field: shows what was typed, without moving the text ---- */
function eyeSvg(open){
 return open
  ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/></svg>'
  : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><path d="M4 4l16 16"/></svg>';
}
function addEyes(root){
 if(!root||!root.querySelectorAll)return;
 Array.prototype.forEach.call(root.querySelectorAll('input[type="password"]'),function(inp){
  if(inp.parentNode&&inp.parentNode.classList&&inp.parentNode.classList.contains('pwrap'))return;
  var w=document.createElement('span');w.className='pwrap';
  inp.parentNode.insertBefore(w,inp);w.appendChild(inp);
  var b=document.createElement('button');b.type='button';b.className='peye';b.setAttribute('aria-label','إظهار كلمة السر');
  b.innerHTML=eyeSvg(false);
  b.onmousedown=function(ev){ev.preventDefault()};
  b.onclick=function(){var open=inp.type==='password';inp.type=open?'text':'password';b.innerHTML=eyeSvg(open);b.setAttribute('aria-label',open?'إخفاء كلمة السر':'إظهار كلمة السر');try{inp.focus();var n=inp.value.length;inp.setSelectionRange(n,n)}catch(e){}};
  w.appendChild(b);
 });
}
/* ---- «حفظ تسجيل الدخول»: keep the session on this device, or end it when the app closes ---- */
var KEEP_KEY='ledger-keep-v1';
function keepOn(){try{return localStorage.getItem(KEEP_KEY)!=='0'}catch(e){return true}}
function setKeep(v){try{localStorage.setItem(KEEP_KEY,v?'1':'0')}catch(e){}}
function setSess(){try{var H=ROLE==='emp'&&EMP?EMP:auth;var j=JSON.stringify({u:H.user,h:H.hash});
  if(keepOn()){localStorage.setItem(SK,j);try{sessionStorage.removeItem(SK)}catch(e){}}
  else{try{sessionStorage.setItem(SK,j)}catch(e){};localStorage.removeItem(SK)}
  localStorage.setItem(UK,H.user)}catch(e){}}
function clrSess(){try{localStorage.removeItem(SK);sessionStorage.removeItem(SK)}catch(e){}}
function sessOk(){try{var q=JSON.parse(localStorage.getItem(SK)||'null');if(!q)try{q=JSON.parse(sessionStorage.getItem(SK)||'null')}catch(e){q=null}
 if(!auth||!q)return false;if(q.u===auth.user&&q.h===auth.hash){ROLE='own';EMP=null;return true}var em=(auth.emps||[]).find(function(x){return x.user===q.u&&x.hash===q.h});if(em){ROLE='emp';EMP=em;return true}return false}catch(e){return false}}
function lastUser(){try{return localStorage.getItem(UK)||''}catch(e){return ''}}
function saveAuth(){try{
  auth.rev=Date.now();
  if(!auth.gemail){var ga=(syncAccount&&syncAccount.email)||'';if(ga)auth.gemail=String(ga).toLowerCase()}
  localStorage.setItem(AK,JSON.stringify(auth))
 }catch(e){}setSess();try{usersPush(true)}catch(e){}}
/* ---- users ride in the data file, so every device shows the same people ---- */
function usersSnap(){
 var a=auth||{};
 /* the manager's own password never leaves the device: a synced copy would let the other
    device's record silently replace it, which is exactly how a login gets locked out */
 return {rev:+a.rev||0,mname:a.mname||'مدير الحسابات',
  pwRev:+a.pwRev||0,
  emps:((a.emps)||[]).map(function(e){return {id:e.id,user:e.user,name:e.name||e.user,salt:e.salt,hash:e.hash,role:'emp',perms:e.perms||{}}})};
}
function usersPush(force){
 if(!auth)return;
 var s=usersSnap();
 if(!force&&db&&db.users&&JSON.stringify(db.users)===JSON.stringify(s))return;
 try{db.users=s;save()}catch(e){}
}
function usersAdopt(){
 if(!db||!db.users)return false;
 var r=+db.users.rev||0;
 if(auth&&r<=(+auth.rev||0))return false;
 /* only the people and the display name travel; the manager keeps this device's password */
 if(!auth)return false;
 auth.rev=r;
 /* another device set a new password: say so on this screen, never adopt it */
 if((+db.users.pwRev||0)>(+auth.pwRev||0))auth.pwOtherRev=+db.users.pwRev;
 if(db.users.mname)auth.mname=db.users.mname;
 auth.emps=(db.users.emps||[]).map(function(e){return {id:e.id,user:e.user,name:e.name||e.user,salt:e.salt,hash:e.hash,perms:e.perms||{}}});
 try{localStorage.setItem(AK,JSON.stringify(auth))}catch(e){}
 /* an employee removed on another device must not keep working here */
 try{if(ROLE==='emp'&&EMP){var me=(auth.emps||[]).find(function(x){return x.id===EMP.id});
  if(!me||me.hash!==EMP.hash){EMP=null;ROLE='own';clrSess();try{viewLogin()}catch(e){}showLock('login')}
  else{EMP=me;applyPerms();if(typeof render==='function')render()}}}catch(e){}
 return true;
}
/* ---- manager credentials this device has known, so an older password keeps working ---- */
function credKey(c){return String((c&&c.salt)||'')+'|'+String((c&&c.hash)||'')}
function credAdd(c){
 if(!c||!c.salt||!c.hash||!auth)return false;
 if(credKey(c)===credKey(auth))return false;
 var L=auth.alts=auth.alts||[];
 if(L.some(function(x){return credKey(x)===credKey(c)}))return false;
 L.push({user:String(c.user||''),salt:String(c.salt),hash:String(c.hash)});
 while(L.length>8)L.shift();
 return true;
}
function credList(){
 var L=[{user:auth.user,salt:auth.salt,hash:auth.hash}];
 (auth.alts||[]).forEach(function(c){if(credKey(c)!==credKey(auth))L.push(c)});
 return L;
}
function credTry(pw,list){
 return list.reduce(function(p,c){
  return p.then(function(hit){ if(hit)return hit;
   if(!c.salt||!c.hash)return null;
   return hashPw(pw,c.salt).then(function(h){return h===c.hash?c:null}).catch(function(){return null})});
 },Promise.resolve(null));
}
function credPromote(c){
 if(!c||credKey(c)===credKey(auth))return;
 var old={user:auth.user,salt:auth.salt,hash:auth.hash};
 auth.user=c.user||auth.user;auth.salt=c.salt;auth.hash=c.hash;
 credAdd(old);
 try{localStorage.setItem(AK,JSON.stringify(auth))}catch(e){}
 try{lg('استعادة كلمة السر','مدير الحسابات','')}catch(e){}
}
var PERMS=Perms.PERMS,PSHORT={tx:'تسجيل حركات',edit:'تعديل',del:'حذف حركات',acc:'إضافة/تعديل حسابات',delacc:'حذف حسابات',exp:'تصدير ومشاركة'};
function curUser(){return{role:ROLE==='emp'?'emp':'manager',perms:EMP&&EMP.perms,elevated:ELEV}}
function can(k){return Perms.can(curUser(),k)}
function deny(){notify('مفيش عندك صلاحية للعملية دي. اطلب من مدير الحسابات يديك الصلاحية.')}
function empName(){return EMP?(EMP.name||EMP.user):''}
/* ---- temporary manager override: the employee stays the employee, only the rights change ---- */
var ELEV=false,ELEV_UNTIL=0,ELEV_TMR=null,ELEV_TRY=0,ELEV_LOCK=0;
function elevMin(){try{var v=parseInt(localStorage.getItem('ledger-elev-min'),10);if(v>=2&&v<=30)return v}catch(e){}return 5}
function elevLeft(){var t=Math.max(0,ELEV_UNTIL-Date.now()),s=Math.ceil(t/1000);return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
function elevPaint(){var l=document.getElementById('elevLeft');if(l)l.textContent=elevLeft()}
function elevEnd(auto){
 if(!ELEV)return;
 ELEV=false;ELEV_UNTIL=0;if(ELEV_TMR){clearInterval(ELEV_TMR);ELEV_TMR=null}
 /* nothing half-done: an open dialog is closed rather than left for someone without the rights */
 try{if(dlgEl&&dlgEl.style.display==='flex')dclose()}catch(e){}
 try{sp.style.display='none'}catch(e){}
 try{alp.style.display='none'}catch(e){}
 applyPerms();
 try{lg('انتهاء دخول المدير',empName(),auto?'انتهت المدة':'إنهاء يدوي')}catch(e){}
 try{toast(auto?'انتهت مدة دخول المدير - رجعت لصلاحياتك':'تم إنهاء دخول المدير')}catch(e){}
}
function elevStart(){
 ELEV=true;ELEV_UNTIL=Date.now()+elevMin()*60000;
 if(ELEV_TMR)clearInterval(ELEV_TMR);
 ELEV_TMR=setInterval(function(){if(!ELEV)return;elevPaint();if(Date.now()>=ELEV_UNTIL)elevEnd(true)},1000);
 applyPerms();elevPaint();
 try{lg('دخول مدير مؤقت',empName(),elevMin()+' دقيقة')}catch(e){}
 toast('دخلت كمدير لمدة '+elevMin()+' دقايق');
}
function elevAsk(){
 if(ROLE!=='emp'||ELEV)return;
 if(Date.now()<ELEV_LOCK){notify('محاولات غلط كتير. استنى '+Math.ceil((ELEV_LOCK-Date.now())/1000)+' ثانية');return}
 sp.style.display='none';
 dlg('دخول المدير بكلمة السر',
  '<p style="line-height:1.9;margin:0 0 10px">اكتب كلمة سر مدير الحسابات. هتاخد صلاحياته لمدة <b class="num">'+elevMin()+'</b> دقيقة، والاسم فوق هيفضل اسمك، وبعد المدة ترجع لصلاحياتك لوحدك.</p>'+
  '<label>كلمة سر المدير</label><input id="elvP" type="password" autocomplete="current-password"><div id="elvErr" style="color:var(--red);font-size:13px;min-height:20px"></div>',
  [['إلغاء'],['دخول','',function(){
    var p=document.getElementById('elvP').value,er=document.getElementById('elvErr');
    if(!p){er.textContent='اكتب كلمة السر';return false}
    hashPw(p,auth.salt).then(function(h){
      if(h===auth.hash){ELEV_TRY=0;dclose();elevStart()}
      else{ELEV_TRY++;if(ELEV_TRY>=5){ELEV_TRY=0;ELEV_LOCK=Date.now()+30000}er.textContent='كلمة السر غلط'}
    }).catch(function(){er.textContent='تعذر التحقق'});
    return false;
  }]]);
 var f=document.getElementById('elvP');if(f)f.focus();
}
function permTxt(e){var P=(e&&e.perms)||{},l=PERMS.filter(function(x){return P[x[0]]}).map(function(x){return PSHORT[x[0]]});return l.length?'رؤية + '+l.join('، '):'رؤية فقط (من غير تعديل)'}
function applyPerms(){var b=document.body;PERMS.forEach(function(x){b.classList.toggle('p-no'+x[0],!can(x[0]))});
 b.classList.toggle('isemp',ROLE==='emp'&&!ELEV);b.classList.toggle('elev',!!ELEV);
 var c=document.getElementById('usrChip');if(!c)return;if(!auth){c.style.display='none';return}c.style.display='';
 c.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg><span>'+(ROLE==='emp'?esc(empName()):esc(auth&&auth.mname?auth.mname:'مدير الحسابات'))+'</span>';
 c.title=ROLE==='emp'?'الموظف: '+empName()+' — '+permTxt(EMP):'مدير الحسابات: '+auth.user}
function unlock(){try{viewApplyUser()}catch(e){}try{navArm()}catch(e){}lockEl.style.display='none';document.body.classList.remove('locked');ELEV=false;ELEV_UNTIL=0;if(ELEV_TMR){clearInterval(ELEV_TMR);ELEV_TMR=null};document.body.classList.toggle('isemp',ROLE==='emp');applyPerms();try{if(!localStorage.getItem('ledger-tour-v1'))setTimeout(tourStart,700)}catch(e){}if(ROLE==='emp'){var vb=sp.querySelector('[data-st="ap"]');if(vb)vb.click();setTimeout(function(){toast('أهلًا '+empName()+' — '+permTxt(EMP))},300)}render();idleReset();setTimeout(newCheck,900);setTimeout(checkWorkdayCrossing,1200);try{syncStartQuiet()}catch(e){}try{syncEarlyArm()}catch(e){}}
var PK=null;
function ini2(s){var w=String(s||'').trim().split(/\s+/)[0]||'';return w.slice(0,2)}
function userList(){
 var L=[];
 if(auth)L.push({k:'own',name:auth.mname||'مدير الحسابات',role:'مدير الحسابات',user:auth.user,ini:ini2(auth.mname||'مدير'),mgr:1});
 ((auth&&auth.emps)||[]).forEach(function(e){var nm=String(e.name||e.user||'؟').trim();L.push({k:e.id,name:nm,role:'موظف',user:e.user,ini:ini2(nm),mgr:0})});
 return L;
}
function renderPick(){
 var last=lastUser(),L=userList();
 var h='<div class="card box upick"><span class="ulogo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 17.5h14"/><path d="M8.5 6.5h3"/><path class="gold" d="M14.5 6v6M11.5 9h6"/></svg></span><h1>@@APP_NAME@@</h1><p class="usub">اختار مين داخل على البرنامج</p><div class="ulist">';
 L.forEach(function(u){
  var sub=esc(u.mgr?(String(u.name||'')===String(u.role||'')?'الحساب الأساسي':'مدير الحسابات'):'موظف');
  h+='<button class="urow'+(u.user===last?' last':'')+'" data-pick="'+esc(u.k)+'">'+uavaHtml(u.k||u.user||u.name,u.mgr)+'<span class="utx"><b>'+esc(u.name)+'</b><small>'+sub+'</small></span><span class="uch">‹</span></button>'});
 h+='</div><div class="err" id="lerr"></div></div>';
 lockEl.innerHTML=h;lockEl.dataset.mode='pick';lockEl.style.display='flex';document.body.classList.add('locked');addEyes(lockEl);
}
function renderPw(){
 var u=userList().filter(function(x){return x.k===PK})[0];if(!u){PK=null;return renderPick()}
 lockEl.innerHTML='<div class="card box"><span class="ulogo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 17.5h14"/><path d="M8.5 6.5h3"/><path class="gold" d="M14.5 6v6M11.5 9h6"/></svg></span><h1>@@APP_NAME@@</h1><div class="pwho"><span class="utx"><b>'+esc(u.name)+'</b><small>'+esc((u.mgr&&String(u.name)===String(u.role))?'الحساب الأساسي':u.role)+'</small></span></div><label>كلمة السر</label><input id="lp" type="password" autocomplete="current-password"><label class="keep"><input type="checkbox" id="lkeep"'+(keepOn()?' checked':'')+'>حفظ تسجيل الدخول على الجهاز ده</label><div class="err" id="lerr"></div><div class="row"><button id="lgo" style="flex:1">دخول</button><button class="sec" id="lbk" style="flex:0 0 auto">رجوع</button></div>'+((u.mgr&&auth&&(+auth.pwOtherRev>+auth.pwRev))?'<div style="color:var(--mute);font-size:12.5px;margin:-4px 0 10px;line-height:1.7">كلمة السر اتغيرت على جهاز تاني. لو مش فاكراها، اضغط الزرار اللي تحت.</div>':'')+(u.mgr&&auth?'<button class="sec ulink" id="lrec">نسيت كلمة السر؟</button>':'')+'</div>';
 lockEl.dataset.mode='pw';lockEl.style.display='flex';document.body.classList.add('locked');addEyes(lockEl);
 var f=document.getElementById('lp');if(f)f.focus();
}
/* ---- put back a manager password that a synced copy replaced ---- */
function credRecordsFrom(text){
 var out=[],d;
 try{d=JSON.parse(text)}catch(e){return out}
 if(!d||typeof d!=='object')return out;
 var u=d.users;
 if(u&&u.manager&&u.manager.salt&&u.manager.hash)out.push({user:u.manager.user,salt:u.manager.salt,hash:u.manager.hash});
 if(u&&u.salt&&u.hash)out.push({user:u.user,salt:u.salt,hash:u.hash});
 return out;
}
function credRepair(){
 var found=[],touched=false;
 function take(text){
  credRecordsFrom(text).forEach(function(c){if(credAdd(c)){found.push(c);touched=true}});
  /* the people and their permissions come back too, so nobody has to be added again */
  var d=null;try{d=JSON.parse(text)}catch(e){return}
  var u=d&&d.users;
  if(!u||!Array.isArray(u.emps)||!auth)return;
  auth.emps=auth.emps||[];
  u.emps.forEach(function(e){
   if(!e||!e.user||!e.salt||!e.hash)return;
   var dup=auth.emps.some(function(x){return (e.id&&x.id===e.id)||x.user===e.user});
   if(dup)return;
   auth.emps.push({id:e.id||rnd(4),user:e.user,name:e.name||e.user,salt:e.salt,hash:e.hash,perms:e.perms||{}});
   touched=true;
  });
 }
 try{
  var all=(window.pharmacyDB&&window.pharmacyDB.loadAll)?window.pharmacyDB.loadAll():[];
  (all||[]).forEach(function(x){if(x&&x.data)take(x.data)});
 }catch(e){}
 var bk=(window.pharmacyBackup&&window.pharmacyBackup.list)?window.pharmacyBackup.list():Promise.resolve([]);
 return Promise.resolve(bk).then(function(list){
  var names=(list||[]).map(function(f){return f&&f.name}).filter(Boolean).slice(0,20);
  return names.reduce(function(p,n){return p.then(function(){return window.pharmacyBackup.read(n)}).then(function(t){if(t)take(t)})},Promise.resolve());
 }).catch(function(){}).then(function(){
  if(touched&&auth){try{localStorage.setItem(AK,JSON.stringify(auth))}catch(e){}}
  return found.length;
 });
}
/* ---- recovery through the Google account the sync is authorised with ----
   The sign-in forces the Google password (prompt=login), so a machine that is already
   signed in is not enough. The account that comes back must be the recorded one. */
function googleRecover(){
 var br=window.pharmacySync;
 if(!br||!br.reauth){notify('الاستعادة بحساب جوجل متاحة في نسخة الكمبيوتر.');return}
 dlg('استعادة بحساب جوجل',
  '<p style="line-height:1.9;margin:0 0 10px">هيفتح المتصفح وتسجّل دخول بحساب جوجل اللي المزامنة شغالة عليه، وتكتب كلمة سر جوجل نفسها. بعدها تحدد كلمة سر جديدة للبرنامج.</p>',
  [['إلغاء'],['افتح جوجل','',function(){
    dclose();
    br.reauth().then(function(r){
      if(!r||!r.ok){notify('تعذر تسجيل الدخول بجوجل');return}
      var email=String((r.account&&r.account.email)||'').toLowerCase();
      if(!email){notify('مش قادر أقرأ حساب جوجل');return}
      var want=String((auth&&auth.gemail)||'').toLowerCase();
      if(!want){var cur=String((syncAccount&&syncAccount.email)||'').toLowerCase();want=cur}
      if(want&&email!==want){notify('الحساب اللي دخلت بيه مش حساب الاستعادة.');return}
      auth=auth||{};
      auth.gemail=email;
      try{localStorage.setItem(AK,JSON.stringify(auth))}catch(e){}
      try{lg('استعادة بكلمة سر جوجل','',email)}catch(e){}
      credReset(true);
    }).catch(function(){notify('تعذر تسجيل الدخول بجوجل')});
    return false;
  }]]);
}
function credReset(viaGoogle){
 dlg('كلمة سر جديدة لمدير الحسابات',
  '<p style="line-height:1.9;margin:0 0 10px">اكتب كلمة سر جديدة. حساباتك وفواتيرك ومخزونك مش هتتلمس - الحكاية كلها في قفل البرنامج.</p>'+
  '<label>كلمة السر الجديدة</label><input id="rsP" type="password" autocomplete="new-password"><label>تأكيد كلمة السر</label><input id="rsP2" type="password" autocomplete="new-password"><div id="rsErr" style="color:var(--red);font-size:13px;min-height:20px"></div>',
  [['إلغاء'],['حفظ','',function(){
    var p=document.getElementById('rsP').value,p2=document.getElementById('rsP2').value,er=document.getElementById('rsErr');
    if(p.length<4){er.textContent='كلمة السر 4 حروف على الأقل';return false}
    if(p!==p2){er.textContent='كلمة السر غير متطابقة';return false}
    auth=auth||{};
    var salt=rnd(16),prev={user:auth.user,salt:auth.salt,hash:auth.hash};
    hashPw(p,salt).then(function(h){
      auth.salt=salt;auth.hash=h;if(!auth.user)auth.user='sherif';
      auth.rev=Date.now();auth.pwRev=Date.now();delete auth.pwOtherRev;
      credAdd(prev);
      /* never keep a record that the login check would refuse */
      return credTry(p,credList()).then(function(hit){
        if(!hit||credKey(hit)!==credKey(auth))throw new Error('selfcheck');
      });
    }).then(function(){
      ROLE='own';EMP=null;tries=0;lockN=0;lockUntil=0;lkSave();
      saveAuth();
      try{lg('كلمة سر جديدة للمدير','','')}catch(e){}
      dclose();
      unlock();
      toast('تم تغيير كلمة السر');
    }).catch(function(){er.textContent='تعذر الحفظ. جرّب تاني'});
    return false;
  }]]);
 var f=document.getElementById('rsP');if(f)f.focus();
}
function showLock(mode){
 if(mode==='login'||mode==='setup'){try{navReset()}catch(e){}}
 try{syncStop()}catch(e){}
 try{if(ELEV)elevEnd(false)}catch(e){}
 if(mode==='login'){PK=null;renderPick();return}
 if(mode==='pw'){renderPw();return}
 var F={setup:['p','p2'],change:['o','p','p2']},
 T={setup:'إنشاء كلمة السر (أول مرة)',change:'تغيير كلمة السر'},
 nw=mode==='change',
 L={p:nw?'كلمة السر الجديدة':'كلمة السر',p2:'تأكيد كلمة السر',o:'كلمة السر الحالية'};
 var h='<div class="card box"><span class="ulogo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 17.5h14"/><path d="M8.5 6.5h3"/><path class="gold" d="M14.5 6v6M11.5 9h6"/></svg></span><h1>@@APP_NAME@@</h1><h2>'+T[mode]+'</h2>';
 F[mode].forEach(function(k){var pw=k==='p'||k==='p2'||k==='o';
  var AC={u:'username',p:mode==='login'?'current-password':'new-password',p2:'new-password',o:'current-password',c:'off'},
   NM=k==='u'?'username':(k==='p'||k==='o')?'password':'f_'+k,
   val=k==='u'?((auth&&auth.user)||lastUser()):'';
  h+='<label>'+L[k]+'</label><input id="l'+k+'" name="'+NM+'"'+(k==='c'?' class="en"':'')+' type="'+(pw?'password':'text')+'" autocomplete="'+AC[k]+'" value="'+esc(val)+'">'});
 h+='<div class="err" id="lerr"></div><div class="row"><button id="lgo" style="flex:1">حفظ</button>';
 if(mode==='change')h+='<button class="sec" id="lcan">إلغاء</button>';
 lockEl.innerHTML=h+'</div></div>';lockEl.dataset.mode=mode;lockEl.style.display='flex';document.body.classList.add('locked');addEyes(lockEl);
 var f=lockEl.querySelector('input');if(f)f.focus();
}
function submitLock(){
 var mode=lockEl.dataset.mode,v=function(k){var e=document.getElementById('l'+k);return e?e.value:''},err=function(m){document.getElementById('lerr').textContent=m};
 if(!(window.crypto&&crypto.subtle)){err('البرنامج مش قادر يستخدم التشفير هنا');return}
 if(mode==='pw'){
  var w0=lockUntil-Date.now();if(w0>0){err('محاولات غلط كتير. استنى '+waitTxt(w0));return}
  var p0=v('p');if(!p0){err('اكتب كلمة السر');return}
  var okP=function(r){ROLE=r;if(r==='own')EMP=null;tries=0;lockN=0;lockUntil=0;lkSave();setSess();unlock()},badP=function(){badTry();err('كلمة السر غلط')};
  var em0=PK==='own'?null:((auth.emps||[]).filter(function(x){return x.id===PK})[0]),tgt0=PK==='own'?auth:em0;
  if(!tgt0||!tgt0.hash){err('الحساب ده مش موجود. ارجع واختار تاني');return}
  if(PK==='own'){
   /* try every password this device has known; before saying "wrong", look in the copies on
      the computer, because an older build could have replaced this device's record */
   credTry(p0,credList()).then(function(hit){
     if(hit){credPromote(hit);okP('own');return true}
     return credRepair().then(function(n){
       if(!n)return false;
       return credTry(p0,credList()).then(function(h2){if(h2){credPromote(h2);okP('own');return true}return false});
     });
   }).then(function(done){
     if(done)return;
     badP();
     try{var lr=document.getElementById('lrep');if(lr)lr.style.display=''}catch(e){}
   }).catch(function(){err('تعذر التحقق')});
   return;
  }
  hashPw(p0,tgt0.salt).then(function(h0){if(h0===tgt0.hash){EMP=em0;okP('emp')}else badP()}).catch(function(){err('تعذر التحقق')});return}
 var p=v('p');
 if(mode==='change'&&lockUntil-Date.now()>0){err('محاولات غلط كتير. استنى '+waitTxt(lockUntil-Date.now()));return}
 if(p.length<4){err('كلمة السر 4 حروف على الأقل');return}
 if(p!==v('p2')){err('كلمة السر غير متطابقة');return}
 var pre=Promise.resolve();
 if(mode==='change')pre=hashPw(v('o'),auth.salt).then(function(h){if(h!==auth.hash)throw 'old'});
 pre.then(function(){var salt=rnd(16);return hashPw(p,salt).then(function(h){
   auth=auth||{};auth.salt=salt;auth.hash=h;auth.pwRev=Date.now();if(!auth.user)auth.user='manager';
   ROLE='own';EMP=null;tries=0;lockN=0;lockUntil=0;lkSave();saveAuth()})})
 .then(function(){unlock()})
 .catch(function(x){if(x==='old')badTry();err(x==='old'?'كلمة السر الحالية غلط':'تعذر الحفظ')});
}
lockEl.onchange=function(e){
 if(e.target&&e.target.id==='lkeep')setKeep(!!e.target.checked)};
lockEl.onclick=function(e){
 var pk=e.target.closest?e.target.closest('[data-pick]'):null;
 if(pk){PK=pk.getAttribute('data-pick');try{viewPick(PK)}catch(e){}renderPw();return}
 var i=e.target.id;
 if(i==='lgo'){try{syncEarlyAttempt('gesture')}catch(e){}submitLock();}
 else if(i==='lrec'){tries=0;lockUntil=0;lockN=0;lkSave();googleRecover()}
 else if(i==='lbk'){PK=null;try{viewLogin()}catch(e){}renderPick()}
 else if(i==='lcan'||i==='lok')unlock()};
lockEl.onkeydown=function(e){
 if(e.key==='Enter'){var b=document.getElementById('lgo')||document.getElementById('lok');if(b){e.preventDefault();b.click()}}
 else if(e.key==='Escape'&&lockEl.dataset.mode==='pw'){PK=null;try{viewLogin()}catch(e){}renderPick()}};
document.getElementById('chgAuth').onclick=function(){if(!isMgr()){deny();return}document.getElementById('setPanel').style.display='none';showLock('change')};
document.getElementById('mgrNameBtn').onclick=function(){if(!isMgr()){deny();return}
 sp.style.display='none';
 dlg('اسم مدير الحسابات','<label>الاسم اللي يظهر في شاشة الدخول</label><input id="mnN" value="'+esc(auth.mname||'مدير الحسابات')+'"><div style="color:var(--mute);font-size:12.5px;margin-top:6px">لو سيبته «مدير الحسابات» هيظهر كده في قايمة الدخول. لو كتبت اسمك، الاسم يظهر وتحته «مدير الحسابات».</div>',
  [['إلغاء'],['حفظ','',function(){var n=document.getElementById('mnN').value.trim()||'مدير الحسابات';auth.mname=n;saveAuth();applyPerms();lg('اسم مدير الحسابات','',n);toast('تم الحفظ')}]]);
 document.getElementById('mnN').focus()};
document.getElementById('hq').oninput=function(e){
 hq=e.target.value;
 var b=document.getElementById('hb');if(b){var r=homeRows(hq,htab==='ot');b.innerHTML=r[0];document.getElementById('hf').innerHTML=r[1]}
};

var sp=document.getElementById('setPanel'),sb=document.getElementById('setBtn');
function openSettingsPanel(){setSnapshot();sp.style.display='block';if(typeof alp!=='undefined'&&alp)alp.style.display='none';modalScrollSync()}
sb.onclick=function(e){e.stopPropagation();if(sp.style.display==='block'){sp.style.display='none';modalScrollSync()}else openSettingsPanel()};
document.addEventListener('click',function(e){if(sp.style.display==='block'&&!sp.contains(e.target)&&!e.target.closest('#setBtn,[data-navsheet="settings"],[data-appnav]')){sp.style.display='none';modalScrollSync()}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){sp.style.display='none';modalScrollSync()}});
var alp=document.getElementById('alPanel'),alb=document.getElementById('alBtn');
/* النافذة تتنقل لآخر body عشان position:fixed تبقى بالنسبة للشاشة فعلًا،
   مش بالنسبة للشريط العلوي (البلور بتاعه بيخلي الثابت يتحرك مع الصفحة) */
if(alp&&alp.parentNode!==document.body)document.body.appendChild(alp);
function placeAlerts(){if(alp.style.display!=='block')return;var r=alb.getBoundingClientRect(),pad=12,gap=8;
 /* النافذة ثابتة في الشاشة ملتصقة بالجرس: مكانها يتحسب مرة عند الفتح
    (وعند تغيير حجم الشاشة بس)، ومش بيتحرك مع تمرير الصفحة.
    القسمة على زوم العرض عشان إحداثيات الجرس البصرية تتحول لبيكسل CSS. */
 var zf=parseFloat(document.body.style.zoom)||1,vw=window.innerWidth/zf,vh=window.innerHeight/zf;
 var w=Math.min(420,Math.max(280,vw-pad*2));alp.style.width=w+'px';
 var left=Math.max(pad,Math.min(r.left/zf,vw-w-pad));
 var top=Math.max(pad,Math.min(r.bottom/zf+gap,Math.max(pad,vh-120)));
 alp.style.left=Math.round(left)+'px';alp.style.top=Math.round(top)+'px';alp.style.right='auto';alp.style.bottom='auto';
 alp.style.maxHeight=Math.max(160,vh-top-pad)+'px'}
alb.onclick=function(e){e.stopPropagation();sp.style.display='none';var open=alp.style.display!=='block';alp.style.display=open?'block':'none';modalScrollSync();if(open)placeAlerts()};
window.addEventListener('resize',placeAlerts);
alp.onclick=function(e){
 var en=e.target.closest('[data-alentry]');
 if(en){alp.style.display='none';openQuickTx(en.dataset.alentry);return}
 var r=e.target.closest('[data-al]');if(!r)return;alp.style.display='none';selAcc(r.dataset.al);from=to='';tab='st';editId=null;render()};
document.addEventListener('click',function(e){if(alp.style.display==='block'&&!alp.contains(e.target)&&!alb.contains(e.target)&&!e.target.closest('[data-appnav]')){alp.style.display='none';modalScrollSync()}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){alp.style.display='none';modalScrollSync()}});
sb.addEventListener('click',function(){alp.style.display='none'});
function doLogout(){sp.style.display='none';alp.style.display='none';askExit(function(){clrSess();viewLogin();showLock('login')})}

/* ===== عرض يدوي على الجهاز، ودقة تلقائية بلا تغيير أو محددة ===== */
var PR=window.pharmacyResolution,resolutionChoice='auto',PZ=window.pharmacyZoom;
var VIEW_KEY='ledger-manual-view-v1',manualZoom=100,zoomAuto=false;
try{var _mv=JSON.parse(localStorage.getItem(VIEW_KEY)||'null');
 if(!_mv){var _ov=JSON.parse(localStorage.getItem('ledger-view-v2')||'{}');
  _mv=(_ov.users&&(_ov.users[_ov.last]||_ov.users.own))||null;
  if(_mv)localStorage.setItem(VIEW_KEY,JSON.stringify({zoom:_mv.zoom,auto:!!_mv.auto}))}
 if(_mv&&_mv.zoom>=50&&_mv.zoom<=150)manualZoom=Math.round(_mv.zoom);
 if(_mv&&_mv.auto)zoomAuto=true;
}catch(e){}
function viewSave(){try{localStorage.setItem(VIEW_KEY,JSON.stringify({zoom:manualZoom,auto:zoomAuto}))}catch(e){}}
function autoZoom(){var w=(window.screen&&window.screen.width)||window.innerWidth||1920;
 if(w<=700)return 100;return Math.min(100,Math.max(50,Math.round(w/1920*20)*5))}
function effZoom(){return zoomAuto?autoZoom():manualZoom}
function showView(){var v=document.getElementById('zv');if(v&&document.activeElement!==v)v.value=effZoom();
 document.querySelectorAll('[data-zoom-mode]').forEach(function(b){var on=(b.dataset.zoomMode==='auto')===zoomAuto;
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
 ['zOut','zIn'].forEach(function(id){var b=document.getElementById(id);if(b)b.disabled=zoomAuto});
 var e=document.getElementById('zEff');
 if(e)e.textContent=(resolutionChoice&&resolutionChoice!=='auto'?('دقة الشاشة \u200e'+resolutionChoice.replace('x','×')+'\u200e'):'دقة الشاشة الطبيعية')+(zoomAuto?' — تلقائي حسب الشاشة، وبيتحفظ على الجهاز ده بس.':' — ضبط يدوي بيتحفظ على الجهاز ده بس.');
}
function applyView(save){manualZoom=Math.min(150,Math.max(50,Math.round(manualZoom)));
 var z=effZoom();document.documentElement.style.setProperty('--zoom',z/100);
 if(PZ){document.body.style.zoom='1';PZ.set(z/100).then(function(r){
   if(r&&r.factor&&!zoomAuto){manualZoom=Math.round(r.factor*100)}showView()}).catch(function(){})}
 else document.body.style.zoom=z/100;
 showView();if(save!==false)viewSave()}
function stepZoom(d){if(zoomAuto){zoomAuto=false;manualZoom=autoZoom()}manualZoom=Math.min(150,Math.max(50,manualZoom+d));applyView()}
function viewApplyUser(){applyView(false)}
function viewLogin(){applyView(false)}
function viewPick(){applyView(false)}
applyView(false);
var zOut=document.getElementById('zOut'),zIn=document.getElementById('zIn');
if(zOut)zOut.onclick=function(){stepZoom(-5)};
if(zIn)zIn.onclick=function(){stepZoom(5)};
var zInput=document.getElementById('zv');
function commitZoomInput(){if(!zInput)return;
 var raw=String(zInput.value||'').trim().replace(/[٠-٩۰-۹]/g,function(c){var n=c.charCodeAt(0);return n-(n<1776?1632:1776)}).replace(/[%٪\s]/g,'');
 if(!/^\d+$/.test(raw)){zInput.value=effZoom();try{toast('اكتب رقم صحيح من 50 لـ150، زي 63')}catch(e){}return}
 var n=parseInt(raw,10),clamped=Math.min(150,Math.max(50,n));
 zoomAuto=false;manualZoom=clamped;applyView();zInput.value=manualZoom;
 if(clamped!==n){try{toast('العرض اليدوي من 50 لـ150، فاتظبط على '+clamped+'%')}catch(e){}}}
if(zInput){
 zInput.addEventListener('focus',function(){zInput.select()});
 zInput.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();commitZoomInput();zInput.blur()}
  else if(e.key==='Escape'){e.preventDefault();zInput.value=effZoom();zInput.blur()}});
 zInput.addEventListener('change',commitZoomInput);
}
document.querySelectorAll('[data-zoom-mode]').forEach(function(b){b.onclick=function(){
 var wasAuto=zoomAuto;zoomAuto=b.dataset.zoomMode==='auto';if(wasAuto&&!zoomAuto)manualZoom=autoZoom();applyView()}});
window.addEventListener('resize',function(){if(zoomAuto)applyView(false);else showView()});
/* وضع خفيف اختياري على الجهاز ده بس: ظلال وتدرجات ومؤثرات أقل لحركة أخف */
var liteMode=false;try{liteMode=localStorage.getItem('ledger-lite-v1')==='1'}catch(e){}
function liteApply(){document.body.classList.toggle('lite',liteMode);var c=document.getElementById('liteOn');if(c)c.checked=liteMode}
liteApply();
var _liteC=document.getElementById('liteOn');
if(_liteC)_liteC.onchange=function(){liteMode=_liteC.checked;try{localStorage.setItem('ledger-lite-v1',liteMode?'1':'0')}catch(e){}liteApply()};
window.addEventListener('keydown',function(e){
 if(!(e.ctrlKey||e.metaKey))return;
 if(e.key==='+'||e.key==='='){e.preventDefault();stepZoom(5)}
 else if(e.key==='-'||e.key==='_'){e.preventDefault();stepZoom(-5)}
 else if(e.key==='0'){e.preventDefault();zoomAuto=false;manualZoom=100;applyView()}});
window.addEventListener('wheel',function(e){if(e.ctrlKey){e.preventDefault();stepZoom(e.deltaY<0?5:-5)}},{passive:false});
function showResolution(st){showView();
 var sel=document.getElementById('resolutionSel'),note=document.getElementById('resolutionStat');
 if(sel)sel.value=resolutionChoice;
 if(!note)return;
 if(!PR){note.textContent='متاح في نسخة الكمبيوتر بس.';return}
 if(st&&st.error){note.textContent=st.error;return}
 if(st&&st.applied){note.textContent='شغالة دلوقتي \u200e'+st.applied.width+'×'+st.applied.height+'\u200e والبرنامج قدامك؛ بدّل لبرنامج تاني وهترجع '+(st.original?('\u200e'+st.original.width+'×'+st.original.height+'\u200e'):'الدقة الأصلية')+'.';return}
 note.textContent=resolutionChoice==='auto'?'تلقائي: البرنامج شغال على دقة الكمبيوتر الطبيعية من غير أي تغيير.':'الدقة المحددة تشتغل والبرنامج قدامك وترجع الأصلية عند التبديل.';
}
var _resolutionErrorShown='';
if(PR){
 if(PR.onStatus)PR.onStatus(function(st){
  showResolution(st);
  if(!st||!st.error){_resolutionErrorShown='';return}
  if(st.error===_resolutionErrorShown)return;
  _resolutionErrorShown=st.error;
  try{toast(st.error)}catch(e){}
 });
 if(PR.getChoice)PR.getChoice().then(function(c){resolutionChoice=(c&&c.choice)||'auto';showResolution(c&&c.status)}).catch(function(){showResolution()});
 if(PR.listModes)PR.listModes().then(function(r){
  var sel=document.getElementById('resolutionSel');
  if(!sel||!r||!r.ok||!Array.isArray(r.modes)||!r.modes.length)return;
  var seen={},sizes=[];
  r.modes.forEach(function(m){var v=m.width+'x'+m.height;if(m.tested&&m.width>=800&&m.height>=600&&!seen[v]){seen[v]=1;sizes.push(m)}});
  sizes.sort(function(a,b){return b.width*b.height-a.width*a.height});
  sel.innerHTML='<option value="auto">تلقائي (من غير تغيير)</option>'+sizes.map(function(m){return '<option value="'+m.width+'x'+m.height+'">'+m.width+'×'+m.height+'</option>'}).join('');
  showResolution();
 }).catch(function(){});
}
var resolutionSel=document.getElementById('resolutionSel');
if(resolutionSel)resolutionSel.onchange=function(){
 resolutionChoice=resolutionSel.value||'auto';showResolution();
 if(PR&&PR.setChoice)PR.setChoice(resolutionChoice).then(function(st){showResolution(st)}).catch(function(e){showResolution({error:String(e&&e.message||e)})});
};
showResolution();

/* ===== dialogs / audit / trash / search / export / encryption ===== */
var dlgEl=document.createElement('div');dlgEl.id='dlg';document.body.appendChild(dlgEl);
function dclose(){var f=dlgEl._onClose;dlgEl._onClose=null;dlgEl.style.display='none';dlgEl.innerHTML='';dlgEl._b=null;modalScrollSync();if(f)f()}
function dlg(title,body,btns,wide){if(dlgEl._onClose)dclose();var h='<div class="dbox'+(wide?' wide':'')+'"><h2>'+title+'</h2><div class="dbody">'+body+'</div><div class="dbtn">';
 btns.forEach(function(b,i){h+='<button class="'+(b[1]||(i===btns.length-1?'pri':'sec'))+'" data-b="'+i+'">'+b[0]+'</button>'});
 dlgEl.innerHTML=h+'</div></div>';dlgEl._b=btns;dlgEl.style.display='flex';modalScrollSync();addEyes(dlgEl);var f=dlgEl.querySelector('input');if(f)f.focus()}
function notify(m){dlg('تنبيه',esc(m),[['حسنًا','']])}
function ask(m,yes,lbl,cls){dlg('تأكيد',esc(m),[['إلغاء'],[lbl||'تأكيد',cls||'',yes]])}
dlgEl.onclick=function(e){var hb=e.target.closest&&e.target.closest('[data-health-act]');if(hb){healthAct(hb.dataset.healthAct,+hb.dataset.hi);return}var b=e.target.closest('[data-b]'),r=e.target.closest('[data-r]'),g=e.target.closest('[data-g]');
 if(b){var bs=dlgEl._b,f=bs[+b.dataset.b][2],x=f?f():0;if(x!==false&&dlgEl._b===bs)dclose()}
 else if(r){restoreT(+r.dataset.r);showTrash()}
 else if(g){dclose();selAcc(g.dataset.g);from=to='';tab='st';editId=null;render()}
 else if(e.target===dlgEl)dclose()};
dlgEl.onkeydown=function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'&&dlgEl._b){var q=dlgEl.querySelectorAll('[data-b]');q[q.length-1].click()}};
dlgEl.addEventListener('focusin',function(e){var t=e.target;if(t.tagName==='INPUT'&&t.classList.contains('dt'))t.select()});
dlgEl.addEventListener('input',function(e){var t=e.target;if(t.classList&&t.classList.contains('reqErr')&&t.value.trim())clearReq(t);if(t.classList&&t.classList.contains('dt'))wdUpd(t)});
dlgEl.addEventListener('change',function(e){var t=e.target;if(t.classList&&t.classList.contains('dt')){t.value=parseDate(t.value);wdUpd(t)}});
dlgEl.addEventListener('keydown',function(e){var tg=e.target;if((e.key==='ArrowUp'||e.key==='ArrowDown')&&tg.classList&&tg.classList.contains('dt')){var cd=parseDate(tg.value);if(okDate(cd)){e.preventDefault();tg.value=addDays(cd,e.key==='ArrowUp'?1:-1);wdUpd(tg)}}});
function fmtTx(t){var n=dispNo(t);return NAME[t.type]+(n?' '+n:'')+' | '+t.amount+' | '+t.date}
/* كل أوقات العرض 12 ساعة بصيغة ص/م؛ البيانات الداخلية زي ما هي */
function time12(ts){var d=new Date(ts);if(isNaN(d))return '';var h=d.getHours(),ap=h<12?'ص':'م';h=h%12||12;return h+':'+String(d.getMinutes()).padStart(2,'0')+' '+ap}
function tsFmt(ts){var d=new Date(ts),p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+time12(ts)}
function curU(){return auth?(ROLE==='emp'&&EMP?(EMP.name||EMP.user):auth.user):''}
function lg(act,ac,txt){(db.log=db.log||[]).push({ts:Date.now(),act:act,acc:ac,txt:txt,u:curU()});if(db.log.length>3000)db.log.splice(0,db.log.length-3000)}
function utoast(m){if(_localProblem&&_dirty)return;var t=document.createElement('div');t.className='np toast';t.innerHTML=esc(m)+'<button class="sec" style="padding:4px 12px">تراجع</button>';t.querySelector('button').onclick=function(){restoreT(db.trash.length-1);t.remove()};document.body.appendChild(t);setTimeout(function(){t.remove()},7000)}
function delInfo(rows,foot){return '<div class="tw kvWrap" style="margin:4px 0 10px"><table class="kvTable"><tbody>'+rows.map(function(r){return '<tr><th>'+r[0]+'</th><td>'+r[1]+'</td></tr>'}).join('')+'</tbody></table></div><div style="color:var(--mute);font-size:13px">'+foot+'</div>'}

/* نقل حركة لحساب تاني لو اتسجلت على مورد غلط: نفس التاريخ والمبلغ والرقم والملاحظة.
   الحركة بتاخد معرّف جديد في الحساب الصح والقديمة بتتعلم حذف، عشان المزامنة
   تنقلها للجهاز التاني من غير ما ترجع تتكرر في الحساب الغلط. */
function moveTx(id){if(guardMutate())return;var a=acc();if(!a)return;var t=a.tx.find(function(x){return x.id===id});if(!t||t.type==='open')return;if(!can('edit')||!can('del')){deny();return}if(!guardTx(a,t))return;
 var others=db.accounts.filter(function(x){return x.id!==a.id});
 if(!others.length){notify('مفيش حساب تاني تنقل له الحركة.');return}
 var opt=function(l){return l.slice().sort(function(x,y){return x.name.localeCompare(y.name,'ar')}).map(function(x){return '<option value="'+x.id+'">'+esc(x.name)+'</option>'}).join('')};
 var S=others.filter(function(x){return !isO(x)}),O=others.filter(isO);
 dlg('نقل حركة',delInfo([['من حساب','<b>'+esc(a.name)+'</b>'],['النوع','<b class="c-'+t.type+'">'+NAME[t.type]+'</b>']].concat(dispNo(t)?[['رقم الفاتورة',esc(dispNo(t))]]:[]).concat([['التاريخ',D(t.date)],['المبلغ','<b>'+fmt(t.amount)+'</b>']]).concat(t.note?[['ملاحظة',esc(t.note)]]:[]),'الحركة هتتنقل بنفس التاريخ والمبلغ'+(dispNo(t)?' والرقم':'')+' والملاحظة، ورصيد الحسابين هيتغير على طول.')+
  '<label style="margin-top:10px">انقلها لحساب</label><select id="mvAcc"><option value="">اختار الحساب الصح...</option>'+(S.length?'<optgroup label="الموردين">'+opt(S)+'</optgroup>':'')+(O.length?'<optgroup label="موردين أخرى">'+opt(O)+'</optgroup>':'')+'</select>'+
  '<div id="mvErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
  [['إلغاء'],['نقل الحركة','',function(){
   var sel=document.getElementById('mvAcc'),dest=db.accounts.find(function(x){return x.id===sel.value});
   if(!dest){document.getElementById('mvErr').textContent='اختار الحساب الصح الأول';sel.focus();return false}
   if(!guardTx(dest,t))return false;
   var go=function(){var before=txSnap(t);var res=Accounts.moveTx(db.accounts,a.id,dest.id,id,curUser(),{id:uid(),up:Date.now()});
    if(!res.ok){if(res.reason==='permission')deny();return}
    delMark(id);
    lg('نقل حركة',a.name,fmtTx(t)+' ← '+dest.name);
    audit('نقل حركة',dest,res.moved,before,txSnap(res.moved),'من '+a.name+' إلى '+dest.name,false);
    if(editId===id)editId=null;save();render();
    toastUndo('اتنقلت لـ '+dest.name,function(){undoMove(a,dest,t,res)})};
   if(t.type==='inv'&&t.no&&Accounts.duplicateNumber(dest,t.type,t.no)){askW(['فيه فاتورة بنفس الرقم ('+t.no+') موجودة أصلاً في حساب '+dest.name+'.'],go);return}
   go()}]]);
 var ms=document.getElementById('mvAcc');if(ms)ms.focus()}
function undoMove(from,to,old,res){if(guardMutate())return;if(!can('edit')||!can('del'))return;
 if(!guardTx(to,res.moved)||!guardTx(from,old))return;
 res.undo();delMark(res.moved.id);delUnmark(old.id);
 lg('تراجع عن نقل',to.name,fmtTx(old)+' ← '+from.name);
 audit('تراجع عن نقل',from,old,txSnap(res.moved),txSnap(old),'',false);
 save();render();toast('رجعت الحركة زي ما كانت')}
function accMetaOf(a){var m={};if(a.kind==='oth')m.kind='oth';['phone','rep','memo','term','tu','invToday','debtLimit','payRcpt'].forEach(function(k){if(a[k]!=null)m[k]=a[k]});return m}
function delTx(id){if(guardMutate())return;var a=acc(),t=a.tx.find(function(x){return x.id===id});if(!t)return;if(!can('del')){deny();return}if(!guardTx(a,t))return;
 /* نافذة واحدة: التأكيد والسبب الإجباري مع بعض، عشان الحذف يتم من
    أول مرة بدل نافذة تأكيد وبعدها نافذة سبب تانية. */
 dlg('تأكيد حذف حركة',delInfo([['الحساب','<b>'+esc(a.name)+'</b>'],['النوع','<b class="c-'+(t.type==='open'?'inv':t.type)+'">'+NAME[t.type]+'</b>']].concat(dispNo(t)?[['رقم الفاتورة',esc(dispNo(t))]]:[]).concat([['التاريخ',D(t.date)],['المبلغ','<b>'+fmt(t.amount)+'</b>']]).concat(t.note?[['ملاحظة',esc(t.note)]]:[]),'الحركة دي هتتشال من الحساب والرصيد هيتغير. تقدر ترجعها من سلة المحذوفات خلال 30 يوم.')
 +'<label style="margin-top:10px">سبب الحذف (لازم يتكتب ويتسجل في سجل التدقيق)</label><input id="delTxReason" placeholder="اكتب السبب باختصار"><div id="delTxErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
 [['إلغاء'],['حذف الحركة','dng',function(){
  var inp=document.getElementById('delTxReason'),reason=inp.value.trim();
  if(reason.length<3){document.getElementById('delTxErr').textContent='اكتب سبب واضح (3 حروف على الأقل) وبعدين اضغط حذف الحركة';inp.focus();return false}
  a.tx=a.tx.filter(function(x){return x.id!==id});delMark(id);(db.trash=db.trash||[]).push({id:uid(),k:'tx',ts:Date.now(),aid:a.id,an:a.name,accMeta:accMetaOf(a),tx:t});
  lg('حذف حركة',a.name,fmtTx(t));audit('حذف حركة',a,t,txSnap(t),null,reason,true);
  if(editId===id)editId=null;save();render();utoast('تم الحذف')}]]);
 var f=document.getElementById('delTxReason');if(f)f.focus()}
function delAccount(){if(guardMutate())return;var a=acc();if(!a)return;if(!can('delacc')){deny();return}
 var closedTx=a.tx.find(function(x){return !Integ.canMutateTx(db,a,x).ok});
 if(closedTx){closedMsg(Integ.txWorkday(a,closedTx));return}
 var t=totals(a);
 dlg('تأكيد حذف حساب',delInfo([['الحساب','<b>'+esc(a.name)+'</b>'],['النوع',isO(a)?'مورد أخرى':'مورد'],['عدد الحركات','<span class="num">'+a.tx.length+'</span>'],['الرصيد الحالي','<b class="'+(t.b>0?'bd':'ok')+'">'+fmt(t.b)+'</b>']],'هيتحذف الحساب وكل حركاته. تقدر ترجعه من سلة المحذوفات خلال 30 يوم.')+'<label style="margin-top:10px">سبب الحذف (بيتسجل في سجل التدقيق)</label><input id="delReason" placeholder="اكتب السبب باختصار"><label style="margin-top:10px">للتأكيد اكتب كلمة: حذف</label><input id="delOk">',[['إلغاء'],['حذف الحساب','dng',function(){var c=document.getElementById('delOk'),rs=document.getElementById('delReason');
 if(rs.value.trim().length<3){rs.focus();rs.style.borderColor='var(--red)';return false}
 if(c.value.trim()!=='حذف'){c.focus();c.style.borderColor='var(--red)';return false}
 var snap=JSON.parse(JSON.stringify(a));
 db.accounts=db.accounts.filter(function(x){return x.id!==a.id});delMark(a.id);(db.trash=db.trash||[]).push({id:uid(),k:'acc',ts:Date.now(),acc:a});
 lg('حذف حساب',a.name,a.tx.length+' حركة');audit('حذف حساب',a,null,snap,null,rs.value.trim(),true);
 db.sel=null;editId=null;save();render();utoast('تم حذف الحساب')}]])}
function restoreT(i){if(guardMutate())return;var x=db.trash[i];if(!x)return;if(x.k==='acc'?!can('delacc'):!can('del')){deny();return}
 /* السلة وحدة واحدة: استرجاع حركة حسابها محذوف يرجّع الحساب الأول من عنصر
    سلة الحساب (بنوعه وبياناته وكل حركاته) وبعدين الحركة، فلا حركة تضيع
    ولا الحساب يتحول من «مورد أخرى» لمورد عادي. */
 var accEntry=x.k==='acc'?x:db.trash.find(function(z){return z.k==='acc'&&z.acc&&z.acc.id===x.aid});
 var checkAcc=accEntry?accEntry.acc:db.accounts.find(function(a){return a.id===x.aid});
 if(checkAcc){var cts=x.k==='acc'?(checkAcc.tx||[]):[x.tx];
  var ct=cts.find(function(t){return t&&!Integ.canMutateTx(db,checkAcc,t).ok});
  if(ct){closedMsg(Integ.txWorkday(checkAcc,ct));return}}
 else if(x.k==='tx'){var ra0=null;if(ra0&&!guardTx(ra0,x.tx))return}
 var removeEntries=[];
 if(accEntry){
  var live=db.accounts.find(function(a){return a.id===accEntry.acc.id});
  if(!live){db.accounts.push(JSON.parse(JSON.stringify(accEntry.acc)));live=db.accounts[db.accounts.length-1];
   lg('استرجاع حساب',live.name,'');audit('استرجاع حساب',live,null,null,JSON.parse(JSON.stringify(live)),'',false)}
  else{/* حساب موجود (اتعمل هيكل مؤقت مثلًا): ادمج بيانات الأرشيف واتحاد الحركات، ما تمسحش حاجة */
   var arch=JSON.parse(JSON.stringify(accEntry.acc)),archTx=arch.tx||[];delete arch.tx;
   Object.keys(arch).forEach(function(k){if(k!=='id')live[k]=arch[k]});
   archTx.forEach(function(t){if(!(live.tx||[]).some(function(z){return z.id===t.id})){live.tx.push(t);delUnmark(t.id)}});
   lg('استرجاع حساب',live.name,'دمج مع الحساب الموجود');audit('استرجاع حساب',live,null,null,JSON.parse(JSON.stringify(live)),'',false)}
  delUnmark(accEntry.acc.id);removeEntries.push(accEntry)}
 if(x.k==='tx'){
  var a=db.accounts.find(function(z){return z.id===x.aid});
  if(!a){a=Object.assign({id:x.aid,name:x.an||'بدون اسم',tx:[]},JSON.parse(JSON.stringify(x.accMeta||{})));db.accounts.push(a)}
  if(!(a.tx||[]).some(function(t){return t.id===x.tx.id})){a.tx.push(x.tx);
   lg('استرجاع حركة',a.name,fmtTx(x.tx));audit('استرجاع حركة',a,x.tx,null,txSnap(x.tx),'',false)}
  delUnmark(x.tx.id);removeEntries.push(x)}
 db.trash=db.trash.filter(function(z){return removeEntries.indexOf(z)<0});
 save();render()}
function trashBack(x){if(!x)return false;if(x.k==='acc'){var la=db.accounts.find(function(a){return a.id===(x.acc&&x.acc.id)});
  return !!la&&(x.acc.tx||[]).every(function(t){return (la.tx||[]).some(function(z){return z.id===t.id})})}
 var a=db.accounts.find(function(a){return a.id===x.aid});return !!(a&&a.tx.some(function(t){return t.id===(x.tx&&x.tx.id)}))}
function showTrash(){var l=db.trash||[],rows=[];l.forEach(function(x,i){if(!trashBack(x))rows.push({x:x,i:i})});
 dlg('سلة المحذوفات','<p style="margin:0 0 8px;color:var(--mute);line-height:1.8">تقدر تسترجع المحذوفات خلال 30 يوم. مفيش حذف نهائي يدوي من هنا؛ اللي عدى عليه 30 يوم بيتحذف نهائيًا تلقائيًا عند فتح البرنامج.</p><div style="max-height:55vh;overflow:auto">'+(rows.length?rows.map(function(r){var x=r.x;return '<div class="acc" style="cursor:default"><div>'+(x.k==='acc'?'حساب: <b>'+esc(x.acc.name)+'</b><small>'+x.acc.tx.length+' حركة</small>':esc(x.an)+' — '+esc(fmtTx(x.tx)))+'<small>'+tsFmt(x.ts).slice(0,10)+'</small></div><span class="ract"><button class="del ed" data-r="'+r.i+'">استرجاع</button></span></div>'}).join(''):'<div class="empty">السلة فاضية</div>')+'</div>',[['إغلاق']],1)}
function gRow(id,l,sub){return '<div class="acc" data-g="'+id+'"><div>'+l+'</div><small>'+sub+'</small></div>'}
function gSearch(){dlg('بحث عام','<input id="gq" placeholder="اسم مورد أو رقم فاتورة أو ملاحظة...">'+'<div id="gr" style="margin-top:10px;max-height:50vh;overflow:auto"></div>',[['إغلاق']],1);
 var i=document.getElementById('gq');i.oninput=function(){var q=i.value.trim().toLowerCase(),h='';
  if(q)Accounts.search(db.accounts,q).slice(0,41).forEach(function(r){var a=r.account,t=r.tx;
   h+=t?gRow(a.id,esc(a.name)+' — '+NAME[t.type]+(dispNo(t)?' '+esc(dispNo(t)):''),'<span class="num">'+t.date+' | '+t.amount+'</span>')
       :gRow(a.id,'<b>'+esc(a.name)+'</b>',isO(a)?'مورد أخرى':'مورد')});
  document.getElementById('gr').innerHTML=h||'<div class="empty">'+(q?'لا توجد نتائج':'اكتب للبحث')+'</div>'}}
function sortFn(o,x,y){var m=function(a){return a.tx.reduce(function(r,t){return Math.max(r,t.ts||0)},0)};
 if(hs==='name')return x.a.name.localeCompare(y.a.name,'ar');if(hs==='bal')return y.t.b-x.t.b;if(hs==='last')return m(y.a)-m(x.a);
 return o?y.t.b-x.t.b:(y.ar-x.ar||y.t.b-x.t.b)}
function n2(x){return (Math.round(Number(x||0)*100)/100).toFixed(2)}
function emp(t,h){return '<div class="emp"><svg viewBox="0 0 24 24"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 17.5h14"/><path d="M8.5 6.5h3"/><path class="gold" d="M14.5 6v6M11.5 9h6"/></svg><b>'+t+'</b>'+(h?'<span>'+h+'</span>':'')+'</div>'}
function cs(c){var t=String(c);if(/^[=+\-@\t\r]/.test(t)&&!/^-?\d+(\.\d+)?$/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}
function toCsv(r){return r.map(function(x){return x.map(cs).join(',')}).join('\r\n')}
/* ---- warnings before save ---- */
function dateWarn(date){if(!okDate(date))return '';var diff=Math.round((pd(date)-pd(today()))/864e5);return Math.abs(diff)>60?'التاريخ '+date+' '+(diff>0?'بعد':'قبل')+' النهارده بـ '+Math.abs(diff)+' يوم. اتأكد من السنة والشهر.':''}
function entryWarns(a,type,amt,date,no,exId){var W=[],cur=totals(a).b,ex=exId&&a.tx.find(function(x){return x.id===exId});if(ex)cur-=sign(ex);
 if(type==='inv'&&no&&Accounts.duplicateNumber(a,'inv',no,exId))W.push('رقم الفاتورة '+no+' موجود من قبل لنفس المورد.');
 if(type==='pay'||type==='ret'){var c=Math.max(cur,0),ow=Accounts.overpayWarning(a,type,amt,today(),{balance:c,tolerance:0.005});if(ow)W.push(c<=0.005?'مفيش مديونية حالية على الحساب، فال'+NAME[type]+' هيخلي الرصيد لصالحك.':'مبلغ ال'+NAME[type]+' ('+n2(amt)+') أكبر من المديونية الحالية ('+n2(c)+')، فالرصيد هيبقى لصالحك بفرق '+n2(ow.diff)+'.')}
 var dw=dateWarn(date);if(dw)W.push(dw);return W}
function askW(W,yes){dlg('تنبيه قبل الحفظ','<ul style="margin:0;padding-inline-start:20px">'+W.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul><div style="margin-top:8px">تريد الحفظ رغم كده؟</div>',[['رجوع'],['حفظ رغم ذلك','',yes]])}
/* ---- months / reports ---- */
var MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function mlabel(k){return MN[+k.slice(5)-1]+' '+k.slice(0,4)}
function lastMonths(n){var d=pd(today()),r=[];for(var i=n-1;i>=0;i--){var x=new Date(d.getFullYear(),d.getMonth()-i,1);r.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'))}return r}
function monthSums(list,keys){return Reports.monthSums(list,keys,today())}
function monthRows(a){var first='',last='',tx=posted(a);tx.forEach(function(t){if(!first||t.date<first)first=t.date;if(!last||t.date>last)last=t.date});if(!first)return [];
 var cur=today().slice(0,7),end=last.slice(0,7)>cur?last.slice(0,7):cur,y=+first.slice(0,4),m=+first.slice(5,7),ks=[];
 for(var g=0;g<1200;g++){var k=y+'-'+String(m).padStart(2,'0');ks.push(k);if(k>=end)break;m++;if(m>12){m=1;y++}}
 return ks.map(function(k){var st=k+'-01',op=0,adj=0,inv=0,ret=0,pay=0;tx.forEach(function(t){if(t.date<st)op+=sign(t);else if(t.date.slice(0,7)===k){if(t.type==='open')adj+=t.amount;else if(t.type==='inv')inv+=t.amount;else if(t.type==='ret')ret+=t.amount;else if(t.type==='pay')pay+=t.amount}});return{k:k,op:r2(op),inv:r2(inv),ret:r2(ret),pay:r2(pay),adjustment:r2(adj),cl:r2(op+adj+inv-ret-pay)}}).reverse()}
function monthlyHtml(a){var R=monthRows(a);
 var h='<div class="tw mobileRowsWrap"><table class="mobileRows monthlyRows"><thead><tr><th>الشهر</th><th>رصيد أول الشهر</th><th>رصيد سابق/مرحّل داخل الشهر</th><th>فواتير</th><th>مرتجعات</th><th>دفع</th><th>رصيد آخر الشهر</th></tr></thead><tbody id="moRows">';
 if(!R.length)h+='<tr><td colspan="7" class="empty">'+emp('لا توجد حركات بعد','التقرير الشهري بيظهر بعد أول حركة')+'</td></tr>';
 var s={inv:0,ret:0,pay:0,adj:0},rows=[];
 R.forEach(function(r){s.inv+=r.inv;s.ret+=r.ret;s.pay+=r.pay;s.adj+=r.adjustment;rows.push('<tr><td><b>'+mlabel(r.k)+'</b></td><td data-label="رصيد أول الشهر">'+fmt(r.op)+'</td><td data-label="رصيد سابق/مرحّل">'+fmt(r.adjustment)+'</td><td class="c-inv" data-label="فواتير">'+fmt(r.inv)+'</td><td class="c-ret" data-label="مرتجعات">'+fmt(r.ret)+'</td><td class="c-pay" data-label="دفع">'+fmt(r.pay)+'</td><td data-label="رصيد آخر الشهر"><b class="'+(r.cl>0?'bd':'ok')+'">'+fmt(r.cl)+'</b></td></tr>')});
 if(rows.length)_defQ.push({id:'moRows',html:[rows.join('')]});
 return h+'</tbody><tfoot><tr><th colspan="2">الإجمالي</th><th data-label="رصيد سابق/مرحّل">'+fmt(s.adj)+'</th><th data-label="فواتير">'+fmt(s.inv)+'</th><th data-label="مرتجعات">'+fmt(s.ret)+'</th><th data-label="دفع">'+fmt(s.pay)+'</th><th></th></tr></tfoot></table></div><p style="color:var(--mute);line-height:1.8">الشهر بتاريخ الحركة نفسه. «رصيد سابق/مرحّل داخل الشهر» إجماليه في الذيل، والفواتير شاملة الرصيد السابق الموجب = '+fmt(r2(s.inv+Math.max(s.adj,0)))+' زي إجمالي كشف الحساب.</p>'}
function monthAllHtml(){var ks=lastMonths(12).reverse(),M=monthSums(db.accounts,ks);
 var h='<h2 class="monthAllHead">جدول الحركة الشهرية — آخر 12 شهر (كل الحسابات: موردين + موردين أخرى، بتاريخ الحركة)</h2><div class="tw mobileRowsWrap"><table class="mobileRows monthAllRows"><thead><tr><th>الشهر</th><th>الفواتير</th><th>المرتجعات</th><th>الدفع</th><th>رصيد سابق/مرحّل داخل الشهر</th><th>الصافي</th></tr></thead><tbody>';
 var zeroN=0;ks.forEach(function(k){var m=M[k];if(!m.inv&&!m.ret&&!m.pay&&!(m.adj||0)){zeroN++;return}var n=Math.round((m.inv-m.ret-m.pay+(m.adj||0))*100)/100;h+='<tr><td><b>'+mlabel(k)+'</b></td><td class="c-inv" data-label="الفواتير">'+fmt(m.inv)+'</td><td class="c-ret" data-label="المرتجعات">'+fmt(m.ret)+'</td><td class="c-pay" data-label="الدفع">'+fmt(m.pay)+'</td><td data-label="رصيد سابق/مرحّل">'+fmt(m.adj||0)+'</td><td data-label="الصافي"><b class="'+(n>0?'bd':'ok')+'">'+fmt(n)+'</b></td></tr>'});
 if(zeroN)h+='<tr class="zeroMonths"><td colspan="6"><span class="num">'+zeroN+'</span> شهر من غير حركة — مطوية</td></tr>';return h+'</tbody></table></div>'}
/* ---- dashboard ---- */
function kpiVals(){var mk=today().slice(0,7),lateN=0,mi=0,mp=0,ar=0;
 sups().forEach(function(a){var overdue=aging(a).arrears;ar+=overdue;if(overdue>0)lateN++;posted(a).forEach(function(t){if(t.date.slice(0,7)===mk){if(t.type==='inv')mi+=t.amount;else if(t.type==='pay')mp+=t.amount}})});
 return {lateN:lateN,mi:mi,mp:mp,ar:ar}}
function kpiHtml(){var k=kpiVals(),lateN=k.lateN,mi=k.mi,mp=k.mp;
 return '<div class="stats quiet supSummary np"><div class="stat r">موردين لهم متأخرات<b><span class="num">'+lateN+'</span></b></div><div class="stat c-inv">فواتير الشهر<b>'+fmt(mi)+'</b></div><div class="stat c-pay">مدفوع الشهر<b>'+fmt(mp)+'</b></div></div>'}
function monthChart(bodyOnly){var ks=lastMonths(6),M=monthSums(sups(),ks),mx=0,active=0;ks.forEach(function(k){mx=Math.max(mx,M[k].inv,M[k].ret,M[k].pay);if(M[k].inv||M[k].ret||M[k].pay)active++});if(!mx)return '';
 return (bodyOnly?'':'<div class="np chartCard"><h2>رسم حركة الموردين بس — آخر 6 شهور (بتاريخ الحركة، من غير رصيد سابق)</h2>')+'<div class="mc'+(active<=2?' mc-compact':'')+'">'+ks.map(function(k){var m=M[k];return '<div class="col"><div class="bars">'+['inv','ret','pay'].map(function(t,i){return '<i class="i'+(i+1)+'" style="height:'+Math.max(2,m[t]/mx*100)+'%" title="'+NAME[t]+': '+n2(m[t])+'"></i>'}).join('')+'</div><small>'+MN[+k.slice(5)-1]+'</small></div>'}).join('')+'</div><div class="lg"><span><i class="i1"></i>فواتير</span><span><i class="i2"></i>مرتجعات</span><span><i class="i3"></i>مدفوع</span></div>'+(bodyOnly?'':'</div>')}
function chipsHtml(o){var FL=o?[['','الكل'],['bal','عليه رصيد'],['cr','رصيد لصالحي']]:[['','الكل'],['late','متأخر'],['bal','عليه رصيد'],['cr','رصيد لصالحي']];
 return '<div class="fchips np" style="margin-bottom:10px">'+FL.map(function(f){return '<button data-hfl="'+f[0]+'" class="'+(hfl===f[0]?'on':'')+'">'+f[1]+'</button>'}).join('')+'</div>'}
/* ---- alerts ---- */
/* الإشعارات نوعين بس: نقص إدخال فواتير/مدفوعات يوم الشغل (بعد وقت الفحص
   لحد تبديل اليوم)، ومديونية مورد عدّت حد تنبيه المديونية بتاعه. */
var _alC=null;
function alertData(now){
 var cfg=workCfg(),missing=[];
 var _due=Dates.entryAlertDueManual(now||new Date(),today(),cfg.dayStart,cfg.dayEntryCheck);
 var _k=_dbV+'|'+today()+'|'+(_due?1:0);
 if(_alC&&_alC.k===_k)return _alC.r;
 if(_due){
  var missTxt=missingEntry(today()),othOnly=missTxt.some(function(x){return x.indexOf('موردين أخرى')>-1});
  if(missTxt.some(function(x){return x.indexOf('فواتير')>-1}))missing.push({k:'inv',oth:othOnly});
  if(missTxt.some(function(x){return x.indexOf('دفعات')>-1}))missing.push({k:'pay',oth:othOnly});
 }
 var limits=sups().filter(function(a){return a.debtLimit>0&&totals(a).b>a.debtLimit})
  .map(function(a){return{id:a.id,name:a.name,bal:totals(a).b,limit:a.debtLimit}})
  .sort(function(x,y){return (y.bal-y.limit)-(x.bal-x.limit)});
 var _r={missing:missing,limits:limits,n:missing.length+limits.length};_alC={k:_k,r:_r};return _r}
function renderAlerts(){var b=document.getElementById('alBtn'),bd=document.getElementById('alBadge'),pn=document.getElementById('alPanel');if(!b||!pn)return;
 var d=alertData(),n=d.n;
 bd.textContent=n;bd.style.display=n?'block':'none';b.classList.toggle('has',n>0);
 b.setAttribute('aria-label',n?'الإشعارات، '+n+' إشعار':'الإشعارات، مفيش إشعارات');
 var h='<h2>الإشعارات</h2>';
 d.missing.forEach(function(m){var k=m.k,scope=m.oth?' موردين أخرى':'';
  h+='<div class="alSec a"><div class="alRow" data-alentry="'+k+'" role="button" tabindex="0"><span><b>'+(k==='inv'?'لسه مدخلتش فواتير'+scope+' اليوم':'لسه مدخلتش مدفوعات'+scope+' اليوم')+'</b><small class="alSub">'+(k==='inv'?'فواتير':'مدفوعات')+scope+' يوم الشغل <span class="num">'+today()+'</span> لسه ما اتسجلتش. اضغط عشان تسجل '+(k==='inv'?'فاتورة':'دفع')+'.</small></span></div></div>'});
 if(d.limits.length)h+='<div class="alSec r"><div class="alT"><span>مديونية عدّت الحد: '+d.limits.length+' مورد</span></div>'+
  d.limits.map(function(x){return '<div class="alRow" data-al="'+x.id+'" role="button" tabindex="0"><span><b>مديونية '+esc(x.name)+' عدّت الحد</b><small class="alSub">الرصيد الحالي '+fmt(x.bal)+'، وحد التنبيه '+fmt(x.limit)+'. اضغط عشان تفتح حساب المورد.</small></span><b class="due">'+fmt(x.bal)+'</b></div>'}).join('')+'</div>';
 if(!n)h+='<div class="alSec g"><div class="alT">مفيش إشعارات ✓</div></div>';
 pn.innerHTML=h}
/* ---- print / pdf / whatsapp / paper ---- */
var PK='ledger-paper-v1',paper='A4';try{paper=localStorage.getItem(PK)||'A4'}catch(e){}
/* printed report tables: the page box is the limit, so the table never gets wider than the paper and long
   text wraps inside its column instead of pushing the leftmost column (آخر فواتير / الرصيد الحالي) off the edge */
var PRFIT='html,body{width:100%!important;max-width:100%!important;overflow:visible!important}'
 +'.app,.card,#main,.tw,.pr{width:100%!important;max-width:100%!important;min-width:0!important;overflow:visible!important}'
 +'table{width:100%!important;max-width:100%!important;table-layout:auto!important;border-collapse:collapse}'
 +'td,th{white-space:normal!important;overflow-wrap:break-word!important;word-break:normal!important;vertical-align:top}'
 +'td:first-child,th:first-child{overflow-wrap:anywhere!important;min-width:90px}'
 +'thead{display:table-header-group}tr{break-inside:avoid}'
 +'td .num,th .num{white-space:nowrap}';
var PAPERS={A4:['@page{size:A4;margin:12mm}',PRFIT+'table{font-size:11.5px!important}td,th{padding:6px 6px!important;font-size:11.5px!important}'],A5:['@page{size:A5 landscape;margin:8mm}',PRFIT+'body{font-size:12px}table{font-size:11px!important}td,th{padding:4px 5px!important;font-size:11px!important}h1{font-size:17px}'],T80:['@page{size:80mm 297mm;margin:3mm}',PRFIT+'body{font-size:8px}h1{font-size:12px;overflow-wrap:anywhere}.accountPrintTitle{line-height:1.4;margin:0 0 3px}.accountPrintName{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4;max-width:100%}table{table-layout:fixed!important;font-size:7px!important}td,th{padding:2px 1px!important;font-size:7px!important;overflow-wrap:anywhere!important;min-width:0!important}td .num,th .num{white-space:normal!important;overflow-wrap:anywhere!important}td:first-child,th:first-child{min-width:0!important}.statementTable th:nth-child(1){width:15%}.statementTable th:nth-child(2){width:15%}.statementTable th:nth-child(3){width:9%}.statementTable th:nth-child(4),.statementTable th:nth-child(5),.statementTable th:nth-child(6){width:14%}.statementTable th:nth-child(7){width:19%}.statementTable td:nth-child(n+4) .num,.statementTable tfoot .num{display:inline;white-space:nowrap!important;font-size:6.7px;letter-spacing:-.15px}']};
function applyPaper(){var P=PAPERS[paper]||PAPERS.A4,st=document.getElementById('pgStyle');if(!st){st=document.createElement('style');st.id='pgStyle';document.head.appendChild(st)}st.textContent=P[0]+'@media print{'+P[1]+'}';var e=document.getElementById('paper');if(e)e.value=paper}
function pdfName(){var a=acc();return (statementKind==='inv'?'كشف-فواتير-':statementKind==='ret'?'كشف-مرتجعات-':statementKind==='pay'?'كشف-مدفوعات-':'كشف-حساب-')+(a?a.name:'')+'-'+today()}
/* PDF والطباعة والتصدير Excel/CSV وواتساب في تبويب كشف الحساب فقط
   (قرار شريف الأخير). أي صفحة أو تبويب أو نافذة تانية مفيهاش أدوات ورق،
   والتنفيذ نفسه محروس تحت، مش الإخفاء بس. */
function printMenu(id){
 if(!acc()||tab!=='st')return '';
 var main=can('exp')
  ?'<button type="button" class="primary pdfBtn" data-act="pdf">حفظ PDF</button>'
  :'<button type="button" class="primary pdfBtn" data-act="print">طباعة</button>';
 var opts=can('exp')
  ?'<button class="sec" data-act="print">طباعة</button>'
   +'<button class="sec" data-act="xlsx">تصدير Excel</button><button class="sec" data-act="csv">تصدير CSV</button>'
   +'<button class="sec" data-act="wa">نص واتساب</button>':'';
 var more=opts?'<button type="button" class="sec printMore" data-ddt="1" data-act="more" aria-label="المزيد" title="المزيد" aria-expanded="false" aria-controls="'+id+'Opts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="ddm" id="'+id+'Opts">'+opts+'</div>':'';
 return '<div class="dd printActions quiet" id="'+id+'">'+main+more+'</div>'}
/* كل القوائم المنسدلة (.dd) بنفس المنطق: ملتصقة بزرها أفقيًا وعموديًا،
   وبتقلب لفوق لو مفيش مكان تحت (خصوصًا فوق الشريط السفلي على الموبايل)،
   وبتتظبط تاني مع التمرير وتغيير مقاس الشاشة وهي مفتوحة. */
function menuPlace(d){
 var m=d.querySelector('.ddm'),btn=d.querySelector('[data-ddt]');if(!m||!btn)return;
 m.style.transform='';m.style.left='';m.style.right='';m.style.top='';m.style.bottom='';
 m.style.maxHeight='';m.style.overflowY='';
 var dr=d.getBoundingClientRect(),br=btn.getBoundingClientRect(),mr=m.getBoundingClientRect();
 var scale=d.offsetWidth?dr.width/d.offsetWidth:1;if(!scale||!isFinite(scale))scale=1;
 var vw=window.innerWidth,vh=window.innerHeight,gap=6,pad=8;
 var bar=document.getElementById('bottomNav'),floor=vh-pad;
 if(bar){var brr=bar.getBoundingClientRect();
  if(brr.height>0&&brr.top<vh&&brr.bottom>vh-4)floor=Math.min(floor,brr.top-pad)}
 /* أفقي: حافة القائمة على حافة الزر، وتتزحزح بس لو هتخرج من الشاشة */
 var left=br.left;
 if(left+mr.width>vw-pad)left=br.right-mr.width;
 left=Math.max(pad,Math.min(left,vw-pad-mr.width));
 m.style.left=((left-dr.left)/scale)+'px';m.style.right='auto';
 /* عمودي: تحت الزر لو فيه مكان، وإلا فوقه، ولو الاتنين ضيقين الأوسع مع تمرير داخلي */
 var below=floor-(br.bottom+gap),above=br.top-gap-pad,up=false;
 if(mr.height>below&&above>below)up=true;
 var avail=up?above:below;
 if(mr.height>avail){m.style.maxHeight=Math.max(120,avail/scale)+'px';m.style.overflowY='auto';mr=m.getBoundingClientRect()}
 var top=up?(br.top-gap-mr.height):(br.bottom+gap);
 if(up)top=Math.max(pad,Math.min(top,floor-mr.height)); /* القائمة كلها فوق الشريط السفلي حتى لو الزر تحته */
 m.style.top=((top-dr.top)/scale)+'px';m.style.bottom='auto';
 d.classList.toggle('up',up)}
function menuSet(d,open){d.classList.toggle('open',open);
 var t=d.querySelector('[data-ddt]');if(t)t.setAttribute('aria-expanded',String(open));
 if(open)menuPlace(d);else{var m=d.querySelector('.ddm');
  if(m){m.style.transform='';m.style.left='';m.style.right='';m.style.top='';m.style.bottom='';m.style.maxHeight='';m.style.overflowY=''}
  d.classList.remove('up')}}
var _menuReT=null;
function menuRePlace(){clearTimeout(_menuReT);_menuReT=setTimeout(function(){
 document.querySelectorAll('.dd.open').forEach(menuPlace)},30)}
window.addEventListener('resize',menuRePlace);
window.addEventListener('resize',function(){document.querySelectorAll('.accDupTabs').forEach(function(t){t.style.display=window.innerWidth>900?'none':''})});
window.addEventListener('scroll',menuRePlace,true);
var _pgTmp=false;
function prepPrint(){if(!acc()||tab!=='st'){document.body.classList.add('printBlocked');return}document.body.classList.remove('printBlocked');if(db.sel&&!pgAll&&document.querySelector('[data-pg]')){pgAll=true;_pgTmp=true}if(!_prnRows){_prnRows=true;renderMain()}}
function donePrint(){document.body.classList.remove('printBlocked');var _was=_prnRows;_prnRows=false;if(_pgTmp){_pgTmp=false;pgAll=false}if(_was&&acc()&&tab==='st')renderMain()}
window.addEventListener('beforeprint',prepPrint);window.addEventListener('afterprint',donePrint);
function savePdf(){if(!can('exp')||!acc()||tab!=='st'){deny();return}prepPrint();var n=pdfName().replace(/[\\\/:*?"<>|]/g,'-');
 if(window.pharmacyPDF){window.pharmacyPDF.save(n).then(function(r){donePrint();if(r&&r.ok)toast('تم حفظ ملف PDF');else if(!r||!r.canceled)notify('تعذر حفظ PDF')}).catch(function(){donePrint();notify('تعذر حفظ PDF')})}
 else{window.print()}}
function copyText(t){var ok=function(){toast('تم النسخ. الصقه في واتساب')};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok).catch(function(){fbCopy(t);ok()})}else{fbCopy(t);ok()}}
function fbCopy(t){var x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.appendChild(x);x.select();try{document.execCommand('copy')}catch(e){}x.remove()}
function waText(a){
 normAccTab();
 if(!a||tab!=='st')return '';
 var kind=statementKind,filtered=kind!=='all'||from||to;
 var t=totals(a),ag=isO(a)?null:aging(a),L=['*كشف حساب - '+a.name+'*'];
 if(db.pname)L.push(db.pname);
 L.push('التاريخ: '+today());
 if(filtered){
  var KN={inv:'الفواتير فقط',ret:'المرتجعات فقط',pay:'الدفع فقط',all:'كل الحركات'};
  L.push('العرض: '+KN[kind]+' | الفترة: '+(from||'البداية')+' إلى '+(to||today()),'');
  var v=statementExport(a,false),rows=v.rows.slice(1,-1),tot=v.rows[v.rows.length-1];
  if(kind==='all'){
   L.push('رصيد أول الفترة: '+n2(v.rows[1]&&from?v.rows[1][6]:0),
    'فواتير الفترة: '+n2(tot[3]||0),'مرتجعات الفترة: '+n2(tot[4]||0),'دفع الفترة: '+n2(tot[5]||0),
    '*رصيد نهاية الفترة: '+n2(tot[6]||0)+'*');
  }else{
   L.push('إجمالي '+KN[kind]+' في الفترة: '+n2(tot[1]||0),'عدد الحركات: '+rows.length);
  }
  var last=rows.slice(-8);
  if(last.length){L.push('','آخر الحركات في العرض ده:');
   last.forEach(function(r){
    if(kind==='all'){var amt=r[3]?'+'+n2(r[3]):'-'+n2(r[4]||r[5]||0);L.push(r[0]+' | '+r[1]+(r[2]?' '+r[2]:'')+' | '+amt+' | رصيد '+n2(r[6]))}
    else L.push(r[0]+' | '+KN[kind].replace(' فقط','')+(kind==='inv'&&r[2]?' '+r[2]:'')+' | '+n2(r[1]))})}
  if(ag&&ag.arrears>0&&(!to||to>=today()))L.push('المتأخرات (اليوم): '+n2(ag.arrears));
  L.push('','الرصيد الحالي النهارده: '+n2(t.b));
  return L.join('\n')}
 L.push('');
 L.push('إجمالي الفواتير: '+n2(t.inv),'المرتجعات: '+n2(t.ret),'المدفوع: '+n2(t.pay));
 if(ag&&ag.arrears>0)L.push('المتأخرات: '+n2(ag.arrears));
 L.push('*'+(t.b<0?'رصيد لصالحنا: ':'الرصيد المستحق: ')+n2(Math.abs(t.b))+'*');
 var last2=sorted(a).filter(function(x){return x.type!=='open'}).slice(-8);
 if(last2.length){L.push('','آخر الحركات:');last2.forEach(function(x){L.push(x.date+' | '+NAME[x.type]+(dispNo(x)?' '+dispNo(x):'')+' | '+n2(x.amount))})}
 return L.join('\n')}
function showWaText(){if(!can('exp')||!acc()||tab!=='st'){deny();return}
 var a=acc(),text=waText(a);
 var buttons=[['إغلاق'],['نسخ النص','',function(){copyText(text)}]];
 if(a.phone)buttons.push(['إرسال للمورد','sec',waSend]);
 dlg('نص واتساب','<textarea class="waPreview" readonly aria-label="نص واتساب" rows="11">'+esc(text)+'</textarea>',buttons,1);
}
function dl(c,mime,name){var b=new Blob([c],{type:mime+';charset=utf-8'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},1000)}
/* Minimal OOXML workbook writer. Strings are always inline strings, never formulas. */
function xEsc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
function xCol(n){var s='';while(n){var r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26)}return s}
function xDate(v){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v||''));if(!m)return null;var d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));if(d.getUTCFullYear()!==+m[1]||d.getUTCMonth()!==+m[2]-1||d.getUTCDate()!==+m[3])return null;return Math.round((d.getTime()-Date.UTC(1899,11,30))/86400000)}
function xCRC32(b){var c=-1;for(var i=0;i<b.length;i++){c^=b[i];for(var k=0;k<8;k++)c=(c>>>1)^((c&1)?0xEDB88320:0)}return(c^-1)>>>0}
function xZip(files){var enc=new TextEncoder(),parts=[],central=[],off=0,d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|Math.floor(d.getSeconds()/2)),dd=(((Math.max(1980,d.getFullYear())-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate());
 function u16(v){return [v&255,(v>>>8)&255]}function u32(v){return [v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255]}
 files.forEach(function(f){var n=enc.encode(f[0]),data=enc.encode(f[1]),crc=xCRC32(data),lh=new Uint8Array([0x50,0x4b,3,4].concat(u16(20),u16(0x800),u16(0),u16(dt),u16(dd),u32(crc),u32(data.length),u32(data.length),u16(n.length),u16(0),Array.from(n)));parts.push(lh,data);var ch=new Uint8Array([0x50,0x4b,1,2].concat(u16(20),u16(20),u16(0x800),u16(0),u16(dt),u16(dd),u32(crc),u32(data.length),u32(data.length),u16(n.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off),Array.from(n)));central.push(ch);off+=lh.length+data.length});
 var cs=central.reduce(function(a,b){return a+b.length},0),end=new Uint8Array([0x50,0x4b,5,6].concat(u16(0),u16(0),u16(files.length),u16(files.length),u32(cs),u32(off),u16(0)));parts=parts.concat(central,[end]);return new Blob(parts,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function xlsx(rows,filename,opts){opts=opts||{};var enc=new TextEncoder(),widths=opts.widths||[],money=opts.money||[],dates=opts.dates||[],monthDates=opts.monthDates||[],lastCol=xCol(rows[0].length),xml=[];
 xml.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>');
 for(var c=0;c<rows[0].length;c++)xml.push('<col min="'+(c+1)+'" max="'+(c+1)+'" width="'+(widths[c]||18)+'" customWidth="1"/>');
 xml.push('</cols><sheetData>');
 rows.forEach(function(row,ri){xml.push('<row r="'+(ri+1)+'">');row.forEach(function(v,ci){var ref=xCol(ci+1)+(ri+1),sty=ri===0?1:money.indexOf(ci)>=0?2:dates.indexOf(ci)>=0?3:0;
  if(v===null||v===undefined||v==='')return;
  if(ri>0&&dates.indexOf(ci)>=0){var serial=xDate(v);if(serial!==null){var ds=monthDates.indexOf(ci)>=0?4:3;xml.push('<c r="'+ref+'" s="'+ds+'"><v>'+serial+'</v></c>');return}}
  if(ri>0&&money.indexOf(ci)>=0&&typeof v==='number'&&isFinite(v)){xml.push('<c r="'+ref+'" s="2"><v>'+String(Math.round(v*100)/100)+'</v></c>');return}
  if(ri>0&&typeof v==='number'&&isFinite(v)){xml.push('<c r="'+ref+'"><v>'+String(v)+'</v></c>');return}
  xml.push('<c r="'+ref+'"'+(sty?' s="'+sty+'"':'')+' t="inlineStr"><is><t xml:space="preserve">'+xEsc(v)+'</t></is></c>')});xml.push('</row>')});
 xml.push('</sheetData><autoFilter ref="A1:'+lastCol+rows.length+'"/><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>');
 var sheet=xml.join(''),styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd"/><numFmt numFmtId="166" formatCode="yyyy-mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 var files=[['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+xEsc(opts.sheet||'تقرير')+'" sheetId="1" r:id="rId1"/></sheets></workbook>'],['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],['xl/styles.xml',styles],['xl/worksheets/sheet1.xml',sheet]];
 var blob=xZip(files),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000)}
function statementExport(a,formatted){
 var n=formatted?n2:function(x){return x};
 normAccTab();var type=statementKind==='all'?'':statementKind;
 if(type){var total=0,hasNo=(type==='inv'||type==='ret'||(type==='pay'&&(a.payRcpt||a.tx.some(function(t){return t.type==='pay'&&t.rcpt})))),rows=[hasNo?['التاريخ','المبلغ','الرقم','ملاحظة']:['التاريخ','المبلغ','ملاحظة']];
  sorted(a).forEach(function(t){if(!inRange(t)||!listMatch(t,type))return;var amt=Math.abs(t.amount);total=r2(total+amt);
   rows.push(hasNo?[t.date,n(amt),t.type==='open'?'رصيد سابق':dispNo(t),t.note||'']:[t.date,n(amt),t.note||''])});
  rows.push(hasNo?['الإجمالي',n(total),'','']:['الإجمالي',n(total),'']);
  return {rows:rows,money:[1],widths:hasNo?[16,17,20,32]:[16,17,40]}}
 var v=statementRows(a),rows=[['التاريخ','النوع','الرقم','فواتير','مرتجعات','دفع','الرصيد','ملاحظة']];
 if(from)rows.push([from,'رصيد سابق','','','','',n(v.open),'']);
 v.list.forEach(function(x){var t=x.t,k=t.type==='open'?(t.amount>=0?'inv':'pay'):t.type,v=Math.abs(t.amount);rows.push([t.date,NAME[t.type],dispNo(t),k==='inv'?n(v):'',k==='ret'?n(v):'',k==='pay'?n(v):'',n(x.run),t.note||''])});
 rows.push(['الإجمالي في الفترة','','',n(v.sum.inv),n(v.sum.ret),n(v.sum.pay),n(v.last),'']);return {rows:rows,money:[3,4,5,6],widths:[16,16,18,15,15,15,17,32]};
}
function statementFileKind(){normAccTab();return statementKind==='inv'?'فواتير':statementKind==='ret'?'مرتجعات':statementKind==='pay'?'مدفوعات':'حساب'}
function expXlsx(){if(!can('exp')||!acc()||tab!=='st'){deny();return}var a=acc();var v=statementExport(a,false),k=statementFileKind();xlsx(v.rows,'كشف-'+k+'-'+a.name+'-'+today()+'.xlsx',{sheet:'كشف '+k,dates:[0],money:v.money,widths:v.widths});lg('تصدير Excel',a.name,'كشف '+k);save()}
function expCsv(){if(!can('exp')||!acc()||tab!=='st'){deny();return}var a=acc();var v=statementExport(a,true),k=statementFileKind();dl('\ufeff'+toCsv(v.rows),'text/csv','كشف-'+k+'-'+a.name+'-'+today()+'.csv');lg('تصدير CSV',a.name,'كشف '+k);save()}
function kdf(pw,salt){var e=new TextEncoder();return crypto.subtle.importKey('raw',e.encode(pw),'PBKDF2',false,['deriveKey']).then(function(k){return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:200000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})}
function b64(u){var s='';u.forEach(function(c){s+=String.fromCharCode(c)});return btoa(s)}
function ub(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function enc(j,pw){var sa=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));return kdf(pw,sa).then(function(k){return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(j))}).then(function(c){return JSON.stringify({enc:1,s:b64(sa),i:b64(iv),d:b64(new Uint8Array(c))})})}
function dec(o,pw){return kdf(pw,ub(o.s)).then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:ub(o.i)},k,ub(o.d))}).then(function(b){return new TextDecoder().decode(b)})}
document.getElementById('exp').onclick=function(){if(!isMgr()){deny();return}dlg('حفظ نسخة','<p style="margin:0 0 8px;line-height:1.8;color:var(--red)">النسخة غير المشفرة فيها بصمات كلمات سر الموظفين، فأي حد يوصله الملف يقدر يحاول يكسرها بره البرنامج. التشفير بكلمة سر أأمن.</p><label>كلمة سر لتشفير النسخة (اختياري - سيبها فاضية لو مش عايز تشفير)</label><input id="ep" type="password" autocomplete="new-password">',[['إلغاء'],['حفظ','',function(){var p=document.getElementById('ep').value,j=JSON.stringify(db);(p?enc(j,p):Promise.resolve(j)).then(function(x){dl(x,'application/json','ledger-backup-'+today()+'.json');bkMark();lg('حفظ نسخة','',p?'مشفرة':'')})}]])};
document.getElementById('imp').onclick=function(){if(!isMgr()){deny();return}document.getElementById('impFile').click()};
document.getElementById('impFile').onchange=function(e){if(!isMgr()){deny();return}var f=e.target.files[0];e.target.value='';if(!f)return;var r=new FileReader();
 r.onload=function(){restoreTxt(String(r.result||''))};
 r.readAsText(f)};
function brandUpd(){var n=db.pname||'@@APP_NAME@@';
 var _bk=n+'|'+(db.logo?'1':'0');if(brandUpd._k===_bk)return;brandUpd._k=_bk;var bn=document.querySelector('.topbar .bname');if(bn){bn.textContent=n;bn.title=n}var b2=document.querySelector('.railbrand .bname2');if(b2)b2.textContent=n;document.getElementById('prHead').innerHTML=(db.logo?'<img src="'+db.logo+'" alt="" style="max-height:64px;max-width:240px;display:block;margin:0 auto 4px">':'<span class="prMark"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z\"/><path d=\"M5 17.5h14\"/><path d=\"M8.5 6.5h3\"/><path class=\"gold\" d=\"M14.5 6v6M11.5 9h6\"/></svg></span>')+esc(db.pname||'');document.title=n;var lp=document.getElementById('logoPrev');if(lp){lp.style.display=db.logo?'block':'none';if(db.logo)lp.src=db.logo}var spn=document.getElementById('setPrintName');if(spn)spn.textContent=n;var tpn=document.getElementById('tpName');if(tpn)tpn.textContent=n;var ppl=document.getElementById('ppLogo');if(ppl)ppl.innerHTML=db.logo?'<img src="'+db.logo+'" alt="" style="max-height:40px;max-width:90px">':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 17.5h14"/><path d="M8.5 6.5h3"/><path class="gold" d="M14.5 6v6M11.5 9h6"/></svg>'}
var pn=document.getElementById('pname');pn.value=db.pname||'';
/* اسم الصيدلية ما بيتكتبش في البيانات أثناء الكتابة: معاينة بس، والحفظ من شريط
   الحفظ. كده أي حفظ/مزامنة قبل ما تدوس حفظ ما يثبتش اسم لسه ما اتحفظش،
   والتراجع أو قفل الإعدادات بيرجع الاسم المحفوظ. */
function brandPreview(name){var n=(name||'').trim()||'@@APP_NAME@@';
 var bn=document.querySelector('.topbar .bname');if(bn){bn.textContent=n;bn.title=n}
 var b2=document.querySelector('.railbrand .bname2');if(b2)b2.textContent=n;
 var spn=document.getElementById('setPrintName');if(spn)spn.textContent=n;
 var tpn=document.getElementById('tpName');if(tpn)tpn.textContent=n}
pn.oninput=function(){if(!isMgr()){pn.value=db.pname||'';deny();return}brandPreview(pn.value);setDirty()};
brandUpd();
document.getElementById('bLog').onclick=function(){if(!isMgr()){deny();return}sp.style.display='none';showAudit()};
document.getElementById('bTrash').onclick=function(){if(!isMgr()){deny();return}sp.style.display='none';showTrash()};

/* ---- ملء الشاشة: F11، والخروج بـEsc أو F11 تاني.
   كمبيوتر: نافذة Electron نفسها من غير لمس دقة الشاشة أو التبديل.
   ويب: Fullscreen API. موبايل: إخفاء أشرطة النظام من جسر أندرويد. ---- */
var fsOn=false;
function fsSync(on){fsOn=!!on;var b=document.getElementById('fsBtn');if(!b)return;
 b.setAttribute('aria-pressed',fsOn?'true':'false');
 b.setAttribute('aria-label',fsOn?'الخروج من ملء الشاشة':'ملء الشاشة');
 b.dataset.tip=fsOn?'الخروج من ملء الشاشة (Esc)':'ملء الشاشة (F11)';
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(fsOn?'M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3':'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3')+'"/></svg>'}
function toggleFs(){
 if(window.pharmacyFullscreen&&window.pharmacyFullscreen.toggle){
  window.pharmacyFullscreen.toggle().then(function(r){fsSync(r&&r.on)}).catch(function(){toast('ملء الشاشة مش متاح دلوقتي')});return}
 if(window.PharmacyAndroidFullscreen&&window.PharmacyAndroidFullscreen.toggle){
  try{fsSync(window.PharmacyAndroidFullscreen.toggle())}catch(e){toast('ملء الشاشة مش متاح دلوقتي')}return}
 try{
  if(document.fullscreenElement){var x=document.exitFullscreen();if(x&&x.catch)x.catch(function(){})}
  else{var p=document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(function(){toast('المتصفح منع ملء الشاشة')})}
 }catch(e){toast('ملء الشاشة مش متاح على الجهاز ده')}}
document.addEventListener('fullscreenchange',function(){fsSync(!!document.fullscreenElement)});
if(window.pharmacyFullscreen&&window.pharmacyFullscreen.onChange)window.pharmacyFullscreen.onChange(function(on){fsSync(on)});
window.addEventListener('keydown',function(e){
 if(e.key==='F11'){e.preventDefault();toggleFs();return}
 if(e.key==='Escape'&&fsOn&&window.pharmacyFullscreen&&dlgEl.style.display!=='flex'&&sp.style.display!=='block'){e.preventDefault();toggleFs()}},true);

window.addEventListener('keydown',function(e){if(document.body.classList.contains('locked'))return;var c=e.ctrlKey||e.metaKey,k=(e.key||'').toLowerCase();
 if(e.key==='Escape'&&dlgEl.style.display==='flex')dclose();
 else if(c&&k==='k'){e.preventDefault();gSearch()}
 else if(c&&k==='s'){e.preventDefault();if((entryOpen||editId)&&document.getElementById('fAmt'))saveAll()}
 else if(e.altKey&&'1234'.indexOf(e.key)>-1&&e.key){appNav({1:'home',2:'day',3:'sum',4:'close'}[e.key])}});
function curTheme(){var t=document.documentElement.getAttribute('data-theme');return t==='dark'||t==='light'?t:(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function syncNativeTheme(){try{var p=(typeof PALETTE!=='undefined'&&PALETTE)||localStorage.getItem('ledger-palette')||'violet-gold';
 var m=localStorage.getItem('ledger-theme');m=(m==='light'||m==='dark')?m:'auto';
 var deep=getComputedStyle(document.documentElement).getPropertyValue('--deep').trim();
 if(deep)document.querySelectorAll('meta[name="theme-color"]').forEach(function(x){x.setAttribute('content',deep)});
 if(window.pharmacyTheme&&window.pharmacyTheme.save)window.pharmacyTheme.save(p,m);
 if(window.PharmacyAndroidTheme&&window.PharmacyAndroidTheme.save)window.PharmacyAndroidTheme.save(p,m)}catch(e){}}
function setTheme(m){var r=document.documentElement;if(m==='auto'){r.removeAttribute('data-theme');try{localStorage.removeItem('ledger-theme')}catch(e){}}else{r.setAttribute('data-theme',m);try{localStorage.setItem('ledger-theme',m)}catch(e){}}thSync();renderPaletteGallery();syncNativeTheme()}
function thSync(){var sv=null;try{sv=localStorage.getItem('ledger-theme')}catch(e){}var cur=(sv==='light'||sv==='dark')?sv:'auto';document.querySelectorAll('#themeSeg button').forEach(function(b){b.classList.toggle('on',b.dataset.th===cur)})}
document.getElementById('themeSeg').onclick=function(e){var b=e.target.closest('[data-th]');if(b)setTheme(b.dataset.th)};
/* ---- 10 ثيمات تدرجية كاملة (الأساسي بنفسجي ليلي وذهبي)، لكل ثيم نهاري وليلي.
   الألوان كلها متغيرات CSS في styles.css تحت [data-palette]، والاختيار يتحفظ. ---- */
var THEMES=[
{id:'violet-gold',name:'بنفسجي ليلي وذهبي',desc:'الثيم الأساسي، فخم وهادي',base:true,deep:'#24054d',deep2:'#4c1296',sideInk:'#f5efff',sideMuted:'#d9c8f5',
 light:{bg:'#f7f1e5',surface:'#fffdf7',surface2:'#f1e8d8',ink:'#241536',muted:'#665a7d',purple:'#3d0b72',purple2:'#6d28d9',gold:'#b8911f',gold2:'#f0d47a',line:'#e3d5ba',side:'#24054d',side2:'#4c1296'},
 dark:{bg:'#130722',surface:'#21103d',surface2:'#2d1754',ink:'#f6efdd',muted:'#c9b8e4',purple:'#a78bfa',purple2:'#8b5cf6',gold:'#d9b23c',gold2:'#f0d47a',line:'#40256e',side:'#180738',side2:'#2c1157'}},
{id:'ocean',name:'كحلي محيط وسماوي',desc:'عمق البحر ولمعة السما',deep:'#04263b',deep2:'#075985',sideInk:'#eef9ff',sideMuted:'#bae6fd',
 light:{bg:'#eef7fb',surface:'#ffffff',surface2:'#dff1f8',ink:'#0b2a3a',muted:'#3f6274',purple:'#0b4f6c',purple2:'#0369a1',gold:'#0284c7',gold2:'#bae6fd',line:'#c7e3ef',side:'#04263b',side2:'#075985'},
 dark:{bg:'#041824',surface:'#0a2d42',surface2:'#0f3d57',ink:'#e8f7ff',muted:'#b3d6e6',purple:'#7dd3fc',purple2:'#38bdf8',gold:'#38bdf8',gold2:'#bae6fd',line:'#1d5573',side:'#03141f',side2:'#07304a'}},
{id:'burgundy-rose',name:'عنابي ووردي',desc:'دفا العنابي ونعومة الورد',deep:'#3b0714',deep2:'#881337',sideInk:'#fff1f2',sideMuted:'#fecdd3',
 light:{bg:'#fff5f6',surface:'#fffafa',surface2:'#ffe4e6',ink:'#3d0a18',muted:'#754354',purple:'#70102e',purple2:'#be185d',gold:'#e11d48',gold2:'#fecdd3',line:'#f3cbd3',side:'#3b0714',side2:'#881337'},
 dark:{bg:'#20040d',surface:'#3a0a1c',surface2:'#501126',ink:'#fff1f2',muted:'#e8bcc8',purple:'#fda4af',purple2:'#fb7185',gold:'#fb7185',gold2:'#fecdd3',line:'#6d1d38',side:'#2a0510',side2:'#4c0d24'}},
{id:'petrol-mint',name:'بترولي ونعناعي',desc:'انتعاش هادي بلمسة طبية',deep:'#042f2e',deep2:'#0d6a61',sideInk:'#ecfdf5',sideMuted:'#99f6e4',
 light:{bg:'#effaf7',surface:'#ffffff',surface2:'#d9f2ec',ink:'#07332f',muted:'#3d6862',purple:'#115e59',purple2:'#0d9488',gold:'#14b8a6',gold2:'#99f6e4',line:'#bfe6dc',side:'#042f2e',side2:'#0d6a61'},
 dark:{bg:'#03201f',surface:'#0a3532',surface2:'#104743',ink:'#e6fff9',muted:'#b0ded4',purple:'#5eead4',purple2:'#2dd4bf',gold:'#2dd4bf',gold2:'#99f6e4',line:'#1d625b',side:'#02201e',side2:'#083b38'}},
{id:'emerald-lime',name:'زمردي وليموني',desc:'حيوية خضرا بإضاءة ليموني',deep:'#052e16',deep2:'#116b32',sideInk:'#f0fdf4',sideMuted:'#bbf7d0',
 light:{bg:'#f4fbf0',surface:'#ffffff',surface2:'#e2f5d8',ink:'#12351d',muted:'#49684f',purple:'#166534',purple2:'#16a34a',gold:'#65a30d',gold2:'#d9f99d',line:'#cbe8bd',side:'#052e16',side2:'#116b32'},
 dark:{bg:'#041f0e',surface:'#0b3520',surface2:'#12472b',ink:'#efffed',muted:'#bce2c0',purple:'#86efac',purple2:'#4ade80',gold:'#a3e635',gold2:'#d9f99d',line:'#1f623a',side:'#031a0c',side2:'#0a3a20'}},
{id:'sunset-violet',name:'برتقالي غروب وبنفسجي',desc:'غروب دافي على سماء بنفسجية',deep:'#31135e',deep2:'#9a3412',sideInk:'#fff7ed',sideMuted:'#fed7aa',
 light:{bg:'#fff7ed',surface:'#fffdf9',surface2:'#ffedd5',ink:'#3b1d12',muted:'#73503f',purple:'#6d28d9',purple2:'#c2410c',gold:'#ea580c',gold2:'#fed7aa',line:'#f3d2b8',side:'#31135e',side2:'#7c2d12'},
 dark:{bg:'#1d0b2e',surface:'#33153f',surface2:'#47204a',ink:'#fff7ed',muted:'#e8c4ae',purple:'#c4b5fd',purple2:'#fb923c',gold:'#fb923c',gold2:'#fed7aa',line:'#66345f',side:'#22093a',side2:'#571f10'}},
{id:'charcoal-gold',name:'أسود فحمي وذهبي',desc:'كلاسيكي راقي بلمعة ذهب',deep:'#111827',deep2:'#374151',sideInk:'#f9fafb',sideMuted:'#e7d9a8',
 light:{bg:'#f5f3ee',surface:'#ffffff',surface2:'#e9e4d8',ink:'#1c1917',muted:'#5c554b',purple:'#1f2937',purple2:'#4b5563',gold:'#b8911f',gold2:'#f5d97e',line:'#ddd3bf',side:'#111827',side2:'#374151'},
 dark:{bg:'#0b0f14',surface:'#171d26',surface2:'#222b38',ink:'#f8f3e3',muted:'#d2c9b4',purple:'#e5e7eb',purple2:'#9ca3af',gold:'#d4af37',gold2:'#f5d97e',line:'#394454',side:'#0d1117',side2:'#1f2937'}},
{id:'royal-turquoise',name:'أزرق ملكي وفيروزي',desc:'هيبة الملكي وصفاء الفيروزي',deep:'#172554',deep2:'#1d4ed8',sideInk:'#eff6ff',sideMuted:'#a5f3fc',
 light:{bg:'#eef6ff',surface:'#ffffff',surface2:'#dbeafe',ink:'#172554',muted:'#43597a',purple:'#1e40af',purple2:'#0369a1',gold:'#0891b2',gold2:'#a5f3fc',line:'#bfd9f5',side:'#172554',side2:'#1d4ed8'},
 dark:{bg:'#08142e',surface:'#10234d',surface2:'#173263',ink:'#eff6ff',muted:'#b8d2f2',purple:'#93c5fd',purple2:'#22d3ee',gold:'#22d3ee',gold2:'#a5f3fc',line:'#28508c',side:'#0a1838',side2:'#16306e'}},
{id:'berry-cream',name:'وردي توتي وكريمي',desc:'توتي غني على كريمي ناعم',deep:'#4a044e',deep2:'#86198f',sideInk:'#fdf4ff',sideMuted:'#f5d0fe',
 light:{bg:'#fdf4f8',surface:'#fffafa',surface2:'#fae3ee',ink:'#43102f',muted:'#71455e',purple:'#701a75',purple2:'#a21caf',gold:'#db2777',gold2:'#fbcfe8',line:'#f0c9da',side:'#4a044e',side2:'#86198f'},
 dark:{bg:'#27042b',surface:'#3d0a42',surface2:'#521357',ink:'#fdf2f8',muted:'#e6bcdc',purple:'#f0abfc',purple2:'#e879f9',gold:'#f472b6',gold2:'#fbcfe8',line:'#6d216f',side:'#300536',side2:'#560d5e'}},
{id:'pharmacy-green',name:'أخضر صيدلي وذهبي',desc:'هوية الصيدلية الأصلية بذهبي',deep:'#052e22',deep2:'#036b4e',sideInk:'#ecfdf5',sideMuted:'#f5d97e',
 light:{bg:'#f2f8f1',surface:'#fffef8',surface2:'#e0efe0',ink:'#123528',muted:'#466556',purple:'#065f46',purple2:'#059669',gold:'#b8911f',gold2:'#f5d97e',line:'#c8dfc9',side:'#052e22',side2:'#036b4e'},
 dark:{bg:'#041f18',surface:'#0a3527',surface2:'#104735',ink:'#f3f8e8',muted:'#badec6',purple:'#6ee7b7',purple2:'#34d399',gold:'#d4af37',gold2:'#f5d97e',line:'#1f6247',side:'#03241b',side2:'#064e3b'}}
];
var PALETTE='violet-gold';
try{PALETTE=localStorage.getItem('ledger-palette')||PALETTE}catch(e){}
function themeById(id){for(var i=0;i<THEMES.length;i++)if(THEMES[i].id===id)return THEMES[i];return THEMES[0]}
function applyPalette(id,save){
 var t=themeById(id);PALETTE=t.id;
 document.documentElement.setAttribute('data-palette',t.id);
 if(save){try{localStorage.setItem('ledger-palette',t.id)}catch(e){}}
 renderPaletteGallery();syncNativeTheme();return t}
function renderPaletteGallery(){
 /* معاينة الثيم أرقامها مثال تجريبي صريح، مش أرقام مديونية حقيقية */
 var tp=document.getElementById('themePreview');
 if(tp){var cards=tp.querySelectorAll('.tp-card');
  var ex=[['إجمالي المديونية (مثال)','12,345'],['المتأخرات (مثال)','3,210']];
  cards.forEach(function(c,i){if(!ex[i])return;var sm=c.querySelector('small'),b=c.querySelector('b');
   if(sm)sm.textContent=ex[i][0];if(b)b.textContent=ex[i][1]})}
 var g=document.getElementById('paletteGallery');if(!g)return;
 var dark=curTheme()==='dark';
 g.innerHTML=THEMES.map(function(t){var v=dark?t.dark:t.light,on=t.id===PALETTE;
  var st='--p-bg:'+v.bg+';--p-ink:'+v.ink+';--p-deep:'+t.deep+';--p-deep2:'+t.deep2+';--p-primary2:'+v.purple2+';--p-accent:'+v.gold+';--p-accent2:'+v.gold2;
  return '<button type="button" class="palette-card'+(on?' on':'')+'" data-palette-card="'+t.id+'" aria-pressed="'+on+'" style="'+st+'">'+
   '<span class="palette-mini"><span class="pm-top"><i></i></span><span class="pm-body"><span class="pm-side"><i></i><i></i><i></i></span><span class="pm-main"><span class="pm-card"><small>إجمالي المديونية (مثال)</small><b class="num">12,345</b></span><span class="pm-btn">+ فاتورة</span></span></span></span>'+
   '<span class="palette-meta"><b>'+esc(t.name)+'</b><span class="palette-tag">'+(on?'المختار':(t.base?'الأساسي':''))+'</span></span>'+
   '<small class="desc">'+esc(t.desc)+'</small></button>'}).join('');
 g.querySelectorAll('[data-palette-card]').forEach(function(b){b.onclick=function(){applyPalette(b.dataset.paletteCard,true);toast('اتطبق ثيم «'+themeById(b.dataset.paletteCard).name+'»')}})}
applyPalette(PALETTE,false);
if(window.matchMedia){try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){renderPaletteGallery();syncNativeTheme()})}catch(e){}}

/* ===== v3 wiring: paper, exports, idle lock ===== */
var IK='ledger-idle-v1',idleMin=10,idleT=null,idleLast=0;
try{var iv0=localStorage.getItem(IK);if(iv0!==null)idleMin=parseInt(iv0,10)||0}catch(e){}
function idleReset(){clearTimeout(idleT);if(!idleMin||!auth||document.body.classList.contains('locked'))return;
 idleT=setTimeout(function(){if(document.body.classList.contains('locked'))return;clrSess();sp.style.display='none';alp.style.display='none';dclose();viewLogin();showLock('login')},idleMin*60000)}
function idleBump(){var n=Date.now();if(n-idleLast<1000)return;idleLast=n;idleReset()}
['mousemove','keydown','click','touchstart','wheel'].forEach(function(ev){document.addEventListener(ev,idleBump,{passive:true,capture:true})});
document.getElementById('elevBtn').onclick=function(e){e.stopPropagation();elevAsk()};
document.getElementById('elevOff').onclick=function(e){e.stopPropagation();elevEnd(false)};
var elv=document.getElementById('elevSel');
if(elv){elv.value=String(elevMin());if(elv.value!==String(elevMin()))elv.value='5';
 elv.onchange=function(){setDirty()}}
var idl=document.getElementById('idleSel');idl.value=String(idleMin);if(idl.value!==String(idleMin))idl.value='10';
idl.onchange=function(){idleMin=parseInt(idl.value,10)||0;idleReset();setDirty()};
var ppr=document.getElementById('paper');
/* مقاس الورق تفضيل شخصي على الجهاز زي الثيم والحجم: بيطبق ويتحفظ فورًا
   للمدير والموظف، ومش بيعدي على شريط الحفظ ولا بيقفل على الموظف. */
ppr.onchange=function(){paper=ppr.value;applyPaper();
 try{localStorage.setItem(PK,paper)}catch(e){}toast('اتحفظ مقاس الورق')};applyPaper();

thSync();renderPaletteGallery();addEyes(document.getElementById('setPanel'));
/* 1.2.0: كروت إعدادات الصحة والتدقيق والتحديث داخل التبويبات الحالية */
(function(){
 function card(pageId,id,title,desc,body){
  var pg=document.querySelector('[data-sp="'+pageId+'"]');if(!pg||document.getElementById(id))return;
  var d=document.createElement('div');d.className='settings-card';d.id=id;
  d.innerHTML='<div class="set-card-head"><div><h3>'+title+'</h3><small>'+desc+'</small></div></div>'+body;
  pg.appendChild(d)}
 card('da','setCardHealth','فحص صحة البيانات','يدور على أخطاء زي رقم مكرر أو عملية ناقصة، وكل تنبيه تحته زر حل المشكلة من مكانها. مفيش إصلاح أو حذف تلقائي.',
  '<div class="set-row"><div class="set-rt"><b>افحص البيانات دلوقتي</b><small id="healthStat">لسه ما اتفحصش في الجلسة دي.</small></div><div class="set-rc"><button class="sec" id="healthBtn">افحص دلوقتي</button></div></div>');
 /* مدخل واحد للسجل: صف bLog في الهيكل بقى السجل المرجعي الموحد (تدقيق + تاريخ التعديلات القديم) */
 var bl=document.getElementById('bLog');
 if(bl){bl.textContent='افتح السجل المرجعي';
  var row=bl.closest('.set-row');
  if(row){var bt=row.querySelector('.set-rt b'),bs=row.querySelector('.set-rt small');
   if(bt)bt.textContent='السجل المرجعي';
   if(bs)bs.textContent='مين عدّل أو حذف إيه ومتى، وقبل التعديل وبعده وسبب العمليات الحساسة. للمدير بس.'}}
 card('ab','setCardUpdate','التحديثات','افحص التحديث ونزّله وثبّته من جوه البرنامج بعد نسخة احتياطية — مفيش تحديث صامت.',
  '<div class="set-row"><div class="set-rt"><b>فحص التحديثات</b><small id="updStat">إصدارك الحالي '+APPV+'.</small></div><div class="set-rc"><button class="sec" id="updBtn">افحص التحديث</button></div></div>');
 var hc=document.getElementById('setCardHealth'),dc=document.querySelector('[data-sp="da"] .dataCard');if(hc&&dc){var hr=hc.querySelector('.set-row');if(hr)dc.appendChild(hr);hc.remove()}
 var hb=document.getElementById('healthBtn');
 if(hb)hb.onclick=function(){var r=showHealth(false);var st=document.getElementById('healthStat');
  if(st)st.textContent=r.issues.length?('آخر فحص: '+r.blockers.length+' مانع و'+r.warnings.length+' تنبيه.'):'آخر فحص: مفيش مشاكل.'};
 var ub=document.getElementById('updBtn');if(ub)ub.onclick=function(){if(!isMgr()){deny();return}ub.disabled=true;checkUpdate(true).then(function(){ub.disabled=false})};
})();
/* ===== v32: calculator in amount fields ===== */
var AMT='#fAmt,#qtAmt,#naAmt,.qa',calcTip=document.createElement('div');calcTip.id='calcTip';calcTip.className='np';document.documentElement.appendChild(calcTip);
function calcShow(el){if(!el||!isExpr(el.value)){calcTip.style.display='none';return}var r=calcVal(el.value),b=el.getBoundingClientRect();
 calcTip.className='np'+(isNaN(r)?' bad':'');calcTip.innerHTML=isNaN(r)?'العملية لسه مش كاملة':'= <b>'+fmt(r)+'</b>';calcTip.style.display='block';
 calcTip.style.top=(b.bottom+4)+'px';calcTip.style.left=Math.max(8,Math.min(innerWidth-calcTip.offsetWidth-8,b.left))+'px'}
document.addEventListener('input',function(e){if(e.target.matches&&e.target.matches(AMT))calcShow(e.target)},true);
document.addEventListener('focusin',function(e){if(e.target.matches&&e.target.matches(AMT))calcShow(e.target)},true);
document.addEventListener('focusout',function(e){var el=e.target;if(!(el.matches&&el.matches(AMT)))return;calcTip.style.display='none';
 if(isExpr(el.value)){var r=calcVal(el.value);if(!isNaN(r)){el.value=String(r);el.dataset.expr='1';if(el.classList.contains('qa'))qSum()}}},true);
window.addEventListener('scroll',function(){calcTip.style.display='none'},true);

/* ===== v32: edit account name / type ===== */
/* ===== v30: add account dialog / quick entry / settings tabs / exit backup ===== */
function openAddAcc(kind){if(guardMutate())return;if(!can('acc')){deny();return}kind=kind==='oth'?'oth':'sup';var dir=1;
 dlg('إضافة حساب جديد','<label>نوع الحساب</label><div class="seg" id="naKind"><button data-k="sup">مورد</button><button data-k="oth">مورد أخرى (تحت التصريف / مستلزمات)</button></div>'+
  '<label>الاسم</label><input id="naName" placeholder="اسم المورد أو الحساب">'+
  '<label>رصيد سابق (اختياري)</label><input class="en" id="naAmt" inputmode="decimal" placeholder="سيبه فاضي لو مفيش حساب قديم">'+
  '<div class="seg" id="naDir"><button data-d="1">عليّا له (فلوس هدفعها)</button><button data-d="-1">ليّا عنده (رصيد لصالحي)</button></div>'+
  '<div id="naTermW"><label>مدة السداد (الفواتير تتدفع بعد)</label>'+termFields('naTerm',1,'w')+'<label>حد تنبيه المديونية (اختياري)</label><input class="en" id="naLimit" inputmode="decimal" placeholder="سيبه فاضي لو مفيش تنبيه"></div>'+
  '<label class="chk" style="margin-top:10px"><input type="checkbox" id="naRcpt"> رقم الإيصال في الدفع (خانة اختيارية تظهر عند تسجيل دفع للحساب ده)</label>'+
  '<div id="naErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
  [['إلغاء'],['إضافة','',function(){var ne=document.getElementById('naName'),n=ne.value.trim(),er=document.getElementById('naErr');
   if(!n){er.textContent='اكتب الاسم الأول';ne.focus();return false}
   if(n.length>200){er.textContent='اسم الحساب لازم يكون 200 حرف أو أقل';ne.focus();return false}
   if(db.accounts.some(function(a){return a.name.trim()===n})){er.textContent='الاسم ده موجود قبل كده';ne.focus();return false}
   var av=document.getElementById('naAmt'),v=av.value.trim()?calcVal(av.value):0;if(isNaN(v)){er.textContent='اكتب مبلغ رصيد واضح (مثلاً 12.50) أو سيبه فاضي';av.focus();return false}v=Math.abs(v)*dir;
   var tr=kind==='sup'?termRead('naTerm'):null;if(kind==='sup'&&!tr){er.textContent='اكتب مدة السداد: رقم من 1 لـ 365 يوم، أو من 1 لـ 52 أسبوع';document.getElementById('naTermN').focus();return false}
   var lv=document.getElementById('naLimit').value.trim(),lim=lv?calcVal(lv):0;if(kind==='sup'&&lv&&!(lim>0)){er.textContent='حد تنبيه المديونية لازم يكون رقم أكبر من صفر، أو سيبه فاضي';document.getElementById('naLimit').focus();return false}
   var rcpt=document.getElementById('naRcpt').checked;
   dclose();createAcc(n,v,kind,tr,kind==='sup'?lim:0,rcpt);toast('تمت الإضافة، سجّل أول فاتورة من الخانة اللي تحت')}]]);
 var sync=function(){dlgEl.querySelectorAll('#naKind [data-k]').forEach(function(b){b.classList.toggle('on',b.dataset.k===kind)});dlgEl.querySelectorAll('#naDir [data-d]').forEach(function(b){b.classList.toggle('on',+b.dataset.d===dir)});document.getElementById('naTermW').style.display=kind==='sup'?'':'none'};
 dlgEl.querySelector('#naKind').onclick=function(e){var b=e.target.closest('[data-k]');if(b){kind=b.dataset.k;sync()}};
 dlgEl.querySelector('#naDir').onclick=function(e){var b=e.target.closest('[data-d]');if(b){dir=+b.dataset.d;sync()}};
 document.getElementById('naTermU').onchange=function(){termHint('naTerm')};termHint('naTerm');sync()}
function openQuickTx(type,preFill){if(guardMutate())return;
 if(!can('tx')){deny();return}
 if(!({inv:1,ret:1,pay:1})[type])type='inv';
 if(!db.accounts.length){openAddAcc('sup');return}
 var cur=acc(),pre=(preFill&&preFill.acc)||(cur?cur.id:''),inv=type==='inv',ret=type==='ret';
 var opt=function(l){return l.slice().sort(function(x,y){return x.name.localeCompare(y.name,'ar')}).map(function(a){return '<option value="'+a.id+'"'+(a.id===pre?' selected':'')+'>'+esc(a.name)+'</option>'}).join('')};
 var S=sups(),O=oths(),td=entryDate(type,cur);
 dlg(inv?'تسجيل فاتورة جديدة':ret?'تسجيل مرتجع جديد':'تسجيل دفع جديد','<label>الحساب</label><select id="qtAcc"><option value="">اختار المورد...</option>'+(S.length?'<optgroup label="الموردين">'+opt(S)+'</optgroup>':'')+(O.length?'<optgroup label="موردين أخرى">'+opt(O)+'</optgroup>':'')+'</select>'+
  '<div class="qtg"><div><label>التاريخ <small class="wd">'+dayName(td)+'</small></label><input class="en dt" id="qtDate" inputmode="numeric" maxlength="10" value="'+td+'"></div>'+
  ((inv||ret)?'<div><label>رقم الفاتورة</label><input id="qtNo"></div>':'<div id="qtRcptW" style="display:none"><label>رقم الإيصال (اختياري)</label><input id="qtRcpt"></div>')+
  '<div><label>المبلغ</label><input class="en" id="qtAmt" inputmode="decimal" placeholder="0.00"></div></div>'+
  ((inv||ret)?'':'<div class="qtg"><div><label>طريقة الدفع</label><select id="qtPm"><option value="">كاش</option><option value="trf">تحويل</option></select></div></div>')+
  '<label>'+(ret?'ملاحظة (إجبارية)':'ملاحظة (اختياري)')+'</label><input id="qtNote">'+
  '<div id="qtErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
  [['إلغاء'],['حفظ','',function(){
   var g=function(k){return document.getElementById('qt'+k)},er=function(m,f){g('Err').textContent=m;if(f)f.focus();return false};
   var a=db.accounts.find(function(x){return x.id===g('Acc').value}),amt=r2(calcVal(g('Amt').value)),date=parseDate(g('Date').value),no=g('No')?g('No').value.trim():'',note=g('Note').value.trim();
   if(!a)return er('اختار الحساب الأول',g('Acc'));
   if(!(amt>0))return er('اكتب مبلغ أكبر من صفر',g('Amt'));
   if(!date)return er('اكتب التاريخ',g('Date'));
   if(!okDate(date))return er('اكتب التاريخ بالشكل ده: 2026-11-23',g('Date'));if(date>today())return er(FUTURE_DATE,g('Date'));
   if(inv&&!no)return er('اكتب رقم الفاتورة',g('No'));
   if(ret){var rne3=retNoErr(a,no,null);
    if(rne3){markReq(g('No'));return er(rne3,g('No'))}clearReq(g('No'))}
   if(ret&&!note){markReq(g('Note'));return er('ملاحظة المرتجع إجبارية، اكتبها الأول',g('Note'))}
   clearReq(g('Note'));
   var pm=type==='pay'&&g('Pm')?g('Pm').value:'',chq='',rcpt=type==='pay'&&a.payRcpt&&g('Rcpt')?g('Rcpt').value.trim():'';
   if(!guardTx(a,{type:type,date:date}))return false;
   var commit=function(){lg('إضافة',a.name,fmtTx({type:type,no:no,amount:amt,date:date}));
    var nt={id:uid(),ts:Date.now(),type:type,no:no,date:date,amount:amt,note:note};if(pm)nt.pm=pm;if(chq)nt.chq=chq;if(rcpt)nt.rcpt=rcpt;
    a.tx.push(nt);
    audit('إضافة '+NAME[type],a,nt,null,txSnap(nt),'',false);
    save();render();toast('تم حفظ '+NAME[type]+' في حساب '+a.name)};
   var fill={acc:a.id,date:date,amt:g('Amt').value,no:no,note:note,pm:type==='pay'&&g('Pm')?g('Pm').value:'',rcpt:rcpt};
   var go=function(){if(ret)confirmRet(a,[{no:no,amt:amt,note:note}],date,commit,function(){openQuickTx(type,fill)});else commit()};
   var W=entryWarns(a,type,amt,date,no,null);if(W.length){askW(W,go);return}go()}]]);
 var aE=document.getElementById('qtAcc'),rcSync=function(){var a2=db.accounts.find(function(x){return x.id===aE.value}),rw=document.getElementById('qtRcptW');if(rw)rw.style.display=(type==='pay'&&a2&&a2.payRcpt)?'':'none'};
 var qtFirst=function(){if(inv||ret)return document.getElementById('qtNo');var rw=document.getElementById('qtRcptW');return rw&&rw.style.display!=='none'?document.getElementById('qtRcpt'):document.getElementById('qtAmt')};
 if(aE)aE.onchange=function(){var a2=db.accounts.find(function(x){return x.id===aE.value}),d2=document.getElementById('qtDate');if(d2){d2.value=entryDate(type,a2);wdUpd(d2)}rcSync();if(a2){var ff=qtFirst();if(ff)ff.focus()}};rcSync();
 var dE=document.getElementById('qtDate');
 dE.oninput=function(){wdUpd(dE)};dE.onblur=function(){var v=parseDate(dE.value);if(okDate(v)){dE.value=v;wdUpd(dE)}};
 var qtFlow=(inv||ret)?['qtDate','qtNo','qtAmt']:['qtDate','qtRcpt','qtAmt'];
 qtFlow.forEach(function(k,i){var el=document.getElementById(k);if(!el)return;el.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.ctrlKey){e.preventDefault();e.stopPropagation();var nx=null;for(var j=i+1;j<qtFlow.length;j++){var c=document.getElementById(qtFlow[j]);if(c&&c.offsetParent){nx=c;break}}document.getElementById(nx?nx.id:'qtNote').focus()}})});
 if(preFill){var pf=function(id,v){var e=document.getElementById(id);if(e&&v!=null)e.value=v};
  pf('qtDate',preFill.date);pf('qtAmt',preFill.amt);pf('qtNo',preFill.no);pf('qtNote',preFill.note);pf('qtPm',preFill.pm);pf('qtRcpt',preFill.rcpt);rcSync();
  var d3=document.getElementById('qtDate');if(d3)wdUpd(d3)}
 var dlgIn=document.getElementById('dlg');if(dlgIn)dlgIn.oninput=function(e){if(e.target.classList&&e.target.classList.contains('reqErr')&&e.target.value.trim())clearReq(e.target)};
 clearTimeout(_focusEntryT);if(pre){var ff2=qtFirst();if(ff2)ff2.focus()}else document.getElementById('qtAcc').focus()}

document.getElementById('helpBtn').onclick=function(e){e.stopPropagation();showHelp()};

document.addEventListener('click',function(e){document.querySelectorAll('.dd.open').forEach(function(d){if(!d.contains(e.target))menuSet(d,false)})});
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;document.querySelectorAll('.dd.open').forEach(function(d){menuSet(d,false);d.querySelector('[data-ddt]').focus({preventScroll:true})})});

/* ---- إعدادات مودرن: 8 تبويبات، بحث سريع، شريط حفظ، منطقة خطر مقفولة ---- */
var _setSnap=null,_setDirty=false,_dzOpen=false,_dzTry=0,_dzLock=0;
function setVals(){var cfg=workCfg();return{pname:db.pname||'',dayStart:cfg.dayStart,dayEntryCheck:cfg.dayEntryCheck,idle:String(idleMin),elev:String(elevMin())}}
function setSnapshot(){_setSnap=setVals();_setDirty=false;_logoStage=undefined;logoPreview();brandUpd();var bar=document.getElementById('setSaveBar');if(bar)bar.hidden=true;
 var ds=document.getElementById('setDayStart'),dc=document.getElementById('setDayEntryCheck');
 if(ds)ds.value=_setSnap.dayStart;if(dc)dc.value=_setSnap.dayEntryCheck;wdDescUpd(_setSnap.dayStart,_setSnap.dayEntryCheck);
 var pn2=document.getElementById('pname');if(pn2)pn2.value=_setSnap.pname}
function setDirty(){if(!_setSnap)_setSnap=setVals();_setDirty=true;var bar=document.getElementById('setSaveBar');if(bar)bar.hidden=false}
function setApplyVals(v,persist){
 db.pname=v.pname;var pn2=document.getElementById('pname');if(pn2)pn2.value=v.pname;
 if(persist&&_logoStage!==undefined){if(_logoStage)db.logo=_logoStage;else delete db.logo}
 _logoStage=undefined;brandUpd();logoPreview();
 idleMin=parseInt(v.idle,10)||0;idleReset();
 var idl2=document.getElementById('idleSel');if(idl2)idl2.value=v.idle;
 var elv2=document.getElementById('elevSel');if(elv2)elv2.value=v.elev;
 var ds=document.getElementById('setDayStart'),dc=document.getElementById('setDayEntryCheck');
 if(ds)ds.value=v.dayStart;if(dc)dc.value=v.dayEntryCheck;wdDescUpd(v.dayStart,v.dayEntryCheck);
 if(persist){
  db.settings={dayStart:Dates.validClock(v.dayStart,'02:00'),dayEntryCheck:Dates.validClock(v.dayEntryCheck,'00:00')};
  try{localStorage.setItem(IK,String(idleMin));localStorage.setItem('ledger-elev-min',v.elev)}catch(e){}
  save();render()}}
function setSave(){if(guardMutate())return;
 if(ROLE==='emp'&&!ELEV){deny();setRevert();return}
 var ds=document.getElementById('setDayStart'),dc=document.getElementById('setDayEntryCheck');
 var v={pname:(document.getElementById('pname').value||'').trim(),
  dayStart:Dates.validClock(ds&&ds.value,'02:00'),dayEntryCheck:Dates.validClock(dc&&dc.value,'00:00'),
  idle:String(idleMin),elev:document.getElementById('elevSel').value};
 setApplyVals(v,true);_setSnap=setVals();_setDirty=false;
 var bar=document.getElementById('setSaveBar');if(bar)bar.hidden=true;toast('اتحفظت الإعدادات')}
function setRevert(){if(_setSnap)setApplyVals(_setSnap,false);_setDirty=false;
 var bar=document.getElementById('setSaveBar');if(bar)bar.hidden=true}
function dzLock(){_dzOpen=false;var l=document.getElementById('dzLock'),b=document.getElementById('dzBody'),pw=document.getElementById('dzPw');
 if(l)l.hidden=false;if(b)b.hidden=true;if(pw)pw.value='';
 var emp=ROLE==='emp'&&!ELEV,txt=document.getElementById('dzLockTxt'),btn=document.getElementById('dzOpen');
 if(txt)txt.textContent=emp?'منطقة الخطر للمدير بس، والموظف ما يقدرش يفتحها.':'اكتب كلمة سر المدير عشان تفتح إجراءات منطقة الخطر.';
 if(pw)pw.disabled=emp;if(btn)btn.disabled=emp}
function onSettingsClosed(){if(_setDirty)setRevert();dzLock();
 var q=document.getElementById('setSearch'),r=document.getElementById('setSearchRes');
 if(q)q.value='';if(r)r.hidden=true}
function setTab(k){
 if(['ac','sy','da','dz'].indexOf(k)>-1&&!isMgr()){deny();k='ap'}
 if(k!=='dz')dzLock();
 sp.querySelectorAll('[data-st]').forEach(function(x){x.classList.toggle('on',x.dataset.st===k);if(x.dataset.st===k&&x.scrollIntoView)x.scrollIntoView({block:'nearest',inline:'nearest'})});
 sp.querySelectorAll('.spg').forEach(function(q){q.classList.toggle('on',q.dataset.sp===k)});
 if(k==='dz')dzLock();
 var pg=sp.querySelector('.spg.on');if(pg)pg.scrollTop=0;if(typeof navObserve==='function')navObserve()}
sp.addEventListener('click',function(e){
 var b=e.target.closest('[data-st]');if(b){setTab(b.dataset.st);return}
 var ab=e.target.closest('[data-ab]');if(ab){sp.style.display='none';
  if(ab.dataset.ab==='guide'){db.sel=null;htab='guide';render();window.scrollTo(0,0)}
  else if(ab.dataset.ab==='new')showNew();else showKeys();return}});
document.getElementById('setClose').onclick=function(){sp.style.display='none'};
document.getElementById('setSave').onclick=setSave;
document.getElementById('setRevert').onclick=function(){setRevert();toast('رجعت الإعدادات لآخر محفوظ')};
['setDayStart','setDayEntryCheck'].forEach(function(id){var el=document.getElementById(id);if(el){el.onchange=el.oninput=function(){setDirty();var ds=document.getElementById('setDayStart'),dc=document.getElementById('setDayEntryCheck');wdDescUpd(ds&&ds.value,dc&&dc.value)}}});
document.getElementById('dzOpen').onclick=function(){
 if(ROLE==='emp'&&!ELEV)return;
 var pw=document.getElementById('dzPw'),er=document.getElementById('dzErr');
 if(Date.now()<_dzLock){er.textContent='محاولات غلط كتير. استنى '+Math.ceil((_dzLock-Date.now())/1000)+' ثانية';return}
 if(!pw.value){er.textContent='اكتب كلمة سر المدير';pw.focus();return}
 credTry(pw.value,credList()).then(function(hit){
  if(hit){_dzTry=0;_dzOpen=true;er.textContent='';pw.value='';
   document.getElementById('dzLock').hidden=true;document.getElementById('dzBody').hidden=false;
   lg('فتح منطقة الخطر',curU(),'')}
  else{_dzTry++;if(_dzTry>=5){_dzTry=0;_dzLock=Date.now()+30000}er.textContent='كلمة السر غلط'}
 }).catch(function(){er.textContent='تعذر التحقق'})};
document.getElementById('dzPw').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();document.getElementById('dzOpen').click()}});
/* تصفير كل البيانات: الموردين والحسابات بإعداداتهم وإعدادات البرنامج
   والمستخدمين يفضلوا، وكل الحركات والأرصدة والسجلات تتمسح بلا استثناء.
   علامة epoch في البيانات وعملية reset في المزامنة تمنع أي جهاز قديم
   إنه يرجّع الممسوح، والنسخ المحلية بتتطهر هنا وآثار Drive في المحرك. */
function purgeLocalBackups(){
 try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);
  if(k&&/^ledger-(bk|before)-/.test(k))localStorage.removeItem(k)}
  localStorage.removeItem('ledger-lastbackup');
  localStorage.removeItem('ledger-bk-auto-day')}catch(e){}
 var jobs=[idbKeys().then(function(keys){
  return Promise.all(keys.filter(function(k){return /^ledger-(bk|before)-/.test(String(k))})
   .map(function(k){return idbDel(k).catch(function(){})}))}).catch(function(){})];
 if(window.pharmacyBackup&&window.pharmacyBackup.purge)
  jobs.push(window.pharmacyBackup.purge().catch(function(){}));
 return Promise.all(jobs)}
function resetAllData(){if(guardMutate())return false;
 var epoch={id:'ep-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),at:Date.now()};
 var wiped=window.PharmacyOps&&window.PharmacyOps.wipeDoc
  ?window.PharmacyOps.wipeDoc(db,epoch)
  :(function(){var o=JSON.parse(JSON.stringify(db));
    o.accounts.forEach(function(a){a.tx=[]});
    o.trash=[];o.log=[];o.audit=[];o.dayCloses=[];o.archive=[];o.del=[];o.snooze={};o.picks={};o.reviews=[];
    o.epoch=epoch;return o})();
 db=cleanDb(wiped);db.workday={day:Dates.workday(new Date(),workCfg().dayStart),startedAt:Date.now()};db.sel=null;editId=null;htab='home';
 clearTimeout(bt);
 if(!save()){notify('تعذر حفظ التصفير على الجهاز. ما اتنفذش حاجة بره الجهاز ده.');return false}
 purgeLocalBackups();
 dzLock();sp.style.display='none';
 render();window.scrollTo(0,0);
 toast('اتصفّرت كل البيانات. الموردين والحسابات موجودين، ابدأ ضيف من جديد.');
 return true}
document.getElementById('dzReset').onclick=function(){
 if(!isMgr()||!_dzOpen){deny();return}
 var txN=0,bal=0;db.accounts.forEach(function(a){txN+=a.tx.length;bal+=totals(a).b});
 dlg('تصفير كل البيانات',
  '<div style="line-height:1.9">'+
  '<p style="margin:0 0 8px;color:var(--red);font-weight:700">دي خطوة نهائية ومفيهاش تراجع.</p>'+
  '<p style="margin:0 0 8px">هيتمسح بلا استثناء: كل الفواتير والمرتجعات والدفعات والأرصدة السابقة، وسلة المحذوفات، وأرشيف السنين، وتقفيلات الأيام، وسجل التدقيق وسجل التعديلات، والنسخ الاحتياطية المحلية على الجهاز ده. والجهاز التاني لما يزامن هيتصفّر هو كمان ومش هيرجّع حاجة.</p>'+
  '<p style="margin:0 0 8px">هيفضل زي ما هو: الموردين وموردين أخرى بإعداداتهم، وإعدادات البرنامج، والمستخدمين وكلمات السر.</p>'+
  '<p style="margin:0 0 12px">اللي هيتمسح دلوقتي: <b class="num">'+txN+'</b> حركة، وإجمالي أرصدة <b class="num">'+fmt(bal)+'</b>.</p>'+
  '<label>اكتب كلمة «تصفير» للتأكيد</label><input id="dzResetWord" autocomplete="off">'+
  '<label>كلمة سر المدير</label><input id="dzResetPw" type="password" autocomplete="current-password">'+
  '<div id="dzResetErr" class="set-err"></div></div>',
  [['إلغاء'],['تصفير كل البيانات','dng',function(){
    var w=document.getElementById('dzResetWord'),pw=document.getElementById('dzResetPw'),
        er=document.getElementById('dzResetErr');
    if(!w||w.value.trim()!=='تصفير'){if(er)er.textContent='اكتب كلمة «تصفير» بالظبط عشان تكمل';if(w)w.focus();return false}
    if(!pw||!pw.value){if(er)er.textContent='اكتب كلمة سر المدير';if(pw)pw.focus();return false}
    credTry(pw.value,credList()).then(function(hit){
     if(!hit){if(er)er.textContent='كلمة السر غلط';return}
     dclose();resetAllData();
    }).catch(function(){if(er)er.textContent='تعذر التحقق'});
    return false;
  }]],true);
};
/* بحث سريع في الإعدادات: يوصل لأي إعداد ويبرزه */
/* فهرس بحث الإعدادات: [الاسم، التبويب، العنصر، كلمات البحث، للمدير بس؟]
   كل نتيجة لازم تفتح لوحتها فعلًا وتبرز عنصر باين؛ والموظف ما بيشوفش
   بنود المدير حتى لو تبويبها مفتوح له (اسم/لوجو/يوم شغل/تحديث). */
var SET_INDEX=[
 ['اسم الصيدلية','ph','#setCardName','اسم صيدليه عنوان',1],['لوجو الصيدلية','ph','#setCardLogo','لوجو صوره طباعه شعار',1],
 ['آخر وقت لتقفيل اليوم','ph','#setCardWorkday','يوم شغل تقفيل فجر منع اجباري',1],['وقت فحص إدخال اليوم','ph','#setCardWorkday','فحص ادخال اشعار نقص فواتير مدفوعات',1],
 ['العرض','ap','#setCardSize','عرض تلقائي يدوي حجم تكبير تصغير زوم'],['دقة الشاشة','ap','#setCardResolution','دقه رزليوشن شاشه تلقائي من غير تغيير 1920 تبديل'],['وضع المظهر','ap','#setCardTheme','مظهر فاتح داكن ليلي نهاري'],['ثيمات الألوان التدرجية','ap','#paletteGallery','ثيم الوان تدرجي بنفسجي كحلي عنابي بترولي زمردي غروب فحمي ملكي توتي صيدلي'],
  ['تغيير بيانات الدخول','ac','#chgAuth','كلمه سر مدير دخول',1],['اسم مدير الحسابات','ac','#mgrNameBtn','اسم مدير شاشه دخول',1],
 ['الموظفين والصلاحيات','ac','#empBtn','موظفين صلاحيات اضافه حذف',1],['قفل تلقائي','ac','#idleSel','قفل تلقائي امان',1],
 ['مدة دخول المدير المؤقت','ac','#elevSel','مدير مؤقت موظف مده',1],
 ['مزامنة Google Drive','sy','#syTitle','مزامنه جوجل درايف اتصال',1],['المزامنة التلقائية','sy','#syOn','مزامنه تلقائيه',1],
 ['مزامنة الآن','sy','#syNow','مزامنه الان دلوقتي',1],['قطع اتصال المزامنة','sy','#syOff','قطع اتصال مزامنه فصل',1],
 ['حفظ نسخة احتياطية','sy','#exp','نسخه احتياطيه حفظ',1],['النسخ التلقائي','sy','#bkStat','نسخ تلقائي فولدر',1],
 ['السجل المرجعي (التدقيق والتعديلات)','da','#bLog','سجل تدقيق تعديلات سبب مرجعي',1],
 ['فحص صحة البيانات','da','#healthBtn','صحه فحص تنبيهات حل مشكله',1],
 ['استيراد موردين من Excel','da','#impSup','استيراد اكسل موردين',1],
 ['أرشيف السنين','da','#archB','ارشيف سنين',1],
 ['مقاس الورق','ph','#setCardPaper','طباعه ورق a4 a5 حراريه كشف حساب'],
 ['فحص التحديثات','ab','#updBtn','تحديث اصدار جديد',1],
 ['دليل الاستخدام','ab','[data-ab="guide"]','دليل شرح استخدام'],
 ['إيه الجديد','ab','[data-ab="new"]','ايه الجديد اصدار تغييرات'],
 ['اختصارات الكيبورد','ab','[data-ab="keys"]','اختصارات كيبورد'],
 ['حول البرنامج','ab','#setCardUpdate','اصدار حول البرنامج'],
 ['استرجاع نسخة احتياطية','dz','#dzLock','استرجاع نسخه خطر',1],
 ['استرجاع من النسخ المحفوظة','dz','#bkList','استرجاع نسخ محفوظه قائمه تلقائيه',1],
 ['سلة المحذوفات','dz','#dzLock','سله محذوفات استرجاع حذف',1],
 ['إقفال سنة','dz','#dzLock','اقفال سنه ترحيل',1],
 ['تصفير كل البيانات','dz','#dzLock','تصفير مسح كل البيانات بدايه جديده سنه جديده',1]];
(function(){
 var q=document.getElementById('setSearch'),res=document.getElementById('setSearchRes');if(!q||!res)return;
 var norm=function(t){return String(t||'').toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')};
 q.addEventListener('input',function(){
  var v=norm(q.value.trim());
  if(!v){res.hidden=true;res.innerHTML='';return}
  var hits=SET_INDEX.filter(function(x){
   if(!isMgr()&&(x[4]||['ac','sy','da','dz'].indexOf(x[1])>-1))return false;
   return norm(x[0]+' '+x[3]).indexOf(v)>-1}).slice(0,8);
  res.innerHTML=hits.length?hits.map(function(x,i){return '<button type="button" data-setgo="'+i+'">'+esc(x[0])+'</button>'}).join('')
   :'<div class="set-note" style="padding:10px">مفيش إعداد بالاسم ده</div>';
  res.hidden=false;
  res.querySelectorAll('[data-setgo]').forEach(function(b){b.onclick=function(){
   var x=hits[+b.dataset.setgo];res.hidden=true;q.value='';
   var abm=/data-ab="(\w+)"/.exec(x[2]);
   if(abm){sp.style.display='none';
    if(abm[1]==='guide'){db.sel=null;htab='guide';render();window.scrollTo(0,0)}
    else if(abm[1]==='new')showNew();else showKeys();return}
   setTab(x[1]);
   setTimeout(function(){var el=sp.querySelector(x[2])||document.querySelector(x[2]);
    /* عنصر مخفي دلوقتي (زي «مزامنة الآن» من غير اتصال): نبرز صفه الباين بدل ما النتيجة تبقى ميتة */
    if(el&&(!el.offsetParent&&getComputedStyle(el).display==='none'))
     el=el.closest('.set-row,.settings-card')||el;
    if(el){el.scrollIntoView({block:'center'});el.classList.add('set-flash');
     setTimeout(function(){el.classList.remove('set-flash')},1600)}},60)}})});
 q.addEventListener('keydown',function(e){if(e.key==='Escape'){res.hidden=true;q.value=''}});
})();


function bkDays(){var ts=0;try{ts=parseInt(localStorage.getItem('ledger-lastbackup'),10)||0}catch(e){}return ts?Math.floor((Date.now()-ts)/864e5):-1}
function needBk(){var d=bkDays();return db.accounts.length>0&&(d<0||d>=3)}
function bkNow(done){var json=JSON.stringify(db),fin=function(){bkMark();lg('حفظ نسخة','','قبل الخروج');save();flushSave();done()};
 if(window.pharmacyBackup){window.pharmacyBackup.save(json).then(function(r){if(r&&r.ok)fin();else notify('تعذر حفظ النسخة. جرّب من الإعدادات ← النسخ الاحتياطي')}).catch(function(){notify('تعذر حفظ النسخة. جرّب من الإعدادات ← النسخ الاحتياطي')})}
 else{dl(json,'application/json','ledger-backup-'+today()+'.json');setTimeout(fin,400)}}
function askExit(go){
 if(!window.pharmacyBackup){ask('تسجيل الخروج من البرنامج؟',go,'خروج','sec');return}
 if(!needBk()){go();return}var d=bkDays();
 dlg('نسخة احتياطية قبل الخروج',(d<0?'لسه ما اتعملتش أي نسخة احتياطية لبياناتك.':'آخر نسخة احتياطية اتعملت من <span class="num">'+d+'</span> يوم.')+'<br>تحب تحفظ نسخة دلوقتي قبل ما تخرج؟',
  [['إلغاء'],['خروج بدون حفظ','sec',go],['حفظ نسخة والخروج','',function(){bkNow(go)}]])}
var exitOk=false;
window.addEventListener('beforeunload',function(e){if(exitOk||!window.pharmacyDB||document.body.classList.contains('locked')||!needBk())return;
 e.preventDefault();e.returnValue=false;setTimeout(function(){askExit(function(){exitOk=true;flushSave();window.close()})},0)});

/* ===== v33 ===== */
function termU(a){return Accounts.termU(a)}
function termN(a){return Accounts.termN(a)}
function plr(n,one,two,few,many){return n===1?one:n===2?two:(n>=3&&n<=10)?n+' '+few:n+' '+many}
function termTxt(a){var n=termN(a);return termU(a)==='d'?plr(n,'يوم','يومين','أيام','يومًا'):plr(n,'أسبوع','أسبوعين','أسابيع','أسبوعًا')}
function setTerm(a,n,u){delete a.term;delete a.tu;n=parseInt(n,10);if(!(n>=1))n=1;if(u==='d'){a.tu='d';a.term=Math.min(n,365)}else if(n>1)a.term=Math.min(n,52)}
function termFields(id,n,u){return '<div class="row" style="margin:0"><input class="en" id="'+id+'N" inputmode="numeric" maxlength="3" value="'+n+'" style="flex:1"><select id="'+id+'U" style="flex:1"><option value="d"'+(u==='d'?' selected':'')+'>يوم</option><option value="w"'+(u==='w'?' selected':'')+'>أسبوع</option></select></div><div class="ainfo" id="'+id+'H"></div>'}
function termHint(id){var u=document.getElementById(id+'U'),h=document.getElementById(id+'H');if(u&&h)h.textContent=u.value==='d'?'ميعاد دفع كل فاتورة = تاريخها + عدد الأيام ده.':'الفواتير بتتجمّع كل أسبوع (من الجمعة للخميس)، وميعاد دفعها بعد عدد الأسابيع ده.'}
function termRead(id){var n=parseInt(dig(document.getElementById(id+'N').value),10),u=document.getElementById(id+'U').value,mx=u==='d'?365:52;return(n>=1&&n<=mx)?{n:n,u:u}:null}
var PMN={chq:'شيك (قديم)',trf:'تحويل'};
function pmSync(){var p=document.getElementById('fPmW');if(!p)return;p.style.display=ftype==='pay'?'':'none'}
function pmTxt(q){return q.pm?' <small>('+PMN[q.pm]+(q.chq?' بتاريخ '+esc(q.chq):'')+')</small>':''}
function accInfoH(a){var p=[];if(a.phone)p.push('تليفون: <span class="num">'+esc(a.phone)+'</span>');if(a.rep)p.push('المندوب: '+esc(a.rep));if(!isO(a)&&(a.tu==='d'||a.term>1))p.push('السداد بعد '+termTxt(a));
 return (p.length||a.memo)?'<div class="ainfo">'+p.join(' · ')+(a.memo?'<div class="amemo">'+esc(a.memo)+'</div>':'')+'</div>':''}
function waNum(p){var n=dig(p).replace(/\D/g,'');if(/^0\d{10}$/.test(n))n='2'+n;return n}
function waSend(){if(!can('exp')||!acc()||tab!=='st'){deny();return}var a=acc();if(!a.phone)return;var n=waNum(a.phone);if(n.length<10){notify('رقم التليفون مش مكتمل. عدّله من «بيانات الحساب»');return}window.open('https://wa.me/'+n+'?text='+encodeURIComponent(waText(a)),'_blank');lg('إرسال واتساب',a.name,'كشف حساب');save()}
function toastUndo(m,fn){if(_localProblem&&_dirty)return;document.querySelectorAll('.toast').forEach(function(x){x.remove()});var t=document.createElement('div');t.className='np toast';t.innerHTML=esc(m)+'<button class="sec" style="padding:4px 12px">تراجع</button>';t.querySelector('button').onclick=function(){t.remove();fn()};document.body.appendChild(t);setTimeout(function(){t.remove()},7000)}
function undoTx(aid,old){if(guardMutate())return;if(!can('edit'))return;var a=db.accounts.find(function(x){return x.id===aid}),t=a&&a.tx.find(function(x){return x.id===old.id});if(!t){notify('الحركة مش موجودة');return}
 if(!guardOldNew(a,t,old))return;
 var before=txSnap(t);
 lg('تراجع عن تعديل',a.name,fmtTx(t)+'  ←  '+fmtTx(old));Object.keys(t).forEach(function(k){delete t[k]});Object.assign(t,old);
 audit('تراجع عن تعديل',a,t,before,txSnap(t),'',false);
 editId=null;save();render();toast('رجعت الحركة زي ما كانت')}
function editAcc(){if(guardMutate())return;var a=acc();if(!a)return;if(!can('acc')){deny();return}var kind=isO(a)?'oth':'sup',k0=kind,old={name:a.name,kind:a.kind,phone:a.phone,rep:a.rep,memo:a.memo,term:a.term,tu:a.tu,invToday:a.invToday,debtLimit:a.debtLimit,payRcpt:a.payRcpt};
 dlg('بيانات الحساب','<label>الاسم</label><input id="eaName" value="'+esc(a.name)+'">'+
  '<label>نوع الحساب</label><div class="seg" id="eaKind"><button data-k="sup">مورد</button><button data-k="oth">مورد أخرى (تحت التصريف / مستلزمات)</button></div><div id="eaNote" style="color:var(--mute);font-size:13px;line-height:1.7"></div>'+
  '<div class="qtg" style="grid-template-columns:1fr 1fr"><div><label>رقم التليفون / واتساب</label><input class="en" id="eaPhone" inputmode="tel" value="'+esc(a.phone||'')+'" placeholder="01xxxxxxxxx"></div><div><label>اسم المندوب</label><input id="eaRep" value="'+esc(a.rep||'')+'"></div></div>'+
  '<div id="eaTermW"><label>مدة السداد (الفواتير تتدفع بعد)</label>'+termFields('eaTerm',termN(a),termU(a))+'<label class="chk" style="margin-top:10px"><input type="checkbox" id="eaInvToday"'+(a.invToday?' checked':'')+'> فواتيرها بتاريخ اليوم</label><label>حد تنبيه المديونية (اختياري)</label><input class="en" id="eaLimit" inputmode="decimal" value="'+(a.debtLimit>0?a.debtLimit:'')+'" placeholder="سيبه فاضي لو مفيش تنبيه"></div>'+
  '<label class="chk" style="margin-top:10px"><input type="checkbox" id="eaRcpt"'+(a.payRcpt?' checked':'')+'> رقم الإيصال في الدفع (خانة اختيارية تظهر عند تسجيل دفع للحساب ده)</label>'+
  '<label>ملاحظة ثابتة</label><input id="eaMemo" value="'+esc(a.memo||'')+'" placeholder="مثلاً: بيقبل تحويل بس">'+
  '<div id="eaErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:4px"></div>',
  [['إلغاء'],['حفظ','',function(){var g=function(k){return document.getElementById('ea'+k)},n=g('Name').value.trim(),er=g('Err');
   if(!n){er.textContent='اكتب الاسم';g('Name').focus();return false}
   if(n.length>200){er.textContent='اسم الحساب لازم يكون 200 حرف أو أقل';g('Name').focus();return false}
   if(db.accounts.some(function(x){return x.id!==a.id&&x.name.trim()===n})){er.textContent='فيه حساب تاني بالاسم ده';g('Name').focus();return false}
   var ph=g('Phone').value.trim(),rp=g('Rep').value.trim(),mm=g('Memo').value.trim(),tr=kind==='sup'?termRead('eaTerm'):{n:1,u:'w'};
   if(ph.length>100){er.textContent='التليفون لازم يكون 100 حرف أو أقل';g('Phone').focus();return false}
   if(rp.length>100){er.textContent='اسم المندوب لازم يكون 100 حرف أو أقل';g('Rep').focus();return false}
   if(mm.length>500){er.textContent='الملاحظة الثابتة لازم تكون 500 حرف أو أقل';g('Memo').focus();return false}
   if(!tr){er.textContent='اكتب مدة السداد: رقم من 1 لـ 365 يوم، أو من 1 لـ 52 أسبوع';g('TermN').focus();return false}
   var iv=!!(document.getElementById('eaInvToday')||{}).checked;if(kind!=='sup')iv=false;var prc=!!(document.getElementById('eaRcpt')||{}).checked;
   var lv2=document.getElementById('eaLimit').value.trim(),lim2=lv2?calcVal(lv2):0;if(kind==='sup'&&lv2&&!(lim2>0)){g('Err').textContent='حد تنبيه المديونية لازم يكون رقم أكبر من صفر، أو سيبه فاضي';document.getElementById('eaLimit').focus();return false}if(kind!=='sup')lim2=0;
   var ch=[];if(n!==a.name)ch.push('الاسم: '+a.name+' ← '+n);if(kind!==k0)ch.push('النوع: '+(kind==='oth'?'مورد أخرى':'مورد'));if(ph!==(a.phone||''))ch.push('التليفون: '+(ph||'—'));if(rp!==(a.rep||''))ch.push('المندوب: '+(rp||'—'));if(kind==='sup'&&(tr.n!==termN(a)||tr.u!==termU(a)))ch.push('مدة السداد: '+termTxt({term:tr.n,tu:tr.u}));if(mm!==(a.memo||''))ch.push('الملاحظة');
   if(iv!==!!a.invToday)ch.push('فواتيرها بتاريخ اليوم: '+(iv?'آه':'لأ'));
   if((lim2||0)!==(a.debtLimit||0))ch.push('حد تنبيه المديونية: '+(lim2?lim2:'من غير تنبيه'));
   if(prc!==!!a.payRcpt)ch.push('رقم الإيصال في الدفع: '+(prc?'مفعّل':'مقفول'));
   if(!ch.length)return;
   if(kind!==k0||iv!==!!a.invToday){var probe={kind:kind,invToday:iv},ct2=a.tx.find(function(t){return (t.type==='inv'||t.type==='ret')&&(!Integ.canMutateTx(db,a,t).ok||!Integ.canMutateTx(db,probe,t).ok)});
    if(ct2){closedMsg(Integ.txWorkday(a,ct2)||Integ.txWorkday(probe,ct2));return false}}
   lg('تعديل حساب',a.name,ch.join(' / '));
   a.name=n;Accounts.convertKind(a,kind==='oth'?'oth':'sup');['phone','rep','memo'].forEach(function(k){var v={phone:ph,rep:rp,memo:mm}[k];if(v)a[k]=v;else delete a[k]});if(kind==='sup')setTerm(a,tr.n,tr.u);if(iv)a.invToday=true;else delete a.invToday;if(lim2>0)a.debtLimit=r2(lim2);else delete a.debtLimit;if(prc)a.payRcpt=true;else delete a.payRcpt;
   if(kind!==k0){htab=kind==='oth'?'ot':'co';arrearsOpen=false}
   audit('تعديل حساب',a,null,old,{name:a.name,kind:a.kind,phone:a.phone,rep:a.rep,memo:a.memo,term:a.term,tu:a.tu,invToday:a.invToday,debtLimit:a.debtLimit,payRcpt:a.payRcpt},'',false);
   save();render();toastUndo('تم حفظ بيانات الحساب',function(){var b=db.accounts.find(function(x){return x.id===a.id});if(!b)return;lg('تراجع عن تعديل حساب',b.name,'');Object.keys(old).forEach(function(k){if(old[k]==null)delete b[k];else b[k]=old[k]});save();render();toast('رجعت البيانات زي ما كانت')})}]]);
 var sync=function(){dlgEl.querySelectorAll('#eaKind [data-k]').forEach(function(b){b.classList.toggle('on',b.dataset.k===kind)});document.getElementById('eaTermW').style.display=kind==='sup'?'':'none';
  document.getElementById('eaNote').textContent=kind===k0?'':(kind==='oth'?'الحساب هيتنقل لـ «موردين أخرى»، ومش هيتحسب له متأخرات.':'الحساب هيتنقل لـ «الموردين»، والمتأخرات هتتحسب له.')};
 dlgEl.querySelector('#eaKind').onclick=function(e){var b=e.target.closest('[data-k]');if(b){kind=b.dataset.k;sync()}};sync();document.getElementById('eaTermU').onchange=function(){termHint('eaTerm')};termHint('eaTerm');document.getElementById('eaName').select()}

var tourI=0,tourL=[],tourEl=document.createElement('div');tourEl.id='tour';tourEl.className='np';document.documentElement.appendChild(tourEl);
function tourStart(){if(document.body.classList.contains('locked'))return;dclose();sp.style.display='none';alp.style.display='none';
 if(db.sel||htab!=='home'){db.sel=null;editId=null;htab='home'}render();tourGo(TOUR,'ledger-tour-v1')}
var tourKey='ledger-tour-v1';function tourElFor(sel){var es=document.querySelectorAll(sel);for(var i=0;i<es.length;i++){var r=es[i].getBoundingClientRect();if(r.height>0&&r.width>0)return es[i]}return es[0]||null}
function tourGo(L,k){tourKey=k;tourL=L.filter(function(t){if(t[4]&&!isMgr())return false;if(t[3])return true;var e=tourElFor(t[0]);return e&&e.getClientRects().length});tourI=0;if(tourL.length)tourShow()}
function tourEnd(){tourEl.style.display='none';tourEl.innerHTML='';try{localStorage.setItem(tourKey,'1')}catch(e){}}
function tourShow(){var t=tourL[tourI];if(!t){tourEnd();return}if(t[3]){try{t[3]()}catch(e){}}var el=tourElFor(t[0]);if(!el){tourI++;tourShow();return}
 el.scrollIntoView({block:'center'});var r=el.getBoundingClientRect(),p=6,last=tourI===tourL.length-1;var sTop=Math.max(2,r.top-p),sH=Math.min(r.height+2*p,innerHeight-sTop-2);
 var _tt=t[2].replace('{dayStart}',clock12(workCfg().dayStart));tourEl.innerHTML='<div class="tspot" style="top:'+(r.top-p)+'px;left:'+(r.left-p)+'px;width:'+(r.width+2*p)+'px;height:'+(r.height+2*p)+'px"></div><div class="tbox" role="dialog"><h3>'+t[1]+'</h3><p>'+_tt+'</p><div class="tnav"><span><span class="num">'+(tourI+1)+'</span> من <span class="num">'+tourL.length+'</span></span>'+(last?'':'<button class="sec" data-t="x">تخطي</button>')+(tourI?'<button class="sec" data-t="p">السابق</button>':'')+'<button data-t="n">'+(last?'إنهاء':'التالي')+'</button></div></div>';
 tourEl.style.display='block';var b=tourEl.querySelector('.tbox'),bh=b.offsetHeight,bw=b.offsetWidth,W=innerWidth,H=innerHeight;
 var top=r.bottom+p+10;if(top+bh>H-8)top=r.top-p-10-bh;top=Math.max(8,Math.min(H-bh-8,top));
 b.style.top=top+'px';b.style.left=Math.max(8,Math.min(W-bw-8,r.left+r.width/2-bw/2))+'px';
 var nb=tourEl.querySelector('[data-t="n"]');if(nb)nb.focus()}
tourEl.onclick=function(e){var b=e.target.closest('[data-t]');if(!b)return;var k=b.dataset.t;if(k==='n'){tourI++;tourShow()}else if(k==='p'){tourI--;tourShow()}else tourEnd()};
document.addEventListener('keydown',function(e){if(tourEl.style.display!=='block')return;e.stopPropagation();if(e.key==='Escape')tourEnd();else if(e.key==='ArrowLeft'||e.key==='Enter'){e.preventDefault();tourI++;tourShow()}else if(e.key==='ArrowRight'&&tourI>0){tourI--;tourShow()}},true);
window.addEventListener('resize',function(){if(tourEl.style.display==='block')tourShow()});

/* ===== 1.2.0: تقفيل اليوم + تدقيق + صحة + توقع + تحديث ===== */
function isMgr(){return ROLE!=='emp'||ELEV}
function txSnap(t){return t?JSON.parse(JSON.stringify(t)):null}
function audit(act,a,t,before,after,reason,sensitive){
 try{Integ.appendAudit(db,Integ.auditEntry({u:curU()||(ROLE==='emp'?empName():'مدير الحسابات'),act:act,
  acc:a?a.name:'',aid:a?a.id:'',txid:t?t.id:'',before:before,after:after,reason:reason||'',sensitive:!!sensitive}))}catch(e){}}
function closedMsg(day){notify('يوم الشغل '+day+' مقفول. ما ينفعش إضافة أو تعديل أو حذف أو نقل حركة فيه. المدير يقدر يعيد فتحه من «تقفيل اليوم» بسبب مكتوب.')}
function guardTx(a,draft){var r=Integ.canMutateTx(db,a,draft);if(!r.ok){closedMsg(r.day);return false}return true}
function guardOldNew(a,oldT,newDraft){
 var r1=Integ.canMutateTx(db,a,oldT);if(!r1.ok){closedMsg(r1.day);return false}
 var r2=Integ.canMutateTx(db,a,newDraft);if(!r2.ok){closedMsg(r2.day);return false}
 return true}
function isOldTx(a,t){var wd=Integ.txWorkday(a,t);return !!wd&&wd<today()}
function askReason(title,body,yes){
 dlg(title,body+'<label style="margin-top:10px">السبب (لازم يتكتب ويتسجل في سجل التدقيق)</label><input id="rsnIn" placeholder="اكتب السبب باختصار"><div id="rsnErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
 [['إلغاء'],['تأكيد','',function(){var v=document.getElementById('rsnIn').value.trim();
   if(v.length<3){document.getElementById('rsnErr').textContent='اكتب سبب واضح (3 حروف على الأقل)';document.getElementById('rsnIn').focus();return false}
   yes(v)}]]);
 var f=document.getElementById('rsnIn');if(f)f.focus()}
/* فحص الصحة */
function healthOpts(forClose){
 var ph=syncStatus&&syncStatus.phase;
 return {today:today(),forClose:!!forClose,
  sync:{phase:ph||'',pending:!!(syncStatus&&(syncStatus.pending||ph==='syncing'||ph==='pending')),
   conflict:(syncStatus&&syncStatus.conflict&&syncStatus.conflict.name)?{name:syncStatus.conflict.name}:false},
  syncError:ph==='error'||ph==='auth',
  backupDays:(function(){try{var v=+localStorage.getItem('ledger-lastbackup');return v?Math.floor((Date.now()-v)/86400000):null}catch(e){return null}})()}}
function healthGroups(res){
 var map={},order=[];
 (res.issues||[]).forEach(function(x){
  var key=x.level+'|'+(x.code||x.text),g=map[key];
  if(!g){g=map[key]={level:x.level,code:x.code||'',text:x.text,items:[]};order.push(g)}
  g.items.push(x)});
 return order.sort(function(a,b){return (a.level==='blocker'?0:1)-(b.level==='blocker'?0:1)})}
var healthLast=null,healthCtx={dlg:false,forClose:false};
function healthDetailText(d){return esc(d)
 .replace(/\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?/g,function(m){return '<span class="num">'+m+'</span>'})
 .replace(/\d+\.\d{2}/g,function(m){return '<span class="num">'+m+'</span>'})}
function healthStep(x){
 var M={
 'accounts-structure':'الخطوة: ما تعدّلش حاجة دلوقتي؛ استرجع أحدث نسخة احتياطية سليمة من الإعدادات، أو كلّم المدير.',
 'account-structure':'الخطوة: الحساب ده بياناته مش سليمة؛ استرجع نسخة احتياطية سليمة أو كلّم المدير قبل أي تعديل.',
 'account-tx-structure':'الخطوة: حركات الحساب ده مش سليمة البنية؛ استرجع نسخة احتياطية سليمة أو كلّم المدير.',
 'account-id-missing':'الخطوة: افتح الحساب وراجع بياناته؛ تغيير معرّف الحساب مش آمن تلقائيًا عشان المزامنة، فلو الحساب فاضي احذفه من بيانات الحساب، ولو فيه حركات كلّم المدير.',
 'account-id-duplicate':'الخطوة: حسابين بنفس المعرّف خطر على المزامنة؛ ما تحذفش حاجة من غير ما تراجع حركات الحسابين وتاخد نسخة احتياطية، وكلّم المدير.',
 'tx-structure':'الخطوة: حركة بياناتها مش سليمة؛ استرجع نسخة احتياطية سليمة أو كلّم المدير.',
 'tx-id-missing':'الخطوة: افتح الحساب وعدّل الحركة دي واحفظها، أو احذفها لو مكررة وغلط.',
 'tx-id-duplicate':'الخطوة: حركتين بنفس المعرّف خطر على المزامنة؛ راجع الحركتين في الحساب واحذف المكررة الغلط بس بعد التأكد.',
 'dayclose-invalid':'الخطوة: افتح تقفيل اليوم ده وراجع حالته؛ لو اليوم محتاج قفل أو إعادة فتح اعملها من هناك بسبب مكتوب.',
 'dayclose-duplicate':'الخطوة: افتح تقفيل اليوم ده واتأكد من حالته قبل أي اعتماد جديد.',
 'audit-structure':'الخطوة: سجل التدقيق مش سليم البنية؛ استرجع نسخة احتياطية سليمة أو كلّم المدير.',
 'audit-invalid':'الخطوة: سجل تدقيق مش سليم؛ ما يتمسحش، والمدير يراجعه من سجل التدقيق.',
 'audit-id-missing':'الخطوة: المدير يراجع العملية دي من سجل التدقيق؛ السجل ما يتمسحش.',
 'audit-duplicate':'الخطوة: المدير يراجع السجلين من سجل التدقيق؛ ما يتمسحش أي سجل من غير مراجعة.',
 'sync-conflict':'الخطوة: حل تعارض المزامنة من تنبيه المزامنة الأول، وبعدين أعد الفحص.',
 'sync-pending':'الخطوة: اضغط «مزامنة دلوقتي» واستنى تخلص، وبعدين أعد الفحص.',
 'negative-balance':'الخطوة: راجع الحساب؛ الرصيد لصالحك ممكن يكون طبيعي لو دفعت زيادة، ومش لازم يتصلح لو الأرقام صح.',
 'closed-day-changed':'الخطوة: راجع الحركة في حسابها؛ لو محتاجة تعديل، المدير يعيد فتح اليوم من تقفيل اليوم بسبب مكتوب الأول.'
 };
 return M[x.code]||''}
function healthAction(x,idx){
 var btn=function(act,label){return '<button type="button" class="sec healthFix np" data-health-act="'+act+'" data-hi="'+idx+'">'+label+'</button>'};
 switch(x.code){
  case 'number-duplicate':return btn('dup','حل المشكلة');
  case 'audit-sensitive-no-reason':return isMgr()?btn('audit','حل المشكلة'):'';
  case 'amount-invalid':case 'date-invalid':case 'date-future':case 'date-review':
  case 'invoice-no-number':case 'tx-type-unknown':case 'tx-id-missing':case 'tx-id-duplicate':
   return x.aid?btn('tx','فتح الحركة للتعديل'):'';
  case 'account-name-empty':case 'account-name-duplicate':
   return x.aid?btn('accdata','فتح بيانات الحساب'):'';
  case 'account-id-missing':case 'account-id-duplicate':case 'account-tx-structure':
  case 'negative-balance':case 'closed-day-changed':
   return x.aid?btn('acc','فتح الحساب'):'';
  case 'dayclose-invalid':case 'dayclose-duplicate':
   return x.day?btn('dayclose','فتح تقفيل اليوم ده'):'';
  case 'audit-invalid':case 'audit-id-missing':case 'audit-duplicate':
   return isMgr()?btn('auditlog','فتح السجل المرجعي'):'';
  case 'sync-pending':case 'sync-conflict':
   return isMgr()?btn('sync','مزامنة دلوقتي'):'';
  case 'backup-stale':
   return isMgr()?btn('backup','حفظ نسخة احتياطية'):'';
 }
 return ''}
function healthHtml(res,inDlg){
 healthLast=res;
 if(!res.issues.length)return '<div class="healthOk">فحص الصحة: مفيش مشاكل. البيانات سليمة.</div>';
 var accName=function(id){var a=(db.accounts||[]).find(function(z){return String(z.id)===String(id)});return a?a.name:''};
 return '<ul class="healthList healthGrouped">'+healthGroups(res).map(function(g){
  /* التفاصيل معلومة مميزة لكل حالة (حساب/حركة/وقت/مستخدم)، مش تكرار نص التنبيه.
     لو مفيش تفاصيل مميزة أصلًا، مفيش «عرض التفاصيل» فاضية. */
  var seen={},rows=[];
  g.items.forEach(function(x){
   var d=(x.detail||'').trim();
   if(!d){var who=accName(x.aid)||x.acc||'';d=[who,x.day?'يوم الشغل '+x.day:''].filter(Boolean).join(' · ')}
   var act=healthAction(x,res.issues.indexOf(x)),step=healthStep(x);
   var key=d+'|'+act;
   if((d||act||step)&&!seen[key]){seen[key]=1;rows.push({d:d,act:act,step:step})}});
  var rowHtml=function(r){return '<li>'+(r.d&&r.d!==g.text?'<span>'+healthDetailText(r.d)+'</span>':'')+
   (r.step?'<div class="healthStep">'+esc(r.step)+'</div>':'')+(r.act?' '+r.act:'')+'</li>'};
  var body='';
  if(rows.length===1&&g.items.length===1)body='<div class="healthDetail">'+rowHtml(rows[0]).replace(/^<li>|<\/li>$/g,'')+'</div>';
  else if(rows.length)body='<details class="healthDetails"><summary>عرض التفاصيل (<span class="num">'+rows.length+'</span>)</summary><ul>'+
   rows.map(rowHtml).join('')+'</ul></details>';
  return '<li class="healthGroup '+(g.level==='blocker'?'hb':'hw')+'"><div class="healthGroupHead"><b>'+(g.level==='blocker'?'مانع للتقفيل: ':'تنبيه: ')+'</b><span>'+esc(g.text)+'</span>'+(g.items.length>1?'<span class="healthCount">اتكرر <span class="num">'+g.items.length+'</span> مرة</span>':'')+'</div>'+body+'</li>'}).join('')+'</ul>'}
function healthRefresh(){
 if(healthCtx.dlg){try{renderMain()}catch(e){}showHealth(healthCtx.forClose);return}
 renderMain()}
function healthOpenAcc(aid,txid,type){
 var a=db.accounts.find(function(z){return String(z.id)===String(aid)});if(!a){notify('الحساب مش موجود دلوقتي. أعد الفحص.');return}
 dclose();selAcc(a.id);from=to='';tab='st';statementKind=type||'all';
 editId=txid&&a.tx.some(function(t){return String(t.id)===String(txid)})?txid:null;
 if(editId&&!can('edit')){editId=null;deny()}
 render();window.scrollTo(0,0)}
function healthDupSolve(x){
 var a=db.accounts.find(function(z){return String(z.id)===String(x.aid)});
 if(!a){notify('الحساب مش موجود دلوقتي. أعد الفحص.');return}
 var list=(x.refs||[]).map(function(id){return a.tx.find(function(t){return String(t.id)===String(id)})}).filter(Boolean);
 if(list.length<2){notify('المكرر ده اتحل أو اتغير. أعد الفحص.');healthRefresh();return}
 var rows=list.map(function(t,i){
  return '<div class="healthDupRow"><div><b>'+esc(NAME[t.type]||t.type)+(dispNo(t)?' رقم '+esc(dispNo(t)):'')+'</b>'+
   '<div class="healthStep">بتاريخ <span class="num">'+esc(t.date)+'</span> · بمبلغ '+fmt(t.amount)+(t.note?' · '+esc(t.note):'')+'</div></div>'+
   '<div class="healthDupBtns np">'+
   (can('edit')?'<label>رقم جديد<input id="hdNo'+i+'" value="'+esc(t.no||'')+'"></label><button type="button" class="sec" data-hdup-edit="'+i+'">حفظ الرقم</button>':'')+
   (can('del')?'<button type="button" class="del" data-hdup-del="'+i+'">حذف الحركة دي</button>':'')+
   '</div></div>'}).join('');
 dlg('حل رقم مكرر — '+esc(a.name),
  '<p style="margin:0 0 10px;line-height:1.8">دول الحركات المكررة. عدّل رقم الغلط فيهم، أو احذف المكررة بعد التأكد. مفيش حذف تلقائي.'+(!can('edit')&&!can('del')?' مفيش عندك صلاحية تعديل أو حذف، فافتح الحساب للمراجعة واطلب من المدير يحلها.':'')+'</p>'+rows+
  '<div id="hdErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
  [['فتح الحساب','sec',function(){healthOpenAcc(a.id,list[0].id,list[0].type)}],['إغلاق']],1);
 dlgEl.querySelector('.dbody').onclick=function(e){
  var eb=e.target.closest('[data-hdup-edit]'),dbtn=e.target.closest('[data-hdup-del]'),err=document.getElementById('hdErr');
  if(eb){
   var t=list[+eb.dataset.hdupEdit],inp=document.getElementById('hdNo'+eb.dataset.hdupEdit),no=inp.value.trim();
   if(!can('edit')){deny();return}
   if(t.type==='inv'&&!no){err.textContent='اكتب رقم الفاتورة الجديد';inp.focus();return}
   if(no===String(t.no||'')){err.textContent='الرقم زي ما هو، غيّره الأول';inp.focus();return}
   if(a.tx.some(function(z){return z!==t&&z.type===t.type&&String(z.no||'').trim()===no})){
    err.textContent='الرقم ده مستخدم في حركة تانية من نفس النوع في الحساب';inp.focus();return}
   if(!guardTx(a,t))return;
   var old=txSnap(t);t.no=no;t.up=Date.now();
   lg('تعديل رقم حركة',a.name,fmtTx(old)+' ← '+fmtTx(t));
   audit('تعديل رقم حركة',a,t,old,txSnap(t),'حل تنبيه رقم مكرر من فحص الصحة',false);
   save();toast('اتعدل الرقم');healthRefresh();return}
  if(dbtn){
   var t2=list[+dbtn.dataset.hdupDel];
   if(!can('del')){deny();return}
   if(!guardTx(a,t2))return;
   askReason('حذف الحركة المكررة','<p style="margin:0;line-height:1.8">هتحذف '+esc(NAME[t2.type]||t2.type)+(dispNo(t2)?' رقم '+esc(dispNo(t2)):'')+' بتاريخ '+esc(t2.date)+' بمبلغ '+fmt(t2.amount)+' من حساب '+esc(a.name)+'. الرصيد هيتغير، وتقدر ترجعها من سلة المحذوفات خلال 30 يوم.</p>',function(reason){
    a.tx=a.tx.filter(function(z){return z!==t2});delMark(t2.id);
    (db.trash=db.trash||[]).push({id:uid(),k:'tx',ts:Date.now(),aid:a.id,an:a.name,accMeta:accMetaOf(a),tx:t2});
    lg('حذف حركة',a.name,fmtTx(t2));audit('حذف حركة',a,t2,txSnap(t2),null,reason,true);
    save();toast('اتحذفت الحركة المكررة');healthRefresh()});
   return}}}
function healthAuditSolve(x){
 if(!isMgr()){deny();return}
 var refs=(x.refs&&x.refs.length?x.refs:[x.ref]).map(String);
 var list=(db.audit||[]).filter(function(z){return refs.indexOf(String(z.id))>-1&&
  String(z.act||'').trim()!=='تقفيل يوم'&&!String(z.reason||'').trim()&&
  !(db.audit||[]).some(function(r){return String(r.refId||'')===String(z.id)&&String(r.reason||'').trim()})});
 if(!list.length){notify('العمليات دي بقى لها سبب أو اتراجعت. أعد الفحص.');healthRefresh();return}
 var saveLate=function(act){
  var v=document.getElementById('haReason').value.trim();
  if(v.length<3){var er=document.getElementById('haErr');er.textContent='اكتب سبب واضح (3 حروف على الأقل)';document.getElementById('haReason').focus();return false}
  var now=Date.now(),who=curU()||'مدير الحسابات';
  list.forEach(function(e){
   Integ.appendAudit(db,Integ.auditEntry({u:who,act:act,acc:e.acc,aid:e.aid,txid:e.txid,
    before:{reason:''},after:{reason:v,late:true,lateAt:now,lateBy:who},
    reason:v,sensitive:true,refId:e.id}))});
  lg(act,'',v+' ('+list.length+' عملية)');save();toast('اتسجلت المراجعة');healthRefresh()};
 dlg('مراجعة عمليات قديمة بلا سبب',
  '<p style="margin:0 0 8px;line-height:1.8">'+healthDetailText(x.detail||x.text)+'</p>'+
  '<p style="margin:0 0 8px;color:var(--mute);line-height:1.8">دي عمليات قديمة اتسجلت من غير سبب. تقفيل اليوم العادي مش داخل فيها ومش محتاج سبب. اكتب سبب المراجعة مرة واحدة وهيتسجل على العمليات دي كلها، والسجلات الأصلية مش هتتمسح ولا تتغير.</p>'+
  '<label>سبب المراجعة</label><input id="haReason" placeholder="اكتب السبب باختصار">'+
  '<div id="haErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
  [['إلغاء'],['اعتماد الكل كمراجعة مدير','sec',function(){return saveLate('اعتماد مراجعة عملية حساسة')}],
   ['حفظ السبب للكل','',function(){return saveLate('إضافة سبب لاحقًا')}]]);
 var f=document.getElementById('haReason');if(f)f.focus()}
function healthAct(act,idx){if(guardMutate())return;
 var x=healthLast&&healthLast.issues[idx];if(!x)return;
 if(act==='dup')healthDupSolve(x);
 else if(act==='audit')healthAuditSolve(x);
 else if(act==='tx')healthOpenAcc(x.aid,x.txid,'all');
 else if(act==='acc')healthOpenAcc(x.aid,null,'all');
 else if(act==='accdata'){var a=db.accounts.find(function(z){return String(z.id)===String(x.aid)});
  if(!a){notify('الحساب مش موجود دلوقتي. أعد الفحص.');return}
  if(!can('acc')){deny();return}dclose();selAcc(a.id);from=to='';tab='st';editId=null;render();editAcc()}
 else if(act==='dayclose'){dclose();closeDaySel=x.day;htab='close';db.sel=null;render();window.scrollTo(0,0)}
 else if(act==='auditlog'){dclose();showAudit()}
 else if(act==='sync'){if(!isMgr()){deny();return}
  try{var p=syncNow();if(p&&p.then)p.then(function(){healthRefresh()});else setTimeout(healthRefresh,800)}
  catch(e){notify('المزامنة مش متاحة دلوقتي')}}
 else if(act==='backup'){if(!isMgr()){deny();return}
  bkSaveNow(JSON.stringify(db),'manual').then(function(ok){toast(ok?'اتحفظت نسخة احتياطية':'تعذر حفظ النسخة');if(ok)healthRefresh()})}}
function showHealth(forClose){
 healthCtx={dlg:true,forClose:!!forClose};
 var res=Integ.health(db,healthOpts(forClose));
 dlg('فحص صحة البيانات',healthHtml(res,true)+'<p style="color:var(--mute);font-size:13px;line-height:1.8;margin:8px 0 0">كل تنبيه تحته تفاصيله وزر حل أو الخطوة المطلوبة. مفيش إصلاح أو حذف تلقائي من غير تأكيدك.</p>',[['تمام']],1);
 return res}
/* تقفيل اليوم */
var closeDaySel='';
/* تقفيل اليوم بمعادلة ثابتة: قبل اليوم + صافي حركات يوم الشغل = بعد اليوم.
   قبل = كل ما ينتمي ليوم قبل ده (والرصيد السابق بتاريخ قبل اليوم بس).
   التسوية بنود مسجلة فعلًا وبره صافي اليوم: رصيد سابق بتاريخ اليوم نفسه،
   وحركات بتاريخ اليوم وتنتمي لليوم التالي (فاتورة/مرتجع عادي). بيها:
   بعد اليوم + تسوية الموردين = مديونية الموردين في الرئيسية (لو اليوم النهاردة). */
function balanceBeforeDay(a,day){
 var sum=0;
 (a.tx||[]).forEach(function(t){
  if(t.dateReview)return;
  if(t.type==='open'){if(t.date<day)sum+=t.amount;return}
  var belongs=Integ.txWorkday(a,t);
  if(belongs&&belongs<day)sum+=sign(t)});
 return r2(sum)}
function balanceAfterDay(a,day){
 var sum=balanceBeforeDay(a,day);
 (a.tx||[]).forEach(function(t){
  if(t.dateReview||t.type==='open')return;
  if(Integ.txWorkday(a,t)===day)sum+=sign(t)});
 return r2(sum)}
function settleItems(a,day){
 var out=[];
 (a.tx||[]).forEach(function(t){
  if(t.dateReview)return;
  if(t.type==='open'){if(t.date===day)out.push({a:a,t:t,kind:'open',amt:r2(t.amount)});return}
  var belongs=Integ.txWorkday(a,t);
  if(belongs&&belongs>day&&t.date<=day)out.push({a:a,t:t,kind:'next',amt:r2(sign(t)),belongs:belongs})});
 return out}
function missingEntry(day){
 var miss=[],sup=sups(),oth=oths();
 if(sup.length){var dash=Dates.dashToday(db.accounts,day);
  if(!dash.invN)miss.push('لسه ما اتدخلتش فواتير يوم الشغل');
  if(!dash.payN)miss.push('لسه ما اتدخلتش دفعات يوم الشغل')}
 else if(oth.length){
  var invN=0,payN=0;
  oth.forEach(function(a){posted(a,day).forEach(function(t){
   if(t.date!==day)return;if(t.type==='inv')invN++;if(t.type==='pay')payN++})});
  if(!invN)miss.push('لسه ما اتدخلتش فواتير يوم الشغل (موردين أخرى)');
  if(!payN)miss.push('لسه ما اتدخلتش دفعات يوم الشغل (موردين أخرى)')}
 return miss}
var _dsC=null;
function daySummary(day){
 var _k=_dbV+'|'+day+'|'+today();
 if(_dsC&&_dsC.k===_k)return _dsC.r;
 var r=daySummaryCalc(day);_dsC={k:_k,r:r};return r}
function daySummaryCalc(day){
 var all=dayTx(day),S={inv:0,ret:0,pay:0},N={inv:0,ret:0,pay:0};
 var byAcc={},accounts=[];
 function grp(a){var g=byAcc[a.id];
  if(!g){g=byAcc[a.id]={a:a,inv:0,ret:0,pay:0,n:0,settle:0,settleN:0};accounts.push(g)}
  return g}
 all.forEach(function(x){
  S[x.t.type]=r2(S[x.t.type]+x.t.amount);N[x.t.type]++;
  var g=grp(x.a);g[x.t.type]=r2(g[x.t.type]+x.t.amount);g.n++});
 var settle=[],settleSup=0,settleOth=0;
 db.accounts.forEach(function(a){settleItems(a,day).forEach(function(it){
  settle.push(it);var g=grp(a);g.settle=r2(g.settle+it.amt);g.settleN++;
  if(isO(a))settleOth=r2(settleOth+it.amt);else settleSup=r2(settleSup+it.amt)})});
 accounts.forEach(function(g){
  g.net=r2(g.inv-g.ret-g.pay);
  g.before=balanceBeforeDay(g.a,day);
  g.after=r2(g.before+g.net)});
 accounts.sort(function(x,y){return (isO(x.a)?1:0)-(isO(y.a)?1:0)||x.a.name.localeCompare(y.a.name,'ar')});
 var supNet=0,othNet=0;
 accounts.forEach(function(g){if(isO(g.a))othNet=r2(othNet+g.net);else supNet=r2(supNet+g.net)});
 var debtBefore=0,debtAfter=0,othBefore=0,othAfter=0,homeSup=0;
 sups().forEach(function(a){debtBefore=r2(debtBefore+balanceBeforeDay(a,day));
  debtAfter=r2(debtAfter+balanceAfterDay(a,day));homeSup=r2(homeSup+totals(a).b)});
 oths().forEach(function(a){othBefore=r2(othBefore+balanceBeforeDay(a,day));
  othAfter=r2(othAfter+balanceAfterDay(a,day))});
 var miss=day===today()?missingEntry(day):[];
 return {all:all,S:S,N:N,net:r2(S.inv-S.ret-S.pay),miss:miss,accounts:accounts,
  supNet:supNet,othNet:othNet,debtBefore:debtBefore,debtAfter:debtAfter,debtDiff:supNet,
  othBefore:othBefore,othAfter:othAfter,settle:settle,settleSup:settleSup,settleOth:settleOth,
  homeSup:homeSup,recon:r2(debtAfter+settleSup)}}
function closeSnapshot(sum,res,syncTxt){
 return {inv:sum.S.inv,ret:sum.S.ret,pay:sum.S.pay,net:sum.net,n:sum.all.length,
  supNet:sum.supNet,othNet:sum.othNet,debtBefore:sum.debtBefore,debtAfter:sum.debtAfter,
  othBefore:sum.othBefore,othAfter:sum.othAfter,settleSup:sum.settleSup,settleOth:sum.settleOth,
  recon:sum.recon,homeSup:sum.homeSup,
  accounts:sum.accounts.map(function(g){return{id:g.a.id,name:g.a.name,kind:isO(g.a)?'oth':'sup',
   inv:g.inv,ret:g.ret,pay:g.pay,net:g.net,n:g.n,before:g.before,after:g.after,settle:g.settle}}),
  health:{blockers:res?res.blockers.length:0,warnings:res?res.warnings.length:0},
  sync:String(syncTxt||'')}}
function closeAccountRows(sum,other){
 var list=sum.accounts.filter(function(g){return isO(g.a)===other});
 if(!list.length)return '';
 var tot={inv:0,ret:0,pay:0,net:0,after:0};
 var rows=list.map(function(g){
  tot.inv=r2(tot.inv+g.inv);tot.ret=r2(tot.ret+g.ret);tot.pay=r2(tot.pay+g.pay);tot.net=r2(tot.net+g.net);tot.after=r2(tot.after+g.after);
  return '<tr data-id="'+g.a.id+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td data-label="الحساب"><b>'+esc(g.a.name)+'</b><small class="closeAccMeta">قبل اليوم '+fmt(g.before)+' · <span class="num">'+g.n+'</span> حركة</small></td>'+
   '<td data-label="فواتير" class="c-inv">'+fmt(g.inv)+'</td><td data-label="مرتجع" class="c-ret">'+fmt(g.ret)+'</td>'+
   '<td data-label="دفع" class="c-pay">'+fmt(g.pay)+'</td><td data-label="صافي اليوم"><b class="'+(g.net<0?'ok':'bd')+'">'+fmt(g.net)+'</b></td>'+
   '<td data-label="رصيده بعد اليوم"><b>'+fmt(g.after)+'</b></td></tr>'}).join('');
 return '<tr class="closeGroupRow"><th colspan="6">'+(other?'موردين أخرى':'الموردين')+'</th></tr>'+rows+
  '<tr class="closeSubtotal"><th>إجمالي '+(other?'موردين أخرى':'الموردين')+'</th><th data-label="فواتير">'+fmt(tot.inv)+'</th><th data-label="مرتجع">'+fmt(tot.ret)+'</th><th data-label="دفع">'+fmt(tot.pay)+'</th><th data-label="صافي اليوم">'+fmt(tot.net)+'</th><th data-label="رصيده بعد اليوم">'+fmt(tot.after)+'</th></tr>'}
function closeHtml(){
 var day=closeDaySel||today();closeDaySel=day;
 var rec=Integ.closeRecord(db,day),closed=!!(rec&&rec.status==='closed');
 var sum=daySummary(day);
 var _hk=_dbV+'|'+today()+'|'+(syncStatus&&syncStatus.phase||'')+'|'+(syncStatus&&syncStatus.pending?1:0);
 if(!closeHtml._hc||closeHtml._hc.k!==_hk)closeHtml._hc={k:_hk,r:Integ.health(db,healthOpts(true))};
 var res=closeHtml._hc.r;
 var groups=healthGroups(res),blockers=groups.filter(function(g){return g.level==='blocker'}).length;
 var warns=groups.length-blockers;
 var ph=syncStatus&&syncStatus.phase;
 var syncTxt=!syncAccount?'المزامنة مش متصلة بحساب Google':ph==='syncing'?'المزامنة شغالة دلوقتي':(syncStatus&&syncStatus.pending)?'فيه تغييرات لسه ما اتزامنتش':(syncStatus&&syncStatus.conflict&&syncStatus.conflict.name)?'فيه تعارض مزامنة محتاج قرار':'المزامنة تمام'+(syncStatus&&syncStatus.lastAt?' — آخر مزامنة '+tsFmt(syncStatus.lastAt):'');
 var netNote=(sum.supNet<0?'مديونية الموردين قلت '+fmt(Math.abs(sum.supNet))+' من حركات اليوم.':
  sum.supNet>0?'مديونية الموردين زادت '+fmt(sum.supNet)+' من حركات اليوم.':'مديونية الموردين ما اتغيرتش من حركات اليوم.')+
  (sum.othNet?' وموردين أخرى صافيها '+fmt(sum.othNet)+' لوحده.':'');
 var detailRows=sum.all.slice().sort(function(x,y){return x.a.name.localeCompare(y.a.name,'ar')||(x.t.ts||0)-(y.t.ts||0)}).map(function(x){
  return '<tr data-id="'+x.a.id+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td class="c-'+x.t.type+'"><b>'+NAME[x.t.type]+'</b></td><td data-label="الحساب"><b>'+esc(x.a.name)+'</b>'+(isO(x.a)?' <small>(مورد أخرى)</small>':'')+'</td><td data-label="تاريخ الحركة">'+D(x.t.date)+'</td><td data-label="الرقم">'+cellNo(x.t)+'</td><td data-label="المبلغ" class="c-'+x.t.type+'">'+fmt(x.t.amount)+'</td><td data-label="ملاحظة">'+esc(x.t.note||'—')+'</td></tr>'}).join('');
 var action=closed?
  '<button class="sec" id="clReopen"'+(isMgr()?'':' disabled title="إعادة الفتح للمدير بس"')+'>إعادة فتح اليوم (للمدير)</button>'+(isMgr()?'':'<span class="closeActionNote">إعادة الفتح للمدير بس وبسبب مكتوب.</span>'):
  '<button id="clGo"'+(isMgr()?'':' disabled title="التقفيل للمدير بس"')+'>اعتماد تقفيل اليوم</button>'+(isMgr()?'':'<span class="closeActionNote">التقفيل للمدير بس.</span>');
 var h='<div class="page closePage"><div class="card">';
 h+='<div class="np closeHead"><div><h1>تقفيل اليوم</h1><p>راجع أثر اليوم على المديونية، وبعدين اعتمد القفل.</p></div></div>';
 h+='<div class="np closeTools"><div class="f closeDate"><label>يوم الشغل<small class="wd">'+dayName(day)+'</small></label><input class="en dt" inputmode="numeric" maxlength="10" id="clDate" value="'+day+'"></div>'+
  '<div class="closeDayBtns"><button class="sec" data-cld="-1">اليوم السابق</button><button class="sec" data-cld="t">اليوم</button><button class="sec" data-cld="1">اليوم التالي</button></div>'+
  '<div class="closeState '+(closed?'isClosed':'isOpen')+'"><b>'+(closed?'اليوم مقفول':'اليوم مفتوح')+'</b><span>'+(closed?
   ((rec.closedBy?'قفّله '+esc(rec.closedBy):'')+(rec.closedAt?' في '+tsFmt(rec.closedAt):'')+'. التعديل ممنوع بعد المزامنة.'):
   'لسه تقدر تراجع وتعدّل قبل الاعتماد.')+'</span></div></div>';
 h+='<div class="closeStats">'+
  '<div class="closeStat main"><span>صافي اليوم</span><b>'+fmt(sum.net)+'</b><small>'+netNote+'</small></div>'+
  '<div class="closeStat"><span>فواتير اليوم</span><b class="c-inv">'+fmt(sum.S.inv)+'</b><small>عدد: <span class="num">'+sum.N.inv+'</span></small></div>'+
  '<div class="closeStat"><span>مرتجعات اليوم</span><b class="c-ret">'+fmt(sum.S.ret)+'</b><small>عدد: <span class="num">'+sum.N.ret+'</span></small></div>'+
  '<div class="closeStat"><span>دفع اليوم</span><b class="c-pay">'+fmt(sum.S.pay)+'</b><small>عدد: <span class="num">'+sum.N.pay+'</span></small></div></div>';
 h+='<section class="closeDebt" aria-label="مديونية الموردين قبل وبعد اليوم"><div><span>مديونية الموردين قبل اليوم</span><b>'+fmt(sum.debtBefore)+'</b></div>'+
  '<div class="closeDebtDiff"><span>فرق اليوم للموردين</span><b class="'+(sum.debtDiff<0?'ok':'bd')+'">'+(sum.debtDiff>0?'زادت ':sum.debtDiff<0?'قلت ':'')+fmt(Math.abs(sum.debtDiff))+'</b><small>فواتير الموردين - مرتجعاتهم - دفعهم</small></div>'+
  '<div><span>مديونية الموردين بعد اليوم</span><b>'+fmt(sum.debtAfter)+'</b></div></section>';
 h+='<div class="closeChecksBar">'+
  '<div class="closeCheck '+(sum.miss.length?'warn':'ok')+'"><b>الناقص</b><span>'+(sum.miss.length?esc(sum.miss.join(' · ')):'فواتير ودفعات اليوم متدخلة.')+'</span></div>'+
  '<div class="closeCheck '+(blockers?'bad':warns?'warn':'ok')+'"><b>فحص الصحة</b><span>'+(blockers?'<span class="num">'+blockers+'</span> مانع للتقفيل':warns?'<span class="num">'+warns+'</span> نوع تنبيه للمراجعة':'مفيش مشاكل')+'</span></div>'+
  '<div class="closeCheck sync"><b>المزامنة والنسخة</b><span>'+esc(syncTxt)+'</span><span class="np closeCheckBtns"><button class="sec" id="clSync"'+(!isMgr()?' disabled':'')+'>مزامنة دلوقتي</button><button class="sec" id="clBk"'+(!isMgr()?' disabled':'')+'>حفظ نسخة احتياطية</button></span></div></div>';
 healthCtx={dlg:false,forClose:true};
 if(res.issues.length)h+='<section class="closeHealth"><h2>تنبيهات فحص الصحة</h2>'+healthHtml(res)+'</section>';
 h+='<section class="closeAccounts"><div class="closeSectionHead"><h2>ملخص كل حساب اتحرك النهاردة</h2><span>'+(sum.accounts.length?'<span class="num">'+sum.accounts.length+'</span> حساب':'مفيش حسابات اتحركت')+'</span></div>';
 if(sum.accounts.length){
  h+='<div class="tw mobileRowsWrap"><table class="mobileRows closeAccTable"><thead><tr><th>الحساب</th><th>فواتير</th><th>مرتجع</th><th>دفع</th><th>صافي اليوم</th><th>رصيده بعد اليوم</th></tr></thead><tbody>'+
   closeAccountRows(sum,false)+closeAccountRows(sum,true)+'</tbody></table></div>';
 }else h+='<p class="closeEmpty">لا توجد حركات في يوم الشغل ده.</p>';
 h+='</section>';
 if(sum.settle.length){
  h+='<section class="closeSettle"><div class="closeSectionHead"><h2>بنود تسوية مع الرئيسية</h2><span>بره صافي اليوم</span></div>'+
   '<p class="closeSettleNote">بعد اليوم '+fmt(sum.debtAfter)+' + تسوية الموردين '+fmt(sum.settleSup)+' = '+fmt(sum.recon)+
   (day===today()?'، ومديونية الموردين في الرئيسية '+fmt(sum.homeSup)+'.':' (للمقارنة مع الرئيسية في يومها).')+'</p>'+
   '<div class="tw mobileRowsWrap"><table class="mobileRows settleRows"><thead><tr><th>البند</th><th>الحساب</th><th>التاريخ</th><th>الأثر</th></tr></thead><tbody>'+
   sum.settle.map(function(it){return '<tr data-id="'+it.a.id+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td>'+(it.kind==='open'?'رصيد سابق بتاريخ اليوم':NAME[it.t.type]+' ينتمي ليوم الشغل التالي')+'</td><td data-label="الحساب"><b>'+esc(it.a.name)+'</b>'+(isO(it.a)?' <small>(مورد أخرى)</small>':'')+'</td><td data-label="التاريخ"><span class="num">'+it.t.date+'</span></td><td data-label="الأثر"><b>'+fmt(it.amt)+'</b></td></tr>'}).join('')+
   '</tbody></table></div></section>'}
 if(rec&&rec.summary&&typeof rec.summary==='object'){
  var sn=rec.summary;
  h+='<section class="closeSnapshot"><div class="closeSectionHead"><h2>لقطة التقفيل المحفوظة</h2><span>'+(closed?'وقت الاعتماد':'آخر اعتماد قبل إعادة الفتح')+'</span></div>'+
   '<div class="closeSnapGrid"><div><span>قبل اليوم</span><b>'+fmt(sn.debtBefore||0)+'</b></div>'+
   '<div><span>صافي الموردين</span><b>'+fmt(sn.supNet||0)+'</b></div>'+
   '<div><span>بعد اليوم</span><b>'+fmt(sn.debtAfter||0)+'</b></div>'+
   '<div><span>صافي موردين أخرى</span><b>'+fmt(sn.othNet||0)+'</b></div>'+
   '<div><span>تسوية الموردين</span><b>'+fmt(sn.settleSup||0)+'</b></div>'+
   '<div><span>حركات اليوم</span><b><span class="num">'+(sn.n||0)+'</span></b></div></div>'+
   (Array.isArray(sn.accounts)&&sn.accounts.length?'<details class="closeSnapAcc"><summary>ملخص الحسابات وقت الاعتماد (<span class="num">'+sn.accounts.length+'</span>)</summary><ul class="healthList">'+
    sn.accounts.map(function(g){return '<li><b>'+esc(g.name)+'</b>'+(g.kind==='oth'?' (مورد أخرى)':'')+': قبل '+fmt(g.before||0)+' · صافي '+fmt(g.net||0)+' · بعد '+fmt(g.after||0)+(g.settle?' · تسوية '+fmt(g.settle):'')+'</li>'}).join('')+'</ul></details>':'')+
   (sn.health?'<p class="closeSettleNote">فحص الصحة وقت الاعتماد: <span class="num">'+(sn.health.blockers||0)+'</span> مانع و<span class="num">'+(sn.health.warnings||0)+'</span> تنبيه.'+(sn.sync?' المزامنة: '+esc(sn.sync):'')+'</p>':'')+
   (r2((sn.debtAfter||0)-sum.debtAfter)!==0?'<p class="closeSettleNote warn">الحساب الحالي بعد اليوم '+fmt(sum.debtAfter)+' مختلف عن اللقطة المحفوظة بفرق '+fmt(r2(sum.debtAfter-(sn.debtAfter||0)))+' — حصل تغيير بعد الاعتماد يحتاج مراجعة.</p>':'')+
   '</section>'}
 h+='<details class="closeDetails"><summary><span>مراجعة حركات اليوم التفصيلية</span><small><span class="num">'+sum.all.length+'</span> حركة — افتحها لو عايز تراجع كل حركة قبل الاعتماد</small></summary>'+
  '<div class="tw mobileRowsWrap"><table class="mobileRows dayRows"><thead><tr><th>النوع</th><th>الحساب</th><th>تاريخ الحركة</th><th>الرقم</th><th>المبلغ</th><th>ملاحظة</th></tr></thead><tbody>'+
  (detailRows||'<tr><td colspan="5" class="empty">'+emp('لا توجد حركات في اليوم ده','')+'</td></tr>')+'</tbody></table></div></details>';
 if(rec&&Array.isArray(rec.history)&&rec.history.length)
  h+='<details class="closeHistory"><summary>تاريخ التقفيل وإعادة الفتح</summary><ul class="healthList">'+rec.history.slice().reverse().map(function(ev){
   return '<li>'+(ev.act==='close'?'اتقفل':'اتفتح تاني')+' — '+tsFmt(ev.at||0)+(ev.by?' بواسطة '+esc(ev.by):'')+(ev.reason?' · السبب: '+esc(ev.reason):'')+'</li>'}).join('')+'</ul></details>';
 h+='<div class="np closeActionBar"><div><b>'+(closed?'اليوم مقفول':'جاهز للاعتماد؟')+'</b><span>'+(closed?'إعادة الفتح للمدير بس وبسبب مكتوب.':'الاعتماد هيقفل حركات اليوم ده، ويبدأ يوم شغل جديد من لحظة التقفيل.')+'</span></div><div class="closeActionBtns">'+action+'</div></div>';
 h+='</div></div>';
 return h}
function doCloseDay(){
 var day=closeDaySel||today();
 if(!isMgr()){deny();return}
 if(Integ.isClosed(db,day)){notify('اليوم ده مقفول أصلًا');return}
 var res=Integ.health(db,healthOpts(true));
 if(res.blockers.length){healthCtx={dlg:true,forClose:true};dlg('مش هينفع نقفل دلوقتي',healthHtml(res,true)+'<p style="line-height:1.8">لازم المشاكل المانعة دي تتحل الأول (مزامنة أو بيانات فاسدة).</p>',[['تمام']],1);return}
 var sum=daySummary(day),wasCurrent=(day===currentWorkday());
 var warn=res.warnings.length||sum.miss.length;
 ask('اعتماد تقفيل يوم الشغل '+day+'؟ بعدها إضافة وتعديل وحذف ونقل حركات اليوم ده هتتقفل على كل الأجهزة بعد المزامنة.'+(warn?' فيه تنبيهات فوق راجعها الأول.':''),function(){
  var snap=closeSnapshot(sum,res,(syncStatus&&syncStatus.pending)?'فيه تغييرات لسه ما اتزامنتش':(syncStatus&&syncStatus.conflict&&syncStatus.conflict.name)?'فيه تعارض مزامنة':'المزامنة تمام');var rec=Integ.closeDay(db,day,{by:curU()||'مدير الحسابات',summary:snap});
  audit('تقفيل يوم',null,null,null,{day:day,summary:rec&&rec.summary},'اعتماد تقفيل يوم '+day,false);
  if(wasCurrent){db.workday={day:Dates.addDays(day,1),startedAt:Date.now()};closeDaySel=db.workday.day;forcedReset()}
  lg('تقفيل يوم','',day);save();render();toast('اتقفل يوم الشغل '+day+'، وبدأ يوم شغل جديد '+today())},'اعتماد التقفيل')}
function doReopenDay(){
 var day=closeDaySel||today();
 if(!isMgr()){deny();return}
 askReason('إعادة فتح يوم الشغل '+day,'<p style="margin:0;line-height:1.8">إعادة الفتح للمدير بس، وهتتسجل في سجل التدقيق بالسبب.</p>',function(reason){
  var r=Integ.reopenDay(db,day,{manager:true,by:curU()||'مدير الحسابات',reason:reason});
  if(!r.ok){notify('تعذرت إعادة الفتح');return}
  audit('إعادة فتح يوم',null,null,{day:day,status:'closed'},{day:day,status:'open'},reason,true);
  if(day<currentWorkday()){
   var _dl=Dates.closeDeadline(day,workCfg().dayStart);
   while(_dl<=Date.now())_dl+=86400000;
   db.workday={day:day,startedAt:Date.now(),deadlineOverride:_dl};forcedReset()}
  lg('إعادة فتح يوم','',day+' — '+reason);save();render();toast('اتفتح يوم الشغل '+day+' تاني')})}
/* خطة سداد المتأخرات: تبدأ السبت بعد نزول المتأخرات الجديدة، بلقطة ثابتة.
   دفعة النهارده تتظبط من اللقطة ناقص اللي اتدفع فعلًا قبل النهارده،
   مقسوم على الأيام الباقية، ويتخصم منها اللي اتدفع النهارده. كده أي
   نقص أو زيادة يتوزع على الباقي والمتأخرات تفضل ماشية بالتساوي.
   الفواتير اللي تستحق أثناء الخطة ما تدخلش فيها. خطة حساب بس. */
var arrearsDays=10;
function apSaturday(day,back){
 var dow=pd(day).getDay();
 return addDays(day,back?-((dow+1)%7):((6-dow+7)%7))}
function apSnapshot(start){
 return sups().map(function(a){
  var clone=Object.assign({},a,{tx:(a.tx||[]).filter(function(t){
   if(t.type==='pay'||t.type==='ret')return t.date<start;
   return t.date<=start})});
  var ar=r2(Accounts.aging(clone,start).arrears);
  return{aid:a.id,name:a.name,arrears:ar};
 }).filter(function(x){return x.arrears>0}).sort(function(x,y){return y.arrears-x.arrears})}
function apPaid(aid,start,td){
 var a=(db.accounts||[]).find(function(x){return x.id===aid});
 var before=0,todayAmt=0;
 ((a&&a.tx)||[]).forEach(function(t){
  if(t.type!=='pay'||t.date<start||t.date>td)return;
  if(t.date<td)before+=Number(t.amount)||0;else todayAmt+=Number(t.amount)||0});
 return{before:r2(before),today:r2(todayAmt),total:r2(before+todayAmt)}}
function apPlan(){
 var plan=db.arrearsPlan;
 if(!plan||!okDate(plan.start))return null;
 /* لو الخطة اتعملت في نص الأسبوع على السبت الجاي، تتظبط على سبت أول الأسبوع الحالي. */
 if(plan.start>today()&&!plan.future&&!forcedCloseDue()){
  plan.start=apSaturday(today(),true);plan.rows=apSnapshot(plan.start).map(function(x){
   return{aid:x.aid,name:x.name,arrears:x.arrears,daily:r2(x.arrears/plan.days)}});
  save()}
 if(plan.start<=today()&&!(plan.rows&&plan.rows.length)&&!forcedCloseDue()){
  plan.rows=apSnapshot(plan.start).map(function(x){
   return{aid:x.aid,name:x.name,arrears:x.arrears,daily:r2(x.arrears/plan.days)}});
  save()}
 return plan}
function arrearsPlanHtml(){
 var td=today(),plan=apPlan(),mgr=isMgr();
 var setup=!plan||plan.start>td;
 var days=setup?Math.max(1,Math.min(365,parseInt(plan?plan.days:arrearsDays,10)||10)):plan.days;
 if(setup)arrearsDays=days;
 var start=plan?plan.start:apSaturday(td,true);
 /* حتى لو اتفتحت في نص الأسبوع، العداد يحسب من سبت أول الأسبوع. */
 var elapsed=start>td?0:Math.max(0,Math.round((pd(td)-pd(start))/86400000));
 var remaining=start>td?days:Math.max(0,days-elapsed);
 var dayNum=start>td?1:Math.min(days,elapsed+1);
 var finished=start<=td&&remaining===0;
 var rows;
 if(setup){
  /* قبل بداية الخطة دي معاينة بس؛ اللقطة تتثبت يوم السبت نفسه. */
  rows=(start>td?sups().map(function(a){return{aid:a.id,name:a.name,arrears:r2(aging(a).arrears)}})
    .filter(function(x){return x.arrears>0}).sort(function(x,y){return y.arrears-x.arrears})
    :apSnapshot(start)).map(function(x){
     return{aid:x.aid,name:x.name,arrears:x.arrears,daily:r2(x.arrears/days)}});
 }else rows=plan.rows||[];
 rows=rows.map(function(x){
  var paid=setup?{before:0,today:0,total:0}:apPaid(x.aid,start,td);
  var quota=finished||remaining===0?0:Math.max(0,r2((x.arrears-paid.before)/remaining));
  var due=finished?0:Math.max(0,r2(quota-paid.today));
  return Object.assign({},x,{paid:paid,quota:quota,due:due,
   rest:Math.max(0,r2(x.arrears-paid.total-due))})});
 var total=r2(rows.reduce(function(r,x){return r+x.arrears},0));
 var paidTotal=r2(rows.reduce(function(r,x){return r+x.paid.total},0));
 var payOf=function(x){return x.due};
 var daily=r2(rows.reduce(function(r,x){return r+payOf(x)},0));
 var restOf=function(x){return x.rest};
 var rest=r2(rows.reduce(function(r,x){return r+restOf(x)},0));
 var max=rows.length?rows[0].arrears:0;
 var presets=[5,7,10,15,30].map(function(d){
  return '<button type="button" data-apdays="'+d+'" class="'+(days===d?'on':'')+'" aria-pressed="'+(days===d)+'"><span class="num">'+d+'</span></button>'}).join('');
 var body=rows.map(function(x){
  var pct=max?Math.max(4,Math.round(x.arrears/max*100)):0;
  return '<tr data-id="'+esc(x.aid)+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td><b>'+esc(x.name)+'</b><span class="apBar" aria-hidden="true"><i style="width:'+pct+'%"></i></span></td>'+
  '<td data-label="متأخرات بداية الخطة"><b class="due">'+fmt(x.arrears)+'</b><small class="apRestM">اتدفع فعلًا '+fmt(x.paid.total)+'</small></td>'+
  '<td data-label="اتدفع فعلًا">'+fmt(x.paid.total)+'</td>'+
  '<td data-label="دفعة النهارده"><b class="apPay">'+fmt(payOf(x))+'</b><small class="apRestM">الباقي '+fmt(restOf(x))+'</small></td>'+
  '<td data-label="الباقي بعد دفعة النهارده">'+fmt(restOf(x))+'</td></tr>'}).join('');
 var tools=setup?
  '<div class="np apTools"><b>عدد الأيام:</b><div class="seg apSeg" role="group" aria-label="عدد أيام سداد المتأخرات">'+presets+'</div>'+
  '<label class="apCustom">غير كده<input id="apDays" type="number" inputmode="numeric" min="1" max="365" step="1" value="'+days+'" aria-label="عدد أيام مخصص"></label>'+
  (mgr?'<button type="button" id="apStart">'+(start>td?'تثبيت الخطة من السبت':'بدء الخطة من السبت '+start)+'</button>':'<span class="apCustom">بدء الخطة للمدير بس</span>')+'</div>':
  '<div class="np apTools"><b>'+(finished?'الخطة خلصت':'الخطة شغالة من السبت '+start)+'</b>'+
  (mgr?'<button type="button" class="sec" id="apNew">خطة جديدة من السبت الجاي</button>':'')+'</div>';
 return '<div class="page"><div class="card arrearsPlan">'+
  '<div class="np reportHead"><h1>خطة سداد المتأخرات</h1></div>'+
  '<p class="np reportNote">تبدأ <b>السبت</b> بلقطة ثابتة، ودفعة النهارده تتظبط على اللي اتدفع فعلًا. خطة حساب بس.</p>'+
  tools+
  '<div class="stats"><div class="stat r">متأخرات بداية الخطة<b>'+fmt(total)+'</b><small>لقطة السبت <span class="num">'+start+'</span> · اتدفع فعلًا '+fmt(paidTotal)+'</small></div>'+
  '<div class="stat main">مبلغ النهارده الباقي<b>'+fmt(daily)+'</b><small>'+(finished?'الخطة انتهت':'اليوم <span class="num">'+dayNum+'</span> من <span class="num">'+days+'</span>')+'</small></div>'+
  '<div class="stat c-pay">باقي أيام الخطة<b><span class="num">'+remaining+'</span></b><small>'+(start>td?'تبدأ السبت '+start:'عدّى <span class="num">'+elapsed+'</span> يوم من السبت · الباقي بعد دفعة النهارده '+fmt(rest))+'</small></div></div>'+
  '<h2 class="apListHead">دفعة النهارده لكل شركة</h2>'+
  '<div class="tw mobileRowsWrap"><table class="mobileRows apRows"><thead><tr><th>الشركة</th><th>متأخرات بداية الخطة</th><th>اتدفع فعلًا</th><th>دفعة النهارده</th><th>الباقي بعد دفعة النهارده</th></tr></thead><tbody>'+
  (body||'<tr><td colspan="4" class="empty">'+emp('مفيش متأخرات في لقطة الخطة','كل الشركات مسددة لحد بداية الخطة')+'</td></tr>')+
  '</tbody>'+(rows.length?'<tfoot><tr><th>الإجمالي</th><th data-label="متأخرات بداية الخطة">'+fmt(total)+'</th><th data-label="اتدفع فعلًا">'+fmt(paidTotal)+'</th><th data-label="دفعة النهارده">'+fmt(daily)+'</th><th data-label="الباقي بعد دفعة النهارده">'+fmt(rest)+'</th></tr></tfoot>':'')+
  '</table></div></div></div>'}
function bindArrearsPlan(){
 document.querySelectorAll('[data-apdays]').forEach(function(b){b.onclick=function(){
  arrearsDays=parseInt(b.dataset.apdays,10)||10;
  if(db.arrearsPlan&&db.arrearsPlan.start>today()){
   if(guardMutate()||!isMgr())return;
   db.arrearsPlan.days=arrearsDays;save()}
  render()}});
 var inp=document.getElementById('apDays');
 if(inp)inp.onchange=function(){var v=parseInt(inp.value,10);
  if(!isFinite(v)||v<1){inp.value=arrearsDays;return}
  arrearsDays=Math.min(365,v);
  if(db.arrearsPlan&&db.arrearsPlan.start>today()){
   if(guardMutate()||!isMgr())return;
   db.arrearsPlan.days=arrearsDays;save()}
  render()};
 var st=document.getElementById('apStart');
 if(st)st.onclick=function(){
  if(guardMutate())return;
  if(!isMgr()){deny();return}
  var td=today(),plan=db.arrearsPlan;
  var start=plan&&plan.future&&plan.start>td?plan.start:apSaturday(td,true);
  var days=Math.max(1,Math.min(365,parseInt(arrearsDays,10)||10));
  db.arrearsPlan={id:'ap-'+start+'-'+Date.now().toString(36),start:start,days:days,createdAt:Date.now(),future:start>td,
   rows:start<=td?apSnapshot(start).map(function(x){
    return{aid:x.aid,name:x.name,arrears:x.arrears,daily:r2(x.arrears/days)}}):[]};
  save();render();toast(start>td?'هتتثبت الخطة يوم السبت '+start:'اتثبتت خطة السداد من السبت '+start)};
 var nw=document.getElementById('apNew');
 if(nw)nw.onclick=function(){
  if(guardMutate())return;
  if(!isMgr()){deny();return}
  var td=today(),start=apSaturday(td,false);
  if(start<=td)start=addDays(start,7);
  arrearsDays=db.arrearsPlan?db.arrearsPlan.days:10;
  db.arrearsPlan={id:'ap-'+start+'-'+Date.now().toString(36),start:start,days:arrearsDays,createdAt:Date.now(),future:true,rows:[]};
  save();render();toast('الخطة الجديدة هتبدأ السبت '+start)}}
/* السجل المرجعي الموحد (تدقيق + تاريخ تعديلات قديم) */
function auditVal(v){
 if(v==null)return '—';
 var parts=null;
 if(typeof v==='object'&&v.type&&v.amount!=null)
  parts=[NAME[v.type]+(dispNo(v)?' '+dispNo(v):''),Number(v.amount||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),v.date||''];
 else if(typeof v==='string'){
  var m=v.match(/^(فاتورة|دفع|مرتجع|رصيد سابق)(?:\s+(\S+))?\s*\|\s*([\d.,-]+)\s*\|\s*(\d{4}-\d{2}-\d{2})$/);
  if(m)parts=[m[1]+(m[2]?' '+m[2]:''),Number(String(m[3]).replace(/,/g,'')).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),m[4]]}
 if(parts)return '<span class="auditVal">'+parts.filter(Boolean).map(function(p){
  return '<span class="auditChunk">'+esc(p)+'</span>'}).join('<span class="auditSep">·</span>')+'</span>';
 if(typeof v!=='object')return esc(String(v));
 try{var s=JSON.stringify(v);return esc(s.length>160?s.slice(0,160)+'…':s)}catch(e){return '—'}}
function showAudit(){
 if(!isMgr()){deny();return}
 /* سجل مرجعي واحد: التدقيق هو المرجع وبيتزامن، وتاريخ db.log القديم باين
    موسوم «سجل تعديلات قديم» من غير ما يتحذف من البيانات أو يكسر مزامنة/استرجاع.
    db.log نفسه لسه بيتكتب وبيتحفظ زي ما هو، فمفيش تاريخ بيضيع. */
 var A=(db.audit||[]).map(function(x){return{ts:x.ts||0,src:'audit',act:x.act,u:x.u,acc:x.acc,
   before:x.before,after:x.after,reason:x.reason,sensitive:x.sensitive}});
 var scrubNo=function(v){return typeof v==='string'?v.replace(/^(مرتجع|دفع) \S+ \|/,'$1 |'):v};
 var L=(db.log||[]).map(function(x){var p=String(x.txt||'').split('  ←  ');
  return{ts:x.ts||0,src:'log',act:x.act,u:x.u,acc:x.acc,
   before:p.length===2?scrubNo(p[0]):null,after:p.length===2?scrubNo(p[1]):scrubNo(x.txt||null),reason:'',sensitive:false}});
 var ALL=A.concat(L).sort(function(a,b){return b.ts-a.ts});
 dlg('السجل المرجعي (التدقيق والتعديلات)',
  '<p style="margin:0 0 8px;color:var(--mute);line-height:1.8">سجل واحد للمدير: <b>التدقيق هو المرجع</b> — من عمل إيه ومتى، والقيمة قبل وبعد، والسبب المكتوب للحساس بس (حذف، إعادة فتح يوم، تغيير مبلغ أو تاريخ حركة قديمة). وتاريخ <b>سجل التعديلات القديم</b> باين هنا موسوم، فمفيش حاجة ضاعت. كلمات السر مش بتتسجل أبدًا.</p>'+
  '<div class="logf"><input id="auq" placeholder="بحث في السجل..."><select id="aus"><option value="">الكل (تدقيق + تعديلات قديم)</option><option value="audit">التدقيق بس (المرجع)</option><option value="log">سجل التعديلات القديم بس</option></select></div><div id="aur"></div>',
  [['إغلاق']],1);
 var _ab=dlgEl.querySelector('.dbox');if(_ab)_ab.classList.add('auditBox');
 var g=function(i){return document.getElementById(i)};
 var draw=function(){var q=g('auq').value.trim().toLowerCase(),src=g('aus').value;
  var R=ALL.filter(function(x){if(src&&x.src!==src)return false;
   if(q&&((x.act||'')+' '+(x.acc||'')+' '+(x.u||'')+' '+(x.reason||'')).toLowerCase().indexOf(q)<0)return false;return true});
  var sh=R.slice(0,500);
  var rows=sh.map(function(x){
   return '<tr><td data-label="الوقت"><span class="auditTime">'+tsFmt(x.ts)+'</span></td><td data-label="العملية"><b class="auditAct">'+esc(x.act)+'</b>'+(x.sensitive?' <span class="sensTag">حساس</span>':'')+
    (x.src==='log'?' <span class="sensTag">سجل تعديلات قديم</span>':'')+'</td><td data-label="مين">'+esc(x.u||'—')+'</td><td data-label="الحساب">'+esc(x.acc||'—')+'</td>'+
    '<td data-label="قبل">'+auditVal(x.before)+'</td><td data-label="بعد">'+auditVal(x.after)+'</td><td data-label="السبب">'+esc(x.reason||'—')+'</td></tr>'}).join('');
  g('aur').innerHTML='<div style="color:var(--mute);font-size:13px;margin-bottom:6px">عرض أحدث '+sh.length+' من '+R.length+' (تدقيق: '+A.length+' · تعديلات قديم: '+L.length+')</div>'+
   '<div class="tw mobileRowsWrap" style="max-height:52vh;overflow:auto"><table class="mobileRows auditRows"><thead><tr><th>الوقت</th><th>العملية</th><th>مين</th><th>الحساب</th><th>قبل</th><th>بعد</th><th>السبب</th></tr></thead><tbody>'+
   (rows||'<tr><td colspan="7" class="empty">'+emp('مفيش عمليات مطابقة','غيّر البحث أو الفلتر')+'</td></tr>')+'</tbody></table></div>'};
 ['auq','aus'].forEach(function(i){var el=g(i);el.oninput=el.onchange=draw;
  el.onkeydown=function(e){if(e.key==='Enter')e.stopPropagation()}});
 draw()}
/* تحديث يدوي */
var _updInfo=null;
function surfaceKind(){if(window.pharmacyApp)return 'windows';if(/Android/i.test(navigator.userAgent||''))return 'android';return 'web'}
function checkUpdate(manual){if(manual&&!isMgr()){deny();return Promise.resolve()}
 var url='https://api.github.com/repos/sherifashrafex/pharmacy-ledger/releases/latest';
 return fetch(url,{headers:{'Accept':'application/vnd.github+json'}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  var tag=String(j.tag_name||'').replace(/^v/,'');
  _updInfo={version:tag,url:j.html_url||'https://github.com/sherifashrafex/pharmacy-ledger/releases',assets:j.assets||[]};
  var newer=Integ.isNewer(tag,APPV);
  var b=document.getElementById('updStat');
  if(b)b.textContent=newer?('فيه إصدار أحدث: '+tag+' (الحالي '+APPV+')'):('إصدارك الحالي '+APPV+' هو الأحدث.');
  if(manual)showUpdateDialog(newer);
  return newer;
 }).catch(function(){var b=document.getElementById('updStat');if(b)b.textContent='تعذر فحص التحديثات (مفيش نت؟). إصدارك الحالي '+APPV+'.';
  if(manual)notify('تعذر فحص التحديثات. اتأكد من النت وجرّب تاني.');return false})}
function updAsset(k){var ext=k==='windows'?'.exe':k==='android'?'.apk':'';if(!ext)return null;
 var A=(_updInfo&&_updInfo.assets)||[];
 return A.find(function(a){return String(a.name||'').toLowerCase().endsWith(ext)})||null}
function updDigest(a){var d=String((a&&a.digest)||'');return d.indexOf('sha256:')===0?d.slice(7).toLowerCase():''}
function updProg(pct,txt){var bar=document.getElementById('updBar'),st=document.getElementById('updProgTxt');
 if(bar)bar.style.width=Math.max(0,Math.min(100,pct))+'%';
 if(st)st.textContent=txt}
function showUpdateDialog(newer){
 if(!newer){notify('إصدارك الحالي '+APPV+' هو الأحدث.');return}
 var k=surfaceKind(),asset=updAsset(k);
 var how=k==='windows'?'اضغط «نزّل وثبّت التحديث»: البرنامج هينزّل المثبت من GitHub جوه البرنامج، ويتحقق من حجمه وبصمته، ويشغّله. بياناتك زي ما هي.':
  k==='android'?'اضغط «نزّل وثبّت التحديث»: البرنامج هينزّل الـAPK من GitHub جوه البرنامج ويتحقق من حجمه وبصمته، وبعدين أندرويد هيطلب تأكيد التثبيت. بياناتك زي ما هي.':
  'اضغط «حدّث الصفحة» عشان توصلك النسخة الجديدة.';
 if(k!=='web'&&!asset)how='ملف التحديث لجهازك مش موجود في الإصدار ده. جرّب تاني بعد شوية.';
 var btn=k==='web'?'حفظ نسخة وتحديث الصفحة':'نزّل وثبّت التحديث';
 dlg('فيه تحديث جديد '+esc(_updInfo.version),
  '<p style="margin:0;line-height:1.9">إصدارك الحالي <b class="num">'+esc(APPV)+'</b>، والأحدث <b class="num">'+esc(_updInfo.version)+'</b>. التحديث يدوي ومفيش تحديث صامت.<br>'+how+'<br>هنحفظ نسخة احتياطية من بياناتك الأول.</p>'+
  '<div class="updProg" id="updProg" style="display:none"><div class="updTrack"><div class="updBar" id="updBar"></div></div><small id="updProgTxt"></small></div>',
  [['إلغاء'],[btn,'',function(){
    if(k!=='web'&&!asset){notify('ملف التحديث لجهازك مش موجود في الإصدار ده.');return false}
    var box=document.getElementById('updProg');if(box)box.style.display='block';
    updProg(2,'بنحفظ نسخة احتياطية…');
    bkSaveNow(JSON.stringify(db),'update').then(function(ok){
     if(!ok){updProg(0,'ماعرفتش أحفظ نسخة احتياطية، فالتحديث وقف.');notify('ماعرفتش أحفظ نسخة احتياطية، فالتحديث وقف.');return}
     audit('تحديث مباشر',null,null,{version:APPV},{version:_updInfo.version},'',false);save();
     if(k==='web'){updProg(100,'بنحدّث الصفحة…');location.reload();return}
     var payload={url:asset.browser_download_url,name:asset.name,size:asset.size,digest:updDigest(asset)};
     var done=function(r){
       if(r&&r.ok){updProg(100,k==='windows'?'اتنزّل واتحقق منه، المثبت بيفتح دلوقتي…':'اتنزّل واتحقق منه، أكّد التثبيت من أندرويد.')}
       else{updProg(0,'التحديث وقف: '+((r&&r.error)||'تعذر التنزيل')+'. بياناتك زي ما هي، جرّب تاني.');notify('التحديث وقف. بياناتك زي ما هي.')}};
     if(k==='windows'&&window.pharmacyUpdate){
       window.pharmacyUpdate.onProgress(function(p){updProg(p.pct,'بننزّل التحديث… '+p.pct+'%')});
       window.pharmacyUpdate.downloadInstall(payload).then(done).catch(function(){done(null)});
     }else if(k==='android'&&window.PharmacyAndroidUpdate){
       window.__updProgress=function(pct){updProg(pct,'بننزّل التحديث… '+pct+'%')};
       window.__updDone=function(ok,err){done({ok:!!ok,error:err||''})};
       try{window.PharmacyAndroidUpdate.downloadInstall(payload.url,payload.name,payload.size,payload.digest)}
       catch(e){done(null)}
     }else{
       updProg(0,'التحديث المباشر مش متاح في النسخة دي. حدّث مرة واحدة بالطريقة العادية وبعدها هيبقى من جوه البرنامج.');
     }});
    return false}]])}
/* ===== الشرح: جولة واحدة على البرنامج كله، خطواتها حسب الدور (الموظف ما بيشوفش خطوات المدير)، وأي وقت من المساعدة ===== */
function tourHome(){dclose();sp.style.display='none';alp.style.display='none';db.sel=null;editId=null;htab='home';tab='st';render();window.scrollTo(0,0)}
function tourList(){dclose();sp.style.display='none';alp.style.display='none';db.sel=null;editId=null;htab='co';tab='st';render();window.scrollTo(0,0)}
function tourAcc(t){return function(){dclose();sp.style.display='none';alp.style.display='none';htab='co';db.sel=null;render();var a=sups()[0]||db.accounts[0];if(a){selAcc(a.id);tab=t==='docs'?'st':(t||'st');if(t==='docs')statementKind='inv';render()}window.scrollTo(0,0)}}
function tourDay(){dclose();sp.style.display='none';alp.style.display='none';db.sel=null;htab='day';hday=today();render();window.scrollTo(0,0)}
function tourSet(t){return function(){dclose();alp.style.display='none';setSnapshot();sp.style.display='block';setTab(t);
  /* الضغط على «التالي» بيقفل الإعدادات (قفلة الضغط بره)، فبنفتحها تاني بعد ما الضغطة تخلص */
  setTimeout(function(){if(tourEl.style.display==='block')sp.style.display='block'},0)}}
var TOUR=[
 ['#topbar','الشريط العلوي والجانبي','الشريط العلوي لأدوات الشغل اليومي بس: سهم الرجوع، واسم الصفحة الحالية وسياقها، وشارة واضحة ثابتة «يوم الشغل: التاريخ» في الجنب التاني من الشريط العلوي على الكمبيوتر وجواها أيقونة المزامنة على الشمال، وجوه قائمة «المزيد» على الموبايل، والبحث والإشعارات. على الكمبيوتر اسم الصيدلية في القائمة الجانبية، وعلى الموبايل فوق جنب اسم الصفحة. الإعدادات والمساعدة تحت القائمة الجانبية على الكمبيوتر، ومن «المزيد» على الموبايل، وتسجيل الخروج في كارت المستخدم تحت الجانبي أو من «المزيد». حالة المزامنة فوق هي مكانها الوحيد، والضغط عليها يحدّثها، واسم كل أيقونة يظهر لما تقف عليها.',tourHome],
 ['.homeGrid','كروت الرئيسية','إجمالي المديونية للموردين والمتأخرات وموردين أخرى وفواتير ودفعات ومرتجعات اليوم. الضغط على إجمالي المديونية يفتح الموردين، وموردين أخرى تفتح صفحتها، وباقي الكروت تفتح مربع تفاصيل فوق الصفحة.',tourHome],
 ['#qaBar, #fabAdd','التسجيل السريع','أزرار «+ فاتورة» و«+ دفع» و«+ مرتجع» و«+ مورد جديد» يمين فوق الكروت، وعلى الموبايل زرار + اللي تحت بيفتح نفس الاختيارات، وكلها حسب صلاحياتك. تختار الحساب وتكتب التاريخ والمبلغ وتحفظ على طول.',tourHome],
 ['.mode-seg','مختصر / كل التفاصيل','المفتاح المنزلق ده في الموردين وموردين أخرى وبيتحفظ اختيارك، و«كل التفاصيل» تزود 4 أعمدة في الجدول. الرئيسية على كل التفاصيل على طول من غير مفتاح.',tourList],
 ['#hTable','قائمة الموردين','من «الحسابات» في القائمة الجانبية تختار الموردين أو موردين أخرى. كل مورد في سطر: آخر فواتير، آخر دفع، المتأخرات، والرصيد الحالي. تدوس على أي سطر تفتح صفحة الحساب، وعلى «آخر فواتير» أو «آخر دفع» تشوف تفاصيلهم.',tourList],
 ['#homeSearch','البحث والفلتر والترتيب','اكتب اسم الحساب تبحث، وترتب بالقائمة، وتفلتر بالشرائح (الكل، متأخر، عليه رصيد، رصيد لصالحي). القوائم دي صفحات تصفح فمفيهاش PDF ولا طباعة ولا تصدير ولا واتساب؛ أدوات الورق كلها في تبويب كشف الحساب بس حسب الصلاحية.',tourList],
 ['#aStats','صفحة الحساب: الرصيد والمتأخرات','أول ما تفتح حساب بتشوف الرصيد الحالي والمتأخرات ومواعيد السداد، وكارت المتأخرات بيفتحلك التفاصيل.',tourAcc('st')],
 ['.accActs','تسجيل فاتورة أو دفع أو مرتجع','كارت «إضافة حركة» مفتوح جاهز على طول في صفحة المورد وموردين أخرى، وأزرار «+ فاتورة / + دفع / + مرتجع» (حسب صلاحية التسجيل) تبدّل النوع من غير قفل وفتح، والنوع المختار باين مميز. التاريخ جاهز: للموردين الفاتورة والمرتجع على امبارح (والشركة اللي فواتيرها بتاريخ اليوم على النهاردة) والدفع على النهاردة، وموردين أخرى كل حركتها على النهاردة. ويوم الشغل مفتوح لحد ما تقفّله بنفسك واليوم الجديد يبدأ من لحظة التقفيل، ولو عدّت {dayStart} واليوم لسه مفتوح هيظهر إشعار إجباري ويرجع كل 5 دقائق لو قفلته أو اخترت «مشاهدة بس»، ومش هتقدر تغيّر أي حاجة لحد ما تقفّله فعلًا. وتقدر تكتب 24 يعني يوم 24 من الشهر ده، والمبلغ تقدر تكتب 1200+350، وبعد الحفظ الكارت يفضل مفتوح على نفس النوع وجاهز للإدخال اللي بعده. وفي تعديل حركة، نفس الأزرار تغيّر نوعها بين فاتورة ودفع ومرتجع والتاريخ يتظبط تلقائيًا على النوع الجديد، والرصيد السابق نوعه ثابت.',tourAcc('st')],
 ['#qOpen','الإدخال السريع','حسب النوع المختار في كارت الإضافة: عدة فواتير أو عدة مرتجعات أو عدة دفعات مرة واحدة، وتقدر تلصقها من Excel.',tourAcc('st')],
 ['#aTabs','كشف الحساب والتقرير الشهري','تبويبين بس: كشف الحساب قائمة «عرض» فيه كل الحركات أو الفواتير فقط أو المرتجعات فقط أو الدفع فقط، والتقرير الشهري للشهر اللي انت فيه.',tourAcc('st')],
 ['#aTools','حفظ PDF والطباعة والتصدير','تبويب كشف الحساب هو المكان الوحيد لأدوات الورق كلها: «حفظ PDF» بيحفظ الكشف زي ما هو لو عندك صلاحية تصدير ومشاركة، وغير كده الزر بيبقى «طباعة». من السهم جنبه: طباعة، وExcel وCSV ونص واتساب للي معاه صلاحية التصدير، وكلها ماشية مع فلتر وفترة الكشف. التقرير الشهري وكل الصفحات التانية مفيهاش طباعة ولا تصدير ولا واتساب.',tourAcc('st')],
 ['#revStrip','مراجعة المورد حركة حركة','جوه حساب المورد في كشف الحساب شريط «آخر مراجعة» وزر «مراجعة جديدة» للمدير بس. المراجعة من غير معاد ثابت: وقت ما كشف المورد يوصلك اكتب تاريخ الكشف ورصيده أو اضغط «مطابق» لو رصيد كشف المورد زي رصيد البرنامج، وعلّم على كل حركة موجودة فيه، وفيه تعليم الكل وبحث برقم الفاتورة وإضافة حركة ناقصة وتعديل مبلغ من نفس النافذة. اللي ما يتعلمش هو الفرق ويفضل باين ويترحّل للمراجعة الجاية، والمتعلم بس يروح في «عرض الأقدم». لو فيه فرق جنيه أو أكتر اختار سببه بس: توقيت أو غلط عندنا أو غلط عند المورد، وفرق الكسور اللي أقل من جنيه متجاهل وما يوقفش الاعتماد. وتقدر تتراجع عن آخر مراجعة من نفس الشريط، والموظف يشوف آخر مراجعة بس.',tourAcc('st'),true],
 ['#dRes','حركة يوم والتقارير','حركة يوم بتوريك حركات يوم الشغل: للموردين فواتير الشركات العادية والمرتجعات بتاريخ اليوم اللي قبله وفواتير الشركة اللي بتاريخ اليوم والدفع بتاريخ نفس اليوم، وموردين أخرى كل حركتها بتاريخ نفس اليوم، وتاريخ كل حركة في عمود لوحده باليوم والتاريخ على سطر واحد، وشريط اليوم والنطاق والنوع وأزرار اليوم السابق واليوم واليوم التالي متناسق فوق الجدول. وفلتر النطاق بيوري الكل أو الموردين بس أو موردين أخرى بس. والتقارير مجمعة: إجمالي المديونية وتقرير فترة وخطة سداد المتأخرات (تبدأ السبت بعد نزول المتأخرات الجديدة بلقطة ثابتة، ولو اتفتحت في نص الأسبوع تتظبط على سبت أول الأسبوع والعداد يحسب الأيام اللي عدت، وتختار عدد الأيام والافتراضي 10، ودفعة النهارده تتظبط على اللي اتدفع فعلًا من بداية الخطة فأي نقص أو زيادة يتوزع على الأيام الباقية والمتأخرات تفضل ماشية بالتساوي)، و«تقفيل اليوم» صفحة قرار مختلفة: مديونية الموردين قبل اليوم وبعده وملخص كل حساب والناقص والتنبيهات والمزامنة، وبعد المراجعة تعتمد قفل اليوم.',tourDay],
 ['#alBtn','الإشعارات','نوعين بس: لو لسه ما اتدخلتش فواتير أو مدفوعات يوم الشغل بعد وقت الفحص، ولو مديونية مورد عدّت حد تنبيه المديونية اللي حددته له في بياناته.',tourHome],
 ['#setCardSize','العرض اليدوي برقمك','من الإعدادات ← المظهر ← العرض: «تلقائي» يظبط النسبة حسب الشاشة، أو اكتب الرقم بنفسك في خانة النسبة أي رقم صحيح من 50 لـ150 زي 63 ويتطبق ويتحفظ زي ما هو على الجهاز ده. أزرار + و− تحرّك خمسة خمسة من الرقم الحالي، فـ63 تبقى 68 أو 58.',tourSet('ap')],
 ['#paletteGallery','ثيمات الألوان','من الإعدادات ← المظهر: 10 ثيمات تدرجية، الأساسي بنفسجي ليلي وذهبي، وكل ثيم له نهاري وليلي وتلقائي. الضغط على أي ثيم يطبّقه فورًا على البرنامج كله وصفحة البدء ويتحفظ.',tourSet('ap')],
 ['#setPanel','المزامنة والنسخ الاحتياطي','من الإعدادات ← المزامنة والنسخ: توصل حساب Google، وتشغّل المزامنة التلقائية، وتحفظ نسخة احتياطية. الاسترجاع وسلة المحذوفات وإقفال السنة وتصفير كل البيانات في «منطقة الخطر» آخر تبويب ومقفولة بكلمة سر المدير، والتصفير بيمسح كل الحركات والسجلات والمراجعات ويفضل الموردين والإعدادات والمستخدمين. وحفظ نسخة ومزامنة دلوقتي بيظهروا كمان في تقفيل اليوم وفحص الصحة كإجراء سياقي وقت المراجعة، وإدارتهم الأصلية هنا. والتحديث من الإعدادات ← حول البرنامج ← افحص التحديث، و«نزّل وثبّت التحديث» بينزّل الإصدار الجديد من GitHub جوه البرنامج بعد نسخة احتياطية ويتحقق منه قبل التثبيت.',tourSet('sy'),true],
 ['#empBtn','الموظفين والصلاحيات','من الإعدادات ← الحسابات والصلاحيات تضيف موظف بكلمة سر، وتحدد له 6 صلاحيات: تسجيل حركات، تعديل حركات، حذف حركات، إضافة/تعديل حسابات، حذف حسابات، وتصدير ومشاركة (Excel وCSV وواتساب وPDF). الرؤية للكل افتراضيًا. أغلب الأزرار غير المسموحة بتختفي، وأزرار «+ فاتورة/دفع/مرتجع» في صفحة الحساب بتفضل ظاهرة والضغط عليها بيرفض لو مفيش صلاحية تسجيل. والموظف ما يقدرش يفتح منطقة الخطر ولا تبويبات المدير، واعتماد مراجعة المورد والتراجع عنها للمدير بس وهو يشوف آخر مراجعة بس.',tourSet('ac'),true],
 ['#chgAuth','الأمان وكلمة السر','من الإعدادات ← الحسابات والصلاحيات: تغيّر كلمة سر المدير واسمه، ومن كارت «الأمان» في نفس التبويب تحدد القفل التلقائي بعد عدم الاستخدام ومدة دخول المدير المؤقت للموظف.',tourSet('ac'),true]
];
function showHelp(){dlg('المساعدة','<div class="hlist"><button class="sec" data-h="t">شرح البرنامج</button><button class="sec" data-h="g">دليل الاستخدام</button><button class="sec" data-h="k">اختصارات الكيبورد</button><button class="sec" data-h="n">إيه الجديد (الإصدار '+APPV+')</button><button class="sec" data-h="a">عن البرنامج</button></div>',[['إغلاق']]);
 dlgEl.querySelector('.hlist').onclick=function(e){var b=e.target.closest('[data-h]');if(!b)return;var h=b.dataset.h;dclose();
  if(h==='t')tourStart();else if(h==='g'){db.sel=null;htab='guide';render();window.scrollTo(0,0)}else if(h==='k')showKeys();else if(h==='a')showAbout();else showNew()}}

/* عن البرنامج: صفوف قصيرة بس — الإصدار، نظام التشغيل، معلومات قانونية، ودليل الاستخدام */
function osGuess(){
 var u=navigator.userAgent||'';
 if(/Android/i.test(u))return 'Android';
 if(/iPhone|iPad|iPod/i.test(u))return 'iOS';
 if(/Windows/i.test(u))return 'Windows';
 if(/Mac OS X|Macintosh/i.test(u))return 'macOS';
 if(/Linux/i.test(u))return 'Linux';
 return '—'}
function showAbout(){
 var yr=(new Date()).getFullYear();
 var h='<div class="ablist">'+
  '<div class="abrow2"><span>الإصدار</span><b class="num" id="abVer">'+esc(APPV)+'</b></div>'+
  '<div class="abrow2"><span>نظام التشغيل</span><b class="num" id="abOs">'+esc(osGuess())+'</b></div>'+
  '<div class="abrow2"><span>معلومات قانونية</span><b class="abcr">© '+yr+' @@APP_NAME@@. كل الحقوق محفوظة.</b></div>'+
  '</div>';
 dlg('عن البرنامج',h,[['تمام','']]);
 /* القيم من البناء الحقيقي: نسخة الكمبيوتر من package.json ونظام التشغيل من الجهاز، ونسخة الويب من متغير البناء */
 var put=function(v,os){var e=document.getElementById('abVer');if(e&&v)e.textContent=String(v);var o=document.getElementById('abOs');if(o&&os)o.textContent=String(os)};
 try{
  if(window.pharmacyApp&&window.pharmacyApp.info){window.pharmacyApp.info().then(function(r){put(r&&r.version,r&&r.os)}).catch(function(){})}
  else if(window.PHARMACY_BUILD_VERSION){put(window.PHARMACY_BUILD_VERSION)}
 }catch(e){}
}
function showKeys(){var K=[
 ['Ctrl + K','بحث عام في كل الحسابات والفواتير'],
 ['Ctrl + S','حفظ الحركة اللي بتكتبها في نموذج التسجيل'],
 ['Enter','في نموذج التسجيل: من التاريخ للمبلغ لرقم الفاتورة، وبعد رقم الفاتورة أو الملاحظة بيحفظ. وفي الإدخال السريع بينقلك للسطر اللي بعده'],
 ['Alt + 1','القائمة الرئيسية'],['Alt + 2','حركة يوم'],
 ['Alt + 3','التقارير: إجمالي المديونية'],['Alt + 4','تقفيل اليوم'],
 ['Alt + →','رجوع للصفحة اللي قبلها'],
 ['أسهم ↑ ↓','في خانة التاريخ: تزود وتنقص يوم'],
 ['F11','ملء الشاشة، والضغط تاني أو Esc للخروج'],
 ['Esc','يقفل أي نافذة أو قائمة مفتوحة، ويخرج من ملء الشاشة'],
 ['24','في خانة التاريخ: يوم 24 من الشهر الحالي'],
 ['24/11','في خانة التاريخ: 24 نوفمبر من السنة الحالية'],
 ['1200+350','في خانة المبلغ: البرنامج يحسبها لوحده']];
 dlg('اختصارات الكيبورد','<div class="tw"><table><tbody>'+K.map(function(k){return '<tr><th style="width:34%"><span class="kbd">'+k[0]+'</span></th><td>'+k[1]+'</td></tr>'}).join('')+'</tbody></table></div>',[['تمام','']])}
var VERS=[
 {v:'2.2.3',date:'31 ديسمبر 2026',summary:'العرض اليدوي بقى برقم تكتبه بنفسك.',
  major:[],
  minor:['في الإعدادات ← المظهر ← العرض تقدر تكتب نسبة العرض اليدوي بنفسك أي رقم صحيح من 50 لـ150، زي 63، وتتطبق وتتحفظ زي ما هي من غير تقريب. أزرار + و− وCtrl مع + و− لسه بيحرّكوا خمسة خمسة من الرقم الحالي، فـ63 تبقى 68 أو 58. الكتابة في الخانة تنقل الوضع ليدوي، و«تلقائي» زي ما هو حسب الشاشة.']},
 {v:'2.2.2',date:'30 ديسمبر 2026',summary:'إصلاحات تنسيق الموبايل والكمبيوتر وتنضيف البرنامج من الكود والملفات اللي ما عادش ليها استخدام.',
  major:[],
  minor:['على الموبايل الزوم بصابعين اتقفل، وخانات الكتابة ما بقتش تزوّم لوحدها.','جدول تقرير فترة وتقفيل اليوم بقى مضغوط: كل حساب في صف قصير بدل خمسة أسطر، والإجماليات أقرب.','أرقام كروت إجمالي المديونية والرئيسية ما بقتش تتقص، والكروت بقت على قد محتواها من غير فراغ، وعنوان الصفحة بيظهر مرة واحدة فوق.','تبويبات الإعدادات على الموبايل بقت صف واحد بيتمرر، و«الحسابات» بتفتح الموردين على طول والتبويبان جوه الصفحة، وكشف حساب المورد بقى أقرب.','على الكمبيوتر بمقاس 1024 البرنامج بقى بشكل الكمبيوتر بقائمة جانبية بدل التنقل السفلي بتاع الموبايل، وكروت الرئيسية وكشف الحساب بعروض متساوية من غير فراغ، وتبويبات الإعدادات ما بقتش تتقص.','البرنامج اتنضف من كود وملفات وصور مكررة أو ما عادش ليها استخدام، والأيقونات اتضغطت، من غير حذف أي ميزة أو تغيير طريقة الشغل.']},
 {v:'2.2.1',date:'30 ديسمبر 2026',summary:'إصلاح نافذة الإشعارات، وأيقونة المزامنة بقت جوه شارة يوم الشغل.',
  major:[],
  minor:['نافذة الإشعارات اللي بتفتح من الجرس بقت ثابتة ملتصقة بالجرس ومش بتتحرك مع تمرير الصفحة، حتى لو فتحتها وانت نازل تحت في الصفحة، على الكمبيوتر والموبايل.','أيقونة المزامنة بقت جوه شارة يوم الشغل على الكمبيوتر، صغيرة وبلون الثيم وبتلف بهدوء وقت المزامنة، ونقطة صغيرة بتوضح الحالة: خضرا متزامن وصفرا مستنية وحمرا خطأ. وقت آخر مزامنة بيظهر لما تقف عليها، والضغط عليها يحدّث المزامنة زي ما هو. وعلى الموبايل الأيقونة في الشريط العلوي بنفس النقطة.']},
 {v:'2.2.0',date:'30 ديسمبر 2026',summary:'التحديث بقى من جوه البرنامج نفسه: تنزيل وتثبيت من GitHub بضغطة واحدة.',
  major:['من الإعدادات ← حول البرنامج ← افحص التحديث: لو فيه إصدار أحدث اضغط «نزّل وثبّت التحديث». البرنامج بيحفظ نسخة احتياطية من بياناتك الأول، وبعدين ينزّل المثبت على الكمبيوتر أو الـAPK على الموبايل من GitHub جوه البرنامج نفسه من غير ما تفتح المتصفح، ويوريك تقدم التنزيل، ويتحقق من حجم الملف وبصمته قبل التثبيت. على الكمبيوتر المثبت بيفتح لوحده، وعلى الموبايل أندرويد بيطلب تأكيد التثبيت، وعلى الويب التحديث بتحديث الصفحة. التحديث يدوي بضغطتك ومفيش تحديث صامت وبياناتك زي ما هي.'],
  minor:[]},
 {v:'2.1.8',date:'30 ديسمبر 2026',summary:'اتشال تبويب توقع الدفعات، وخطة سداد المتأخرات بتتظبط على سبت أول الأسبوع وعلى اللي اتدفع فعلًا.',
  major:['اتشال تبويب «توقع الدفعات» من التقارير، وخطة سداد المتأخرات هي اللي بتقولك تدفع كام لكل شركة كل يوم.','لو فتحت خطة سداد المتأخرات في نص الأسبوع، بتتظبط على سبت أول الأسبوع: اللقطة على متأخرات السبت، والعداد يحسب الأيام اللي عدت من يومها.','خطة سداد المتأخرات بتحسب اللي اتدفع فعلًا من بداية الخطة: دفعة النهارده = لقطة السبت ناقص المدفوع، مقسوم على الأيام الباقية، فلو دفعت أقل أو أكتر يتوزع الفرق على الباقي والمتأخرات تفضل ماشية بالتساوي.'],
  minor:[]},
 {v:'2.1.7',date:'30 ديسمبر 2026',summary:'خطة سداد المتأخرات بقت ثابتة من السبت: الدفعة اليومية ما تتغيرش بعد الدفع.',
  major:['خطة سداد المتأخرات بقت تبدأ السبت بعد نزول المتأخرات الجديدة وتاخد لقطة ثابتة لمتأخرات كل شركة. دفعة كل شركة اليومية = متأخرات اللقطة ÷ عدد الأيام اللي تختاره (الافتراضي 10) وتفضل ثابتة طول الخطة، فدفع أول يوم ما يغيّرش دفعة تاني يوم، والفواتير اللي تستحق أثناء الخطة ما تدخلش فيها. العداد بيوريك اليوم الكام وباقي كام يوم.'],
  minor:[]},
 {v:'2.1.6',date:'30 ديسمبر 2026',summary:'خطة سداد المتأخرات: مبلغ يومي موزع على الشركات حسب متأخرات كل واحدة.',
  major:['من «التقارير» ← «خطة سداد المتأخرات» تختار عدد الأيام كل مرة، والافتراضي 10. البرنامج يحسب المبلغ اليومي من إجمالي المتأخرات ويوزعه على كل شركة حسب متأخراتها، ويوريك دفعة النهارده والباقي بعدها لكل شركة. دي خطة بس ومفيش دفع بيتنفذ منها.'],
  minor:[]},
 {v:'2.1.5',date:'29 ديسمبر 2026',summary:'شارة تاريخ يوم الشغل بقت واضحة وثابتة، وإشعار تقفيل اليوم بيرجع كل 5 دقائق لحد التقفيل.',
  major:['تاريخ يوم الشغل بقى شارة واضحة ثابتة «يوم الشغل: التاريخ»: على الكمبيوتر في الجنب التاني من الشريط العلوي جنب الأيقونات في كل الصفحات، وعلى الموبايل جوه قائمة «المزيد»، بدل السطر الصغير اللي كان بيختفي في أماكن وعلى الموبايل.','لو عدّى آخر وقت لتقفيل اليوم ولسه ما قفّلتوش، إشعار التقفيل الإجباري بيرجع يظهر كل 5 دقائق لو اخترت «مشاهدة بس» أو قفلته، لحد ما تقفّل اليوم فعلًا. منع الإضافة والتعديل والحذف والنقل زي ما هو، والمشاهدة والبحث والطباعة والتصدير شغالين.'],
  minor:['شارة يوم الشغل على الكمبيوتر بقت بنفس شكل الموبايل، وعلامة ملء الشاشة اتشالت من الشريط العلوي؛ ملء الشاشة لسه بـF11 والخروج بـEsc.','نافذة الإشعارات بقت ثابتة ملتصقة بالجرس ومش بتتحرك مع تمرير الصفحة، كمبيوتر وموبايل.','في الرئيسية، أحدث الحركات بقت تعرض حركات بعدد الموردين في ترتيب أكبر المديونات، فالكارتين بيكبروا مع بعض ويمتلوا من غير فراغ لما الموردين يكترّوا.']},
 {v:'2.1.4',date:'28 ديسمبر 2026',summary:'إصلاح إضافة مورد ومورد أخرى، وتنسيق السجل المرجعي بقى أوضح.',
  major:['إضافة مورد أو مورد أخرى بقت بتتحفظ وتتفتح على طول على الكمبيوتر والموبايل، بعد ما كانت النافذة تقفل والمورد ما يتضافش.'],
  minor:['السجل المرجعي بقى أوضح: الوقت على سطر واحد، وقيم قبل وبعد بقت أجزاء مقروءة من غير كسر، على الكمبيوتر والموبايل.']},
 {v:'2.1.3',date:'28 ديسمبر 2026',summary:'إصلاح تعليم حركات المراجعة: الصفحة ما بقتش ترجع لأولها مع كل تعليم.',
  major:['تعليم حركة في نافذة مراجعة المورد ما بقاش يرجّع الصفحة أو القائمة لأولها: الصف بيتحدث في مكانه من غير إعادة بناء القائمة، فبتفضل واقف مكانك بعد التعليم وإلغاء التعليم وتعليم الكل، على الكمبيوتر والموبايل.'],
  minor:[]},
 {v:'2.1.2',date:'28 ديسمبر 2026',summary:'تظبيط مراجعة المورد: التعليم ما بيرجعش القائمة لأولها، وزر «مطابق»، وفرق الكسور أقل من جنيه متجاهل.',
  major:[
  'تعليم حركة في نافذة المراجعة ما بقاش يرجّع القائمة لأولها: بتفضل مكانك في القائمة بعد التعليم وإلغاء التعليم وتعليم الكل والبحث برقم الفاتورة، على الكمبيوتر والموبايل.',
  'عنوان «موجودة في كشف المورد» بقى مرة واحدة فوق قائمة الحركات وعلامة بس جنب كل حركة، بدل تكراره في كل صف. وملاحظة الفرق اتلغت وبقى سبب الفرق اختيارات بس: توقيت أو غلط عندنا أو غلط عند المورد.',
  'فرق الكسور اللي أقل من جنيه بقى متجاهل: يظهر تنبيه إنه متجاهل وما يوقفش الاعتماد ولا يطلب سبب فرق، وفرق جنيه أو أكتر زي ما هو.'],
  minor:['زر «مطابق» جنب خانة رصيد كشف المورد بيملأها برصيد البرنامج الحالي بضغطة واحدة لو الرقم هو هو، بدل كتابته يدويًا، ولو ما ضغطتش تكتب رقم الكشف بنفسك زي ما هو.']},
 {v:'2.1.1',date:'28 ديسمبر 2026',summary:'مطابقة مراجعة المورد حركة حركة: تعليم على اللي في كشف المورد، واللي ما يتعلمش هو الفرق ويترحّل للمراجعة الجاية.',
  major:[
  'نافذة مراجعة المورد بقت مطابقة حركة حركة: كل حركة في الفترة جنبها علامة موجودة في كشف المورد، مع تعليم الكل وبحث برقم الفاتورة. المتعلم بس يروح في «عرض الأقدم»، واللي ما يتعلمش يظهر بمبلغه ويفضل باين ويترحّل للمراجعة الجاية لحد ما يظهر عند المورد أو يتصلح.',
  'من نافذة المراجعة نفسها تقدر تضيف حركة ناقصة فاتورة أو دفع أو مرتجع بتاريخ الفترة، والحركة اللي في كشف المورد ومش عندك تتضاف وتبقى متعلمة، وتقدر تعدّل مبلغ حركة من القائمة قبل الاعتماد.',
  'تاريخ كشف المورد قابل للتعديل والمراجعة تتسجل بتاريخ الكشف نفسه، وأسباب الفرق توقيت أو غلط عندنا أو غلط عند المورد، وفرق التوقيت يفضل ظاهر في المراجعة الجاية. اعتماد المراجعة والتراجع عنها للمدير بس، والموظف يشوف آخر مراجعة بس.'],
  minor:[]},
 {v:'2.1.0',date:'28 ديسمبر 2026',summary:'تحديث كبير: يوم الشغل بقى يدوي من تقفيل لتقفيل والتقفيل إجباري بعد آخر وقت، ومراجعة مع الموردين من غير معاد ثابت، وتصفير كل البيانات من منطقة الخطر، وحركة يوم أوضح.',
  major:[
  'يوم الشغل بقى يدوي: بيبدأ من لحظة ما تقفّل اليوم اللي قبله ويفضل مفتوح لحد ما تقفّله بنفسك، مش بوقت ثابت. لو عدى آخر وقت لتقفيل اليوم (4 الفجر عندك، ويتغير من الإعدادات) واليوم لسه مفتوح، البرنامج بيمنع أي إضافة أو تعديل أو حذف لحد ما تقفّل اليوم، والمشاهدة والبحث والطباعة والتصدير شغالين عادي.',
  'مراجعة الموردين من غير معاد ثابت: جوه حساب المورد في كشف الحساب شريط «آخر مراجعة» وزر «مراجعة جديدة». وقت ما كشف المورد يوصلك، يومي أو أسبوعي أو شهري، راجع الرصيد واعتمد المراجعة فتبقى آخر مرجع، واللي اتراجع يروح في «عرض الأقدم» واللي يبان بس الحركات اللي بعده. لو فيه فرق لازم تكتب سببه، وأي حركة قبل آخر مراجعة تتضاف أو تتعدل أو تتمسح بعدها يظهر لها تنبيه «بعد المراجعة» وما تضيعش، وتقدر تتراجع عن آخر مراجعة.',
  'تصفير كل البيانات من الإعدادات ← منطقة الخطر، للمدير بس وبكلمة سره وكتابة «تصفير»: بيمسح كل الحركات والأرصدة والسجلات والتقفيلات والأرشيف والمراجعات من الجهازين بالمزامنة، ويفضل الموردين والإعدادات والمستخدمين واسم الصيدلية واللوجو. جهاز قديم ما يقدرش يرجع البيانات الممسوحة.'],
  minor:[
  'حركة يوم بقت أوضح: تاريخ الحركة عمود لوحده باليوم والتاريخ على سطر واحد، وشريط الفلاتر والتنقل بقى متناسق على الكمبيوتر والموبايل.',
  'وصف يوم الشغل في الإعدادات بقى بييجي من الوقتين اللي تختارهم وبيتحدث على طول، و«تبديل يوم الشغل» بقى اسمه «آخر وقت لتقفيل اليوم».']},
 {v:'2.0.14',date:'27 ديسمبر 2026',summary:'بعد حفظ فاتورة أو مرتجع التركيز يرجع لرقم الفاتورة، وبعد دفع لرقم الإيصال لو ظاهر وإلا المبلغ، وأيقونة الإشعارات بقت عادية مش ملونة.',
  major:['بعد حفظ فاتورة أو مرتجع، التركيز بقى يرجع لخانة رقم الفاتورة عشان تدخل اللي بعدها على طول، بدل ما كان يرجع للمبلغ. وبعد حفظ دفع يرجع لرقم الإيصال لو ظاهر عند المورد، وإلا للمبلغ. نفس المنطق في كارت الإضافة والإدخال السريع ونافذة الإضافة على الموبايل والكمبيوتر.'],
  minor:['أيقونة الإشعارات (الجرس) بقت عادية مش ملونة في كل الحالات، والعداد فوقها زي ما هو بيبين عدد الإشعارات.']},
 {v:'2.0.13',date:'27 ديسمبر 2026',summary:'إصلاح تقل فتح الصفحات والإعدادات، وكروت رئيسية الموبايل، وحذف المعاملة في نافذة واحدة.',
  major:['فتح الصفحات والإعدادات والضغط على مورد بقى أخف: الصفحة ما بقتش ترسم كل الصفوف مرة واحدة لحظة الدخول، وكشف الحساب والقوائم بيعرضوا أحدث 15 صف وزر «عرض الأقدم» موجود، والطباعة وPDF والتصدير وواتساب بيطلعوا كل الحركات زي ما هما.','كروت رئيسية الموبايل اتصلحت: عناوين «مرتجعات اليوم» و«دفعات اليوم» والأرقام بقوا جوه الكارت بالكامل من غير قص أو خروج بره.','حذف المعاملة بقى في نافذة واحدة فيها التفاصيل والسبب وزر الحذف، بدل نافذتين كانتا بيخلوا الحذف ما يتمش من أول مرة. السبب لسه إجباري وبيتسجل.'],
  minor:[]},
 {v:'2.0.12',date:'27 ديسمبر 2026',summary:'إصلاح تقطيع الحركة في التنقل، ووضع خفيف اختياري للكمبيوتر الضعيف.',
  major:['وضع خفيف اختياري في الإعدادات ← المظهر ← العرض، افتراضيًا مقفول وبيتحفظ على الجهاز ده بس: بيقلل الظلال والتدرجات والمؤثرات عشان الحركة تبقى أخف من غير تقطيع على كمبيوتر ضعيف، من نفس ألوان الثيم.','كشف الحساب بقى يعرض أحدث 40 صف وزر «عرض الأقدم» موجود زي ما هو، والطباعة وPDF والتصدير وواتساب بيطلعوا كل الحركات زي ما هما. والإشعارات بقت تتحسب في وقت الخمول بدل ما تزاحم الحركة.'],
  minor:[]},
 {v:'2.0.11',date:'27 ديسمبر 2026',summary:'فحص تنسيق دقيق بالعين للبرنامج كله، وأزرار تعديل ونقل وحذف بقت مجموعة واحدة مدمجة، وإصلاح تقل التنقل وكشف الحساب.',
  major:['أزرار تعديل ونقل وحذف في كل الجداول بقت مجموعة واحدة مدمجة بحد مشترك وفواصل رفيعة، نفس الحجم والمحاذاة في كل صف وصفحة على الموبايل والكمبيوتر، بدل 3 صناديق كبيرة منفصلة.','تنسيق البرنامج كله اتفحص بالعين صفحة صفحة ونافذة نافذة على الموبايل والكمبيوتر نهاري وليلي، واتصلح اللي كان بايظ: طريقة الدفع بقت بعرض النافذة كله، وشريط فلاتر فاضي في التقرير الشهري اتشال، وفلاتر كشف الحساب بتملأ الشريط، وعناوين كروت رئيسية الموبايل وأزرار الإضافة وحركة يوم وأرقام كروت الحساب اتظبطت من غير قص أو تكسر.'],
  minor:['التنقل بقى أخف: كشف الحساب ما بقاش يرسم كل الصفوف مرتين في كل فتح، وحسابات الموردين والإشعارات بقت محفوظة مؤقتًا بدل ما تتحسب مع كل تنقل، والبلور التقيل على الأشرطة اتشال، من غير تغيير أرقام أو بيانات.']},
 {v:'2.0.10',date:'26 ديسمبر 2026',summary:'مراجعة تنسيق شاملة لكل الصفحات والنوافذ والأزرار، ورقم فاتورة المرتجع رجع إجباري ومطابق، ورقم إيصال اختياري للمورد المفعّل، وإصلاح تقل التنقل والإدخال.',
  major:['تنسيق كل الصفحات والتبويبات والنوافذ والكروت والجداول اتراجع واتوحد على الموبايل والكمبيوتر نهاري وليلي: الخانات والأعمدة موزعة على قد محتواها من غير فراغات فاضية أو محشورة، وشريط فلاتر كشف الحساب وجداوله وكروت ملخص الحساب متوازنة، والأزرار نفس النوع نفس الشكل والحجم والترتيب في كل صفحة.','رقم الفاتورة رجع في المرتجع قبل المبلغ وبقى إجباري ولازم يطابق فاتورة مسجلة عند نفس المورد، ومرتجعات كتير على نفس الرقم مسموحة. ملاحظة المرتجع الإجبارية والتأكيد قبل إتمامه زي ما هما. ورقم الفاتورة في الفاتورة بقى قبل المبلغ كمان.','رقم الإيصال في الدفع بقى إعداد اختياري لكل حساب لوحده: تفعّله للمورد اللي عايزه من بياناته، فتظهر خانته قبل المبلغ في الدفع وتعبئتها اختيارية، وباقي الموردين ما تظهرش عندهم.'],
  minor:['التنقل بين الصفحات والإدخال بقوا أخف: حسابات كانت بتتكرر على كل حركة بقت محفوظة مؤقتًا، فالفتح والتبديل والكتابة أسرع من غير تغيير شكل أو أرقام أو بيانات.']},
 {v:'2.0.9',date:'26 ديسمبر 2026',summary:'شيل خانة رقم الدفع وخانة رقم المرتجع، وملاحظة المرتجع بقت إجبارية مع تأكيد قبل ما المرتجع يتم.',
  major:['خانة رقم الدفع اتشالت من الدفع وخانة رقم المرتجع اتشالت من المرتجع، في الإضافة والتعديل والإدخال السريع على الموبايل والكمبيوتر، للموردين وموردين أخرى. أرقام الدفع والمرتجع القديمة ما بقتش تظهر في الحركات وكشف الحساب والتقارير والبحث والطباعة والتصدير وواتساب، وبياناتها نفسها محفوظة زي ما هي. رقم الفاتورة زي ما هو.','ملاحظة المرتجع بقت إجبارية: من غير ملاحظة مكتوبة المرتجع ما بيتحفظش، وبيظهر تنبيه والخانة بتتميز. وقبل ما المرتجع يتم بتطلع نافذة تأكيد فيها الحساب والتاريخ والمبلغ والملاحظة، وما بيتحفظش غير بعد التأكيد. الإدخال السريع لعدة مرتجعات له تأكيد واحد مجمع بكل السطور.'],
  minor:[]},
 {v:'2.0.8',date:'26 ديسمبر 2026',summary:'قفل سكرول الخلفية مع النوافذ، وتظبيط شكل نافذة الإضافة على الموبايل.',
  major:['لما تفتح إضافة فاتورة أو دفع أو مرتجع أو أي نافذة على الموبايل، الصفحة اللي وراها بقت ثابتة ومش بتتسكرول وانت فاتح النافذة. لو محتوى النافذة طويل، السكرول يبقى جوه النافذة بس، وبعد قفلها الخلفية ترجع طبيعية من نفس مكانها. نفس القفل شغال على الكمبيوتر وفي الإعدادات والإشعارات وكل النوافذ.'],
  minor:['شكل نافذة الإضافة على الموبايل بقى أريح: خانة رقم الفاتورة أو المرتجع أو الدفع واخدة عرض النافذة كله بدل ما كانت ضيقة ومحشورة على اليمين، والفراغات الكبيرة بين الخانات قلّت فالنافذة بقت أقصر. نفس التظبيط على إضافة حساب جديد.']},
 {v:'2.0.7',date:'26 ديسمبر 2026',summary:'شيل مفتاح مختصر / كل التفاصيل من الرئيسية، وإضافة ملء الشاشة بزر وF11.',
  major:['الرئيسية بقت على كل التفاصيل على طول: الكروت وترتيب أكبر المديونات وأحدث الحركات باينين دايمًا، ومفتاح مختصر / كل التفاصيل اتشال منها. المفتاح لسه موجود في الموردين وموردين أخرى زي ما هو.','ملء الشاشة بقى له زر فوق جنب البحث واختصار F11 على الكمبيوتر والويب والموبايل، والخروج بـEsc أو نفس الزر، من غير ما يلخبط دقة الشاشة أو التبديل بين البرامج.'],
  minor:['كارت ترتيب أكبر المديونات وكارت أحدث الحركات في الرئيسية بقوا نفس الارتفاع، من غير ما مكان أي واحد فيهم يتغير.']},
 {v:'2.0.6',date:'26 ديسمبر 2026',summary:'إصلاح وميض شكل الموبايل على الكمبيوتر لحظة الفتح أو التبديل بين البرامج.',
  major:['على الكمبيوتر الشكل بقى ثابت بشكل الكمبيوتر من أول لحظة: قبل ما الدقة المحددة تشتغل أو أثناء الرجوع للدقة الأصلية عند التبديل لبرنامج تاني، مش هيظهر التنقل السفلي ولا الكروت المكدسة بتاعة الموبايل لحظة. نسبة العرض اللي اخترتها محفوظة زي ما هي وبترجع كاملة على دقتك المحددة.'],
  minor:[]},
 {v:'2.0.5',date:'26 ديسمبر 2026',summary:'إصلاح ألوان الثيمات وفلاتر الموردين وزر «عرض الكل»، وشيل كثافة العرض وإضافة «تلقائي» للعرض.',
  major:['ألوان الثيمات العشرة اتظبطت نهاري وليلي: الخلفية والتوست وطبقات التعتيم والشريط السفلي بقوا من نفس الثيم المختار، والشريط الأخضر الغريب اللي كان بيظهر تحت في ثيمات تانية اتشال. صندوق «جاهز للاعتماد؟» في تقفيل اليوم بقى كارت مدور بلون الثيم زي باقي الكروت.','فلاتر الموردين وموردين أخرى بقت متراصة جنب بعض في صف واحد على الكمبيوتر والموبايل، وزر «عرض الكل» في أحدث الحركات بالرئيسية بقى يفتح مربع تفاصيل فوق الرئيسية زي كروت فواتير اليوم، من غير ما ينقلك لصفحة تانية.'],
  minor:['كثافة العرض اتشالت نهائيًا من الإعدادات. العرض بقى «تلقائي» يظبط النسبة حسب الشاشة، أو «يدوي» من 50% لـ150%، وبيتحفظ على الجهاز ويتطبق في شاشة الدخول وكل الصفحات. دقة الشاشة زي ما هي.']},
 {v:'2.0.4',date:'25 ديسمبر 2026',summary:'دقة شاشة زي اللعبة على الكمبيوتر، وتنسيق مظبوط على 1920×1080، والعرض بقى يدوي وكثافة بس من غير اختيارات حجم جاهزة.',
  major:['على الكمبيوتر بقى فيه اختيار «دقة الشاشة» في الإعدادات ← المظهر: «تلقائي» يعني من غير أي تغيير والبرنامج يشتغل على دقة الكمبيوتر الطبيعية، ولو اخترت دقة محددة زي 1920×1080 تشتغل والبرنامج قدامك والنافذة مالئة الشاشة، وترجع الدقة الأصلية لو بدّلت لبرنامج تاني أو صغّرت أو خرجت، وترجع المحددة لما ترجع للبرنامج. القائمة بتعرض الدقات اللي الشاشة قبلتها بس، ولو دقة فشلت يظهر سببها مكتوب تحت الاختيار.','التنسيق اتظبط على أساس 1920×1080: الكروت أقصر ومحتواها موزع وأرقامها أكبر، ومختصر الرئيسية الفراغ اتوزع فوق وتحت، وأدوات حركة يوم وتقرير فترة وتقفيل اليوم بعرض الصفحة، ورسم شهور إجمالي المديونية أعرض، من غير كروت ضخمة فاضية أو محتوى محشور على اليمين.'],
  minor:['اختيارات حجم البرنامج الجاهزة (مريح ومتوازن وواسع وأوسع وتلقائي) اتشالت نهائي، وفضل العرض اليدوي من 50% لـ150% وكثافة العرض مريح/مضغوط، وبيتحفظوا على الجهاز ويتطبقوا في شاشة الدخول وكل الصفحات. حجم آخر مستخدم القديم بيتنقل للعرض اليدوي مرة واحدة أول فتح.','سطر العرض اليدوي بقى يكتب الدقة بس، من غير الطول الفعّال اللي كان بيلخبط.']},
 {v:'2.0.3',date:'25 ديسمبر 2026',summary:'شاشة الدخول بتفتح بحجم آخر مستخدم على نفس الجهاز، والإدخال السريع بقى حسب النوع المختار: عدة فواتير أو عدة مرتجعات أو عدة دفعات.',
  major:['لو آخر واحد دخل على الكمبيوتر أو الموبايل حجمه 55%، شاشة الدخول تفتح 55% على طول. ولو آخر واحد زميلك بحجم مريح، تفتح مريحة زي ما هي. آخر مستخدم وحجمه بيتحفظوا على الجهاز بس، لا في البيانات ولا في المزامنة.','اختيار مستخدم مختلف من شاشة الدخول بيطبق حجم حسابه قبل ما يكتب كلمة السر، والرجوع لقائمة الاختيار بيرجع لحجم آخر مستخدم. الخروج والقفل التلقائي بيخلوا شاشة الدخول على حجم آخر مستخدم، وأول مرة على جهاز جديد تبقى مريحة.'],
  minor:['تغيير حجمك أو كثافتك أثناء جلستك بيحدّث حجم شاشة الدخول الجاية على الجهاز ده، وحجم وكثافة كل مستخدم زي ما هما من غير ما يتلخبطوا.','زر الإدخال السريع ونافذته وصفوفه وحفظه حسب نوع كارت الإضافة الحالي في المورد وموردين أخرى، بتاريخ كل نوع الافتراضي وطريقة دفع لكل سطر في الدفعات، وتنبيه الرقم المكرر للفواتير بس ومرتجعات نفس رقم الفاتورة طبيعية.','كلام الواجهة الأساسي من عناوين وأزرار وكروت وقوائم ما بقاش يتحدد عند الضغط والسحب، وخانات الكتابة وأرقام وبيانات كشف الحساب لسه قابلة للتحديد والنسخ.']},
 {v:'2.0.2',date:'24 ديسمبر 2026',summary:'تغيير نوع الحركة أثناء التعديل مع تظبيط التاريخ تلقائيًا، وكارت إضافة الحركة مفتوح جاهز في الموردين وموردين أخرى، وتوسيط نافذة الإعدادات في مساحة المحتوى، وكروت ثيمات أعرض وكلامها مقروء.',
  major:['في تعديل أي فاتورة أو دفع أو مرتجع تقدر تغيّر نوع الحركة نفسه من أزرار النوع، والتاريخ يتظبط تلقائيًا على تاريخ النوع الجديد حسب المورد العادي أو المستثنى أو موردين أخرى، وتقدر تعدّل التاريخ يدويًا بعدها. الرصيد السابق نوعه ثابت.','كارت «إضافة حركة» بقى مفتوح جاهز على طول في صفحة المورد وموردين أخرى كمبيوتر وموبايل، وأزرار فاتورة ودفع ومرتجع تبدّل النوع من غير قفل وفتح. بعد الحفظ يفضل الكارت مفتوحًا على نفس النوع وخانة المبلغ جاهزة للإدخال اللي بعده.','نافذة الإعدادات بقت متوسطة في مساحة المحتوى يمين وشمال وفوق وتحت، والقائمة الجانبية مصغرة أو مكبرة، من غير تغيير ارتفاع النافذة أو الفراغ تحت.'],
  minor:['كروت معاينة الثيمات بقت أعرض على الكمبيوتر والموبايل، والكلام والأرقام جواها مقروءة من غير نزول عمودي أو قص.']},
 {v:'2.0.1',date:'24 ديسمبر 2026',summary:'إصلاح تنسيق من صور الكمبيوتر عند حجم 55% والموبايل: شريط تمرير مخفي الشكل، كروت وأدوات وجداول على قد محتواها، وتقرير فترة وتقفيل يوم وإعدادات موبايل من غير قص أو نص عمودي أو كارت يتيم.',
  major:['شريط التمرير بقى مخفي الشكل في الصفحة وكل النوافذ والقوائم والإعدادات، والتمرير بالعجلة واللمس والكيبورد شغال زي ما هو في كل الأحجام والثيمات.'],
  minor:['كمبيوتر 55%: كروت وأدوات وجداول أضيق على قد محتواها، مختصر الرئيسية أضيق فعلًا، عنوان الموردين في مختصر صح، إعدادات من غير فراغ ضخم، وكشف حساب متوازن بحقول تاريخ أوضح وصفوف أقصر.','موبايل: تقرير فترة ذيوله سطر كامل من غير نص عمودي، تقفيل اليوم أزراره وحالته صفوف كاملة، تبويبات الإعدادات وأسماء الشهور كاملة، ومفيش كارت يتيم ممدود أو كلمة متكسرة من نصها.']},
 {v:'2.0.0',date:'24 ديسمبر 2026',summary:'حجم برنامج مستقل عن الشاشة لكل مستخدم، كثافة عرض، تظبيط إعدادات وصفحات وموبايل، وإصلاح تنبيهات المرتجعات وتقفيل اليوم.',
  major:[
  'رقم المرتجع عند الموردين هو رقم الفاتورة نفسها، والفاتورة الواحدة ممكن يبقى عليها أكثر من مرتجع بنفس الرقم. فحص الصحة ما بقاش يطلع تنبيه «رقم مكرر» على المرتجعات دي، ولا نافذة حل رقم مكرر لها.',
  'إدخال أو تعديل أو نقل مرتجع برقم فاتورة موجود أو مرتجع تاني بنفس الرقم ما بقاش يطلع تحذير رقم مكرر. تنبيه فاتورتين بنفس الرقم لسه شغال زي ما هو.',
  'تقفيل اليوم العادي ما بقاش يطلع تنبيه «عملية حساسة بلا سبب»، والعمليات القديمة اللي من غير سبب بقت تتجمع في تنبيه واحد واضح للمراجعة بدل تنبيهات كتير. إعادة فتح يوم مقفول لسه محتاجة سبب مكتوب.'],
  minor:['حجم البرنامج بقى لكل مستخدم على الجهاز من غير مزامنة: مريح 100% ومتوازن 85% وواسع 70% وأوسع 55% ويدوي وتلقائي، مع عرض فعّال ومعاينة وكثافة مريح/مضغوط وزر سريع في كارت المستخدم. على شاشة 1024×768 أوسع بيقرب التوزيع من عرض 1920.','الإعدادات اتبسطت: الحجم أعلى المظهر، مقاس الورق في الصيدلية بدل تبويب طباعة مستقل، حول البرنامج والتحديثات وإيه الجديد في مكان واحد، والاختصارات في المساعدة.','مختصر الرئيسية بقى أضيق بملخص محتاج انتباهك، والصفحات والتقارير وتقفيل اليوم والجانبي اتظبطوا على العرض الواسع والموبايل من غير فراغ وتكرار.']},
 {v:'1.2.10',date:'24 ديسمبر 2026',summary:'تظبيط كامل لتنسيق كل الصفحات كمبيوتر وموبايل: كروت على قد محتواها بفواصل واضحة، أدوات وجداول مرتبة، تبويب بيانات أوضح، وكل الأوقات 12 ساعة ص/م.',
  major:[
  'بقى فيه فاصل بصري واضح بين كروت الملخص والجدول اللي تحتها في حركة يوم وكل الصفحات المشابهة، في كل الثيمات العشرة نهاري وليلي، كمبيوتر وموبايل.',
  'الخط الأبيض اللي كان باين جنب القائمة الجانبية اتشال، والقائمة الفرعية في الوضع المصغر بقت واحدة بس في المرة وبتقفل لو فتحت غيرها أو ضغطت براها.',
  'كل الأوقات في البرنامج بقت 12 ساعة ص/م، زي «متزامن 11:36 م»، في المزامنة والسجلات والتقفيل والنسخ الاحتياطية وكل مكان.'],
  minor:[
  'حارس التنسيق بقى يفحص الفاصل والحد والسطح بين الكروت والجداول جوه الغلافات الوسيطة وفي كل الثيمات، ويلقط الخط الأبيض جنب الجانبي وفتح قائمتين فرعيتين معًا وأي وقت 24 ساعة ظاهر.']},
 {v:'1.2.9',date:'23 ديسمبر 2026',summary:'إصلاح لزق كروت الملخص في الجداول والرسم والشرح، وأفاتار المستخدم بقى زي أفاتار تسجيل الدخول.',
  major:[
  'بقى فيه فاصل واضح بين كارت الملخص والجدول أو الرسم أو سطر الشرح اللي تحته في تقرير فترة وتوقع الدفعات وإجمالي المديونية وكل الصفحات المشابهة، كمبيوتر وموبايل.',
  'رسم إجمالي المديونية بقى أوضح وعلى قد مساحته من غير فراغ ضخم، والدائرة الصفراء في كارت المستخدم اتبدلت بنفس أفاتار تسجيل الدخول.'],
  minor:[
  'حارس التنسيق بقى يلقط لزق الكارت أو الجدول أو الرسم أو الشرح في العنصر اللي تحته، وأعمدة الرسم الصغيرة على مساحتها، وأي أفاتار مستخدم مختلف عن أفاتار تسجيل الدخول.']},
 {v:'1.2.8',date:'23 ديسمبر 2026',summary:'الكروت والتنسيق اتراجعوا بالنظر على كل الصفحات موبايل وكمبيوتر، وأدوات الورق كلها بقت في كشف الحساب بس.',
  major:[
  'الكروت بقى بينها مسافة واضحة وعلى قد محتواها من غير فراغ ضخم، وعناوين الحقول ما بقتش مزنوقة، وكروت الفراغ اتضغطت، والشريط السفلي النشط بقى مقروء بوضوح.',
  'الطباعة وPDF والتصدير Excel/CSV وواتساب بقوا في تبويب كشف الحساب فقط، واتشالوا من كل الصفحات والقوائم والنوافذ التانية. كشف الحساب فضل فيه الكل حسب الفلتر والفترة وصلاحية «تصدير ومشاركة».'],
  minor:[
  'كل الصفحات والتبويبات والنوافذ والقوائم اتراجعت بالنظر موبايل وكمبيوتر نهاري وليلي، مختصر وكل التفاصيل، بخط البرنامج وببيانات فاضية وقليلة وكتيرة.',
  'حارس التنسيق بقى يلقط الكروت اللازقة والفراغ الضخم وعناوين الحقول المزنوقة وضعف تباين الشريط السفلي وأي أداة ورق بره كشف الحساب.']},
 {v:'1.2.7',date:'23 ديسمبر 2026',summary:'تنسيق كل الصفحات اتراجع بالنظر واتصلح، والشريط العلوي والجانبي بقوا أخف وأوضح، وPDF بقى في كشف الحساب بس.',
  major:[
  'الشريط العلوي بقى لشغل اليوم بس: الرجوع واسم الصفحة والبحث والإشعارات وحالة المزامنة. الإعدادات والمساعدة اتنقلوا للشريط الجانبي على الكمبيوتر و«المزيد» على الموبايل من غير تكرار.',
  'الشريط الجانبي اتظبط مكبر ومصغر: اسم الصيدلية وكارت المستخدم والخروج بمسافات واضحة، وكل أيقونة في الوضع المصغر ليها تسمية.',
  'PDF بقى في تبويب كشف الحساب فقط، والطباعة والتصدير والواتساب اتشالوا من قوائم الموردين وموردين أخرى.'],
  minor:[
  'كل الصفحات والتبويبات والنوافذ والقوائم اتراجعت كمبيوتر وموبايل نهاري وليلي بخط البرنامج: مفيش كلام طالع برا الصندوق ولا كروت لازقة أو متداخلة ولا جداول خارج الشاشة.',
  'أرقام الكروت والجداول وأدوات التقارير وحركة يوم وتقفيل اليوم بقت أوضح، واسم الصيدلية الطويل بيظهر كامل من غير قص.',
  'اتضاف حارس تنسيق دائم للاختبارات يوقف النشر لو رجع قص أو تداخل أو كلام خارج صندوقه في أي صفحة.']},
 {v:'1.2.6',date:'23 ديسمبر 2026',summary:'إصلاح شامل بعد فحص البرنامج كله: أمان البيانات والمزامنة والصلاحيات، تقفيل وتقارير أوضح، وتنسيق أنضف وPDF في الصفحات المهمة بس.',
  major:[
  'تنبيهات فحص الصحة بقت بتقول المشكلة بالتفصيل وزر «حل المشكلة» بيصلحها من مكانها، زي الرقم المكرر والعملية الحساسة اللي من غير سبب.',
  'سلة المحذوفات واسترجاع النسخ والنسخ الاحتياطي بقوا أأمن: الاسترجاع بمعاينة قبل/بعد وسبب ونسخة قبلية، والنسخ المحلية على الويب والموبايل ليها قائمة تقدر تسترجع منها.',
  'تعارضات المزامنة ما بتتدمجش بصمت: تعديل نفس المبلغ أو نقل حركة ضد تعديلها أو تقفيل يوم ضد حركة جديدة بيطلب قرار واضح بدل رقم غلط أو حركة مكررة.',
  'صلاحية «تصدير ومشاركة» مستقلة للموظفين لExcel وCSV وواتساب وPDF، وبحث الإعدادات والمدير المؤقت بقوا محروسين في التنفيذ مش بالإخفاء بس.'],
  minor:[
  'تقفيل اليوم بمعادلة ثابتة: مديونية قبل اليوم + صافي حركات يوم الشغل = بعد اليوم، وأي فرق مع الرئيسية باين في بنود تسوية، ولقطة الاعتماد محفوظة وتظهر بعد القفل وإعادة الفتح.',
  'تقرير فترة والتصدير وواتساب بقوا ماشيين مع البحث والفلتر والفترة الظاهرة، وإشعار نقص الإدخال وعبور 2 الفجر اتظبطوا من غير ما يضيع إدخال غير محفوظ.',
  'التنسيق اتراجع كمبيوتر وموبايل نهاري وليلي: كروت أقصر ومتساوية، قوائم ما بتختفيش، ألوان الفواتير والدفع والمرتجعات ثابتة المعنى، وأهداف اللمس أوضح.',
  'زر PDF بقى في الصفحات المهمة بس: كشف الحساب وحركة يوم وتقفيل اليوم وإجمالي المديونية وتقرير فترة وتوقع الدفعات، واتشالت أزرار وكروت مكررة ملهاش لازمة واتدمج السجلان في سجل مرجعي واحد.'],
  cancelled:['PDF في الصفحات المهمة اتغير: PDF بقى في كشف الحساب فقط في 1.2.7، والطباعة والتصدير والواتساب بقوا في كشف الحساب فقط في 1.2.8.']},
 {v:'1.2.5',date:'22 ديسمبر 2026',summary:'إلغاء توزيع الدفع والمرتجع على الفواتير، والتسجيل بقى يحفظ مباشرة من غير نافذة توزيع.',
  minor:[
  'تسجيل وتعديل الدفع والمرتجع بيتحفظ على طول من غير خطوة توزيع على أقدم فاتورة.',
  'اتشال سطر المتبقي من كشف الحساب، والرصيد والمتأخرات زي ما هما.']},
 {v:'1.2.4',date:'22 ديسمبر 2026',summary:'تقفيل اليوم بقى صفحة مراجعة وقرار مختلفة عن حركة يوم، وفلتر كشف الحساب بقى كامل: كل الحركات أو الفواتير أو المرتجعات أو الدفع فقط.',
  minor:[
  'صفحة تقفيل اليوم بتعرض مديونية الموردين قبل حركات يوم الشغل وبعدها وفرق اليوم، وملخص كل حساب اتحرك في اليوم لوحده، والموردين مفصولين عن موردين أخرى.',
  'الناقص وفحص الصحة وحالة المزامنة باينين فوق بشكل مختصر، وتنبيهات الصحة المتكررة بتتجمع في سطر واحد بعدد مرات تكرارها، وتفاصيلها بتوريك الحساب والحركة والوقت عشان تراجعها.',
  'حركات اليوم التفصيلية موجودة للمراجعة قبل اعتماد القفل، وزر الاعتماد ثابت تحت الصفحة.',
  'قائمة «عرض» في كشف الحساب بقت كاملة: كل الحركات، الفواتير فقط، المرتجعات فقط، الدفع فقط، والإجمالي والطباعة وPDF والتصدير ماشيين مع الاختيار والفترة.',
  'صفحة حساب المورد بقت تبويبين بس: كشف الحساب والتقرير الشهري، واتلغى تبويب الفواتير والمرتجعات لأن فلتر كشف الحساب بيغطيه.']},
 {v:'1.2.3',date:'22 ديسمبر 2026',summary:'على الموبايل، دخول Google بيتحاول وقت صفحة البدء عشان المزامنة تجهز من غير ما تدوس أيقونة المزامنة.',
  minor:[
  'أول ما تفتح البرنامج على الموبايل وتظهر صفحة البدء (Load)، البرنامج بيحاول يجدد دخول Google ويجهز المزامنة لوحده، من غير ما يعطّل الفتح.',
  'لو Google احتاج لمسة، التجديد بيكمل تلقائيًا مع ضغطة «دخول» أو أول لمسة، ومش بيكرر شاشة Google.']},
 {v:'1.2.2',date:'22 ديسمبر 2026',summary:'موردين أخرى كل حركتها بتاريخ النهاردة، والموردون العاديون زي ما هما.',
  minor:[
  'فاتورة ومرتجع ودفع موردين أخرى بيتسجلوا بتاريخ النهاردة على طول، من غير تاريخ امبارح.',
  'حركة يوم بتعرض حركة موردين أخرى بتاريخ اليوم نفسه بس، فمش هتتكرر في يومين.',
  'الموردون العاديون زي ما هما: فاتورة ومرتجع بتاريخ امبارح، والمستثناة والدفع بتاريخ النهاردة.']},
 {v:'1.2.1',date:'22 ديسمبر 2026',summary:'زر رجوع للصفحة السابقة وإلغاء أنيميشن التنقل لتسريع البرنامج.',
  minor:[
  'زر رجوع ثابت فوق بيرجعك للصفحة اللي دخلت منها خطوة خطوة، وبيفتكر البحث والفلتر وموضعك في الصفحة.',
  'أنيميشن التنقل بين الصفحات اتلغى، فالصفحة تفتح على طول من غير حركة تستناها.']},
 {v:'1.2.0',date:'21 ديسمبر 2026',summary:'تكامل كامل: تقفيل يوم، سجل تدقيق، تقارير مجمعة وتوقع دفعات، وصفحة دخول بالثيمات (اتلغى اختيار الثيم منها بعدين).',
  cancelled:['اختيار الثيم من صفحة الدخول اتلغى بعدين: صفحة الدخول بتتبع الثيم المحفوظ، والتغيير من الإعدادات ← المظهر بس.'],
  major:[
  'تقفيل اليوم: مراجعة فواتير ودفع ومرتجع والناقص وفحص الصحة والمزامنة، والاعتماد يقفل إضافة وتعديل وحذف ونقل حركات يوم الشغل على كل الأجهزة بعد المزامنة. إعادة الفتح للمدير بس وبسبب مكتوب.',
  'سجل تدقيق موحد: من عمل إيه ومتى والقيمة قبل وبعد، وسبب مكتوب للحساس بس (حذف، إعادة فتح، تغيير مبلغ أو تاريخ حركة قديمة).',
  'صفحة الدخول بتتغير حسب الثيمات العشرة نهاري وليلي وتلقائي، واختيار الثيم منها بيكمل جوه البرنامج.'],
  minor:[
  'التقارير اتجمعت تحت عنصر واحد: إجمالي المديونية وتقرير فترة وتوقع الدفعات خلال 7 و30 يوم.',
  'حركة يوم شاملة الموردين وموردين أخرى مع فلتر نطاق، و«موردين أخرى» بقت الاسم في كل مكان.',
  'زر «+ مرتجع» مباشر في الرئيسية وورقة إضافة الموبايل.',
  'فحص صحة البيانات في تقفيل اليوم والإعدادات، وتنبيه تحديث وتحديث يدوي بعد نسخة احتياطية من غير تحديث صامت.']},
 {v:'1.1.1',date:'21 ديسمبر 2026',summary:'إصلاحات تنسيق وحجم على الموبايل والكمبيوتر، وأيقونة مزامنة واضحة الحالات.',
  minor:[
  'أيقونة المزامنة بقت واضحة من نظرة واحدة: صح خضرا لما المزامنة تتم، وساعة برتقالية لو لسه فيه تغييرات مستنية، ودوران وهي شغالة، وعلامة حمرا لو وقفت أو مفيش نت، ومعاها وقت آخر مزامنة.',
  'صفحة المورد: كارت إضافة البيانات مقفول وبيفتح بس لما تضغط «+ فاتورة» أو «+ دفع» أو «+ مرتجع»، والنوع بيظهر ثابت من الزر اللي ضغطته.',
  'حجم البرنامج بقى طبيعي على الموبايل والكمبيوتر، وإعدادات الموبايل بقت شريط تبويبات واحد والمحتوى باين تحته، و«المزيد» اتشال منها المكرر.',
  'زر PDF والسهم اتظبط شكلهم في أماكنهم في كل الصفحات.'],
  cancelled:['PDF في كل الصفحات اتغير بعدين: PDF والطباعة والتصدير والواتساب بقوا في تبويب كشف الحساب فقط، واتشالوا من كل الصفحات والقوائم والنوافذ التانية.']},
 {v:'1.1.0',date:'21 ديسمبر 2026',summary:'شكل جديد كامل بهوية بنفسجي ليلي وذهبي، ويوم شغل بيقلب 2 الفجر، وإشعارات أبسط، من غير تغيير الحسابات أو المزامنة أو البيانات.',
  major:[
  '10 ثيمات تدرجية كاملة من إعدادات المظهر، الأساسي بنفسجي ليلي وذهبي، وكل ثيم له نهاري وليلي والمعاينة المصغرة بتطبّق فورًا واختيارك بيتحفظ.',
  'الرئيسية بقت مالية الصفحة: إجمالي المديونية والمتأخرات وموردين أخرى وفواتير ودفعات ومرتجعات اليوم، والضغط على أي كارت يفتح تفاصيله في مربع فوق الصفحة، و«كل التفاصيل» فيها ترتيب أكبر المديونات وأحدث الحركات.',
  'يوم الشغل بيخلص 2 الفجر مش 12 بالليل: لو بتسجل بعد نص الليل التاريخ يفضل على يوم الشغل لحد 2 الفجر، ووقت التبديل ووقت فحص الإدخال قابلين للتعديل من الإعدادات.',
  'الإشعارات بقت نوعين بس: نقص إدخال فواتير أو مدفوعات يوم الشغل بعد وقت الفحص، ومديونية مورد عدّت «حد تنبيه المديونية» اللي بتحدده له في بياناته.'],
  minor:[
  'شريط علوي باسم الصيدلية وأيقونات بس للمساعدة والإشعارات والإعدادات، وقائمة جانبية قابلة للتصغير فيها الرئيسية والحسابات (الموردين وموردين أخرى) وحركة يوم وإجمالي المديونية.',
  'إعدادات مودرن بـ8 تبويبات وبحث سريع وشريط حفظ، ومنطقة خطر آخر تبويب مقفولة بكلمة سر المدير.',
  '«مختصر / كل التفاصيل» مفتاح منزلق واحد مشترك بين الرئيسية والموردين وموردين أخرى وبيتحفظ اختيارك.',
  'على الموبايل تنقل سفلي: الرئيسية والحسابات وإضافة وحركة يوم والمزيد، و«الحسابات» بتفتح الموردين على طول والتبويبان جوه الصفحة، والجداول كروت مضغوطة من غير قص والزوم بصابعين مقفول.',
  'أيقونة جديدة بنفسجي وذهبي بهوية الدفتر والعلامة.']},
 {v:'1.0.0',date:'21 ديسمبر 2026',summary:'أول إصدار من «دفتر الصيدلية»: حسابات الموردين والموردين الأخرى والفواتير والدفعات والمرتجعات والمتأخرات، بمزامنة Google Drive ونسخ احتياطي وصلاحيات موظفين وطباعة وPDF وتصدير Excel.',
  minor:[
  'حركة يوم وإجمالي المديونية وتقرير فترة وكشف حساب لكل مورد، وإدخال سريع حسب النوع: عدة فواتير أو مرتجعات أو دفعات، ولصق من Excel.',
  'يوم الشغل بمنطق التواريخ الخاصة: فواتير الشركات العادية والمرتجعات بتاريخ امبارح، وفواتير الشركة اللي مفعّل لها «فواتيرها بتاريخ اليوم» والدفع بتاريخ النهاردة.']}
];
function showNew(){
 var h='<div style="color:var(--mute);font-size:13px">الإصدار الحالي: <b class="num">'+esc(APPV)+'</b>. الإصدارات الأقدم مطوية، وأي بند اتلغى أو اتغير بعدين موسوم.</div>';
 VERS.forEach(function(x,xi){
  var cur=x.v===APPV,body='';
  if(x.summary)body+='<p class="vsum">'+esc(x.summary)+'</p>';
  if(x.major&&x.major.length)body+='<h4 class="vsec">التغييرات والإصلاحات الكبيرة</h4><ul class="newl">'+x.major.map(function(t){return '<li>'+t+'</li>'}).join('')+'</ul>';
  if(x.minor&&x.minor.length)body+='<h4 class="vsec">إصلاحات صغيرة</h4><ul class="newl">'+x.minor.map(function(t){return '<li>'+t+'</li>'}).join('')+'</ul>';
  if(x.items&&x.items.length)body+='<ul class="newl">'+x.items.map(function(t){return '<li>'+t+'</li>'}).join('')+'</ul>';
  if(x.cancelled&&x.cancelled.length)body+='<ul class="newl">'+x.cancelled.map(function(t){
   return '<li><span class="sensTag">اتلغى/اتغير بعدين</span> '+esc(t)+'</li>'}).join('')+'</ul>';
  var head='الإصدار <span class="num">'+x.v+'</span>'+(x.date?' — '+esc(x.date):'')+(cur?' <span class="vcur">الحالي</span>':'');
  h+=cur?('<h3 class="vh">'+head+'</h3>'+body)
        :('<details class="vold"><summary class="vh">'+head+'</summary>'+body+'</details>');
 });
 dlg('قائمة إيه الجديد',h,[['تمام','']]);}
function newCheck(){try{var k='ledger-seen-ver';if(localStorage.getItem(k)===APPV)return;localStorage.setItem(k,APPV);if(!localStorage.getItem('ledger-tour-v1'))return;if(dlgEl.style.display!=='flex')showNew()}catch(e){}}

function guideHtml(){var _wc=workCfg(),_ds=clock12(_wc.dayStart),_dc=clock12(_wc.dayEntryCheck);var G=[
 ['زر الرجوع','زرار السهم اللي في أول الشريط العلوي بيرجعك للصفحة اللي دخلت منها خطوة خطوة: لو فتحت مورد من قائمة الموردين هترجع لنفس القائمة بنفس البحث والفلتر، ولو دخلت من البحث أو الرئيسية أو التقارير هترجع لمكان ما جيت. لو مفيش صفحة قبل كده الزرار بيبقى باهت. وزر الرجوع في الموبايل والمتصفح بيمشي بنفس السجل.'],
 ['الشريط العلوي والجانبي','الشريط العلوي فيه أدوات الشغل اليومي بس: سهم الرجوع، واسم الصفحة الحالية وسياقها، وشارة واضحة ثابتة «يوم الشغل: التاريخ» في الجنب التاني من الشريط العلوي على الكمبيوتر وجواها أيقونة المزامنة على الشمال، وجوه «المزيد» على الموبايل، والبحث والإشعارات. الإعدادات والمساعدة تحت القائمة الجانبية على الكمبيوتر ومن «المزيد» على الموبايل، ودخول المدير المؤقت للموظف من نفس المكان. اسم الصيدلية على الكمبيوتر في القائمة الجانبية بس، وعلى الموبايل فوق في الشريط العلوي. القائمة الجانبية تتكبر وتتصغر من زر التصغير تحتها، وكارت المستخدم تحتها فيه الاسم والإصدار والخروج.'],
 ['العرض ودقة الشاشة','العرض من الإعدادات ← المظهر: «تلقائي» يظبط النسبة حسب الشاشة، أو «يدوي» تكتب الرقم بنفسك في خانة النسبة أي رقم صحيح من 50% لـ150% زي 63، وأزرار ناقص وزائد (وCtrl مع + و−) تحرّك خمسة خمسة من الرقم الحالي، فـ63 تبقى 68 أو 58، من غير اختيارات حجم جاهزة ولا كثافة عرض؛ وبيتحفظ على الجهاز وبيتطبق في الدخول وكل الصفحات. دقة الشاشة تلقائية افتراضيًا، وتلقائي يعني البرنامج يشتغل على دقة الكمبيوتر الطبيعية من غير ما يغيّر أي حاجة. لو حددت دقة بنفسك من الإعدادات ← المظهر، تشتغل والبرنامج قدامك وترجع الأصلية أول ما تبدّل لبرنامج تاني أو تصغّر أو تخرج، من غير تغيير دائم في الويندوز. لو الدقة المحددة مش مدعومة على الشاشة، البرنامج يفضل على الدقة الأصلية ويعرض سببًا مفهومًا. ملء الشاشة بـF11، والخروج بـEsc أو F11 تاني. مقاس الورق في تبويب الصيدلية، واختصارات الكيبورد في المساعدة.'],
 ['البداية','من الرئيسية اضغط «+ مورد جديد»، واكتب اسم المورد. لو عليك له فلوس من قبل، اكتبها كرصيد سابق واختار «عليّا له». حسابات تحت التصريف والمستلزمات ضيفها من «موردين أخرى».'],
 ['تسجيل فاتورة أو دفع','أسرع طريقة: زرار «+ فاتورة» أو «+ دفع» من الرئيسية يمين فوق الكروت، وعلى الموبايل زرار + اللي تحت. تختار المورد وتكتب التاريخ ورقم الفاتورة قبل المبلغ (للفاتورة والمرتجع؛ الدفع بلا خانة رقم إلا لو فعّلت «رقم الإيصال في الدفع» للحساب من بياناته، فتظهر خانة رقم إيصال اختيارية عند الدفع له بس، ورقم المرتجع هو رقم فاتورة البيع المرتبطة بيه ولازم يكون فاتورة موجودة عند المورد ده، وملاحظة المرتجع إجبارية وبعدها تأكيد قبل ما يتم)، أو افتح حساب المورد أو موردين أخرى وسجّل من كارت «إضافة حركة» المفتوح جاهز على طول؛ أزرار فاتورة ودفع ومرتجع تبدّل النوع، وبعد الحفظ الكارت يفضل مفتوح على نفس النوع للإدخال اللي بعده. التاريخ بيفتح جاهز: للموردين الفاتورة والمرتجع على امبارح (والشركة اللي مفعّل لها «فواتيرها بتاريخ اليوم» من بيانات الحساب فواتيرها على النهاردة) والدفع على النهاردة، وموردين أخرى الفاتورة والمرتجع والدفع كلهم على النهاردة. ولو بتعدّل حركة موجودة، أزرار فاتورة ودفع ومرتجع تغيّر نوعها نفسه والتاريخ يتظبط تلقائيًا على النوع الجديد وتقدر تعدّله يدويًا بعدها؛ الرصيد السابق نوعه ثابت. في خانة التاريخ تقدر تكتب 24 بس ليوم 24 من الشهر ده، وفي خانة المبلغ تقدر تكتب عملية زي 1200+350.'],
 ['كروت الرئيسية','الرئيسية مالية الصفحة: إجمالي المديونية للموردين والمتأخرات جنبه، وموردين أخرى كارت عريض تحتهم، وفواتير ودفعات ومرتجعات اليوم. الضغط على إجمالي المديونية يفتح صفحة الموردين، وموردين أخرى تفتح صفحتها، وباقي الكروت تفتح مربع تفاصيل فوق الصفحة بزر إغلاق تحت. كروت اليوم للموردين بس وبمنطق يوم الشغل: فواتير الشركات العادية والمرتجعات بتاريخ اليوم اللي قبله، وفواتير الشركة اللي بتاريخ اليوم والدفع بتاريخ نفس اليوم. موردين أخرى مش داخلة في كروت اليوم، وحركتها في حركة يوم بتاريخ نفس اليوم. وتحت الكروت ترتيب أكبر المديونات (كل الموردين مرتبين) وأحدث الحركات بعدد الموردين نفسه، فالكارتين بيكبروا مع بعض ويمتلوا من غير فراغ.'],
 ['حركة يوم','من «حركة يوم» تشوف حركات يوم الشغل اللي تختاره، وبأزرار اليوم السابق واليوم واليوم التالي تتنقل بين الأيام. فوق الجدول اليوم والنطاق (الكل أو الموردين أو موردين أخرى) ونوع الحركة، وتاريخ كل حركة في عمود لوحده باليوم والتاريخ على سطر واحد. للموردين فواتير الشركات العادية والمرتجعات بتاريخ اليوم اللي قبله وفواتير الشركة اللي بتاريخ اليوم والدفع بتاريخ نفس اليوم، وموردين أخرى كل حركتها بتاريخ نفس اليوم.'],
 ['الإدخال السريع','جوه حساب المورد أو موردين أخرى، الإدخال السريع حسب النوع المختار في كارت الإضافة: عدة فواتير أو عدة مرتجعات أو عدة دفعات مرة واحدة، بتاريخ النوع الافتراضي، وطريقة دفع لكل سطر في الدفعات، أو تلصقها من Excel. الفواتير والمرتجعات لها خانة رقم الفاتورة قبل المبلغ، ورقم مرتجع لازم يطابق فاتورة عند نفس المورد وملاحظته إجبارية في كل سطر وقبل الحفظ بيطلع تأكيد واحد بكل السطور. الدفع بلا رقم إلا لو فعّلت رقم الإيصال للحساب.'],
 ['مراجعة المورد','جوه حساب المورد في تبويب كشف الحساب، فوق الجدول، شريط «آخر مراجعة» وزر «مراجعة جديدة». المراجعة من غير معاد ثابت: وقت ما كشف المورد يوصلك، يومي أو أسبوعي أو شهري، اكتب تاريخ الكشف ورصيد المورد أو اضغط «مطابق» لو رصيد كشف المورد زي رصيد البرنامج، وعلّم على كل حركة موجودة في كشفه، وفيه تعليم الكل وبحث برقم الفاتورة وإضافة حركة ناقصة وتعديل مبلغ من نفس النافذة. اللي ما يتعلمش هو الفرق ويفضل باين ويترحّل للمراجعة الجاية، والمتعلم بس يروح في «عرض الأقدم». لو فيه فرق جنيه أو أكتر اختار سببه بس (توقيت أو غلط عندنا أو غلط عند المورد) قبل الاعتماد، وفرق الكسور اللي أقل من جنيه متجاهل وما يوقفش الاعتماد ولا يطلب سبب. الاعتماد والتراجع للمدير بس والموظف يشوف آخر مراجعة بس. أي حركة قبل آخر مراجعة تتضاف أو تتعدل أو تتمسح بعدها يظهر لها تنبيه «بعد المراجعة» وما تضيعش في الأقدم، وتقدر تتراجع عن آخر مراجعة من نفس الشريط. الطباعة وPDF والتصدير وواتساب ماشيين مع فلتر وفترة الكشف زي ما هما.'],
 ['فلتر كشف الحساب','جوه حساب المورد تبويبين بس: كشف الحساب والتقرير الشهري. قائمة «عرض» في كشف الحساب فيها كل الحركات أو الفواتير فقط أو المرتجعات فقط أو الدفع فقط. الاختيار ماشي مع فترة «من تاريخ / إلى تاريخ»، والإجمالي والطباعة وPDF وواتساب والتصدير وتصدير Excel/CSV بيطلعوا بنفس الاختيار.'],
 ['المتأخرات ومدة السداد','مدة السداد بتتحدد لكل مورد من «بيانات الحساب» ← مدة السداد، بالأيام أو بالأسابيع. بالأيام: ميعاد دفع كل فاتورة هو تاريخها + عدد الأيام. بالأسابيع: فواتير كل أسبوع (من الجمعة للخميس) ميعاد دفعها بعد عدد الأسابيع. اللي عدّى ميعاده ولسه ما اتدفعش بيظهر في المتأخرات باللون الأحمر.'],
 ['الرصيد الحالي'+hintH(TIP_B),'لو الرصيد بالسالب، يبقى ليك فلوس عند الحساب بدل ما يكون عليك.'],
 ['المتأخرات'+hintH(TIP_AR),'من كارت «المتأخرات» في صفحة المورد تقدر تفتح تفاصيل مواعيد السداد.'],
 ['إجمالي المديونية','من «التقارير» في القائمة الجانبية على الكمبيوتر، أو «المزيد» على الموبايل (أو Alt + 3) تفتح الإجمالي الكلي للموردين وموردين أخرى ورسم حركة الموردين بس آخر 6 شهور وجدول حركة آخر 12 شهر لكل الحسابات، وجنبها في التقارير «تقرير فترة» و«خطة سداد المتأخرات».'],
 ['الإشعارات','الجرس فوق بيوريك نوعين بس: لو لسه ما اتدخلتش فواتير أو مدفوعات يوم الشغل بعد وقت الفحص (حاليًا من '+_dc+' لحد آخر وقت لتقفيل اليوم '+_ds+'، وقابل للتعديل من الإعدادات ← الصيدلية) والضغط عليه يفتح نموذج التسجيل، ولو مديونية مورد عدّت «حد تنبيه المديونية» اللي بتحدده له في بيانات الحساب والضغط عليه يفتح حسابه.'],
 ['الدفع والمرتجع','الدفع بيتسجل كاش أو تحويل وبلا خانة رقم، إلا لو فعّلت «رقم الإيصال في الدفع» لحساب معين من بياناته (مورد أو مورد أخرى)، فتظهر له خانة «رقم الإيصال (اختياري)» عند تسجيل الدفع وتعبئتها اختيارية ويظهر الرقم في كشف الحساب لو اتكتب. المرتجع مرتبط بفاتورة بيع: رقم الفاتورة إجباري قبل المبلغ ولازم يطابق فاتورة مسجلة عند نفس المورد، ومرتجعات كتير على نفس الرقم عادي، وملاحظته إجبارية ولازم تأكيد قبل ما يتم. في حساب المورد كارت «إضافة حركة» مفتوح جاهز؛ اضغط «+ دفع» لتبديل النوع إلى «دفع»، وبعدها اختار طريقة الدفع. النوع بيتحدد من الأزرار بس ومش بيتغير من خانة النوع.'],
 ['الطباعة وPDF والتصدير والواتساب','أدوات الورق كلها في تبويب كشف الحساب فقط: حفظ PDF وطباعة وتصدير Excel وCSV ونص واتساب، ماشيين مع فلتر وفترة الكشف الظاهرين، وتقدر تبعت الكشف واتساب لو رقم التليفون متسجل. مفيش طباعة ولا تصدير ولا واتساب في أي صفحة أو تبويب أو نافذة تانية، بما فيها التقرير الشهري وقوائم الموردين وموردين أخرى وحركة يوم وتقفيل اليوم وإجمالي المديونية وتقرير فترة وخطة سداد المتأخرات والدليل والإعدادات وأرشيف السنين. مقاس الورق في الإعدادات ← الصيدلية بيخدم طباعة وPDF كشف الحساب بس. PDF والتصدير والواتساب بصلاحية «تصدير ومشاركة»؛ من غيرها كشف الحساب بيبقى فيه «طباعة» بس.'],
 ['المزامنة والنسخ الاحتياطي','حالة المزامنة في الشريط العلوي بس: على الكمبيوتر أيقونتها جوه شارة يوم الشغل على الشمال وبتلف وقت المزامنة ونقطة صغيرة بتوضح الحالة ووقت آخر مزامنة بيظهر لما تقف عليها، وعلى الموبايل أيقونة في الشريط العلوي بنفس النقطة، والضغط عليها يحدّث المزامنة دلوقتي. إدارة الاتصال والمزامنة التلقائية وحفظ نسخة بإيدك من الإعدادات ← المزامنة والنسخ، واسترجاع نسخة قديمة من «منطقة الخطر» آخر تبويب في الإعدادات ومقفولة بكلمة سر المدير. أزرار «مزامنة دلوقتي» و«حفظ نسخة» اللي في تقفيل اليوم وفحص الصحة إجراء سياقي وقت المراجعة بس، مش مكان إدارة تاني. على الموبايل والويب النسخ المحلية محفوظة على الجهاز وتتسترجع من قائمة النسخ في منطقة الخطر، وعلى الكمبيوتر في فولدر النسخ.'],
 ['الموظفين والصلاحيات','من الإعدادات ← الحسابات والصلاحيات ← الموظفين والصلاحيات تضيف موظف وتحدد له 6 صلاحيات: تسجيل فواتير ودفع ومرتجعات (وإدخال سريع)، تعديل الحركات، حذف الحركات، إضافة موردين وتعديل بيانات الحسابات، حذف الحسابات، وتصدير ومشاركة (Excel وCSV وواتساب وPDF). الرؤية للكل افتراضيًا، ونقل حركة محتاج تعديل وحذف مع بعض. أغلب الأزرار غير المسموحة بتختفي من قدام الموظف، وأزرار «+ فاتورة/دفع/مرتجع» في صفحة الحساب بتفضل ظاهرة والضغط عليها بيرفض لو مفيش صلاحية تسجيل. الموظف ما بيفتحش تبويبات المدير (الحسابات والصلاحيات، المزامنة والنسخ، البيانات، منطقة الخطر) ولا بحث الإعدادات بيوريهاله، وجولة الشرح بتتظبط على دوره.'],
 ['الأمان والقفل','القفل التلقائي ومدة دخول المدير المؤقت للموظف من كارت «الأمان» في تبويب «الحسابات والصلاحيات» نفسه. دخول المدير المؤقت بيفتح صلاحيات المدير للمدة المحددة بس وبعدها بيرجع الموظف لصلاحياته.'],
 ['سلة المحذوفات','الحركات والحسابات المحذوفة بتروح سلة المحذوفات في الإعدادات ← منطقة الخطر، وتقدر تسترجعها منها خلال 30 يوم. مفيش حذف نهائي يدوي من السلة؛ اللي عدى عليه 30 يوم بيتحذف نهائيًا تلقائيًا عند فتح البرنامج.'],
 ['حفظ الإعدادات','اسم الصيدلية واللوجو ويوم الشغل ووقت فحص الإدخال والقفل التلقائي ومدة المدير المؤقت بيعدوا على شريط الحفظ: معاينة بس لحد ما تدوس «حفظ»، و«تراجع» أو قفل الإعدادات بيرجع آخر محفوظ، ومفيش حاجة منهم بتتكتب في البيانات قبل الحفظ. الثيمات والعرض ومقاس الورق تفضيلات على الجهاز وبتطبق وتتحفظ فورًا للمدير والموظف من غير شريط حفظ.'],
 ['يوم الشغل','يوم الشغل يدوي: يبدأ من لحظة تقفيل اليوم اللي قبله ويفضل مفتوحًا لحد ما تقفّله بنفسك من «تقفيل اليوم»، وساعتها يبدأ يوم شغل جديد على طول. تاريخ يوم الشغل باين في شارة واضحة «يوم الشغل: التاريخ»: على الكمبيوتر في الجنب التاني من الشريط العلوي في كل الصفحات، وعلى الموبايل أول قائمة «المزيد». آخر وقت للتقفيل حاليًا '+_ds+': لو عدّى واليوم لسه مفتوح، هيظهر إشعار إجباري ويرجع كل 5 دقائق لو اخترت «مشاهدة بس» أو قفلته لحد ما تقفّل اليوم فعلًا، ومش هتقدر تضيف أو تعدّل أو تحذف أو تنقل أي حاجة لحد التقفيل، والمشاهدة والبحث والطباعة والتصدير شغالين. وإشعار نقص الإدخال يفحص من '+_dc+'. الوقتين قابلين للتعديل من الإعدادات ← الصيدلية، والوصف هناك وفي الدليل ده بيتحدث معاهم على طول.'],
 ['ثيمات الألوان','من الإعدادات ← المظهر تختار من 10 ثيمات تدرجية، الأساسي بنفسجي ليلي وذهبي، وكل ثيم له نهاري وليلي وتلقائي حسب الجهاز. اختيارك بيتحفظ ويبان على البرنامج وصفحة البدء، وصفحة الدخول بتتبع نفس الثيم المحفوظ من غير اختيار منها.'],
 ['تقفيل اليوم','من «تقفيل اليوم» في القائمة الجانبية أو «المزيد» على الموبايل تشوف صافي اليوم ومديونية الموردين قبل حركات يوم الشغل وبعدها بمعادلة ثابتة وملخص كل حساب اتحرك وبنود التسوية مع الرئيسية ولقطة الاعتماد المحفوظة، وتراجع الناقص وتنبيهات فحص الصحة المجمعة والمزامنة. حركات اليوم التفصيلية موجودة في قسم قابل للفتح للمراجعة، واعتماد التقفيل يقفل إضافة وتعديل وحذف ونقل حركات اليوم ده على كل الأجهزة بعد المزامنة. إعادة الفتح للمدير بس وبسبب مكتوب يتسجل في سجل التدقيق.'],
 ['التقارير','«التقارير» في القائمة الجانبية أو «المزيد» فيها إجمالي المديونية وتقرير فترة وخطة سداد المتأخرات. تقرير فترة فيه إجمالي الموردين وموردين أخرى منفصلين وصافي الفترة، وإجمالي المديونية صافي بعد خصم أرصدة لصالحك وباين تفكيكه.'],
['خطة سداد المتأخرات','من «التقارير» ← «خطة سداد المتأخرات» تختار تسدد المتأخرات على كام يوم، والافتراضي 10 أيام وتقدر تختار 5 أو 7 أو 15 أو 30 أو رقم من عندك. الخطة تبدأ السبت بعد نزول المتأخرات الجديدة، ولو فتحتها في نص الأسبوع تتظبط على سبت أول الأسبوع وتاخد لقطة ثابتة لمتأخرات كل شركة من يومها والعداد يحسب الأيام اللي عدت، ودفعة النهارده لكل شركة تتظبط على أساس لقطة السبت ناقص اللي اتدفع فعلًا من بداية الخطة، مقسوم على الأيام الباقية، فلو دفعت أقل أو أكتر يتوزع الفرق على الباقي والمتأخرات تفضل ماشية بالتساوي. الفواتير اللي تستحق أثناء الخطة ما تدخلش فيها وتدخل في اللي بعدها. العداد بيوريك اليوم الكام وباقي كام يوم. دي خطة حساب بس ومفيش دفع بيتنفذ منها؛ سجّل الدفعات بنفسك من صفحة كل مورد.'],
 ['السجل المرجعي وفحص الصحة','من الإعدادات ← البيانات: «السجل المرجعي» سجل واحد للمدير، التدقيق فيه هو المرجع (مين عمل إيه ومتى وقبل وبعد وسبب الحساس) وتاريخ سجل التعديلات القديم باين جواه موسوم، فمش محتاج تدور في سجلين. وفحص صحة البيانات بيوريك أي مشكلة روابط أو تكرار أو أرقام أو تواريخ أو تقفيل أو مزامنة، وكل تنبيه تحته تفاصيل الحساب والحركة أو العملية والوقت وزر «حل المشكلة» أو الخطوة المطلوبة من مكانه، من غير إصلاح أو حذف تلقائي ومن غير ما يكون مجرد تنبيه. والرقم للفاتورة والمرتجع المرتبط بيها: الدفع بلا خانة رقم فلا تنبيه تكرار ولا غياب رقم عليه، والمرتجع رقمه رقم فاتورته فمرتجعات كتير بنفس الرقم طبيعية من غير تنبيه تكرار، وتنبيه الرقم المكرر شغال على فاتورتين بنفس الرقم. وتقفيل اليوم العادي مش عملية حساسة ومش محتاج سبب، والعمليات القديمة اللي من غير سبب بتتجمع في تنبيه واحد للمراجعة بدل تنبيه لكل عملية؛ إعادة فتح يوم مقفول لسه محتاجة سبب مكتوب.'],
 ['التحديثات','من الإعدادات ← حول البرنامج ← افحص التحديث. لو فيه إصدار أحدث اضغط «نزّل وثبّت التحديث»: البرنامج بيحفظ نسخة احتياطية الأول، وبعدين ينزّل المثبت على الكمبيوتر أو الـAPK على الموبايل من GitHub جوه البرنامج ويوريك تقدم التنزيل ويتحقق من حجم الملف وبصمته قبل ما يشغّل المثبت أو يفتح تأكيد تثبيت أندرويد. على الويب التحديث بتحديث الصفحة. التحديث يدوي دايمًا بضغطتك ومفيش تحديث صامت، وبياناتك زي ما هي.'],
 ['البيانات وصلاحية Google','البيانات بتتخزن على الجهاز، وبتتزامن على Google Drive بتاعك في مجلد «دفتر الصيدلية — مزامنة» بسجل عمليات لكل جهاز وملف بيانات مرآة ونسخ احتياطية — مفيش سيرفر تاني للبرنامج. وعلى نسخة الكمبيوتر فيه نسخ احتياطية على الجهاز نفسه في مجلد PharmacyBackups جوه Documents. كلمة سر المدير بتفضل على الجهاز اللي غيرتها عليه ومش بتترفع على Drive. البرنامج بيستخدم صلاحية واحدة بس: drive.file — بيشوف ويعدّل الملفات اللي هو نفسه عملها بس، ومابيشوفش أي ملف تاني في Drive، ومابيقراش البريد ولا جهات الاتصال ولا التقويم، ومابيبعتش بياناتك لأي حد، ومفيش إعلانات ولا تتبع. سياسة الخصوصية كاملة من رابط «سياسة الخصوصية» تحت الدليل ده. على الموبايل، لو المزامنة مفعلة ومتصلة بحساب Google ودخوله انتهى، البرنامج بيحاول يجدد الدخول وقت صفحة البدء من غير ما يعطّل الفتح؛ ولو Google منع النافذة من غير لمسة، بيحاول مرة واحدة مع ضغطة «دخول» أو أول لمسة لو تسجيل الدخول محفوظ.'],
 ['إقفال السنة','إقفال السنة يدوي من الإعدادات ← منطقة الخطر ← إقفال سنة (للمدير وبكلمة سره وكتابة «إقفال»)، وبيقفل السنة اللي قبل سنة يوم الشغل الحالي بس، فإقفال سنة يبقى متاح بعد ما تقفّل آخر يوم فيها ويبدأ يوم شغل في السنة الجديدة. البرنامج بياخد نسخة احتياطية إجبارية الأول، وبعدين يرحّل صافي رصيد كل حساب كرصيد سابق وينقل حركات السنة القديمة للأرشيف من غير ما الرصيد يتغير، وتقدر تشوفها في أي وقت من «أرشيف السنين» في تبويب البيانات. الإقفال مرة واحدة لكل سنة ومش بيتكرر، وده غير تصفير كل البيانات اللي بيمسح كل حاجة ويبدأ من صفر.'],
 ['تصفير كل البيانات','من الإعدادات ← منطقة الخطر ← تصفير كل البيانات (للمدير بس، وبيطلب كتابة كلمة «تصفير» وكلمة سر المدير). الموردين وموردين أخرى بإعداداتهم وإعدادات البرنامج والمستخدمين يفضلوا، وكل الحركات والأرصدة وسلة المحذوفات والأرشيف وتقفيلات الأيام والسجلات ومراجعات الموردين تتمسح بلا استثناء وتبدأ تضيف من جديد. الجهاز التاني لما يزامن بيتصفّر هو كمان ومش بيرجّع حاجة من القديم. دي خطوة نهائية مفيهاش تراجع.']];
 return '<div class="page guide"><div class="card"><div class="np" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px"><h1 style="margin:0">دليل استخدام البرنامج</h1></div>'+G.map(function(g,i){return '<section><h2><span class="num">'+(i+1)+'</span>. '+g[0]+'</h2><p>'+g[1]+'</p></section>'}).join('')+'<p class="np" style="margin-top:16px"><a href="?privacy=1" target="_blank" rel="noopener">سياسة الخصوصية</a></p></div>'}

var prF='',prT='',prK='pay';
function prCard(){var td=today();if(!prF)prF=td.slice(0,8)+'01';if(!prT)prT=td;
 var NM={pay:'المدفوعات',inv:'الفواتير',ret:'المرتجعات'};
 var rep=Reports.periodReport(db.accounts,prK,prF,prT);
 var rows=rep.rows.map(function(r){return{a:r.account,s:r.sum,n:r.count}}),S=rep.total,N=rep.count,PM=rep.pm;
 rows.sort(function(x,y){return y.s-x.s});
 var h='<div class="page"><div class="card">'+
  '<div class="np reportHead"><h1>تقرير '+NM[prK]+' خلال فترة</h1></div>'+
  '<div class="np prTools reportTools" style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap"><div class="seg">'+['pay','inv','ret'].map(function(k){return '<button data-prk="'+k+'" class="'+(prK===k?'on':'')+'">'+NM[k]+'</button>'}).join('')+'</div><div class="f"><label>من تاريخ<small class="wd">'+dayName(prF)+'</small></label><input class="en dt" id="prFrom" maxlength="10" value="'+prF+'"></div><div class="f"><label>إلى تاريخ<small class="wd">'+dayName(prT)+'</small></label><input class="en dt" id="prTo" maxlength="10" value="'+prT+'"></div></div>'+
  '<div class="stats np"><div class="stat main">إجمالي '+NM[prK]+'<b>'+fmt(S)+'</b><small><span class="num">'+N+'</span> حركة</small></div><div class="stat">عدد الحسابات<b><span class="num">'+rows.length+'</span></b></div>'+(prK==='pay'?'<div class="stat">طريقة الدفع<b style="font-size:15px">كاش '+fmt(PM[''])+'</b><small>تحويل '+fmt(PM.trf)+(PM.chq?' · شيكات (قديمة) '+fmt(PM.chq):'')+'</small></div>':'')+'</div>'+
  '<div class="tw mobileRowsWrap"><table class="mobileRows prRows"><thead><tr><th>م</th><th>الحساب</th><th>النوع</th><th>عدد الحركات</th><th>الإجمالي</th></tr></thead><tbody>';
 if(!rows.length)h+='<tr><td colspan="5" class="empty">'+emp('مفيش حركات في الفترة دي','جرّب تغيّر التاريخ')+'</td></tr>';
 rows.forEach(function(x,i){h+='<tr data-id="'+x.a.id+'" style="cursor:pointer" title="اضغط لفتح الحساب"><td data-label="م"><span class="num">'+(i+1)+'</span></td><td data-label="الحساب"><b>'+esc(x.a.name)+'</b></td><td data-label="النوع">'+(isO(x.a)?'مورد أخرى':'مورد')+'</td><td data-label="عدد الحركات"><span class="num">'+x.n+'</span></td><td data-label="الإجمالي"><b>'+fmt(x.s)+'</b></td></tr>'});
 var gr=rep.groups||{sup:{total:0,count:0,net:0},oth:{total:0,count:0,net:0}};
 return h+'</tbody><tfoot>'+
  '<tr><th colspan="3">إجمالي الموردين</th><th data-label="عدد الحركات"><span class="num">'+gr.sup.count+'</span></th><th data-label="الإجمالي">'+fmt(gr.sup.total)+'</th></tr>'+
  '<tr><th colspan="3">إجمالي موردين أخرى</th><th data-label="عدد الحركات"><span class="num">'+gr.oth.count+'</span></th><th data-label="الإجمالي">'+fmt(gr.oth.total)+'</th></tr>'+
  '<tr><th colspan="3">الإجمالي الكلي</th><th data-label="عدد الحركات"><span class="num">'+N+'</span></th><th data-label="الإجمالي" style="font-size:16px">'+fmt(S)+'</th></tr>'+
  '<tr><th colspan="4">صافي الفترة (فواتير - مرتجعات - دفع، كل الأنواع)</th><th data-label="الصافي">'+fmt(rep.net||0)+'</th></tr>'+
  '<tr><th colspan="4">صافي الموردين / موردين أخرى</th><th data-label="الصافي">'+fmt(gr.sup.net)+' / '+fmt(gr.oth.net)+'</th></tr>'+
  '</tfoot></table></div><p class="reportNote">الفترة بتاريخ الحركة نفسه، والرصيد السابق مش داخل في صافي الفترة.</p></div></div>'}
document.addEventListener('change',function(e){var i=e.target.id;if(i!=='prFrom'&&i!=='prTo')return;var f=i==='prFrom',v=parseDate(e.target.value),msg='';if(!okDate(v))msg='اكتب التاريخ بالشكل ده: 2026-11-23';else if(v>today())msg=FUTURE_DATE;else if(f?v>prT:prF>v)msg='تاريخ البداية لازم يكون قبل تاريخ النهاية أو في نفس اليوم.';if(msg){e.target.value=f?prF:prT;wdUpd(e.target);notify(msg);return}if(f)prF=v;else prT=v;renderMain()});

/* employees */
function empSync(){var st=document.getElementById('empStat'),n=auth&&auth.emps?auth.emps.length:0;if(st)st.textContent=n?n+' موظف':'مفيش موظفين. الموظف بيشوف بس من غير أي تعديل لحد ما تديله صلاحيات.'}
function empList(){if(!Array.isArray(auth.emps))auth.emps=[];var L=auth.emps;
 dlg('الموظفين والصلاحيات','<p style="margin:0 0 8px;color:var(--mute);line-height:1.8">الموظف الجديد بيشوف بس من غير أي تعديل. تقدر تدّي كل موظف الصلاحيات اللي محتاجها.</p>'+
  (L.length?'<div class="tw mobileRowsWrap"><table class="mobileRows"><thead><tr><th>الموظف</th><th>الصلاحيات</th><th></th></tr></thead><tbody>'+L.map(function(e){return '<tr><td><span class="empName">'+uavaHtml(e.id||e.user,0)+'<b>'+esc(e.name||e.user)+'</b></span></td><td data-label="الصلاحيات" style="white-space:normal">'+esc(permTxt(e))+'</td><td class="rowActions"><span class="ract"><button class="del ed" data-ee="'+e.id+'">تعديل</button><button class="del" data-ed="'+e.id+'">حذف</button></span></td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty">لسه مفيش موظفين</div>'),
  [['إغلاق'],['+ إضافة موظف','',function(){empEdit();return false}]],1);
 dlgEl.querySelector('.dbody').onclick=function(e){var b=e.target.closest('[data-ee]'),d=e.target.closest('[data-ed]');if(b)empEdit(b.dataset.ee);else if(d)empDel(d.dataset.ed)}}
function empDel(id){if(guardMutate())return;var e=auth.emps.find(function(x){return x.id===id});if(!e)return;
 ask('حذف الموظف «'+(e.name||e.user)+'»؟ مش هيقدر يدخل البرنامج تاني.',function(){auth.emps=auth.emps.filter(function(x){return x.id!==id});delMark(id);saveAuth();lg('حذف موظف','',e.name||e.user);audit('حذف موظف',null,null,{name:e.name||e.user,perms:e.perms},null,'حذف موظف من إدارة الموظفين',true);save();empSync();empList();toast('اتحذف الموظف')},'حذف','dng')}
function empEdit(id){if(guardMutate())return;if(!Array.isArray(auth.emps))auth.emps=[];var ex=id?auth.emps.find(function(x){return x.id===id}):null,P=(ex&&ex.perms)||{};
 var chk=PERMS.map(function(x){return '<label class="chk"><input type="checkbox" id="emc_'+x[0]+'"'+(P[x[0]]?' checked':'')+'>'+x[1]+'</label>'}).join('');
 dlg(ex?'تعديل الموظف':'إضافة موظف','<label>اسم الموظف</label><input id="emN" value="'+esc(ex?(ex.name||ex.user):'')+'"><label>كلمة السر'+(ex?' (سيبها فاضية لو مش عايز تغيّرها)':'')+'</label><input id="emP" type="password" autocomplete="new-password"><label>تأكيد كلمة السر</label><input id="emP2" type="password" autocomplete="new-password"><label style="margin-top:10px">الصلاحيات</label><div style="color:var(--mute);font-size:12.5px;margin-bottom:2px">من غير أي اختيار: الموظف يشوف بس من غير أي تعديل.</div>'+chk+'<div id="emErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>',
 [['رجوع','',function(){empList();return false}],['حفظ','',function(){
  var g=function(k){return document.getElementById('em'+k).value},er=document.getElementById('emErr'),nm=g('N').trim(),pw=g('P');
  if(nm.length<2){er.textContent='اكتب اسم الموظف';return false}
  if(auth.emps.some(function(x){return String(x.name||x.user||'').trim()===nm&&(!ex||x.id!==ex.id)})){er.textContent='الاسم ده موجود لموظف تاني';return false}
  var u=(ex&&ex.user)||('emp-'+rnd(4));
  if(!ex||pw){if(pw.length<4){er.textContent='كلمة السر 4 حروف على الأقل';return false}if(pw!==g('P2')){er.textContent='كلمة السر غير متطابقة';return false}}
  var perms={};PERMS.forEach(function(x){if(document.getElementById('emc_'+x[0]).checked)perms[x[0]]=1});
  var fin=function(salt,hash){var o=ex||{id:rnd(4)},before=ex?{name:ex.name,perms:ex.perms}:null;o.user=u;o.name=nm;o.salt=salt;o.hash=hash;o.perms=perms;if(!ex)auth.emps.push(o);saveAuth();lg(ex?'تعديل موظف':'إضافة موظف','',nm+' — '+permTxt(o));audit(ex?'تعديل موظف':'إضافة موظف',null,null,before,{name:nm,perms:perms},'',false);save();empSync();empList();toast('تم حفظ الموظف')};
  if(pw){var salt=rnd(16);hashPw(pw,salt).then(function(h){fin(salt,h)}).catch(function(){er.textContent='تعذر الحفظ'})}else fin(ex.salt,ex.hash);
  return false}]]);
 document.getElementById('emN').focus()}
document.getElementById('empBtn').onclick=function(){if(!isMgr()){deny();return}sp.style.display='none';empList()};
empSync();

/* restore from automatic backups */
/* فحص كامل قبل أي استرجاع: مفيش تصليح صامت لمبلغ أو تاريخ، ومفيش صف بيتشال في السكوت. */
function moneyStrict(v){if(typeof v==='number')return isFinite(v);var s=dig(v);return /^-?\d+(\.\d{1,2})?$/.test(s)&&isFinite(Number(s))}
function docProblems(d){
 if(!d||typeof d!=='object')return ['الملف مش ملف بيانات'];
 var out=[],accs=Array.isArray(d.accounts)?d.accounts:[],ids={};
 if(!Array.isArray(d.accounts))return ['الملف مفيهوش قائمة حسابات'];
 accs.forEach(function(a,ai){
  var w='حساب '+(ai+1)+(a&&a.name?(' ('+String(a.name).slice(0,40)+')'):'');
  if(!a||typeof a!=='object'){out.push(w+': مش صالح');return}
   if(a.id==null||!/^[A-Za-z0-9_-]{1,40}$/.test(String(a.id)))out.push(w+': معرّف الحساب ناقص أو مش صالح');
   else{if(ids['a'+a.id])out.push(w+': معرّف مكرر');ids['a'+a.id]=1}
   if(!String(a.name||'').trim())out.push(w+': اسم الحساب فاضي');
   if(a.kind!=null&&a.kind!==''&&a.kind!=='oth')out.push(w+': نوع الحساب غير معروف');
   if(a.tu!=null&&a.tu!==''&&a.tu!=='d'&&a.tu!=='w')out.push(w+': وحدة مدة السداد غير معروفة');
   if(a.term!=null&&!(+a.term>=1&&+a.term<=365))out.push(w+': مدة السداد مش صالحة');
   if(a.debtLimit!=null&&!(+a.debtLimit>0))out.push(w+': حد المديونية مش صالح');
  if(a.tx!=null&&!Array.isArray(a.tx))out.push(w+': الحركات مش قائمة');
  (Array.isArray(a.tx)?a.tx:[]).forEach(function(t,ti){
   var q=w+' حركة '+(ti+1);
   if(!t||typeof t!=='object'){out.push(q+': مش صالحة');return}
   if(!({inv:1,ret:1,pay:1,open:1})[t.type])out.push(q+': نوع الحركة غير معروف');
   if(!moneyStrict(t.amount))out.push(q+': المبلغ "'+String(t.amount).slice(0,20)+'" مش رقم واضح');
    else if(t.type!=='open'&&!(+t.amount>0))out.push(q+': مبلغ الحركة لازم يكون أكبر من صفر');
    else if(t.type==='open'&&+t.amount===0)out.push(q+': مبلغ الرصيد السابق صفر');
   if(!okDate(t.date))out.push(q+': التاريخ "'+String(t.date).slice(0,20)+'" مش تاريخ صحيح');
    if(t.id==null||!/^[A-Za-z0-9_-]{1,40}$/.test(String(t.id)))out.push(q+': معرّف الحركة ناقص أو مش صالح');
    else{if(ids['t'+t.id])out.push(q+': معرّف مكرر');ids['t'+t.id]=1}
  })
 });
 [['trash','سلة المحذوفات'],['archive','الأرشيف'],['dayCloses','تقفيلات اليوم'],['audit','سجل التدقيق'],['log','سجل التعديلات'],['del','علامات الحذف']].forEach(function(pair){
  if(d[pair[0]]!=null&&!Array.isArray(d[pair[0]]))out.push(pair[1]+' مش قائمة صالحة')});
 (Array.isArray(d.trash)?d.trash:[]).forEach(function(x,i){
  if(!x||typeof x!=='object'||typeof x.ts!=='number'||(x.k!=='acc'&&x.k!=='tx'))out.push('عنصر سلة '+(i+1)+' مش صالح');
  else if(x.k==='tx'&&(!x.tx||!({inv:1,ret:1,pay:1,open:1})[x.tx.type]||!okDate(x.tx.date)||!moneyStrict(x.tx.amount)))out.push('حركة في السلة '+(i+1)+' مش صالحة');
  else if(x.k==='acc'&&(!x.acc||!Array.isArray(x.acc.tx)))out.push('حساب في السلة '+(i+1)+' مش صالح')});
 (Array.isArray(d.archive)?d.archive:[]).forEach(function(r,i){
  if(!r||typeof r!=='object'||!Array.isArray(r.accs)||!(+r.year>0))out.push('أرشيف '+(i+1)+' مش صالح')});
 if(d.settings!=null&&(typeof d.settings!=='object'||Array.isArray(d.settings)))out.push('إعدادات يوم الشغل مش صالحة');
 else if(d.settings){['dayStart','dayEntryCheck'].forEach(function(k){
  if(d.settings[k]!=null&&Dates.validClock(d.settings[k],'')!==d.settings[k])out.push('وقت '+k+' مش صالح')})}
 if(d.grace!=null&&!(typeof d.grace==='number'&&isFinite(d.grace)&&d.grace>=0))out.push('مدة السماح مش صالحة');
 if(d.logo!=null&&(typeof d.logo!=='string'||d.logo.indexOf('data:image/')!==0))out.push('اللوجو مش صورة صالحة');
 if(d.users!=null&&(typeof d.users!=='object'||Array.isArray(d.users)))out.push('بيانات المستخدمين مش صالحة');
 return out.slice(0,20)}
function docStats(d){var tx=0,bal=0;(d.accounts||[]).forEach(function(a){(a.tx||[]).forEach(function(t){
  tx++;if(okDate(t.date)&&t.date<=today()&&!t.dateReview)bal+=sign(t)})});
 return{acc:(d.accounts||[]).length,tx:tx,bal:r2(bal),trash:(d.trash||[]).length,arch:(d.archive||[]).length}}
function restoreTxt(txt){if(guardMutate())return;if(!isMgr()){deny();return}
 var o;try{o=JSON.parse(txt)}catch(x){notify('الملف غير صالح');return}
 var fin=function(d){if(!d||!Array.isArray(d.accounts)){notify('الملف غير صالح');return}
  var bad=docProblems(d);if(bad.length){dlg('الملف فيه مشكلة — الاسترجاع اتلغى','<p style="margin:0 0 8px;line-height:1.8">الملف فيه <b class="num">'+bad.length+'</b> مشكلة، فمفيش أي حاجة اتغيرت:</p><ul class="newl">'+bad.slice(0,6).map(function(p){return '<li>'+esc(p)+'</li>'}).join('')+'</ul>',[['تمام']]);return}
  var cleaned=cleanDb(JSON.parse(JSON.stringify(d))),cur=docStats(db),nxt=docStats(cleaned);
  if(nxt.acc!==d.accounts.length||nxt.tx!==docStats(d).tx){
   dlg('الملف فيه مشكلة — الاسترجاع اتلغى','<p style="line-height:1.8;margin:0">تنظيف الملف كان هيسقط حسابات أو حركات، فالاسترجاع وقف ومفيش حاجة اتغيرت.</p>',[['تمام']]);return}
  var future=0;(d.accounts||[]).forEach(function(a){(a.tx||[]).forEach(function(t){if(t.date>today())future++})});
  var body='<p style="margin:0 0 8px;line-height:1.8">راجع قبل ما تستبدل البيانات الحالية:</p>'+
   '<div class="tw"><table><thead><tr><th></th><th>الحالي</th><th>النسخة</th></tr></thead><tbody>'+
   '<tr><td>الحسابات</td><td class="num">'+cur.acc+'</td><td class="num">'+nxt.acc+'</td></tr>'+
   '<tr><td>الحركات</td><td class="num">'+cur.tx+'</td><td class="num">'+nxt.tx+'</td></tr>'+
   '<tr><td>صافي الأرصدة</td><td>'+fmt(cur.bal)+'</td><td>'+fmt(nxt.bal)+'</td></tr>'+
   '<tr><td>سلة المحذوفات / الأرشيف</td><td class="num">'+cur.trash+' / '+cur.arch+'</td><td class="num">'+nxt.trash+' / '+nxt.arch+'</td></tr>'+
   '</tbody></table></div>'+
   (future?'<p style="color:var(--red);line-height:1.8">النسخة فيها '+future+' حركة بتاريخ مستقبلي، هتفضل محتاجة مراجعة تاريخ.</p>':'')+
   '<p style="line-height:1.8">قبل الاسترجاع هتتحفظ نسخة من البيانات الحالية تقدر ترجعلها من قائمة النسخ. ولو المزامنة شغالة، الجهاز التاني هيشوف الاسترجاع ده كتغيير، والحركات الأحدث من النسخة ممكن تتشال عنده بعد المزامنة.</p>'+
   '<label>سبب الاسترجاع (بيتسجل في سجل التدقيق)</label><input id="rsReason" placeholder="اكتب السبب باختصار">'+
   '<div id="rsErr" style="color:var(--red);font-size:13px;min-height:20px;margin-top:6px"></div>';
  dlg('معاينة استرجاع نسخة',body,[['إلغاء'],['استرجاع واستبدال','dng',function(){
   var reason=document.getElementById('rsReason').value.trim();
   if(reason.length<3){document.getElementById('rsErr').textContent='اكتب سبب واضح (3 حروف على الأقل)';
    document.getElementById('rsReason').focus();return false}
   var go=function(){var before=docStats(db);db=cleaned;mig();lg('استرجاع نسخة','','');
    audit('استرجاع نسخة احتياطية',null,null,before,docStats(db),reason,true);
    from=to='';save();brandUpd();render();toast('اتسترجعت النسخة')};
   bkSaveNow(JSON.stringify(db),'restore').then(function(ok){
    if(ok)go();else notify('ماعرفتش أحفظ نسخة قبل الاسترجاع، فالاسترجاع اتلغى')});
  }]],true)};
 if(o&&o.enc)dlg('نسخة مشفرة','<label>كلمة السر</label><input id="dp" type="password">',[['إلغاء'],['فتح','',function(){dec(o,document.getElementById('dp').value).then(function(t){fin(JSON.parse(t))}).catch(function(){notify('كلمة السر غلط')})}]]);else fin(o)}
var bkL=document.getElementById('bkList');
if(bkL){bkL.style.display='';bkL.textContent='استرجاع من النسخ المحفوظة';
 bkL.onclick=function(){if(!isMgr()){deny();return}sp.style.display='none';
  var electronList=(window.pharmacyBackup&&window.pharmacyBackup.list)?window.pharmacyBackup.list().catch(function(){return[]}):Promise.resolve([]);
  Promise.all([electronList,bkLocalList()]).then(function(res){
   var files=res[0]||[],locals=res[1]||[];
   if(!files.length&&!locals.length){notify('مفيش نسخ محفوظة لسه على الجهاز ده');return}
   var rows=files.map(function(f){return '<tr><td>'+bkLabel(f.name)+'<small>ملف على الكمبيوتر</small></td><td class="num">'+Math.round((f.size||0)/1024)+' KB</td><td class="rowActions"><span class="ract"><button class="del ed" data-bkf="'+esc(f.name)+'">استرجاع</button></span></td></tr>'}).join('')+
    locals.map(function(x,i){return '<tr><td>'+(x.ts?tsFmt(x.ts):'نسخة قديمة')+'<small>على الجهاز — '+bkKindTxt(x.kind)+'</small></td><td class="num">'+Math.round(x.size/1024)+' KB</td><td class="rowActions"><span class="ract"><button class="del ed" data-bkl="'+i+'">استرجاع</button><button class="del ed" data-bkd="'+i+'">تنزيل</button><button class="del" data-bkx="'+i+'">حذف</button></span></td></tr>'}).join('');
   dlg('النسخ المحفوظة على الجهاز','<p style="margin:0 0 8px;color:var(--mute);line-height:1.8">اختار نسخة ترجعلها. قبل الاسترجاع هتشوف معاينة، وهتتحفظ نسخة من البيانات الحالية.</p><div class="tw" style="max-height:55vh;overflow:auto"><table><thead><tr><th>تاريخ النسخة</th><th>الحجم</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>',[['إغلاق']],true);
   dlgEl.querySelector('.tw').onclick=function(e){
    var bf=e.target.closest('[data-bkf]'),bl=e.target.closest('[data-bkl]'),
        bd=e.target.closest('[data-bkd]'),bx=e.target.closest('[data-bkx]');
    if(bf){window.pharmacyBackup.read(bf.dataset.bkf).then(function(t){
      if(!t){notify('تعذر قراءة النسخة');return}restoreTxt(t)});return}
    if(bl){restoreTxt(locals[+bl.dataset.bkl].json);return}
    if(bd){var x=locals[+bd.dataset.bkd];dl(x.json,'application/json','ledger-backup-local.json');return}
    if(bx){var y=locals[+bx.dataset.bkx];
     ask('تحذف النسخة دي من الجهاز؟ مش هتقدر ترجعلها بعد الحذف.',function(){
      try{localStorage.removeItem(y.key)}catch(e){}idbDel(y.key).catch(function(){}).then(function(){toast('اتحذفت النسخة');bkL.onclick()})},'حذف النسخة','dng')}}})}}

/* import suppliers */
function impParse(txt){var out=[],bad=0,dup=0,seen={},badLines=[];db.accounts.forEach(function(a){seen[a.name.trim()]=1});
 String(txt||'').split(/\r?\n/).forEach(function(l,i){if(!l.trim())return;var c=l.indexOf('\t')>-1?l.split('\t'):l.indexOf(';')>-1?l.split(';'):l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(function(x){return x.replace(/,$/,'')});
  c=c.map(function(x){return String(x||'').trim().replace(/^"|"$/g,'').replace(/""/g,'"').trim()});var n=c[0],v=c.length>1&&c[1]!==''?calcVal(c[1]):0;
  if(!n||n.length>200){bad++;badLines.push(i+1);return}if(isNaN(v)){if(i===0&&!out.length)return;bad++;badLines.push(i+1);return}if(seen[n]){dup++;return}seen[n]=1;out.push({n:n,v:r2(v)})});return{l:out,bad:bad,dup:dup,badLines:badLines}}
document.getElementById('impSup').onclick=function(){if(guardMutate())return;if(!isMgr()){deny();return}sp.style.display='none';
 dlg('استيراد موردين من Excel','<p style="margin:0 0 8px;color:var(--mute);line-height:1.8">في Excel خلّي اسم المورد في عمود، والرصيد السابق في العمود اللي جنبه. ظلّل الخانات وانسخها (Ctrl+C)، والصقها هنا (Ctrl+V). أو اختار ملف CSV.</p><textarea id="isTxt" rows="8" placeholder="شركة المتحدة&#9;5000&#10;ابن سينا&#9;0"></textarea><div class="row" style="margin-top:8px"><select id="isKind"><option value="sup">موردين</option><option value="oth">موردين أخرى</option></select><button class="sec" id="isFileB">اختيار ملف CSV</button></div><input type="file" id="isFile" accept=".csv,.txt" style="display:none"><div id="isPrev" style="font-size:13px;margin-top:8px;color:var(--mute);line-height:1.8"></div>',
 [['إلغاء'],['استيراد','',function(){if(guardMutate())return false;var r=impParse(document.getElementById('isTxt').value),k=document.getElementById('isKind').value;
  /* سطر مش مفهوم = مفيش استيراد خالص، مش استيراد نصه */
  if(r.badLines.length){document.getElementById('isPrev').textContent='مفيش حاجة اتضافت: سطر '+r.badLines.slice(0,6).join('، ')+' فيه بيانات مش مفهومة (الاسم أو الرصيد)';return false}
  if(!r.l.length){document.getElementById('isPrev').textContent='مفيش أسماء جديدة تتضاف';return false}
   var doImp=function(){r.l.forEach(function(x){var a={id:uid(),name:x.n,tx:[]};if(k==='oth')a.kind='oth';if(x.v)a.tx.push({id:uid(),ts:Date.now(),type:'open',no:'',date:today(),amount:x.v,note:''});db.accounts.push(a)});
    lg('استيراد موردين','',r.l.length+' حساب');audit('استيراد موردين',null,null,null,{count:r.l.length,kind:k},'',false);htab=k==='oth'?'ot':'co';db.sel=null;save();render();toast('اتضاف '+r.l.length+' حساب')};
   /* نسخة إجبارية قبل أي استيراد، زي الاسترجاع */
   bkSaveNow(JSON.stringify(db),'restore').then(function(ok){if(ok)doImp();else notify('ماعرفتش أحفظ نسخة قبل الاستيراد، فالاستيراد اتلغى')})}]],true);
 var ta=document.getElementById('isTxt'),pv=document.getElementById('isPrev'),up=function(){var r=impParse(ta.value);pv.innerHTML=r.l.length||r.dup||r.bad?'هيتضاف: <b class="num">'+r.l.length+'</b> حساب'+(r.dup?' · موجود قبل كده (هيتساب): <span class="num">'+r.dup+'</span>':'')+(r.bad?' · سطور مش مفهومة: <span class="num">'+r.bad+'</span>':'')+(r.l.length?'<br>'+r.l.slice(0,5).map(function(x){return esc(x.n)+' ('+fmt(x.v)+')'}).join('، ')+(r.l.length>5?'، ...':''):''):''};
 ta.oninput=up;document.getElementById('isFileB').onclick=function(){document.getElementById('isFile').click()};
 document.getElementById('isFile').onchange=function(e){var f=e.target.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){ta.value=String(rd.result).replace(/^\ufeff/,'');up()};rd.readAsText(f,'utf-8')}};

/* logo */
/* اللوجو بيتمرر على شريط الحفظ زي اسم الصيدلية: معاينة بس لحد الحفظ،
   والتراجع/القفل بيرجع اللوجو المحفوظ. _logoStage: undefined=مفيش تغيير،
   null=إزالة، نص=لوجو جديد. */
var _logoStage;
function logoPreview(){var v=_logoStage===undefined?db.logo:_logoStage;
 if(logoPreview._v===v&&logoPreview._done)return;logoPreview._v=v;logoPreview._done=1;
 var lp=document.getElementById('logoPrev');if(lp){lp.style.display=v?'block':'none';if(v)lp.src=v}
 var ppl=document.getElementById('ppLogo');
 if(ppl)ppl.innerHTML=v?'<img src="'+v+'" alt="" style="max-height:40px;max-width:90px">':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 17.5h14"/><path d="M8.5 6.5h3"/><path class="gold" d="M14.5 6v6M11.5 9h6"/></svg>'}
document.getElementById('logoB').onclick=function(){if(!isMgr()){deny();return}document.getElementById('logoF').click()};
document.getElementById('logoX').onclick=function(){if(!isMgr()){deny();return}_logoStage=null;logoPreview();setDirty()};
document.getElementById('logoF').onchange=function(e){if(!isMgr()){deny();e.target.value='';return}var f=e.target.files[0];e.target.value='';if(!f)return;var rd=new FileReader();rd.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,360/im.width,140/im.height),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);_logoStage=c.toDataURL('image/png');logoPreview();setDirty();toast('اللوجو جاهز، دوس حفظ في شريط الحفظ عشان يثبت')};im.onerror=function(){notify('الصورة دي مش مدعومة')};im.src=rd.result};rd.readAsDataURL(f)};

/* year closing + archive */
function bkSnap(cb){var json=JSON.stringify(db);if(window.pharmacyBackup){window.pharmacyBackup.save(json).then(function(r){if(r&&r.ok){bkMark();cb()}else notify('تعذر حفظ نسخة احتياطية، الإقفال اتلغى')}).catch(function(){notify('تعذر حفظ نسخة احتياطية، الإقفال اتلغى')})}else{dl(json,'application/json','ledger-backup-before-close-'+today()+'.json');bkMark();setTimeout(cb,400)}}
function closeYear(y,dry){var D0=y+'-12-31',rec={id:'arch-'+y,year:y,end:D0,ts:Date.UTC(y+1,0,1),accs:[]},cnt=0;
 if((db.archive||[]).some(function(r){return +r.year===y}))return dry?0:null;
 db.accounts.forEach(function(a){var keep={};if(!isO(a))aging(a).weeks.forEach(function(w){if(!w.open&&w.due>D0&&w.start<=D0)w.rows.forEach(function(r){if(r.t.date<=D0)keep[r.t.id]=1})});
  var arch=[],rest=[],B=0;a.tx.forEach(function(t){var belongs=Integ.txWorkday(a,t);if(!t.dateReview&&belongs&&belongs<=D0&&!keep[t.id]){arch.push(t);B+=sign(t)}else rest.push(t)});if(!arch.length)return;cnt+=arch.length;if(dry)return;B=r2(B);
  if(B)rest.unshift({id:'carry-'+y+'-'+a.id,ts:Date.UTC(y+1,0,1),type:'open',no:'',date:addDays(D0,1),amount:B,note:'رصيد مرحّل من سنة '+y});
  arch.forEach(function(t){delMark(t.id)});
  a.tx=rest;rec.accs.push({id:a.id,name:a.name,kind:a.kind||'',carried:B,tx:arch})});
 if(dry)return cnt;(db.archive=db.archive||[]).push(rec);lg('إقفال سنة','',y+' ('+rec.accs.length+' حساب)');audit('إقفال سنة',null,null,null,{year:y,accounts:rec.accs.length},'إقفال سنة '+y+' بطلب المدير',true);return rec}
document.getElementById('yrClose').onclick=function(){if(guardMutate())return;if(!isMgr()){deny();return}sp.style.display='none';var y=+today().slice(0,4)-1,D0=y+'-12-31';
 if((db.archive||[]).some(function(r){return +r.year===y})){notify('سنة '+y+' اتقفلت قبل كده، وإعادة إقفالها هتكرر الأرشيف والرصيد المرحّل فاتمنعت. لو وصلت حركة قديمة من السنة دي بالمزامنة، راجعها مع المدير قبل أي إلحاق بالأرشيف.');return}
 var closedY=null;db.accounts.forEach(function(a){a.tx.forEach(function(t){if(!closedY&&t.date<=D0&&!Integ.canMutateTx(db,a,t).ok)closedY=Integ.txWorkday(a,t)})});
 if(closedY){notify('فيه يوم شغل مقفول ('+closedY+') جواه حركات من سنة '+y+'. إقفال السنة هيحرّكها للأرشيف، فالمدير لازم يعيد فتح اليوم المقفول الأول أو يسيب السنة زي ما هي.');return}
 var n=closeYear(y,true);
 if(!n){notify('مفيش حركات لحد آخر سنة '+y+' محتاجة إقفال');return}
 dlg('إقفال سنة '+y,'<p style="line-height:1.9;margin:0 0 8px">البرنامج هيعمل الآتي:</p><ul class="newl"><li>يحفظ نسخة احتياطية الأول.</li><li>ينقل <b class="num">'+n+'</b> حركة لحد '+D0+' للأرشيف.</li><li>يكتب رصيد كل حساب كـ «رصيد مرحّل» في أول السنة الجديدة.</li><li>فواتير آخر أسبوع في السنة اللي لسه ميعاد دفعها ما جاش هتفضل في الحساب زي ما هي.</li></ul><p style="color:var(--mute);font-size:13px">الأرصدة والمتأخرات مش هتتغير، وحركات السنة القديمة هتفضل موجودة في «أرشيف السنين».</p><label>للتأكيد اكتب كلمة: إقفال</label><input id="ycOk">',
 [['إلغاء'],['إقفال السنة','dng',function(){var c=document.getElementById('ycOk');if(c.value.trim()!=='إقفال'){c.focus();c.style.borderColor='var(--red)';return false}
   bkSnap(function(){var r=closeYear(y);db.sel=null;htab='co';save();render();dlg('تم إقفال سنة '+y,'اتنقلت حركات <b class="num">'+r.accs.length+'</b> حساب للأرشيف، والأرصدة اترحّلت للسنة الجديدة.',[['تمام','']])})}]])};
function archView(i,aid){var A=db.archive||[];if(!A.length){notify('مفيش سنين في الأرشيف لسه');return}if(i==null)i=A.length-1;var r=A[i];
 var sel=A.length>1?'<select id="arY">'+A.map(function(x,k){return '<option value="'+k+'"'+(k===i?' selected':'')+'>سنة '+x.year+'</option>'}).join('')+'</select>':'';
 var body;if(aid!=null){var x=r.accs.find(function(z){return z.id===aid});var run=0;
  body='<button class="sec" data-arb="1" style="margin-bottom:8px">رجوع للقائمة</button><h2 style="margin:4px 0 8px">'+esc(x.name)+'</h2><div class="tw" style="max-height:55vh"><table><thead><tr><th>التاريخ</th><th>البيان</th><th>الرقم</th><th>المبلغ</th><th>الرصيد</th></tr></thead><tbody>'+x.tx.slice().sort(function(p,q){return p.date<q.date?-1:p.date>q.date?1:0}).map(function(t){run+=sign(t);return '<tr><td>'+D(t.date)+'</td><td>'+NAME[t.type]+pmTxt(t)+(t.note?' - '+esc(t.note):'')+'</td><td>'+cellNo(t)+'</td><td class="c-'+(t.type==='open'?'inv':t.type)+'">'+fmt(t.amount)+'</td><td><b>'+fmt(r2(run))+'</b></td></tr>'}).join('')+'</tbody></table></div>'}
 else body=sel+'<div class="tw" style="max-height:55vh;margin-top:8px"><table><thead><tr><th>الحساب</th><th>عدد الحركات</th><th>الرصيد المرحّل</th></tr></thead><tbody>'+r.accs.map(function(x){return '<tr data-ara="'+x.id+'" style="cursor:pointer"><td><b>'+esc(x.name)+'</b></td><td><span class="num">'+x.tx.length+'</span></td><td>'+fmt(x.carried)+'</td></tr>'}).join('')+'</tbody></table></div>';
 dlg('أرشيف سنة '+r.year,body,[['إغلاق']],true);
 var ay=document.getElementById('arY');if(ay)ay.onchange=function(){archView(+ay.value)};
 dlgEl.querySelector('.dbody').onclick=function(e){var t=e.target.closest('[data-ara]');if(t){archView(i,t.dataset.ara);return}if(e.target.closest('[data-arb]'))archView(i)}}
document.getElementById('archB').onclick=function(){if(!isMgr()){deny();return}sp.style.display='none';archView()};
/* warn when the data was opened from an older copy (tmp / bak / browser mirror) */
function showLoadBanner(){
 var msg='';
 if(_src==='tmp')msg='البيانات اتفتحت من النسخة المؤقتة <span class="fn">ledger-data.json.tmp</span> لأن ملف البيانات الأساسي كان مش موجود أو مش مقروء. راجع الأرقام قبل ما تدخل أي حاجة.';
 else if(_src==='bak')msg='البيانات اتفتحت من النسخة الاحتياطية القديمة <span class="fn">ledger-data.json.bak</span> لأن ملف البيانات الأساسي كان مش موجود أو مش مقروء. راجع الأرقام قبل ما تدخل أي حاجة.';
 else if(_src==='empty'&&_mirror)msg='مفيش ملف بيانات على الجهاز، فالبرنامج فتح نسخة المتصفح القديمة. راجع الأرقام قبل ما تدخل أي حاجة.';
 if(_corrupt)msg+=(msg?' ':'')+'الملف القديم كان تالف واتحفظ باسم <span class="fn">'+esc(_corrupt)+'</span> عشان تراجعه.';
 if(!msg)return;
 var b=document.createElement('div');b.id='loadBanner';
 b.innerHTML='<span>'+msg+'</span><button class="bx" id="loadBannerX" title="إخفاء" aria-label="إخفاء">✕</button>';
 document.body.appendChild(b);
 var fit=function(){document.body.style.setProperty('--bkH',b.offsetHeight+'px')};
 fit();document.body.classList.add('has-banner');
 window.addEventListener('resize',function(){if(b.parentNode)fit()});
 var x=document.getElementById('loadBannerX');
 if(x)x.onclick=function(){if(b.parentNode)b.parentNode.removeChild(b);document.body.classList.remove('has-banner');document.body.style.removeProperty('--bkH')};
}
/* ===== مزامنة Google Drive (v6) =====
   المحرك نفسه في sync.js (نفس الملف بيشتغل على الكمبيوتر وعلى الموبايل).
   على الكمبيوتر: تسجيل الدخول وملفات التوكن وطلبات Graph كلها في main.js، والصفحة مابتشوفش أي توكن.
   على الويب: PKCE من الصفحة نفسها والتوكن في المتصفح.
   المزامنة اختيارية: لو مفيش اتصال أو الزرار مقفول، البرنامج بيشتغل زي ما هو بالظبط. */
var SYNC_ON_KEY='ledger-sync-on',SYNC_STATE_KEY='ledger-sync-state',SYNC_DEV_KEY='ledger-sync-dev';
var syncCfg=(window.PHARMACY_SYNC_CONFIG||{}),syncBridge=window.pharmacySync||null;
var syncGoogle=(syncCfg.provider==='google'),syncLabel='Google Drive';
var syncEngine=null,syncAuth=null,syncStatus={phase:'off'},syncAccount=null,syncAnnounced='';
var syncEarly={load:false,gesture:false,pending:null,done:false,armed:false};

function syncTouch(){if(syncEngine)try{syncEngine.touch()}catch(e){}}
function syncSerialize(){var o={};Object.keys(db).forEach(function(k){if(k!=='sel')o[k]=db[k]});return JSON.stringify(o)}
function syncGetState(){try{return JSON.parse(localStorage.getItem(SYNC_STATE_KEY)||'null')}catch(e){return null}}
function syncSetState(s){try{localStorage.setItem(SYNC_STATE_KEY,JSON.stringify(s))}catch(e){}}
function syncIsOn(){try{return localStorage.getItem(SYNC_ON_KEY)==='1'}catch(e){return false}}
function syncSetOn(v){try{if(v)localStorage.setItem(SYNC_ON_KEY,'1');else localStorage.removeItem(SYNC_ON_KEY)}catch(e){}}
function syncDeviceId(){
 var d='';try{d=localStorage.getItem(SYNC_DEV_KEY)||''}catch(e){}
 if(!d){d=(window.pharmacyDB?'pc':'phone')+'-'+Math.random().toString(36).slice(2,6);try{localStorage.setItem(SYNC_DEV_KEY,d)}catch(e){}}
 return d}
/* مابنستبدلش البيانات تحت إيد المستخدم: لو فيه نافذة مفتوحة، السحب بيستنى. */
function syncCanApply(){
 var f=document.getElementById('fAmt'),no=document.getElementById('fNo'),note=document.getElementById('fNote');
 return !_dirty&&_tabHeld&&!_localProblem&&!editId&&!document.getElementById('quick')&&!(f&&f.value||no&&no.value||note&&note.value)&&!(dlgEl&&dlgEl.style.display==='flex')&&!document.body.classList.contains('locked');
}
function syncApplyRemote(text,expected){
 if(!syncCanApply() || (expected!==undefined&&syncSerialize()!==expected))return null;
 var d;try{d=JSON.parse(text)}catch(e){return null}
 if(!d||!Array.isArray(d.accounts))return null;
 var sel=db.sel,oldEpoch=db.epoch&&db.epoch.id;
 d=cleanDb(d);d.sel=(sel&&d.accounts.some(function(a){return a.id===sel}))?sel:null;
 if(!localWrite(JSON.stringify(d)))return null;
 db=d;mig();try{usersAdopt()}catch(e){}
 if(db.epoch&&db.epoch.id!==oldEpoch){clearTimeout(bt);purgeLocalBackups()}
 _dirty=false;_dbV++;
 try{render()}catch(e){}
 return syncSerialize()}
/* نفس مسار syncApplyRemote: مابنستبدلش البيانات تحت إيد المستخدم، وبنحفظ محليًا الأول */
function opsApplyDoc(doc){
 if(!syncCanApply())return false;
 var sel=db.sel,oldEpoch=db.epoch&&db.epoch.id;
 doc=cleanDb(doc);doc.sel=(sel&&doc.accounts.some(function(a){return a.id===sel}))?sel:null;
 if(!localWrite(JSON.stringify(doc)))return false;
 db=doc;mig();try{usersAdopt()}catch(e){}
 /* تصفير وصل بالمزامنة: النسخ المحلية على الجهاز ده تتطهر هي كمان */
 if(db.epoch&&db.epoch.id!==oldEpoch){clearTimeout(bt);purgeLocalBackups()}
 _dirty=false;_dbV++;
 try{render()}catch(e){}
 return true;
}
function syncConfirmFirst(remoteText,localText){
 return new Promise(function(res){
  var n=0,m=0;
  try{n=(JSON.parse(remoteText).accounts||[]).length}catch(e){}
  try{m=(JSON.parse(localText).accounts||[]).length}catch(e){}
  dlg('فيه ملف بيانات على '+syncLabel,
   '<p style="line-height:1.9;margin:0 0 10px">على '+syncLabel+' فيه ملف بيانات فيه <b class="num">'+n+'</b> حساب، وعلى الجهاز ده <b class="num">'+m+'</b> حساب.</p>'+
   '<p style="line-height:1.9;margin:0">تبدأ بأنهي نسخة؟ النسخة التانية هتتحفظ في ملف منفصل جنب ملف البيانات، فمفيش حاجة بتضيع.</p>',
   [['إلغاء','sec',function(){res(null)}],['نسخة '+syncLabel,'sec',function(){res('remote')}],['نسخة الجهاز ده','',function(){res('local')}]],true);
  dlgEl._onClose=function(){res(null)};
 });
}
function syncIsConfigured(){return !!(window.PharmacySync&&syncCfg&&syncCfg.clientId&&!/^PENDING/.test(syncCfg.clientId))}
function syncMakeAuth(){
 if(syncAuth)return syncAuth;
 var S=window.PharmacySync;
 var st={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},
   set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}},
   del:function(k){try{localStorage.removeItem(k)}catch(e){}}};
 /* Google في المتصفح: Google Identity Services (مفيش سر في الصفحة). غير كده: كود + PKCE. */
 syncAuth=syncGoogle?new S.GisAuth({clientId:syncCfg.clientId,scopes:syncCfg.scopes},st)
  :new S.Auth({provider:syncCfg.provider||'microsoft',clientId:syncCfg.clientId,tenant:syncCfg.tenant,scopes:syncCfg.scopes,redirectUri:syncCfg.webRedirect},st);
 return syncAuth}
function syncBuild(){
 if(syncEngine)return syncEngine;
 if(!syncIsConfigured())return null;
 var S=window.PharmacySync,request;
 if(syncBridge&&syncBridge.graph)request=S.bridgeRequest(syncBridge);
 else request=S.browserRequest(syncMakeAuth());
 var drv=(syncCfg.provider==='google')
  ?new S.GoogleDrive({request:request,folderName:syncCfg.folderName||'@@APP_NAME@@'})
  :new S.Drive({request:request});
 /* المرحلة 1: مزامنة بالعمليات — كل جهاز بيكتب سجله هو بس. غير كده المحرك القديم. */
 if(window.PharmacyOps&&syncCfg.provider==='google'){
  var st={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},
   set:function(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}}};
  syncEngine=window.PharmacyOps.create({
   drive:drv,
   deviceId:syncDeviceId(),
   dataName:syncCfg.dataFile||'ledger-data.json',
   pollMs:2500,
   pushDelay:800,
   getDoc:function(){return db},
   applyDoc:function(doc){return opsApplyDoc(doc)},
   canApply:function(){return syncCanApply()},
   mergeDoc:function(b,a,c){return S.mergeDoc(b,a,c)},
   serialize:function(){return syncSerialize()},
   online:function(){return navigator.onLine!==false},
   storeGet:st.get,
   storeSet:st.set,
   onStatus:function(x){syncStatus=x;if(x.phase==='auth'){try{syncArmGesture()}catch(e){}}syncAnnounce(x);syRender();syncChip()}
  });
  return syncEngine;
 }
 syncEngine=new S.Engine({
  drive:drv,
  name:syncCfg.dataFile||'ledger-data.json',
  pollMs:5000,
  pushFollowMs:300,
  touchDelay:800,
  deviceId:syncDeviceId(),
  getText:function(){if(!_tabHeld||_dirty||_localProblem)throw window.PharmacySync.SyncError('local','local changes are not saved');return syncSerialize()},
  applyText:syncApplyRemote,
  canApply:syncCanApply,
  confirmFirst:syncConfirmFirst,
  getState:syncGetState,
  setState:syncSetState,
  lastConflict:syncLastConflict(),
  onStatus:function(st){syncStatus=st;if(st.conflict&&st.conflict.name)syncRememberConflict(st.conflict);syncAnnounce(st);syRender();syncChip();if(st.phase==='auth'){try{syncArmGesture()}catch(e){}}}
 });
 return syncEngine}
function syncLastConflict(){try{return JSON.parse(localStorage.getItem('ledger-sync-conflict')||'null')}catch(e){return null}}
/* سطر آخر تعارض بيتخفي بزرار، ومخزون باسم ملف التعارض نفسه: تعارض جديد بيظهر من تاني */
var SYNC_HIDE_KEY='ledger-conflict-hidden';
function syncHiddenConflict(){try{return localStorage.getItem(SYNC_HIDE_KEY)||''}catch(e){return ''}}
function syncHideConflict(n){try{localStorage.setItem(SYNC_HIDE_KEY,String(n||''))}catch(e){}}
function syncConflictShown(){var c=syncStatus&&syncStatus.conflict;return !!(c&&c.name&&c.unique===true&&syncHiddenConflict()!==c.name)}
/* الحاجة الوحيدة اللي محتاجة قرار: صف اتحذف من جهاز واتعدل في التاني */
function syncRowFind(segs){var cur=db;for(var i=0;i<(segs||[]).length;i++){var arr=cur&&cur[segs[i].k];if(!Array.isArray(arr))return null;var hit=null;for(var j=0;j<arr.length;j++)if(String(arr[j].id)===String(segs[i].id))hit=arr[j];if(!hit)return null;cur=hit}return cur}
function syncRowParent(segs){if(!segs||!segs.length)return null;var up=segs.slice(0,-1),last=segs[segs.length-1],cur=db;for(var i=0;i<up.length;i++){var arr=cur&&cur[up[i].k];if(!Array.isArray(arr))return null;var hit=null;for(var j=0;j<arr.length;j++)if(String(arr[j].id)===String(up[i].id))hit=arr[j];if(!hit)return null;cur=hit}return Array.isArray(cur&&cur[last.k])?{arr:cur[last.k],k:last.k}:null}
function syncRowLabel(m){var r=m.row||{},segs=m.segs||[],last=segs[segs.length-1]||{};try{
 if(last.k==='tx'){var acc=syncRowFind(segs.slice(0,-1));return (acc&&acc.name?esc(acc.name)+' — ':'')+esc(fmtTx(r))}
 if(last.k==='emps')return 'الموظف '+esc(r.name||r.user||'');
 if(last.k==='accounts')return 'الحساب '+esc(r.name||'');
}catch(e){}return esc(r.note||r.name||last.id||'')}
/* القرار بيتنفذ على البيانات نفسها، وبعدها سطر التعارض بيتخفي */
function syncSettle(m,keep){var c=syncStatus&&syncStatus.conflict,segs=m&&m.segs;if(!segs)return;
 var has=!!syncRowFind(segs),p=syncRowParent(segs);
 var rid=segs[segs.length-1].id;
 if(keep){delUnmark(rid);if(!has&&p&&m.row){p.arr.push(m.row);if(p.k==='tx')p.arr.sort(function(x,y){return (x.ts||0)-(y.ts||0)})}}
 if(!keep){delMark(rid);if(has&&p){for(var i=p.arr.length-1;i>=0;i--)if(String(p.arr[i].id)===String(rid)){
   /* النسخة المعدّلة بتتحفظ في السلة، ووقت القرار هو اللي بيحسم الحذف على الجهاز التاني */
   if(p.k==='tx'){var ac=syncRowFind(segs.slice(0,-1));(db.trash=db.trash||[]).push({id:uid(),k:'tx',ts:Date.now(),aid:(ac&&ac.id)||'',an:(ac&&ac.name)||'',accMeta:ac?accMetaOf(ac):{},tx:p.arr[i]})}
   p.arr.splice(i,1);break}}}
 if(c&&c.name)syncHideConflict(c.name);save();render();syRender()}
/* اسم الحقل اللي مختلف، بلغة المستخدم، جنب اسم النسخة */
var SYNC_FIELD_NAMES={name:'الاسم',phone:'التليفون',rep:'المندوب',memo:'الملاحظة',term:'مدة السداد',tu:'وحدة المدة',kind:'النوع',pname:'اسم البرنامج',logo:'الشعار',grace:'مدة السماح',amount:'المبلغ',date:'التاريخ',type:'نوع الحركة',note:'ملاحظة الحركة',no:'رقم الحركة',pm:'طريقة الدفع',chq:'تاريخ الشيك',carried:'الرصيد المرحّل',users:'المستخدمين',archive:'الأرشيف',debtLimit:'حد تنبيه المديونية',settings:'إعدادات يوم الشغل',invToday:'فواتيرها بتاريخ اليوم',payRcpt:'رقم الإيصال في الدفع',rcpt:'رقم الإيصال'};
function syncFieldLabel(f){
 var p=(f&&f.path)||[],key=String(p[p.length-1]||''),nm=SYNC_FIELD_NAMES[key]||key,row='';
 try{
  if(p[0]==='accounts'&&p[1]&&String(p[1]).charAt(0)==='#'){var id=String(p[1]).slice(1),a=db.accounts.filter(function(x){return String(x.id)===id})[0];if(a)row=' في حساب '+a.name}
 }catch(e){}
 return '«'+nm+'»'+row;
}
function syncFieldVal(v){if(v===null||v===undefined||v==='')return 'فاضي';if(typeof v==='object')return 'قيمة مختلفة';return String(v)}
/* الحل بضغطة: القيمة المختارة بتتكتب هنا، والدمج بعدها بيلاقي النسختين متفقين فبيكمّل */
function syncPickFields(which){
 var c=syncStatus&&syncStatus.conflict,fs=c&&c.clash&&c.clash.fields;if(!fs||!fs.length)return;
 fs.forEach(function(f){
  var p=(f.path||[]).slice(),key=p[p.length-1];if(!key)return;
  var v=(which==='there')?f.there:f.here;
  if(p[0]==='accounts'&&p[1]&&String(p[1]).charAt(0)==='#'){
   var id=String(p[1]).slice(1),acc=db.accounts.filter(function(x){return String(x.id)===id})[0];
   if(!acc||(v&&typeof v==='object'))return;
   if(v===null||v===undefined)delete acc[key];else acc[key]=v;
  } else if(p.length===1&&!(v&&typeof v==='object')){
   if(v===null||v===undefined)delete db[key];else db[key]=v;
  }
 });
 if(c.name)syncHideConflict(c.name);
 save();render();syRender();
 setTimeout(function(){try{syncNow()}catch(e){}},60);
}
/* قرار بيتاخد بضغطة: القيمة المختارة بتتكتب في الصف هنا، وبتتسجل في «picks» بالوقت،
   والدمج بيكتبها في النسختين قبل ما يقارن — فالسؤال ما بيرجعش تاني. */
function syncPickClash(which){
 var c=syncStatus&&syncStatus.conflict,cl=c&&c.clash;if(!cl)return;
 var at=Date.now();db.picks=db.picks||{};
 var y=cl.years&&cl.years[0],r=cl.rows&&cl.rows[0];
 if(y){
  var val=which==='there'?y.there:y.here,acc=db.accounts.find(function(a){return String(a.id)===String(y.acc)});
  if(acc&&Array.isArray(acc.tx))acc.tx.forEach(function(t){
   if(t.type==='open'&&String(t.note||'').trim()==='رصيد مرحّل من سنة '+y.year){t.amount=val;t.up=at;db.picks[String(t.id)]={at:at,row:JSON.parse(JSON.stringify(t))}}
  });
  (db.archive||[]).forEach(function(rec){
   if(+rec.year!==+y.year)return;
   rec.id=rec.id||('arch-'+y.year);
   (rec.accs||[]).forEach(function(x){if(String(x.id)===String(y.acc))x.carried=val});
   db.picks[String(rec.id)]={at:at,row:JSON.parse(JSON.stringify(rec))};
  });
 } else if(r){
  var v=which==='there'?r.there:r.here;
  db.accounts.forEach(function(a){(a.tx||[]).forEach(function(t){
   if(String(t.id)!==String(r.id))return;
   t.type=v.type;t.amount=v.amount;t.date=v.date;t.note=v.note;t.up=at;
   db.picks[String(t.id)]={at:at,row:JSON.parse(JSON.stringify(t))};
  })});
 } else return;
 if(c.name)syncHideConflict(c.name);
 save();render();syRender();setTimeout(function(){try{syncNow()}catch(e){}},60);
}
function syncRememberConflict(c){try{localStorage.setItem('ledger-sync-conflict',JSON.stringify(c))}catch(e){}}
function syncAccountNow(){
 if(syncBridge&&syncBridge.status)return syncBridge.status().then(function(r){return (r&&r.connected&&r.account)||null}).catch(function(){return null});
 if(!syncIsConfigured())return Promise.resolve(null);
 return Promise.resolve(syncMakeAuth().account());
}
/* على الموبايل مفيش نافذة من غير لمسة: لو التوكن منتهي، بنفضل متصلين وبنستنى أول لمسة،
   وبعدها التجديد بيحصل صامت. لو التوكن لسه صالح، بنزامن على طول زي الكمبيوتر. */
function syncTokenFresh(){
 try{var t=JSON.parse(localStorage.getItem('ledger-sync-tokens')||'null');return !!(t&&t.expires_at&&t.expires_at>Date.now())}catch(e){return false}
}
/* طلب التوكن العادي محتاج لمسة صريحة؛ الاستثناء الوحيد محاولة Load المبكرة. */
function syncArmGesture(){return false}
function syncGesture(){
 try{
  if(!syncAuth)return;
  syncAuth._gesture=true;
  if(syncGesture._t)clearTimeout(syncGesture._t);
  syncGesture._t=setTimeout(function(){try{syncAuth._gesture=false}catch(e){}},20000);
 }catch(e){}
}
/* تجديد Google المبكر وقت Load (طلب شريف): محاولة واحدة أثناء صفحة البدء،
   ولو Google منع النافذة من غير لمسة، محاولة أخيرة واحدة مع ضغطة «دخول»
   أو أول لمسة لو الدخول محفوظ. مفيش انتظار: الفتح بيكمل سواء نجحت أو فشلت،
   والمزامنة نفسها ما بتبدأش غير بعد فك قفل البرنامج زي ما هي.
   التجديد لحساب متصل أصلًا بس؛ الاتصال الجديد وقطع الاتصال للمدير من الإعدادات. */
function syncEarlyEligible(){
 if(syncBridge||!syncGoogle||!syncIsConfigured()||!syncIsOn()||syncTokenFresh())return false;
 try{return !!syncMakeAuth().account()}catch(e){return false}
}
function syncEarlyFinish(ok){
 if(ok){
  syncEarly.done=true;
  try{syncAccount=syncMakeAuth().account()||syncAccount}catch(e){}
  if(!document.body.classList.contains('locked')){try{syncStartQuiet()}catch(e){}}
 }else if(!document.body.classList.contains('locked')){
  try{syncEarlyArm()}catch(e){}
 }
 try{syRender();syncChip()}catch(e){}
}
function syncEarlyAttempt(source){
 if(syncEarly.done||syncTokenFresh()){syncEarly.done=true;return Promise.resolve(true)}
 if(source==='load'){if(syncEarly.load)return syncEarly.pending||Promise.resolve(false)}
 else if(syncEarly.gesture)return syncEarly.pending||Promise.resolve(false);
 if(!syncEarlyEligible())return Promise.resolve(false);
 if(source==='load')syncEarly.load=true;
 else{syncEarly.gesture=true;syncGesture()}
 if(syncEarly.pending)return syncEarly.pending;
 var raw;
 try{raw=Promise.resolve(syncMakeAuth().silent(source==='load'))}
 catch(e){raw=Promise.resolve(null)}
 var settled=raw.then(function(t){
   var ok=!!t&&syncTokenFresh();
   if(syncEarly.pending===settled||syncEarly.pending===timed)syncEarly.pending=null;
   syncEarlyFinish(ok);
   return ok;
 }).catch(function(){
   if(syncEarly.pending===settled||syncEarly.pending===timed)syncEarly.pending=null;
   syncEarlyFinish(false);
   return false;
 });
 /* لو GIS علّق (نافذة ممنوعة أو شبكة بطيئة) ما نحبسش محاولة اللمسة وراه:
    بعد 10 ثواني بنعتبر محاولة Load ما خلصتش، والطلب الأصلي لو نجح بعدها
    بيكمّل لوحده من غير نافذة تانية (GisAuth بيشارك نفس الطلب). */
 var timed=source==='load'
  ?Promise.race([settled,new Promise(function(res){setTimeout(function(){res(false)},10000)})])
     .then(function(ok){if(syncEarly.pending===timed)syncEarly.pending=null;return ok})
  :settled;
 syncEarly.pending=timed;
 return timed;
}
function syncEarlyArm(){
 if(syncEarly.armed||syncEarly.done||syncEarly.gesture||!syncEarlyEligible())return;
 syncEarly.armed=true;
 var h=function(){
  document.removeEventListener('pointerdown',h,true);
  document.removeEventListener('keydown',h,true);
  syncEarly.armed=false;
  try{syncEarlyAttempt('gesture')}catch(e){}
 };
 document.addEventListener('pointerdown',h,true);
 document.addEventListener('keydown',h,true);
}
function syncStartQuiet(){
 if(!syncIsConfigured()||!syncIsOn()){syRender();return Promise.resolve(false)}
 return syncAccountNow().then(function(acc){
  if(!acc){syRender();return false}
  syncAccount=acc;
  if(!syncStatus||syncStatus.phase==='off')syncStatus={phase:'idle'};
  /* الكمبيوتر (bridge) مالوش نوافذ، وكذلك مزامنة مايكروسوفت: بيبدأوا على طول. */
  if(syncBridge||!syncGoogle||syncTokenFresh())return syncStart();
  /* على الموبايل التوكن بيموت كل ساعة: التجديد المبكر وقت Load/أول لمسة
     بيحصل في syncEarlyAttempt، ولو فشل بنقول «محتاج دخول» والمحرك بيستنى
     من غير ما يفتح نافذة Google من محاولات المزامنة الدورية. */
  syncStatus={phase:'auth',code:'auth',error:'',lastResult:'none',pending:false};
  var e=syncBuild();if(!e)return false;
  e.enabled=true;syRender();syncChip();
  return true;
 });
}
function syncStart(){
 if(!_tabHeld&&!FS){try{localIssue('البرنامج مفتوح في تبويب تاني. المزامنة متوقفة هنا عشان ما تكتبش فوق بيانات التبويب الأول.')}catch(e){}return Promise.resolve(false)}
 if(!syncIsConfigured()||!syncIsOn()){syRender();return Promise.resolve(false)}
 return syncAccountNow().then(function(acc){
  if(!acc){syRender();return false}
  syncAccount=acc;var e=syncBuild();
  if(!e)return false;
  e.setEnabled(true);syRender();return true;
 });
}
function syncStop(){if(syncEngine)syncEngine.setEnabled(false);syRender()}
function syncConnect(){
 if(!isMgr()){deny();return}
 if(!syncIsConfigured()){notify('إعدادات مزامنة Google Drive مش موجودة في النسخة دي');return}
 syncGesture();
 if(syncBridge&&syncBridge.connect){
  var b=document.getElementById('syConnect');
  if(b){b.disabled=true;b.textContent='جاري فتح صفحة الدخول…'}
  syncBridge.connect().then(function(r){
   if(b)b.disabled=false;
   if(!r||!r.ok){syRender();notify('تعذر الاتصال بحساب '+(syncGoogle?'Google':'Microsoft')+(r&&r.error?' — '+r.error:''));return}
   syncAccount=r.account||null;syncSetOn(true);
   syncStart().then(function(){syRender();toast('تم الاتصال بـ '+syncLabel)});
  }).catch(function(e){if(b)b.disabled=false;syRender();notify('تعذر الاتصال: '+((e&&e.message)||e))});
  return;
 }
 syncSetOn(true);
 var b2=document.getElementById('syConnect');if(b2){b2.disabled=true;b2.textContent='جاري تسجيل الدخول…'}
 syncMakeAuth().begin().then(function(acc){
  if(b2)b2.disabled=false;
  if(acc){syncAccount=acc;syncStart().then(function(){syRender();toast('تم الاتصال بـ '+syncLabel)})}
  else{syncSetOn(false);syRender()}
 }).catch(function(e){
  if(b2)b2.disabled=false;syncSetOn(false);syRender();
  notify('تعذر تسجيل الدخول: '+((e&&e.message)||e));
 });
}
function syncDisconnect(){
 if(!isMgr()){deny();return}
 ask('هيتم فصل المزامنة عن '+syncLabel+'. البيانات اللي على الجهاز مش هتتغير، والملف اللي على '+syncLabel+' هيفضل زي ما هو.',function(){
  syncSetOn(false);
  var done=function(){if(syncEngine)syncEngine.setEnabled(false);syncEngine=null;syncAccount=null;syncStatus={phase:'off'};syRender();toast('تم قطع الاتصال')};
  if(syncBridge&&syncBridge.disconnect)syncBridge.disconnect().then(done).catch(done);
  else{if(syncAuth)syncAuth.disconnect();done()}
 },'قطع الاتصال','dng');
}
function syncNow(){
 if(!isMgr()){deny();return}
 if(!syncIsConfigured()||!syncIsOn()){notify('المزامنة مش متصلة');return}
 syncGesture();
 syncAccountNow().then(function(acc){
  if(acc)syncAccount=acc;
  var e=syncBuild();if(!e)return null;
  if(e.enabled){e._blocked=false;return e.runNow();}e.setEnabled(true);return null;
 }).then(function(r){
  if(r&&r.result==='conflict'){var cc=syncStatus&&syncStatus.conflict;if(!cc||cc.unique===true)toast('حصل تعارض واتحفظت النسختين');}
  else if(r&&r.result==='error')toast(syncStatus&&syncStatus.code==='verify'?'تعذر تأكيد نسخة آمنة على Drive. المزامنة ما خلصتش':'المزامنة ماخلصتش: '+((r.error&&r.error.message)||''));
  syncChip();
  syRender();
 }).catch(function(e){notify('تعذر التزامن: '+((e&&e.message)||e))});
}
function syncAnnounce(st){
 if(!st)return;
 var old=document.getElementById('syncSaveWarning');
 if(st.phase==='error'&&(st.code==='race'||st.code==='diverged'||st.code==='dup')){
  if(!old){old=document.createElement('div');old.id='syncSaveWarning';old.className='np';old.setAttribute('role','alert');old.style.cssText='background:#8a2511;color:white;padding:8px;text-align:center;';document.body.prepend(old)}
  old.textContent=st.code==='dup'?'المزامنة وقفت: على Drive ملفات أو مجلدات بأسماء متكررة أو نتيجة غير مؤكدة. سجلات الحسابات ما اتغيرتش.':'المزامنة وقفت لتفادي ضياع البيانات. شوف اسم نسخة الاسترجاع في الإعدادات ← المزامنة والنسخ.';
 }else if(old&&(st.phase==='ok'||st.phase==='off'))old.remove();
 if(st.conflict&&st.conflict.name&&st.conflict.unique===true&&syncAnnounced!=='c:'+st.conflict.name){
  syncAnnounced='c:'+st.conflict.name;
  try{toast((st.conflict.kept==='remote'?'نسخة الجهاز ده اتحفظت في ملف ':'نسخة الجهاز التاني اتحفظت في ملف ')+st.conflict.name)}catch(e){}
  return;
 }
 syncChip();
}
function syTime(ts){return ts?time12(ts):''}
/* المزامنة في مكان واحد بس: أيقونة الشريط العلوي هي الحالة وزر التحديث.
   إدارة الاتصال والنسخ والتعارض في الإعدادات، ومفيش حالة مكررة في الجانبي.
   تمت = صح، مستنية = ساعة، جارية = دوران، خطأ/مفيش نت = علامة حمرا. */
function syncStateInfo(){
 var p=(syncStatus&&syncStatus.phase)||'off',pend=!!(syncStatus&&syncStatus.pending),last=(syncStatus&&syncStatus.lastAt)?syTime(syncStatus.lastAt):'';
 var lastTxt=last?(' — آخر مزامنة '+last):' — لسه مفيش مزامنة ناجحة';
 if(p==='syncing'&&syncStatus&&syncStatus.busy)return{key:'busy',icon:'⟳',txt:'بيزامن…',tip:'جاري المزامنة دلوقتي'+lastTxt};
 if(p==='error')return{key:'err',icon:'✕',txt:'المزامنة واقفة',tip:'المزامنة وقفت بخطأ — اضغط للتحديث'+lastTxt};
 if(p==='offline')return{key:'err',icon:'✕',txt:'مفيش نت',tip:'مفيش اتصال بالنت — التغييرات هتتزامن أول ما النت يرجع'+lastTxt};
 if(p==='auth')return{key:'wait',icon:'◷',txt:'محتاج دخول',tip:'المزامنة مستنية تسجيل دخول Google'+lastTxt};
 if(p==='choice'||p==='conflict')return{key:'wait',icon:'◷',txt:p==='choice'?'محتاج اختيارك':'فيه تعارض',tip:'المزامنة مستنية قرارك من الإعدادات'+lastTxt};
 if(pend||p==='idle')return{key:'wait',icon:'◷',txt:'لسه ما اتزامنش',tip:'فيه تغييرات لسه ما وصلتش للجهاز التاني'+lastTxt};
 if(p==='ok'||p==='syncing')return{key:'ok',icon:'✓',txt:'متزامن',tip:'المزامنة تمت وكل التغييرات وصلت'+lastTxt};
 return null}
function syncChip(){
 var rb=document.getElementById('syncRefresh');
 if(!syncIsConfigured()||!syncIsOn()||!syncAccount){if(rb)rb.style.display='none';return}
 var st=syncStateInfo();if(!st){if(rb)rb.style.display='none';return}
 if(rb){rb.style.display='inline-flex';rb.dataset.state=st.key;
  rb.innerHTML='<svg class="sy-main" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/></svg><span class="sy-txt">'+st.txt+'</span><i class="sy-dot" aria-hidden="true"></i>';
  rb.title=st.tip+' — اضغط للتحديث الآن';rb.setAttribute('data-tip',st.tip);rb.setAttribute('aria-label',st.tip+' — تحديث المزامنة الآن')}
}
/* زرار التحديث: بيزامن فورًا، بيفك الوقفة زي «مزامنة الآن»، وبيقول النتيجة بالظبط. */
function syncRefreshNow(){
 if(!isMgr()){deny();return}
 if(!syncIsConfigured()||!syncIsOn()){notify('المزامنة مش متصلة');return}
 syncGesture();
 var rb=document.getElementById('syncRefresh');if(rb)rb.classList.add('busy');
 Promise.resolve().then(function(){
  return syncAccountNow().then(function(acc){
   if(acc)syncAccount=acc;
   var e=syncBuild();if(!e)return null;
   if(!e.enabled)e.enabled=true;
   e._blocked=false;e._fails=0;
   return e.runNow();
  });
 }).then(function(r){
  if(rb)rb.classList.remove('busy');
  syRender();syncChip();
  if(!r)return;
  if(r.result==='push')toast('تم رفع التغييرات');
  else if(r.result==='pull')toast('وصل تحديث من '+syncLabel);
  else if(r.result==='none')toast('مفيش جديد — كله متزامن');
  else if(r.result==='offline')toast('مفيش اتصال بالنت');
  else if(r.result==='error')notify('المزامنة ماخلصتش: '+((r.error&&r.error.message)||''));
 }).catch(function(e){if(rb)rb.classList.remove('busy');notify('تعذر التزامن: '+((e&&e.message)||e))});
}
function syncPhaseText(){
 var p=(syncStatus&&syncStatus.phase)||'off';
 if(p==='syncing')return 'بيتم التزامن…';
 if(p==='ok')return 'البيانات متزامنة';
 if(p==='conflict')return syncConflictShown()?'فيه حاجة محتاجة قرارك تحت':'البيانات متزامنة';
 if(p==='offline')return 'مفيش اتصال — هيتم الرفع أول ما النت يرجع';
 if(p==='idle')return 'جاهز للتزامن';
 if(p==='choice')return 'تم تأجيل الاختيار. اضغط «مزامنة الآن» لما تبقى جاهز تختار النسخة.';
 if(p==='auth')return 'محتاج تسجيل دخول تاني — دوس «مزامنة الآن»';
 if(p==='error'){if(syncStatus.code==='race'||syncStatus.code==='diverged'||syncStatus.code==='dup')return 'المزامنة وقفت لتفادي ضياع البيانات. راجع النسختين قبل ما تكمل.';if(syncStatus.code==='local')return 'المزامنة مستنية حفظ البيانات على الجهاز.';return 'آخر محاولة فشلت — البرنامج بيحاول تاني لوحده'}
 return 'المزامنة متوقفة';
}
function syRender(){
 var box=document.getElementById('syStat');if(!box)return;
 var cfgd=syncIsConfigured(),conn=!!syncAccount,h='';
 if(!cfgd){
  h='<div style="color:var(--mute);line-height:1.8">إعدادات مزامنة Google Drive مش موجودة في النسخة دي — حدّث الصفحة أو استخدم نسخة الكمبيوتر.</div>';
 }else if(!conn){
  h='<div style="line-height:1.85">المزامنة مقفولة. لما توصل حساب '+(syncGoogle?'Google':'Microsoft')+'، بياناتك بتتحفظ في ملف واحد جوه '+syncLabel+'، وأي حركة تتسجل على جهاز بتظهر على التاني.</div>';
 }else{
  h='<div style="line-height:1.9">متصل: <b>'+esc((syncAccount&&(syncAccount.email||syncAccount.name))||'')+'</b><br>'+esc(syncPhaseText());
  if(syncStatus&&syncStatus.lastAt)h+=' <small>('+syTime(syncStatus.lastAt)+')</small>';
  if(syncStatus&&syncStatus.pending)h+='<br><small>فيه تغييرات لسه بتترفع</small>';
   if(syncStatus&&syncStatus.backupWarning)h+='<br><small>تعذر ترتيب النسخ الاحتياطية التلقائية. سجل الحسابات ما اتغيرش بسبب ده.</small>';
  /* لو المحاولة فشلت، من غير السطر ده الشاشة بتقول "فشلت" وخلاص ومحدش يعرف السبب. */
  if(syncStatus&&syncStatus.phase==='error'&&syncStatus.error){
   if(syncStatus.code==='race'||syncStatus.code==='diverged')h+='<div role="alert">بيانات الجهاز محفوظة في نسخة منفصلة على Drive: <b class="fn">'+esc(syncStatus.error)+'</b></div>';
   else if(syncStatus.code==='verify')h+='<div style="margin-top:6px;font-size:12px;line-height:1.7;color:var(--red)">تعذر تأكيد نسخة آمنة على '+syncLabel+'. البيانات على الجهاز لسه موجودة. جرّب «مزامنة الآن» تاني.</div>';
   else h+='<div style="margin-top:6px;font-size:11.5px;line-height:1.6;direction:ltr;text-align:left;color:var(--mute);word-break:break-word">'+esc(String(syncStatus.error).slice(0,180))+'</div>';
  }
  h+='</div>';
  /* المرحلة 2: تعارضات العمليات — بتتزامن للجهازين وباقي البيانات بتكمل عادي */
  var oc=(syncEngine&&syncEngine.conflicts)?syncEngine.conflicts():[];
  if(oc.length){
   h+='<div style="margin-top:8px;line-height:1.9;font-size:12.5px;border-top:1px solid var(--line);padding-top:8px"><b>فيه '+oc.length+' تعارض مستني قرارك.</b> باقي البيانات بتتزامن عادي.'
    +'<div style="margin-top:7px"><button class="sec" id="opsResolve" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">حل التعارض</button></div></div>';
  }
  h+='<div style="margin-top:8px"><button class="sec" id="opsLogBtn" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">سجل المزامنة</button></div>';
  if(syncConflictShown()){
   var cf=syncStatus.conflict,m=(cf.missing&&cf.missing.length)?cf.missing[0]:null,cl=cf.clash;
   if(cl&&((cl.years&&cl.years.length)||(cl.rows&&cl.rows.length))){
    var y0=cl.years&&cl.years[0],r0=cl.rows&&cl.rows[0];
    h+='<div style="margin-top:8px;line-height:1.9;font-size:12.5px;border-top:1px solid var(--line);padding-top:8px"><b>محتاج قرارك:</b> '
      +(y0?('إقفال سنة '+y0.year+(y0.name?' لحساب '+esc(y0.name):'')+' اتعمل على الجهازين بمبلغين مختلفين — هنا <b class="num">'+fmt(y0.here)+'</b> وفي النسخة التانية <b class="num">'+fmt(y0.there)+'</b>')
           :('حركة اتعدلت على الجهازين بشكل مختلف — هنا '+fmt(r0.here.amount)+' ('+esc(String(r0.here.date))+'، '+esc(NAME[r0.here.type]||'')+') وفي النسخة التانية '+fmt(r0.there.amount)+' ('+esc(String(r0.there.date))+'، '+esc(NAME[r0.there.type]||'')+')'))
      +'<div style="margin-top:7px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">'
      +'<button class="sec" data-cyh="1" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">استخدم القيمة هنا'+(y0?' ('+fmt(y0.here)+')':(r0?' ('+fmt(r0.here.amount)+')':''))+'</button>'
      +'<button class="sec" data-cyt="1" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">استخدم القيمة في النسخة التانية'+(y0?' ('+fmt(y0.there)+')':(r0?' ('+fmt(r0.there.amount)+')':''))+'</button>'
      +'<button class="sec" data-cbh="1" style="width:auto;display:inline-block;font-size:11.5px;padding:2px 9px">إخفاء</button></div>'
      +'<div style="margin-top:6px;font-size:11px;color:var(--mute)">مفيش حاجة اتغيرت ولا اتشالت. النسخة التانية محفوظة في ملف '+esc(cf.name)+'</div></div>';
   } else if(cl&&cl.fields&&cl.fields.length){
    var f0=cl.fields[0];
    h+='<div style="margin-top:8px;line-height:1.9;font-size:12.5px;border-top:1px solid var(--line);padding-top:8px"><b>محتاج قرارك:</b> '+esc(syncFieldLabel(f0))+' مختلف — هنا <b class="num">'+esc(syncFieldVal(f0.here))+'</b> وفي النسخة التانية <b class="num">'+esc(syncFieldVal(f0.there))+'</b>'
      +(cl.fields.length>1?' <small style="color:var(--mute)">(وفي '+(cl.fields.length-1)+' غيرها)</small>':'')
      +'<div style="margin-top:7px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">'
      +'<button class="sec" data-cfh="1" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">استخدم اللي هنا</button>'
      +'<button class="sec" data-cft="1" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">استخدم اللي في النسخة التانية</button>'
      +'<button class="sec" data-cbh="1" style="width:auto;display:inline-block;padding:2px 9px;font-size:11.5px">إخفاء</button></div>'
      +'<div style="margin-top:6px;font-size:11px;color:var(--mute)">مفيش حاجة اتغيرت ولا اتشالت، والمزامنة شغالة. النسخة التانية محفوظة في ملف '+esc(cf.name)+'</div></div>';
   } else if(m){
    var here=(m.gone==='here');
    h+='<div style="margin-top:8px;line-height:1.9;font-size:12.5px;border-top:1px solid var(--line);padding-top:8px">'
      +'<b>محتاج قرارك:</b> '+(here?'حاجة اتحذفت من الجهاز ده واتعدلت في الجهاز التاني':'حاجة اتحذفت من الجهاز التاني واتعدلت هنا')+' — '+syncRowLabel(m)
      +(cf.missing.length>1?' <small style="color:var(--mute)">(وفي '+(cf.missing.length-1)+' غيرها)</small>':'')
      +'<div style="margin-top:7px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">'
      +'<button class="sec" data-cbr="1" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">'+(here?'رجّعها':'سيبها زي ما هي')+'</button>'
      +'<button class="sec" data-cbd="1" style="width:auto;display:inline-block;padding:4px 12px;font-size:12px">'+(here?'سيبها متمسوحة':'امسحها')+'</button>'
      +'<button class="sec" data-cbh="1" style="width:auto;display:inline-block;font-size:11.5px;padding:2px 9px">إخفاء</button></div>'
      +'<div style="margin-top:6px;font-size:11px;color:var(--mute)">النسخة التانية محفوظة في ملف '+esc(cf.name)+'</div></div>';
   }else{
    h+='<div style="margin-top:8px;line-height:1.8;font-size:12px;border-top:1px solid var(--line);padding-top:8px">آخر تعارض: النسخة التانية محفوظة في ملف <span class="fn">'+esc(cf.name)+'</span>. <button class="sec" data-cbh="1" style="font-size:11.5px;padding:2px 9px;margin-inline-start:6px">إخفاء</button></div>';
   }
  }
 }
 box.innerHTML=h;
 var cyh=box.querySelector('[data-cyh]');
 if(cyh)cyh.onclick=function(){syncPickClash('here')};
 var cyt=box.querySelector('[data-cyt]');
 if(cyt)cyt.onclick=function(){syncPickClash('there')};
 var cfh=box.querySelector('[data-cfh]');
 if(cfh)cfh.onclick=function(){syncPickFields('here')};
 var cft=box.querySelector('[data-cft]');
 if(cft)cft.onclick=function(){syncPickFields('there')};
 var cbtn=box.querySelector('[data-cbh]');
 if(cbtn)cbtn.onclick=function(){var c=syncStatus&&syncStatus.conflict;if(c&&c.name)syncHideConflict(c.name);syRender()};
 var cbr=box.querySelector('[data-cbr]');
 if(cbr)cbr.onclick=function(){var c=syncStatus&&syncStatus.conflict;if(c&&c.missing&&c.missing[0])syncSettle(c.missing[0],true)};
 var cbd=box.querySelector('[data-cbd]');
 if(cbd)cbd.onclick=function(){var c=syncStatus&&syncStatus.conflict;if(c&&c.missing&&c.missing[0])syncSettle(c.missing[0],false)};
 var b=document.getElementById('syConnect');if(b)b.style.display=(cfgd&&!conn)?'':'none';
 var t=document.getElementById('syOn');if(t){t.checked=conn&&syncIsOn();t.disabled=!conn}
 var n=document.getElementById('syNow');if(n)n.style.display=conn?'':'none';
 var o=document.getElementById('syOff');if(o)o.style.display=conn?'':'none';
}

/* ===== شاشة حل التعارض وسجل المزامنة (المرحلتين 2 و3) ===== */
function opsFieldName(c){
 if(c.kind==='dup-name')return 'حسابين جداد بنفس الاسم';
 if(c.kind==='close-tx')return 'يوم '+(c.day||'')+' مقفول وحركة وصلت له';
 if(c.move)return 'نقل حركة ضد تعديلها';
 var M={amount:'المبلغ',term:'مدة السداد',name:'الاسم',phone:'التليفون',rep:'المندوب',memo:'الملاحظة',date:'التاريخ',type:'نوع الحركة',no:'الرقم',note:'ملاحظة الحركة',grace:'مدة السماح',pm:'طريقة الدفع',tu:'وحدة المدة',
  'settings.dayStart':'وقت تبديل يوم الشغل','settings.dayEntryCheck':'وقت فحص إدخال اليوم',settings:'إعدادات يوم الشغل',archive:'أرشيف سنة',users:'بيانات المستخدمين'};
 return (M[c.field]||c.field||'الحقل')+(c.kind==='del-edit'?' — حذف ضد تعديل':'');
}
function opsSideLabel(c,side){
 var v=side==='a'?c.valA:c.valB,dev=side==='a'?c.devA:c.devB;
 if(c.kind==='close-tx')return side==='a'?'التقفيل يفضل والحركة تتراجع':'الحركة تفضل واليوم يتعاد فتحه للمراجعة';
 if(c.move)return v==null?'النقل يفضل زي ما هو':'التعديل يطبق على المنقولة في '+(c.move.toAccName||'الحساب الهدف');
 return 'قيمة '+(dev||'جهاز');
}
function opsValText(v,c){
 if(v===null||v===undefined)return 'محذوف';
 if(typeof v==='object')return 'سجل كامل';
 if(c&&c.field==='type')return NAME[v]||String(v);
 if(c&&c.field==='pm')return v==='trf'?'تحويل':v==='chq'?'شيك':'كاش';
 return String(v);
}
function opsNumericField(f){return f==='amount'||f==='term'||f==='grace'}
function opsConflictDialog(){
 var list=(syncEngine&&syncEngine.conflicts)?syncEngine.conflicts():[];
 if(!list.length){notify('مفيش تعارض مستني قرار');return}
 var h='<div style="color:var(--mute);font-size:12.5px;line-height:1.8;margin-bottom:8px">التعارضات دي حصلت لأن الجهازين عدّلوا نفس الحاجة قبل ما يشوفوا بعض. مفيش حاجة اتغيرت من نفسها — اختار القيمة الصح، والقرار هيوصل للجهاز التاني فورًا.</div>';
 list.forEach(function(c,i){
  h+='<div class="card np" style="margin-bottom:10px;padding:10px">'
   +'<div style="font-weight:600">'+esc(c.accName||'—')+(c.rowName?' — '+esc(c.rowName):'')+'</div>'
   +'<div style="font-size:12.5px;color:var(--mute)">'+esc(opsFieldName(c))+'</div>';
  if(c.kind==='close-tx'){
   h+='<div style="font-size:12.5px;margin-top:6px;line-height:1.8">اليوم <b class="num">'+esc(c.day||'')+'</b> اتقفل'+(c.closeBy?' بواسطة '+esc(c.closeBy):'')+'، ووصلته حركة ('+esc({add:'إضافة',edit:'تعديل',del:'حذف'}[c.txKind]||'تغيير')+') من جهاز تاني. الحركة والتقفيل الاتنين موجودين لحد ما تختار، ومفيش حاجة ضاعت.</div>';
  }else if(c.move){
   h+='<div style="font-size:12.5px;margin-top:6px;line-height:1.8">الحركة اتنقلت من <b>'+esc(c.move.fromAccName||'حساب')+'</b> إلى <b>'+esc(c.move.toAccName||'حساب تاني')+'</b> على جهاز، واتعدّلت على الجهاز التاني قبل ما يشوفوا بعض. الحركة موجودة مرة واحدة بس لحد القرار.</div>'
    +'<div style="font-size:12.5px">الأصلي: <b class="num">'+esc(opsValText(c.original,c))+'</b> — بعد التعديل: <b class="num">'+esc(opsValText(c.valA==null?c.valB:c.valA,c))+'</b></div>';
  }else{
   h+='<div style="font-size:12.5px;margin-top:6px">الأصلي: <b class="num">'+esc(opsValText(c.original,c))+'</b></div>'
    +'<div style="font-size:12.5px">'+esc(c.devA)+': <b class="num">'+esc(opsValText(c.valA,c))+'</b> <small style="color:var(--mute)">'+esc(syTime(c.tsA))+'</small></div>'
    +'<div style="font-size:12.5px">'+esc(c.devB)+': <b class="num">'+esc(opsValText(c.valB,c))+'</b> <small style="color:var(--mute)">'+esc(syTime(c.tsB))+'</small></div>';
  }
  h+='<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">'
   +'<button class="sec" data-oa="'+i+'" style="width:auto;padding:4px 10px;font-size:12px">'+esc(opsSideLabel(c,'a'))+'</button>'
   +'<button class="sec" data-ob="'+i+'" style="width:auto;padding:4px 10px;font-size:12px">'+esc(opsSideLabel(c,'b'))+'</button>';
  if(c.kind==='dup-name')h+='<button class="sec" data-om="'+i+'" style="width:auto;padding:4px 10px;font-size:12px">ادمج الحسابين</button><button class="sec" data-ok="'+i+'" style="width:auto;padding:4px 10px;font-size:12px">سيبهم الاتنين</button>';
  else if(c.kind!=='close-tx'&&!c.move&&c.kind!=='del-edit'&&c.field!=='type')h+='<input id="opsc'+i+'" placeholder="أو اكتب القيمة" style="width:120px;display:inline-block"><button class="sec" data-oc="'+i+'" style="width:auto;padding:4px 10px;font-size:12px">استخدمها</button>';
  h+='</div></div>';
 });
 dlg('حل التعارض',h,[['تمام','']],true);
}
function opsLogDialog(){
 var lines=(syncEngine&&syncEngine.log)?syncEngine.log():[];
 var res=(syncEngine&&syncEngine.resolutions)?syncEngine.resolutions():[];
 var h='<div style="font-size:12.5px;line-height:1.9"><b>آخر عمليات المزامنة</b><div style="max-height:34vh;overflow:auto">'
  +(lines.length?lines.slice(-60).reverse().map(function(x){return '<div>'+esc(syTime(x.ts))+' — '+esc(x.text)+'</div>'}).join(''):'<div style="color:var(--mute)">لسه مفيش عمليات</div>')
  +'</div>';
 h+='<div style="margin-top:10px"><b>قرارات التعارض</b><div style="max-height:26vh;overflow:auto">'
  +(res.length?res.slice(-30).reverse().map(function(r){
     var ch=r.choice==='merge'?'دمج الحسابين':r.choice==='keep'?'إبقاء الاتنين':r.choice==='a'?'قيمة '+esc(r.by||''):r.choice==='b'?'قيمة الجهاز التاني':(r.value!=null?'قيمة يدوية: '+esc(String(r.value)):'قرار');
     return '<div>'+esc(syTime(r.t))+' — '+esc(r.acc||'')+(r.row?' / '+esc(r.row):'')+' — '+esc(opsFieldName(r))+' — '+ch+'</div>';
    }).join(''):'<div style="color:var(--mute)">مفيش قرارات لسه</div>')
  +'</div></div>';
 dlg('سجل المزامنة',h,[['تمام','']],true);
}
document.addEventListener('click',function(e){
 var t=e.target;
 if(!t)return;
 if(t.id==='opsResolve'){e.preventDefault();opsConflictDialog();return}
 if(t.id==='opsLogBtn'){e.preventDefault();opsLogDialog();return}
 var k=t.closest&&t.closest('[data-oa],[data-ob],[data-oc],[data-om],[data-ok]');
 if(!k)return;
 var list=(syncEngine&&syncEngine.conflicts)?syncEngine.conflicts():[];
 var idx=k.hasAttribute('data-oa')?+k.getAttribute('data-oa'):k.hasAttribute('data-ob')?+k.getAttribute('data-ob'):k.hasAttribute('data-oc')?+k.getAttribute('data-oc'):k.hasAttribute('data-om')?+k.getAttribute('data-om'):+k.getAttribute('data-ok');
 var c=list[idx];if(!c||!syncEngine||!syncEngine.resolve)return;
 e.preventDefault();
 if(c.kind==='close-tx'&&!isMgr()){deny();return}
 if(k.hasAttribute('data-oa')){syncEngine.resolve(c.id,'a');toast('اتحل التعارض')}
 else if(k.hasAttribute('data-ob')){syncEngine.resolve(c.id,'b');toast('اتحل التعارض')}
 else if(k.hasAttribute('data-oc')){
  var el=document.getElementById('opsc'+idx),v=el?String(el.value).trim():'';
  if(v===''){notify('اكتب القيمة الأول');return}
  syncEngine.resolve(c.id,'custom',opsNumericField(c.field)?Number(v):v);toast('اتحل التعارض');
 }
 else if(k.hasAttribute('data-om')){syncEngine.resolve(c.id,'merge');toast('اتدمج الحسابين')}
 else {syncEngine.resolve(c.id,'keep');toast('سابتهم الاتنين')}
 dclose();syRender();
 setTimeout(function(){var l=(syncEngine&&syncEngine.conflicts)?syncEngine.conflicts():[];if(l.length)opsConflictDialog()},300);
});

function syncBoot(){
 var ttl=document.getElementById('syTitle'),c=document.getElementById('syConnect'),nt=document.getElementById('syNote');
 if(ttl)ttl.textContent='مزامنة Google Drive';
 if(c){c.onclick=syncConnect;c.textContent='الاتصال بحساب '+(syncGoogle?'Google':'Microsoft')}
 if(nt)nt.textContent='الملف بيتحفظ جوه Google Drive في مجلد «@@APP_NAME@@». البرنامج بيشوف بس الملفات اللي عملها بنفسه. على الموبايل، لو دخول Google انتهى والمزامنة مفعلة، التجديد بيتحاول وقت صفحة البدء، ولو احتاج لمسة بيحصل مع «دخول» أو أول لمسة.';
 var s=document.getElementById('syOn');if(s)s.onchange=function(){
  if(!isMgr()){s.checked=syncIsOn();deny();return}
  if(s.checked){syncSetOn(true);syncGesture();syncStart().then(function(ok){if(!ok)syRender()})}
  else{syncSetOn(false);if(syncEngine)syncEngine.setEnabled(false);syRender()}
 };
 var n=document.getElementById('syNow');if(n)n.onclick=syncNow;
 var rf=document.getElementById('syncRefresh');if(rf)rf.onclick=syncRefreshNow;
 var o=document.getElementById('syOff');if(o)o.onclick=syncDisconnect;
 /* أثناء صفحة Load وقبل إخفائها، من غير انتظار النتيجة. */
 try{syncEarlyAttempt('load')}catch(e){}
 syRender();
 if(!syncBridge&&window.PharmacySync&&syncIsConfigured()){
  if(syncGoogle)return;
  syncMakeAuth().complete().then(function(acc){
   if(!acc)return;
   syncAccount=acc;syncSetOn(true);
   if(!document.body.classList.contains('locked'))syncStart().then(function(){syRender()});
  }).catch(function(e){notify('تعذر إكمال تسجيل الدخول: '+((e&&e.message)||e))});
 }
 window.addEventListener('online',function(){if(syncEngine&&syncEngine.enabled)try{syncEngine.resume()}catch(e){}});
 document.addEventListener('visibilitychange',function(){
  if(!syncEngine||!syncEngine.enabled)return;
  try{if(document.hidden)syncEngine.pause();else syncEngine.resume()}catch(e){}
 });
}

showLoadBanner();
if(!window.pharmacyDB&&location.protocol!=='file:'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(function(){console.warn('Offline cache is not ready')});
}
bkInit();
try{syncBoot()}catch(e){}
render();
try{usersAdopt();if(auth)usersPush()}catch(e){}
if(auth&&sessOk())unlock();else showLock(auth?'login':'setup');
(function(){var b=document.getElementById('bootSplash');if(b)b.remove()})();
/* ===== hint bubble: anchored to its trigger, flipped to stay on screen, never drawn over the data ===== */
(function(){
 var box=null,cur=null,GAP=7,PAD=8;
 function layer(){if(box&&box.isConnected)return box;box=document.createElement('div');box.id='tipBox';box.setAttribute('role','tooltip');document.body.appendChild(box);return box}
 function find(el){
  if(!el||!el.closest)return null;
  var h=el.closest('[data-tip]'),t=h?h.getAttribute('data-tip'):'';
  return t?{el:h,text:t}:null}
 function hide(){
  cur=null;if(box){box.classList.remove('on');box.textContent=''}}
 function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
 function place(el,b){
  var vw=window.innerWidth||document.documentElement.clientWidth,vh=window.innerHeight||document.documentElement.clientHeight;
  var r=el.getBoundingClientRect();
  /* the trigger's own block (its stat card or its table cell) is what the bubble must not cover */
  var blk=el.closest('.stat')||el.closest('th')||el.closest('td')||el;
  var br=blk.getBoundingClientRect(),bw=b.offsetWidth,bh=b.offsetHeight;
  var cx=r.left+r.width/2-bw/2,cy=r.top+r.height/2-bh/2;
  var above={left:cx,top:br.top-GAP-bh,room:br.top-GAP-PAD};
  var below={left:cx,top:br.bottom+GAP,room:vh-PAD-br.bottom-GAP};
  var left={left:br.left-GAP-bw,top:cy,room:br.left-GAP-PAD};
  var right={left:br.right+GAP,top:cy,room:vw-PAD-br.right-GAP};
  var pick=null;
  if(above.room>=0)pick=above;                       /* above the block: never touches the numbers */
  else if(below.room>=0)pick=below;
  else if(left.room>=0&&bw<=vw-2*PAD)pick=left;
  else if(right.room>=0&&bw<=vw-2*PAD)pick=right;
  else{pick=[above,below,left,right].sort(function(a,c){return c.room-a.room})[0]}
  b.style.left=Math.round(clamp(pick.left,PAD,Math.max(PAD,vw-PAD-bw)))+'px';
  b.style.top=Math.round(clamp(pick.top,PAD,Math.max(PAD,vh-PAD-bh)))+'px'}
 function show(h){
  if(!h||!h.text)return;
  if(cur&&cur.el===h.el&&box&&box.classList.contains('on'))return;
  hide();
  var el=h.el;
  var b=layer();b.textContent=h.text;b.classList.add('on');cur=h;place(el,b)}
 document.addEventListener('pointerover',function(e){var h=find(e.target);if(h)show(h);else if(cur&&!cur.el.contains(e.target))hide()},true);
 document.addEventListener('pointerout',function(e){if(cur&&cur.el.contains(e.target)&&!(e.relatedTarget&&cur.el.contains(e.relatedTarget)))hide()},true);
 document.addEventListener('focusin',function(e){var h=find(e.target);if(h)show(h)},true);
 document.addEventListener('focusout',function(e){if(cur&&cur.el.contains(e.target))hide()},true);
 document.addEventListener('click',function(){hide()},true);
 document.addEventListener('keydown',function(e){if(e.key==='Escape')hide()},true);
 window.addEventListener('scroll',function(){hide()},{capture:true,passive:true});
 window.addEventListener('resize',function(){hide()});
 window.addEventListener('beforeprint',function(){hide()});
})();

/* 5.1.1: تنقّل حقيقي واحد — قائمة جانبية (كمبيوتر) وشريط سفلي + ورقة أفعال (موبايل) */
function paintRail(){
 var u=document.getElementById('railUser'),uc=document.getElementById('usrChip'),av=document.getElementById('railAva');
 var _rk=(uc?uc.textContent.trim():'')+'|'+(typeof ROLE!=='undefined'?ROLE:'');
 if(paintRail._k===_rk){var st0=document.getElementById('setBtn');
  if(st0)st0.classList.toggle('on',typeof sp!=='undefined'&&sp&&sp.style.display==='block');return}
 paintRail._k=_rk;
 if(u&&uc&&uc.textContent.trim()){u.textContent=uc.textContent.trim();u.title=u.textContent;
  /* نفس أفاتار تسجيل الدخول بالظبط: أيقونة شخص ناعمة ودرع للمدير، من غير دائرة حروف */
  if(av)av.innerHTML=uavaHtml(typeof ROLE!=='undefined'&&ROLE==='emp'&&typeof EMP!=='undefined'&&EMP?(EMP.id||EMP.user):'own',
   !(typeof ROLE!=='undefined'&&ROLE==='emp'))}
 var st=document.getElementById('setBtn');
 if(st)st.classList.toggle('on',typeof sp!=='undefined'&&sp&&sp.style.display==='block')}
function panelSync(){
 if(sp.style.display!=='block'&&typeof onSettingsClosed==='function')onSettingsClosed();
 var open=sp.style.display==='block'||alp.style.display==='block';
 document.body.classList.toggle('panel-open',open);modalScrollSync();paintRail();
if(typeof navObserve==='function')navObserve()}
document.body.appendChild(sp);document.body.appendChild(alp);
new MutationObserver(panelSync).observe(sp,{attributes:true,attributeFilter:['style']});
new MutationObserver(panelSync).observe(alp,{attributes:true,attributeFilter:['style']});
var _scrim=document.getElementById('panelScrim');
if(_scrim)_scrim.onclick=function(){sp.style.display='none';alp.style.display='none';modalScrollSync()};
function goPage(k){
 db.sel=null;editId=null;from=to='';tab='st';htab=k;if(k==='day')hday=today();if(k==='close')closeDaySel=today();
 sp.style.display='none';alp.style.display='none';closeSheet();render();window.scrollTo(0,0)}
function closeRailSubs(exceptId){
 [['railAccTabs','railAccBtn'],['railRepTabs','railRepBtn']].forEach(function(pair){
  if(pair[0]===exceptId)return;
  var t=document.getElementById(pair[0]),b=document.getElementById(pair[1]);
  if(t)t.hidden=true;if(b)b.setAttribute('aria-expanded','false')})}
function toggleRailSub(tabsId,btnId){
 var tabs=document.getElementById(tabsId),btn=document.getElementById(btnId);
 if(!tabs||!btn)return;
 var show=tabs.hidden;
 closeRailSubs(show?tabsId:null);
 tabs.hidden=!show;btn.setAttribute('aria-expanded',String(show));
 if(show&&document.body.classList.contains('railmini')){
  var r=btn.getBoundingClientRect(),rail=document.getElementById('rail');
  var zf=parseFloat(document.body.style.zoom)||1;
  var railW=rail?rail.getBoundingClientRect().width/zf:84;
  tabs.style.insetInlineStart=(railW+10)+'px';
  tabs.style.top=Math.max(8,Math.min(window.innerHeight/zf-tabs.offsetHeight-8,r.top/zf))+'px'}}
function appNav(k,e){
 if(e)e.stopPropagation();
 if(k==='out'){closeRailSubs();closeSheet();doLogout();return}
 if(k==='accs'){
  if(window.innerWidth>900){toggleRailSub('railAccTabs','railAccBtn');return}
  /* الموبايل: الحسابات تفتح الموردين على طول، والتبويبان جوه الصفحة */
  goPage('co');return}
 if(k==='reports'){
  if(window.innerWidth>900){toggleRailSub('railRepTabs','railRepBtn');return}
  openNavSheet('reports');return}
 closeRailSubs();
 if(k==='more'){openNavSheet('more');return}
 if(k==='home'){goPage('home');return}
 goPage(k)}
document.querySelectorAll('[data-appnav]').forEach(function(b){b.onclick=function(e){appNav(b.dataset.appnav,e)}});
document.querySelectorAll('[data-accpage]').forEach(function(b){b.onclick=function(e){e.stopPropagation();
 closeRailSubs();goPage(b.dataset.accpage)}});
document.querySelectorAll('[data-reppage]').forEach(function(b){b.onclick=function(e){e.stopPropagation();
 closeRailSubs();goPage(b.dataset.reppage)}});
document.addEventListener('click',function(e){
 if(!e.target.closest('#railAcc,#railRep'))closeRailSubs()});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape')closeRailSubs()});
window.addEventListener('resize',function(){
 if(document.body.classList.contains('railmini'))closeRailSubs()});
var _sb2=document.getElementById('searchBtn');if(_sb2)_sb2.onclick=function(e){e.stopPropagation();gSearch()};
/* ورقة الأفعال السريعة: نفس أفعال البرنامج الحقيقية حسب السياق */
var ACTIC={
 inv:'<svg viewBox="0 0 24 24"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
 pay:'<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>',
 ret:'<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
 sup:'<svg viewBox="0 0 24 24"><path d="M2 21a8 8 0 0 1 13.3-6"/><circle cx="10" cy="8" r="5"/><path d="M19 16v6M22 19h-6"/></svg>',
 oth:'<svg viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8l-7-6H6a2 2 0 0 0-2 2v3"/><path d="M14 2v5h5M3 13h6M6 10v6"/><path d="M2 17a2 2 0 0 0 2 2h16"/></svg>',
 quick:'<svg viewBox="0 0 24 24"><path d="M13 2 3 14h7l-1 8 10-12h-7z"/></svg>',
 co:'<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
 ot:'<svg viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
 fc:'<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
 ap:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 15h4M7 18h7"/></svg>',
 close:'<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
 sum:'<svg viewBox="0 0 24 24"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>',
 pr:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 14h4M7 18h7"/></svg>',
 out:'<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
 settings:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
 help:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.8M12 17.2v.3"/></svg>',
 elev:'<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M17 6l2 2M14 9l2 2"/></svg>'};
function closeSheet(){var s=document.getElementById('actSheet');if(s)s.classList.remove('open');modalScrollSync()}
function openSheet(){
 var s=document.getElementById('actSheet'),box=document.getElementById('actActs'),ttl=document.getElementById('actTitle');
 if(!s||!box)return;
 var a=acc(),acts=[];
 if(a){
  ttl.textContent='تسجيل في حساب '+a.name;
  acts=[['inv','+ فاتورة','فاتورة جديدة للحساب ده'],['pay','+ دفع','دفعة جديدة للحساب ده'],
        ['ret','+ مرتجع','مرتجع جديد للحساب ده'],['quick','إدخال سريع','عدة فواتير أو مرتجعات أو دفعات حسب النوع']];
 }else{
  ttl.textContent='إضافة سريعة';
  acts=[['inv','+ فاتورة','تختار الحساب وتسجل'],['pay','+ دفع','تختار الحساب وتسجل'],['ret','+ مرتجع','تختار الحساب وتسجل'],
        ['sup','+ مورد جديد','حساب مورد جديد'],['oth','+ مورد آخر جديد','موردين أخرى جديد']];
 }
 acts=acts.filter(function(x){return (x[0]==='sup'||x[0]==='oth')?can('acc'):can('tx')});
 box.innerHTML=acts.map(function(x){
  return '<button type="button" class="act" data-act2="'+x[0]+'"><span class="ic">'+ACTIC[x[0]]+'</span>'+x[1]+'<small>'+x[2]+'</small></button>'}).join('');
 box.querySelectorAll('[data-act2]').forEach(function(b){b.onclick=function(){
  var k=b.dataset.act2;closeSheet();
  if(k==='sup'||k==='oth'){openAddAcc(k);return}
  if(k==='quick'){openQuick();return}
  if(acc()){switchEntryType(k,true);return}
  openQuickTx(k)}});
 s.classList.add('open');modalScrollSync()}
function openNavSheet(kind){
 var s=document.getElementById('actSheet'),box=document.getElementById('actActs'),ttl=document.getElementById('actTitle');
 if(!s||!box)return;
 var acts=kind==='accs'
  ?[['co','الموردين','تفاصيل الموردين واختيار حساب'],['ot','موردين أخرى','تصريف / مستحضرات / مستلزمات']]
  :kind==='reports'
  ?[['sum','إجمالي المديونية','الإجمالي الكلي للموردين وموردين أخرى'],['pr','تقرير فترة','مدفوعات أو فواتير أو مرتجعات بين تاريخين'],['ap','خطة سداد المتأخرات','مبلغ يومي موزع حسب متأخرات كل شركة']]
  :[['sum','التقارير','إجمالي المديونية وتقرير فترة وخطة سداد المتأخرات'],['close','تقفيل اليوم','مراجعة واعتماد يوم الشغل'],
    ['settings','الإعدادات','المظهر والمزامنة والصلاحيات'],['help','المساعدة','الدليل والشرح وإيه الجديد']]
    .concat(ROLE==='emp'&&!ELEV?[['elev','دخول المدير','صلاحيات مؤقتة بكلمة السر']]:[])
    .concat([['out','تسجيل خروج','الخروج من البرنامج']]);/* البحث والإشعارات والمزامنة فوق؛ الإعدادات والمساعدة هنا على الموبايل */
 ttl.textContent=kind==='accs'?'الحسابات':kind==='reports'?'التقارير':'المزيد';
 var wdRow=kind==='more'?'<div class="workdayMore" role="status" aria-label="يوم الشغل الحالي '+today()+'"><span>يوم الشغل:</span><b class="num">'+today()+'</b></div>':'';
 box.innerHTML=wdRow+acts.map(function(x){
  return '<button type="button" class="act" data-navsheet="'+x[0]+'"><span class="ic">'+(ACTIC[x[0]]||ACTIC.sup)+'</span>'+x[1]+'<small>'+x[2]+'</small></button>'}).join('');
 box.querySelectorAll('[data-navsheet]').forEach(function(b){b.onclick=function(){
  var k=b.dataset.navsheet;closeSheet();
  if(k==='co'||k==='ot'||k==='pr'||k==='close'){goPage(k);return}
  if(k==='sum'&&kind==='more'){openNavSheet('reports');return}
  if(k==='sum'){goPage('sum');return}
  if(k==='settings'){openSettingsPanel();return}
  if(k==='help'){showHelp();return}
  if(k==='elev'){elevAsk();return}
  appNav(k)}});
 s.classList.add('open');modalScrollSync()}
var _fab=document.getElementById('fabAdd');
if(_fab)_fab.onclick=function(e){e.stopPropagation();openSheet()};
var _sheet=document.getElementById('actSheet');
if(_sheet)_sheet.onclick=function(e){if(e.target===_sheet)closeSheet()};
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeSheet()});
/* 6.0.1: تصغير/تكبير القائمة الجانبية على الكمبيوتر، والاسم فوق يفضل ظاهر */
var _railT=document.getElementById('railToggle');
function applyRailMini(mini){
 closeRailSubs();
 document.body.classList.toggle('railmini',!!mini);
 if(_railT){_railT.setAttribute('aria-expanded',mini?'false':'true');
  _railT.title=mini?'تكبير القائمة':'تصغير القائمة';_railT.setAttribute('data-tip',mini?'تكبير القائمة':'تصغير القائمة');
  var lb=_railT.querySelector('span');if(lb)lb.textContent=mini?'تكبير القائمة':'تصغير القائمة'}
 document.querySelectorAll('.railbtn,.railout').forEach(function(b){
  var t=b.querySelector('span:not(.rbadge)');
  var label=(t&&t.textContent.trim())||b.getAttribute('aria-label')||b.dataset.tip||'';
  if(label){b.title=label;if(!b.dataset.tip)b.dataset.tip=label;
   if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',label)}})}
var _railMini=false;try{_railMini=localStorage.getItem('ledger-rail-mini')==='1'}catch(e){}
applyRailMini(_railMini);
if(_railT)_railT.onclick=function(e){e.stopPropagation();_railMini=!_railMini;
 try{localStorage.setItem('ledger-rail-mini',_railMini?'1':'0')}catch(err){}
 applyRailMini(_railMini)};
paintRail();
var _wdSeen=today();
function captureDraft(){
 var vals={},any=false;
 document.querySelectorAll('#main input,#main select,#main textarea,.dlg input,.dlg select,.dlg textarea').forEach(function(el,i){
  if(el.type==='password'||el.type==='file'||el.type==='hidden')return;
  var k=el.id||('idx'+i+'-'+(el.className||''));
  if(el.value){vals[k]=el.value;any=true}});
 return any?vals:null}
function restoreDraft(vals){
 if(!vals)return;
 document.querySelectorAll('#main input,#main select,#main textarea,.dlg input,.dlg select,.dlg textarea').forEach(function(el,i){
  if(el.type==='password'||el.type==='file'||el.type==='hidden')return;
  var k=el.id||('idx'+i+'-'+(el.className||''));
  if(vals[k]!=null)el.value=vals[k]})}
function checkWorkdayCrossing(){
 if(document.body.classList.contains('locked'))return;
 forcedMaybeShow()
 var wd=today();
 if(wd!==_wdSeen){
  var oldDay=_wdSeen;_wdSeen=wd;
  if(hday===oldDay)hday=wd;
  if(closeDaySel===oldDay)closeDaySel=wd;
  if(prT===oldDay)prT=wd;
  if(to===oldDay)to=wd;
  var draft=captureDraft();
  render();restoreDraft(draft);
  if(draft)toast('بدأ يوم شغل جديد '+wd+'، وإدخالك غير المحفوظ زي ما هو');
 }else schedAlerts();
}
setInterval(checkWorkdayCrossing,30000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)checkWorkdayCrossing()});
window.addEventListener('focus',checkWorkdayCrossing);
})();
