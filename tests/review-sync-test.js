#!/usr/bin/env node
'use strict';
/* مزامنة المراجعة بين جهازين + التصفير يمسحها — بيانات تجريبية فقط */
const fs = require('fs'), vm = require('vm');
const sandbox = { console, Date, JSON, Math, Object, Array, String, Number, isFinite, setTimeout, clearTimeout, Promise };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(__dirname + '/../ui/sync-ops.js', 'utf8'), sandbox);
const Ops = sandbox.PharmacyOps;
let n = 0; const fails = [];
function ok(name, c, extra) { n++; if (!c) fails.push(name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); }
const clone = o => JSON.parse(JSON.stringify(o));
function baseDoc() {
  return { accounts: [{ id: 's1', name: 'مورد تجريبي', term: 1, tx: [
      { id: 'i1', ts: 1, type: 'inv', no: '101', date: '2026-12-01', amount: 1000, note: '' }] }],
    trash: [], log: [], audit: [], dayCloses: [], archive: [], del: [], snooze: {}, picks: {},
    reviews: [], grace: 7, pname: 'صيدلية تجريبية',
    settings: { dayStart: '04:00', dayEntryCheck: '23:30' },
    workday: { day: '2026-12-28', startedAt: 1 } };
}
function device(name) {
  return { name, doc: baseDoc(), seq: 0, applied: {}, conflicts: [], resolutions: [], pending: [], localOps: [], aliases: {}, barrier: null };
}
function stamp(dev, raw) {
  return raw.map(o => { dev.seq++;
    return Object.assign({}, o, { id: dev.name + '-' + dev.seq, d: dev.name, s: dev.seq, t: 1000 + dev.seq, v: clone(dev.applied) }); });
}
function localChange(dev, mutator) {
  const prev = clone(dev.doc); mutator(dev.doc);
  const ops = stamp(dev, Ops.diff(prev, dev.doc));
  dev.localOps.push(...ops);
  const r = ops.filter(o => o.op === 'reset')[0];
  if (r) { r.p.d = dev.name; r.p.s = r.s;
    if (dev.doc.epoch) { dev.doc.epoch.d = dev.name; dev.doc.epoch.s = r.s; }
    dev.barrier = { d: r.d, s: r.s, v: clone(r.v), id: r.r };
    dev.conflicts = []; dev.resolutions = []; dev.pending = []; dev.aliases = {};
    dev.localOps = dev.localOps.filter(o => ops.indexOf(o) >= 0); }
  return ops;
}
function receive(dev, ops) {
  const pendingIds = {}; dev.pending.forEach(o => { pendingIds[o.d + '-' + o.s] = 1; });
  const res = Ops.applyOps(dev.doc, ops, clone(dev.applied), {
    conflicts: dev.conflicts, resolutions: dev.resolutions,
    localOps: dev.localOps, pendingIds, aliases: dev.aliases, barrier: dev.barrier });
  dev.doc = res.doc; dev.applied = res.applied; dev.conflicts = res.conflicts;
  dev.resolutions = res.resolutions; dev.pending = res.pending;
  if (res.reset) {
    const rop = ops.filter(o => o.op === 'reset' && o.d === res.reset.d && o.s === res.reset.s)[0];
    dev.barrier = { d: res.reset.d, s: res.reset.s, v: clone((rop && rop.v) || {}), id: res.reset.id };
    dev.aliases = {}; }
  return res;
}
const rev = { id: 'rv1', aid: 's1', date: '2026-12-01', balance: 1000, supplierBalance: 1000,
  diff: -200, diffKind: 'timing', reason: 'دفعة لسه ما ظهرتش', ts: 100, by: 'مدير', pending: { p9: ['2026-12-01', 'pay', 200, '', '', '', ''] }, tx: { i1: ['2026-12-01', 'inv', 1000, '101', '', '', ''] } };
const A = device('A'), B = device('B');
const opsAdd = localChange(A, d => { d.reviews = [clone(rev)]; });
ok('diff emits review add', opsAdd.some(o => o.e === 'review' && o.op === 'add'), opsAdd);
receive(B, opsAdd);
ok('device B receives review+pending', B.doc.reviews.length === 1 && B.doc.reviews[0].balance === 1000 && B.doc.reviews[0].pending.p9 && B.doc.reviews[0].diffKind === 'timing', B.doc.reviews);
/* B يتراجع، وA في نفس الوقت يضيف حركة قديمة قبل المراجعة */
const opsDel = localChange(B, d => { d.reviews = []; });
ok('diff emits review del', opsDel.some(o => o.e === 'review' && o.op === 'del'), opsDel);
const opsTx = localChange(A, d => { d.accounts[0].tx.push(
  { id: 'i0', ts: 2, type: 'inv', no: '99', date: '2026-11-30', amount: 50, note: '' }); });
receive(B, opsTx); receive(A, opsDel);
ok('undo + backdated tx merge on B', B.doc.reviews.length === 0 &&
  B.doc.accounts[0].tx.some(t => t.id === 'i0'), B.doc.reviews);
ok('review removed on A too', A.doc.reviews.length === 0, A.doc.reviews);
ok('no conflicts from review undo', A.conflicts.length === 0 && B.conflicts.length === 0,
  { a: A.conflicts, b: B.conflicts });
/* مراجعة جديدة ثم تصفير: تتمسح وما ترجعش من جهاز قديم */
const opsAdd2 = localChange(A, d => { d.reviews = [clone(rev)]; });
receive(B, opsAdd2);
ok('review back before reset', B.doc.reviews.length === 1);
const opsReset = localChange(A, d => {
  const wiped = Ops.wipeDoc(d, { id: 'reset-1', at: 5000 });
  Object.keys(d).forEach(k => delete d[k]); Object.assign(d, wiped); });
ok('wipe clears reviews on A', A.doc.reviews.length === 0, A.doc.reviews);
receive(B, opsReset);
ok('reset clears reviews on B', B.doc.reviews.length === 0, B.doc.reviews);
receive(B, opsAdd2);
ok('stale review does not return', B.doc.reviews.length === 0, B.doc.reviews);
console.log('review-sync: ' + n + ' checks, ' + fails.length + ' fail');
fails.forEach(f => console.log('FAIL ' + f));
process.exit(fails.length ? 1 : 0);
