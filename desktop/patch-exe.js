#!/usr/bin/env node
/* ترقيع PharmacyLedger.exe: أيقونة «دفتر الصيدلية» البنفسجية بكل المقاسات
   + بيانات الإصدار (الاسم والإصدار) عبر ResEdit، اللي بيوسّع قسم الموارد
   بدل حشر الأيقونة في خانات القالب الصغيرة.
   الاستخدام: node desktop/patch-exe.js <exe> <icon.ico> <version> */
'use strict';
const fs = require('fs');
const crypto = require('crypto');

let R;
for (const p of ['resedit', '/tmp/resedit-tool/node_modules/resedit']) {
  try { R = require(p); break; } catch (e) { /* جرّب اللي بعده */ }
}
if (!R) { console.error('resedit not found'); process.exit(1); }
const { NtExecutable, NtExecutableResource, Resource, Data } = R;

const [exePath, icoPath, version] = process.argv.slice(2);
if (!exePath || !icoPath || !version) { console.error('usage: patch-exe.js <exe> <ico> <version>'); process.exit(1); }

const exe = NtExecutable.from(fs.readFileSync(exePath));
const res = NtExecutableResource.from(exe);
const iconFile = Data.IconFile.from(fs.readFileSync(icoPath));
Resource.IconGroupEntry.replaceIconsForResource(
  res.entries, 1, 1033, iconFile.icons.map(i => i.data));

const vi = Resource.VersionInfo.fromEntries(res.entries)[0];
const [maj, min, mic] = version.split('.').map(Number);
vi.setFileVersion(maj, min, mic, 0, 1033);
vi.setProductVersion(maj, min, mic, 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  CompanyName: 'Sherif Ashraf',
  FileDescription: 'دفتر الصيدلية',
  FileVersion: version,
  InternalName: 'PharmacyLedger',
  LegalCopyright: 'Sherif Ashraf',
  OriginalFilename: 'PharmacyLedger.exe',
  ProductName: 'دفتر الصيدلية',
  ProductVersion: version,
}, true);
try { vi.removeStringValue({ lang: 1033, codepage: 1200 }, 'SquirrelAwareVersion', false); } catch (e) {}
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));

/* تحقق بعد الكتابة: الأيقونات المستخرجة = icon.ico بايت-ببايت،
   وبيانات الإصدار نظيفة، وصفر إشارة لاسم البرنامج القديم في الـEXE. */
const buf = fs.readFileSync(exePath);
const res2 = NtExecutableResource.from(NtExecutable.from(buf));
const want = iconFile.icons.map(i => Buffer.from(i.data.bin || i.data));
const got = res2.entries.filter(e => e.type === 3)
  .sort((a, b) => a.id - b.id).map(e => Buffer.from(e.bin));
if (got.length !== want.length || !got.every((b, i) => b.equals(want[i]))) {
  console.error('icon verify failed'); process.exit(1);
}
const vi2 = Resource.VersionInfo.fromEntries(res2.entries)[0];
const strings = vi2.getStringValues({ lang: 1033, codepage: 1200 });
const f = vi2.fixedInfo;
const fixed = [f.fileVersionMS, f.productVersionMS].map(ms => (ms >>> 16) + '.' + (ms & 65535)).join('/');
if (strings.ProductName !== 'دفتر الصيدلية' || strings.FileVersion !== version ||
    strings.ProductVersion !== version || strings.OriginalFilename !== 'PharmacyLedger.exe' ||
    fixed !== maj + '.' + min + '/' + maj + '.' + min) {
  console.error('version-info verify failed', strings, fixed); process.exit(1);
}
const latin = buf.toString('latin1');
for (const s of ['Pharmacy Accounts', 'PharmacyAccounts', 'حسابات الصيدلية']) {
  if (latin.includes(Buffer.from(s, 'utf16le').toString('latin1')) ||
      latin.includes(Buffer.from(s, 'utf8').toString('latin1'))) {
    console.error('old-program reference remains:', s); process.exit(1);
  }
}
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
console.log('icon patched + verified:', got.map(b => b.length).join(','));
console.log('icon sha256:', got.map(sha).join(' '));
console.log('version-info verified:', JSON.stringify(strings), 'fixed', fixed);
