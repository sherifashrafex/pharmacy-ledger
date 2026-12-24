#!/usr/bin/env node
/* اختبارات تعارضات المزامنة بمحاكاة جهازين: عمليات متزامنة (v لا ترى بعضها)
   عبر PharmacyOps.diff/applyOps الحقيقيين. بيانات تجريبية بس، بلا نشر. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const Accounts = require('../core/accounts/accounts.js');

const sandbox = { window: {}, console, Date, JSON, Math, Object, Array, String, Number, isFinite };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(__dirname + '/../ui/sync-ops.js', 'utf8'), sandbox);
const Ops = sandbox.PharmacyOps;

let n = 0, fails = [];
function ok(name, cond, extra) { n++; if (!cond) fails.push(name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); }
function eq(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b }); }
const clone = o => JSON.parse(JSON.stringify(o));

function baseDoc() {
  return {
    accounts: [
      { id: 'A', name: 'مورد أ', term: 2, tx: [{ id: 't1', ts: 1, type: 'inv', no: '1', date: '2026-12-20', amount: 1000, note: '' }] },
      { id: 'B', name: 'مورد ب', term: 1, tx: [] },
      { id: 'O', name: 'أخرى', kind: 'oth', tx: [] },
      { id: 'E', name: 'مستثناة', invToday: true, term: 1, tx: [] }
    ],
    trash: [], del: [], dayCloses: [], audit: [],
    grace: 7, settings: { dayStart: '02:00', dayEntryCheck: '00:00' },
    archive: [], users: { rev: 1, emps: [] }
  };
}
function device(name, doc) {
  return { name, doc: clone(doc || baseDoc()), seq: 0, applied: {}, conflicts: [], resolutions: [], pending: [], localOps: [], aliases: {} };
}
function localChange(dev, mutator) {
  const prev = clone(dev.doc);
  mutator(dev.doc);
  const raw = Ops.diff(prev, dev.doc);
  const ops = raw.map(o => {
    dev.seq++;
    return Object.assign({}, o, { id: dev.name + '-' + dev.seq, d: dev.name, s: dev.seq, t: 1000 + dev.seq, v: clone(dev.applied) });
  });
  dev.localOps.push(...ops);
  ops.forEach(o => { if (o.mvFrom) dev.aliases[o.mvFrom] = { a: o.a, r: o.r }; });
  return ops;
}
function receive(dev, ops) {
  const pendingIds = {};
  dev.pending.forEach(o => { pendingIds[o.d + '-' + o.s] = 1; });
  const res = Ops.applyOps(dev.doc, ops, clone(dev.applied), {
    conflicts: dev.conflicts, resolutions: dev.resolutions,
    localOps: dev.localOps, pendingIds, aliases: dev.aliases
  });
  dev.doc = res.doc; dev.applied = res.applied; dev.conflicts = res.conflicts;
  dev.resolutions = res.resolutions; dev.pending = res.pending;
  return res;
}
/* نفس شكل عملية الحل اللي المحرك بيبنيها في resolve() */
function resolve(dev, conflict, choice, value) {
  dev.seq++;
  let chosen = value;
  if (chosen === undefined || chosen === null) {
    if (choice === 'a') chosen = conflict.valA;
    else if (choice === 'b') chosen = conflict.valB;
    else if (choice === 'close') chosen = 'closed';
    else if (choice === 'tx') chosen = 'tx';
  }
  const o = {
    id: dev.name + '-' + dev.seq, d: dev.name, s: dev.seq, t: 5000 + dev.seq,
    v: clone(dev.applied), op: 'resolve', cid: conflict.id, choice,
    value: chosen === undefined ? null : chosen, by: dev.name,
    kind: conflict.kind, e: conflict.e, a: conflict.a, r: conflict.r, f: conflict.f,
    idA: conflict.idA, idB: conflict.idB, snap: conflict.snap || null, consumed: [],
    move: conflict.move || null, moveSnap: conflict.moveSnap || null,
    day: conflict.day || null, txKind: conflict.txKind || null,
    orig: conflict.original !== undefined ? conflict.original : null,
    newVal: conflict.newVal !== undefined ? conflict.newVal : null
  };
  dev.localOps.push(o);
  receive(dev, [o]);
  return o;
}
function findTx(doc, id) {
  for (const a of doc.accounts) for (const t of a.tx || []) if (t.id === id) return { acc: a, tx: t };
  return null;
}
function allTx(doc) { return doc.accounts.flatMap(a => (a.tx || []).map(t => ({ acc: a.id, ...t }))); }
function amountOf(doc, id) { const f = findTx(doc, id); return f ? f.tx.amount : null; }
function editAmount(dev, id, amount) {
  return localChange(dev, doc => { findTx(doc, id).tx.amount = amount; });
}
const mgr = { role: 'manager' };

/* ================= 1) تعديل نفس الرقم متزامنًا: اتفاق أو قرار، بلا جمع ================= */
{
  const pc = device('pc'), phone = device('phone');
  const o1 = editAmount(pc, 't1', 1100);
  const o2 = editAmount(phone, 't1', 1100);
  receive(pc, o2); receive(phone, o1);
  eq('1a same final stays 1100 pc', amountOf(pc.doc, 't1'), 1100);
  eq('1a same final stays 1100 phone', amountOf(phone.doc, 't1'), 1100);
  eq('1a no conflict', [pc.conflicts.length, phone.conflicts.length], [0, 0]);
}
{
  const pc = device('pc'), phone = device('phone');
  const o1 = editAmount(pc, 't1', 1100);
  const o2 = editAmount(phone, 't1', 1200);
  receive(pc, o2); receive(phone, o1);
  eq('1b no sum pc', amountOf(pc.doc, 't1'), 1100);
  eq('1b no sum phone', amountOf(phone.doc, 't1'), 1200);
  eq('1b one conflict each', [pc.conflicts.length, phone.conflicts.length], [1, 1]);
  const c = pc.conflicts[0];
  eq('1b conflict kind/vals', [c.kind, [c.valA, c.valB].sort((x, y) => x - y), c.original], ['num-opposite', [1100, 1200], 1000]);
  eq('1b same conflict id both', pc.conflicts[0].id, phone.conflicts[0].id);
  const side1200 = c.valA === 1200 ? 'a' : 'b';
  const rop = resolve(pc, c, side1200);
  eq('1b resolved pc 1200', amountOf(pc.doc, 't1'), 1200);
  receive(phone, [rop]);
  eq('1b resolved phone 1200', amountOf(phone.doc, 't1'), 1200);
  eq('1b conflicts cleared', [pc.conflicts.length, phone.conflicts.length], [0, 0]);
}
{
  /* term وgrace بنفس القاعدة */
  const pc = device('pc'), phone = device('phone');
  const o1 = localChange(pc, d => { d.accounts[0].term = 3; d.grace = 10; });
  const o2 = localChange(phone, d => { d.accounts[0].term = 3; d.grace = 14; });
  receive(pc, o2); receive(phone, o1);
  eq('1c term agreement 3', [pc.doc.accounts[0].term, phone.doc.accounts[0].term], [3, 3]);
  eq('1c grace conflict only', [pc.conflicts.length, pc.conflicts[0] && pc.conflicts[0].f], [1, 'grace']);
  eq('1c grace not summed', [pc.doc.grace, phone.doc.grace], [10, 14]);
}
{
  /* عمليات delta قديمة من إصدار أقدم */
  const mkDelta = (d, x) => [{ id: d + '-1', d, s: 1, t: 1, v: {}, op: 'delta', e: 'tx', a: 'A', r: 't1', f: 'amount', o: 1000, x }];
  const pc = device('pc'); pc.doc.accounts[0].tx[0].amount = 1100; pc.localOps = mkDelta('pc', 100);
  receive(pc, mkDelta('phone', 100));
  eq('1d old delta same final agreement', [amountOf(pc.doc, 't1'), pc.conflicts.length], [1100, 0]);
  const pc2 = device('pc'); pc2.doc.accounts[0].tx[0].amount = 1100; pc2.localOps = mkDelta('pc', 100);
  receive(pc2, mkDelta('phone', 200));
  eq('1d old delta diff final conflict no sum', [amountOf(pc2.doc, 't1'), pc2.conflicts.length], [1100, 1]);
  const pc3 = device('pc'); pc3.doc.accounts[0].tx[0].amount = 1100; pc3.localOps = mkDelta('pc', 100);
  const oSet = editAmount(device('phone'), 't1', 1200);
  receive(pc3, oSet);
  eq('1d old delta vs new set conflict', [amountOf(pc3.doc, 't1'), pc3.conflicts.length], [1100, 1]);
  const pc4 = device('pc'); pc4.doc.accounts[0].tx[0].amount = 1100; pc4.localOps = mkDelta('pc', 100);
  receive(pc4, editAmount(device('phone'), 't1', 1100));
  eq('1d old delta vs new set agreement', [amountOf(pc4.doc, 't1'), pc4.conflicts.length], [1100, 0]);
}
{
  /* تعديل متسلسل بعد رؤية التعديل الأول: لا تعارض */
  const pc = device('pc'), phone = device('phone');
  const o1 = editAmount(pc, 't1', 1100);
  receive(phone, o1);
  const o2 = editAmount(phone, 't1', 1200);
  receive(pc, o2);
  eq('1e sequential edit applies', [amountOf(pc.doc, 't1'), pc.conflicts.length], [1200, 0]);
}

/* ================= 2) نقل ضد تعديل: لا مضاعفة أبدًا ================= */
function movePair(doc) {
  const mover = device('pc', doc), editor = device('phone', doc);
  const moveOps = localChange(mover, d => {
    const r = Accounts.moveTx(d.accounts, 'A', 'B', 't1', mgr, { id: 't1m', up: 9 });
    if (!r.ok) throw new Error('move failed');
  });
  const editOps = editAmount(editor, 't1', 1500);
  return { mover, editor, moveOps, editOps };
}
{
  const { mover, editor, moveOps, editOps } = movePair();
  ok('2 diff links move ops', moveOps.some(o => o.op === 'del' && o.mv === 't1m' && o.mvTo === 'B') &&
     moveOps.some(o => o.op === 'add' && o.mvFrom === 't1' && o.p.movedFrom === 't1'), moveOps);
  receive(mover, editOps);
  receive(editor, moveOps);
  eq('2 mover one tx moved 1000', allTx(mover.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1000]]);
  eq('2 editor one tx original 1500', allTx(editor.doc).map(t => [t.acc, t.id, t.amount]), [['A', 't1', 1500]]);
  eq('2 conflict both move-aware', [mover.conflicts.length, editor.conflicts.length,
    mover.conflicts[0].kind, mover.conflicts[0].move && mover.conflicts[0].move.toAcc,
    mover.conflicts[0].move && mover.conflicts[0].move.newId], [1, 1, 'del-edit', 'B', 't1m']);
  eq('2 same conflict id', mover.conflicts[0].id, editor.conflicts[0].id);
  const c = mover.conflicts[0];
  const editSide = c.valA === 1500 ? 'a' : 'b';
  const rop = resolve(mover, c, editSide);
  eq('2 keep-edit on mover: moved copy 1500 only', allTx(mover.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1500]]);
  receive(editor, [rop]);
  eq('2 keep-edit on editor: moved copy 1500 only', allTx(editor.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1500]]);
  /* إعادة تغذية العملية المعلقة (إضافة المنقولة) بعد الحل لا تكرر */
  if (editor.pending.length) receive(editor, editor.pending.slice());
  eq('2 pending refeed no duplicate', allTx(editor.doc).length, 1);
  eq('2 conflicts cleared', [mover.conflicts.length, editor.conflicts.length], [0, 0]);
}
{
  const { mover, editor, moveOps, editOps } = movePair();
  receive(mover, editOps);
  receive(editor, moveOps.slice().reverse());   // ترتيب وصول معكوس في المصفوفة
  eq('2b reversed arrival editor one tx', allTx(editor.doc).length, 1);
  const c = editor.conflicts[0];
  const moveSide = c.valA === null ? 'a' : 'b';
  const rop = resolve(editor, c, moveSide);
  eq('2b keep-move editor: moved 1000 only', allTx(editor.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1000]]);
  receive(mover, [rop]);
  eq('2b keep-move mover: moved 1000 only', allTx(mover.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1000]]);
}
{
  /* الهدف قبل المصدر في ترتيب الحسابات: diff يبعت الإضافة قبل الحذف */
  const doc = baseDoc();
  doc.accounts = [doc.accounts[1], doc.accounts[0], doc.accounts[2], doc.accounts[3]];
  const { mover, editor, moveOps, editOps } = movePair(doc);
  ok('2c add emitted before del', moveOps[0].op === 'add' && moveOps[1].op === 'del', moveOps.map(o => o.op));
  receive(mover, editOps);
  receive(editor, moveOps);
  eq('2c editor still one tx', allTx(editor.doc).map(t => [t.acc, t.id, t.amount]), [['A', 't1', 1500]]);
  const c = editor.conflicts[0];
  const rop = resolve(editor, c, c.valA === 1500 ? 'a' : 'b');
  eq('2c keep-edit single moved 1500', allTx(editor.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1500]]);
  receive(mover, [rop]);
  eq('2c mover single moved 1500', allTx(mover.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1500]]);
}
{
  /* تعديل ملاحظة (نص) ضد نقل، وحل إبقاء التعديل يطبقه على المنقولة */
  const mover = device('pc'), editor = device('phone');
  const moveOps = localChange(mover, d => { Accounts.moveTx(d.accounts, 'A', 'B', 't1', mgr, { id: 't1m', up: 9 }); });
  const editOps = localChange(editor, d => { findTx(d, 't1').tx.note = 'اتصححت'; });
  receive(mover, editOps); receive(editor, moveOps);
  const c = mover.conflicts[0];
  ok('2d note edit conflict move-aware', !!c && !!c.move, mover.conflicts);
  const rop = resolve(mover, c, c.valA === 'اتصححت' ? 'a' : 'b');
  eq('2d note applied on moved', allTx(mover.doc).map(t => [t.acc, t.id, t.note]), [['B', 't1m', 'اتصححت']]);
  receive(editor, [rop]);
  eq('2d editor single moved with note', allTx(editor.doc).map(t => [t.acc, t.id, t.note]), [['B', 't1m', 'اتصححت']]);
}
{
  /* نقل يدوي بلا movedFrom (هوية ضاعت): مطابقة كاملة وحيدة في diff تربطه */
  const mover = device('pc'), editor = device('phone');
  const moveOps = localChange(mover, d => {
    const t = d.accounts[0].tx.splice(0, 1)[0];
    d.accounts[1].tx.push(Object.assign({}, t, { id: 't1m' }));
  });
  ok('2e heuristic link', moveOps.some(o => o.mvFrom === 't1'), moveOps);
  const editOps = editAmount(editor, 't1', 1500);
  receive(mover, editOps); receive(editor, moveOps);
  eq('2e conflict move-aware', [mover.conflicts.length, !!(mover.conflicts[0] && mover.conflicts[0].move)], [1, true]);
  const c = editor.conflicts[0];
  resolve(editor, c, c.valA === 1500 ? 'a' : 'b');
  eq('2e single moved 1500', allTx(editor.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1500]]);
}

/* ================= 3) مفتاح سلة المحذوفات ================= */
{
  const pc = device('pc'), phone = device('phone');
  const delOps = localChange(pc, d => {
    const t = d.accounts[0].tx.splice(0, 1)[0];
    d.trash.push({ k: 'tx', ts: 555, aid: 'A', an: 'مورد أ', tx: t });
  });
  ok('3 trash op key from content', delOps.some(o => o.e === 'trash' && o.op === 'add' && o.r === 'tx:t1'), delOps);
  receive(phone, delOps);
  eq('3 trash synced', [phone.doc.trash.length, allTx(phone.doc).length], [1, 0]);
  /* إعادة تطبيق نفس العمليات (إعادة بناء/مصالحة) لا تكرر العنصر */
  const again = Ops.applyOps(phone.doc, delOps, {}, { conflicts: [], resolutions: [], localOps: [] });
  eq('3 reapply no duplicate trash', again.doc.trash.length, 1);
  /* استرجاع على pc ينتشر: عنصر السلة يتشال والحركة ترجع */
  const restoreOps = localChange(pc, d => {
    const x = d.trash.splice(0, 1)[0];
    d.accounts[0].tx.push(x.tx);
  });
  ok('3 trash del op same key', restoreOps.some(o => o.e === 'trash' && o.op === 'del' && o.r === 'tx:t1'), restoreOps);
  receive(phone, restoreOps);
  eq('3 restore propagated', [phone.doc.trash.length, amountOf(phone.doc, 't1')], [0, 1000]);
}
{
  /* عنصران في نفس الميلي ثانية: مفتاحان مختلفان */
  const doc = baseDoc();
  doc.accounts[0].tx.push({ id: 't2', ts: 2, type: 'pay', no: '', date: '2026-12-21', amount: 300, note: '' });
  const pc = device('pc', doc), phone = device('phone', doc);
  const ops = localChange(pc, d => {
    d.accounts[0].tx.slice().forEach(t => d.trash.push({ k: 'tx', ts: 999, aid: 'A', an: 'مورد أ', tx: t }));
    d.accounts[0].tx = [];
  });
  eq('3b same-ms distinct keys', ops.filter(o => o.e === 'trash').map(o => o.r).sort(), ['tx:t1', 'tx:t2']);
  receive(phone, ops);
  eq('3b both trash entries synced', phone.doc.trash.length, 2);
}
{
  /* عنصر قديم بلا معرّف داخلي + عملية حذف قديمة بمفتاح ts */
  const pc = device('pc'), phone = device('phone');
  const legacy = { k: 'tx', ts: 777, aid: 'A', an: 'مورد أ', tx: { type: 'inv', no: '9', date: '2026-12-19', amount: 5, note: '' } };
  const addOps = localChange(pc, d => { d.trash.push(clone(legacy)); });
  receive(phone, addOps);
  eq('3c legacy trash synced', phone.doc.trash.length, 1);
  const again = Ops.applyOps(phone.doc, addOps, {}, { conflicts: [], resolutions: [], localOps: [] });
  eq('3c legacy reapply no dup', again.doc.trash.length, 1);
  const delOps = localChange(pc, d => { d.trash = []; });
  receive(phone, delOps);
  eq('3c legacy trash del propagated', phone.doc.trash.length, 0);
  const doc2 = baseDoc();
  doc2.trash.push({ k: 'tx', ts: 555, aid: 'A', an: 'مورد أ', tx: clone(doc2.accounts[0].tx[0]) });
  const res = Ops.applyOps(doc2, [{ id: 'old-1', d: 'old', s: 1, t: 1, v: {}, op: 'del', e: 'trash', r: 555 }],
    {}, { conflicts: [], resolutions: [], localOps: [] });
  eq('3c old ts-key del still lands', res.doc.trash.length, 0);
}
{
  /* حذف نفس الحركة على الجهازين متزامنًا: عنصر سلة واحد */
  const pc = device('pc'), phone = device('phone');
  const mk = dev => localChange(dev, d => {
    const t = d.accounts[0].tx.splice(0, 1)[0];
    d.trash.push({ k: 'tx', ts: dev.name === 'pc' ? 111 : 222, aid: 'A', an: 'مورد أ', tx: t });
  });
  const o1 = mk(pc), o2 = mk(phone);
  receive(pc, o2); receive(phone, o1);
  eq('3d concurrent delete one trash entry', [pc.doc.trash.length, phone.doc.trash.length], [1, 1]);
}

/* ================= 4) تقفيل يوم ضد حركة نفس اليوم ================= */
function closeOpsFor(dev, day) {
  return localChange(dev, d => {
    d.dayCloses.push({ id: 'close-' + day, day, status: 'closed', rev: 1, closedAt: 4000, closedBy: 'مدير', summary: { inv: 0, ret: 0, pay: 0, net: 0, n: 0 } });
  });
}
function addTxOp(dev, accId, tx) {
  return localChange(dev, d => { d.accounts.find(a => a.id === accId).tx.push(tx); });
}
{
  const pc = device('pc'), phone = device('phone');
  const cOps = closeOpsFor(pc, '2026-12-21');
  const tOps = addTxOp(phone, 'A', { id: 'p1', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 400, note: '' });
  receive(pc, tOps); receive(phone, cOps);
  eq('4a close-tx conflict both', [pc.conflicts.length, phone.conflicts.length,
    pc.conflicts[0].kind, pc.conflicts[0].day, pc.conflicts[0].txKind], [1, 1, 'close-tx', '2026-12-21', 'add']);
  eq('4a tx not lost, day still closed', [amountOf(pc.doc, 'p1'), pc.doc.dayCloses[0].status,
    amountOf(phone.doc, 'p1'), phone.doc.dayCloses[0].status], [400, 'closed', 400, 'closed']);
  eq('4a same conflict id', pc.conflicts[0].id, phone.conflicts[0].id);
  const rop = resolve(pc, pc.conflicts[0], 'tx');
  eq('4a keep-tx reopens day', [pc.doc.dayCloses[0].status, pc.doc.dayCloses[0].rev, amountOf(pc.doc, 'p1')], ['open', 2, 400]);
  receive(phone, [rop]);
  eq('4a keep-tx propagated', [phone.doc.dayCloses[0].status, amountOf(phone.doc, 'p1'), phone.conflicts.length], ['open', 400, 0]);
}
{
  const pc = device('pc'), phone = device('phone');
  const cOps = closeOpsFor(pc, '2026-12-21');
  const tOps = addTxOp(phone, 'A', { id: 'p1', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 400, note: '' });
  receive(pc, tOps); receive(phone, cOps);
  const rop = resolve(phone, phone.conflicts[0], 'close');
  eq('4b keep-close removes tx', [amountOf(phone.doc, 'p1'), phone.doc.dayCloses[0].status], [null, 'closed']);
  receive(pc, [rop]);
  eq('4b keep-close propagated', [amountOf(pc.doc, 'p1'), pc.doc.dayCloses[0].status, pc.conflicts.length], [null, 'closed', 0]);
}
{
  /* تعديل فاتورة تنتمي لليوم المقفول (تاريخها امبارح، انتماؤها النهاردة) */
  const pc = device('pc'), phone = device('phone');
  const cOps = closeOpsFor(pc, '2026-12-21');
  const eOps = editAmount(phone, 't1', 1500);
  receive(pc, eOps); receive(phone, cOps);
  eq('4c edit vs close conflict', [pc.conflicts.length, pc.conflicts[0].kind, pc.conflicts[0].txKind,
    pc.conflicts[0].original, pc.conflicts[0].newVal], [1, 'close-tx', 'edit', 1000, 1500]);
  const rop = resolve(pc, pc.conflicts[0], 'close');
  eq('4c keep-close restores amount', [amountOf(pc.doc, 't1'), pc.doc.dayCloses[0].status], [1000, 'closed']);
  receive(phone, [rop]);
  eq('4c keep-close propagated', [amountOf(phone.doc, 't1'), phone.conflicts.length], [1000, 0]);
  const pc2 = device('pc'), phone2 = device('phone');
  const c2 = closeOpsFor(pc2, '2026-12-21');
  const e2 = editAmount(phone2, 't1', 1500);
  receive(pc2, e2); receive(phone2, c2);
  const rop2 = resolve(phone2, phone2.conflicts[0], 'tx');
  eq('4c keep-tx keeps edit + reopens', [amountOf(phone2.doc, 't1'), phone2.doc.dayCloses[0].status], [1500, 'open']);
  receive(pc2, [rop2]);
  eq('4c keep-tx propagated', [amountOf(pc2.doc, 't1'), pc2.doc.dayCloses[0].status, pc2.conflicts.length], [1500, 'open', 0]);
}
{
  /* قواعد الانتماء: [حساب, نوع, تاريخ الحركة, يوم التقفيل, تعارض؟] */
  const cases = [
    ['O', 'inv', '2026-12-21', '2026-12-21', true],
    ['O', 'inv', '2026-12-20', '2026-12-21', false],
    ['O', 'ret', '2026-12-21', '2026-12-21', true],
    ['A', 'inv', '2026-12-21', '2026-12-21', false],
    ['A', 'inv', '2026-12-21', '2026-12-22', true],
    ['A', 'ret', '2026-12-20', '2026-12-21', true],
    ['E', 'inv', '2026-12-21', '2026-12-21', true],
    ['E', 'ret', '2026-12-21', '2026-12-21', false],
    ['E', 'ret', '2026-12-21', '2026-12-22', true],
    ['A', 'pay', '2026-12-21', '2026-12-21', true],
    ['A', 'open', '2026-12-21', '2026-12-21', true]
  ];
  cases.forEach(([acc, type, date, day, want], i) => {
    const pc = device('pc'), phone = device('phone');
    const cOps = closeOpsFor(pc, day);
    const tOps = addTxOp(phone, acc, { id: 'x' + i, ts: 5, type, no: '', date, amount: 10, note: '' });
    receive(pc, tOps); receive(phone, cOps);
    eq('4d belong ' + acc + '/' + type + '/' + date + ' close ' + day,
      [pc.conflicts.length > 0, phone.conflicts.length > 0], [want, want]);
    ok('4d tx kept ' + i, !!findTx(pc.doc, 'x' + i) && !!findTx(phone.doc, 'x' + i));
  });
}
{
  /* متسلسل: تقفيل وصل، إعادة فتح، إضافة، تقفيل تاني — بلا تعارض */
  const pc = device('pc'), phone = device('phone');
  receive(phone, closeOpsFor(pc, '2026-12-21'));
  const ops = localChange(phone, d => {
    const r = d.dayCloses[0];
    r.status = 'open'; r.rev = 2; r.reopenedBy = 'مدير'; r.reopenReason = 'تصحيح';
    d.accounts[0].tx.push({ id: 'p1', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 400, note: '' });
  });
  receive(pc, ops);
  eq('4e reopen+add sequential no conflict', [pc.conflicts.length, pc.doc.dayCloses[0].status, amountOf(pc.doc, 'p1')], [0, 'open', 400]);
}
{
  /* احتياطي: يوم مقفول في البيانات وعملية حركة من إصدار أقدم بلا عملية تقفيل منافسة */
  const doc = baseDoc();
  doc.dayCloses.push({ id: 'close-2026-12-21', day: '2026-12-21', status: 'closed', rev: 1, closedAt: 4000, closedBy: 'مدير' });
  const pc = device('pc', doc);
  receive(pc, [{ id: 'old-1', d: 'old', s: 1, t: 1, v: {}, op: 'add', e: 'tx', a: 'A', r: 'p1',
    p: { id: 'p1', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 400, note: '' } }]);
  eq('4f fallback close-tx conflict', [pc.conflicts.length, pc.conflicts[0] && pc.conflicts[0].kind, amountOf(pc.doc, 'p1')], [1, 'close-tx', 400]);
  resolve(pc, pc.conflicts[0], 'close');
  eq('4f fallback resolve close removes tx', [amountOf(pc.doc, 'p1'), pc.doc.dayCloses[0].status], [null, 'closed']);
}

/* ================= 5) settings/archive بحقول مستقلة ================= */
{
  const pc = device('pc'), phone = device('phone');
  const o1 = localChange(pc, d => { d.settings.dayStart = '03:00'; });
  const o2 = localChange(phone, d => { d.settings.dayEntryCheck = '23:00'; });
  ok('5 settings per-field ops', o1[0].f === 'settings.dayStart' && o2[0].f === 'settings.dayEntryCheck', [o1, o2]);
  receive(pc, o2); receive(phone, o1);
  eq('5 different fields merge', [pc.doc.settings, phone.doc.settings, pc.conflicts.length + phone.conflicts.length],
    [{ dayStart: '03:00', dayEntryCheck: '23:00' }, { dayStart: '03:00', dayEntryCheck: '23:00' }, 0]);
}
{
  const pc = device('pc'), phone = device('phone');
  const o1 = localChange(pc, d => { d.settings.dayStart = '03:00'; });
  const o2 = localChange(phone, d => { d.settings.dayStart = '04:00'; });
  receive(pc, o2); receive(phone, o1);
  eq('5b same field conflict', [pc.conflicts.length, pc.conflicts[0].f, pc.doc.settings.dayStart], [1, 'settings.dayStart', '03:00']);
  const c = pc.conflicts[0];
  const rop = resolve(pc, c, c.valA === '04:00' ? 'a' : 'b');
  receive(phone, [rop]);
  eq('5b resolved both 04:00', [pc.doc.settings.dayStart, phone.doc.settings.dayStart, phone.conflicts.length], ['04:00', '04:00', 0]);
}
{
  /* عملية settings كاملة من إصدار أقدم ضد حقل مستقل */
  const pc = device('pc');
  const o1 = localChange(pc, d => { d.settings.dayStart = '03:00'; });
  const oldWhole = [{ id: 'old-1', d: 'old', s: 1, t: 1, v: {}, op: 'set', e: 'doc', f: 'settings',
    o: { dayStart: '02:00', dayEntryCheck: '00:00' }, n: { dayStart: '02:00', dayEntryCheck: '23:00' } }];
  receive(pc, oldWhole);
  eq('5c old whole vs per-field conflict', [pc.conflicts.length, pc.conflicts[0] && pc.conflicts[0].f], [1, 'settings.dayStart']);
  const pc2 = device('pc');
  localChange(pc2, d => { d.settings.dayStart = '03:00'; });
  receive(pc2, [{ id: 'old-1', d: 'old', s: 1, t: 1, v: {}, op: 'set', e: 'doc', f: 'settings',
    o: { dayStart: '02:00', dayEntryCheck: '00:00' }, n: { dayStart: '03:00', dayEntryCheck: '23:00' } }]);
  eq('5c old whole agreeing field ok', pc2.conflicts.length, 0);
}
{
  const pc = device('pc'), phone = device('phone');
  const arch = y => ({ id: 'arch-' + y, year: y, end: y + '-12-31', ts: 1, accs: [{ id: 'A', name: 'مورد أ', kind: '', carried: 100, tx: [] }] });
  const o1 = localChange(pc, d => { d.archive.push(arch(2025)); });
  const o2 = localChange(phone, d => { d.archive.push(arch(2026)); });
  receive(pc, o2); receive(phone, o1);
  eq('5d archive different years merge', [pc.doc.archive.map(x => x.id).sort(), phone.doc.archive.map(x => x.id).sort(),
    pc.conflicts.length + phone.conflicts.length],
    [['arch-2025', 'arch-2026'], ['arch-2025', 'arch-2026'], 0]);
  const pc2 = device('pc'), phone2 = device('phone');
  const a1 = localChange(pc2, d => { const x = arch(2026); x.accs[0].carried = 100; d.archive.push(x); });
  const a2 = localChange(phone2, d => { const x = arch(2026); x.accs[0].carried = 200; d.archive.push(x); });
  receive(pc2, a2); receive(phone2, a1);
  eq('5d archive same year conflict', [pc2.conflicts.length, pc2.conflicts[0].e, pc2.doc.archive[0].accs[0].carried], [1, 'archive', 100]);
  const c = pc2.conflicts[0];
  const rop = resolve(pc2, c, c.valA.accs[0].carried === 200 ? 'a' : 'b');
  receive(phone2, [rop]);
  eq('5d archive resolved 200 both', [pc2.doc.archive[0].accs[0].carried, phone2.doc.archive[0].accs[0].carried,
    phone2.doc.archive.length, phone2.conflicts.length], [200, 200, 1, 0]);
}
{
  /* حد معروف: users لسه قيمة كاملة (دفعة لاحقة) */
  const pc = device('pc'), phone = device('phone');
  const o1 = localChange(pc, d => { d.users = { rev: 2, emps: [{ id: 'e1', user: 'a' }] }; });
  const o2 = localChange(phone, d => { d.users = { rev: 2, emps: [{ id: 'e2', user: 'b' }] }; });
  receive(pc, o2); receive(phone, o1);
  eq('5e users whole-value conflict (known limit)', [pc.conflicts.length, pc.conflicts[0].f], [1, 'users']);
}

/* ================= وصول القرار مع العمليتين في دفعة واحدة ================= */
{
  /* المحرر حلّ اختيار النقل قبل ما الناقل يشوف التعديل أصلًا */
  const { mover, editor, moveOps, editOps } = movePair();
  receive(editor, moveOps);
  const c = editor.conflicts[0];
  const rop = resolve(editor, c, c.valA === null ? 'a' : 'b');
  receive(mover, editOps.concat([rop]));
  eq('6 batch resolve keep-move not undone by edit', allTx(mover.doc).map(t => [t.acc, t.id, t.amount]), [['B', 't1m', 1000]]);
  eq('6 no leftover conflict', mover.conflicts.length, 0);
}
{
  const pc = device('pc'), phone = device('phone');
  const cOps = closeOpsFor(pc, '2026-12-21');
  const tOps = addTxOp(phone, 'A', { id: 'p1', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 400, note: '' });
  receive(phone, cOps);
  const rop = resolve(phone, phone.conflicts[0], 'close');
  receive(pc, tOps.concat([rop]));
  eq('6 batch resolve keep-close tx stays removed', [amountOf(pc.doc, 'p1'), pc.doc.dayCloses[0].status, pc.conflicts.length],
    [null, 'closed', 0]);
}
{
  /* حركتان في نفس اليوم المقفول: قرار إبقاء واحدة يفتح اليوم ويحسم التانية */
  const pc = device('pc'), phone = device('phone');
  const cOps = closeOpsFor(pc, '2026-12-21');
  const t1 = addTxOp(phone, 'A', { id: 'p1', ts: 5, type: 'pay', no: '', date: '2026-12-21', amount: 400, note: '' });
  const t2 = addTxOp(phone, 'B', { id: 'p2', ts: 6, type: 'pay', no: '', date: '2026-12-21', amount: 200, note: '' });
  receive(pc, t1.concat(t2)); receive(phone, cOps);
  eq('6 two close-tx conflicts', pc.conflicts.length, 2);
  const rop = resolve(pc, pc.conflicts[0], 'tx');
  eq('6 keep-tx clears sibling conflicts', [pc.conflicts.length, pc.doc.dayCloses[0].status,
    amountOf(pc.doc, 'p1'), amountOf(pc.doc, 'p2')], [0, 'open', 400, 200]);
  receive(phone, [rop]);
  eq('6 sibling cleared on other device', [phone.conflicts.length, phone.doc.dayCloses[0].status], [0, 'open']);
}
{
  /* سلة حساب كامل + حذف أرشيف ينتشر */
  const pc = device('pc'), phone = device('phone');
  const ops = localChange(pc, d => {
    const acc = d.accounts.splice(1, 1)[0];
    d.trash.push({ k: 'acc', ts: 42, acc });
    d.archive.push({ id: 'arch-2024', year: 2024, end: '2024-12-31', ts: 1, accs: [] });
  });
  ok('6 trash acc key', ops.some(o => o.e === 'trash' && o.r === 'acc:B'), ops);
  receive(phone, ops);
  eq('6 trash acc + archive synced', [phone.doc.trash.length, phone.doc.archive.length, phone.doc.accounts.length], [1, 1, 3]);
  const ops2 = localChange(pc, d => { d.archive = []; });
  receive(phone, ops2);
  eq('6 archive del propagated', phone.doc.archive.length, 0);
}

{
  /* تغيير نوع الحركة وتاريخها: متسلسل يطبق، ومتزامن لنوعين مختلفين تعارض قرار */
  const pc = device('pc'), phone = device('phone');
  const o1 = localChange(pc, d => { const t=d.accounts[0].tx[0]; t.type='pay'; t.date='2026-12-21'; t.up=10; });
  receive(phone, o1);
  eq('type change sequential applies', [phone.doc.accounts[0].tx[0].type, phone.doc.accounts[0].tx[0].date, phone.conflicts.length], ['pay','2026-12-21',0]);
  const pc2 = device('pc'), phone2 = device('phone');
  const aOps = localChange(pc2, d => { const t=d.accounts[0].tx[0]; t.type='pay'; t.date='2026-12-21'; t.up=10; });
  const bOps = localChange(phone2, d => { const t=d.accounts[0].tx[0]; t.type='ret'; t.date='2026-12-20'; t.up=11; });
  receive(pc2, bOps); receive(phone2, aOps);
  const typeConflicts = pc2.conflicts.filter(c => c.f === 'type');
  eq('type change concurrent conflict', [typeConflicts.length, phone2.conflicts.filter(c=>c.f==='type').length,
    typeConflicts[0] && [typeConflicts[0].valA,typeConflicts[0].valB].sort()], [1,1,['pay','ret']]);
  const rop = resolve(pc2, typeConflicts[0], 'a');
  receive(phone2, [rop]);
  eq('type conflict resolved both', [pc2.doc.accounts[0].tx[0].type, phone2.doc.accounts[0].tx[0].type,
    pc2.conflicts.filter(c=>c.f==='type').length, phone2.conflicts.filter(c=>c.f==='type').length],
    [pc2.doc.accounts[0].tx[0].type, pc2.doc.accounts[0].tx[0].type, 0, 0]);
}

console.log('sync-conflicts checks: ' + n + ' | passed: ' + (n - fails.length) + ' | failed: ' + fails.length);
fails.forEach(f => console.log('FAIL ' + f));
process.exit(fails.length ? 1 : 0);
