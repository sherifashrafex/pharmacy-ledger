/* اختبار مستقل لمنطق التكامل 1.2.0: node tests/integration.test.js
   يطبع العدد ويفشل بصوت عالٍ (exit 1) عند أول خطأ. بيانات تجريبية فقط. */
'use strict';
const I = require('../core/integration/integration.js');

let passed = 0;
function ok(cond, label) {
  if (!cond) {
    console.error('FAIL: ' + label);
    console.error('passed before failure: ' + passed);
    process.exit(1);
  }
  passed++;
}
function eq(actual, expected, label) {
  ok(JSON.stringify(actual) === JSON.stringify(expected),
    label + ' — expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
}
function codes(result) { return result.issues.map(i => i.code); }
function hasCode(result, code, label) { ok(codes(result).includes(code), label + ' (code ' + code + ')'); }
function countCode(result, code) { return codes(result).filter(c => c === code).length; }

/* ---------- يوم الشغل: مستثناة ومرتجع ---------- */
const normal = { id: 'a1', name: 'عادي', tx: [] };
const todayAcc = { id: 'a2', name: 'مستثنى', invToday: true, tx: [] };
const othDateAcc = { id: 'a3', name: 'مورد أخرى', kind: 'oth', tx: [] };
eq(I.txWorkday(normal, { type: 'inv', date: '2026-12-20' }), '2026-12-21', 'فاتورة عادية ليوم الشغل التالي');
eq(I.txWorkday(todayAcc, { type: 'inv', date: '2026-12-21' }), '2026-12-21', 'فاتورة مستثناة في نفس اليوم');
eq(I.txWorkday(todayAcc, { type: 'ret', date: '2026-12-20' }), '2026-12-21', 'مرتجع مستثناة زي الكل date+1');
eq(I.txWorkday(normal, { type: 'ret', date: '2026-12-20' }), '2026-12-21', 'مرتجع عادي date+1');
eq(I.txWorkday(normal, { type: 'pay', date: '2026-12-21' }), '2026-12-21', 'دفع في نفس اليوم');
eq(I.txWorkday(othDateAcc, { type: 'inv', date: '2026-12-22' }), '2026-12-22', 'فاتورة موردين أخرى في نفس اليوم');
eq(I.txWorkday(othDateAcc, { type: 'ret', date: '2026-12-22' }), '2026-12-22', 'مرتجع موردين أخرى في نفس اليوم');
eq(I.txWorkday(othDateAcc, { type: 'pay', date: '2026-12-22' }), '2026-12-22', 'دفع موردين أخرى في نفس اليوم');
eq(I.txWorkday(othDateAcc, { type: 'inv', date: '2026-12-21' }), '2026-12-21', 'فاتورة موردين أخرى قديمة تفضل ليومها');
eq(I.txWorkday(normal, { type: 'open', date: '2026-12-01' }), null, 'رصيد سابق بلا يوم شغل');
eq(I.txWorkday(normal, { type: 'inv', date: '2026-12-20', dateReview: true }), null, 'محتاج مراجعة بلا يوم');
eq(I.txWorkday(normal, { type: 'inv', date: '2026-02-30' }), null, 'تاريخ غير صالح بلا يوم');
eq(I.txWorkday(normal, { type: 'xyz', date: '2026-12-20' }), null, 'نوع غير معروف بلا يوم');
eq(I.txWorkday(normal, null), null, 'حركة مفقودة بلا يوم');
ok(typeof globalThis.PharmacyIntegration === 'object', 'UMD global PharmacyIntegration');

/* ---------- تقفيل وإعادة فتح ---------- */
let db = { accounts: [] };
const rec1 = I.closeDay(db, '2026-12-20', { by: 'شريف', ts: 1000, summary: { inv: 500 } });
eq(rec1, { id: 'close-2026-12-20', day: '2026-12-20', status: 'closed', rev: 1, closedAt: 1000, closedBy: 'شريف', summary: { inv: 500 } }, 'سجل تقفيل جديد');
ok(I.isClosed(db, '2026-12-20'), 'اليوم مقفول');
ok(!I.isClosed(db, '2026-12-21'), 'يوم آخر مفتوح');
eq(I.closeRecord(db, '2026-12-20').id, 'close-2026-12-20', 'closeRecord');
eq(I.closeRecord(db, '2026-12-19'), null, 'closeRecord ليوم بلا سجل');
const again = I.closeDay(db, '2026-12-20', { by: 'غيره', ts: 2000 });
ok(again === rec1 && rec1.closedAt === 1000 && rec1.rev === 1 && db.dayCloses.length === 1,
  'تقفيل مقفول أصلًا يرجع الموجود من غير تغيير ولا تكرار');
eq(I.canMutateTx(db, normal, { type: 'inv', date: '2026-12-19' }), { ok: false, day: '2026-12-20', reason: 'closed' },
  'فاتورة يومها المقفول ممنوعة');
eq(I.canMutateTx(db, todayAcc, { type: 'inv', date: '2026-12-20' }).ok, false, 'فاتورة مستثناة في يوم مقفول ممنوعة');
eq(I.canMutateTx(db, othDateAcc, { type: 'inv', date: '2026-12-20' }).ok, false, 'فاتورة موردين أخرى في يومها المقفول ممنوعة');
eq(I.canMutateTx(db, othDateAcc, { type: 'ret', date: '2026-12-19' }).ok, true, 'مرتجع موردين أخرى قبل اليوم المقفول مسموح');
eq(I.canMutateTx(db, normal, { type: 'pay', date: '2026-12-21' }), { ok: true, day: '2026-12-21', reason: '' },
  'دفع في يوم مفتوح مسموح');
eq(I.canMutateTx(db, normal, { type: 'open', date: '2026-12-20' }).ok, true, 'رصيد سابق بره قفل اليوم');
eq(I.reopenDay(db, '2026-12-20', { by: 'موظف', ts: 3000, reason: 'تصحيح' }).reason, 'manager-required',
  'إعادة الفتح لغير المدير ممنوعة');
eq(I.reopenDay(db, '2026-12-20', { by: 'شريف', ts: 3000, manager: true, reason: '  ' }).reason, 'reason-required',
  'إعادة الفتح بلا سبب ممنوعة');
ok(I.isClosed(db, '2026-12-20'), 'لسه مقفول بعد محاولات فاشلة');
const reopened = I.reopenDay(db, '2026-12-20', { by: 'شريف', ts: 3000, manager: true, reason: 'فاتورة ناقصة' });
ok(reopened.ok && reopened.record.status === 'open' && reopened.record.rev === 2 &&
  reopened.record.reopenReason === 'فاتورة ناقصة' && reopened.record.history.length === 1,
  'إعادة فتح مدير بسبب');
eq(I.reopenDay(db, '2026-12-20', { manager: true, reason: 'تاني' }).reason, 'not-closed', 'فتح المفتوح مرفوض');
const reclosed = I.closeDay(db, '2026-12-20', { by: 'شريف', ts: 4000 });
ok(reclosed.status === 'closed' && reclosed.rev === 3 && reclosed.closedAt === 4000 &&
  !('summary' in reclosed) && !('reopenReason' in reclosed) && reclosed.history.length === 2 &&
  db.dayCloses.length === 1, 'إعادة تقفيل بعد فتح: rev أعلى وتاريخ محفوظ وبلا تكرار');
I.closeDay(db, '2026-12-18', { by: 'شريف', ts: 500 });
eq(I.closedDays(db), ['2026-12-18', '2026-12-20'], 'closedDays مرتبة');
eq(I.closeDay(db, 'مش تاريخ', {}), null, 'تقفيل يوم غير صالح يرجع null');
/* حد التاريخ */
let dbHist = { dayCloses: [{ id: 'close-2026-12-20', day: '2026-12-20', status: 'closed', rev: 9, closedAt: 1,
  history: Array.from({ length: 60 }, (_, i) => ({ act: 'close', at: i })) }] };
const histOut = I.reopenDay(dbHist, '2026-12-20', { manager: true, reason: 'سبب', ts: 9999 });
ok(histOut.record.history.length === 50 && histOut.record.history[49].act === 'reopen', 'history محدودة بـ50');

/* ---------- دمج التقفيل ---------- */
const closeA = [{ id: 'close-2026-12-20', day: '2026-12-20', status: 'closed', rev: 2, closedAt: 100,
  history: [{ act: 'close', at: 100 }] }];
const closeB = [{ id: 'close-2026-12-20', day: '2026-12-20', status: 'open', rev: 2, reopenedAt: 200,
  history: [{ act: 'reopen', at: 200, reason: 'x' }] },
  { id: 'close-2026-12-21', day: '2026-12-21', status: 'closed', rev: 1, closedAt: 300 }];
const snapA = JSON.stringify(closeA), snapB = JSON.stringify(closeB);
const mergedClose = I.mergeDayCloses(closeA, closeB);
eq(mergedClose.length, 2, 'دمج التقفيل اتحاد بالأيام');
ok(mergedClose[0].status === 'closed', 'عند تعادل rev المقفول يكسب حفاظًا على القفل');
eq(mergedClose[0].history.map(h => h.act), ['close', 'reopen'], 'history اتحاد في الدمج');
ok(JSON.stringify(closeA) === snapA && JSON.stringify(closeB) === snapB, 'دمج التقفيل لا يعدّل المدخلات');
const higherOpen = I.mergeDayCloses(closeA,
  [{ id: 'close-2026-12-20', day: '2026-12-20', status: 'open', rev: 3, reopenedAt: 200 }]);
ok(higherOpen[0].status === 'open' && higherOpen[0].rev === 3, 'الأعلى rev يكسب حتى لو مفتوح');
eq(I.mergeDayCloses(null, undefined), [], 'دمج تقفيل فارغ');

/* ---------- سجل التدقيق ---------- */
const entry = I.auditEntry({
  id: 'e1', ts: 100, user: 'شريف', action: 'edit', account: 'مورد', accountId: 'a1', txId: 't1',
  before: { amount: 100, password: 'x', nested: { apiToken: 'y', keep: 1 }, list: [{ hash: 'z', v: 2 }] },
  after: { amount: 120, salt: 's', deep: { user_secret: 'q', ok: true } },
  reason: 'تصحيح', sensitive: true, device: 'موبايل'
});
eq(entry, { id: 'e1', ts: 100, u: 'شريف', act: 'edit', acc: 'مورد', aid: 'a1', txid: 't1',
  before: { amount: 100, nested: { keep: 1 }, list: [{ v: 2 }] },
  after: { amount: 120, deep: { ok: true } },
  reason: 'تصحيح', sensitive: true, device: 'موبايل' }, 'auditEntry ينقّي الأسرار بعمق ويوحّد الأسماء');
const bare = I.auditEntry({ act: 'add' });
ok(bare.id && typeof bare.ts === 'number' && bare.before === null && !('device' in bare) && bare.sensitive === false,
  'auditEntry افتراضيات آمنة وdevice اختياري');
let dbAudit = {};
const first = I.appendAudit(dbAudit, I.auditEntry({ id: 'a', ts: 1, act: 'x' }));
const dup = I.appendAudit(dbAudit, I.auditEntry({ id: 'a', ts: 2, act: 'y' }));
ok(dbAudit.audit.length === 1 && dup === first, 'appendAudit يمنع تكرار المعرّف');
let dbCap = { audit: [
  { id: 's1', ts: 1, sensitive: true, reason: 'حذف' },
  { id: 'n1', ts: 2, sensitive: false },
  { id: 'n2', ts: 3, sensitive: false }
] };
I.appendAudit(dbCap, { id: 'n3', ts: 4, sensitive: false }, 3);
eq(dbCap.audit.map(e => e.id), ['s1', 'n2', 'n3'], 'عند تجاوز الحد يُحذف أقدم غير حساس فقط');
let dbSensitive = { audit: [
  { id: 's1', ts: 1, sensitive: true, reason: 'حذف' },
  { id: 's2', ts: 2, sensitive: true, reason: 'فتح يوم' }
] };
I.appendAudit(dbSensitive, { id: 's3', ts: 3, sensitive: true, reason: 'حذف' }, 2);
eq(dbSensitive.audit.map(e => e.id), ['s1', 's2', 's3'], 'الحساس لا يُحذف حتى لو تجاوز الحد');
I.appendAudit(dbSensitive, { id: 'n1', ts: 4, sensitive: false }, 2);
ok(dbSensitive.audit.some(e => e.id === 'n1') && dbSensitive.audit.length === 4,
  'المضاف توًا لا يُحذف في نفس العملية');
const auditA = [{ id: 'b', ts: 20 }, { id: 'a', ts: 10, before: { token: 'x', v: 1 } }];
const auditB = [{ id: 'a', ts: 10, before: { v: 9 } }, { id: 'c', ts: 10 }];
const auditSnap = JSON.stringify([auditA, auditB]);
const mergedAudit = I.mergeAudit(auditA, auditB);
eq(mergedAudit.map(e => e.id), ['a', 'c', 'b'], 'mergeAudit اتحاد مرتب بالوقت ثم المعرّف');
eq(mergedAudit[0].before, { v: 1 }, 'mergeAudit ينقّي الأسرار');
ok(JSON.stringify([auditA, auditB]) === auditSnap, 'mergeAudit لا يعدّل المدخلات');

/* ---------- البنود المفتوحة والتوزيع ---------- */
const allocAcc = { id: 's1', name: 'مورد أسبوعي', term: 1, tu: 'w', tx: [
  { id: 'op1', type: 'open', date: '2026-01-01', amount: 100, ts: 1 },
  { id: 'inv1', type: 'inv', date: '2026-01-02', amount: 200, no: '1', ts: 2 },
  { id: 'inv2', type: 'inv', date: '2026-01-05', amount: 300, no: '2', ts: 3 },
  { id: 'pay1', type: 'pay', date: '2026-01-06', amount: 150, ts: 4,
    alloc: [{ tx: 'op1', amt: 100 }, { tx: 'inv1', amt: 50 }] },
  { id: 'ret1', type: 'ret', date: '2026-01-07', amount: 30, ts: 5, alloc: [{ tx: 'inv2', amt: 30 }] },
  { id: 'payFuture', type: 'pay', date: '2026-02-01', amount: 999, ts: 6, alloc: [{ tx: 'inv1', amt: 150 }] },
  { id: 'payReview', type: 'pay', date: '2026-01-08', amount: 999, ts: 7, dateReview: true,
    alloc: [{ tx: 'inv2', amt: 270 }] }
] };
const items = I.openItems(allocAcc, '2026-01-10');
eq(items.map(i => [i.tx.id, i.amount, i.allocated, i.remaining]),
  [['inv1', 200, 50, 150], ['inv2', 300, 30, 270]],
  'openItems: الرصيد السابق المسدد بره، ودفع/مرتجع مرحّلان حتى cutoff بس');
eq(items[0].due, '2026-01-09', 'استحقاق أسبوعي: بداية أسبوع الجمعة + 7×المدة');
const dailyAcc = { id: 's2', name: 'يومي', term: 3, tu: 'd', tx: [
  { id: 'op', type: 'open', date: '2026-01-01', amount: 50 },
  { id: 'i1', type: 'inv', date: '2026-01-02', amount: 80, no: '1' }
] };
eq(I.openItems(dailyAcc, '2026-01-10').map(i => [i.tx.id, i.due]),
  [['op', ''], ['i1', '2026-01-05']], 'الرصيد السابق أولًا وبلا استحقاق، واليومي date+term');
const othAcc = { id: 'o1', name: 'أخرى', kind: 'oth', tx: [
  { id: 'oi1', type: 'inv', date: '2026-01-02', amount: 90, no: '1' },
  { id: 'opay', type: 'pay', date: '2026-01-03', amount: 40, alloc: [{ tx: 'oi1', amt: 40 }] }
] };
eq(I.openItems(othAcc, '2026-01-10').map(i => [i.remaining, i.due]), [[50, '']],
  'موردين أخرى: باقي يعمل وبلا استحقاق/متأخرات');
eq(I.suggestAlloc(allocAcc, 200, '2026-01-10'),
  { alloc: [{ tx: 'inv1', amt: 150 }, { tx: 'inv2', amt: 50 }], allocated: 200, unallocated: 0 },
  'توزيع مقترح أقدم أولًا');
eq(I.suggestAlloc(allocAcc, 1000, '2026-01-10'),
  { alloc: [{ tx: 'inv1', amt: 150 }, { tx: 'inv2', amt: 270 }], allocated: 420, unallocated: 580 },
  'دفع زائد: الزيادة غير موزعة');
eq(I.suggestAlloc(allocAcc, 0, '2026-01-10'), { alloc: [], allocated: 0, unallocated: 0 }, 'مبلغ صفر بلا توزيع');
/* تعديل دفعة: توزيعها الحالي لا يحجز نفسها */
const editAcc = { id: 's3', name: 'تعديل', term: 1, tu: 'w', tx: [
  { id: 'iA', type: 'inv', date: '2026-01-02', amount: 100, no: '1' },
  { id: 'iB', type: 'inv', date: '2026-01-03', amount: 100, no: '2' },
  { id: 'pEdit', type: 'pay', date: '2026-01-04', amount: 100, alloc: [{ tx: 'iA', amt: 100 }] }
] };
eq(I.suggestAlloc(editAcc, 100, '2026-01-10').alloc, [{ tx: 'iB', amt: 100 }], 'من غير استبعاد الأقدم مسددة');
eq(I.suggestAlloc(editAcc, 100, '2026-01-10', 'pEdit').alloc, [{ tx: 'iA', amt: 100 }],
  'excludeTxId يحرر توزيع الدفعة المعدّلة');
ok(I.validateAlloc(editAcc, 100, [{ tx: 'iA', amt: 100 }], '2026-01-10', 'pEdit').ok,
  'validateAlloc مع الاستبعاد يقبل نفس التوزيع');
ok(!I.validateAlloc(editAcc, 100, [{ tx: 'iA', amt: 100 }], '2026-01-10').ok,
  'validateAlloc من غير استبعاد يرفض تجاوز الباقي');
/* توزيع يدوي وفحوصه */
eq(I.validateAlloc(allocAcc, 100, [{ tx: 'inv2', amt: 100 }], '2026-01-10'),
  { ok: true, errors: [], allocated: 100, unallocated: 0 }, 'توزيع يدوي على الأحدث مقبول');
eq(I.validateAlloc(allocAcc, 100, [{ tx: 'inv2', amt: 40 }], '2026-01-10').unallocated, 60,
  'توزيع جزئي يترك باقيًا غير موزع');
const vUnknown = I.validateAlloc(allocAcc, 100, [{ tx: 'nope', amt: 10 }], '2026-01-10');
ok(!vUnknown.ok && vUnknown.errors[0].code === 'unknown-tx', 'توزيع على مجهول مرفوض');
const vDup = I.validateAlloc(allocAcc, 100, [{ tx: 'inv1', amt: 10 }, { tx: 'inv1', amt: 10 }], '2026-01-10');
ok(!vDup.ok && vDup.errors.some(e => e.code === 'duplicate-tx'), 'توزيع مكرر مرفوض');
const vNeg = I.validateAlloc(allocAcc, 100, [{ tx: 'inv1', amt: -5 }], '2026-01-10');
ok(!vNeg.ok && vNeg.errors.some(e => e.code === 'negative-amt'), 'توزيع سالب مرفوض');
const vRem = I.validateAlloc(allocAcc, 500, [{ tx: 'inv1', amt: 151 }], '2026-01-10');
ok(!vRem.ok && vRem.errors.some(e => e.code === 'exceeds-remaining' && e.remaining === 150),
  'أكبر من باقي الفاتورة مرفوض');
const vSum = I.validateAlloc(allocAcc, 100, [{ tx: 'inv1', amt: 80 }, { tx: 'inv2', amt: 80 }], '2026-01-10');
ok(!vSum.ok && vSum.errors.some(e => e.code === 'exceeds-amount') && vSum.allocated === 160,
  'مجموع أكبر من الدفعة مرفوض');
ok(I.validateAlloc(allocAcc, 100, null, '2026-01-10').ok, 'بلا توزيع أصلًا مقبول (دفعة قديمة)');

/* ---------- توقع الدفعات ---------- */
const fcToday = '2026-12-21';
const fcA = { id: 'fa', name: 'أ', term: 1, tu: 'w', tx: [
  { id: 'fop', type: 'open', date: '2026-11-01', amount: 100 },
  { id: 'fi1', type: 'inv', date: '2026-12-14', amount: 200, no: '1' }, /* استحقاق 2026-12-18 متأخر */
  { id: 'fi2', type: 'inv', date: '2026-12-20', amount: 300, no: '2' }  /* استحقاق 2026-12-25 */
] };
const fcB = { id: 'fb', name: 'ب', term: 7, tu: 'd', tx: [
  { id: 'fbi', type: 'inv', date: '2026-12-21', amount: 70, no: '1' } /* استحقاق 2026-12-28 = اليوم+7 */
] };
const fcC = { id: 'fc', name: 'ج', term: 30, tu: 'd', tx: [
  { id: 'fci', type: 'inv', date: '2026-12-21', amount: 30, no: '1' } /* استحقاق 2027-01-20 = اليوم+30 */
] };
const fcD = { id: 'fd', name: 'د', term: 31, tu: 'd', tx: [
  { id: 'fdi', type: 'inv', date: '2026-12-21', amount: 31, no: '1' } /* بعد 30 يوم */
] };
const fcOth = { id: 'fo', name: 'أخرى', kind: 'oth', tx: [
  { id: 'foi', type: 'inv', date: '2026-12-01', amount: 999, no: '1' }
] };
const fcSnap = JSON.stringify([fcA, fcB, fcC, fcD, fcOth]);
const fc = I.forecast([fcB, fcOth, fcD, fcA, fcC], fcToday);
eq([fc.d7, fc.d30, fc.arrears, fc.total], [670, 700, 300, 731],
  'توقع: سابق+متأخر في النافذتين، حد 7 و30 داخل، وبعدهما بره، وأخرى مستبعدة');
eq(fc.rows.map(r => r.account.id), ['fa', 'fb', 'fc', 'fd'], 'صفوف التوقع موردين بس مرتبة d30 تنازلي');
eq(fc.rows[0], { account: fcA, d7: 600, d30: 600, arrears: 300, balance: 600, nearestDue: '2026-12-18' },
  'صف مورد: أقرب استحقاق هو المتأخر');
ok(fc.rows[2].d7 === 0 && fc.rows[2].d30 === 30, 'استحقاق اليوم+30 في d30 بس');
ok(fc.rows[3].d7 === 0 && fc.rows[3].d30 === 0 && fc.rows[3].balance === 31, 'بعد 30 يوم بره النافذتين');
ok(JSON.stringify([fcA, fcB, fcC, fcD, fcOth]) === fcSnap, 'التوقع لا يغيّر البيانات ولا aging');
eq(I.forecast(null, fcToday), { d7: 0, d30: 0, arrears: 0, total: 0, rows: [] }, 'توقع فارغ');

/* ---------- فحص الصحة ---------- */
const cleanDb = { accounts: [
  { id: 'c1', name: 'نظيف', term: 1, tu: 'w', tx: [
    { id: 'ct1', type: 'inv', date: '2026-12-20', amount: 100, no: '1', ts: 10 },
    { id: 'ct2', type: 'pay', date: '2026-12-21', amount: 40, ts: 20, alloc: [{ tx: 'ct1', amt: 40 }] }
  ] }
], dayCloses: [], audit: [{ id: 'au1', ts: 1, sensitive: true, reason: 'حذف' }] };
const clean = I.health(cleanDb, { today: fcToday, sync: { phase: 'synced', pending: 0 }, backupDays: 1 });
eq([clean.ok, clean.blockers.length, clean.warnings.length, clean.issues.length], [true, 0, 0, 0],
  'بيانات نظيفة بلا مشاكل');
const cleanSnap = JSON.stringify(cleanDb);
I.health(cleanDb, { today: fcToday, negativeWarn: true });
ok(JSON.stringify(cleanDb) === cleanSnap, 'فحص الصحة لا يصلح ولا يعدّل تلقائيًا');

const dirtyDb = { accounts: [
  { id: 'd1', name: 'مكرر', term: 1, tu: 'w', tx: [
    { id: 't1', type: 'inv', date: '2026-12-20', amount: 100, no: '5', ts: 5000 },
    { id: 't2', type: 'inv', date: '2026-12-20', amount: 0, no: '5', ts: 10 },
    { id: 't3', type: 'inv', date: '2026-12-19', amount: 50, ts: 10 },
    { id: 't4', type: 'pay', date: '2027-01-01', amount: 10, ts: 10 },
    { id: 't5', type: 'ret', date: 'مش تاريخ', amount: 'كثير', ts: 10 },
    { id: 't6', type: 'inv', date: '2026-12-18', amount: 10, no: '9', dateReview: true, ts: 10 },
    { id: 't1', type: 'pay', date: '2026-12-21', amount: 10, ts: 10 },
    { type: 'pay', date: '2026-12-21', amount: 10, ts: 10 }
  ] },
  { id: 'd1', name: 'مكرر', term: 1, tu: 'w', tx: [] },
  { name: '  ', tx: [] },
  { id: 'd4', name: 'توزيع', term: 1, tu: 'w', tx: [
    { id: 'ai1', type: 'inv', date: '2026-12-20', amount: 100, no: '1', ts: 10 },
    { id: 'ap1', type: 'pay', date: '2026-12-21', amount: 80, ts: 10,
      alloc: [{ tx: 'ai1', amt: 70 }, { tx: 'ghost', amt: 20 }] },
    { id: 'ap2', type: 'pay', date: '2026-12-21', amount: 80, ts: 10, alloc: [{ tx: 'ai1', amt: 70 }] }
  ] },
  { id: 'd5', name: 'لصالحك', term: 1, tu: 'w', tx: [
    { id: 'np1', type: 'pay', date: '2026-12-21', amount: 50, ts: 10 }
  ] }
],
dayCloses: [
  { id: 'close-2026-12-21', day: '2026-12-21', status: 'closed', rev: 1, closedAt: 1000, closedBy: 'شريف' },
  { id: 'close-2026-12-21', day: '2026-12-21', status: 'closed', rev: 1, closedAt: 1000, closedBy: 'شريف' },
  { id: 'bad', day: '2026-13-01', status: 'closed', rev: 1 }
],
audit: [
  { id: 'x1', ts: 1, sensitive: true },
  { id: 'x1', ts: 2, sensitive: false },
  { ts: 3, sensitive: false }
] };
const dirty = I.health(dirtyDb, { today: fcToday });
ok(!dirty.ok, 'بيانات فيها معرّفات مكررة/مفقودة ليست ok');
hasCode(dirty, 'account-id-duplicate', 'معرّف حساب مكرر');
hasCode(dirty, 'account-id-missing', 'معرّف حساب مفقود');
hasCode(dirty, 'tx-id-duplicate', 'معرّف حركة مكرر');
hasCode(dirty, 'tx-id-missing', 'معرّف حركة مفقود');
hasCode(dirty, 'account-name-duplicate', 'اسم مكرر');
hasCode(dirty, 'account-name-empty', 'اسم فارغ');
ok(countCode(dirty, 'amount-invalid') === 2, 'مبلغ صفر ومبلغ غير صالح');
hasCode(dirty, 'invoice-no-number', 'فاتورة بلا رقم');
hasCode(dirty, 'number-duplicate', 'رقم مكرر لنفس الحساب والنوع');
hasCode(dirty, 'date-future', 'تاريخ مستقبلي');
hasCode(dirty, 'date-invalid', 'تاريخ غير صالح');
hasCode(dirty, 'date-review', 'محتاج مراجعة تاريخ');
hasCode(dirty, 'alloc-unknown', 'توزيع على مجهولة');
hasCode(dirty, 'alloc-exceeds-payment', 'مجموع توزيع أكبر من الدفعة');
hasCode(dirty, 'alloc-exceeds-invoice', 'توزيع أكبر من الفاتورة');
hasCode(dirty, 'dayclose-duplicate', 'تقفيل مكرر');
hasCode(dirty, 'dayclose-invalid', 'تقفيل غير صالح');
hasCode(dirty, 'audit-duplicate', 'تدقيق مكرر المعرّف');
hasCode(dirty, 'audit-id-missing', 'تدقيق بلا معرّف');
hasCode(dirty, 'audit-sensitive-no-reason', 'حساس بلا سبب');
ok(countCode(dirty, 'closed-day-changed') === 1,
  'حركة يوم مقفول عُدّلت بعد التقفيل تحذير مراجعة واحد بس');
const closedIssue = dirty.issues.find(i => i.code === 'closed-day-changed');
ok(closedIssue.level === 'warning' && closedIssue.day === '2026-12-21' && closedIssue.txid === 't1',
  'تحذير اليوم المقفول فيه اليوم والحركة');
ok(!codes(dirty).includes('negative-balance'), 'رصيد لصالحك لا يظهر من غير طلب');
const dirtyNeg = I.health(dirtyDb, { today: fcToday, negativeWarn: true });
hasCode(dirtyNeg, 'negative-balance', 'رصيد لصالحك معلومة عند الطلب بس');
ok(dirty.blockers.every(b => b.level === 'blocker') && dirty.warnings.every(w => w.level === 'warning') &&
  dirty.blockers.length + dirty.warnings.length === dirty.issues.length, 'blockers/warnings تقسيم issues');
/* blockers: بنية ومزامنة عند التقفيل بس */
const structBad = I.health({ accounts: 'مش مصفوفة' }, { today: fcToday });
ok(!structBad.ok && structBad.blockers[0].code === 'accounts-structure', 'بنية accounts غير صالحة blocker');
const txBad = I.health({ accounts: [{ id: 'z', name: 'ز', tx: 'مش مصفوفة' }] }, { today: fcToday });
ok(txBad.blockers.some(b => b.code === 'account-tx-structure'), 'حركات غير صالحة البنية blocker');
const syncWarn = I.health(cleanDb, { today: fcToday, sync: { pending: 2, conflict: true } });
ok(syncWarn.ok && syncWarn.warnings.length === 2, 'مزامنة معلقة/متعارضة تحذير بره التقفيل');
const syncBlock = I.health(cleanDb, { today: fcToday, forClose: true, sync: { pending: 2, conflict: true } });
ok(!syncBlock.ok && syncBlock.blockers.length === 2, 'مزامنة معلقة/متعارضة تمنع التقفيل');
const backupWarn = I.health(cleanDb, { today: fcToday, backupDays: 10 });
ok(backupWarn.ok && codes(backupWarn).includes('backup-stale'), 'نسخة احتياطية قديمة تحذير');
ok(I.health(cleanDb, { today: fcToday, backupDays: 10, backupWarnDays: 14 }).warnings.length === 0,
  'حد النسخة الاحتياطية قابل للضبط');

/* ---------- الإصدارات ---------- */
eq(I.compareVersion('1.2.0', '1.1.9'), 1, '1.2.0 أحدث من 1.1.9');
eq(I.compareVersion('1.1.9', '1.2.0'), -1, '1.1.9 أقدم');
eq(I.compareVersion('v1.2', '1.2.0'), 0, 'v وخانات ناقصة تساوي');
eq(I.compareVersion('1.2.0', '1.2.0-beta.1'), 1, 'الكامل أحدث من التجريبي');
eq(I.compareVersion('1.2.0-beta.2', '1.2.0-beta.10'), -1, 'تجريبي رقمي يقارن عدديًا');
eq(I.compareVersion('2.0.0+build5', '2.0.0'), 0, 'بيانات البناء لا تؤثر');
ok(I.isNewer('1.2.0', '1.1.1') && !I.isNewer('1.1.1', '1.1.1') && !I.isNewer('1.0.0', '1.1.1'),
  'isNewer لتنبيه التحديث اليدوي');

console.log('integration: ' + passed + '/' + passed + ' passed');
