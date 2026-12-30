#!/usr/bin/env bash
# Derlenen APK'yı Taha'nın kendi anahtarıyla imzalar (GitHub Actions çağırır, bkz. IMZA.md).
set -euo pipefail
APK=${APK:-android/app/build/outputs/apk/release/app-release.apk}
DEBUG_KS=${DEBUG_KS:-android/app/debug.keystore}
BODY=$(gh api "repos/$GITHUB_REPOSITORY/releases/latest" --jq '.body')
# Bir önceki sürüm yeni anahtarla mı imzalanmıştı?
PREV=$(printf '%s' "$BODY" | grep -o 'nur:signer=[0-9a-f]*' | head -1 | cut -d= -f2 || true)
if [ -z "${KS_BASE64:-}" ] || [ -z "${KS_PASS:-}" ]; then
  if [ -n "$PREV" ]; then echo "::error::Son sürüm yeni anahtarla imzalı ama anahtar secret'ları yok; bu APK telefonlara kurulamazdı."; exit 1; fi
  echo "::warning::İmza anahtarı tanımlı değil; eski anahtar kullanılıyor (IMZA.md)."
  exit 0
fi
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
KS="$RUNNER_TEMP/taha.p12"; SOY="$RUNNER_TEMP/soy"
trap 'rm -f "$KS" "$SOY"' EXIT
(umask 077; printf '%s' "$KS_BASE64" | base64 -di > "$KS")
OLD=(--ks "$DEBUG_KS" --ks-key-alias androiddebugkey --ks-pass pass:android)
NEW=(--ks "$KS" --ks-key-alias taha --ks-pass env:KS_PASS)
"$BT/apksigner" rotate --out "$SOY" --old-signer "${OLD[@]}" --set-rollback false --new-signer "${NEW[@]}"
"$BT/apksigner" sign --lineage "$SOY" --rotation-min-sdk-version 28 --out imzali.apk "${OLD[@]}" --next-signer "${NEW[@]}" "$APK"
"$BT/zipalign" -c -P 16 4 imzali.apk
"$BT/apksigner" verify --min-sdk-version 24 imzali.apk
SIGNER=$("$BT/apksigner" verify --print-certs --min-sdk-version 28 imzali.apk | grep -o 'SHA-256 digest: [0-9a-f]*' | head -1 | awk '{print $3}')
WANT=$(keytool -exportcert -keystore "$KS" -alias taha -storepass:env KS_PASS 2>/dev/null | sha256sum | cut -d' ' -f1)
if [ "$SIGNER" != "$WANT" ]; then echo "::error::APK beklenen anahtarla imzalanmadı ($SIGNER / $WANT)"; exit 1; fi
if [ -n "$PREV" ] && [ "$PREV" != "$SIGNER" ]; then echo "::error::Anahtar son sürümdekinden farklı; telefonlar güncellemeyi reddederdi."; exit 1; fi
mv imzali.apk "$APK"
echo "signer=$SIGNER" >> "$GITHUB_OUTPUT"
echo "Yeni anahtarla imzalandı: $SIGNER"
