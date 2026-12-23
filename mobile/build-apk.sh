#!/usr/bin/env bash
# بناء APK «دفتر الصيدلية» 1.2.10 من غير Gradle:
# أيقونات من icon-512 -> aapt2 -> javac -> d8 -> zipalign -> apksigner
set -euo pipefail
cd "$(dirname "$0")"

TOOLCHAIN="$HOME/workspace/oraimo-guard/toolchain"
export JAVA_HOME="$TOOLCHAIN/jdk"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$TOOLCHAIN/sdk/build-tools/34.0.0"
ANDROID_JAR="$TOOLCHAIN/sdk/platforms/android-34/android.jar"
OUT="$HOME/workspace/your_files/PharmacyLedger-1.2.10.apk"
WORK="$PWD/build"
rm -rf "$WORK"
mkdir -p "$WORK/gen" "$WORK/classes" "$WORK/dex" "$WORK/assets" "$(dirname "$OUT")"
cp ../dist/ShamelSans.ttf "$WORK/assets/ShamelSans.ttf"

# أيقونة الدفتر والعلامة بكل الكثافات
python3 - <<'PY'
from PIL import Image
import pathlib
src = Image.open('../ui/assets/icon-maskable-512.png').convert('RGBA')
for name, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    d = pathlib.Path('res') / f'mipmap-{name}'
    d.mkdir(parents=True, exist_ok=True)
    img = src.resize((size, size), Image.LANCZOS)
    img.save(d / 'ic_launcher.png')
    img.save(d / 'ic_launcher_round.png')
print('icons ok')
PY

if [ ! -f signing.properties ]; then
  PASS="$(head -c 24 /dev/urandom | base64 | tr -d '/+=' | head -c 24)"
  printf 'storePassword=%s\nkeyAlias=pharmacyledger\n' "$PASS" > signing.properties
  chmod 600 signing.properties
fi
PASS="$(grep '^storePassword=' signing.properties | cut -d= -f2-)"
if [ ! -f pharmacyledger.keystore ]; then
  "$JAVA_HOME/bin/keytool" -genkeypair -v \
    -keystore pharmacyledger.keystore -alias pharmacyledger \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Pharmacy Ledger, O=Sherif, C=EG" >/dev/null
  chmod 600 pharmacyledger.keystore
fi

"$BT/aapt2" compile --dir res -o "$WORK/compiled.zip"
"$BT/aapt2" link -o "$WORK/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest AndroidManifest.xml \
  -A "$WORK/assets" \
  --java "$WORK/gen" \
  "$WORK/compiled.zip"

find src "$WORK/gen" -name '*.java' > "$WORK/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 --release 8 \
  -cp "$ANDROID_JAR" -d "$WORK/classes" @"$WORK/sources.txt"

# shellcheck disable=SC2046
"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$WORK/dex" \
  $(find "$WORK/classes" -name '*.class')

(cd "$WORK/dex" && zip -q "$WORK/unsigned.apk" classes.dex)
"$BT/zipalign" -p -f 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign \
  --ks pharmacyledger.keystore --ks-key-alias pharmacyledger \
  --ks-pass "pass:$PASS" --key-pass "pass:$PASS" \
  --out "$OUT" "$WORK/aligned.apk"

echo "Built: $OUT"
"$BT/apksigner" verify --verbose "$OUT" | head -5
"$BT/aapt" dump badging "$OUT" | head -8
sha256sum "$OUT"
ls -l "$OUT"
