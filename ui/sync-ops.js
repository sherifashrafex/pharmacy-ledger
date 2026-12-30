/* =====================================================================================
   حسابات الصيدلية — محرك المزامنة بالعمليات (المرحلة 1)

   الفكرة: مفيش جهازين بيكتبوا نفس الملف. كل جهاز عنده ملف سجل خاص بيه على Drive
   (ops-<device>.json) بيكتب فيه عملياته هو بس، وبيقرأ سجلات الأجهزة التانية ويدمجها
   عند نفسه عملية عملية. ملف البيانات القديم (ledger-data.json) بيفضل موجود كمرآة
   للنسخ القديمة (الكمبيوتر 4.0.4 مثلاً) لحد ما كل الأجهزة تتحدث.

   العملية: {id, d(الجهاز), s(رقم متسلسل للجهاز), v(آخر نسخ شافها من الأجهزة التانية),
             t(وقت للعرض), op(add|del|set|delta|delmark), e(acc|tx|user|trash|doc),
             a(الحساب), r(السجل), f(الحقل), o(القيمة القديمة), n(الجديدة), x(الفرق)}
   ===================================================================================== */
window.PharmacyOps = (function () {
  'use strict';

  var VER = 1;
  var SNAP_EVERY = 200;          // عدد العمليات في السجل قبل ما نعمله لقطة

  function isPlain(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function clone(o) { return o == null ? null : JSON.parse(JSON.stringify(o)); }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function round(v) { return Math.round(v * 100) / 100; }
  function list(v) { return Array.isArray(v) ? v : []; }
  function same(a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); }

  /* الحقول الرقمية (amount/term/grace) بتتزامن كقيمة نهائية set مش كفرق:
     تعديل نفس الرقم على جهازين متزامنًا يا اتفاق على نفس القيمة يا تعارض
     قرار صريح، ومفيش جمع أبدًا. عمليات delta القديمة من إصدار أقدم لسه
     بتتفهم عند التطبيق بنفس القاعدة (القيمة النهائية o+x هي المرجع). */

  function addDaysStr(s, n) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!p) return null;
    var d = new Date(Date.UTC(+p[1], +p[2] - 1, +p[3] + n));
    function z(v) { return (v < 10 ? '0' : '') + v; }
    return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate());
  }
  /* يوم الشغل اللي الحركة تنتمي له، بقواعد شريف: موردين أخرى كل حركتها
     بتاريخها؛ المورد العادي فاتورة/مرتجع لليوم التالي لتاريخها إلا فاتورة
     invToday بتاريخها؛ الدفع والرصيد السابق بتاريخهما. المحتاجة مراجعة
     تاريخ أو نوع غير معروف: بلا يوم (لا تعارض تقفيل). */
  function txBelongDay(acc, tx) {
    if (!tx || tx.dateReview || !/^\d{4}-\d{2}-\d{2}$/.test(String(tx.date || ''))) return null;
    if (tx.type === 'open' || tx.type === 'pay') return tx.date;
    if (tx.type !== 'inv' && tx.type !== 'ret') return null;
    if (acc && acc.kind === 'oth') return tx.date;
    if (tx.type === 'inv' && acc && acc.invToday) return tx.date;
    return addDaysStr(tx.date, 1);
  }
  function hashStr(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = (((h << 5) + h) + s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '-' + s.length;
  }
  /* مفتاح ثابت لعنصر السلة مشتق من المحتوى: عناصر السلة {k,ts,aid,an,tx}
     أو {k,ts,acc} بلا id، وts وحده بيتصادم في نفس الميلي ثانية. معرّف
     الحركة/الحساب المحذوف ثابت عبر الأجهزة والإصدارات، فهو المفتاح؛
     والعنصر القديم الشاذ بلا معرّف داخلي مفتاحه بصمة محتواه كله. */
  function trashKey(x) {
    if (!x || typeof x !== 'object') return null;
    if (x.k === 'tx' && x.tx && x.tx.id) return 'tx:' + x.tx.id;
    if (x.k === 'acc' && x.acc && x.acc.id) return 'acc:' + x.acc.id;
    if (x.id) return 'id:' + x.id;
    return 'h:' + hashStr(JSON.stringify(x));
  }
  /* حقول doc المتداخلة بحقول مستقلة: settings.dayStart إلخ */
  function docGet(doc, f) {
    if (f && f.indexOf('.') > 0) {
      var parts = f.split('.'), cur = doc;
      for (var i = 0; i < parts.length; i++) { if (!isPlain(cur)) return undefined; cur = cur[parts[i]]; }
      return cur;
    }
    return doc ? doc[f] : undefined;
  }
  function docSet(doc, f, v) {
    if (f && f.indexOf('.') > 0) {
      var parts = f.split('.'), cur = doc;
      for (var i = 0; i < parts.length - 1; i++) {
        if (!isPlain(cur[parts[i]])) cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = v;
      return;
    }
    doc[f] = v;
  }
  /* تصفير البيانات (منطقة الخطر): علامة حقبة epoch في البيانات نفسها،
     وعملية reset واحدة في المزامنة. اللي يفضل: الحسابات بإعداداتها (موردين
     وموردين أخرى) وإعدادات البرنامج والمستخدمين والاسم واللوجو وفترة السماح.
     اللي يتمسح بلا استثناء: كل الحركات والأرصدة السابقة وسلة المحذوفات
     والأرشيف وتقفيلات الأيام وسجل التدقيق وسجل التعديلات وعلامات الحذف
     وقرارات التعارض القديمة وتنبيهات مؤجلة. */
  function epochOf(doc) {
    var e = doc && doc.epoch;
    return (isPlain(e) && typeof e.id === 'string' && e.id) ? e : null;
  }
  function wipeDoc(doc, epoch) {
    var out = clone(doc) || {};
    out.accounts = list(out.accounts).map(function (a) {
      var c = clone(a) || {}; c.tx = []; return c;
    });
    out.trash = []; out.log = []; out.audit = []; out.dayCloses = [];
    out.archive = []; out.del = []; out.snooze = {}; out.picks = {}; out.reviews = []; delete out.workday; delete out.arrearsPlan;
    if (epoch) out.epoch = clone(epoch);
    return out;
  }
  /* عملية بيانات من قبل التصفير: ما شافتش عملية reset في متجهها السببي.
     عمليات الحسابات والإعدادات والمستخدمين مش بيانات ممسوحة فتعدي. */
  function preResetDataOp(o, resets) {
    if (!resets || !resets.length) return false;
    if (o.op === 'reset') return false;
    /* شافت تصفيرًا وتصفير تاني متزامن معاه ما شافهاش: شغلها بعد التصفير
       الأول مشروع. أما تصفير لاحق شاف الأول فهو حقبة أحدث، واللي ما شافهوش
       من قبلها ويتمسح. واللي ما شافش أي تصفير من قبل الكل. */
    var saw = resets.filter(function (r) {
      return ((o.v || {})[r.d] || 0) >= r.s || (o.d === r.d && o.s > r.s);
    });
    var blocked = resets.some(function (r) {
      if (saw.indexOf(r) >= 0) return false;
      return saw.every(function (s2) { return ((r.v || {})[s2.d] || 0) >= s2.s; });
    });
    if (!blocked) return false;
    if (o.e === 'doc' && o.f === 'arrearsPlan') return true;
    if (o.op === 'resolve' || o.op === 'conflict') return true; // قرار قديم ممكن يبعث حركة
    if (o.op === 'delmark') return true;
    return o.e === 'tx' || o.e === 'trash' || o.e === 'archive' ||
      o.e === 'close' || o.e === 'audit' || o.e === 'review';
  }

  function findAcc(doc, id) {
    var list = (doc && doc.accounts) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function findTxAnywhere(doc, txId) {
    var list = (doc && doc.accounts) || [];
    for (var i = 0; i < list.length; i++) {
      var txs = (list[i] && list[i].tx) || [];
      for (var j = 0; j < txs.length; j++) if (txs[j] && txs[j].id === txId) return { acc: list[i], row: txs[j] };
    }
    return null;
  }

  /* ------------------------------------------------------------------ الفرق بين نسختين */

  function diff(prev, next) {
    var ops = [];
    var addedTx = [], deletedTx = [];   // لربط النقل: حذف أصل + إضافة نسخة بهوية movedFrom
    prev = prev || {}; next = next || {};

    var pa = {}, na = {};
    (prev.accounts || []).forEach(function (a) { if (a && a.id) pa[a.id] = a; });
    (next.accounts || []).forEach(function (a) { if (a && a.id) na[a.id] = a; });

    Object.keys(na).forEach(function (id) {
      var n = na[id], p = pa[id];
      if (!p) { ops.push({ op: 'add', e: 'acc', r: id, p: clone(n) }); return; }
      var done = {};
      Object.keys(n).concat(Object.keys(p)).forEach(function (f) {
        if (f === 'tx' || done[f]) return;
        done[f] = 1;
        if (same(p[f], n[f])) return;
        ops.push({ op: 'set', e: 'acc', r: id, f: f, o: clone(p[f]), n: clone(n[f]) });
      });
      var pt = {}, nt = {};
      (p.tx || []).forEach(function (t) { if (t && t.id) pt[t.id] = t; });
      (n.tx || []).forEach(function (t) { if (t && t.id) nt[t.id] = t; });
      Object.keys(nt).forEach(function (tid) {
        var t2 = nt[tid], t1 = pt[tid];
        if (!t1) {
          var addOp = { op: 'add', e: 'tx', a: id, r: tid, p: clone(t2) };
          ops.push(addOp); addedTx.push({ op: addOp, acc: id, tx: t2 });
          return;
        }
        var doneTx = {};
        Object.keys(t2).concat(Object.keys(t1)).forEach(function (f) {
          if (doneTx[f]) return; doneTx[f] = 1;
          if (same(t1[f], t2[f])) return;
          ops.push({ op: 'set', e: 'tx', a: id, r: tid, f: f, o: clone(t1[f]), n: clone(t2[f]) });
        });
      });
      Object.keys(pt).forEach(function (tid) {
        if (!nt[tid]) {
          var delOp = { op: 'del', e: 'tx', a: id, r: tid, p: clone(pt[tid]) };
          ops.push(delOp); deletedTx.push({ op: delOp, acc: id, tx: pt[tid] });
        }
      });
    });
    Object.keys(pa).forEach(function (id) { if (!na[id]) ops.push({ op: 'del', e: 'acc', r: id, p: clone(pa[id]) }); });

    /* ربط النقل في العمليات نفسها: حذف الأصل وإضافة النسخة المنقولة عمليتان
       مربوطتان (mv/mvFrom)، فتعارض الحذف ضد تعديل الأصل يعرف النسخة
       المنقولة وحسابها الهدف بدل ما يضاعف الحركة. الهوية الصريحة
       movedFrom أولًا، ولو ضاعت (تنظيف بيانات قديم شالها) مطابقة وحيدة
       كاملة في نفس الفرق: نفس ts والنوع والتاريخ والمبلغ والرقم والملاحظة
       في حساب مختلف — حذف وإعادة إدخال مطابقة تمامًا في حفظة واحدة
       تُعامل كنقل، وهو نفس أثرها العملي. */
    (function () {
      var usedDel = {};
      function link(add, del) {
        del.op.mv = add.tx.id; del.op.mvTo = add.acc;
        add.op.mvFrom = del.tx.id; add.op.mvFromAcc = del.acc;
        add.op.p.movedFrom = del.tx.id; add.op.p.movedFromAcc = del.acc;
        usedDel[del.tx.id] = 1;
      }
      addedTx.forEach(function (add) {
        if (!add.tx.movedFrom) return;
        var del = deletedTx.filter(function (d) { return d.tx.id === add.tx.movedFrom && !usedDel[d.tx.id]; })[0];
        if (del) link(add, del);
      });
      addedTx.forEach(function (add) {
        if (add.op.mvFrom) return;
        var cands = deletedTx.filter(function (d) {
          return !usedDel[d.tx.id] && d.acc !== add.acc &&
            d.tx.ts === add.tx.ts && d.tx.type === add.tx.type && d.tx.date === add.tx.date &&
            d.tx.amount === add.tx.amount && String(d.tx.no || '') === String(add.tx.no || '') &&
            String(d.tx.note || '') === String(add.tx.note || '');
        });
        var rivals = addedTx.filter(function (a2) {
          return a2 !== add && !a2.op.mvFrom && cands.length &&
            a2.tx.ts === cands[0].tx.ts && a2.tx.type === cands[0].tx.type &&
            a2.tx.date === cands[0].tx.date && a2.tx.amount === cands[0].tx.amount;
        });
        if (cands.length === 1 && !rivals.length) link(add, cands[0]);
      });
    })();

    (function () {
      var p1 = {}, n1 = {};
      list(prev.trash).forEach(function (x) { var k = trashKey(x); if (k != null) p1[k] = x; });
      list(next.trash).forEach(function (x) { var k = trashKey(x); if (k != null) n1[k] = x; });
      Object.keys(n1).forEach(function (k) { if (!p1[k]) ops.push({ op: 'add', e: 'trash', r: k, p: clone(n1[k]) }); });
      Object.keys(p1).forEach(function (k) { if (!n1[k]) ops.push({ op: 'del', e: 'trash', r: k }); });
    })();

    var pd = {};
    (prev.del || []).forEach(function (x) { pd[x] = 1; });
    (next.del || []).forEach(function (x) { if (!pd[x]) ops.push({ op: 'delmark', r: x }); });

    /* تقفيل اليوم وسجل التدقيق: اتحاد بالمعرّف، بلا حذف وبلا تعارض يحتاج قرار.
       سجل التقفيل يُرسل كاملًا عند أي تغيير، والتطبيق يختار الأعلى rev. */
    (function () {
      var p1 = {}, n1 = {};
      list(prev.dayCloses).forEach(function (x) { if (x && x.day) p1[x.day] = x; });
      list(next.dayCloses).forEach(function (x) { if (x && x.day) n1[x.day] = x; });
      Object.keys(n1).forEach(function (k) {
        if (!p1[k] || !same(p1[k], n1[k])) ops.push({ op: 'add', e: 'close', r: k, p: clone(n1[k]) });
      });
      var pa2 = {}, na2 = {};
      list(prev.audit).forEach(function (x) { if (x && x.id) pa2[x.id] = x; });
      list(next.audit).forEach(function (x) { if (x && x.id) na2[x.id] = x; });
      Object.keys(na2).forEach(function (k) { if (!pa2[k]) ops.push({ op: 'add', e: 'audit', r: k, p: clone(na2[k]) }); });
    })();

    ['grace', 'pname', 'logo', 'snooze', 'users', 'epoch', 'workday', 'arrearsPlan'].forEach(function (f) {
      if (same(prev[f], next[f])) return;
      ops.push({ op: 'set', e: 'doc', f: f, o: clone(prev[f]), n: clone(next[f]) });
    });

    /* settings بحقول مستقلة: تغيير وقت تبديل اليوم على جهاز ووقت فحص
       الإدخال على آخر يندمجا، ونفس الحقل بقيمتين مختلفتين تعارض قرار. */
    (function () {
      var ps = isPlain(prev.settings) ? prev.settings : null;
      var ns = isPlain(next.settings) ? next.settings : null;
      if (!ps && !ns) return;
      if ((prev.settings != null && !ps) || (next.settings != null && !ns)) {
        if (!same(prev.settings, next.settings)) {
          ops.push({ op: 'set', e: 'doc', f: 'settings', o: clone(prev.settings), n: clone(next.settings) });
        }
        return;
      }
      var keys = {};
      Object.keys(ps || {}).concat(Object.keys(ns || {})).forEach(function (k) { keys[k] = 1; });
      Object.keys(keys).forEach(function (k) {
        var pv = ps ? ps[k] : undefined, nv = ns ? ns[k] : undefined;
        if (same(pv, nv)) return;
        ops.push({ op: 'set', e: 'doc', f: 'settings.' + k, o: clone(pv), n: clone(nv) });
      });
    })();

    /* archive بعناصر مستقلة بمعرّف السنة: إقفال سنتين مختلفتين على جهازين
       يندمج، ونفس السنة بمحتوى مختلف تعارض قرار على العنصر وحده.
       users تفضل قيمة كاملة (مراجعة rev/ساعة جهاز دفعة لاحقة). */
    (function () {
      function archId(x) { return x && (x.id || ('arch-' + (+x.year || 0))); }
      var p1 = {}, n1 = {};
      list(prev.archive).forEach(function (x) { var k = archId(x); if (k) p1[k] = x; });
      list(next.archive).forEach(function (x) { var k = archId(x); if (k) n1[k] = x; });
      Object.keys(n1).forEach(function (k) {
        if (!p1[k] || !same(p1[k], n1[k])) ops.push({ op: 'add', e: 'archive', r: k, p: clone(n1[k]) });
      });
      Object.keys(p1).forEach(function (k) {
        if (!n1[k]) ops.push({ op: 'del', e: 'archive', r: k, p: clone(p1[k]) });
      });
    })();

    /* مراجعات الموردين بعناصر مستقلة بالمعرّف: مراجعة جهاز وتراجع جهاز
       تاني يندمجوا بالاتحاد والحذف، وتصفير البيانات يمسحها كلها. */
    (function () {
      var p1 = {}, n1 = {};
      list(prev.reviews).forEach(function (x) { if (x && x.id) p1[x.id] = x; });
      list(next.reviews).forEach(function (x) { if (x && x.id) n1[x.id] = x; });
      Object.keys(n1).forEach(function (k) {
        if (!p1[k] || !same(p1[k], n1[k])) ops.push({ op: 'add', e: 'review', r: k, p: clone(n1[k]) });
      });
      Object.keys(p1).forEach(function (k) {
        if (!n1[k]) ops.push({ op: 'del', e: 'review', r: k, p: clone(p1[k]) });
      });
    })();

    /* حقبة جديدة: عملية reset واحدة بدل مئات عمليات الحذف، وهي حاجز سببي
       يمنع أي عملية بيانات قديمة من جهاز لسه ما شافش التصفير إنها ترجّع
       الممسوح. تعديلات الحسابات والإعدادات والمستخدمين اللي كانت لسه ما
       اتزامنتش تعدي معاها (دي حاجات فضلت)، وحركات حساب جديد اتضاف قبل
       التصفير ما تعديش. */
    var pe = epochOf(prev), ne = epochOf(next);
    if (ne && (!pe || pe.id !== ne.id)) {
      var kept = ops.filter(function (o) {
        if (o.e === 'acc') { if (o.op === 'add' && o.p) o.p.tx = []; return true; }
        if (o.e === 'doc' && o.f !== 'snooze' && o.f !== 'epoch' && o.f !== 'arrearsPlan') return true;
        return false;
      });
      return [{ op: 'reset', e: 'doc', r: ne.id, p: clone(ne) }].concat(kept);
    }

    return ops;
  }

  /* ------------------------------------------------------------------ تطبيق العمليات */

  /* delta لا تتطبق إلا لو القيمة الحالية هي قيمة الأساس اللي اتعملت منها،
     أو الدمج المتزامن في نفس الاتجاه طلبها صراحة (force). غير كده فهي
     منعكسة أصلًا في البيانات (مرآة/لقطة) أو تجاوزتها قيمة أحدث، وتطبيقها
     تاني بيضخّم الرقم. */
  function deltaApplies(cur, o, force) {
    if (!num(cur) || !num(o.x)) return false;
    if (!num(o.o)) return !!force;
    if (cur === round(o.o + o.x)) return false;      // اتطبقت خلاص
    if (cur === o.o) return true;
    return !!force;
  }

  function applyOne(doc, o, force, alias) {
    var acc = null, row = null, i;
    if (o.op === 'reset') {
      var cur = epochOf(doc);
      if (cur && o.p && cur.id === o.p.id) return false;
      var wiped = wipeDoc(doc, o.p || { id: String(o.r || ''), at: o.t || 0 });
      Object.keys(doc).forEach(function (k) { delete doc[k]; });
      Object.keys(wiped).forEach(function (k) { doc[k] = wiped[k]; });
      return true;
    }
    if (o.e === 'doc') {
      if (o.op === 'delta') {
        var curDoc = docGet(doc, o.f);
        if (deltaApplies(curDoc, o, force)) { docSet(doc, o.f, round(curDoc + o.x)); return true; }
        return false;
      }
      docSet(doc, o.f, o.n === undefined ? null : clone(o.n));
      return true;
    }
    if (o.op === 'delmark') {
      doc.del = Array.isArray(doc.del) ? doc.del : [];
      if (doc.del.indexOf(o.r) < 0) { doc.del.push(o.r); return true; }
      return false;
    }
    if (o.e === 'acc') {
      doc.accounts = Array.isArray(doc.accounts) ? doc.accounts : [];
      for (i = 0; i < doc.accounts.length; i++) if (doc.accounts[i] && doc.accounts[i].id === o.r) { acc = doc.accounts[i]; break; }
      if (o.op === 'add') { if (!acc) { doc.accounts.push(clone(o.p)); return true; } return false; }
      if (o.op === 'del') {
        if (!acc) return false;
        doc.accounts.splice(doc.accounts.indexOf(acc), 1);
        doc.del = Array.isArray(doc.del) ? doc.del : [];
        if (doc.del.indexOf(o.r) < 0) doc.del.push(o.r);
        return true;
      }
      if (!acc) return false;
      if (o.op === 'delta') { if (deltaApplies(acc[o.f], o, force)) { acc[o.f] = round(acc[o.f] + o.x); return true; } return false; }
      acc[o.f] = o.n === undefined ? null : clone(o.n);
      return true;
    }
    if (o.e === 'tx') {
      /* تعديل أصل اتنقل وعمليتا النقل مش في مجموعة المنافسين (سجل محلي
         قديم): التعديل يروح للنسخة المنقولة بدل ما يضيع أو يضاعف الحركة.
         لو عملية الحذف منافسة معروفة فالتعارض بيتحسم قبل الوصول هنا. */
      if (alias && alias[o.r] && (o.op === 'set' || o.op === 'delta') && !findTxAnywhere(doc, o.r)) {
        o = Object.assign({}, o, { a: alias[o.r].a, r: alias[o.r].r });
      }
      doc.accounts = Array.isArray(doc.accounts) ? doc.accounts : [];
      for (i = 0; i < doc.accounts.length; i++) if (doc.accounts[i] && doc.accounts[i].id === o.a) { acc = doc.accounts[i]; break; }
      if (!acc && o.op !== 'add') {
        for (i = 0; i < doc.accounts.length && !row; i++) {
          var txs = doc.accounts[i].tx || [];
          for (var j = 0; j < txs.length; j++) if (txs[j] && txs[j].id === o.r) { acc = doc.accounts[i]; row = txs[j]; break; }
        }
      }
      if (!acc) return false;
      acc.tx = Array.isArray(acc.tx) ? acc.tx : [];
      if (!row) for (i = 0; i < acc.tx.length; i++) if (acc.tx[i] && acc.tx[i].id === o.r) { row = acc.tx[i]; break; }
      if (!row && o.op !== 'add') {
        for (i = 0; i < doc.accounts.length && !row; i++) {
          var txs2 = doc.accounts[i].tx || [];
          for (var j2 = 0; j2 < txs2.length; j2++) if (txs2[j2] && txs2[j2].id === o.r) { acc = doc.accounts[i]; row = txs2[j2]; break; }
        }
      }
      if (o.op === 'add') { if (!row) { acc.tx.push(clone(o.p)); return true; } return false; }
      if (o.op === 'del') {
        if (!row) return false;
        acc.tx.splice(acc.tx.indexOf(row), 1);
        doc.del = Array.isArray(doc.del) ? doc.del : [];
        if (doc.del.indexOf(o.r) < 0) doc.del.push(o.r);
        return true;
      }
      if (!row) return false;
      if (o.op === 'delta') { if (deltaApplies(row[o.f], o, force)) { row[o.f] = round(row[o.f] + o.x); return true; } return false; }
      row[o.f] = o.n === undefined ? null : clone(o.n);
      return true;
    }
    if (o.e === 'close' || o.e === 'audit') {
      var key2 = o.e === 'close' ? 'dayCloses' : 'audit';
      doc[key2] = Array.isArray(doc[key2]) ? doc[key2] : [];
      var at2 = -1;
      for (i = 0; i < doc[key2].length; i++) {
        var x2 = doc[key2][i] || {};
        if ((o.e === 'close' ? x2.day : x2.id) === o.r) { at2 = i; break; }
      }
      if (o.op !== 'add' || !o.p) return false;
      if (at2 < 0) { doc[key2].push(clone(o.p)); return true; }
      if (o.e === 'audit') return false;   // موجود أصلًا: الاتحاد يكفي
      var cur = doc[key2][at2], inc = o.p;
      var cr = Number(cur.rev) || 0, ir = Number(inc.rev) || 0;
      var win = ir > cr || (ir === cr && inc.status === 'closed' && cur.status !== 'closed');
      /* تاريخ القفل/الفتح اتحاد حتى لو خسر السجل الوارد */
      var hist = {}, merged = clone(win ? inc : cur);
      [cur.history, inc.history].forEach(function (h) {
        (Array.isArray(h) ? h : []).forEach(function (ev) { hist[JSON.stringify(ev)] = ev; });
      });
      var hk = Object.keys(hist);
      if (hk.length) merged.history = hk.map(function (k) { return hist[k]; })
        .sort(function (p, q) { return (p.at || 0) - (q.at || 0); }).slice(-50);
      if (same(cur, merged)) return false;
      doc[key2][at2] = merged; return true;
    }
    if (o.e === 'trash') {
      doc.trash = Array.isArray(doc.trash) ? doc.trash : [];
      /* نفس مفتاح diff بالظبط، مع قبول مفتاح العملية القديمة (ts أو id)
         عشان حذف سلة من إصدار أقدم يوصل لعنصره. */
      var want = o.op === 'add' && o.p ? trashKey(o.p) : null;
      var at = -1;
      for (i = 0; i < doc.trash.length; i++) {
        var x = doc.trash[i] || {};
        if (trashKey(x) === String(o.r) || (want && trashKey(x) === want) ||
            x.ts === o.r || (x.id && x.id === o.r)) { at = i; break; }
      }
      if (o.op === 'add') { if (at < 0) { doc.trash.push(clone(o.p)); return true; } return false; }
      if (o.op === 'del') { if (at >= 0) { doc.trash.splice(at, 1); return true; } return false; }
    }
    if (o.e === 'archive') {
      doc.archive = Array.isArray(doc.archive) ? doc.archive : [];
      var aat = -1;
      for (i = 0; i < doc.archive.length; i++) {
        var ax = doc.archive[i] || {};
        if ((ax.id || ('arch-' + (+ax.year || 0))) === o.r) { aat = i; break; }
      }
      if (o.op === 'add') {
        if (!o.p) return false;
        if (aat < 0) { doc.archive.push(clone(o.p)); return true; }
        if (same(doc.archive[aat], o.p)) return false;
        doc.archive[aat] = clone(o.p); return true;
      }
      if (o.op === 'del') { if (aat >= 0) { doc.archive.splice(aat, 1); return true; } return false; }
    }
    if (o.e === 'review') {
      doc.reviews = Array.isArray(doc.reviews) ? doc.reviews : [];
      var rat = -1;
      for (i = 0; i < doc.reviews.length; i++) {
        if (doc.reviews[i] && doc.reviews[i].id === o.r) { rat = i; break; }
      }
      if (o.op === 'add') {
        if (!o.p) return false;
        if (rat < 0) { doc.reviews.push(clone(o.p)); return true; }
        if (same(doc.reviews[rat], o.p)) return false;
        doc.reviews[rat] = clone(o.p); return true;
      }
      if (o.op === 'del') { if (rat >= 0) { doc.reviews.splice(rat, 1); return true; } return false; }
    }
    return false;
  }

  /* ------------------------------------------------------------------ تطبيق العمليات + قواعد التضارب */

  function keyOf(o) {
    if (o.e === 'doc') return 'doc|' + o.f;
    if (o.op === 'delmark') return 'delmark|' + o.r;
    if (o.op === 'add' || o.op === 'del') return o.e + '|' + (o.a || '') + '|' + (o.r || '');
    return o.e + '|' + (o.a || '') + '|' + (o.r || '') + '|' + (o.f || '');
  }
  function entKey(o) { return o.e + '|' + (o.a || '') + '|' + (o.r || ''); }
  function sawOp(a, b) { return ((a.v || {})[b.d] || 0) >= b.s; }        // هل a شاف عملية b وقت ما عمل عمليته
  function concurrent(a, b) { return a.d !== b.d && !sawOp(a, b) && !sawOp(b, a); }
  function isNumOp(o) { return o.op === 'delta'; }

  function entityLabel(doc, o) {
    var acc = findAcc(doc, o.e === 'acc' ? o.r : o.a);
    var row = null;
    if (o.e === 'tx') {
      var found = findTxAnywhere(doc, o.r);
      if (found) { row = found.row; if (!acc) acc = found.acc; }
      else if (o.p && o.p.type) row = o.p;
    }
    var out = { acc: acc ? acc.name : '', row: '' };
    if (row) out.row = (row.type === 'pay' ? 'دفع' : row.type === 'ret' ? 'مرتجع' : row.type === 'open' ? 'رصيد سابق' : 'فاتورة') + ((row.type === 'inv' || row.type === 'open') && row.no ? ' ' + row.no : '') + ' — ' + (row.date || '');
    return out;
  }

  function currentValue(doc, o) {
    var i, acc = null, row = null;
    if (o.e === 'doc') return docGet(doc, o.f);
    if (o.e === 'archive') {
      var list = Array.isArray(doc.archive) ? doc.archive : [];
      for (i = 0; i < list.length; i++) {
        if ((list[i].id || ('arch-' + (+list[i].year || 0))) === o.r) return list[i];
      }
      return undefined;
    }
    for (i = 0; i < (doc.accounts || []).length; i++) if (doc.accounts[i].id === (o.e === 'acc' ? o.r : o.a)) { acc = doc.accounts[i]; break; }
    if (o.e === 'acc') return acc ? (o.f ? acc[o.f] : acc) : undefined;
    if (acc) for (i = 0; i < (acc.tx || []).length; i++) if (acc.tx[i].id === o.r) { row = acc.tx[i]; break; }
    if (!row) {   // الحركة اتنقلت أو حسابها اتدمج: دور عليها بمعرفها
      for (i = 0; i < (doc.accounts || []).length && !row; i++) {
        var txs = doc.accounts[i].tx || [];
        for (var j = 0; j < txs.length; j++) if (txs[j].id === o.r) { row = txs[j]; break; }
      }
    }
    if (!row) return undefined;
    return o.f ? row[o.f] : row;
  }

  function causalSort(ops) {
    var byKey = {}, indeg = {}, edges = {};
    ops.forEach(function (o) { if (o && o.d && o.s > 0) byKey[o.d + '|' + o.s] = o; });
    ops.forEach(function (o) {
      if (!o || !o.d || !(o.s > 0)) return;
      var k = o.d + '|' + o.s, deps = {};
      if (byKey[o.d + '|' + (o.s - 1)]) deps[o.d + '|' + (o.s - 1)] = 1;
      Object.keys(o.v || {}).forEach(function (d) {
        var s = (o.v || {})[d];
        if (s > 0 && byKey[d + '|' + s] && !(d === o.d && s >= o.s)) deps[d + '|' + s] = 1;
      });
      indeg[k] = Object.keys(deps).length;
      Object.keys(deps).forEach(function (dep) { (edges[dep] = edges[dep] || []).push(k); });
    });
    var ready = ops.filter(function (o) { return o && o.d && o.s > 0 && !indeg[o.d + '|' + o.s]; });
    var out = [], done = {};
    function cmp(a, b) { return (a.s - b.s) || String(a.d).localeCompare(String(b.d)); }
    while (ready.length) {
      ready.sort(cmp);
      var o = ready.shift(), k = o.d + '|' + o.s;
      if (done[k]) continue;
      done[k] = 1; out.push(o);
      (edges[k] || []).forEach(function (nk) { if (--indeg[nk] === 0) ready.push(byKey[nk]); });
    }
    ops.slice().sort(cmp).forEach(function (o) {   // دورة أو عملية ناقصة الشكل: في الآخر
      if (o && o.d && o.s > 0 && !done[o.d + '|' + o.s]) out.push(o);
    });
    return out;
  }

  function entityMissing(doc, o) {
    if (o.op === 'add' || o.op === 'del' || o.op === 'delmark' || o.e === 'doc' || o.e === 'trash' || o.e === 'close' || o.e === 'audit' || o.e === 'archive' || o.e === 'review') return false;
    return currentValue(doc, { e: o.e, a: o.a, r: o.r }) === undefined;
  }

  /* أيام انتماء حركة عملية ما: قبل التعديل وبعده (تغيير التاريخ/النوع
     ممكن ينقل الحركة ليوم مقفول أو يخرجها منه، والاتنين يهموا التقفيل). */
  function txOpDays(doc, op, pool) {
    if (!op || op.e !== 'tx') return [];
    var acc = findAcc(doc, op.a), tx = null;
    if (op.op === 'add') {
      tx = op.p;
      if (!acc && pool) {
        var addAcc = pool.filter(function (p) { return p.e === 'acc' && p.op === 'add' && p.r === op.a; })[0];
        if (addAcc) acc = addAcc.p;
      }
    } else {
      var found = findTxAnywhere(doc, op.r);
      if (found) { acc = found.acc; tx = found.row; }
      else if (op.op === 'del') tx = op.p;
    }
    if (!tx) return [];
    var days = [txBelongDay(acc, tx)];
    if (op.op === 'set' || op.op === 'delta') {
      var t2 = clone(tx);
      t2[op.f] = op.op === 'delta'
        ? round((num(op.o) ? op.o : (num(tx[op.f]) ? tx[op.f] : 0)) + op.x)
        : op.n;
      days.push(txBelongDay(acc, t2));
    }
    return days.filter(function (d, i) { return d && days.indexOf(d) === i; });
  }
  function closeRecordOf(doc, day) {
    var list = Array.isArray(doc.dayCloses) ? doc.dayCloses : [], best = null;
    list.forEach(function (r) {
      if (!r || r.day !== day) return;
      if (!best || (Number(r.rev) || 0) > (Number(best.rev) || 0) ||
          ((Number(r.rev) || 0) === (Number(best.rev) || 0) && r.status === 'closed' && best.status !== 'closed')) best = r;
    });
    return best;
  }
  function tombstone(doc, id, on) {
    doc.del = Array.isArray(doc.del) ? doc.del : [];
    if (on) { if (doc.del.indexOf(id) < 0) doc.del.push(id); }
    else doc.del = doc.del.filter(function (x) { return x !== id; });
  }
  function ensureTxRow(doc, accId, snap) {
    if (!snap || !snap.id) return false;
    if (findTxAnywhere(doc, snap.id)) return true;
    var acc = findAcc(doc, accId);
    if (!acc) return false;
    acc.tx = Array.isArray(acc.tx) ? acc.tx : [];
    acc.tx.push(clone(snap));
    return true;
  }
  function deleteTxRow(doc, txId) {
    var found = findTxAnywhere(doc, txId);
    if (!found) return false;
    found.acc.tx.splice(found.acc.tx.indexOf(found.row), 1);
    return true;
  }
  /* تنفيذ قرار تعارض نقل ضد تعديل: حركة واحدة بس بعد أي اختيار.
     chosen=null يعني اختيار النقل/الحذف: المنقولة فقط بقيمتها.
     غير كده اختيار إبقاء التعديل: التعديل يطبق على المنقولة في حسابها
     الهدف والأصل يتحذف. */
  function executeMoveChoice(doc, c, chosen) {
    var mv = c.move || {};
    var snap = c.moveSnap || null;
    if (snap && !findTxAnywhere(doc, mv.newId)) ensureTxRow(doc, mv.toAcc, snap);
    var found = findTxAnywhere(doc, mv.newId);
    if (found && chosen !== null && chosen !== undefined && c.f) found.row[c.f] = chosen;
    deleteTxRow(doc, c.r);
    tombstone(doc, c.r, true);
    if (mv.newId) tombstone(doc, mv.newId, false);
    return true;
  }
  /* تنفيذ قرار تعارض تقفيل ضد حركة: keepTx يعني تغيير الحركة يفضل واليوم
     يتعاد فتحه للمراجعة؛ غير كده التقفيل يفضل وتغيير الحركة يتراجع
     (إضافة تتحذف، تعديل يرجع لقيمته الأصلية، حذف يتراجع). */
  function executeCloseTx(doc, c, keepTx, resolveOp) {
    var rec = closeRecordOf(doc, c.day);
    if (keepTx) {
      if (c.txKind === 'add') ensureTxRow(doc, c.a, c.snap);
      else if (c.txKind === 'edit') {
        var f1 = findTxAnywhere(doc, c.r);
        if (!f1 && c.snap) { ensureTxRow(doc, c.a, c.snap); f1 = findTxAnywhere(doc, c.r); }
        if (f1 && c.f && same(f1.row[c.f], c.original)) f1.row[c.f] = clone(c.newVal);
      } else if (c.txKind === 'del') { deleteTxRow(doc, c.r); tombstone(doc, c.r, true); }
      if (rec && rec.status === 'closed') {
        rec.status = 'open';
        rec.rev = (Number(rec.rev) || 0) + 1;
        rec.reopenedAt = (resolveOp && resolveOp.t) || Date.now();
        rec.reopenedBy = (resolveOp && (resolveOp.by || resolveOp.d)) || '';
        rec.reopenReason = 'تعارض مزامنة: حركة وصلت ليوم مقفول';
        rec.history = Array.isArray(rec.history) ? rec.history : [];
        rec.history.push({ act: 'reopen', at: rec.reopenedAt, by: rec.reopenedBy, reason: rec.reopenReason });
        rec.history = rec.history.slice(-50);
      }
    } else {
      if (c.txKind === 'add') { deleteTxRow(doc, c.r); tombstone(doc, c.r, true); }
      else if (c.txKind === 'edit') {
        var f2 = findTxAnywhere(doc, c.r);
        if (f2 && c.f && same(f2.row[c.f], c.newVal)) f2.row[c.f] = clone(c.original);
        else if (!f2 && c.snap) {
          var s2 = clone(c.snap);
          if (c.f) s2[c.f] = clone(c.original);
          ensureTxRow(doc, c.a, s2);
        }
      } else if (c.txKind === 'del') { ensureTxRow(doc, c.a, c.snap); tombstone(doc, c.r, false); }
    }
    return true;
  }
  function closeTxKeepTx(c, o, chosen) {
    if (o.choice === 'tx') return true;
    if (o.choice === 'close') return false;
    if (chosen === 'tx') return true;
    if (chosen === 'closed') return false;
    return o.choice === 'b';
  }

  function applyOps(doc, ops, applied, ctx) {
    var out = clone(doc) || { accounts: [] };
    applied = applied || {};
    ctx = ctx || {};
    var conflicts = ctx.conflicts || [];
    var resolutions = ctx.resolutions || [];
    var changed = false, seen = {}, fresh = [], pendingOps = [], resolvedCids = {};
    /* أصل منقول -> نسخته: من قرارات سابقة وتعـارضات قائمة وذاكرة المحرك */
    var alias = {};
    Object.keys(ctx.aliases || {}).forEach(function (k) { alias[k] = ctx.aliases[k]; });
    resolutions.forEach(function (r) { if (r.moveFrom && r.moveTo) alias[r.moveFrom] = r.moveTo; });
    conflicts.forEach(function (c) {
      if (c.kind === 'del-edit' && c.move && c.move.newId) alias[c.r] = { a: c.move.toAcc, r: c.move.newId };
    });

    /* ترتيب سببي: العملية بعد اللي شافتها (v) وبعد اللي قبلها من نفس الجهاز.
       الترتيب برقم التسلسل بس كان بيطبق حذف/تعديل قبل الإضافة اللي اعتمد عليها،
       فالمحذوف يرجع والتعديل يضيع. */
    var pendingFilter = (ops || []).filter(function (o) {
      if (!o || !o.d || !(o.s > 0)) return false;
      var k0 = o.d + '|' + o.s;
      if (seen[k0] || ((applied[o.d] || 0) >= o.s && !(ctx.pendingIds || {})[o.d + '-' + o.s])) return false;
      seen[k0] = 1;
      return true;
    });
    fresh = causalSort(pendingFilter);

    /* حاجز التصفير: عملية بيانات ما شافتش التصفير (جهاز قديم أو كان
       مقطوع) بتتسجل مطبقة وتترمي، فالممسوح ما يرجعش ولا يعمل تعارض.
       الحاجز من عمليات reset في الدفعة أو من ذاكرة المحرك لتصفير اتطبق
       قبل كده. والتعارضات والقرارات القديمة بتتمسح مع التصفير. */
    var resetOps = fresh.filter(function (o) { return o.op === 'reset'; });
    var barriers = resetOps.slice();
    if (ctx.barrier && ctx.barrier.d && ctx.barrier.s &&
        !barriers.some(function (r) { return r.d === ctx.barrier.d && r.s === ctx.barrier.s; })) {
      barriers.push(ctx.barrier);
    }
    var resetApplied = null;
    if (barriers.length) {
      fresh = fresh.filter(function (o) {
        if (preResetDataOp(o, barriers)) {
          applied[o.d] = Math.max(applied[o.d] || 0, o.s);
          return false;
        }
        return true;
      });
    }

    /* قرارات الحل الأول: بتشيل التضارب وبتحدد القيمة */
    fresh.filter(function (o) { return o.op === 'resolve'; }).forEach(function (o) {
      var at = -1;
      for (var j = 0; j < conflicts.length; j++) if (conflicts[j].id === o.cid) { at = j; break; }
      if (at >= 0) {
        var c = conflicts[at];
        var chosen0 = o.value;
        if (c.kind === 'dup-name') {
          ensureAccount(out, c.pA); ensureAccount(out, c.pB);
          if (o.choice === 'merge') mergeAccounts(out, c.idA, c.idB);
        } else if (c.kind === 'close-tx') {
          var keepTx = closeTxKeepTx(c, o, chosen0);
          executeCloseTx(out, c, keepTx, o);
          if (keepTx) {
            /* اليوم اتفتح للمراجعة: تعارضات تقفيل تانية لنفس اليوم ما عادش ليها معنى */
            conflicts = conflicts.filter(function (x) { return !(x.kind === 'close-tx' && x.day === c.day && x.id !== c.id); });
            at = conflicts.indexOf(c);
          }
        } else if (o.choice === 'a' || o.choice === 'b' || o.choice === 'custom') {
          var chosen = o.value;
          if (chosen === undefined || chosen === null) chosen = (o.choice === 'a' ? c.valA : c.valB);
          if (c.kind === 'del-edit' && c.move) {
            executeMoveChoice(out, c, chosen);
            alias[c.r] = { a: c.move.toAcc, r: c.move.newId };
          } else if (c.kind === 'del-edit' && chosen === null) {
            applyOne(out, { op: 'del', e: c.e, a: c.a, r: c.r });   // اختيار الحذف يحذف فعليًا
          } else if (c.kind === 'del-edit') {
            ensureEntity(out, c);                                    // اختيار الإبقاء يرجّع الكيان بالتعديل
            if (c.f) setPath(out, c, chosen);
            if (Array.isArray(out.del)) out.del = out.del.filter(function (x) { return x !== c.r; });
          } else {
            setPath(out, c, chosen);
          }
        }
        conflicts.splice(at, 1);
        resolvedCids[o.cid] = 1;
        resolutions.push({ cid: o.cid, kind: c.kind, e: c.e, a: c.a, r: c.r, f: c.f, acc: c.accName, row: c.rowName, field: c.field, choice: o.choice, value: o.value !== undefined ? o.value : null, by: o.by || o.d, t: o.t || 0, v: clone(o.v || {}), consumed: clone(o.consumed || []),
          moveFrom: c.move ? c.r : null, moveTo: c.move ? { a: c.move.toAcc, r: c.move.newId } : null, day: c.day || null });
        changed = true;
      } else if (o.kind) {
        /* سجل التعارض مش عند الجهاز ده أو بزوج مختلف: القرار نفسه يتنفذ */
        if (o.kind === 'dup-name') {
          if (o.choice === 'merge' && mergeAccounts(out, o.idA, o.idB)) changed = true;
        } else if (o.kind === 'close-tx') {
          var keepTx2 = closeTxKeepTx(o, o, o.value);
          executeCloseTx(out, { day: o.day, txKind: o.txKind, a: o.a, r: o.r, f: o.f, snap: o.snap, original: o.orig, newVal: o.newVal }, keepTx2, o);
          if (keepTx2) conflicts = conflicts.filter(function (x) { return !(x.kind === 'close-tx' && x.day === o.day); });
          changed = true;
        } else if (o.kind === 'del-edit' && o.move) {
          executeMoveChoice(out, { r: o.r, f: o.f, move: o.move, moveSnap: o.moveSnap }, o.value === undefined ? null : o.value);
          alias[o.r] = { a: o.move.toAcc, r: o.move.newId };
          changed = true;
        } else if (o.kind === 'del-edit' && (o.value === null || o.value === undefined)) {
          if (applyOne(out, { op: 'del', e: o.e, a: o.a, r: o.r })) changed = true;
          out.del = Array.isArray(out.del) ? out.del : [];
          if (out.del.indexOf(o.r) < 0) out.del.push(o.r);
        } else if (o.kind === 'del-edit') {
          ensureEntity(out, o);
          if (o.f) setPath(out, o, o.value);
          if (Array.isArray(out.del)) out.del = out.del.filter(function (x) { return x !== o.r; });
          changed = true;
        } else if (o.e) {
          if (setPath(out, o, o.value)) changed = true;
        }
        resolvedCids[o.cid] = 1;
        if (!resolutions.some(function (r) { return r.cid === o.cid; })) {
          resolutions.push({ cid: o.cid, kind: o.kind, e: o.e, a: o.a, r: o.r, f: o.f, choice: o.choice, value: o.value !== undefined ? o.value : null, by: o.by || o.d, t: o.t || 0, v: clone(o.v || {}), consumed: clone(o.consumed || []),
            moveFrom: o.move ? o.r : null, moveTo: o.move ? { a: o.move.toAcc, r: o.move.newId } : null, day: o.day || null });
        }
        /* تعارضات تانية على نفس الحقل/الكيان اتحسمت بالقرار ده */
        for (var k = conflicts.length - 1; k >= 0; k--) {
          var cc = conflicts[k];
          if ((cc.e === o.e && cc.a === o.a && cc.r === o.r && (cc.f === o.f || cc.kind === 'del-edit' || o.kind === 'del-edit')) ||
              (cc.kind === 'close-tx' && o.kind === 'close-tx' && cc.day === o.day && cc.r === o.r)) conflicts.splice(k, 1);
        }
      }
      applied[o.d] = Math.max(applied[o.d] || 0, o.s);
    });

    var dataOps = fresh.filter(function (o) { return o.op !== 'resolve' && o.op !== 'conflict'; });
    var held = {};   // مفاتيح واقفة على تضارب في الدفعة دي

    for (var n = 0; n < dataOps.length; n++) {
      var op = dataOps[n];
      var key = keyOf(op), ek = entKey(op);
      var opTag = op.d + '-' + op.s;
      if (resolutions.some(function (r) { return (r.consumed || []).indexOf(opTag) >= 0; })) {
        applied[op.d] = Math.max(applied[op.d] || 0, op.s); continue;   // فرق لاحق انعكس أصلًا في قيمة الحل المعدّلة
      }
      /* عملية من زوج تعارض اتحل ووصلت مع قراره في نفس الدفعة: القرار
         نفسه جسّدها، وإعادة تطبيقها ممكن تلغي القرار (تعديل أصل منقول
         يرجع فوق اختيار النقل، أو إضافة حركة يوم مقفول ترجع بعد حذفها).
         عملية التقفيل نفسها لا تُبتلع عشان سجل اليوم يوصل كامل. */
      if (resolutions.some(function (r) {
        if (!r.cid || String(r.cid).indexOf(opTag) < 0) return false;
        if (r.kind === 'close-tx') return op.e === 'tx';
        if (r.kind === 'del-edit') return true;
        if (r.kind === 'num-opposite' || r.kind === 'text') {
          return op.op === 'set' || op.op === 'delta' || op.e === 'archive';
        }
        return false;
      })) {
        applied[op.d] = Math.max(applied[op.d] || 0, op.s); continue;
      }
      if ((ctx.pendingIds || {})[opTag] && Object.keys(resolvedCids).some(function (cid) { return cid.indexOf(opTag) >= 0; })) {
        applied[op.d] = Math.max(applied[op.d] || 0, op.s); continue;   // تعارضها اتحل: القرار هو المرجع
      }
      if (held[key] || held[ek]) { pendingOps.push(op); applied[op.d] = Math.max(applied[op.d] || 0, op.s); continue; }

      /* هل فيه عملية تانية من جهاز تاني على نفس الحقل/الكيان ومحدش شاف التاني؟ */
      var pool = dataOps.slice(0, n).concat(ctx.localOps || []);
      var poolAll = dataOps.concat(ctx.localOps || []);
      var rivals = pool.filter(function (p) {
        if (p.d === op.d) return false;
        if (p.e === 'trash' || op.e === 'trash' || p.e === 'audit' || op.e === 'audit' || p.e === 'review' || op.e === 'review') return false;
        /* تقفيل يوم ضد إضافة/تعديل/حذف حركة تنتمي لنفس اليوم */
        if ((op.e === 'close' && p.e === 'tx') || (op.e === 'tx' && p.e === 'close')) {
          var closeOp = op.e === 'close' ? op : p;
          var txOp = op.e === 'tx' ? op : p;
          if (!closeOp.p || closeOp.p.status !== 'closed') return false;
          return txOpDays(out, txOp, poolAll).indexOf(closeOp.r) >= 0;
        }
        if (op.e === 'close' || p.e === 'close') return false;
        /* settings كاملة من إصدار أقدم ضد حقل مستقل */
        if (op.e === 'doc' && p.e === 'doc' && op.f && p.f &&
            (op.f.indexOf(p.f + '.') === 0 || p.f.indexOf(op.f + '.') === 0)) return true;
        if (keyOf(p) === key) return true;
        var pEnt = (p.op === 'add' || p.op === 'del'), oEnt = (op.op === 'add' || op.op === 'del');
        if (pEnt && oEnt && entKey(p) === ek) return true;
        if (op.op === 'del' && keyOf(p).indexOf(ek + '|') === 0) return true;
        if (p.op === 'del' && keyOf(op).indexOf(entKey(p) + '|') === 0) return true;
        if (op.op === 'add' && p.op === 'add' && op.e === 'acc' && p.e === 'acc') {
          var n1 = String(((op.p || {}).name) || '').trim(), n2 = String(((p.p || {}).name) || '').trim();
          if (n1 && n1 === n2) return true;
        }
        return false;
      }).filter(function (p) {
        if (!concurrent(p, op)) return false;
        var cid1 = 'c:' + p.d + '-' + p.s + ':' + op.d + '-' + op.s;
        var cid2 = 'c:' + op.d + '-' + op.s + ':' + p.d + '-' + p.s;
        return !resolutions.some(function (r) {
          return r.cid === cid1 || r.cid === cid2 ||
            (r.e === op.e && (r.a || '') === (op.a || '') && (r.r || '') === (op.r || '') && r.f === op.f &&
              ((ctx.pendingIds || {})[op.d + '-' + op.s] ||
               String(r.cid || '').indexOf(p.d + '-' + p.s) >= 0 ||
               (r.v && (r.v[p.d] || 0) >= p.s && (r.v[op.d] || 0) >= op.s)));
        });
      });

      var closeConflictMade = false;
      if (rivals.length) {
        /* منافس التقفيل له أولوية العرض لو اختلط بمنافسين تانيين */
        var other = rivals.filter(function (p) { return p.e === 'close' || op.e === 'close'; })[0] ||
          rivals[rivals.length - 1];
        var verdict = decide(out, other, op);
        if (verdict === 'conflict') {
          var rec = makeConflict(out, other, op, poolAll);
          var known = false;
          for (var q = 0; q < conflicts.length; q++) if (conflicts[q].id === rec.id) known = true;
          if (!known) conflicts.push(rec);
          if (rec.kind === 'close-tx') {
            /* الحركة والتقفيل الاتنين يفضلوا موجودين لحد القرار: لا دمج
               صامت ولا حركة ضايعة، والقرار يفتح اليوم أو يرجّع الحركة. */
            closeConflictMade = true;
            if (!entityMissing(out, op) && applyOne(out, op, false, alias)) changed = true;
            else if (entityMissing(out, op)) pendingOps.push(op);
            applied[op.d] = Math.max(applied[op.d] || 0, op.s);
            continue;
          }
          held[key] = 1;
          if (rec.kind === 'del-edit' || rec.kind === 'dup-name') held[ek] = 1;
          if (rec.kind === 'del-edit' && rec.move) {
            alias[rec.r] = { a: rec.move.toAcc, r: rec.move.newId };
            held['tx|' + rec.move.toAcc + '|' + rec.move.newId] = 1;   // إضافة المنقولة تستنى القرار
            /* الأصل والمنقولة الاتنين في البيانات والمنقولة لسه بحالتها
               وقت النقل: شيل النسخة المكررة لحد القرار (محفوظة في السجل) */
            var origHere = findTxAnywhere(out, rec.r);
            var movedHere = findTxAnywhere(out, rec.move.newId);
            if (origHere && movedHere && rec.moveSnap && same(movedHere.row, rec.moveSnap)) {
              deleteTxRow(out, rec.move.newId);
              changed = true;
            }
          }
          applied[op.d] = Math.max(applied[op.d] || 0, op.s);
          continue;
        }
      }
      var appliedNow = false;
      var preDays = op.e === 'tx' ? txOpDays(out, op, poolAll) : [];
      if (entityMissing(out, op) && !(alias[op.r] && (op.op === 'set' || op.op === 'delta'))) pendingOps.push(op);
      else if (applyOne(out, op, !!(ctx.pendingIds || {})[opTag] && resolutions.some(function (r) {
        return r.e === op.e && (r.a || '') === (op.a || '') && (r.r || '') === (op.r || '') && r.f === op.f;
      }), alias)) { changed = true; appliedNow = true; }
      /* احتياطي تقفيل: تغيير حركة وقع في يوم مقفول في البيانات الحالية
         وعملية التقفيل نفسها مش في مجموعة المنافسين (سجل محلي قديم أو
         إصدار أقدم تجاوز الحارس). يتعلم كتعارض مراجعة بدل الدمج الصامت. */
      if (appliedNow && op.e === 'tx' && !closeConflictMade) {
        var daysNow = preDays;
        for (var di = 0; di < daysNow.length; di++) {
          var crec = closeRecordOf(out, daysNow[di]);
          if (!crec || crec.status !== 'closed') continue;
          /* التقفيل نفسه شاف الحركة قبل ما يقفل: وصولها المتأخر هنا مش تعارض.
             وعملية تقفيل/إعادة فتح من نفس جهاز الحركة في نفس الدفعة تعني إن
             تسلسل الجهاز ده (فتح ثم إضافة ثم قفل مثلًا) هو اللي يحكم. */
          var closeSawTx = poolAll.some(function (p) {
            return p.e === 'close' && p.r === daysNow[di] &&
              ((p.p && p.p.status === 'closed' && sawOp(p, op)) || p.d === op.d);
          });
          if (closeSawTx) continue;
          var cidFb = 'c:close-' + daysNow[di] + ':' + opTag;
          var already = conflicts.some(function (x) { return x.id === cidFb; }) ||
            resolutions.some(function (r) {
              return r.cid === cidFb || (r.kind === 'close-tx' && r.day === daysNow[di] && r.r === op.r &&
                String(r.cid || '').indexOf(opTag) >= 0);
            });
          if (!already) {
            conflicts.push(makeConflict(out,
              { op: 'add', e: 'close', r: daysNow[di], d: '', s: 0, t: crec.closedAt || 0, p: clone(crec) },
              op, poolAll));
          }
          break;
        }
      }
      applied[op.d] = Math.max(applied[op.d] || 0, op.s);
    }

    if (resetOps.length) {
      var lastReset = resetOps[resetOps.length - 1];
      resetApplied = { d: lastReset.d, s: lastReset.s, id: (lastReset.p && lastReset.p.id) || lastReset.r };
      conflicts = []; resolutions = []; alias = {};
      pendingOps = pendingOps.filter(function (o) { return !preResetDataOp(o, barriers); });
    }
    pendingOps = pendingOps.filter(function (o) {
      if (!entityMissing(out, o)) return true;
      if (alias[o.r] && findTxAnywhere(out, alias[o.r].r)) return true;   // التعديل له نسخة منقولة يروح لها
      var del = Array.isArray(out.del) ? out.del : [];
      return del.indexOf(o.r) < 0 && del.indexOf(o.a) < 0;   // الكيان اتحذف واتحل: العملية ما عادش ليها مكان
    });
    if (pendingOps.length && Object.keys(resolvedCids).length) {
      var retryIds = {};
      pendingOps.forEach(function (o) { retryIds[o.d + '-' + o.s] = 1; });
      var retry = applyOps(out, pendingOps, applied, {
        conflicts: conflicts, resolutions: resolutions, localOps: ctx.localOps || [], pendingIds: retryIds, retryAfterResolve: true, aliases: alias
      });
      return { doc: retry.doc, applied: retry.applied, changed: changed || retry.changed,
        conflicts: retry.conflicts, resolutions: retry.resolutions, pending: retry.pending,
        reset: resetApplied || retry.reset || null };
    }
    return { doc: out, applied: applied, changed: changed, conflicts: conflicts, resolutions: resolutions, pending: pendingOps, reset: resetApplied };
  }

  function finalValue(doc, o) {
    if (isNumOp(o)) {
      var base = num(o.o) ? o.o : (num(currentValue(doc, o)) ? currentValue(doc, o) : null);
      return base == null ? null : round(base + o.x);
    }
    if (o.op === 'del') return null;
    if (o.op === 'add') return o.p || {};
    return o.n;
  }
  /* 'ok' = مفيش مشكلة (اتفاق أو دمج آمن)، 'conflict' = محتاج قرار صريح.
     الرقم المتزامن لا يُجمع أبدًا: نفس القيمة النهائية اتفاق، وغيرها قرار. */
  function decide(doc, a, b) {
    if ((a.e === 'close' && b.e === 'tx') || (a.e === 'tx' && b.e === 'close')) return 'conflict';
    if (a.op === 'del' || b.op === 'del') {
      if (a.op === 'del' && b.op === 'del') return 'ok';
      return 'conflict';                                   // حذف ضد تعديل
    }
    if (a.op === 'add' && b.op === 'add') {
      var na = a.e === 'acc' ? (a.p || {}).name : null;
      var nb = b.e === 'acc' ? (b.p || {}).name : null;
      if (a.e === 'acc' && b.e === 'acc' && a.r !== b.r && na && nb && String(na).trim() === String(nb).trim()) return 'conflict';   // نفس الاسم
      if (a.e === 'archive' && b.e === 'archive' && a.r === b.r && !same(a.p, b.p)) return 'conflict';
      return 'ok';
    }
    if (a.e === 'doc' && b.e === 'doc' && a.op === 'set' && b.op === 'set' && a.f !== b.f) {
      /* settings كاملة (إصدار أقدم) ضد حقل مستقل: قارن الحقل نفسه */
      var whole = a.f.indexOf('.') < 0 ? a : b;
      var part = whole === a ? b : a;
      var field = part.f.split('.').slice(1).join('.');
      return same(isPlain(whole.n) ? whole.n[field] : undefined, part.n) ? 'ok' : 'conflict';
    }
    if ((isNumOp(a) || a.op === 'set') && (isNumOp(b) || b.op === 'set')) {
      return same(finalValue(doc, a), finalValue(doc, b)) ? 'ok' : 'conflict';
    }
    if (a.op === 'delmark' || b.op === 'delmark') return 'ok';
    return 'ok';
  }

  function makeConflict(doc, a, b, pool) {
    pool = pool || [];
    /* تعارض تقفيل: شكل صريح، A دايمًا جهة التقفيل وB جهة الحركة */
    if ((a.e === 'close' && b.e === 'tx') || (a.e === 'tx' && b.e === 'close')) {
      var closeOp = a.e === 'close' ? a : b;
      var txOp = a.e === 'tx' ? a : b;
      var labC = entityLabel(doc, txOp);
      var txKind = txOp.op === 'add' ? 'add' : txOp.op === 'del' ? 'del' : 'edit';
      var snapC = null;
      if (txKind === 'add' || txKind === 'del') snapC = clone(txOp.p || null);
      else {
        var foundC = findTxAnywhere(doc, txOp.r);
        snapC = foundC ? clone(foundC.row) : null;
        if (snapC && txOp.f) snapC[txOp.f] = clone(finalValue(doc, txOp));
      }
      return {
        id: closeOp.d && closeOp.s
          ? 'c:' + [closeOp.d + '-' + closeOp.s, txOp.d + '-' + txOp.s].sort().join(':')
          : 'c:close-' + closeOp.r + ':' + txOp.d + '-' + txOp.s,
        kind: 'close-tx', e: 'tx', a: txOp.a || '', r: txOp.r || '', f: txOp.f || '',
        day: closeOp.r, txKind: txKind,
        snap: snapC,
        accName: labC.acc, rowName: labC.row,
        field: txOp.f || '',
        original: txKind === 'edit' ? clone(txOp.o) : null,
        newVal: txKind === 'edit' ? clone(finalValue(doc, txOp)) : (txKind === 'add' ? clone(txOp.p) : null),
        closeDev: closeOp.d || '', closeBy: (closeOp.p && closeOp.p.closedBy) || '',
        txDev: txOp.d,
        devA: closeOp.d || '', valA: 'closed', tsA: closeOp.t || (closeOp.p && closeOp.p.closedAt) || 0,
        devB: txOp.d, valB: 'tx', tsB: txOp.t || 0,
        idA: '', idB: '', pA: null, pB: null, nameA: '', nameB: '',
        at: Date.now()
      };
    }
    if (String(a.d) > String(b.d)) { var sw = a; a = b; b = sw; }
    var lab = entityLabel(doc, b);
    var kind = 'text';
    if (a.op === 'del' || b.op === 'del') kind = 'del-edit';
    else if (a.op === 'add' && b.op === 'add' && a.e === 'acc') kind = 'dup-name';
    else if ((isNumOp(a) || a.op === 'set') && (isNumOp(b) || b.op === 'set') &&
             (typeof finalValue(doc, a) === 'number' || typeof finalValue(doc, b) === 'number')) kind = 'num-opposite';
    /* settings كاملة ضد حقل: القيمة المعروضة هي قيمة الحقل نفسه */
    var partOp = null, wholeOp = null;
    if (a.e === 'doc' && b.e === 'doc' && a.f !== b.f) {
      wholeOp = a.f.indexOf('.') < 0 ? a : b;
      partOp = wholeOp === a ? b : a;
    }
    var val = function (o) {
      if (wholeOp && o === wholeOp && partOp) {
        var field = partOp.f.split('.').slice(1).join('.');
        return isPlain(o.n) ? clone(o.n[field]) : undefined;
      }
      return clone(finalValue(doc, o));
    };
    var editOp = a.op === 'del' ? b : a;
    var delOp = a.op === 'del' ? a : (b.op === 'del' ? b : null);
    var snap = null;
    if (kind === 'del-edit') {
      var curEnt = currentValue(doc, { e: editOp.e, a: editOp.a, r: editOp.r });
      snap = clone(curEnt && typeof curEnt === 'object' ? curEnt : (delOp && delOp.p) || null);
      if (snap && editOp.f) snap[editOp.f] = val(editOp);
    }
    /* نقل ضد تعديل: الحذف هنا نص نقل، والنسخة المنقولة معروفة بهويتها */
    var move = null, moveSnap = null;
    if (kind === 'del-edit' && delOp && delOp.e === 'tx' && (editOp.op === 'set' || editOp.op === 'delta')) {
      var addOp = pool.filter(function (p) {
        return p.e === 'tx' && p.op === 'add' &&
          (p.mvFrom === delOp.r || (p.p && p.p.movedFrom === delOp.r) || (delOp.mv && p.r === delOp.mv));
      })[0];
      var movedHere = null;
      (doc.accounts || []).forEach(function (acc) {
        (acc.tx || []).forEach(function (t) {
          if (t && t.movedFrom === delOp.r) movedHere = { acc: acc, row: t };
        });
      });
      if (addOp || movedHere) {
        var toAcc = addOp ? addOp.a : movedHere.acc.id;
        var newId = addOp ? addOp.r : movedHere.row.id;
        var fromAccObj = findAcc(doc, delOp.a);
        var toAccObj = findAcc(doc, toAcc);
        move = {
          fromAcc: delOp.a || '', toAcc: toAcc, newId: newId,
          fromAccName: fromAccObj ? fromAccObj.name : '',
          toAccName: toAccObj ? toAccObj.name : ''
        };
        var curMoved = findTxAnywhere(doc, newId);
        moveSnap = clone(curMoved ? curMoved.row : (addOp && addOp.p) || null);
      }
    }
    var recField = partOp ? partOp.f : (editOp.f || '');
    return {
      id: 'c:' + [a.d + '-' + a.s, b.d + '-' + b.s].sort().join(':'),
      kind: kind, e: editOp.e, a: editOp.a || '', r: editOp.r || '', f: recField,
      snap: snap, move: move, moveSnap: moveSnap,
      accName: lab.acc, rowName: lab.row,
      field: recField,
      original: partOp ? clone(partOp.o) : (a.o !== undefined ? clone(a.o) : clone(currentValue(doc, b))),
      devA: a.d, valA: val(a), tsA: a.t || 0,
      devB: b.d, valB: val(b), tsB: b.t || 0,
      idA: a.op === 'add' ? a.r : '', idB: b.op === 'add' ? b.r : '',
      pA: a.op === 'add' ? clone(a.p) : null, pB: b.op === 'add' ? clone(b.p) : null,
      nameA: a.op === 'add' ? (a.p || {}).name : '', nameB: b.op === 'add' ? (b.p || {}).name : '',
      at: Date.now()
    };
  }

  function setPath(doc, c, value) {
    var i, acc = null, row = null;
    if (c.e === 'doc') { docSet(doc, c.f, clone(value)); return true; }
    if (c.e === 'archive') {
      doc.archive = Array.isArray(doc.archive) ? doc.archive : [];
      for (i = 0; i < doc.archive.length; i++) {
        if ((doc.archive[i].id || ('arch-' + (+doc.archive[i].year || 0))) === c.r) {
          if (value == null) doc.archive.splice(i, 1);
          else doc.archive[i] = clone(value);
          return true;
        }
      }
      if (value != null) { doc.archive.push(clone(value)); return true; }
      return false;
    }
    for (i = 0; i < (doc.accounts || []).length; i++) if (doc.accounts[i].id === (c.e === 'acc' ? c.r : c.a)) { acc = doc.accounts[i]; break; }
    if (c.e === 'acc') { if (!acc) return false; acc[c.f] = value; return true; }
    if (acc) for (i = 0; i < (acc.tx || []).length; i++) if (acc.tx[i].id === c.r) { row = acc.tx[i]; break; }
    if (!row) for (i = 0; i < (doc.accounts || []).length && !row; i++) {
      var txs = doc.accounts[i].tx || [];
      for (var j = 0; j < txs.length; j++) if (txs[j].id === c.r) { row = txs[j]; break; }
    }
    if (!row) return false;
    row[c.f] = value; return true;
  }

  function ensureEntity(doc, c) {
    if (!c.snap) return;
    if (c.e === 'archive') {
      doc.archive = Array.isArray(doc.archive) ? doc.archive : [];
      var exists = doc.archive.some(function (x) {
        return (x.id || ('arch-' + (+x.year || 0))) === c.r;
      });
      if (!exists) doc.archive.push(clone(c.snap));
      return;
    }
    doc.accounts = Array.isArray(doc.accounts) ? doc.accounts : [];
    if (c.e === 'acc') { ensureAccount(doc, c.snap); return; }
    if (c.e !== 'tx') return;
    var acc = null;
    for (var i = 0; i < doc.accounts.length; i++) if (doc.accounts[i].id === c.a) { acc = doc.accounts[i]; break; }
    if (!acc) return;
    acc.tx = Array.isArray(acc.tx) ? acc.tx : [];
    for (var j = 0; j < acc.tx.length; j++) if (acc.tx[j].id === c.r) return;
    acc.tx.push(clone(c.snap));
  }

  function ensureAccount(doc, p) {
    if (!p || !p.id) return;
    doc.accounts = Array.isArray(doc.accounts) ? doc.accounts : [];
    for (var i = 0; i < doc.accounts.length; i++) if (doc.accounts[i].id === p.id) return;
    doc.accounts.push(clone(p));
  }

  function mergeAccounts(doc, idA, idB) {
    var a = null, b = null, i;
    for (i = 0; i < (doc.accounts || []).length; i++) {
      if (doc.accounts[i].id === idA) a = doc.accounts[i];
      if (doc.accounts[i].id === idB) b = doc.accounts[i];
    }
    if (!a || !b || a === b) return false;
    a.tx = Array.isArray(a.tx) ? a.tx : [];
    var have = {};
    a.tx.forEach(function (t) { have[t.id] = 1; });
    (b.tx || []).forEach(function (t) { if (!have[t.id]) a.tx.push(t); });
    doc.accounts.splice(doc.accounts.indexOf(b), 1);
    return true;
  }

  /* ------------------------------------------------------------------ المحرك */

  function create(cfg) {
    cfg = cfg || {};
    var drive = cfg.drive;
    if (!drive) throw new Error('PharmacyOps needs a drive');
    var device = String(cfg.deviceId || 'dev');
    var dataName = cfg.dataName || 'ledger-data.json';
    var pollMs = cfg.pollMs || 2500;
    var snapEvery = cfg.snapEvery || SNAP_EVERY;
    var pushDelay = cfg.pushDelay || 800;
    var KEY = cfg.key || 'ledger-ops-v1';
    var OK = KEY + '-outbox';
    var BK = KEY + '-base';
    var storeGet = cfg.storeGet || function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
    var storeSet = cfg.storeSet || function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } };
    var now = cfg.now || function () { return Date.now(); };

    var status = { phase: 'off', lastAt: null, lastResult: 'none', pending: false, conflict: null, error: null, device: device };
    var enabled = false, busy = false, paused = false, timer = null, pushTimer = null, fails = 0;
    var generation = 0, activeGen = null;   // إيقاف/إعادة تشغيل: دورة قديمة ما تكتبش بعد ما اتوقفت
    var cache = {};                 // name -> {version, text, parsed}
    var base = null;                // نسخة البيانات وقت آخر توليد عمليات (محفوظة: إعادة التشغيل ما تنساش تعديل لسه ما اتسجلش)
    try { var storedBase = JSON.parse(storeGet(BK) || 'null'); if (storedBase && Array.isArray(storedBase.accounts)) base = storedBase; } catch (e) { }
    function setBase(doc) {
      if (activeGen !== null && activeGen !== generation) return;
      base = clone(doc);
      try { storeSet(BK, JSON.stringify(base)); } catch (e) { }
    }
    var logLines = [];              // سجل المزامنة اللي بيتعرض للمستخدم

    function loadMeta() {
      var m = null;
      try { m = JSON.parse(storeGet(KEY) || 'null'); } catch (e) { m = null; }
      if (!m || typeof m !== 'object') m = {};
      if (m.device !== device) { m = { device: device, seq: 0, uploaded: 0, applied: {} }; }
      m.applied = m.applied || {};
      m.conflicts = Array.isArray(m.conflicts) ? m.conflicts : [];
      m.resolutions = Array.isArray(m.resolutions) ? m.resolutions : [];
      m.pendingOps = Array.isArray(m.pendingOps) ? m.pendingOps : [];
      m.aliases = isPlain(m.aliases) ? m.aliases : {};
      if (typeof m.seq !== 'number') m.seq = 0;
      if (typeof m.uploaded !== 'number') m.uploaded = 0;
      return m;
    }
    var meta = loadMeta();

    function saveMeta() { if (activeGen !== null && activeGen !== generation) return; storeSet(KEY, JSON.stringify(meta)); }
    function loadOutbox() {
      var o = null;
      try { o = JSON.parse(storeGet(OK) || 'null'); } catch (e) { o = null; }
      return Array.isArray(o) ? o : [];
    }
    function saveOutbox() { if (activeGen !== null && activeGen !== generation) return; storeSet(OK, outbox.length ? JSON.stringify(outbox) : null); }
    var outbox = loadOutbox();

    function emit(patch) {
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) status[k] = patch[k];
      status.pending = outbox.length > 0;
      status.device = device;
      try { cfg.onStatus(status); } catch (e) { }
    }
    function note(text) {
      logLines.push({ ts: now(), text: String(text) });
      if (logLines.length > 300) logLines = logLines.slice(-300);
      try { if (cfg.onLog) cfg.onLog(text); } catch (e) { }
    }

    /* ---------- القراءة والكتابة على Drive ---------- */

    function parse(text) { try { return JSON.parse(text); } catch (e) { return null; } }

    async function listAll() {
      var rows = await drive.children();
      var out = { ops: [], snaps: [], bases: [], data: null, traces: [] };
      (rows || []).forEach(function (f) {
        if (!f || typeof f.name !== 'string') return;
        var row = { name: f.name, id: f.id, version: String(f.version), modified: f.modifiedTime || '' };
        if (f.name.indexOf('ops-') === 0 && /\.json$/i.test(f.name)) out.ops.push(row);
        else if (f.name.indexOf('snap-') === 0 && /\.json$/i.test(f.name)) out.snaps.push(row);
        else if (f.name.indexOf('base-') === 0 && /\.json$/i.test(f.name)) out.bases.push(row);
        else if (f.name === dataName) out.data = row;
        else if (/-conflict-.*\.json$/i.test(f.name) || /-recovery-.*\.json$/i.test(f.name)) out.traces.push(row);
      });
      return out;
    }

    async function load(row) {
      var c = cache[row.name];
      if (c && c.version === row.version && c.id === row.id) return c;
      var text = await drive.readById(row.id);
      var c2 = { id: row.id, version: row.version, text: text, parsed: parse(text) };
      cache[row.name] = c2;
      return c2;
    }

    async function put(name, text, row) {
      if (activeGen !== null && activeGen !== generation) throw Object.assign(new Error('stopped'), { code: 'stopped' });
      var res = row
        ? await drive.write(name, text, { ifMatch: row.version })
        : await drive._create(name, text);
      if (!res || res.status >= 400) return { status: (res && res.status) || 0, item: null };
      cache[name] = { id: res.item.id, version: String(res.item.eTag), text: text, parsed: parse(text) };
      return { status: res.status, item: res.item };
    }

    /* ---------- توليد العمليات من التغييرات المحلية ---------- */

    function syncLocal() {
      var doc = cfg.getDoc();
      if (!doc) return 0;
      if (!base) { setBase(doc); return 0; }
      var raw = diff(base, doc);
      if (!raw.length) return 0;
      var seen = {};
      Object.keys(meta.applied || {}).forEach(function (d) { seen[d] = meta.applied[d]; });
      raw.forEach(function (o) {
        meta.seq += 1;
        o.id = device + '-' + meta.seq;
        o.d = device;
        o.s = meta.seq;
        o.t = now();
        o.v = clone(meta.applied || {});
        outbox.push(o);
      });
      var resetOp = raw.filter(function (o) { return o.op === 'reset'; })[0];
      if (resetOp) {
        /* الحقبة نفسها تحمل جهاز ورقم عملية التصفير: جهاز جديد يتبنى لقطة
           بعد التصفير يعرف الحاجز من البيانات نفسها. */
        resetOp.p = resetOp.p || {};
        resetOp.p.d = device; resetOp.p.s = resetOp.s;
        if (doc.epoch) { doc.epoch.d = device; doc.epoch.s = resetOp.s; }
        /* تصفير محلي: حاجز دائم، وطابور وتعـارضات وقرارات ما قبل التصفير
           تتمسح هنا بدل ما تترفع وترجع من باب تاني. */
        meta.barrier = { d: resetOp.d, s: resetOp.s, v: clone(resetOp.v || {}), id: resetOp.r };
        meta.purgedEpoch = null;
        outbox = outbox.filter(function (o) { return raw.indexOf(o) >= 0; });
        meta.conflicts = []; meta.resolutions = []; meta.pendingOps = []; meta.aliases = {};
        meta.recent = [];
        logLines = [];
      }
      raw.forEach(function (o) {
        if (o.op === 'del' && (o.e === 'tx' || o.e === 'acc')) {
          doc.del = Array.isArray(doc.del) ? doc.del : [];
          if (doc.del.indexOf(o.r) < 0) doc.del.push(o.r);
        }
        if (o.mvFrom) meta.aliases[o.mvFrom] = { a: o.a, r: o.r };
      });
      setBase(doc);
      meta.recent = (meta.recent || []).concat(raw).slice(-1000);
      saveMeta(); saveOutbox();
      note('اتسجل ' + raw.length + ' عملية محلية (لسه ' + outbox.length + ' في الطابور)');
      return raw.length;
    }

    /* ---------- رفع سجل الجهاز ---------- */

    async function flush(files) {
      if (!outbox.length) return;
      var name = 'ops-' + device + '.json';
      var row = files && files.ops ? files.ops.filter(function (f) { return f.name === name; })[0] : null;
      var cur = row ? await load(row) : null;
      var doc = cur && cur.parsed ? cur.parsed : { v: VER, d: device, seq: 0, ops: [] };
      var have = {};
      (doc.ops || []).forEach(function (o) { if (o && o.id) have[o.id] = o; });
      outbox.forEach(function (o) {
        if (have[o.id] && !same(have[o.id], o)) {
          /* رقم اتستخدم قبل كده لعملية مختلفة (محركين بنفس الهوية أو ذاكرة ضاعت):
             العملية ما تضيعش، تاخد رقم جديد وتترفع بيه. */
          meta.seq = Math.max(meta.seq, doc.seq || 0) + 1;
          o.s = meta.seq; o.id = device + '-' + o.s;
          meta.applied[device] = Math.max(meta.applied[device] || 0, meta.seq);
          note('اتصلح تعارض ترقيم عملية محلية بدل ما تضيع');
        }
      });
      var add = outbox.filter(function (o) { return !have[o.id]; });
      if (!add.length) { outbox = outbox.filter(function (o) { return !have[o.id]; }); saveOutbox(); return; }
      doc.v = VER; doc.d = device;
      doc.seq = Math.max(doc.seq || 0, meta.seq);
      doc.ops = (doc.ops || []).concat(add);
      var text = JSON.stringify(doc);
      var res = await put(name, text, row);
      if (res.status === 412) { delete cache[name]; note('سجل الجهاز اتغير تحت إيدينا، هنعيد المحاولة'); throw Object.assign(new Error('412'), { code: 'network' }); }
      if (!res.item) throw new Error('رفع السجل فشل (' + res.status + ')');
      meta.uploaded = Math.max(meta.uploaded, doc.seq);
      var flushedIds = {};
      add.forEach(function (o) { flushedIds[o.id] = 1; });
      outbox = outbox.filter(function (o) { return !flushedIds[o.id]; });   // عمليات اتضافت أثناء الرفع ما تتمسحش
      saveMeta(); saveOutbox();
      note('اترفع سجل الجهاز لحد ' + meta.uploaded);
    }

    /* ---------- سحب ودمج سجلات الأجهزة التانية ---------- */

    function dominates(a, b) {
      for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) if ((a[k] || 0) < b[k]) return false;
      return true;
    }


    function counts(doc) {
      var acc = doc && Array.isArray(doc.accounts) ? doc.accounts : [], tx = 0;
      acc.forEach(function (a) { tx += a && Array.isArray(a.tx) ? a.tx.length : 0; });
      return { acc: acc.length, tx: tx };
    }
    function metaFresh() { return !meta.seq && !outbox.length && !Object.keys(meta.applied || {}).length; }

    function seenVector() {
      var v = Object.assign({}, meta.applied);
      v[device] = Math.max(v[device] || 0, meta.seq);
      return v;
    }

    /* اللي انعكس فعلًا في البيانات: المطبق من غير العمليات المعلقة على تعارض/ناقص */
    function coveredVector() {
      var v = Object.assign({}, meta.applied);
      v[device] = Math.max(v[device] || 0, meta.seq);
      (meta.pendingOps || []).forEach(function (o) {
        if (o && o.d && o.s > 0) v[o.d] = Math.min(v[o.d] || 0, o.s - 1);
      });
      (meta.conflicts || []).forEach(function (c) {
        String(c.id || '').split(':').slice(1).forEach(function (tag) {
          var m = /^(.*)-(\d+)$/.exec(tag);
          if (m) v[m[1]] = Math.min(v[m[1]] || 0, Number(m[2]) - 1);
        });
      });
      return v;
    }

    /* علامة _ops في المرآة: آخر عمليات انعكست فيها فعلًا. بيها الجهاز الجديد
       يعرف إيه يطبقه من السجلات وإيه موجود أصلًا في المرآة، فلا تضخم ولا بعث. */
    function stripMarker(doc) {
      if (!isPlain(doc)) return doc;
      var marker = isPlain(doc._ops) ? clone(doc._ops) : null;
      delete doc._ops;
      return marker;
    }
    async function markOpsApplied(files) {
      for (var i = 0; i < files.ops.length; i++) {
        var c = await load(files.ops[i]), d = c && c.parsed;
        if (d && d.d && d.seq > 0) meta.applied[d.d] = Math.max(meta.applied[d.d] || 0, d.seq);
        (d && Array.isArray(d.ops) ? d.ops : []).forEach(function (o) {
          if (o && o.d && o.s > 0) meta.applied[o.d] = Math.max(meta.applied[o.d] || 0, o.s);
        });
      }
    }

    /* جهاز جديد أو بياناته اتمسحت: البيانات القديمة مش موجودة في سجل العمليات
       (العمليات فروق بس)، فبنبدأ من ملف البيانات نفسه بدل ما نبدأ فاضي
       ونكتب الفراغ فوقه. */
    async function bootstrap(files) {
      if (outbox.length || meta.intentionalEmpty || counts(cfg.getDoc()).acc > 0 || !files.data) return false;
      var cur = await load(files.data);
      var remote = cur && cur.text ? parse(cur.text) : null;
      if (!remote || counts(remote).acc === 0) return false;
      var marker = stripMarker(remote);
      /* جهاز كان عنده بيانات وفضي قصدًا ومرآة قديمة من غير علامة:
         ما نبعثش البيانات؛ أول جهاز محدّث هيكتب مرآة بعلامة ونبدأ منها. */
      if (!marker && !metaFresh()) return false;
      if (counts(cfg.getDoc()).acc > 0) return false;   // المستخدم بدأ يدخل بيانات في النص
      if (!cfg.canApply()) return 'wait';
      if (!cfg.applyDoc(clone(remote))) return 'wait';
      setBase(cfg.getDoc());
      meta.legacyText = cur.text;
      if (marker) {
        Object.keys(marker).forEach(function (d) { meta.applied[d] = Math.max(meta.applied[d] || 0, marker[d] || 0); });
      } else {
        await markOpsApplied(files);   // مرآة قديمة: هي المرجع، العمليات منعكسة فيها
      }
      saveMeta();
      note('جهاز جديد: اتاخدت البيانات الموجودة على Drive كنقطة بداية');
      return true;
    }

    /* لو ذاكرة المزامنة اتمسحت وبقي سجل الجهاز على Drive، نكمل الترقيم من
       آخر رقم موجود بدل إعادة استخدام أرقام قديمة تتجاهلها الأجهزة التانية. */
    async function recoverSeq(files) {
      var name = 'ops-' + device + '.json';
      var row = files.ops.filter(function (f) { return f.name === name; })[0];
      if (!row) return;
      var cur = await load(row);
      var doc = cur && cur.parsed;
      if (!doc || !(doc.seq > meta.seq)) return;
      outbox.forEach(function (o) { doc.seq += 1; o.s = doc.seq; o.id = device + '-' + o.s; });
      meta.seq = doc.seq;
      meta.uploaded = Math.max(meta.uploaded, doc.seq - outbox.length);
      meta.applied[device] = Math.max(meta.applied[device] || 0, meta.seq);
      saveMeta(); saveOutbox();
      note('اتستعاد ترقيم عمليات الجهاز من سجله على Drive');
    }

    /* لقطة بداية بدري: من غيرها الجهاز الجديد ما يقدرش يعيد بناء البيانات
       من العمليات لوحدها. */
    async function ensureSnap(files) {
      if (files.snaps.length || outbox.length || counts(cfg.getDoc()).acc === 0) return;
      var mine = coveredVector();
      var snap = { v: VER, d: device, covered: mine, state: clone(cfg.getDoc()), conflicts: clone(meta.conflicts || []), resolutions: clone(meta.resolutions || []), at: now() };
      var r = await put('snap-' + device + '.json', JSON.stringify(snap), null);
      if (r.item) note('اتعملت لقطة بداية عشان أي جهاز جديد يبدأ من البيانات كاملة');
    }

    async function pull(files, opts) {
      opts = opts || {};
      var localAtStart = opts.localRef ? clone(opts.localRef) : clone(cfg.getDoc());
      var best = null;
      for (var i = 0; i < files.snaps.length; i++) {
        var c = await load(files.snaps[i]);
        var s = c && c.parsed;
        if (!s || !isPlain(s.state) || !isPlain(s.covered)) continue;
        if (!best || dominates(s.covered, best.covered)) best = { covered: s.covered, state: s.state, name: files.snaps[i].name, conflicts: s.conflicts, resolutions: s.resolutions };
      }
      var startDoc, covered;
      var canAdopt = best && !opts.noAdopt && !outbox.length
        && (counts(cfg.getDoc()).acc === 0 || metaFresh())   // جهاز قائم يسحب العمليات، اللقطة ما ترجعوش لورا
        && !same(canonDoc(cfg.getDoc()), canonDoc(best.state))
        && !(metaFresh() && counts(cfg.getDoc()).acc > 0)          // استرجاع/استيراد محلي ما يتكتبش فوقه بلقطة
        && dominates(best.covered, meta.applied || {}) && ((best.covered[device] || 0) <= meta.uploaded || counts(cfg.getDoc()).acc === 0 || metaFresh())
        && !(counts(cfg.getDoc()).acc > counts(best.state).acc);   // لقطة أقدم من البيانات المحلية ما ترجّعش لورا
      if (canAdopt) {
        startDoc = best.state; covered = clone(best.covered);
        var snapEpoch = epochOf(best.state);
        if (snapEpoch && snapEpoch.d && snapEpoch.s) {
          meta.barrier = { d: snapEpoch.d, s: snapEpoch.s, v: {}, id: snapEpoch.id };
        }
        if (Array.isArray(best.conflicts)) meta.conflicts = clone(best.conflicts);
        if (Array.isArray(best.resolutions)) meta.resolutions = clone(best.resolutions);
      } else {
        startDoc = cfg.getDoc(); covered = {};
      }
      /* ذاكرة مزامنة جديدة والبيانات المحلية موجودة (استرجاع/استيراد/مسح ذاكرة):
         المحلي هو نقطة البداية، والعمليات القديمة منعكسة أو متجاوزة،
         فما تتطبقش فوقه تاني. */
      if (!canAdopt && metaFresh() && counts(cfg.getDoc()).acc > 0) {
        await markOpsApplied(files);
        if (files.data) { var mcur = await load(files.data); if (mcur && mcur.text) meta.legacyText = mcur.text; }
        saveMeta();
        note('البيانات المحلية نقطة بداية، فالعمليات القديمة ما اتطبقتش فوقها تاني');
      }
      var ops = [], presentSeq = {};
      for (var j = 0; j < files.ops.length; j++) {
        var f = files.ops[j];
        var cc = await load(f);
        var d = cc && cc.parsed;
        if (!d || !Array.isArray(d.ops)) continue;
        d.ops.forEach(function (o) {
          if (!o || !o.d || !(o.s > 0)) return;
          (presentSeq[o.d] = presentSeq[o.d] || {})[o.s] = 1;
          if (o.s <= (covered[o.d] || 0)) return;
          ops.push(o);
        });
      }
      var applied;
      if (canAdopt) {
        /* بدأنا من اللقطة: كل اللي قبلها جواها، وعملياتنا اللي بعدها هتتطبق من سجلنا */
        applied = clone(covered) || {};
      } else {
        applied = clone(covered) || {};
        Object.keys(meta.applied || {}).forEach(function (k) {
          applied[k] = Math.max(applied[k] || 0, meta.applied[k]);
        });
        applied[device] = Math.max(applied[device] || 0, meta.seq);
      }
      /* تعديل محلي حصل أثناء السحب: ما نكتبش فوقه، الدورة الجاية هتسجله
         عملية الأول وبعدين تدمج. */
      (meta.pendingOps || []).forEach(function (o) {
        if (o && o.d && o.s > 0 && !ops.some(function (x) { return x.d === o.d && x.s === o.s; })) ops.push(o);
      });
      var localChanged = !same(canonDoc(cfg.getDoc()), canonDoc(localAtStart));
      if (!ops.length) {
        if (best && startDoc !== cfg.getDoc()) {
          if (localChanged || !cfg.canApply()) return 'wait';
          if (!cfg.applyDoc(clone(startDoc))) return 'wait';
          setBase(startDoc);
        }
        meta.applied = applied; saveMeta();
        return false;
      }
      var pendingIds = {};
      (meta.pendingOps || []).forEach(function (o) { if (o) pendingIds[o.d + '-' + o.s] = 1; });
      ops.forEach(function (o) {
        if (o.op === 'resolve' && (meta.conflicts || []).some(function (c) { return c.id === o.cid; })) pendingIds[o.d + '-' + o.s] = 1;
      });
      var appliedBefore = clone(applied);
      ops.forEach(function (o) { if (o && o.mvFrom) meta.aliases[o.mvFrom] = { a: o.a, r: o.r }; });
      var res = applyOps(startDoc, ops, applied, { conflicts: clone(meta.conflicts || []), resolutions: clone(meta.resolutions || []), localOps: meta.recent || [], pendingIds: pendingIds, aliases: clone(meta.aliases || {}), barrier: meta.barrier || null });
      if (res.reset) {
        var rop = ops.filter(function (o) { return o.op === 'reset' && o.d === res.reset.d && o.s === res.reset.s; })[0];
        meta.barrier = { d: res.reset.d, s: res.reset.s, v: clone((rop && rop.v) || {}), id: res.reset.id };
        meta.purgedEpoch = null;
        outbox = outbox.filter(function (o) { return !preResetDataOp(o, [meta.barrier]); });
        meta.recent = (meta.recent || []).filter(function (o) { return !preResetDataOp(o, [meta.barrier]); });
        meta.aliases = {};
        logLines = [];
        saveOutbox();
      }
      Object.keys(presentSeq).forEach(function (d) {
        if (d === device) return;
        var next = (appliedBefore[d] || 0) + 1;
        while (presentSeq[d][next]) next++;
        if ((res.applied[d] || 0) >= next) res.applied[d] = next - 1;   // فجوة في السجل: ما ندّعيش إن اللي بعدها غطّاها
      });
      if (localChanged && res.changed) { note('حصل تعديل محلي أثناء المزامنة، هنعيد الدمج في الدورة الجاية'); return 'wait'; }
      meta.conflicts = res.conflicts; meta.resolutions = res.resolutions;
      if (!res.changed) { meta.applied = res.applied; meta.pendingOps = res.pending || []; saveMeta(); return false; }
      if (!cfg.canApply()) { note('وصلت عمليات وهنطبقها أول ما الإدخال يخلص'); return 'wait'; }
      if (!cfg.applyDoc(res.doc)) return 'wait';
      meta.applied = res.applied;
      meta.pendingOps = res.pending || [];
      meta.conflicts = res.conflicts;
      meta.resolutions = res.resolutions;
      setBase(res.doc);
      saveMeta();
      note('اتطبقت ' + ops.length + ' عملية من الأجهزة التانية');
      return true;
    }

    /* أساس ثابت لا يُكتب فوقه: منه تتعاد العمليات بترتيب سببي واحد على كل
       الأجهزة لو البيانات اختلفت رغم إن كل العمليات وصلت واتحلت تعارضاتها. */
    async function ensureBase(files) {
      var name = 'base-' + device + '.json';
      if ((files.bases || []).some(function (f) { return f.name === name; })) return;
      if (outbox.length || (meta.conflicts || []).length || (meta.pendingOps || []).length) return;
      if (counts(cfg.getDoc()).acc === 0) return;
      if (files.data) {
        var cur = await load(files.data);
        var remote = cur && cur.text ? parse(cur.text) : null;
        if (remote && Array.isArray(remote.accounts)) {
          stripMarker(remote);
          if (!same(canonDoc(remote), canonDoc(cfg.getDoc()))) return;
        }
      }
      var rec = { v: VER, d: device, covered: seenVector(), state: clone(cfg.getDoc()), at: now() };
      var r = await put(name, JSON.stringify(rec), null);
      if (r.item) note('اتحفظ أساس ثابت للمزامنة');
    }

    async function reconcile(files) {
      if (outbox.length || (meta.conflicts || []).length || (meta.pendingOps || []).length) return false;
      if (!files.data || !(files.bases || []).length) return false;
      var cur = await load(files.data);
      var remote = cur && cur.text ? parse(cur.text) : null;
      if (!remote || !Array.isArray(remote.accounts)) return false;
      var marker = stripMarker(remote);
      if (!marker) return false;
      var seen = seenVector();
      var keys = {};
      Object.keys(marker).concat(Object.keys(seen)).forEach(function (k) { keys[k] = 1; });
      if (!Object.keys(keys).every(function (k) { return (marker[k] || 0) === (seen[k] || 0); })) return false;
      if (same(canonDoc(remote), canonDoc(cfg.getDoc()))) return false;
      var best = null;
      for (var i = 0; i < files.bases.length; i++) {
        var c = await load(files.bases[i]);
        var b = c && c.parsed;
        if (!b || !isPlain(b.state) || !isPlain(b.covered)) continue;
        var sum = Object.keys(b.covered).reduce(function (s, k) { return s + (b.covered[k] || 0); }, 0);
        if (!best || sum < best.sum || (sum === best.sum && files.bases[i].name < best.name)) {
          best = { sum: sum, name: files.bases[i].name, covered: b.covered, state: b.state };
        }
      }
      if (!best) return false;
      var ops = [];
      for (var j = 0; j < files.ops.length; j++) {
        var cc = await load(files.ops[j]);
        var d = cc && cc.parsed;
        (d && Array.isArray(d.ops) ? d.ops : []).forEach(function (o) {
          if (o && o.d && o.s > (best.covered[o.d] || 0)) ops.push(o);
        });
      }
      var res = applyOps(best.state, ops, clone(best.covered), { conflicts: [], resolutions: [], localOps: [] });
      if ((res.conflicts || []).length || (res.pending || []).length) {
        var resolveOps = ops.filter(function (o) { return o.op === 'resolve'; });
        var res2 = applyOps(res.doc, resolveOps, {}, { conflicts: res.conflicts || [], resolutions: res.resolutions || [], localOps: [] });
        var pendingIds = {};
        (res.pending || []).forEach(function (o) { pendingIds[o.d + '-' + o.s] = 1; });
        var res3 = applyOps(res2.doc, res.pending || [], {}, {
          conflicts: res2.conflicts || [], resolutions: res2.resolutions || [], localOps: [], pendingIds: pendingIds, retryAfterResolve: true
        });
        res = { doc: res3.doc, conflicts: res3.conflicts, pending: res3.pending, resolutions: res3.resolutions };
      }
      if ((res.conflicts || []).length || (res.pending || []).length) {
        note('المصالحة وقفت: تعارضات ' + (res.conflicts || []).map(function (c) { return c.kind + ':' + c.id; }).join(',') +
          ' ومعلقة ' + (res.pending || []).slice(0, 8).map(function (o) { return o.d + '-' + o.s + ':' + o.op + ':' + o.a + ':' + o.r; }).join(','));
        return false;
      }
      var rebuiltDel = Array.isArray(res.doc.del) ? res.doc.del : [];
      var rebuiltIds = {};
      (res.doc.accounts || []).forEach(function (a) { rebuiltIds[a.id] = 1; (a.tx || []).forEach(function (t) { rebuiltIds[t.id] = 1; }); });
      var missingLocal = cfg.getDoc().accounts.some(function (a) {
        return (!rebuiltIds[a.id] && rebuiltDel.indexOf(a.id) < 0) ||
          (a.tx || []).some(function (t) { return !rebuiltIds[t.id] && rebuiltDel.indexOf(t.id) < 0; });
      });
      if (missingLocal) {
        var missingIds = [];
        cfg.getDoc().accounts.forEach(function (a) {
          if (!rebuiltIds[a.id] && rebuiltDel.indexOf(a.id) < 0) missingIds.push(a.id);
          (a.tx || []).forEach(function (t) { if (!rebuiltIds[t.id] && rebuiltDel.indexOf(t.id) < 0) missingIds.push(a.id + '/' + t.id); });
        });
        note('المصالحة وقفت: نسخة الأساس ناقصة ' + missingIds.slice(0, 8).join(','));
        return false;
      }
      if (same(canonDoc(res.doc), canonDoc(cfg.getDoc()))) return false;
      if (!cfg.canApply()) return 'wait';
      var lc = counts(cfg.getDoc()), rc = counts(res.doc);
      if ((rc.acc < lc.acc || rc.tx < lc.tx) && drive.recoveryCopy) {
        await drive.recoveryCopy(dataName, cfg.serialize ? cfg.serialize() : JSON.stringify(cfg.getDoc()), device);
      }
      if (!cfg.applyDoc(res.doc)) return 'wait';
      setBase(res.doc);
      meta.resolutions = res.resolutions || meta.resolutions;
      saveMeta();
      note('اتصالحت البيانات بإعادة العمليات من الأساس الثابت');
      return true;
    }

    /* ---------- لقطة عشان السجل ما يكبرش ---------- */

    async function compact(files) {
      if (outbox.length) return;
      var name = 'ops-' + device + '.json';
      var row = files.ops.filter(function (f) { return f.name === name; })[0];
      if (!row) return;
      var cur = await load(row);
      if (!cur || !cur.parsed || (cur.parsed.ops || []).length < snapEvery) return;
      if (meta.snapSeq && meta.seq - meta.snapSeq < snapEvery) return;
      var mine = coveredVector();
      var snapName = 'snap-' + device + '.json';
      var srow = files.snaps.filter(function (f) { return f.name === snapName; })[0];
      var snap = { v: VER, d: device, covered: mine, state: clone(cfg.getDoc()), conflicts: clone(meta.conflicts || []), resolutions: clone(meta.resolutions || []), at: now() };
      var r1 = await put(snapName, JSON.stringify(snap), srow);
      if (!r1.item) return;
      meta.snapSeq = meta.seq; saveMeta();
      /* السجل ما يتمسحش: جهاز متأخر أو غائب ممكن يكون محتاج عمليات قديمة،
         وحذفها بعد اللقطة كان بيضيّعها نهائيًا. اللقطة للبداية السريعة بس. */
      note('اتعملت لقطة بداية محدثة');
    }

    /* ---------- مرآة ملف البيانات القديم ---------- */

    /* النسخ القديمة (الكمبيوتر 4.0.4) بتكتب ملف البيانات كله. بنقراه ونعمل نفس الدمج
       القديم (base/local/remote) عشان تعديلاتها توصل، وتتحول بعدين لعمليات. */
    async function absorbLegacy(files, opts) {
      if (!cfg.mergeDoc) return;
      opts = opts || {};
      var localAtStart = opts.localRef ? clone(opts.localRef) : clone(cfg.getDoc());
      if (!same(canonDoc(cfg.getDoc()), canonDoc(localAtStart))) return 'wait';
      var row = files.data;
      if (!row) return;
      var cur = await load(row);
      if (!cur || !cur.text) return;
      var remote = parse(cur.text);
      if (!remote || !Array.isArray(remote.accounts)) return;
      var marker = stripMarker(remote);
      if (meta.legacyText === cur.text && same(canonDoc(remote), canonDoc(cfg.getDoc()))) return;
      /* مرآة من قبل التصفير (جهاز قديم كتبها) ما تندمجش أبدًا فوق حقبة
         أحدث: ترجع stale فالمرآة تتكتب من جديد بالحالة المصفرة. */
      var localEpoch = epochOf(cfg.getDoc()), remoteEpoch = epochOf(remote);
      if (localEpoch && (!remoteEpoch || remoteEpoch.id !== localEpoch.id) &&
          (!remoteEpoch || (+localEpoch.at || 0) >= (+remoteEpoch.at || 0))) return 'stale';
      if (counts(cfg.getDoc()).acc === 0) return;   // bootstrap مسؤول عن البداية الفاضية
      if (counts(remote).acc === 0 && !marker) {
        if (drive.recoveryCopy) await drive.recoveryCopy(dataName, cur.text, device);
        note('مرآة فاضية على Drive والجهاز فيه بيانات: هتتكتب من جديد');
        return false;
      }
      var baseDoc = meta.legacyText ? (parse(meta.legacyText) || { accounts: [] }) : clone(cfg.getDoc());
      stripMarker(baseDoc);
      if (same(canonDoc(remote), canonDoc(cfg.getDoc()))) { meta.legacyText = cur.text; saveMeta(); return false; }
      if (marker) {
        var mine = seenVector();
        if (dominates(mine, marker) && Object.keys(mine).some(function (d) { return mine[d] > (marker[d] || 0); })) return 'stale';   // مرآة جهاز عمليات أقدم بصرامة: لا دمج يبعث المحذوف
        if (!dominates(marker, mine)) return 'ops';   // أقدم جزئيًا: العمليات هي المرجع، والدمج ممكن يحذف الجديد
      }
      var merged = null;
      if (marker && Object.keys(marker).some(function (d) { return marker[d] > (seenVector()[d] || 0); })) {
        var remoteDel = Array.isArray(remote.del) ? remote.del : [];
        var remoteIds = {};
        remote.accounts.forEach(function (a) { remoteIds[a.id] = 1; (a.tx || []).forEach(function (t) { remoteIds[t.id] = 1; }); });
        var missingLocal = cfg.getDoc().accounts.some(function (a) {
          return (!remoteIds[a.id] && remoteDel.indexOf(a.id) < 0) ||
            (a.tx || []).some(function (t) { return !remoteIds[t.id] && remoteDel.indexOf(t.id) < 0; });
        });
        if (missingLocal) return 'ops';   // نسخة ناقصة من غير حذف معلن: العمليات والمصالحة يحسموا
        merged = clone(remote);   // مرآة أحدث بعمليات معروفة: تُتبنى كما هي
      } else {
        try { merged = cfg.mergeDoc(clone(baseDoc), clone(cfg.getDoc()), clone(remote)); } catch (e) { merged = null; }
        if ((!merged || !Array.isArray(merged.accounts)) && marker && dominates(marker, seenVector())) {
          var remoteDel2 = Array.isArray(remote.del) ? remote.del : [];
          var remoteIds2 = {};
          remote.accounts.forEach(function (a) { remoteIds2[a.id] = 1; (a.tx || []).forEach(function (t) { remoteIds2[t.id] = 1; }); });
          var missingLocal2 = cfg.getDoc().accounts.some(function (a) {
            return (!remoteIds2[a.id] && remoteDel2.indexOf(a.id) < 0) ||
              (a.tx || []).some(function (t) { return !remoteIds2[t.id] && remoteDel2.indexOf(t.id) < 0; });
          });
          if (!missingLocal2) merged = clone(remote);   // دمج فشل والمرآة أشمل: تُتبنى بدل الوقوف
        }
      }
      if (!merged || !Array.isArray(merged.accounts)) { note('ملف البيانات القديم اتغير ومقدرناش ندمجه'); return 'nomerge'; }
      stripMarker(merged);
      var localDel = Array.isArray(cfg.getDoc().del) ? cfg.getDoc().del : [];
      if (localDel.length) {
        merged.accounts = merged.accounts.filter(function (a) { return localDel.indexOf(a.id) < 0; });
        merged.accounts.forEach(function (a) {
          a.tx = (a.tx || []).filter(function (t) { return localDel.indexOf(t.id) < 0; });
        });
        merged.del = [...new Set([].concat(Array.isArray(merged.del) ? merged.del : [], localDel))];
      }
      var mergedDel = Array.isArray(merged.del) ? merged.del : [];
      var mergedIds = {};
      merged.accounts.forEach(function (a) { mergedIds[a.id] = 1; (a.tx || []).forEach(function (t) { mergedIds[t.id] = 1; }); });
      var mergedMissingLocal = cfg.getDoc().accounts.some(function (a) {
        return (!mergedIds[a.id] && mergedDel.indexOf(a.id) < 0) ||
          (a.tx || []).some(function (t) { return !mergedIds[t.id] && mergedDel.indexOf(t.id) < 0; });
      });
      if (mergedMissingLocal) return marker ? 'ops' : 'nomerge';
      if (same(canonDoc(merged), canonDoc(cfg.getDoc()))) { meta.legacyText = cur.text; saveMeta(); return false; }
      if (!same(canonDoc(cfg.getDoc()), canonDoc(localAtStart))) return 'wait';   // تعديل محلي في النص
      if (!cfg.canApply()) return 'wait';          // legacyText ما تتحدثش قبل الدمج فعليًا
      if (!cfg.applyDoc(merged)) return 'wait';
      meta.legacyText = cur.text; saveMeta();
      if (marker) {
        Object.keys(marker).forEach(function (d) { meta.applied[d] = Math.max(meta.applied[d] || 0, marker[d] || 0); });
        saveMeta();
        setBase(cfg.getDoc());   // تغييرات جهاز عمليات: عملياتها في سجله، لا توليد مكرر
        note('اتدمج تغيير من ملف البيانات القديم');
        return 'ops';
      }
      setBase(localAtStart);   // تعديل قديم بلا عمليات: لازم يتحول لعمليات في syncLocal اللي بعدها
      note('اتدمج تغيير من ملف البيانات القديم');
      return true;
    }
    function canonDoc(doc) {
      var d = clone(doc) || {};
      delete d._ops; delete d.sel;
      d.accounts = (d.accounts || []).slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
      d.accounts.forEach(function (a) { a.tx = (a.tx || []).slice().sort(function (x, y) { return String(x.id).localeCompare(String(y.id)); }); });
      return d;
    }

    async function mirror(files, forceStale) {
      var rawText = cfg.serialize ? cfg.serialize() : JSON.stringify(cfg.getDoc());
      var docObj = parse(rawText);
      var text = rawText;
      if (isPlain(docObj)) {
        docObj._ops = coveredVector();
        text = JSON.stringify(docObj);
      }
      var row = files.data;
      var cur = row ? await load(row) : null;
      if (cur && cur.text === text) return;
      if (cur && cur.text) {
        var remote = parse(cur.text), lc = counts(cfg.getDoc());
        var seenMirror = meta.legacyText === cur.text;
        if (!remote || !Array.isArray(remote.accounts)) {
          /* مرآة تالفة: نسخة احتياطية منها قبل أي كتابة فوقها */
          if (drive.recoveryCopy) await drive.recoveryCopy(dataName, cur.text, device);
          note('ملف البيانات على Drive تالف، اتحفظت نسخة منه قبل إعادة كتابته');
        } else {
          var marker = stripMarker(remote);
          var mine = coveredVector();
          if (marker && dominates(marker, mine) && same(canonDoc(remote), canonDoc(cfg.getDoc()))) {
            meta.legacyText = cur.text; saveMeta(); return;   // المرآة مطابقة وبعلامة أحدث: لا كتابة مكررة
          }
          var rc = counts(remote);
          /* حقبة محلية أحدث من المرآة: الكتابة الأصغر هي التصفير نفسه،
             وممنوع نسخة استرداد من المرآة القديمة ترجع آثارها. */
          var le = epochOf(cfg.getDoc()), re2 = epochOf(remote);
          var epochNewer = !!(le && (!re2 || re2.id !== le.id) &&
            (!re2 || (+le.at || 0) >= (+re2.at || 0)));
          if (epochNewer) forceStale = true;
          /* ممنوع الفراغ يكتب فوق بيانات إلا لو الجهاز شاف المرآة الحالية
             والحذف قصدي ومتسجل عمليات. جهاز فاضي أو قديم ما يمسحش أبدًا. */
          if (rc.acc > 0 && lc.acc === 0 && !seenMirror && !forceStale) { note('اتمنعت كتابة نسخة فاضية فوق بيانات موجودة على Drive'); return; }
          if (rc.tx > 0 && lc.tx === 0 && lc.acc <= rc.acc && !seenMirror && !forceStale) { note('اتمنعت كتابة نسخة من غير حركات فوق بيانات فيها حركات'); return; }
          if ((lc.acc < rc.acc || lc.tx < rc.tx)) {
            var localIds = {}, localDel = Array.isArray(cfg.getDoc().del) ? cfg.getDoc().del : [];
            cfg.getDoc().accounts.forEach(function (a) { localIds[a.id] = 1; (a.tx || []).forEach(function (t) { localIds[t.id] = 1; }); });
            var remoteMissingLocal = remote.accounts.some(function (a) {
              return (!localIds[a.id] && localDel.indexOf(a.id) < 0) ||
                (a.tx || []).some(function (t) { return !localIds[t.id] && localDel.indexOf(t.id) < 0; });
            });
            var mineNewer = marker && dominates(mine, marker) && Object.keys(mine).some(function (d) { return mine[d] > (marker[d] || 0); });
            if (remoteMissingLocal && !mineNewer && !meta.intentionalEmpty && !epochNewer) { note('اتمنعت كتابة نسخة أصغر فوق بيانات لسه ما وصلتش الجهاز ده'); return; }
            if (!seenMirror && !forceStale && !mineNewer) { note('اتمنعت كتابة نسخة أصغر من جهاز ما شافش المرآة الحالية'); return; }
            if (drive.recoveryCopy && !epochNewer) {
              await drive.recoveryCopy(dataName, cur.text, device);
              note('اتحفظت نسخة احتياطية قبل كتابة نسخة أصغر على Drive');
            }
          }
        }
      }
      var res = await put(dataName, text, row);
      if (res.item) { meta.legacyText = text; saveMeta(); }
      else if (res.status === 412) { delete cache[dataName]; note('ملف البيانات اتغير، هنعيد كتابة المرآة'); }
    }

    /* بعد التصفير: آثار ما قبله على Drive تتمسح. اللقطات والأساس ونسخ
       التعارض والاسترداد لسلة Drive، وسجل الجهاز نفسه يتعاد كتابته
       بالعمليات اللي شافت التصفير بس. كل جهاز يطهر سجله لما يوصله
       التصفير، والحاجز السببي يمنع البعث حتى قبل التطهير. */
    async function purgeDriveTraces(files) {
      var ep = epochOf(cfg.getDoc());
      if (!ep || meta.purgedEpoch === ep.id) return;
      var barrier = meta.barrier && meta.barrier.id === ep.id ? meta.barrier
        : (ep.d && ep.s ? { d: ep.d, s: ep.s, v: {}, id: ep.id } : null);
      if (!barrier) return;
      meta.barrier = barrier;
      if (drive.trash) {
        var rows = (files.snaps || []).concat(files.bases || [], files.traces || []);
        for (var i = 0; i < rows.length; i++) {
          try { await drive.trash(rows[i].id); delete cache[rows[i].name]; } catch (e) { }
        }
      }
      var name = 'ops-' + device + '.json';
      var row = (files.ops || []).filter(function (f) { return f.name === name; })[0];
      if (row && !outbox.length) {
        var cur = await load(row);
        var doc = cur && cur.parsed;
        if (doc && Array.isArray(doc.ops)) {
          var keptOps = doc.ops.filter(function (o) { return !preResetDataOp(o, [barrier]); });
          if (keptOps.length !== doc.ops.length) {
            doc.ops = keptOps;
            await put(name, JSON.stringify(doc), row);
          }
        }
      }
      meta.purgedEpoch = ep.id;
      saveMeta();
      note('اتطهرت آثار ما قبل التصفير من Drive');
    }

    async function backupOnce(files) {
      if (meta.backedUp) return;
      var row = files.data;
      if (row) {
        var cur = await load(row);
        if (cur && cur.text) {
          await drive.recoveryCopy(dataName, cur.text, device);
          note('اتعملت نسخة احتياطية قبل أول تشغيل للنظام الجديد');
        }
      }
      meta.backedUp = 1; saveMeta();
    }

    /* ---------- الدورة ---------- */

    async function run() {
      if (!enabled || busy || paused) return;
      if (!cfg.online()) { emit({ phase: 'offline', lastResult: 'offline' }); schedule(pollMs); return; }
      busy = true;
      var gen = generation; activeGen = gen;
      emit({ phase: 'syncing', error: null });
      try {
        var files = await listAll();
        await recoverSeq(files);
        var booted = await bootstrap(files);
        var pulled = booted === 'wait' ? 'wait' : false;
        if (pulled !== 'wait') {
          syncLocal();
          var docAfterSync = clone(cfg.getDoc());
          await backupOnce(files);
          await flush(files);
          files = await listAll();
          var absorbed = await absorbLegacy(files, { localRef: docAfterSync });
          if (absorbed === 'wait') pulled = 'wait';
          else {
            if (absorbed === true) { syncLocal(); files = await listAll(); await flush(files); }
            files = await listAll();
            pulled = await pull(files, { noAdopt: booted === true || absorbed === true || absorbed === 'ops', localRef: (absorbed === true || absorbed === 'ops') ? clone(cfg.getDoc()) : docAfterSync });
          }
          /* انتظار تطبيق = البيانات المحلية قديمة، فلا مرآة ولا لقطة فوق الأحدث.
             فشل دمج المرآة ما يوقفش العمليات، بس يمنع كتابة المرآة الدورة دي. */
          if (pulled !== 'wait') {
            var reconciled = await reconcile(files);
            if (reconciled === 'wait') pulled = 'wait';
            else {
              await mirror(files, absorbed === 'stale');
              await purgeDriveTraces(files);
              files = await listAll();
              await ensureBase(files);
              await ensureSnap(files);
              await compact(files);
            }
          }
        }
        fails = 0;
        emit({ phase: 'ok', code: '', lastAt: now(), lastResult: pulled === 'wait' ? 'waiting' : 'ok', error: null });
      } catch (e) {
        fails += 1;
        var code = (e && e.code) || '';
        var phase = code === 'auth' ? 'auth' : (code === 'network' ? 'offline' : 'error');
        emit({ phase: phase, code: code || 'error', lastResult: 'fail', error: (e && e.message) || 'error' });
        note('المزامنة وقفت مؤقتًا: ' + ((e && e.message) || e));
        if (cfg.debug && e && e.stack) console.log('OPS-ERR', e.stack);
      } finally {
        busy = false;
        if (activeGen === gen) activeGen = null;
        if (gen === generation) schedule(fails ? Math.min(30000, pollMs * Math.pow(2, Math.min(fails, 4))) : pollMs);
      }
      return { result: status.phase === 'ok' ? 'ok' : (status.phase === 'offline' ? 'offline' : 'error'), error: status.error };
    }

    function schedule(ms) {
      if (!(pollMs > 0)) return;            // في الاختبارات بنشغل الدورة بإيدينا
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; run(); }, ms);
    }

    function touch() {
      if (!enabled) return;
      if (counts(cfg.getDoc()).acc === 0 && base && counts(base).acc > 0) { meta.intentionalEmpty = true; saveMeta(); }
      if (!busy) syncLocal();   // أثناء دورة شغالة: الدورة الجاية تسجل التعديل قبل الدمج
      if (pushTimer) clearTimeout(pushTimer);
      pushTimer = setTimeout(function () { pushTimer = null; run(); }, pushDelay);
      emit({ phase: outbox.length ? 'syncing' : status.phase });
    }

    return {
      get enabled() { return enabled; },
      set enabled(v) { this.setEnabled(v); },
      status: function () { return status; },
      log: function () { return logLines.slice(); },
      setEnabled: function (v) {
        enabled = !!v;
        if (enabled) { if (!base) setBase(cfg.getDoc()); run(); }
        else { generation++; if (timer) clearTimeout(timer); timer = null; if (pushTimer) clearTimeout(pushTimer); pushTimer = null; emit({ phase: 'off' }); }
      },
      touch: touch,
      runNow: function () { if (!enabled) return Promise.resolve({ result: 'off' }); fails = 0; return run(); },
      pause: function () { paused = true; generation++; if (timer) { clearTimeout(timer); timer = null; } if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; } },
      resume: function () { paused = false; if (enabled) run(); },
      flushNow: function () { return flush({ ops: [] }); },
      busy: function () { return busy; },
      conflicts: function () { return clone(meta.conflicts || []); },
      resolutions: function () { return clone(meta.resolutions || []); },
      resolve: function (cid, choice, value) {
        var c = (meta.conflicts || []).filter(function (x) { return x.id === cid; })[0];
        if (!c) return false;
        meta.seq += 1;
        var chosen = value;
        if (chosen === undefined || chosen === null) {
          if (choice === 'a') chosen = c.valA;
          else if (choice === 'b') chosen = c.valB;
          else if (choice === 'close') chosen = 'closed';
          else if (choice === 'tx') chosen = 'tx';
        }
        /* تعديلات رقمية لاحقة للتعارض على الجهاز ده تفضل فوق القيمة المختارة */
        if (typeof chosen === 'number' && c.f) {
          var curVal = currentValue(cfg.getDoc(), c);
          if (curVal === undefined && c.move) {
            var movedFound = findTxAnywhere(cfg.getDoc(), c.move.newId);
            if (movedFound) curVal = movedFound.row[c.f];
          }
          var sideVal = c.devA === device ? c.valA : (c.devB === device ? c.valB : chosen);
          if (sideVal === null && c.move && c.moveSnap) sideVal = c.moveSnap[c.f];
          if (typeof curVal === 'number' && typeof sideVal === 'number') chosen = chosen + (curVal - sideVal);
        }
        var pairSeq = {};
        String(cid || '').split(':').slice(1).forEach(function (tag) {
          var m = /^(.*)-(\d+)$/.exec(tag); if (m) pairSeq[m[1]] = Number(m[2]);
        });
        var consumed = (typeof chosen === 'number' && c.f) ? (meta.recent || []).filter(function (x) {
          return x && x.d === device && (x.op === 'delta' || x.op === 'set') && x.e === c.e && (x.a || '') === (c.a || '') &&
            (x.r || '') === (c.r || '') && x.f === c.f && x.s > (pairSeq[device] || 0);
        }).map(function (x) { return x.d + '-' + x.s; }) : [];
        var o = { id: device + '-' + meta.seq, d: device, s: meta.seq, t: now(), v: clone(meta.applied || {}), op: 'resolve', cid: cid, choice: choice, value: chosen === undefined ? null : chosen, by: device,
          kind: c.kind, e: c.e, a: c.a, r: c.r, f: c.f, idA: c.idA, idB: c.idB, snap: c.snap || null, consumed: consumed,
          move: c.move || null, moveSnap: c.moveSnap || null,
          day: c.day || null, txKind: c.txKind || null,
          orig: c.original !== undefined ? clone(c.original) : null,
          newVal: c.newVal !== undefined ? clone(c.newVal) : null };
        var res = applyOps(cfg.getDoc(), [o], {}, { conflicts: clone(meta.conflicts || []), resolutions: clone(meta.resolutions || []) });
        meta.conflicts = res.conflicts; meta.resolutions = res.resolutions;
        if (res.changed) { if (!cfg.applyDoc(res.doc)) { meta.seq -= 1; return false; } setBase(res.doc); }
        outbox.push(o); saveMeta(); saveOutbox();
        note('قرار في تعارض: ' + (choice === 'a' ? 'قيمة ' + c.devA : choice === 'b' ? 'قيمة ' + c.devB : choice === 'custom' ? 'قيمة يدوية' : choice === 'merge' ? 'دمج الحسابين' : 'إبقاء الاتنين'));
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = setTimeout(function () { pushTimer = null; run(); }, 50);
        return true;
      },
      _diff: diff,
      _apply: applyOps
    };
  }

  return { create: create, diff: diff, applyOps: applyOps, trashKey: trashKey, txBelongDay: txBelongDay, wipeDoc: wipeDoc, epochOf: epochOf, VER: VER, SNAP_EVERY: SNAP_EVERY };
})();
