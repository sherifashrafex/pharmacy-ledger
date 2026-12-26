/* أداة نقل البيانات من القديم — قراءة بس، ما بتلمسش المصدر.
   قرار شريف 2026-12-21: نفس كلمات السر زي ما هي، فهاشات الموظفين المشفرة
   (salt/hash) بتتنقل حرفيًا من غير عرضها أو طباعتها في أي تقرير.
   كلمة سر المدير ما بتسافرش في ملف البيانات أصلًا (قاعدة البرنامج). */
(function (root) {
  var A = (typeof module !== 'undefined' && module.exports)
    ? require('../core/accounts/accounts.js') : root.PharmacyAccounts;
  var Dates = (typeof module !== 'undefined' && module.exports)
    ? require('../core/dates/dates.js') : root.PharmacyDates;

  function stats(accounts, today) {
    var byType = { inv: 0, ret: 0, pay: 0, open: 0 }, balances = {}, arrears = 0, debt = 0;
    accounts.forEach(function (a) {
      var b = A.totals(a, today).b;
      balances[a.id] = b;
      if (a.kind !== 'oth') { debt += b; arrears += A.aging(a, today).arrears; }
      (a.tx || []).forEach(function (t) { if (byType[t.type] != null) byType[t.type]++; });
    });
    return {
      suppliers: accounts.filter(function (a) { return a.kind !== 'oth'; }).length,
      others: accounts.filter(function (a) { return a.kind === 'oth'; }).length,
      txByType: byType,
      txTotal: byType.inv + byType.ret + byType.pay + byType.open,
      balances: balances, totalDebt: A.r2(debt), totalArrears: A.r2(arrears)
    };
  }
  function cleanTx(t, dropped) {
    if (!t || !({ inv: 1, ret: 1, pay: 1, open: 1 })[t.type] || !isFinite(parseFloat(t.amount)) || !Dates.okDate(t.date)) {
      dropped.push(t && t.id ? String(t.id) : '(حركة من غير معرّف)');
      return null;
    }
    var o = { id: String(t.id), ts: +t.ts || 0, type: t.type, no: String(t.no || ''),
      date: t.date, amount: A.r2(parseFloat(t.amount)), note: String(t.note || '') };
    if (t.dateReview === true) o.dateReview = true;
    if (t.type === 'pay' && (t.pm === 'chq' || t.pm === 'trf')) o.pm = t.pm;
    if (t.pm === 'chq' && Dates.okDate(t.chq)) o.chq = t.chq;
    if (t.type === 'pay' && t.rcpt != null && String(t.rcpt).trim()) o.rcpt = String(t.rcpt).trim();
    return o;
  }
  function migrateLegacy(legacy, today) {
    today = today || Dates.ymd(new Date());
    var dropped = [];
    var before = stats(legacy.accounts || [], today);
    var accounts = (legacy.accounts || []).map(function (a) {
      var o = { id: String(a.id), name: String(a.name || 'بدون اسم'), tx: [] };
      if (a.kind === 'oth') o.kind = 'oth';
      ['phone', 'rep', 'memo'].forEach(function (k) { if (a[k]) o[k] = String(a[k]); });
      if (o.kind !== 'oth') {
        if (a.tu === 'd') { o.tu = 'd'; o.term = Math.min(365, Math.max(1, parseInt(a.term, 10) || 1)); }
        else if (parseInt(a.term, 10) > 1) o.term = Math.min(52, parseInt(a.term, 10));
        if (a.invToday === true) o.invToday = true;
      }
      if (a.payRcpt === true) o.payRcpt = true;
      (a.tx || []).forEach(function (t) { var c = cleanTx(t, dropped); if (c) o.tx.push(c); });
      return o;
    });
    var lu = legacy.users || legacy.auth || {};
    var emps = (lu.emps || legacy.emps || []).map(function (e) {
      var o = { id: String(e.id || e.user || ''), user: String(e.user || ''),
        name: String(e.name || e.user || ''), role: 'emp',
        perms: Object.assign({}, e.perms || {}) };
      if (typeof e.salt === 'string' && e.salt && typeof e.hash === 'string' && e.hash) {
        o.salt = e.salt; o.hash = e.hash;
      }
      return o;
    });
    var data = {
      version: '1.0.0', migratedFrom: 'legacy',
      pname: legacy.pname || '', grace: typeof legacy.grace === 'number' ? legacy.grace : 7,
      accounts: accounts, sel: null,
      users: { rev: +lu.rev || Date.now(), mname: lu.mname || 'مدير الحسابات',
        pwRev: +lu.pwRev || 0, emps: emps },
      trash: Array.isArray(legacy.trash) ? legacy.trash : [],
      del: Array.isArray(legacy.del) ? legacy.del : [],
      log: Array.isArray(legacy.log) ? legacy.log : [],
      archive: Array.isArray(legacy.archive) ? legacy.archive : [],
      snooze: (legacy.snooze && typeof legacy.snooze === 'object' && !Array.isArray(legacy.snooze))
        ? legacy.snooze : {}
    };
    if (typeof legacy.logo === 'string' && legacy.logo.indexOf('data:image/') === 0)
      data.logo = legacy.logo;
    var after = stats(accounts, today);
    var diffs = [];
    ['suppliers', 'others', 'txTotal', 'totalDebt', 'totalArrears'].forEach(function (k) {
      if (before[k] !== after[k]) diffs.push(k + ': قبل ' + before[k] + ' بعد ' + after[k]);
    });
    Object.keys(before.balances).forEach(function (id) {
      if (before.balances[id] !== after.balances[id])
        diffs.push('رصيد ' + id + ': قبل ' + before.balances[id] + ' بعد ' + after.balances[id]);
    });
    if (dropped.length) diffs.push('حركات اترفضت لبيانات ناقصة: ' + dropped.join('، '));
    return { data: data, report: { before: before, after: after, diffs: diffs,
      droppedTx: dropped, employees: emps.length, ok: diffs.length === 0 } };
  }
  /* بيانات تجريبية بصيغة القديم — للتجربة بس، مش بيانات حقيقية */
  function demoLegacy(today) {
    var d = function (off) { return Dates.addDays(today, -off); };
    return {
      pname: 'صيدلية تجريبية', grace: 7,
      auth: { mname: 'شريف', emps: [
        { id: 'emp1', user: 'ahmed', name: 'أحمد محمود', salt: 'demo', hash: 'demo-hash', perms: { tx: 1 } },
        { id: 'emp2', user: 'sara', name: 'سارة خالد', salt: 'demo', hash: 'demo-hash', perms: {} }
      ] },
      accounts: [
        { id: 's1', name: 'شركة النيل للأدوية', term: 2, tx: [
          { id: 'a1', ts: 1, type: 'open', no: '', date: d(60), amount: 50000, note: '' },
          { id: 'a2', ts: 2, type: 'inv', no: '101', date: d(40), amount: 184250, note: '' },
          { id: 'a3', ts: 3, type: 'pay', no: '', date: d(5), amount: 50000, note: 'تحويل', pm: 'trf' },
          { id: 'a4', ts: 4, type: 'ret', no: '55', date: d(3), amount: 4320, note: '' },
          { id: 'a5', ts: 5, type: 'inv', no: '102', date: d(1), amount: 18450, note: '' } ] },
        { id: 's2', name: 'المتحدة للتوريدات الطبية', term: 4, tx: [
          { id: 'b1', ts: 1, type: 'inv', no: '77', date: d(35), amount: 96480, note: '' },
          { id: 'b2', ts: 2, type: 'pay', no: '', date: d(0), amount: 25000, note: '' } ] },
        { id: 's3', name: 'ابن سينا فارما', invToday: true, tx: [
          { id: 'c1', ts: 1, type: 'inv', no: '9', date: d(10), amount: 38610, note: '' } ] },
        { id: 'o1', name: 'حساب آخر تجريبي', kind: 'oth', tx: [
          { id: 'e1', ts: 1, type: 'inv', no: '', date: d(2), amount: 1200, note: '' } ] }
      ]
    };
  }
  var api = { migrateLegacy: migrateLegacy, demoLegacy: demoLegacy, stats: stats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacyMigrate = api;
})(typeof window !== 'undefined' ? window : globalThis);
