/* إعدادات البرنامج الجديد — المكان الواحد للاسم والرقم.
   الاسم اختاره شريف في 2026-12-21: «دفتر الصيدلية».
   المزامنة لسه مقفولة: فولدر Drive الجديد اتعمل باسمه بس، من غير تفعيل ولا نقل بيانات. */
(function (root) {
  var cfg = {
    name: 'دفتر الصيدلية',
    version: '1.0.0-dev',
    identity: 'الدفتر والعلامة',
    sync: { enabled: false, provider: null, folderName: 'دفتر الصيدلية — مزامنة', dataFile: null },
    passwords: 'keep-existing' // قرار شريف 2026-12-21: نفس كلمات السر زي ما هي
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = cfg;
  root.APP_CONFIG = cfg;
})(typeof window !== 'undefined' ? window : globalThis);
