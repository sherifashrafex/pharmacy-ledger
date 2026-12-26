/* منطق الحسابات النقي — أرصدة، متأخرات، نقل حركة، تنبيهات. نفس سلوك القديم،
   وهو نفس المنطق اللي الواجهة المبنية بتستخدمه (بيتبني قبل ui/app-core.js).
   مدة السماح grace محفوظة في البيانات لكن حساب المتأخرات لا يضيفها لآخر يوم
   سداد: الفاتورة متأخرة من اليوم اللي بعد آخر سداد (قرار شريف 2026-12-21). */
(function (root) {
  var Dates = (typeof module !== 'undefined' && module.exports)
    ? require('../dates/dates.js') : root.PharmacyDates;
  var Perms = (typeof module !== 'undefined' && module.exports)
    ? require('../../users/permissions.js') : root.PharmacyPermissions;

  function r2(x) { x = Number(x); if (!isFinite(x)) return x; var a = Math.abs(x), t = String(a);
    var r = t.indexOf('e') > -1 ? Math.round(a * 100) / 100 : +(Math.round(t + 'e2') + 'e-2');
    return x < 0 ? -r : r; }
  function posted(account, cutoff) { return Dates.posted(account, cutoff); }
  function totals(account, cutoff) {
    var o = { inv: 0, ret: 0, pay: 0, op: 0 };
    posted(account, cutoff).forEach(function (t) {
      if (t.type === 'open') { o.op += t.amount; if (t.amount >= 0) o.inv += t.amount; else o.pay -= t.amount; }
      else o[t.type] += t.amount;
    });
    o.inv = r2(o.inv); o.ret = r2(o.ret); o.pay = r2(o.pay); o.op = r2(o.op);
    o.b = r2(o.inv - o.ret - o.pay);
    return o;
  }
  function termU(a) { return a && a.tu === 'd' ? 'd' : 'w'; }
  function termN(a) { var n = parseInt(a && a.term, 10); return n >= 1 ? n : 1; }

  /* المتأخرات: الرصيد السابق الموجب متأخر دايمًا، والدفع/المرتجع يغطي الأقدم فالأقدم.
     أسبوعي: أسبوع جمعة-خميس وآخر سداد بعد term أسابيع من بداية الأسبوع.
     يومي: آخر سداد = تاريخ الفاتورة + term يوم. */
  function aging(account, today) {
    if (account.kind === 'oth') return { weeks: [], arrears: 0, current: 0, advance: 0 };
    var inv = [], cr = [], C = 0;
    posted(account, today).forEach(function (t) {
      if (t.type === 'inv' || (t.type === 'open' && t.amount > 0)) inv.push(t);
      else if (t.type === 'ret' || t.type === 'pay') cr.push({ d: t.date, v: t.amount });
      else if (t.type === 'open' && t.amount < 0) cr.push({ d: '0', v: -t.amount });
    });
    inv.sort(function (x, y) {
      var ox = x.type === 'open' ? 0 : 1, oy = y.type === 'open' ? 0 : 1;
      if (ox !== oy) return ox - oy;
      return x.date < y.date ? -1 : x.date > y.date ? 1 : (x.ts || 0) - (y.ts || 0);
    });
    cr.forEach(function (c) { C += c.v; }); C = r2(C);
    cr.sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; });
    var cum = [0]; cr.forEach(function (c, i) { cum.push(cum[i] + c.v); });
    function upTo(d) { var lo = 0, hi = cr.length;
      while (lo < hi) { var m = (lo + hi) >> 1; if (cr[m].d <= d) lo = m + 1; else hi = m; }
      return cum[lo]; }
    var byDay = termU(account) === 'd', W = {}, keys = [], credit = C;
    function left(x, c) { return Math.max(x - c, 0); }
    inv.forEach(function (t) {
      var cov = Math.min(t.amount, Math.max(credit, 0)); credit = r2(credit - cov);
      var isOp = t.type === 'open', k = isOp ? '0open' : (byDay ? t.date : Dates.weekStart(t.date)), w = W[k];
      if (!w) {
        w = W[k] = { start: isOp ? '' : k,
          due: isOp ? '' : (byDay ? Dates.addDays(k, termN(account)) : Dates.addDays(k, 7 * termN(account))),
          open: isOp, unit: byDay ? 'd' : 'w', rows: [], tot: 0 };
        keys.push(k);
      }
      w.rows.push({ t: t, cov: cov, rem: Math.round((t.amount - cov) * 100) / 100 });
      w.tot += t.amount;
    });
    keys.sort();
    var ci = 0, ar = 0, cur = 0;
    var weeks = keys.map(function (k) {
      var w = W[k], pv = ci; w.tot = r2(w.tot); ci = r2(ci + w.tot);
      w.rem = Math.round((left(ci, C) - left(pv, C)) * 100) / 100;
      var late = w.open || w.due < today, Cs = C;
      if (!w.open && late) Cs = upTo(w.due);
      w.close = (w.open || !late) ? null : Math.round((left(ci, Cs) - left(pv, Cs)) * 100) / 100;
      w.pay = 0; if (!w.open) w.pay = r2(upTo(w.due) - upTo(w.start));
      w.st = w.rem <= 0 ? 'paid' : (late ? 'late' : 'cur');
      w.days = (w.st === 'late' && !w.open) ? Math.floor((Dates.pd(today) - Dates.pd(w.due)) / 86400000) : 0;
      if (w.st === 'late') ar += w.rem; else if (w.st === 'cur') cur += w.rem;
      return w;
    });
    return { weeks: weeks, arrears: r2(ar), current: r2(cur), advance: r2(Math.max(credit, 0)) };
  }

  function duplicateNumber(account, type, no, excludeId) {
    /* الرقم للفواتير بس: خانة رقم الدفع والمرتجع اتشالت، فلا تنبيه تكرار
       عليهم ولا على أرقامهم القديمة المحفوظة في البيانات. */
    if (!no || type !== 'inv') return null;
    return (account.tx || []).find(function (t) {
      return t.type === type && String(t.no) === String(no) && t.id !== excludeId;
    }) || null;
  }
  /* دفع/مرتجع أكبر من المستحق: الرصيد يبقى لصالحك بالفرق.
     opts.balance: رصيد مرجعي بديل (الواجهة بتخصم الحركة المعدّلة وتقارن بصفر)،
     وopts.tolerance: هامش قبل التنبيه (الواجهة 0.005 زي ما كانت). */
  function overpayWarning(account, type, amount, today, opts) {
    if (type !== 'pay' && type !== 'ret') return null;
    opts = opts || {};
    var b = opts.balance != null ? opts.balance : totals(account, today).b, diff = r2(amount - b);
    return diff > (opts.tolerance || 0) ? { diff: diff, balanceAfter: r2(b - amount) } : null;
  }
  var seq = 0;
  /* نقل حركة لمورد تاني: نفس التاريخ والمبلغ والرقم والملاحظة، معرّف جديد،
     وعلامة حذف للقديمة عشان المزامنة ما ترجعهاش. يرجع undo للتراجع الفوري.
     movedFrom/movedFromAcc هوية الأصل الثابتة: بيها المزامنة تعرف إن النسخة
     الجديدة هي نفس الحركة المنقولة، فتعديل الأصل على جهاز تاني ما يضاعفهاش. */
  function moveTx(accounts, fromId, toId, txId, user, opts) {
    opts = opts || {};
    if (!Perms.canMove(user)) return { ok: false, reason: 'permission' };
    var from = accounts.find(function (a) { return a.id === fromId; });
    var to = accounts.find(function (a) { return a.id === toId; });
    if (!from || !to || from === to) return { ok: false, reason: 'account' };
    var i = from.tx.findIndex(function (t) { return t.id === txId; });
    if (i < 0 || from.tx[i].type === 'open') return { ok: false, reason: 'tx' };
    var old = from.tx[i];
    var moved = Object.assign({}, old, { id: opts.id || ('mv' + Date.now().toString(36) + (++seq)),
      movedFrom: old.id, movedFromAcc: fromId });
    if (opts.up) moved.up = opts.up;
    from.tx.splice(i, 1); to.tx.push(moved);
    var dup = duplicateNumber(to, moved.type, moved.no, moved.id);
    return { ok: true, moved: moved, tombstone: old.id, duplicateInTarget: !!dup,
      /* التراجع بيرجع الحركة لآخر حركات حسابها الأصلي زي البرنامج، ومن غير تكرار */
      undo: function () {
        var j = to.tx.findIndex(function (t) { return t.id === moved.id; });
        if (j >= 0) to.tx.splice(j, 1);
        if (!from.tx.some(function (t) { return t.id === old.id; })) from.tx.push(old);
        return old;
      } };
  }
  /* تحويل حساب آخر لمورد والعكس — بتحذير لأن المتأخرات ومدة السداد يتغيروا */
  function convertKind(account, kind) {
    var warn = kind === 'oth'
      ? 'هيبقى حساب آخر: من غير متأخرات ولا مدة سداد'
      : 'هيبقى مورد: هتتحسب له متأخرات ومدة سداد';
    if (kind === 'oth') { account.kind = 'oth'; delete account.term; delete account.tu; delete account.invToday; }
    else delete account.kind;
    return { account: account, warning: warn };
  }
  /* بحث عام زي الواجهة: اسم الحساب، أو رقم الحركة وملاحظتها (جزء من النص)،
     والرصيد السابق بره البحث. النتيجة بنفس ترتيب الحسابات وحركاتها. */
  function search(accounts, q) {
    q = String(q || '').trim().toLowerCase(); if (!q) return [];
    var out = [];
    accounts.forEach(function (a) {
      if (a.name.toLowerCase().indexOf(q) > -1) out.push({ account: a, tx: null });
      (a.tx || []).forEach(function (t) {
        if (t.type === 'open') return;
        var noTxt = (t.type === 'inv' || t.type === 'ret') ? (t.no || '') : (t.type === 'pay' ? (t.rcpt || '') : '');
        if ((noTxt + ' ' + (t.note || '')).toLowerCase().indexOf(q) > -1) out.push({ account: a, tx: t });
      });
    });
    return out;
  }
  var api = { r2: r2, posted: posted, totals: totals, termU: termU, termN: termN, aging: aging,
    duplicateNumber: duplicateNumber, overpayWarning: overpayWarning, moveTx: moveTx,
    convertKind: convertKind, search: search };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacyAccounts = api;
})(typeof window !== 'undefined' ? window : globalThis);
