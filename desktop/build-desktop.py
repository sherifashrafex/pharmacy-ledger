#!/usr/bin/env python3
"""بناء مثبت Windows ل«دفتر الصيدلية» 2.0.6:
Electron runtime (نفس نسخة المعاينة المجرّبة) + موارد البرنامج الجديد + NSIS.
الأيقونة icon.ico البنفسجية للمثبت والـEXE والاختصار.
  python3 desktop/build-desktop.py
الناتج: ~/workspace/your_files/PharmacyLedger-Setup-2.0.6.exe"""
import json, os, pathlib, shutil, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
DESK = ROOT / 'desktop'
RUNTIME_SRC = pathlib.Path.home() / 'workspace/pharmacy-resolution-trial-2026-12-25/desktop/build-trial-app'  # Electron runtime (المصدر القديم اتحذف في تنظيف 2026-12-25)
MAKENSIS = pathlib.Path.home() / '.cache/electron-builder/nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/linux/makensis'
OUT = pathlib.Path.home() / 'workspace/your_files/PharmacyLedger-Setup-2.0.6.exe'
BUILD = DESK / 'build-app'
APP = BUILD / 'resources/app'
EXE = BUILD / 'PharmacyLedger.exe'
VERSION = '2.0.6'


def patch_exe(exe):
    """أيقونة بنفسجية بكل المقاسات + بيانات إصدار نظيفة عبر ResEdit
    (desktop/patch-exe.js) — الأيقونة الجديدة أكبر من خانات قالب Electron،
    فالاستبدال لازم يوسّع قسم الموارد. التحقق جوه السكربت نفسه."""
    tool = pathlib.Path('/tmp/resedit-tool/node_modules/resedit')
    if not tool.exists():
        subprocess.run(['npm', 'install', '--prefix', '/tmp/resedit-tool',
                        'resedit@1.7.2', '--no-audit', '--no-fund'],
                       check=True, capture_output=True, text=True)
    r = subprocess.run(['node', str(DESK / 'patch-exe.js'), str(exe),
                        str(DESK / 'icon.ico'), VERSION],
                       capture_output=True, text=True)
    print(r.stdout, r.stderr)
    assert r.returncode == 0, 'patch-exe.js failed'


def main():
    if BUILD.exists():
        shutil.rmtree(BUILD)
    # Electron runtime بس، من غير موارد البرنامج القديم ولا مثبت إلغائه
    shutil.copytree(RUNTIME_SRC, BUILD, ignore=shutil.ignore_patterns(
        'resources', 'Uninstall.exe', 'app.ico', 'PharmacyLedgerResolutionTrial.exe'))
    shutil.copy2(RUNTIME_SRC / 'PharmacyLedgerResolutionTrial.exe', EXE)
    patch_exe(EXE)

    APP.mkdir(parents=True)
    shutil.copy2(ROOT / 'dist/index.html', APP / 'index.html')
    for f in ['main.js', 'preload.js', 'splash.html', 'splash-themes.js', 'sync-secret.js', 'resolution-controller.js', 'resolution-helper.ps1', 'window-resolution-state.js']:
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
