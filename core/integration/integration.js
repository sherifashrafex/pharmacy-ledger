/* منطق تكامل 1.2.0 النقي: تقفيل اليوم، سجل تدقيق، توقع دفعات، فحص صحة،
   ومقارنة إصدارات. بلا واجهة وبلا إصلاح تلقائي.
   القرارات (2026-12-21): التقفيل يقفل حركات يوم الشغل وإعادة الفتح للمدير
   بسبب مكتوب، فحص الصحة تنبيه لا منع إلا لمشاكل مزامنة/بنية عند التقفيل،
   ولا مرفقات. حقل alloc القديم يفضل محفوظًا في البيانات للتوافق، لكنه
   متجاهل في الحساب والعرض وفحص الصحة بعد إلغاء توزيع الدفع والمرتجع. */
(function (root) {
  var Dates = (typeof module !== 'undefined' && module.exports)
    ? require('../dates/dates.js') : root.PharmacyDates;
  var Accounts = (typeof module !== 'undefined' && module.exports)
    ? require('../accounts/accounts.js') : root.PharmacyAccounts;

  var HISTORY_CAP = 50;
  var AUDIT_CAP = 10000;
  var EPS = 0.005;

  function r2(x) { return Accounts && Accounts.r2 ? Accounts.r2(x) : Math.round(Number(x) * 100) / 100; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function str(v) { return v == null ? '' : String(v); }
  function timeVal(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'string' && v.trim()) {
      var n = Number(v);
      if (isFinite(n)) return n;
      var p = Date.parse(v);
      return isFinite(p) ? p : 0;
    }
    return 0;
  }
  function clone(v, seen) {
    if (!v || typeof v !== 'object') return v;
    seen = seen || [];
    if (seen.indexOf(v) > -1) return null;
    seen.push(v);
    var out = Array.isArray(v) ? [] : {};
    Object.keys(v).forEach(function (k) { out[k] = clone(v[k], seen); });
    seen.pop();
    return out;
  }
  var SECRET_KEY = /(password|passwd|hash|salt|token|secret)/i;
  /* نسخة عميقة من غير أي مفتاح سرّي في أي عمق؛ الدورات تُستبدل بعلامة. */
  function sanitize(v, seen) {
    if (!v || typeof v !== 'object') return v;
    seen = seen || [];
    if (seen.indexOf(v) > -1) return '[circular]';
    seen.push(v);
    var out = Array.isArray(v) ? [] : {};
    Object.keys(v).forEach(function (k) {
      if (!Array.isArray(v) && SECRET_KEY.test(k)) return;
      out[k] = sanitize(v[k], seen);
    });
    seen.pop();
    return out;
  }

  /* ---------- يوم الشغل والتقفيل ---------- */

  /* يوم الشغل الذي تنتمي له الحركة، بنفس منطق الكروت وحركة يوم:
     للموردين فاتورة عادية date+1، مستثناة invToday في date، مرتجع date+1 حتى
     للمستثناة، دفع date. موردين أخرى كل حركتها في date. الرصيد السابق
     والمحتاج مراجعة وغير الصالح بلا يوم. */
  function txWorkday(account, tx) {
    if (!isObj(tx) || tx.dateReview || !Dates.okDate(tx.date)) return null;
    if (tx.type !== 'inv' && tx.type !== 'ret' && tx.type !== 'pay') return null;
    if ((account && account.kind === 'oth') || tx.type === 'pay') return tx.date;
    if (tx.type === 'inv') return account && account.invToday ? tx.date : Dates.addDays(tx.date, 1);
    return Dates.addDays(tx.date, 1);
  }
  function closeList(db) { return db && Array.isArray(db.dayCloses) ? db.dayCloses : []; }
  function revOf(rec) { var n = Number(rec && rec.rev); return isFinite(n) ? n : 0; }
  /* عند تكرار سجل اليوم (بيانات قديمة/دمج) الأعلى rev، وعند التعادل المقفول. */
  function betterClose(x, y) {
    if (!x) return y;
    if (revOf(y) !== revOf(x)) return revOf(y) > revOf(x) ? y : x;
    if ((y.status === 'closed') !== (x.status === 'closed')) return y.status === 'closed' ? y : x;
    var tx = Math.max(timeVal(x.closedAt), timeVal(x.reopenedAt));
    var ty = Math.max(timeVal(y.closedAt), timeVal(y.reopenedAt));
    return ty > tx ? y : x;
  }
  function closeRecord(db, day) {
    if (!Dates.okDate(day)) return null;
    var best = null;
    closeList(db).forEach(function (rec) {
      if (isObj(rec) && rec.day === day) best = betterClose(best, rec);
    });
    return best;
  }
  function isClosed(db, day) {
    var rec = closeRecord(db, day);
    return !!rec && rec.status === 'closed';
  }
  function closedDays(db) {
    var seen = {}, out = [];
    closeList(db).forEach(function (rec) {
      if (isObj(rec) && Dates.okDate(rec.day) && !seen[rec.day] && isClosed(db, rec.day)) {
        seen[rec.day] = 1; out.push(rec.day);
      }
    });
    return out.sort();
  }
  /* منع إضافة/تعديل/حذف/نقل حركة يومها مقفول. النقل يفحص القديمة والجديدة
     كل واحدة لوحدها من المستدعي. بلا يوم (رصيد سابق/مراجعة) مسموح هنا،
     وصلاحيات المستخدم مسؤولية الواجهة. */
  function canMutateTx(db, account, txOrDraft) {
    var day = txWorkday(account, txOrDraft);
    if (day && isClosed(db, day)) return { ok: false, day: day, reason: 'closed' };
    return { ok: true, day: day, reason: '' };
  }
  function pushHistory(rec, ev) {
    if (!Array.isArray(rec.history)) rec.history = [];
    rec.history.push(ev);
    if (rec.history.length > HISTORY_CAP) rec.history = rec.history.slice(-HISTORY_CAP);
  }
  function ensureList(db, key) {
    if (!isObj(db)) return null;
    if (db[key] == null) db[key] = [];
    return Array.isArray(db[key]) ? db[key] : null;
  }
  /* تقفيل يوم: سجل واحد لكل يوم. المقفول أصلًا يرجع كما هو من غير أي تغيير،
     والمفتوح بعد إعادة فتح يُعاد تقفيله بـrev أعلى مع بقاء تاريخه. */
  function closeDay(db, day, meta) {
    if (!Dates.okDate(day)) return null;
    var list = ensureList(db, 'dayCloses');
    if (!list) return null;
    meta = meta || {};
    var existing = closeRecord(db, day);
    if (existing && existing.status === 'closed') return existing;
    var ts = meta.ts != null ? meta.ts : Date.now();
    var by = str(meta.by);
    if (existing) {
      /* إزالة مكررات نفس اليوم الأقدم حتى لا يبقى سجلان متناقضان */
      for (var i = list.length - 1; i >= 0; i--) {
        if (isObj(list[i]) && list[i].day === day && list[i] !== existing) list.splice(i, 1);
      }
      existing.id = 'close-' + day;
      existing.status = 'closed';
      existing.rev = revOf(existing) + 1;
      existing.closedAt = ts;
      existing.closedBy = by;
      if (meta.summary != null) existing.summary = clone(meta.summary);
      else delete existing.summary;
      delete existing.reopenedAt; delete existing.reopenedBy; delete existing.reopenReason;
      pushHistory(existing, { act: 'close', at: ts, by: by, summary: meta.summary != null ? clone(meta.summary) : undefined });
      return existing;
    }
    var rec = { id: 'close-' + day, day: day, status: 'closed', rev: 1, closedAt: ts, closedBy: by };
    if (meta.summary != null) rec.summary = clone(meta.summary);
    pushHistory(rec, { act: 'close', at: ts, by: by, summary: meta.summary != null ? clone(meta.summary) : undefined });
    list.push(rec);
    return rec;
  }
  /* إعادة الفتح للمدير فقط وبسبب مكتوب، وكل إعادة فتح تدخل تاريخ السجل. */
  function reopenDay(db, day, meta) {
    meta = meta || {};
    if (!Dates.okDate(day)) return { ok: false, record: null, reason: 'invalid-day' };
    var rec = closeRecord(db, day);
    if (!rec || rec.status !== 'closed') return { ok: false, record: rec, reason: 'not-closed' };
    if (meta.manager !== true) return { ok: false, record: rec, reason: 'manager-required' };
    var reason = str(meta.reason).trim();
    if (!reason) return { ok: false, record: rec, reason: 'reason-required' };
    var ts = meta.ts != null ? meta.ts : Date.now();
    var by = str(meta.by);
    rec.status = 'open';
    rec.rev = revOf(rec) + 1;
    rec.reopenedAt = ts;
    rec.reopenedBy = by;
    rec.reopenReason = reason;
    pushHistory(rec, { act: 'reopen', at: ts, by: by, reason: reason });
    return { ok: true, record: rec, reason: '' };
  }
  function historyUnion(x, y) {
    var seen = {}, out = [];
    [x, y].forEach(function (rec) {
      (rec && Array.isArray(rec.history) ? rec.history : []).forEach(function (ev) {
        var k = JSON.stringify(ev);
        if (!seen[k]) { seen[k] = 1; out.push(clone(ev)); }
      });
    });
    out.sort(function (p, q) {
      return timeVal(p && p.at) - timeVal(q && q.at) ||
        str(p && p.act).localeCompare(str(q && q.act));
    });
    return out.slice(-HISTORY_CAP);
  }
  /* دمج سجلات تقفيل جهازين: اتحاد باليوم، الأعلى rev يكسب، وعند التعادل
     المقفول يكسب حفاظًا على القفل، والتاريخ اتحاد. المدخلات لا تُعدَّل. */
  function mergeDayCloses(a, b) {
    var byKey = {};
    [a, b].forEach(function (list) {
      (Array.isArray(list) ? list : []).forEach(function (rec) {
        if (!isObj(rec)) return;
        var key = Dates.okDate(rec.day) ? rec.day : (rec.id ? 'id:' + rec.id : '');
        if (!key) return;
        if (!byKey[key]) { byKey[key] = clone(rec); return; }
        var winner = betterClose(byKey[key], rec);
        var merged = clone(winner);
        var hist = historyUnion(byKey[key], rec);
        if (hist.length) merged.history = hist; else delete merged.history;
        byKey[key] = merged;
      });
    });
    var out = Object.keys(byKey).map(function (k) {
      var rec = byKey[k];
      if (Dates.okDate(rec.day)) rec.id = 'close-' + rec.day;
      return rec;
    });
    out.sort(function (x, y) {
      return str(x.day).localeCompare(str(y.day)) || str(x.id).localeCompare(str(y.id));
    });
    return out;
  }

  /* ---------- سجل التدقيق ---------- */

  var seq = 0;
  function newAuditId() { return 'au' + Date.now().toString(36) + (++seq).toString(36); }
  /* سجل تدقيق آمن: من/متى/عملية/حساب/حركة/قبل/بعد/سبب، وأي مفتاح سرّي
     (كلمة سر، بصمة، ملح، توكن) يُحذف من قبل/بعد في أي عمق. */
  function auditEntry(meta) {
    meta = meta || {};
    var e = {
      id: str(meta.id) || newAuditId(),
      ts: meta.ts != null ? meta.ts : Date.now(),
      u: str(meta.u != null ? meta.u : (meta.user != null ? meta.user : meta.by)),
      act: str(meta.act != null ? meta.act : meta.action),
      acc: str(meta.acc != null ? meta.acc : (meta.account != null ? meta.account : meta.accountName)),
      aid: str(meta.aid != null ? meta.aid : meta.accountId),
      txid: str(meta.txid != null ? meta.txid : meta.txId),
      before: meta.before == null ? null : sanitize(meta.before),
      after: meta.after == null ? null : sanitize(meta.after),
      reason: str(meta.reason).trim(),
      sensitive: !!meta.sensitive
    };
    if (meta.device != null && str(meta.device)) e.device = str(meta.device);
    if (meta.refId != null && str(meta.refId)) e.refId = str(meta.refId);
    return e;
  }
  /* إضافة للسجل من غير تكرار معرّف. عند تجاوز الحد يُحذف الأقدم غير الحساس
     فقط؛ الحساس لا يُحذف أبدًا حتى لو تجاوز السجل الحد، والسجل المضاف توًا
     لا يُحذف في نفس العملية. */
  function appendAudit(db, entry, cap) {
    if (!isObj(entry)) return entry;
    var e = clone(entry);
    Object.keys(e).forEach(function (k) { if (SECRET_KEY.test(k)) delete e[k]; });
    if (e.before != null) e.before = sanitize(e.before);
    if (e.after != null) e.after = sanitize(e.after);
    if (!str(e.id)) e.id = newAuditId();
    if (e.ts == null) e.ts = Date.now();
    var list = ensureList(db, 'audit');
    if (!list) return e;
    for (var i = 0; i < list.length; i++) {
      if (isObj(list[i]) && str(list[i].id) === str(e.id)) return list[i];
    }
    list.push(e);
    var limit = (typeof cap === 'number' && isFinite(cap) && cap >= 0) ? Math.floor(cap) : AUDIT_CAP;
    while (list.length > limit) {
      var victim = -1, victimTs = Infinity;
      for (var j = 0; j < list.length; j++) {
        var it = list[j];
        if (it === e || !isObj(it) || it.sensitive) continue;
        var t = timeVal(it.ts);
        if (t < victimTs) { victimTs = t; victim = j; }
      }
      if (victim < 0) break;
      list.splice(victim, 1);
    }
    return e;
  }
  /* اتحاد سجلَّي جهازين بالمعرّف، مرتب بالوقت ثم المعرّف. بلا تعديل مدخلات. */
  function mergeAudit(a, b) {
    var seen = {}, out = [];
    [a, b].forEach(function (list) {
      (Array.isArray(list) ? list : []).forEach(function (entry) {
        if (!isObj(entry)) return;
        var id = str(entry.id);
        if (id && seen[id]) return;
        if (id) seen[id] = 1;
        var e = clone(entry);
        Object.keys(e).forEach(function (k) { if (SECRET_KEY.test(k)) delete e[k]; });
        if (e.before != null) e.before = sanitize(e.before);
        if (e.after != null) e.after = sanitize(e.after);
        out.push(e);
      });
    });
    out.sort(function (x, y) {
      return timeVal(x.ts) - timeVal(y.ts) || str(x.id).localeCompare(str(y.id));
    });
    return out;
  }

  function cutoffOr(cutoff) { return Dates.okDate(cutoff) ? cutoff : Dates.ymd(new Date()); }

  /* ---------- توقع الدفعات ---------- */

  /* المطلوب خلال 7 و30 يومًا للموردين فقط، من أسابيع المتأخرات نفسها حتى
     يطابق التوقع المتأخرات المعروضة: الرصيد السابق والمتأخر يدخلان النافذتين،
     وd30 تراكمية تشمل d7. total إجمالي أرصدة الموردين كما في التقارير. */
  function forecast(accounts, today) {
    var td = cutoffOr(today);
    var d7Limit = Dates.addDays(td, 7), d30Limit = Dates.addDays(td, 30);
    var rows = [], t7 = 0, t30 = 0, tArrears = 0, total = 0, gross = 0, credit = 0;
    (Array.isArray(accounts) ? accounts : []).forEach(function (a) {
      if (!isObj(a) || a.kind === 'oth') return;
      var ag = Accounts.aging(a, td);
      var d7 = 0, d30 = 0, nearestDue = '';
      (ag.weeks || []).forEach(function (w) {
        if (!(w.rem > EPS)) return;
        if (w.due && (!nearestDue || w.due < nearestDue)) nearestDue = w.due;
        if (w.open || !w.due || w.due <= d7Limit) { d7 += w.rem; d30 += w.rem; }
        else if (w.due <= d30Limit) d30 += w.rem;
      });
      var balance = Accounts.totals(a, td).b;
      var hasOpen = (ag.weeks || []).some(function (w) { return w.open && w.rem > EPS; });
      var nearestKind = hasOpen ? 'open' : nearestDue ? 'due' : balance < 0 ? 'credit' : '';
      var row = {
        account: a, d7: r2(d7), d30: r2(d30), arrears: r2(ag.arrears),
        balance: balance, nearestDue: nearestDue, hasOpen: hasOpen, nearestKind: nearestKind
      };
      rows.push(row);
      t7 += row.d7; t30 += row.d30; tArrears += row.arrears; total += balance;
      gross += Math.max(balance, 0); credit += Math.max(-balance, 0);
    });
    rows.sort(function (x, y) {
      return y.d30 - x.d30 || y.arrears - x.arrears || y.balance - x.balance ||
        str(x.account.name).localeCompare(str(y.account.name), 'ar');
    });
    return { d7: r2(t7), d30: r2(t30), arrears: r2(tArrears), total: r2(total),
      gross: r2(gross), credit: r2(credit), rows: rows };
  }

  /* ---------- فحص صحة البيانات ---------- */

  /* قراءة فقط، لا إصلاح تلقائي. blockers للبنية الفاسدة ولمزامنة معلقة/متعارضة
     عند التقفيل فقط؛ الباقي تحذيرات مراجعة. الرصيد لصالحك لا يظهر إلا بطلب
     صريح opts.negativeWarn، من غير حد مخترع. */
  function health(db, opts) {
    opts = opts || {};
    var today = cutoffOr(opts.today);
    var issues = [];
    function add(level, code, text, aid, txid, day, detail, extra) {
      var issue = {
        level: level, code: code, text: text,
        aid: str(aid), txid: str(txid), day: str(day), detail: str(detail)
      };
      if (extra) Object.keys(extra).forEach(function (k) { issue[k] = extra[k]; });
      issues.push(issue);
    }
    function warn(code, text, aid, txid, day, detail, extra) { add('warning', code, text, aid, txid, day, detail, extra); }
    function block(code, text, aid, txid, day, detail, extra) { add('blocker', code, text, aid, txid, day, detail, extra); }
    var TYPE_NAME = { inv: 'فاتورة', ret: 'مرتجع', pay: 'دفع', open: 'رصيد سابق' };
    function money(v) {
      return (typeof v === 'number' && isFinite(v)) ? r2(v).toFixed(2) : str(v);
    }
    function tsText(v) {
      var n = timeVal(v);
      if (!n) return '';
      var d = new Date(n), p = function (x) { return String(x).padStart(2, '0'); };
      var h = d.getHours(), ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12;
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
        ' ' + h + ':' + p(d.getMinutes()) + ' ' + ap;
    }
    function accLabel(a) {
      if (!isObj(a)) return '';
      return str(a.name).trim() || ('حساب بلا اسم' + (str(a.id) ? ' (' + str(a.id) + ')' : ''));
    }
    function txLabel(a, t) {
      if (!isObj(t)) return accLabel(a);
      var parts = [];
      if (accLabel(a)) parts.push(accLabel(a));
      parts.push(TYPE_NAME[t.type] || ('نوع غير معروف: ' + str(t.type)));
      if ((t.type === 'inv' || t.type === 'open') && str(t.no).trim()) {
        parts.push('رقم ' + str(t.no).trim());
      }
      if (str(t.date)) parts.push('بتاريخ ' + str(t.date));
      if (t.amount != null && t.amount !== '') parts.push('بمبلغ ' + money(t.amount));
      if (str(t.note).trim()) parts.push('ملاحظة: ' + str(t.note).trim());
      return parts.join(' · ');
    }
    function snapLabel(v) {
      if (!isObj(v)) return '';
      if (v.type || v.amount != null || v.date) return txLabel(null, v);
      if (v.day) return 'يوم الشغل ' + str(v.day) + (v.status ? ' · الحالة ' + str(v.status) : '');
      return '';
    }
    function auditLabel(e, accById) {
      var parts = [];
      if (str(e.act)) parts.push(str(e.act));
      var acc = str(e.acc).trim() || accLabel(accById[str(e.aid)]);
      if (acc) parts.push('حساب ' + acc);
      var before = snapLabel(e.before), after = snapLabel(e.after);
      if (before && after && before !== after) parts.push('قبل: ' + before + ' ← بعد: ' + after);
      else if (before || after) parts.push(before || after);
      if (tsText(e.ts)) parts.push('في ' + tsText(e.ts));
      var user = str(e.u || e.by).trim();
      if (user) parts.push('بواسطة ' + user);
      return parts.join(' · ');
    }

    var accounts = [];
    if (!isObj(db) || !Array.isArray(db.accounts)) {
      block('accounts-structure', 'بنية الحسابات غير صالحة');
    } else accounts = db.accounts;

    /* سجلات التقفيل: مكررة/غير صالحة، وخريطة المقفول لفحص الحركات بعدها */
    var closedByDay = {};
    if (isObj(db) && db.dayCloses != null && !Array.isArray(db.dayCloses)) {
      block('daycloses-structure', 'بنية سجلات تقفيل اليوم غير صالحة');
    }
    var seenCloseDay = {};
    closeList(db).forEach(function (rec) {
      if (!isObj(rec) || !Dates.okDate(rec.day) ||
          (rec.status !== 'closed' && rec.status !== 'open') ||
          !(Number(rec.rev) >= 1)) {
        warn('dayclose-invalid', 'سجل تقفيل يوم غير صالح', '', '', isObj(rec) ? rec.day : '',
          isObj(rec) ? ['اليوم: ' + (str(rec.day) || 'غير مكتوب'),
            'الحالة: ' + (str(rec.status) || 'غير مكتوبة'),
            'رقم النسخة: ' + (rec.rev == null ? 'غير مكتوب' : str(rec.rev))].join(' · ') : '');
        return;
      }
      if (seenCloseDay[rec.day]) warn('dayclose-duplicate', 'سجل تقفيل مكرر لنفس اليوم', '', '', rec.day,
        'يوم الشغل ' + rec.day + ' · الحالة ' + str(rec.status) +
        (rec.closedBy ? ' · قفّله ' + str(rec.closedBy) : '') +
        (tsText(rec.closedAt) ? ' · في ' + tsText(rec.closedAt) : ''));
      seenCloseDay[rec.day] = 1;
      if (rec.status === 'closed') closedByDay[rec.day] = betterClose(closedByDay[rec.day], rec);
    });
    /* لو فيه سجل مفتوح أحدث من المقفول فاليوم مفتوح فعليًا */
    Object.keys(closedByDay).forEach(function (day) {
      if (!isClosed(db, day)) delete closedByDay[day];
    });

    var seenAccountId = {}, seenName = {}, seenTxId = {}, accById = {};
    accounts.forEach(function (a) { if (isObj(a) && str(a.id)) accById[str(a.id)] = a; });
    accounts.forEach(function (a) {
      if (!isObj(a)) { block('account-structure', 'حساب غير صالح البنية'); return; }
      var aid = str(a.id);
      if (!aid) block('account-id-missing', 'حساب بلا معرّف', '', '', '', accLabel(a));
      else if (seenAccountId[aid]) block('account-id-duplicate', 'معرّف حساب مكرر', aid, '', '',
        accLabel(a) + ' · نفس معرّف حساب ' + accLabel(seenAccountId[aid]));
      else seenAccountId[aid] = a;
      var name = str(a.name).trim().replace(/\s+/g, ' ');
      if (!name) warn('account-name-empty', 'اسم حساب فارغ', aid, '', '', accLabel(a));
      else {
        var nameKey = name.toLowerCase();
        if (seenName[nameKey]) warn('account-name-duplicate', 'اسم حساب مكرر', aid, '', '',
          'الاسم «' + name + '» مستخدم في حسابين');
        else seenName[nameKey] = a;
      }
      if (!Array.isArray(a.tx)) {
        block('account-tx-structure', 'حركات حساب غير صالحة البنية', aid, '', '', accLabel(a));
        return;
      }
      var seenNumber = {}, dupNumbers = [];
      a.tx.forEach(function (t) {
        if (!isObj(t)) { block('tx-structure', 'حركة غير صالحة البنية', aid); return; }
        var txid = str(t.id);
        if (!txid) block('tx-id-missing', 'حركة بلا معرّف', aid, '', '', txLabel(a, t));
        else if (seenTxId[txid]) block('tx-id-duplicate', 'معرّف حركة مكرر', aid, txid, '',
          txLabel(a, t) + ' · نفس معرّف حركة ' + seenTxId[txid]);
        else seenTxId[txid] = txLabel(a, t);
        var knownType = t.type === 'inv' || t.type === 'ret' || t.type === 'pay' || t.type === 'open';
        if (!knownType) warn('tx-type-unknown', 'نوع حركة غير معروف', aid, txid, '', txLabel(a, t));
        if (typeof t.amount !== 'number' || !isFinite(t.amount)) {
          warn('amount-invalid', 'مبلغ حركة غير صالح', aid, txid, '', txLabel(a, t));
        } else if (t.type !== 'open' && t.amount <= 0) {
          warn('amount-invalid', 'مبلغ حركة صفر أو سالب', aid, txid, '', txLabel(a, t));
        }
        if (!Dates.okDate(t.date)) warn('date-invalid', 'تاريخ حركة غير صالح', aid, txid, '', txLabel(a, t));
        else if (t.date > today) warn('date-future', 'تاريخ حركة في المستقبل', aid, txid, '', txLabel(a, t));
        if (t.dateReview) warn('date-review', 'حركة محتاجة مراجعة تاريخ', aid, txid, '', txLabel(a, t));
        var no = str(t.no).trim();
        if (t.type === 'inv' && !no) warn('invoice-no-number', 'فاتورة بلا رقم', aid, txid, '', txLabel(a, t));
        /* الرقم للفواتير بس: الدفع والمرتجع بلا خانة رقم، فأرقامهم القديمة
           ما تطلعش تنبيه تكرار ولا تنبيه غياب رقم. */
        if (no && t.type === 'inv') {
          var noKey = t.type + '|' + no;
          if (!seenNumber[noKey]) seenNumber[noKey] = { no: no, type: t.type, list: [] };
          if (seenNumber[noKey].list.length === 1) dupNumbers.push(seenNumber[noKey]);
          seenNumber[noKey].list.push(t);
        }
        var day = txWorkday(a, t);
        if (day && closedByDay[day]) {
          var closedAt = timeVal(closedByDay[day].closedAt);
          var changedAt = Math.max(timeVal(t.ts), timeVal(t.up));
          if (closedAt && changedAt > closedAt) {
            warn('closed-day-changed', 'حركة في يوم مقفول أُنشئت أو عُدّلت بعد التقفيل، محتاجة مراجعة', aid, txid, day,
              txLabel(a, t) + ' · يوم الشغل ' + day +
              (tsText(changedAt) ? ' · آخر تعديل ' + tsText(changedAt) : '') +
              (tsText(closedAt) ? ' · التقفيل كان ' + tsText(closedAt) : ''));
          }
        }
      });
      dupNumbers.forEach(function (g) {
        warn('number-duplicate', 'رقم مكرر لنفس الحساب والنوع', aid, str(g.list[1] && g.list[1].id), '',
          accLabel(a) + ' · ' + (TYPE_NAME[g.type] || g.type) + ' رقم ' + g.no + ' اتكررت ' +
          g.list.length + ' مرات: ' + g.list.map(function (x) {
            return 'بتاريخ ' + str(x.date) + ' بمبلغ ' + money(x.amount) +
              (str(x.note).trim() ? ' (' + str(x.note).trim() + ')' : '');
          }).join('، و'), { refs: g.list.map(function (x) { return str(x.id); }) });
      });
      if (opts.negativeWarn) {
        var balance = Accounts.totals(a, today).b;
        if (balance < -EPS) warn('negative-balance', 'رصيد لصالحك', aid, '', '',
          accLabel(a) + ' · لصالحك ' + money(-balance));
      }
    });

    if (isObj(db) && db.audit != null && !Array.isArray(db.audit)) {
      block('audit-structure', 'بنية سجل التدقيق غير صالحة');
    }
    var seenAuditId = {}, auditResolved = {}, sensitiveNoReason = [];
    (isObj(db) && Array.isArray(db.audit) ? db.audit : []).forEach(function (e) {
      if (isObj(e) && str(e.refId) && str(e.reason).trim()) auditResolved[str(e.refId)] = 1;
    });
    (isObj(db) && Array.isArray(db.audit) ? db.audit : []).forEach(function (e) {
      if (!isObj(e)) { warn('audit-invalid', 'سجل تدقيق غير صالح'); return; }
      var id = str(e.id);
      if (!id) warn('audit-id-missing', 'سجل تدقيق بلا معرّف', e.aid, e.txid, '', auditLabel(e, accById));
      else if (seenAuditId[id]) warn('audit-duplicate', 'معرّف سجل تدقيق مكرر', e.aid, e.txid, '',
        auditLabel(e, accById) + ' · نفس معرّف سجل ' + seenAuditId[id]);
      else seenAuditId[id] = auditLabel(e, accById);
      /* تقفيل اليوم العادي عملية نظامية يومية، مش عملية حساسة محتاجة سبب؛
         سجلاته القديمة بلا سبب ما تطلعش تنبيهات. إعادة فتح اليوم تفضل
         حساسة ومحتاجة سبب مكتوب. */
      if (e.sensitive && str(e.act).trim() !== 'تقفيل يوم' &&
          !str(e.reason).trim() && !auditResolved[id]) {
        sensitiveNoReason.push(e);
      }
    });
    if (sensitiveNoReason.length) {
      var examples = sensitiveNoReason.slice(0, 3).map(function (e) {
        return auditLabel(e, accById);
      }).join('، و');
      warn('audit-sensitive-no-reason',
        'عمليات قديمة محتاجة سبب أو مراجعة مدير',
        sensitiveNoReason[0].aid, sensitiveNoReason[0].txid, '',
        'عددها ' + sensitiveNoReason.length + ' عملية اتسجلت من غير سبب مكتوب. ' +
          'تقفيل اليوم العادي مش داخل فيها. أمثلة: ' + examples +
          (sensitiveNoReason.length > 3 ? '، وغيرها.' : '.'),
        { ref: str(sensitiveNoReason[0].id),
          refs: sensitiveNoReason.map(function (e) { return str(e.id); }) });
    }

    var sync = isObj(opts.sync) ? opts.sync : null;
    if (sync) {
      var forClose = !!(opts.forClose || opts.forCloseDay);
      var conflict = !!sync.conflict || sync.phase === 'conflict';
      var pending = (typeof sync.pending === 'number' ? sync.pending > 0 : !!sync.pending) ||
        sync.phase === 'pending';
      var syncDetail = str(sync.name || (isObj(sync.conflict) ? sync.conflict.name : '')).trim();
      if (conflict) {
        if (forClose) block('sync-conflict', 'تعارض مزامنة لم يُحسم', '', '', '', syncDetail);
        else warn('sync-conflict', 'تعارض مزامنة لم يُحسم', '', '', '', syncDetail);
      }
      if (pending) {
        var pendDetail = typeof sync.pending === 'number' && sync.pending > 0
          ? sync.pending + ' تغيير لسه ما اتزامنش' : '';
        if (forClose) block('sync-pending', 'مزامنة معلقة لم تكتمل', '', '', '', pendDetail);
        else warn('sync-pending', 'مزامنة معلقة لم تكتمل', '', '', '', pendDetail);
      }
    }
    if (typeof opts.backupDays === 'number' && isFinite(opts.backupDays)) {
      var backupLimit = typeof opts.backupWarnDays === 'number' ? opts.backupWarnDays : 7;
      if (opts.backupDays > backupLimit) {
        warn('backup-stale', 'آخر نسخة احتياطية قديمة', '', '', '',
          'آخر نسخة من ' + Math.floor(opts.backupDays) + ' يوم، والحد ' + backupLimit + ' أيام');
      }
    }

    var blockers = issues.filter(function (i) { return i.level === 'blocker'; });
    var warnings = issues.filter(function (i) { return i.level === 'warning'; });
    return { ok: blockers.length === 0, blockers: blockers, warnings: warnings, issues: issues };
  }

  /* ---------- مقارنة الإصدارات ---------- */

  function parseVersion(v) {
    var s = str(v).trim().replace(/^v/i, '');
    var plus = s.indexOf('+');
    if (plus > -1) s = s.slice(0, plus);
    var dash = s.indexOf('-');
    var core = dash > -1 ? s.slice(0, dash) : s;
    var pre = dash > -1 ? s.slice(dash + 1) : '';
    return {
      core: core.split('.').map(function (p) { var n = parseInt(p, 10); return isFinite(n) && n > 0 ? n : 0; }),
      pre: pre ? pre.split('.') : []
    };
  }
  /* مقارنة semver مبسطة: 1.2 تساوي 1.2.0، والإصدار الكامل أحدث من التجريبي. */
  function compareVersion(a, b) {
    var x = parseVersion(a), y = parseVersion(b);
    var len = Math.max(x.core.length, y.core.length);
    for (var i = 0; i < len; i++) {
      var d = (x.core[i] || 0) - (y.core[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    if (!x.pre.length && !y.pre.length) return 0;
    if (!x.pre.length) return 1;
    if (!y.pre.length) return -1;
    var plen = Math.max(x.pre.length, y.pre.length);
    for (var j = 0; j < plen; j++) {
      if (x.pre[j] == null) return -1;
      if (y.pre[j] == null) return 1;
      var xn = /^\d+$/.test(x.pre[j]) ? +x.pre[j] : null;
      var yn = /^\d+$/.test(y.pre[j]) ? +y.pre[j] : null;
      if (xn != null && yn != null) { if (xn !== yn) return xn > yn ? 1 : -1; }
      else if (xn != null) return -1;
      else if (yn != null) return 1;
      else if (x.pre[j] !== y.pre[j]) return x.pre[j] > y.pre[j] ? 1 : -1;
    }
    return 0;
  }
  function isNewer(latest, current) { return compareVersion(latest, current) > 0; }

  var api = {
    txWorkday: txWorkday, closeRecord: closeRecord, isClosed: isClosed,
    closedDays: closedDays, canMutateTx: canMutateTx, closeDay: closeDay,
    reopenDay: reopenDay, mergeDayCloses: mergeDayCloses,
    auditEntry: auditEntry, appendAudit: appendAudit, mergeAudit: mergeAudit,
    forecast: forecast, health: health,
    compareVersion: compareVersion, isNewer: isNewer
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacyIntegration = api;
})(typeof window !== 'undefined' ? window : globalThis);
