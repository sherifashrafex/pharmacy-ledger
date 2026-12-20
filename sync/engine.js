/* محرك المزامنة الجديد — تصميم ومحاكاة محلية بس في المرحلة الأولى.
   لا اتصال حقيقي ولا Drive ولا فولدر. الدروس المتعلمة من القديم مدمجة:
   - جهاز فاضي/جديد يتبنى البيانات الموجودة قبل أي كتابة، وما يكتبش فراغه فوقها.
   - ممنوع الأصغر يكتب فوق الأكبر: أي انكماش غير معلن يوقف ويتعلن.
   - نسخة recovery قبل أول كتابة خطرة.
   - عمليات برقم تسلسلي لكل جهاز وعلامات حذف، وتعارض معلن يتحل يدويًا.
   النموذج: سجلات بمفتاح id، كل سجل {value, rev, deleted}. */
(function (root) {
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function countLive(records) {
    return Object.keys(records).filter(function (k) { return !records[k].deleted; }).length;
  }
  function Hub() {
    this.records = {};      // الحالة المشتركة
    this.ops = [];          // سجل العمليات المقبولة
    this.conflicts = [];    // تعارضات معلنة مستنية حل
    this.recovery = [];     // نسخ قبل كتابات خطرة
  }
  function Device(name) {
    this.name = name;
    this.records = {};
    this.seq = 0;
    this.online = true;
    this.queue = [];        // عمليات مستنية الاتصال
    this.joined = false;
    this.log = [];
  }
  /* الانضمام: الفاضي يتبنى، واللي عنده بيانات والمشترك فاضي يبقى هو البذرة،
     والاتنين مليانين ومختلفين = تعارض معلن مش دمج صامت. */
  Device.prototype.join = function (hub) {
    var hubN = countLive(hub.records), myN = countLive(this.records);
    if (hubN > 0 && myN === 0) {
      this.records = clone(hub.records);
      this.joined = true;
      this.log.push('adopted:' + hubN);
      return { ok: true, adopted: hubN };
    }
    if (hubN === 0 && myN > 0) {
      hub.recovery.push({ by: this.name, records: clone(hub.records) });
      hub.records = clone(this.records);
      this.joined = true;
      this.log.push('seeded:' + myN);
      return { ok: true, seeded: myN };
    }
    if (hubN === 0 && myN === 0) { this.joined = true; return { ok: true, empty: true }; }
    if (JSON.stringify(this.records) === JSON.stringify(hub.records)) {
      this.joined = true; return { ok: true, same: true };
    }
    return { ok: false, reason: 'both-full-different', hubCount: hubN, myCount: myN };
  };
  Device.prototype.upsert = function (id, value) {
    var cur = this.records[id];
    var op = { device: this.name, seq: ++this.seq, kind: 'upsert', id: id,
      value: clone(value), baseRev: cur ? cur.rev : 0 };
    this.records[id] = { value: clone(value), rev: (cur ? cur.rev : 0) + 1, deleted: false };
    this.queue.push(op);
    return op;
  };
  Device.prototype.remove = function (id) {
    var cur = this.records[id]; if (!cur) return null;
    var op = { device: this.name, seq: ++this.seq, kind: 'delete', id: id, baseRev: cur.rev };
    this.records[id] = { value: cur.value, rev: cur.rev + 1, deleted: true };
    this.queue.push(op);
    return op;
  };
  /* المزامنة: دفع العمليات ثم سحب الحالة. تعارض = نفس السجل اتعدل من أساس قديم
     بقيمة مختلفة، أو حذف ضد تعديل. التعارض ما بيضيعش: يتسجل ويتعلن. */
  Device.prototype.sync = function (hub) {
    if (!this.joined) return { ok: false, reason: 'not-joined' };
    if (!this.online) return { ok: false, reason: 'offline', queued: this.queue.length };
    // حارس الانكماش: جهاز فاضي أو أصغر بكتير ما يكتبش فوق الأكبر
    var hubN = countLive(hub.records), myN = countLive(this.records);
    var explicitDeletes = this.queue.filter(function (o) { return o.kind === 'delete'; }).length;
    if (hubN > 0 && myN + explicitDeletes < hubN && this.queue.length === 0) {
      hub.recovery.push({ by: this.name, records: clone(hub.records) });
      this.records = clone(hub.records);
      this.log.push('shrink-blocked-adopted');
      return { ok: true, shrinkBlocked: true, adopted: hubN };
    }
    var accepted = 0, conflicted = [];
    var self = this;
    this.queue.forEach(function (op) {
      var cur = hub.records[op.id];
      var curRev = cur ? cur.rev : 0;
      if (curRev !== op.baseRev) {
        var sameValue = op.kind === 'upsert' && cur && !cur.deleted &&
          JSON.stringify(cur.value) === JSON.stringify(op.value);
        if (!sameValue) {
          var c = { id: 'cf-' + hub.conflicts.length + '-' + op.id, recordId: op.id,
            device: self.name, op: clone(op), hubValue: cur ? clone(cur) : null, resolved: false };
          hub.conflicts.push(c); conflicted.push(c.id);
          return;
        }
      }
      if (op.kind === 'upsert') hub.records[op.id] = { value: clone(op.value), rev: curRev + 1, deleted: false };
      else hub.records[op.id] = { value: cur ? cur.value : null, rev: curRev + 1, deleted: true };
      hub.ops.push(clone(op)); accepted++;
    });
    this.queue = [];
    this.records = clone(hub.records);
    return { ok: true, accepted: accepted, conflicts: conflicted };
  };
  /* حل تعارض معلن: 'mine' قيمة الجهاز، 'theirs' قيمة المشترك */
  function resolveConflict(hub, conflictId, choice) {
    var c = hub.conflicts.find(function (x) { return x.id === conflictId && !x.resolved; });
    if (!c) return { ok: false, reason: 'not-found' };
    if (choice === 'mine') {
      var cur = hub.records[c.recordId], curRev = cur ? cur.rev : 0;
      if (c.op.kind === 'upsert') hub.records[c.recordId] = { value: clone(c.op.value), rev: curRev + 1, deleted: false };
      else hub.records[c.recordId] = { value: cur ? cur.value : null, rev: curRev + 1, deleted: true };
    }
    c.resolved = true; c.choice = choice;
    return { ok: true, recordId: c.recordId };
  }
  var api = { Hub: Hub, Device: Device, resolveConflict: resolveConflict, countLive: countLive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacySyncNew = api;
})(typeof window !== 'undefined' ? window : globalThis);
