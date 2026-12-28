/* قواعد التواريخ الخاصة، منطق نقي قابل للاختبار.
   الموردون: الدفع النهاردة، الفاتورة والمرتجع امبارح، والمستثنى invToday فواتيره
   النهاردة ومرتجعه امبارح. موردين أخرى طبيعي خالص: كل حركتها بتاريخ يوم الشغل.
   يوم الشغل D للموردين: عادية ومرتجعات D-1، مستثناة ودفع D؛ ولأخرى: الكل D. */
(function (root) {
  function dig(v) {
    return String(v == null ? '' : v)
      .replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; })
      .replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 1776; })
      .replace(/[٫،]/g, '.').replace(/٬/g, '').replace(/,/g, '').trim();
  }
  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function pd(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function okDate(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    var p = v.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2]);
    return t.getFullYear() === +p[0] && t.getMonth() === +p[1] - 1 && t.getDate() === +p[2];
  }
  function addDays(s, n) { var d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function mk(y, m, d) {
    var t = new Date(y, m - 1, d);
    return (t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d) ? ymd(t) : '';
  }
  /* إدخال التاريخ الخاص: 24 / 24/11 / 24/11/2026 / 24/11/26 / أرقام ملزقة 3-8 خانات.
     ref = تاريخ «النهاردة» المرجعي (لاختبار ثابت)، ويرجع النص الأصلي لو ما اتفكش. */
  function parseEntryDate(v, ref) {
    v = dig(v); if (!v) return '';
    var n = ref ? pd(ref) : new Date(), y = n.getFullYear(), m = n.getMonth() + 1, d;
    var p = v.split(/\D+/).filter(Boolean);
    if (p.length === 1 && p[0].length > 2) {
      var q = p[0], C = { 3: [[1, 2, 0], [2, 1, 0]], 4: [[2, 2, 0]], 5: [[1, 2, 2], [2, 1, 2]], 6: [[2, 2, 2]], 8: [[2, 2, 4], [4, 2, 2, 1]] }[q.length] || [];
      for (var i = 0; i < C.length; i++) {
        var c = C[i], r;
        if (c[3]) r = mk(+q.slice(0, 4), +q.slice(4, 6), +q.slice(6));
        else { var ys = q.slice(c[0] + c[1]); r = mk(!c[2] ? y : (c[2] === 2 ? 2000 + +ys : +ys), +q.slice(c[0], c[0] + c[1]), +q.slice(0, c[0])); }
        if (r) return r;
      }
      return v;
    }
    if (p.length === 1 && p[0].length <= 2) d = +p[0];
    else if (p.length === 2 && p[0].length <= 2 && p[1].length <= 2) { d = +p[0]; m = +p[1]; }
    else if (p.length === 3 && p[0].length === 4) { y = +p[0]; m = +p[1]; d = +p[2]; }
    else if (p.length === 3 && p[0].length <= 2 && p[1].length <= 2 && (p[2].length === 4 || p[2].length === 2)) {
      d = +p[0]; m = +p[1]; y = +p[2]; if (y < 100) y += 2000;
    } else return v;
    return mk(y, m, d) || v;
  }
  function isOther(account) { return !!account && account.kind === 'oth'; }
  function entryDate(type, account, ref) {
    var td = ref || ymd(new Date());
    return (isOther(account) || type === 'pay' || (type === 'inv' && account && account.invToday)) ? td : addDays(td, -1);
  }
  function pastDate(d, ref) { return okDate(d) && d <= (ref || ymd(new Date())); }
  /* تاريخ الحركة المطلوب عشان تظهر في يوم الشغل workday، أو null لو النوع بره اليوم */
  function workdayTxDate(type, account, workday) {
    if (type !== 'inv' && type !== 'ret' && type !== 'pay') return null;
    if (isOther(account) || type === 'pay') return workday;
    if (type === 'inv') return account && account.invToday ? workday : addDays(workday, -1);
    return addDays(workday, -1);
  }
  function postedTx(account, cutoff) {
    return (account.tx || []).filter(function (t) { return !t.dateReview && t.date <= cutoff; });
  }
  /* حركة يوم: نفس منطق الكروت، وتاريخ كل حركة معاها للعرض جنب الاسم */
  function dayTransactions(accounts, workday) {
    var out = [], O = { inv: 0, ret: 1, pay: 2 };
    (accounts || []).forEach(function (a) {
      postedTx(a, workday).forEach(function (t) {
        var wd = workdayTxDate(t.type, a, workday);
        if (wd && t.date === wd) out.push({ account: a, tx: t, date: t.date });
      });
    });
    out.sort(function (x, y) {
      return O[x.tx.type] - O[y.tx.type] || x.account.name.localeCompare(y.account.name, 'ar') || (x.tx.ts || 0) - (y.tx.ts || 0);
    });
    return out;
  }
  function dashToday(accounts, ref) {
    var td = ref, yd = addDays(td, -1), r = { inv: 0, invN: 0, pay: 0, payN: 0, ret: 0, retN: 0 };
    (accounts || []).filter(function (a) { return a.kind !== 'oth'; }).forEach(function (a) {
      postedTx(a, td).forEach(function (t) {
        if (t.type === 'inv' && t.date === (a.invToday ? td : yd)) { r.inv += t.amount; r.invN++; }
        if (t.type === 'pay' && t.date === td) { r.pay += t.amount; r.payN++; }
        if (t.type === 'ret' && t.date === yd) { r.ret += t.amount; r.retN++; }
      });
    });
    ['inv', 'pay', 'ret'].forEach(function (k) { r[k] = Math.round(r[k] * 100) / 100; });
    return r;
  }
  /* يوم الشغل بيقلب في وقت التبديل (افتراضي 02:00 الفجر): قبل الوقت ده
     «النهاردة» هو اليوم التقويمي اللي قبله، ومن الوقت ده اليوم الجديد. */
  function validClock(v, def) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(v == null ? '' : v).trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return def || '02:00';
    return String(+m[1]).padStart(2, '0') + ':' + m[2];
  }
  function clockMinutes(v) {
    var c = validClock(v, '02:00').split(':');
    return +c[0] * 60 + +c[1];
  }
  function workday(now, dayStart) {
    now = now || new Date();
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (now.getHours() * 60 + now.getMinutes() < clockMinutes(dayStart)) d.setDate(d.getDate() - 1);
    return ymd(d);
  }
  /* إشعار نقص الإدخال: من وقت الفحص (افتراضي 00:00) لحد تبديل يوم الشغل.
     بيتحسب بموضع الساعة جوه يوم الشغل، فقبل الفحص وبعد التبديل مفيش إشعار. */
  /* يوم الشغل اليدوي: يفضل مفتوحًا لحد تقفيله، وآخر وقت للتقفيل هو
     ساعة الإعداد في اليوم التقويمي اللي بعد يوم الشغل. */
  function closeDeadline(workday, clock) {
    if (!okDate(workday)) return 0;
    var d = pd(addDays(workday, 1)), m = clockMinutes(validClock(clock, '04:00'));
    d.setHours(Math.floor(m / 60), m % 60, 0, 0);
    return d.getTime();
  }
  function forcedCloseDue(now, workday, clock, override) {
    now = now || new Date();
    var dl = closeDeadline(workday, clock);
    if (override && +override > dl) dl = +override;
    return dl > 0 && now.getTime() >= dl;
  }
  /* إشعار نقص الإدخال ليوم شغل يدوي: من وقت الفحص لحد آخر وقت للتقفيل.
     وقت فحص قبل ساعة التقفيل (زي 00:00 وآخر وقت 04:00) يبقى فجر اليوم
     اللي بعد يوم الشغل، وغير كده في يوم الشغل نفسه. */
  function entryAlertDueManual(now, workday, clock, check) {
    now = now || new Date();
    if (!okDate(workday)) return false;
    var dl = closeDeadline(workday, clock);
    if (now.getTime() >= dl) return false;
    var cm = clockMinutes(validClock(check, '00:00'));
    var dm = clockMinutes(validClock(clock, '04:00'));
    var d = pd(cm < dm ? addDays(workday, 1) : workday);
    d.setHours(Math.floor(cm / 60), cm % 60, 0, 0);
    return now.getTime() >= d.getTime();
  }
  function entryAlertDue(now, dayStart, dayEntryCheck) {
    now = now || new Date();
    var cur = now.getHours() * 60 + now.getMinutes();
    var start = clockMinutes(dayStart);
    var check = clockMinutes(validClock(dayEntryCheck, '00:00'));
    var elapsed = (cur - start + 1440) % 1440;
    var checkElapsed = (check - start + 1440) % 1440;
    /* لو وقت الفحص يساوي وقت التبديل، الفحص قبل التبديل بدقيقة (آخر يوم
       الشغل) بدل ما يموت الإشعار أو يزعج اليوم كله من أوله. */
    if (checkElapsed === 0) checkElapsed = 1439;
    return elapsed >= checkElapsed;
  }
  /* بداية أسبوع الفواتير: الجمعة */
  function weekStart(s) {
    var d = pd(s), k = (d.getDay() - 5 + 7) % 7;
    d.setDate(d.getDate() - k);
    return ymd(d);
  }
  var api = { dig: dig, ymd: ymd, pd: pd, okDate: okDate, addDays: addDays, parseEntryDate: parseEntryDate,
    entryDate: entryDate, pastDate: pastDate, posted: postedTx, workdayTxDate: workdayTxDate, dayTransactions: dayTransactions,
    dashToday: dashToday, weekStart: weekStart, validClock: validClock,
    clockMinutes: clockMinutes, workday: workday, entryAlertDue: entryAlertDue,
    closeDeadline: closeDeadline, forcedCloseDue: forcedCloseDue, entryAlertDueManual: entryAlertDueManual };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacyDates = api;
})(typeof window !== 'undefined' ? window : globalThis);
