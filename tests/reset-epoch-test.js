#!/usr/bin/env node
/* تصفير كل البيانات (منطقة الخطر): علامة epoch وعملية reset حاجز سببي.
   جهاز صفّر وجهاز قديم زامن بعده، والعكس، وانقطاع ورجوع، وشغل جديد بعد
   التصفير يتزامن. بيانات تجريبية بس، بلا نشر وبلا بيانات حقيقية. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const sandbox = { console, Date, JSON, Math, Object, Array, String, Number, isFinite, setTimeout, clearTimeout, Promise };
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
      { id: 'A', name: 'مورد أ', term: 2, phone: '0100', payRcpt: true, tx: [
        { id: 't1', ts: 1, type: 'open', no: '', date: '2026-12-01', amount: 5000, note: '' },
        { id: 't2', ts: 2, type: 'inv', no: '10', date: '2026-12-20', amount: 1000, note: '' }] },
      { id: 'O', name: 'مستلزمات', kind: 'oth', tx: [
        { id: 't3', ts: 3, type: 'pay', no: '', date: '2026-12-21', amount: 200, note: '' }] }
    ],
    trash: [{ id: 'x1', k: 'tx', ts: 5, aid: 'A', an: 'مورد أ', tx: { id: 't0', ts: 0, type: 'inv', no: '9', date: '2026-12-19', amount: 50, note: '' } }],
    log: [{ ts: 1, act: 'إضافة', acc: 'مورد أ', txt: '', u: 'مدير' }],
    audit: [{ id: 'au1', ts: 1, act: 'حذف حركة', u: 'مدير' }],
    dayCloses: [{ id: 'close-2026-12-20', day: '2026-12-20', status: 'closed', rev: 1 }],
    archive: [{ id: 'arch-2025', year: 2025, end: '2025-12-31', ts: 1, accs: [{ id: 'A', name: 'مورد أ', carried: 10, tx: [] }] }],
    del: ['gone1'], snooze: { A: 123 }, picks: { t2: { at: 1, row: { id: 't2' } } },
    grace: 7, pname: 'صيدلية تجريبية', settings: { dayStart: '02:00', dayEntryCheck: '00:00' },
    users: { rev: 3, emps: [{ id: 'e1', user: 'emp', name: 'موظف', salt: 's', hash: 'h', perms: { tx: 1 } }] }
  };
}
function device(name, doc) {
  return { name, doc: clone(doc || baseDoc()), seq: 0, applied: {}, conflicts: [], resolutions: [], pending: [], localOps: [], aliases: {}, barrier: null };
}
function stamp(dev, raw) {
  return raw.map(o => {
    dev.seq++;
    return Object.assign({}, o, { id: dev.name + '-' + dev.seq, d: dev.name, s: dev.seq, t: 1000 + dev.seq, v: clone(dev.applied) });
  });
}
function localChange(dev, mutator) {
  const prev = clone(dev.doc);
  mutator(dev.doc);
  const ops = stamp(dev, Ops.diff(prev, dev.doc));
  dev.localOps.push(...ops);
  const r = ops.filter(o => o.op === 'reset')[0];
  if (r) {
    r.p.d = dev.name; r.p.s = r.s;
    if (dev.doc.epoch) { dev.doc.epoch.d = dev.name; dev.doc.epoch.s = r.s; }
    dev.barrier = { d: r.d, s: r.s, v: clone(r.v), id: r.r };
    dev.conflicts = []; dev.resolutions = []; dev.pending = []; dev.aliases = {};
    dev.localOps = dev.localOps.filter(o => ops.indexOf(o) >= 0);
  }
  return ops;
}
function receive(dev, ops) {
  const pendingIds = {};
  dev.pending.forEach(o => { pendingIds[o.d + '-' + o.s] = 1; });
  const res = Ops.applyOps(dev.doc, ops, clone(dev.applied), {
    conflicts: dev.conflicts, resolutions: dev.resolutions,
    localOps: dev.localOps, pendingIds, aliases: dev.aliases, barrier: dev.barrier
  });
  dev.doc = res.doc; dev.applied = res.applied; dev.conflicts = res.conflicts;
  dev.resolutions = res.resolutions; dev.pending = res.pending;
  if (res.reset) {
    const rop = ops.filter(o => o.op === 'reset' && o.d === res.reset.d && o.s === res.reset.s)[0];
    dev.barrier = { d: res.reset.d, s: res.reset.s, v: clone((rop && rop.v) || {}), id: res.reset.id };
    dev.aliases = {};
  }
  return res;
}
function reset(dev, id) {
  return localChange(dev, doc => {
    const wiped = Ops.wipeDoc(doc, { id, at: 5000 });
    Object.keys(doc).forEach(k => delete doc[k]);
    Object.assign(doc, wiped);
  });
}
const txCount = doc => doc.accounts.reduce((s, a) => s + a.tx.length, 0);
const balance = doc => doc.accounts.reduce((s, a) => s + a.tx.reduce((x, t) =>
  x + (t.type === 'inv' || t.type === 'open' ? t.amount : -t.amount), 0), 0);
function wipedClean(name, doc) {
  eq(name + ' tx zero', txCount(doc), 0);
  eq(name + ' balance zero', balance(doc), 0);
  eq(name + ' logs empty', [doc.trash.length, doc.log.length, doc.audit.length,
    doc.dayCloses.length, doc.archive.length, doc.del.length,
    Object.keys(doc.snooze).length, Object.keys(doc.picks).length], [0, 0, 0, 0, 0, 0, 0, 0]);
  eq(name + ' accounts kept', doc.accounts.map(a => [a.id, a.name, a.kind || '', a.term || 0, !!a.payRcpt]),
    [['A', 'مورد أ', '', 2, true], ['O', 'مستلزمات', 'oth', 0, false]]);
  eq(name + ' settings/users kept', [doc.pname, doc.settings.dayStart, doc.users.rev, doc.users.emps.length],
    ['صيدلية تجريبية', '02:00', 3, 1]);
}

/* 1) diff التصفير عملية reset واحدة، والتطبيق يمسح كل حاجة ويبقي الحسابات */
{
  const pc = device('pc'), phone = device('phone');
  const ops = reset(pc, 'ep1');
  eq('1 one reset op', ops.map(o => o.op), ['reset']);
  wipedClean('1 pc', pc.doc);
  receive(phone, ops);
  wipedClean('1 phone', phone.doc);
  eq('1 epoch synced', phone.doc.epoch.id, 'ep1');
  eq('1 no conflicts', phone.conflicts.length, 0);
}

/* 2) جهاز قديم كان مقطوع: إضافة وتعديل وحذف وسجل قبل التصفير ما يرجعوش */
{
  const pc = device('pc'), phone = device('phone');
  const oldOps = localChange(phone, doc => {
    doc.accounts[0].tx.push({ id: 't9', ts: 9, type: 'inv', no: '99', date: '2026-12-22', amount: 777, note: '' });
    doc.accounts[0].tx[1].amount = 2000;
    doc.audit.push({ id: 'au9', ts: 9, act: 'إضافة', u: 'موظف' });
    doc.dayCloses.push({ id: 'close-2026-12-21', day: '2026-12-21', status: 'closed', rev: 1 });
  });
  const resetOps = reset(pc, 'ep2');
  receive(phone, resetOps);                 // القديم يستقبل التصفير: شغله المحلي يتمسح
  wipedClean('2 phone after reset', phone.doc);
  receive(pc, oldOps);                      // وعملياته القديمة توصل المصفّر: تترمي
  wipedClean('2 pc after old ops', pc.doc);
  eq('2 no conflicts pc', pc.conflicts.length, 0);
  eq('2 old ops marked applied', pc.applied.phone, oldOps[oldOps.length - 1].s);
}

/* 3) العكس: الموبايل يصفّر والكمبيوتر القديم يزامن بعده */
{
  const pc = device('pc'), phone = device('phone');
  const oldOps = localChange(pc, doc => {
    doc.accounts[1].tx.push({ id: 't8', ts: 8, type: 'inv', no: '', date: '2026-12-22', amount: 300, note: '' });
    doc.trash.push({ id: 'x9', k: 'tx', ts: 9, aid: 'A', tx: { id: 't7', type: 'inv', amount: 1, date: '2026-12-22' } });
  });
  const resetOps = reset(phone, 'ep3');
  receive(pc, resetOps);
  wipedClean('3 pc after reset', pc.doc);
  receive(phone, oldOps);
  wipedClean('3 phone after old ops', phone.doc);
}

/* 4) شغل جديد بعد التصفير يشتغل ويتزامن في الاتجاهين */
{
  const pc = device('pc'), phone = device('phone');
  receive(phone, reset(pc, 'ep4'));
  const add = localChange(phone, doc => {
    doc.accounts[0].tx.push({ id: 'n1', ts: 10, type: 'inv', no: '1', date: '2027-01-01', amount: 400, note: '' });
  });
  receive(pc, add);
  eq('4 new tx synced to pc', [txCount(pc.doc), balance(pc.doc)], [1, 400]);
  const pay = localChange(pc, doc => {
    doc.accounts[0].tx.push({ id: 'n2', ts: 11, type: 'pay', no: '', date: '2027-01-02', amount: 150, note: '' });
  });
  receive(phone, pay);
  eq('4 pay synced to phone', balance(phone.doc), 250);
  eq('4 logs stay empty', [pc.doc.log.length, phone.doc.audit.length], [0, 0]);
}

/* 5) قرار تعارض قديم وحذف قديم بعد التصفير ما يبعثوش حاجة */
{
  const pc = device('pc'), phone = device('phone');
  receive(phone, reset(pc, 'ep5'));
  const staleResolve = [{ id: 'phone-9', d: 'phone', s: 9, t: 9000, v: {}, op: 'resolve',
    cid: 'c:pc-1:phone-1', choice: 'b', value: 2000, kind: 'del-edit', e: 'tx', a: 'A', r: 't2', f: 'amount',
    snap: { id: 't2', type: 'inv', no: '10', date: '2026-12-20', amount: 2000, note: '' } }];
  receive(pc, staleResolve);
  wipedClean('5 pc after stale resolve', pc.doc);
}

/* 6) تصفير تاني بعد شغل جديد: الحقبة الأحدث تمسح اللي بعد الأولى */
{
  const pc = device('pc'), phone = device('phone');
  receive(phone, reset(pc, 'ep6a'));
  const add = localChange(phone, doc => {
    doc.accounts[0].tx.push({ id: 'n1', ts: 10, type: 'inv', no: '1', date: '2027-01-01', amount: 400, note: '' });
  });
  receive(pc, add);
  eq('6 before second reset', txCount(pc.doc), 1);
  const ops2 = reset(pc, 'ep6b');
  receive(phone, ops2);
  wipedClean('6 phone second reset', phone.doc);
  eq('6 epoch updated', phone.doc.epoch.id, 'ep6b');
  /* عملية الشغل اللي بعد التصفير الأول توصل متأخرة لجهاز شاف التاني */
  const late = device('late');
  receive(late, ops2.concat(add));
  eq('6 late old-epoch op discarded', txCount(late.doc), 0);
}

/* 7) تعديل إعدادات حساب قبل التصفير ما اتزامنش يعدي مع التصفير، وحركاته لا */
{
  const pc = device('pc'), phone = device('phone');
  const ops = localChange(pc, doc => {
    doc.accounts[0].phone = '0111';
    const wiped = Ops.wipeDoc(doc, { id: 'ep7', at: 5000 });
    Object.keys(doc).forEach(k => delete doc[k]);
    Object.assign(doc, wiped);
  });
  receive(phone, ops);
  eq('7 account setting kept', phone.doc.accounts[0].phone, '0111');
  eq('7 tx wiped', txCount(phone.doc), 0);
}

/* 8) محرك كامل على Drive وهمي: جهازين، انقطاع، تطهير آثار، مرآة قديمة */
async function engineTest() {
  const files = new Map(); let ver = 0;
  const drive = {
    async children() { return [...files.values()].filter(f => !f.trashed)
      .map(f => ({ name: f.name, id: f.id, version: String(f.version), modifiedTime: '' })); },
    async readById(id) { const f = [...files.values()].find(x => x.id === id); if (!f) throw new Error('404'); return f.text; },
    async write(name, text, o) {
      const f = [...files.values()].find(x => x.name === name && !x.trashed);
      if (!f) return { status: 404, item: null };
      if (o && o.ifMatch != null && String(f.version) !== String(o.ifMatch)) return { status: 412, item: null };
      f.text = text; f.version = ++ver;
      return { status: 200, item: { id: f.id, eTag: String(f.version) } };
    },
    async _create(name, text) {
      const f = { name, id: 'id-' + name + '-' + (++ver), version: ver, text, trashed: false };
      files.set(name + '#' + f.id, f);
      return { status: 200, item: { id: f.id, eTag: String(f.version) } };
    },
    async trash(id) { const f = [...files.values()].find(x => x.id === id); if (f) f.trashed = true; return true; },
    async recoveryCopy(name, text, device) {
      const n = name.replace(/\.json$/i, '') + '-recovery-test-' + device + '.json';
      return this._create(n, text).then(r => ({ name: n, id: r.item.id }));
    }
  };
  /* _create بنفس الاسم يعمل ملف تاني زي Drive؛ المحرك بيكتب بالاسم فبنوحّد */
  const origCreate = drive._create.bind(drive);
  drive._create = async (name, text) => {
    const old = [...files.values()].find(f => f.name === name && !f.trashed);
    if (old) { old.text = text; old.version = ++ver; return { status: 200, item: { id: old.id, eTag: String(old.version) } }; }
    return origCreate(name, text);
  };
  function mkEngine(name, holder) {
    const store = {};
    return Ops.create({
      drive, deviceId: name, dataName: 'ledger-data.json', pollMs: 0, pushDelay: 0,
      getDoc: () => holder.doc,
      applyDoc: doc => { holder.doc = clone(doc); return true; },
      canApply: () => true,
      mergeDoc: null,
      serialize: () => JSON.stringify(holder.doc),
      online: () => holder.online !== false,
      storeGet: k => (k in store ? store[k] : null),
      storeSet: (k, v) => { if (v == null) delete store[k]; else store[k] = v; },
      onStatus: () => {}
    });
  }
  const pcH = { doc: baseDoc() }, phH = { doc: baseDoc() };
  const pcE = mkEngine('pc', pcH), phE = mkEngine('phone', phH);
  pcE.setEnabled(true); phE.setEnabled(true);
  const settle=async e=>{for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,30));await e.runNow();}};
  await settle(pcE); await settle(phE); await settle(pcE);
  ok('8 initial mirror exists', [...files.values()].some(f => f.name === 'ledger-data.json' && !f.trashed));
  /* الموبايل يقطع ويضيف حركة، الكمبيوتر يصفّر ويزامن */
  phH.online = false;
  phH.doc.accounts[0].tx.push({ id: 'off1', ts: 20, type: 'inv', no: '77', date: '2026-12-22', amount: 999, note: '' });
  phE.touch();
  const wiped = Ops.wipeDoc(pcH.doc, { id: 'ep8', at: 6000 });
  pcH.doc = wiped;
  pcE.touch();
  await settle(pcE);
  wipedClean('8 pc reset', pcH.doc);
  const mirror = [...files.values()].find(f => f.name === 'ledger-data.json' && !f.trashed);
  const mirrorDoc = JSON.parse(mirror.text);
  eq('8 mirror wiped', [txCount(mirrorDoc), mirrorDoc.epoch.id, mirrorDoc.log.length], [0, 'ep8', 0]);
  ok('8 no recovery trace of old data', ![...files.values()].some(f =>
    !f.trashed && /-recovery-/.test(f.name) && f.text.indexOf('off1') >= 0));
  /* الموبايل يرجع: يتصفّر، وحركته اللي في الطابور ما ترجعش عند الكمبيوتر */
  phH.online = true;
  await settle(phE);
  wipedClean('8 phone after reconnect', phH.doc);
  await settle(pcE);
  wipedClean('8 pc after phone reconnect', pcH.doc);
  /* شغل جديد بعد التصفير يتزامن */
  phH.doc.accounts[0].tx.push({ id: 'new1', ts: 21, type: 'inv', no: '1', date: '2027-01-01', amount: 400, note: '' });
  phE.touch();
  await settle(phE); await settle(pcE);
  eq('8 new tx synced', [txCount(pcH.doc), balance(pcH.doc)], [1, 400]);
  /* آثار ما قبل التصفير على Drive اتطهرت: لقطات وأساس قديمة في السلة،
     وسجل الكمبيوتر ما فيهوش حركات قديمة */
  const live = [...files.values()].filter(f => !f.trashed);
  ok('8 old snap/base purged or post-reset', live.filter(f => /^(snap|base)-/.test(f.name))
    .every(f => f.text.indexOf('t2') < 0 || f.text.indexOf('ep8') >= 0),
    live.filter(f => /^(snap|base)-/.test(f.name)).map(f => f.name));
  /* تقفيل يوم على جهاز يقدّم يوم الشغل اليدوي عند الجهاز التاني */
  pcH.doc.workday = { day: '2027-01-02', startedAt: 123 };
  pcH.doc.dayCloses = [{ id: 'close-2027-01-01', day: '2027-01-01', status: 'closed', rev: 1 }];
  pcE.touch();
  await settle(pcE); await settle(phE);
  eq('8 workday close synced', [phH.doc.workday && phH.doc.workday.day,
    (phH.doc.dayCloses || []).length], ['2027-01-02', 1]);
  const pcLog = live.find(f => f.name === 'ops-pc.json');
  ok('8 pc ops log has reset, no old tx payload', !!pcLog &&
    pcLog.text.indexOf('"reset"') >= 0 && pcLog.text.indexOf('"t2"') < 0);
}

engineTest().then(() => {
  console.log('RESET-EPOCH', fails.length ? fails.length + ' FAIL' : 'ALL PASS', '(' + n + ' checks)');
  fails.forEach(f => console.log('FAIL', f));
  process.exit(fails.length ? 1 : 0);
}).catch(e => { console.log('RESET-EPOCH ERROR', e && e.stack || e); process.exit(1); });
