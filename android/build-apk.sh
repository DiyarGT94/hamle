#!/usr/bin/env bash
# Builds Hamle.apk from ../web without Gradle.
# Works with the Android SDK (ANDROID_HOME, build-tools: aapt + d8 + apksigner + zipalign)
# or on Ubuntu/Debian with:  sudo apt install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk
# Usage:  bash android/build-apk.sh   ->  release/Hamle.apk
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
OUT="$ROOT/android/build"
DEST="${DEST:-$ROOT/release}"
KEYSTORE="${KEYSTORE:-$ROOT/android/keystore/hamle-release.jks}"
KS_PASS="${KS_PASS:-}"
PASS_FILE="$ROOT/android/keystore/password.txt"   # git ignores the whole folder
[ -z "$KS_PASS" ] && [ -f "$PASS_FILE" ] && KS_PASS="$(cat "$PASS_FILE")"
KEY_ALIAS="${KEY_ALIAS:-hamle}"

# ---- locate tools
BT=""; if [ -n "${ANDROID_HOME:-}" ] && [ -d "$ANDROID_HOME/build-tools" ]; then BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"; fi
AAPT="$( [ -n "$BT" ] && [ -x "$BT/aapt" ] && echo "$BT/aapt" || command -v aapt )"
ZIPALIGN="$( [ -n "$BT" ] && [ -x "$BT/zipalign" ] && echo "$BT/zipalign" || command -v zipalign )"
APKSIGNER="$( [ -n "$BT" ] && [ -x "$BT/apksigner" ] && echo "$BT/apksigner" || command -v apksigner )"
D8="$( [ -n "$BT" ] && [ -x "$BT/d8" ] && echo "$BT/d8" || true )"
DX="$(command -v dalvik-exchange || command -v dx || true)"
ANDROID_JAR=""
if [ -n "${ANDROID_HOME:-}" ]; then ANDROID_JAR="$(ls "$ANDROID_HOME"/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1 || true)"; fi
[ -z "$ANDROID_JAR" ] && ANDROID_JAR="$(ls /usr/lib/android-sdk/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1 || true)"
for t in AAPT ZIPALIGN APKSIGNER ANDROID_JAR; do [ -n "${!t}" ] || { echo "Missing tool: $t"; exit 1; }; done
echo "aapt=$AAPT  android.jar=$ANDROID_JAR  dexer=${D8:-$DX}"

# ---- web assets
rm -rf "$OUT" && mkdir -p "$OUT/assets/www" "$OUT/gen" "$OUT/classes" "$OUT/dex"
( cd "$ROOT/web" && cp -r index.html pieces.html gt94-link.js config.js manifest.webmanifest css dist data assets "$OUT/assets/www/" )
rm -f "$OUT/assets/www/dist/"*.map
mkdir -p "$OUT/assets/www/vendor/supabase" && cp "$ROOT/web/vendor/supabase/supabase.js" "$ROOT/web/vendor/supabase/LICENSE.txt" "$OUT/assets/www/vendor/supabase/"
mkdir -p "$OUT/assets/www/vendor/stockfish"
cp "$ROOT/web/vendor/stockfish/stockfish-19-lite-single.js" "$ROOT/web/vendor/stockfish/stockfish-19-lite-single.wasm" "$ROOT/web/vendor/stockfish/sf-embedded.js" "$ROOT/web/vendor/stockfish/COPYING.txt" "$OUT/assets/www/vendor/stockfish/"
rm -f "$OUT"/assets/www/dist/*.map

# ---- compile
"$AAPT" package -f -m -J "$OUT/gen" -M AndroidManifest.xml -S res -I "$ANDROID_JAR"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v "^warning\|^Note\|bootstrap\|^1 warning\|^3 warnings\|^4 warnings" || true
if [ -n "$D8" ]; then "$D8" --release --lib "$ANDROID_JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class');
else "$DX" --dex --output="$OUT/dex/classes.dex" "$OUT/classes"; fi

# ---- package
"$AAPT" package -f -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$ANDROID_JAR" -F "$OUT/hamle-unsigned.apk" -0 wasm
( cd "$OUT/dex" && "$AAPT" add "$OUT/hamle-unsigned.apk" classes.dex >/dev/null )
"$ZIPALIGN" -f -p 4 "$OUT/hamle-unsigned.apk" "$OUT/hamle-aligned.apk"

# ---- sign (creates a keystore on first run — keep it to publish updates!)
if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")"
  if [ -z "$KS_PASS" ]; then KS_PASS="$(openssl rand -hex 16)"; (umask 077; printf %s "$KS_PASS" > "$PASS_FILE"); echo "New password: $PASS_FILE"; fi
  keytool -genkeypair -keystore "$KEYSTORE" -alias "$KEY_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" -dname "CN=Diyar Ozturk, OU=Hamle, O=Hamle Chess Coach, L=Istanbul, C=TR" >/dev/null 2>&1
  echo "New keystore: $KEYSTORE"
fi
[ -n "$KS_PASS" ] || { echo "Give the password of the keystore in KS_PASS."; exit 1; }
mkdir -p "$DEST"
export KS_PASS
"$APKSIGNER" sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KS_PASS --key-pass env:KS_PASS --out "$DEST/Hamle.apk" "$OUT/hamle-aligned.apk"
"$APKSIGNER" verify --print-certs "$DEST/Hamle.apk" | head -3
ls -la "$DEST/Hamle.apk"
