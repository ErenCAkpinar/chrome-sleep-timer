#!/bin/bash
# Uyku Zamanlayıcı: Mac uyutma yardımcısını kaldırır.
set -euo pipefail
HOST_NAME="com.eren.uyku_zamanlayici"
SUPPORT="$HOME/Library/Application Support"
for B in "Google/Chrome" "Google/Chrome Beta" "Chromium" "BraveSoftware/Brave-Browser" "Microsoft Edge" "Arc/User Data"; do
  F="$SUPPORT/$B/NativeMessagingHosts/$HOST_NAME.json"
  if [ -f "$F" ]; then rm "$F"; echo "Silindi: $F"; fi
done
echo "Tamam."
