# نسخة الكمبيوتر

مثبت Windows ل«دفتر الصيدلية» 1.1.1 اتبنى محليًا في 2026-12-21:
Electron (نفس runtime المعاينة المجرّبة) + `main.js`/`preload.js` بجسور الواجهة
(`pharmacyDB`/`pharmacyBackup`/`pharmacySync`/`pharmacyPDF`/`pharmacyZoom`) +
NSIS. الأيقونة `icon.ico` البنفسجية الجديدة للمثبت والـEXE والاختصار
(الترقيع بـResEdit في `patch-exe.js` عشان الأيقونة أكبر من خانات القالب)،
والاسم «دفتر الصيدلية» والإصدار 1.1.1 في بيانات الـEXE والمثبت.

البيانات المحلية في `ledger-data.json` جوه بيانات البرنامج، والنسخ الاحتياطية
`ledger-backup-*` في `Documents/PharmacyLedgerBackups`، والمزامنة على فولدر
«دفتر الصيدلية — مزامنة» وملف `ledger-data.json` بس (تسجيل دخول Google من
المتصفح عبر loopback، والتوكنات في العملية الرئيسية بس). الجهاز الجديد
بيتبنى البيانات من المزامنة أول تشغيل بعد الاتصال بحساب Google.

البناء: `python3 desktop/build-desktop.py` — الناتج
`~/workspace/your_files/PharmacyLedger-Setup-1.1.1.exe`.
`desktop/sync-secret.js` و`desktop/build-app/` مش بيترفعوا على GitHub.
النشر (Release) لسه محتاج موافقة شريف.
