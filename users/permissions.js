/* صلاحيات الموظفين — الخمسة الأصلية + صلاحية تصدير ومشاركة مستقلة (دفعة أمان 2026-12-23).
   الرؤية افتراضيًا للكل،
   والمدير (أو دخول المدير المؤقت) له كل حاجة. نقل حركة يحتاج تعديل + حذف. */
(function (root) {
  var PERMS = [
    ['tx', 'تسجيل فواتير ودفع ومرتجعات (وإدخال سريع)'],
    ['edit', 'تعديل الحركات'],
    ['del', 'حذف الحركات'],
    ['acc', 'إضافة موردين وتعديل بيانات الحسابات'],
    ['delacc', 'حذف الحسابات'],
    ['exp', 'تصدير ومشاركة (Excel وCSV وواتساب وPDF)']
  ];
  function can(user, perm) {
    if (!user) return false;
    if (user.role === 'manager' || user.elevated) return true;
    return !!(user.perms && user.perms[perm]);
  }
  function canMove(user) { return can(user, 'edit') && can(user, 'del'); }
  function permText(user) {
    if (!user || user.role === 'manager') return 'مدير — كل الصلاحيات';
    var l = PERMS.filter(function (x) { return user.perms && user.perms[x[0]]; }).map(function (x) { return x[0]; });
    return l.length ? 'رؤية + ' + l.join('، ') : 'رؤية فقط (من غير تعديل)';
  }
  var api = { PERMS: PERMS, can: can, canMove: canMove, permText: permText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PharmacyPermissions = api;
})(typeof window !== 'undefined' ? window : globalThis);
