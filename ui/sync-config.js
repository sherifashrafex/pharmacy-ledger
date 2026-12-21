/* مزامنة «دفتر الصيدلية» — Google Drive، فولدر وملف الجديد بس.
   نفس عميل Google بتاع البرنامج القديم (نفس الأصل sherifashrafex.github.io)،
   لكن الفولدر «دفتر الصيدلية — مزامنة» والملف ledger-data.json — القديم ما بيتلمسش.
   صلاحية drive.file: البرنامج بيشوف الملفات اللي هو نفسه عملها بس، فأول جهاز
   بيستعيد ملف البيانات المنقولة بنفسه قبل تشغيل المزامنة، وبعدها الأجهزة تتبنى. */
window.PHARMACY_SYNC_CONFIG={
 provider:'google',
 clientId:'126625065062-ealcaglovcj7p2rrs7r4fc2qn7a2sei6.apps.googleusercontent.com',
 clientIdDesktop:'126625065062-4ahk6u06541la29cqr1umvuohenm2nvk.apps.googleusercontent.com',
 scopes:'openid email https://www.googleapis.com/auth/drive.file',
 webRedirect:'https://sherifashrafex.github.io/pharmacy-ledger/',
 loopbackPorts:[47821,47822],
 dataFile:'ledger-data.json',
 folderName:'دفتر الصيدلية — مزامنة'
};
