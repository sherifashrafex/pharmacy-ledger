# نسخة الكمبيوتر

مثبت Windows ل«دفتر الصيدلية» 1.0.0 اتبنى في 2026-12-21 بموافقة شريف:
Electron (نفس runtime المعاينة المجرّبة) + `main.js`/`preload.js` بجسور الواجهة
(`pharmacyDB`/`pharmacyBackup`/`pharmacySync`/`pharmacyPDF`/`pharmacyZoom`) +
NSIS. الأيقونة `icon.ico` بهوية «الدفتر والعلامة» للمثبت والـEXE والاختصار،
والاسم «دفتر الصيدلية» والإصدار 1.0.0 في بيانات الـEXE والمثبت.

البيانات المحلية في `ledger-data.json` جوه بيانات البرنامج، والنسخ الاحتياطية
`ledger-backup-*` في `Documents/PharmacyLedgerBackups`، والمزامنة على فولدر
«دفتر الصيدلية — مزامنة» وملف `ledger-data.json` بس (تسجيل دخول Google من
المتصفح عبر loopback، والتوكنات في العملية الرئيسية بس). الجهاز الجديد
بيتبنى البيانات من المزامنة أول تشغيل بعد الاتصال بحساب Google.

البناء: `python3 desktop/build-desktop.py` — الناتج
`~/workspace/your_files/PharmacyLedger-Setup-1.0.0.exe`.
`desktop/sync-secret.js` و`desktop/build-app/` مش بيترفعوا على GitHub.
النشر (Release) لسه محتاج موافقة شريف.
