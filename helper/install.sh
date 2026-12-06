#!/bin/bash
# Uyku Zamanlayıcı: Mac uyutma yardımcısını Chrome'a tanıtır.
# Kullanım: bash ~/UykuZamanlayici/helper/install.sh
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOST_NAME="com.eren.uyku_zamanlayici"
HOST_PATH="$DIR/uyku_host.py"
TEMPLATE="$DIR/$HOST_NAME.json.template"

if ! /usr/bin/python3 -c 'pass' >/dev/null 2>&1; then
  echo "HATA: /usr/bin/python3 çalışmıyor. Önce 'xcode-select --install' ile Komut Satırı Araçları'nı kur." >&2
  exit 1
fi

chmod +x "$HOST_PATH"

# Chrome her zaman; Chromium tabanlı diğer tarayıcılar sadece kuruluysa.
SUPPORT="$HOME/Library/Application Support"
TARGETS=("$SUPPORT/Google/Chrome/NativeMessagingHosts")
for B in "Google/Chrome Beta" "Chromium" "BraveSoftware/Brave-Browser" "Microsoft Edge" "Arc/User Data"; do
  [ -d "$SUPPORT/$B" ] && TARGETS+=("$SUPPORT/$B/NativeMessagingHosts")
done

for T in "${TARGETS[@]}"; do
  mkdir -p "$T"
  sed "s|__HOST_PATH__|$HOST_PATH|" "$TEMPLATE" > "$T/$HOST_NAME.json"
  echo "Kuruldu: $T/$HOST_NAME.json"
done

echo "Tamam. Eklenti popup'ını kapatıp yeniden açınca uyarı kaybolmalı."
