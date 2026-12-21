#!/usr/bin/env python3
"""بناء مثبت Windows ل«دفتر الصيدلية» 1.0.0:
Electron runtime (نفس نسخة المعاينة المجرّبة) + موارد البرنامج الجديد + NSIS.
الأيقونة icon.ico بهوية الدفتر والعلامة للمثبت والـEXE والاختصار.
  python3 desktop/build-desktop.py
الناتج: ~/workspace/your_files/PharmacyLedger-Setup-1.0.0.exe"""
import json, os, pathlib, shutil, struct, subprocess, sys

sys.path.insert(0, '/tmp/pylibs')
import pefile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DESK = ROOT / 'desktop'
RUNTIME_SRC = pathlib.Path.home() / 'workspace/pharmacy-identity-preview-2026-12-20/desktop-preview/build-app'
MAKENSIS = pathlib.Path.home() / '.cache/electron-builder/nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/linux/makensis'
OUT = pathlib.Path.home() / 'workspace/your_files/PharmacyLedger-Setup-1.0.0.exe'
BUILD = DESK / 'build-app'
APP = BUILD / 'resources/app'
EXE = BUILD / 'PharmacyLedger.exe'
VERSION = '1.0.0'


def patch_icon(exe, ico_path):
    ico = ico_path.read_bytes()
    count = struct.unpack('<H', ico[4:6])[0]
    entries = []
    for i in range(count):
        off = 6 + i * 16
        w = ico[off] or 256
        size, pos = struct.unpack('<II', ico[off + 8:off + 16])
        entries.append((w, ico[pos:pos + size]))
    entries.sort()
    pe = pefile.PE(str(exe))
    data = bytearray(exe.read_bytes())
    icons = []
    for e in pe.DIRECTORY_ENTRY_RESOURCE.entries:
        if e.id == 3:  # RT_ICON
            for e2 in e.directory.entries:
                for e3 in e2.directory.entries:
                    icons.append(e3)
    icons.sort(key=lambda x: x.data.struct.Size)
    assert len(icons) == len(entries), (len(icons), len(entries))
    for (w, png), e3 in zip(entries, icons):
        d = e3.data.struct
        assert len(png) <= d.Size, f'{w}px icon larger than slot'
        off = pe.get_offset_from_rva(d.OffsetToData)
        data[off:off + len(png)] = png
        struct.pack_into('<I', data, e3.data.struct.get_file_offset() + 4, len(png))
    exe.write_bytes(bytes(data))
    # تحقق: الأيقونات المستخرجة = أيقونة الهوية بالظبط
    pe2 = pefile.PE(str(exe))
    got = []
    for e in pe2.DIRECTORY_ENTRY_RESOURCE.entries:
        if e.id == 3:
            for e2 in e.directory.entries:
                for e3 in e2.directory.entries:
                    d = e3.data.struct
                    got.append(pe2.get_data(d.OffsetToData, d.Size))
    got.sort(key=len)
    want = sorted((d for _, d in entries), key=len)
    assert got == want, 'icon verify failed'
    print('icon patched + verified:', [len(g) for g in got])


def patch_version_info(exe):
    """بيانات إصدار الـEXE: الاسم الجديد والإصدار 1.0.0 بدل بيانات القالب القديم.
    استبدال UTF-16 بنفس الطول أو أقصر (حشو مسافات) عشان بنية PE ما تتكسرش."""
    data = bytearray(exe.read_bytes())
    pairs = [
        ('Pharmacy Accounts', 'Pharmacy Ledger'),
        ('حسابات الصيدلية', 'دفتر الصيدلية'),
        ('PharmacyAccounts', 'PharmacyLedger'),
        ('3.0.4.0', '1.0.0.0'),
    ]
    for old, new in pairs:
        o = old.encode('utf-16-le')
        n = new.ljust(len(old)).encode('utf-16-le')
        cnt = data.count(o)
        data = bytearray(bytes(data).replace(o, n))
        print('version-info', old, '->', new, 'x', cnt)
    exe.write_bytes(bytes(data))


def main():
    if BUILD.exists():
        shutil.rmtree(BUILD)
    # Electron runtime بس، من غير موارد البرنامج القديم ولا مثبت إلغائه
    shutil.copytree(RUNTIME_SRC, BUILD, ignore=shutil.ignore_patterns(
        'resources', 'Uninstall.exe', 'app.ico', 'PharmacyAccounts.exe'))
    shutil.copy2(RUNTIME_SRC / 'PharmacyAccounts.exe', EXE)
    patch_icon(EXE, DESK / 'icon.ico')
    patch_version_info(EXE)

    APP.mkdir(parents=True)
    shutil.copy2(ROOT / 'dist/index.html', APP / 'index.html')
    for f in ['main.js', 'preload.js', 'splash.html', 'sync-secret.js']:
        shutil.copy2(DESK / f, APP / f)
    shutil.copy2(ROOT / 'dist/icon-512.png', APP / 'icon.png')
    shutil.copy2(ROOT / 'dist/ShamelSans.ttf', APP / 'ShamelSans.ttf')
    # إعداد المزامنة بصيغة CommonJS لعملية Electron الرئيسية (نفس القيم، من غير عرضها)
    cfg = (ROOT / 'ui/sync-config.js').read_text(encoding='utf-8')
    cfg = cfg.replace('window.PHARMACY_SYNC_CONFIG=', 'module.exports=')
    (APP / 'sync-config.js').write_text(cfg, encoding='utf-8')
    (APP / 'package.json').write_text(json.dumps({
        'name': 'pharmacy-ledger', 'productName': 'PharmacyLedger',
        'version': VERSION, 'description': 'دفتر الصيدلية', 'main': 'main.js',
    }, ensure_ascii=False, indent=2), encoding='utf-8')

    nsi = DESK / 'installer.nsi'
    OUT.parent.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, NSISDIR=str(MAKENSIS.parent.parent))
    r = subprocess.run([str(MAKENSIS), '-V2', str(nsi)], capture_output=True, text=True, env=env)
    print(r.stdout[-2000:], r.stderr[-2000:])
    assert r.returncode == 0 and OUT.exists(), 'makensis failed'
    print('built:', OUT, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
