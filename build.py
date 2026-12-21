#!/usr/bin/env python3
"""بناء البرنامج الجديد: يجمع الواجهة ومنطق core/ في dist/index.html واحدة زي منهج القديم.
الواجهة بتستخدم نفس منطق core/dates وcore/accounts وusers/permissions وreports
وconfig/app-config (بيتبنوا قبل ui/app-core.js) — مفيش نسخة تانية من القواعد.
الاسم والرقم من config/app-config.js بس (مكان واحد).
  python3 build.py           يبني dist/ ويحدّث build.json
  python3 build.py --check   يبني في الذاكرة ويقارن بالبصمة المحفوظة"""
import base64, hashlib, json, pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent
UI = ROOT / 'ui'
# (علامة التضمين في shell.html، الملف) — الترتيب مهم: المنطق قبل الواجهة
MODULES = [
    ('STYLES', 'ui/styles.css'),
    ('theme-boot.js', 'ui/theme-boot.js'),
    ('sync-engine.js', 'ui/sync-engine.js'),
    ('sync-ops.js', 'ui/sync-ops.js'),
    ('sync-config.js', 'ui/sync-config.js'),
    ('config/app-config.js', 'config/app-config.js'),
    ('users/permissions.js', 'users/permissions.js'),
    ('core/dates/dates.js', 'core/dates/dates.js'),
    ('core/accounts/accounts.js', 'core/accounts/accounts.js'),
    ('reports/reports.js', 'reports/reports.js'),
    ('core/integration/integration.js', 'core/integration/integration.js'),
    ('app-core.js', 'ui/app-core.js'),
]


def config():
    t = (ROOT / 'config/app-config.js').read_text(encoding='utf-8')
    name = re.search(r"name:\s*'([^']+)'", t).group(1)
    ver = re.search(r"version:\s*'([^']+)'", t).group(1)
    return name, ver


def build_text():
    name, ver = config()
    shell = (UI / 'shell.html').read_text(encoding='utf-8')
    # build-version token في shell بيتحل من الإعداد
    shell = shell.replace('@@build-version.js@@',
                          "window.PHARMACY_BUILD_VERSION='%s';" % ver)
    for token_name, rel in MODULES:
        token = '@@%s@@' % token_name
        if shell.count(token) != 1:
            raise SystemExit('shell.html لازم يحتوي %s مرة واحدة' % token)
        shell = shell.replace(token, (ROOT / rel).read_text(encoding='utf-8'))
    shell = shell.replace('@@APP_NAME@@', name).replace('@@APP_VERSION@@', ver)
    if '@@' in shell:
        raise SystemExit('فيه علامة تضمين ما اتستبدلتش')
    return shell


def main():
    text = build_text()
    digest = hashlib.sha256(text.encode('utf-8')).hexdigest()
    meta_path = ROOT / 'build.json'
    meta = json.loads(meta_path.read_text(encoding='utf-8')) if meta_path.exists() else {}
    if '--check' in sys.argv:
        ok = digest == meta.get('baseline_sha256')
        print(('مطابق' if ok else 'مختلف') + ' — ' + digest)
        return 0 if ok else 1
    dist = ROOT / 'dist'; dist.mkdir(exist_ok=True)
    (dist / 'index.html').write_text(text, encoding='utf-8')
    for f in (UI / 'assets').iterdir():
        if f.suffix == '.b64':  # أصول ثنائية محفوظة نصيًا في الريبو
            (dist / f.stem).write_bytes(base64.b64decode(f.read_text(encoding='ascii')))
        elif not (UI / 'assets' / (f.name + '.b64')).exists():
            shutil.copy2(f, dist / f.name)
    name, ver = config()
    for f in ['manifest.webmanifest', 'sw.js']:
        t = (UI / f).read_text(encoding='utf-8')
        (dist / f).write_text(t.replace('@@APP_NAME@@', name).replace('@@APP_VERSION@@', ver), encoding='utf-8')
    meta_path.write_text(json.dumps(
        {'baseline_sha256': digest, 'bytes': len(text.encode('utf-8')), 'version': ver},
        ensure_ascii=False, indent=1), encoding='utf-8')
    print('اتبنى dist/index.html: %s بايت — sha256 %s' % (len(text.encode('utf-8')), digest))
    return 0


if __name__ == '__main__':
    sys.exit(main())
