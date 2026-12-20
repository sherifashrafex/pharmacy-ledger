/* تقارير: إجمالي المديونية، ملخص موردين، تقرير فترة، شهور. منطق نقي. */
(function (root) {
  var A = (typeof module !== 'undefined' && module.exports)
    ? require('../core/accounts/accounts.js') : root.PharmacyAccounts;
  function suppliers(accounts) { return accounts.filter(function (a) { return a.kind !== 'oth'; }); }
  function others(accounts) { return accounts.filter(function (a) { return a.kind === 'oth'; }); }
  function summary(accounts, today) {
    var sup = suppliers(accounts), oth = others(accounts);
    var rows = sup.map(function (a) {
      return { account: a, totals: A.totals(a, today), arrears: A.aging(a, today).arrears };
    });
    return {
      totalDebt: A.r2(rows.reduce(function (s, r) { return s + r.totals.b; }, 0)),
      totalArrears: A.r2(rows.reduce(function (s, r) { return s + r.arrears; }, 0)),
      lateCount: rows.filter(function (r) { return r.arrears > 0; }).length,
      supplierCount: sup.length,
      otherTotal: A.r2(oth.reduce(function (s, a) { return s + A.totals(a, today).b; }, 0)),
      otherCount: oth.length,
      topLate: rows.filter(function (r) { return r.arrears > 0; })
        .sort(function (x, y) { return y.arrears - x.arrears; }).slice(0, 5),
      rows: rows
    };
  }
  /* تقرير فترة: مدفوعات أو فواتير بين تاريخين، لكل حساب وإجمالي */
  function periodReport(accounts, type, from, to) {
    var rows = [], total = 0, count = 0, pm = { '': 0, chq: 0, trf: 0 };
    accounts.forEach(function (a) {
      var sum = 0, n = 0;
      (a.tx || []).forEach(function (t) {
        if (!t.dateReview && t.type === type && t.date >= from && t.date <= to) {
          sum += t.amount; n++; if (type === 'pay') pm[t.pm || ''] += t.amount;
        }
      });
      if (n) { rows.push({ account: a, sum: A.r2(sum), count: n }); total += sum; count += n; }
    });
    Object.keys(pm).forEach(function (k) { pm[k] = A.r2(pm[k]); });
    return { rows: rows, total: A.r2(total), count: count, type: type, from: from, to: to, pm: pm };
  }
  function monthSums(accounts, monthKeys, cutoff) {
    var M = {};
    monthKeys.forEach(function (k) { M[k] = { inv: 0, ret: 0, pay: 0 }; });
    accounts.forEach(function (a) {
      A.posted(a, cutoff).forEach(function (t) {
        if (t.type === 'open') return;
        var m = M[t.date.slice(0, 7)]; if (m) m[t.type] += t.amount;
      });
    });
    Object.keys(M).forEach(function (k) {
      ['inv', 'ret', 'pay'].forEach(function (t) { M[k][t] = A.r2(M[k][t]); });
    });
    return M;
  }
  var api = { suppliers: suppliers, others: others, summary: summary,
    periodReport: periodReport, monthSums: monthSums };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacyReports = api;
})(typeof window !== 'undefined' ? window : globalThis);
