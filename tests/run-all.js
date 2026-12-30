#!/usr/bin/env node
/* اختبارات القواعد الخاصة + النقل + المزامنة المحلية. بيانات تجريبية بس. */
'use strict';
const assert = require('assert');
const Dates = require('../core/dates/dates.js');
const A = require('../core/accounts/accounts.js');
const Perms = require('../users/permissions.js');
const Reports = require('../reports/reports.js');
const Migrate = require('../storage/migrate.js');
const Sync = require('../sync/engine.js');
const cfg = require('../config/app-config.js');
const fs = require('fs');

let n = 0, fails = [];
function ok(name, cond) { n++; if (!cond) fails.push(name); }
function eq(name, a, b) { n++; try { assert.deepStrictEqual(a, b); } catch (e) { fails.push(name + ' got=' + JSON.stringify(a) + ' want=' + JSON.stringify(b)); } }

const T = '2026-12-21'; // يوم مرجعي ثابت (اتنين)
// ---- الإعداد ----
eq('version 2.2.1', cfg.version, '2.2.1');
const appCoreTxt = fs.readFileSync(__dirname + '/../ui/app-core.js', 'utf8');
ok('home has no mode toggle, always full details', !appCoreTxt.includes("modeSegHtml('+2')") && appCoreTxt.includes("homeExtra") && !appCoreTxt.includes('homeCompact'));
ok('fullscreen F11 bridges without topbar button', appCoreTxt.includes('toggleFs') && appCoreTxt.includes("'F11'") && appCoreTxt.includes('pharmacyFullscreen') && appCoreTxt.includes('PharmacyAndroidFullscreen') && appCoreTxt.includes('requestFullscreen') && !fs.readFileSync(__dirname + '/../ui/shell.html','utf8').includes('id="fsBtn"'));
ok('accounts keep mode toggle', appCoreTxt.includes("modeSegHtml('+4')"));
ok('sync enabled new folder only', cfg.sync.enabled === true && cfg.sync.provider === 'google' &&
  cfg.sync.folderName === 'دفتر الصيدلية — مزامنة' && cfg.sync.dataFile === 'ledger-data.json');
const syncCfgTxt = fs.readFileSync(__dirname + '/../ui/sync-config.js', 'utf8');
ok('sync config new file/folder, old untouched', syncCfgTxt.includes("dataFile:'ledger-data.json'") &&
  syncCfgTxt.includes("folderName:'دفتر الصيدلية — مزامنة'") &&
  !syncCfgTxt.includes('pharmacy-data.json') && !syncCfgTxt.includes("folderName:'حسابات الصيدلية'"));
ok('sync config google drive.file', syncCfgTxt.includes("provider:'google'") &&
  syncCfgTxt.includes('auth/drive.file') && syncCfgTxt.includes('pharmacy-ledger/'));

// ---- التاريخ الافتراضي لكل نوع + invToday ----
eq('pay today', Dates.entryDate('pay', {}, T), T);
eq('inv yesterday', Dates.entryDate('inv', {}, T), '2026-12-20');
eq('ret yesterday', Dates.entryDate('ret', {}, T), '2026-12-20');
eq('invToday inv today', Dates.entryDate('inv', { invToday: true }, T), T);
eq('invToday ret yesterday', Dates.entryDate('ret', { invToday: true }, T), '2026-12-20');
eq('invToday pay today', Dates.entryDate('pay', { invToday: true }, T), T);
eq('oth inv today', Dates.entryDate('inv', { kind: 'oth' }, T), T);
eq('oth ret today', Dates.entryDate('ret', { kind: 'oth' }, T), T);
eq('oth pay today', Dates.entryDate('pay', { kind: 'oth' }, T), T);

// ---- إدخال التاريخ الخاص بصيغه ----
eq('parse 20', Dates.parseEntryDate('20', T), '2026-12-20');
eq('parse 20/11', Dates.parseEntryDate('20/11', T), '2026-11-20');
eq('parse full', Dates.parseEntryDate('20/11/2026', T), '2026-11-20');
eq('parse short year', Dates.parseEntryDate('20/11/26', T), '2026-11-20');
eq('parse ymd', Dates.parseEntryDate('2026/11/20', T), '2026-11-20');
eq('parse glued 2011', Dates.parseEntryDate('2011', T), '2026-11-20');
eq('parse glued 201126', Dates.parseEntryDate('201126', T), '2026-11-20');
eq('parse glued 20112026', Dates.parseEntryDate('20112026', T), '2026-11-20');
eq('parse arabic digits', Dates.parseEntryDate('٢٠/١١', T), '2026-11-20');
eq('parse invalid day stays', Dates.parseEntryDate('31/2', T), '31/2');
ok('future rejected', !Dates.pastDate('2026-12-22', T));
ok('today accepted', Dates.pastDate(T, T));
ok('bad date rejected', !Dates.pastDate('2026-02-31', T));

// ---- يوم الشغل وعبور اليوم الجديد: 3 أيام، ولا حركة مرتين ----
const accs = [
  { id: 'n', name: 'عادية', tx: [
    { id: 'n1', ts: 1, type: 'inv', no: '1', date: '2026-12-19', amount: 100 },
    { id: 'n2', ts: 2, type: 'inv', no: '2', date: '2026-12-20', amount: 200 },
    { id: 'n3', ts: 3, type: 'inv', no: '3', date: '2026-12-21', amount: 400 },
    { id: 'n4', ts: 4, type: 'ret', no: 'r', date: '2026-12-20', amount: 10 },
    { id: 'n5', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 60 } ] },
  { id: 'x', name: 'مستثناة', invToday: true, tx: [
    { id: 'x1', ts: 1, type: 'inv', no: '1', date: '2026-12-20', amount: 2000 },
    { id: 'x2', ts: 2, type: 'inv', no: '2', date: '2026-12-21', amount: 300 },
    { id: 'x3', ts: 3, type: 'ret', no: 'r', date: '2026-12-20', amount: 20 } ] }
];
const seen = {};
['2026-12-20', '2026-12-21', '2026-12-22'].forEach(day => {
  Dates.dayTransactions(accs, day).forEach(r => { seen[r.tx.id] = (seen[r.tx.id] || 0) + 1; });
});
eq('workday no double count', seen, { n1: 1, n2: 1, n3: 1, n4: 1, n5: 1, x1: 1, x2: 1, x3: 1 });
const dashNext = Dates.dashToday(accs, '2026-12-22'); // عبور يوم جديد بالأرقام
eq('dash next day inv rolls', [dashNext.inv, dashNext.invN], [400, 1]);
eq('dash next day ret/pay roll off', [dashNext.ret, dashNext.pay], [0, 0]);
const dash = Dates.dashToday(accs, T);
eq('dash inv = normal yd + excepted td', [dash.inv, dash.invN], [500, 2]);
eq('dash pay today', [dash.pay, dash.payN], [60, 1]);
eq('dash ret yesterday only', [dash.ret, dash.retN], [30, 2]);
const dayRows = Dates.dayTransactions(accs, T);
ok('day rows carry own date', dayRows.every(r => r.date === r.tx.date));

// ---- مثال شريف الصريح: يوم شغل 22، موردين أخرى طبيعي بتاريخ النهاردة ----
const othExample = [
  { id: 'n22', name: 'مورد عادي', tx: [
    { id: 'n-inv21', ts: 1, type: 'inv', date: '2026-12-21', amount: 100 },
    { id: 'n-ret21', ts: 2, type: 'ret', date: '2026-12-21', amount: 10 },
    { id: 'n-pay22', ts: 3, type: 'pay', date: '2026-12-22', amount: 60 } ] },
  { id: 'x22', name: 'مستثناة', invToday: true, tx: [
    { id: 'x-inv22', ts: 1, type: 'inv', date: '2026-12-22', amount: 200 },
    { id: 'x-ret21', ts: 2, type: 'ret', date: '2026-12-21', amount: 20 } ] },
  { id: 'o22', name: 'مورد أخرى', kind: 'oth', tx: [
    { id: 'o-inv21', ts: 1, type: 'inv', date: '2026-12-21', amount: 1000 },
    { id: 'o-ret21', ts: 2, type: 'ret', date: '2026-12-21', amount: 100 },
    { id: 'o-inv22', ts: 3, type: 'inv', date: '2026-12-22', amount: 300 },
    { id: 'o-ret22', ts: 4, type: 'ret', date: '2026-12-22', amount: 30 },
    { id: 'o-pay22', ts: 5, type: 'pay', date: '2026-12-22', amount: 70 } ] }
];
eq('workday 22 exact rows', Dates.dayTransactions(othExample, '2026-12-22').map(r => r.tx.id).sort(),
  ['n-inv21', 'n-pay22', 'n-ret21', 'o-inv22', 'o-pay22', 'o-ret22', 'x-inv22', 'x-ret21']);
eq('oth 21 rows belong to 21 only', Dates.dayTransactions(othExample, '2026-12-21').map(r => r.tx.id).sort(),
  ['o-inv21', 'o-ret21']);
eq('oth excluded from home dash', Dates.dashToday(othExample, '2026-12-22'),
  { inv: 300, invN: 2, pay: 60, payN: 1, ret: 30, retN: 2 });

// ---- أرصدة وحركة مستقبلية/مراجعة ----
const bal = { id: 'b', name: 'ب', tx: [
  { id: '1', ts: 1, type: 'open', date: '2026-11-01', amount: 1000 },
  { id: '2', ts: 2, type: 'inv', no: '5', date: '2026-12-01', amount: 500 },
  { id: '3', ts: 3, type: 'pay', date: '2026-12-10', amount: 300 },
  { id: '4', ts: 4, type: 'ret', no: '6', date: '2026-12-11', amount: 100 },
  { id: '5', ts: 5, type: 'inv', no: '7', date: '2026-12-25', amount: 9999 },
  { id: '6', ts: 6, type: 'inv', no: '8', date: '2026-12-12', amount: 777, dateReview: true } ] };
eq('balance excludes future+review', A.totals(bal, T).b, 1100);

// ---- مدة سداد ومتأخرات: أسبوعي ويومي وسماح ----
eq('week start friday', Dates.weekStart('2026-12-21'), '2026-12-18'); // اتنين -> الجمعة اللي فاتت
const weekly = { id: 'w', name: 'أسبوعي', term: 1, tx: [
  { id: 'w1', ts: 1, type: 'inv', no: '1', date: '2026-12-04', amount: 1000 }, // جمعة
  { id: 'w2', ts: 2, type: 'pay', date: '2026-12-10', amount: 400 } ] };
const agW = A.aging(weekly, T); // آخر سداد 2026-12-11 -> متأخر 600
eq('weekly arrears partial cover', agW.arrears, 600);
eq('weekly status late', agW.weeks[0].st, 'late');
const daily = { id: 'd', name: 'يومي', term: 7, tu: 'd', tx: [
  { id: 'd1', ts: 1, type: 'inv', no: '1', date: '2026-12-20', amount: 500 } ] };
eq('daily not yet due', [A.aging(daily, T).arrears, A.aging(daily, T).current], [0, 500]);
eq('daily late after term', A.aging(daily, '2026-12-28').arrears, 500);
const openLate = { id: 'o', name: 'سابق', tx: [
  { id: 'o1', ts: 1, type: 'open', date: '2026-01-01', amount: 700 } ] };
eq('opening balance always late', A.aging(openLate, T).arrears, 700);
const paidFull = { id: 'p', name: 'مسدد', term: 1, tx: [
  { id: 'p1', ts: 1, type: 'inv', no: '1', date: '2026-12-04', amount: 1000 },
  { id: 'p2', ts: 2, type: 'pay', date: '2026-12-09', amount: 1000 } ] };
eq('paid in full no arrears', [A.aging(paidFull, T).arrears, A.aging(paidFull, T).weeks[0].st], [0, 'paid']);

// ---- صلاحيات الموظفين الخمسة ----
const mgr = { role: 'manager' }, none = { role: 'emp', perms: {} };
Perms.PERMS.forEach(([k]) => {
  ok('manager can ' + k, Perms.can(mgr, k));
  ok('no-perm cannot ' + k, !Perms.can(none, k));
  ok('only ' + k, Perms.can({ role: 'emp', perms: { [k]: 1 } }, k) &&
    Perms.PERMS.every(([o]) => o === k || !Perms.can({ role: 'emp', perms: { [k]: 1 } }, o)));
});
ok('elevated can all', Perms.PERMS.every(([k]) => Perms.can({ role: 'emp', elevated: true, perms: {} }, k)));
ok('move needs edit+del', !Perms.canMove({ role: 'emp', perms: { edit: 1 } }) &&
  Perms.canMove({ role: 'emp', perms: { edit: 1, del: 1 } }));

// ---- نقل حركة وتراجع وصلاحيته ورقم مكرر ----
const mv = [
  { id: 's1', name: 'أ', tx: [{ id: 't1', ts: 1, type: 'inv', no: '99', date: '2026-12-20', amount: 1100, note: 'ملاحظة' }] },
  { id: 's2', name: 'ب', tx: [{ id: 't2', ts: 1, type: 'inv', no: '99', date: '2026-12-19', amount: 50 }] }
];
eq('move denied without perms', A.moveTx(mv, 's1', 's2', 't1', none).ok, false);
const moved = A.moveTx(mv, 's1', 's2', 't1', mgr);
ok('move ok same fields', moved.ok && moved.moved.amount === 1100 && moved.moved.no === '99' &&
  moved.moved.date === '2026-12-20' && moved.moved.note === 'ملاحظة' && moved.moved.id !== 't1');
ok('move tombstone old id', moved.tombstone === 't1');
ok('move duplicate warning in target', moved.duplicateInTarget === true);
eq('move balances', [A.totals(mv[0], T).b, A.totals(mv[1], T).b], [0, 1150]);
moved.undo();
eq('undo restores', [mv[0].tx.length, mv[0].tx[0].id, mv[1].tx.length], [1, 't1', 1]);
ok('duplicate number detect', !!A.duplicateNumber(mv[1], 'inv', '99'));
ok('duplicate number new ok', !A.duplicateNumber(mv[1], 'inv', '100'));
// رقم المرتجع هو رقم الفاتورة: مرتجعات كتير بنفس الرقم طبيعي ومش تكرار
const retAcc = { id: 'r1', name: 'الصفوة', tx: [
  { id: 'ri1', type: 'inv', no: '204213', date: '2026-12-03', amount: 5000 },
  { id: 'rr1', type: 'ret', no: '204213', date: '2026-12-03', amount: 858 },
  { id: 'rr2', type: 'ret', no: '204213', date: '2026-12-03', amount: 168.36 }
] };
ok('return same invoice number not duplicate', !A.duplicateNumber(retAcc, 'ret', '204213'));
ok('second return same number not duplicate', !A.duplicateNumber(retAcc, 'ret', '204213', 'rr2'));
ok('invoice duplicate still detected with returns present', !!A.duplicateNumber(retAcc, 'inv', '204213'));
// الدفع والمرتجع بلا خانة رقم: أرقامهم القديمة لا تنبيه تكرار عليها
const payAcc = { id: 'p1', name: 'دفع', tx: [
  { id: 'pp1', type: 'pay', no: '555', date: '2026-12-03', amount: 100 },
  { id: 'pp2', type: 'pay', no: '555', date: '2026-12-04', amount: 200 } ] };
ok('pay old number not duplicate', !A.duplicateNumber(payAcc, 'pay', '555'));
const retMove = [
  { id: 'rm1', name: 'أ', tx: [{ id: 'rmt1', type: 'ret', no: '204213', date: '2026-12-03', amount: 10 }] },
  { id: 'rm2', name: 'ب', tx: [
    { id: 'rmt2', type: 'inv', no: '204213', date: '2026-12-03', amount: 100 },
    { id: 'rmt3', type: 'ret', no: '204213', date: '2026-12-03', amount: 20 }
  ] }
];
eq('move return same number no duplicate warning',
  A.moveTx(retMove, 'rm1', 'rm2', 'rmt1', mgr).duplicateInTarget, false);
// صيغة الواجهة للنقل: معرّف وup من بره، والتراجع بيرجعها آخر حركات حسابها من غير تكرار
const mv2 = [
  { id: 'u1', name: 'أ', tx: [
    { id: 'u1a', ts: 1, type: 'inv', no: '1', date: '2026-12-20', amount: 10 },
    { id: 'u1b', ts: 2, type: 'inv', no: '2', date: '2026-12-20', amount: 20 } ] },
  { id: 'u2', name: 'ب', tx: [] }
];
const mv2r = A.moveTx(mv2, 'u1', 'u2', 'u1a', mgr, { id: 'newid1', up: 12345 });
eq('move ui id/up opts', [mv2r.moved.id, mv2r.moved.up], ['newid1', 12345]);
mv2r.undo(); mv2r.undo();
eq('move undo appends once', mv2[0].tx.map(t => t.id), ['u1b', 'u1a']);

// ---- مبلغ أكبر من المديونية ----
eq('overpay warning', A.overpayWarning(bal, 'pay', 2000, T), { diff: 900, balanceAfter: -900 });
eq('normal pay no warning', A.overpayWarning(bal, 'pay', 500, T), null);
// صيغة الواجهة: رصيد مرجعي بعد خصم الحركة المعدّلة + هامش 0.005
eq('overpay ui balance opt', A.overpayWarning(bal, 'pay', 500, T, { balance: 400, tolerance: 0.005 }).diff, 100);
eq('overpay ui tolerance quiet', A.overpayWarning(bal, 'pay', 400.004, T, { balance: 400, tolerance: 0.005 }), null);
eq('overpay ui cent warns', A.overpayWarning(bal, 'ret', 0.01, T, { balance: 0, tolerance: 0.005 }).diff, 0.01);

// ---- حسابات أخرى وتحويل ----
const oth = { id: 'oth1', name: 'آخر', kind: 'oth', tx: [
  { id: 'q1', ts: 1, type: 'inv', no: '', date: '2026-01-01', amount: 900 }] };
eq('other no arrears', A.aging(oth, T).arrears, 0);
const conv = A.convertKind(oth, 'sup');
ok('convert to supplier warns', /مورد/.test(conv.warning) && !oth.kind);
ok('converted now arrears', A.aging(oth, T).arrears > 0);
A.convertKind(oth, 'oth');
eq('convert back clears term', [oth.kind, oth.term], ['oth', undefined]);

// ---- بحث وتقارير ----
ok('search by name', A.search(accs, 'مستثناة').length >= 1);
ok('search by tx number', A.search(accs, '1').some(r => r.tx && r.tx.no === '1'));
// بحث الواجهة: جزء من الرقم أو الملاحظة، والرصيد السابق بره البحث
const srch = [{ id: 's', name: 'مورد', tx: [
  { id: 'o', ts: 1, type: 'open', no: '777', date: '2026-01-01', amount: 5, note: 'سرية' },
  { id: 'i', ts: 2, type: 'inv', no: '12345', date: '2026-12-01', amount: 5, note: 'شحنة أدوية' } ] }];
eq('search partial number', A.search(srch, '234').map(r => r.tx && r.tx.id), ['i']);
eq('search note substring', A.search(srch, 'أدوية').map(r => r.tx && r.tx.id), ['i']);
eq('search excludes opening', A.search(srch, '777'), []);
const srch2 = [{ id: 's2', name: 'مورد', tx: [
  { id: 'p', ts: 1, type: 'pay', no: '888001', date: '2026-12-01', amount: 5, note: 'دفعة' },
  { id: 'r', ts: 2, type: 'ret', no: '999001', date: '2026-12-01', amount: 5, note: 'مرتجع' } ] }];
eq('search hides old pay number', A.search(srch2, '888001'), []);
eq('search finds ret invoice number', A.search(srch2, '999001').map(r => r.tx && r.tx.id), ['r']);
const srch3 = [{ id: 's3', name: 'مورد', payRcpt: true, tx: [{ id: 'p2', ts: 1, type: 'pay', no: '888002', rcpt: 'RC-9', date: '2026-12-01', amount: 5, note: 'دفعة' }] }];
eq('search finds pay receipt number', A.search(srch3, 'RC-9').map(r => r.tx && r.tx.id), ['p2']);
eq('search hides old pay number beside receipt', A.search(srch3, '888002'), []);
eq('search ret by note still works', A.search(srch2, 'مرتجع').map(r => r.tx && r.tx.id), ['r']);
const sum = Reports.summary(accs.concat([oth]), T);
eq('summary debt suppliers only', sum.totalDebt, (100 + 200 + 400 - 10 - 60) + (2000 + 300 - 20));
eq('summary other total separate', sum.otherTotal, 900);
const per = Reports.periodReport(accs, 'pay', '2026-12-01', '2026-12-31');
eq('period report pay', [per.total, per.count], [60, 1]);
eq('period report pay methods', per.pm, { '': 60, chq: 0, trf: 0 });
const per2 = Reports.periodReport([
  { id:'pa', name:'أ', tx:[{type:'inv',date:'2026-12-01',amount:3000},{type:'ret',date:'2026-12-02',amount:200},{type:'pay',date:'2026-12-03',amount:1000,pm:''},{type:'pay',date:'2026-12-04',amount:500,pm:'trf'}]},
  { id:'pb', name:'ب', tx:[{type:'inv',date:'2026-12-01',amount:1000},{type:'ret',date:'2026-12-02',amount:100},{type:'pay',date:'2026-12-03',amount:400}]},
  { id:'pc', name:'ج', kind:'oth', tx:[{type:'inv',date:'2026-12-01',amount:700},{type:'ret',date:'2026-12-02',amount:50},{type:'pay',date:'2026-12-03',amount:300}]}
], 'pay', '2026-12-01', '2026-12-31');
eq('period groups and net', [per2.total, per2.count, per2.groups.sup.total, per2.groups.oth.total, per2.groups.sup.net, per2.groups.oth.net, per2.net],
  [2200, 4, 1900, 300, 1800, 350, 2150]);
eq('period pay methods split', per2.pm, { '': 1700, chq: 0, trf: 500 });
const msAdj = Reports.monthSums([{ id:'m', name:'م', tx:[
  {type:'open',date:'2026-01-05',amount:1000},{type:'inv',date:'2026-01-06',amount:2000},
  {type:'ret',date:'2026-01-07',amount:200},{type:'pay',date:'2026-01-08',amount:300}]}],
  ['2026-01'], '2026-01-31');
eq('month sums adjustment', msAdj['2026-01'], { inv:2000, ret:200, pay:300, adj:1000 });
const sumGC = Reports.summary([
  { id:'g1', name:'عليه', tx:[{type:'open',date:'2026-01-01',amount:1000}] },
  { id:'g2', name:'له', tx:[{type:'pay',date:'2026-01-02',amount:500}] }], '2026-12-21');
eq('summary gross credit net', [sumGC.totalDebt, sumGC.grossDebt, sumGC.creditTotal], [500, 1000, 500]);
const ms = Reports.monthSums(accs, ['2026-12'], T);
eq('month sums inv', ms['2026-12'].inv, 100 + 200 + 400 + 2000 + 300);

// ---- نقل بيانات تجريبي ومطابقة ----
const legacy = Migrate.demoLegacy(T);
const legacyCopy = JSON.stringify(legacy);
const mig = Migrate.migrateLegacy(legacy, T);
ok('migration source untouched', JSON.stringify(legacy) === legacyCopy);
ok('migration report ok no diffs', mig.report.ok && mig.report.diffs.length === 0);
eq('migration counts', [mig.report.after.suppliers, mig.report.after.others, mig.report.after.txTotal], [3, 1, 9]);
eq('migration debt matches', mig.report.before.totalDebt, mig.report.after.totalDebt);
eq('migration employees', mig.report.employees, 2);
ok('migration keeps encrypted password hashes as-is',
  mig.data.users.emps.length === 2 &&
  mig.data.users.emps.every(e => e.salt === 'demo' && e.hash === 'demo-hash' && e.role === 'emp'));
ok('migration users shape matches app', mig.data.users.mname === 'شريف' &&
  typeof mig.data.users.rev === 'number');
ok('migration perms kept', mig.data.users.emps[0].perms.tx === 1);
const badMig = Migrate.migrateLegacy({ accounts: [{ id: 'z', name: 'ز', tx: [
  { id: 'bad1', type: 'inv', date: 'مش تاريخ', amount: 10 },
  { id: 'ok1', type: 'inv', no: '1', date: '2026-12-20', amount: 10 }] }] }, T);
ok('migration dropped reported not silent', !badMig.report.ok && badMig.report.droppedTx.includes('bad1'));

// ---- مزامنة محلية: جهازين ----
function seededHub() {
  const hub = new Sync.Hub();
  const pc = new Sync.Device('pc');
  pc.upsert('s1', { name: 'النيل', balance: 1000 });
  pc.upsert('s2', { name: 'المتحدة', balance: 500 });
  pc.join(hub); pc.sync(hub);
  return { hub, pc };
}
{ // جهاز فاضي يتبنى وما يمسحش
  const { hub } = seededHub();
  const phone = new Sync.Device('phone');
  const j = phone.join(hub);
  ok('empty device adopts', j.ok && j.adopted === 2 && Sync.countLive(phone.records) === 2);
  phone.sync(hub);
  eq('hub intact after empty join', Sync.countLive(hub.records), 2);
}
{ // كتابة متزامنة على سجلات مختلفة تتقارب
  const { hub, pc } = seededHub();
  const phone = new Sync.Device('phone'); phone.join(hub);
  pc.upsert('s1', { name: 'النيل', balance: 900 });
  phone.upsert('s2', { name: 'المتحدة', balance: 450 });
  pc.sync(hub); phone.sync(hub); pc.sync(hub);
  eq('concurrent different records converge',
    [pc.records.s1.value.balance, pc.records.s2.value.balance, phone.records.s1.value.balance], [900, 450, 900]);
}
{ // تعارض متعاكس معلن وحلّه
  const { hub, pc } = seededHub();
  const phone = new Sync.Device('phone'); phone.join(hub);
  pc.upsert('s1', { name: 'النيل', balance: 900 }); pc.sync(hub);
  phone.upsert('s1', { name: 'النيل', balance: 800 });
  const r = phone.sync(hub);
  ok('conflict declared', r.conflicts.length === 1 && hub.records.s1.value.balance === 900);
  Sync.resolveConflict(hub, r.conflicts[0], 'mine');
  eq('conflict resolved mine', hub.records.s1.value.balance, 800);
  pc.sync(hub);
  eq('resolution propagates', pc.records.s1.value.balance, 800);
}
{ // حذف ضد تعديل تعارض
  const { hub, pc } = seededHub();
  const phone = new Sync.Device('phone'); phone.join(hub);
  pc.upsert('s2', { name: 'المتحدة', balance: 400 }); pc.sync(hub);
  phone.remove('s2');
  const r = phone.sync(hub);
  ok('delete vs edit conflict', r.conflicts.length === 1 && !hub.records.s2.deleted);
  Sync.resolveConflict(hub, r.conflicts[0], 'theirs');
  ok('delete vs edit keep theirs', !hub.records.s2.deleted && hub.records.s2.value.balance === 400);
}
{ // انقطاع وعودة: الطابور ما يضيعش
  const { hub, pc } = seededHub();
  const phone = new Sync.Device('phone'); phone.join(hub);
  phone.online = false;
  phone.upsert('s3', { name: 'جديد', balance: 10 });
  eq('offline queued', phone.sync(hub).queued, 1);
  phone.online = true;
  const r = phone.sync(hub);
  ok('offline queue flushes', r.ok && r.accepted === 1 && !!hub.records.s3);
  pc.sync(hub);
  ok('flushed reaches other device', !!pc.records.s3);
}
{ // أصغر ما يكتبش فوق الأكبر: مسح تخزين ثم مزامنة = تبنّي مش مسح
  const { hub } = seededHub();
  const wiped = new Sync.Device('wiped');
  wiped.joined = true; // جهاز كان منضم واتمسح تخزينه
  const r = wiped.sync(hub);
  ok('shrink blocked and adopts', r.shrinkBlocked === true && Sync.countLive(hub.records) === 2 &&
    Sync.countLive(wiped.records) === 2);
}
{ // الاتنين مليانين ومختلفين عند الانضمام = رفض معلن
  const { hub } = seededHub();
  const other = new Sync.Device('other');
  other.upsert('zz', { name: 'غريب', balance: 1 });
  eq('both full different refused', other.join(hub).ok, false);
}
{ // fuzz حتمي: عمليات عشوائية على سجلات مختلفة تتقارب في الآخر
  const hub = new Sync.Hub();
  const a = new Sync.Device('a'), b = new Sync.Device('b');
  a.join(hub); b.join(hub);
  let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 500; i++) {
    const dev = rnd() < 0.5 ? a : b;
    dev.upsert(dev.name + '-' + Math.floor(rnd() * 20), { v: Math.floor(rnd() * 1000) });
    if (i % 25 === 0) { a.sync(hub); b.sync(hub); }
  }
  a.sync(hub); b.sync(hub); a.sync(hub); b.sync(hub);
  eq('fuzz 500 ops converge', JSON.stringify(a.records), JSON.stringify(b.records));
  eq('fuzz hub matches', JSON.stringify(a.records), JSON.stringify(hub.records));
}

// ---- التوحيد: الواجهة المبنية بتستخدم منطق core نفسه، من غير نسخة مكررة ----
const shell = fs.readFileSync(__dirname + '/../ui/shell.html', 'utf8');
const buildPy = fs.readFileSync(__dirname + '/../build.py', 'utf8');
const appCore = fs.readFileSync(__dirname + '/../ui/app-core.js', 'utf8');
['config/app-config.js', 'users/permissions.js', 'core/dates/dates.js', 'core/accounts/accounts.js', 'reports/reports.js']
  .forEach(rel => {
    ok('shell embeds ' + rel, shell.includes('@@' + rel + '@@'));
    ok('build includes ' + rel, buildPy.includes("'" + rel + "'"));
  });
ok('core scripts before app-core',
  shell.indexOf('@@core/accounts/accounts.js@@') < shell.indexOf('@@app-core.js@@'));
ok('ui uses core globals', appCore.includes('window.PharmacyDates') && appCore.includes('window.PharmacyAccounts') &&
  appCore.includes('window.PharmacyPermissions') && appCore.includes('window.PharmacyReports'));
ok('ui has no aging copy', !appCore.includes('agingRaw') && !appCore.includes('function wst'));
ok('ui has no entry-date copy', !appCore.includes("a.invToday))?today()") && appCore.includes('Dates.entryDate'));
ok('ui move/search via core', appCore.includes('Accounts.moveTx') && appCore.includes('Accounts.search') &&
  appCore.includes('Accounts.duplicateNumber') && appCore.includes('Dates.dashToday') &&
  appCore.includes('Dates.dayTransactions'));

// ---- 1.1.0: يوم الشغل بيقلب 2 الفجر وفحص إدخال اليوم ----
eq('workday 23:59 same day', Dates.workday(new Date(2026,11,21,23,59),'02:00'), '2026-12-21');
eq('workday 00:30 previous', Dates.workday(new Date(2026,11,22,0,30),'02:00'), '2026-12-21');
eq('workday 01:59 previous', Dates.workday(new Date(2026,11,22,1,59),'02:00'), '2026-12-21');
eq('workday 02:00 flips', Dates.workday(new Date(2026,11,22,2,0),'02:00'), '2026-12-22');
eq('workday 02:01 new day', Dates.workday(new Date(2026,11,22,2,1),'02:00'), '2026-12-22');
eq('workday month edge', Dates.workday(new Date(2027,0,1,1,0),'02:00'), '2026-12-31');
eq('workday custom start', Dates.workday(new Date(2026,11,22,4,59),'05:00'), '2026-12-21');
eq('validClock ok', Dates.validClock('23:45','02:00'), '23:45');
eq('validClock bad', Dates.validClock('25:99','02:00'), '02:00');
eq('entry alert before check', Dates.entryAlertDue(new Date(2026,11,21,23,59),'02:00','00:00'), false);
eq('entry alert at check', Dates.entryAlertDue(new Date(2026,11,22,0,0),'02:00','00:00'), true);
eq('entry alert 01:59', Dates.entryAlertDue(new Date(2026,11,22,1,59),'02:00','00:00'), true);
eq('entry alert check equals switch: before last minute', Dates.entryAlertDue(new Date(2026,11,22,1,58),'02:00','02:00'), false);
eq('entry alert check equals switch: last minute', Dates.entryAlertDue(new Date(2026,11,22,1,59),'02:00','02:00'), true);
eq('entry alert check equals switch: after switch', Dates.entryAlertDue(new Date(2026,11,22,2,0),'02:00','02:00'), false);
eq('entry alert after flip', Dates.entryAlertDue(new Date(2026,11,22,2,0),'02:00','00:00'), false);
eq('entry alert custom', Dates.entryAlertDue(new Date(2026,11,21,22,30),'02:00','22:00'), true);

// ---- 1.1.0: بنية الواجهة (ثيمات/إعدادات/إشعارات/حد مديونية) ----
const styles = fs.readFileSync(__dirname + '/../ui/styles.css', 'utf8');
const syncOps = fs.readFileSync(__dirname + '/../ui/sync-ops.js', 'utf8');
eq('10 themes', (appCore.match(/\{id:'[a-z-]+',name:/g) || []).length, 10);
ok('base theme violet-gold', appCore.includes("id:'violet-gold'") && appCore.includes('base:true'));
ok('palette saved ledger-', appCore.includes("'ledger-palette'"));
ok('palette css vars', styles.includes("[data-palette='violet-gold']") && styles.includes("[data-palette='pharmacy-green']"));
ok('settings 7 tabs no print tab', ['ph','ap','ac','sy','da','ab','dz'].every(k => shell.includes('data-st="' + k + '"')) && !shell.includes('data-st="pr"') && shell.includes('id="setCardPaper"'));
ok('view per user local only', appCore.includes('viewApplyUser') && appCore.includes('viewLogin') && !shell.includes('data-zpreset') && !shell.includes('id="railSize"') && !shell.includes('id="densitySeg"') && !appCore.includes('viewDensity') && shell.includes('id="zIn"') && shell.includes('id="zoomModeSeg"') && shell.includes('data-zoom-mode="auto">تلقائي<') && shell.includes('id="resolutionSel"') && shell.includes('تلقائي (من غير تغيير)'));
ok('danger zone last+locked', shell.indexOf('data-st="dz"') > shell.indexOf('data-st="ab"') && shell.includes('id="dzPw"'));
ok('workday settings inputs', shell.includes('id="setDayStart"') && shell.includes('value="02:00"') && shell.includes('id="setDayEntryCheck"'));
ok('alerts two kinds only', appCore.includes('entryAlertDue') && appCore.includes('debtLimit') &&
  !appCore.includes('يجب دفعه خلال يومين') && !/function alertData[\s\S]{0,600}arrears/.test(appCore));
ok('debtLimit survives cleanAcc', appCore.includes('o.debtLimit=r2(dl)'));
ok('settings syncs', syncOps.includes("'settings'"));
ok('whats-new ledger versions only', appCore.includes("v:'2.1.4'") && appCore.indexOf("v:'2.1.4'") < appCore.indexOf("v:'2.1.3'") && appCore.includes("v:'2.1.3'") && appCore.indexOf("v:'2.1.3'") < appCore.indexOf("v:'2.1.2'") && appCore.includes("v:'2.1.2'") && appCore.indexOf("v:'2.1.2'") < appCore.indexOf("v:'2.1.1'") && appCore.includes("v:'2.1.1'") && appCore.indexOf("v:'2.1.1'") < appCore.indexOf("v:'2.1.0'") && appCore.includes("v:'2.1.0'") && appCore.indexOf("v:'2.1.0'") < appCore.indexOf("v:'2.0.14'") && appCore.includes("v:'2.0.14'") && appCore.indexOf("v:'2.0.14'") < appCore.indexOf("v:'2.0.13'") && appCore.includes("v:'2.0.13'") && appCore.indexOf("v:'2.0.13'") < appCore.indexOf("v:'2.0.12'") && appCore.includes("v:'2.0.12'") && appCore.indexOf("v:'2.0.12'") < appCore.indexOf("v:'2.0.11'") && appCore.includes("v:'2.0.11'") && appCore.indexOf("v:'2.0.11'") < appCore.indexOf("v:'2.0.10'") && appCore.includes("v:'2.0.10'") && appCore.indexOf("v:'2.0.10'") < appCore.indexOf("v:'2.0.8'") && appCore.includes("v:'2.0.8'") && appCore.indexOf("v:'2.0.8'") < appCore.indexOf("v:'2.0.7'") && appCore.includes("v:'2.0.7'") && appCore.indexOf("v:'2.0.7'") < appCore.indexOf("v:'2.0.6'") && appCore.includes("v:'2.0.6'") && appCore.indexOf("v:'2.0.6'") < appCore.indexOf("v:'2.0.5'") && appCore.includes("v:'2.0.5'") && appCore.indexOf("v:'2.0.5'") < appCore.indexOf("v:'2.0.4'") && appCore.includes("v:'2.0.4'") && appCore.indexOf("v:'2.0.4'") < appCore.indexOf("v:'2.0.3'") && appCore.includes("v:'2.0.3'") && appCore.indexOf("v:'2.0.3'") < appCore.indexOf("v:'2.0.2'") && appCore.includes("v:'2.0.2'") && appCore.indexOf("v:'2.0.2'") < appCore.indexOf("v:'2.0.1'") && appCore.includes("v:'2.0.1'") && appCore.indexOf("v:'2.0.1'") < appCore.indexOf("v:'2.0.0'") && appCore.includes("v:'2.0.0'") && appCore.indexOf("v:'2.0.0'") < appCore.indexOf("v:'1.2.10'") && appCore.includes("v:'1.2.10'") && appCore.indexOf("v:'1.2.10'") < appCore.indexOf("v:'1.2.9'") && appCore.includes("v:'1.2.9'") && appCore.indexOf("v:'1.2.9'") < appCore.indexOf("v:'1.2.8'") && appCore.includes("v:'1.2.8'") && appCore.indexOf("v:'1.2.8'") < appCore.indexOf("v:'1.2.7'") && appCore.includes("v:'1.2.7'") && appCore.indexOf("v:'1.2.7'") < appCore.indexOf("v:'1.2.6'") && appCore.includes("v:'1.2.6'") && appCore.indexOf("v:'1.2.6'") < appCore.indexOf("v:'1.2.5'") && appCore.includes("v:'1.2.5'") && appCore.indexOf("v:'1.2.5'") < appCore.indexOf("v:'1.2.4'") && appCore.includes("v:'1.2.4'") && appCore.indexOf("v:'1.2.4'") < appCore.indexOf("v:'1.2.3'") && appCore.includes("v:'1.2.3'") && appCore.indexOf("v:'1.2.3'") < appCore.indexOf("v:'1.2.2'") && appCore.includes("v:'1.2.2'") && appCore.indexOf("v:'1.2.2'") < appCore.indexOf("v:'1.2.1'") && appCore.includes("v:'1.2.1'") && appCore.indexOf("v:'1.2.1'") < appCore.indexOf("v:'1.2.0'") && appCore.includes("v:'1.2.0'") && appCore.includes("v:'1.1.1'") && appCore.includes("v:'1.1.0'") && appCore.includes("v:'1.0.0'") && !appCore.includes("v:'6."));
ok('no top5 chart', !appCore.includes('chartHtml') && appCore.includes('monthChart'));
ok('mode seg accounts only', appCore.includes('mode-seg') && !appCore.includes("modeSegHtml('+2')") && appCore.includes("modeSegHtml('+4')"));

// ---- 1.2.0: تكامل (تقفيل/تدقيق/تقارير/دخول بالثيمات) ----
const Integ = require('../core/integration/integration.js');
ok('integration module wired', appCore.includes('PharmacyIntegration') && shell.includes('core/integration/integration.js'));
ok('close+audit sync entities', syncOps.includes("e: 'close'") && syncOps.includes("e: 'audit'"));
ok('legacy alloc survives cleanTx', appCore.includes('o.alloc=al'));
ok('allocation UI removed', !appCore.includes('allocDialog') && !appCore.includes('allocIn') && !appCore.includes('المسدد بالتوزيع') && !appCore.includes('موزع على:'));
ok('allocation core removed', !('suggestAlloc' in Integ) && !('validateAlloc' in Integ) && !('openItems' in Integ));
ok('dayCloses+audit survive cleanDb', appCore.includes('d.dayCloses=') && appCore.includes('d.audit='));
ok('reports grouped', shell.includes('data-appnav="reports"') && shell.includes('data-reppage="ap"')&&!shell.includes('data-reppage="fc"') && shell.includes('data-appnav="close"'));
ok('ret quick button', appCore.includes('data-qt="ret"') && appCore.includes("['ret','+ مرتجع'"));
ok('day kind filter', appCore.includes('id="dKind"') && appCore.includes('موردين أخرى بس'));
ok('oth name everywhere', !appCore.includes('حسابات أخرى') && !appCore.includes('حساب أخرى'));
ok('no theme picker on login', !appCore.includes('loginThemeHtml') && !appCore.includes('data-ltheme') && !appCore.includes('data-lmode'));
ok('palette example labelled', appCore.includes('إجمالي المديونية (مثال)'));
ok('no attachments', !/مرفقات|attachment/i.test(appCore.replace('من غير مرفقات','')));
{ const d={accounts:[{id:'a',name:'م',tx:[{id:'i1',type:'inv',no:'1',date:'2026-12-20',amount:100,ts:1}]}]};
  Integ.closeDay(d,'2026-12-21',{by:'مدير'});
  ok('closed blocks mutate', !Integ.canMutateTx(d,d.accounts[0],d.accounts[0].tx[0]).ok);
  ok('reopen needs manager+reason', !Integ.reopenDay(d,'2026-12-21',{manager:false,reason:'x'}).ok && !Integ.reopenDay(d,'2026-12-21',{manager:true,reason:''}).ok);
  ok('reopen ok', Integ.reopenDay(d,'2026-12-21',{manager:true,reason:'تصحيح'}).ok); }
{ const d={accounts:[{id:'a',name:'م',tx:[{id:'i1',type:'inv',no:'1',date:'2026-12-20',amount:100,ts:1},{id:'p1',type:'pay',date:'2026-12-21',amount:80,ts:2,alloc:[{tx:'ghost',amt:999}]}]}],dayCloses:[],audit:[]};
  const h=Integ.health(d,{today:'2026-12-21',forClose:true,sync:{phase:'synced',pending:0},backupDays:1});
  ok('legacy alloc health ignored', h.ok&&h.issues.length===0&&d.accounts[0].tx[1].alloc[0].amt===999); }
console.log('checks: ' + n + ' | passed: ' + (n - fails.length) + ' | failed: ' + fails.length);
fails.forEach(f => console.log('FAIL ' + f));
process.exit(fails.length ? 1 : 0);
