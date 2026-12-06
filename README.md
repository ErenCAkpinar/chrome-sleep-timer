# 🌙 Chrome Sleep Timer · Uyku Zamanlayıcı

[![test](https://github.com/ErenCAkpinar/chrome-sleep-timer/actions/workflows/test.yml/badge.svg)](https://github.com/ErenCAkpinar/chrome-sleep-timer/actions/workflows/test.yml)

A Spotify-style sleep timer for Chrome. When the time is up it fades the sound out, pauses every
video and audio player in all tabs, and puts your Mac to sleep.

Spotify'daki gibi uyku zamanlayıcı, ama Chrome için. Süre dolunca sesi yavaşça kısar, tüm sekmelerdeki
videoları durdurur ve Mac'i uyutur.

<p align="center">
  <img src="docs/screenshot-idle.png" width="300" alt="Timer picker">
  &nbsp;&nbsp;
  <img src="docs/screenshot-active.png" width="300" alt="Countdown">
</p>

**[English](#english)** · **[Türkçe](#türkçe)**

---

## English

### Why

I keep falling asleep while watching videos on my Mac. Neither macOS nor YouTube has a sleep
timer, so the video plays all night and the Mac never sleeps. This extension fixes that.

### Features

- **Works on every site:** YouTube, Netflix, Prime Video, Disney+, Twitch, embedded players in iframes and Shadow DOM
- **Timer options:** presets (15 min – 2 h), custom minutes (1–600), or a clock time (e.g. 02:30; rolls over to tomorrow if it has passed)
- **Gentle fade-out:** the volume ramps down over the last 30 seconds, then every player pauses. The original volume is restored afterwards, so it isn't stuck at 0 in the morning.
- **Puts the Mac to sleep** (optional, macOS) through a small native-messaging helper
- **Safe on wake-up:** if the Mac fell asleep before the timer ended, the late alarm is ignored, so the Mac doesn't go back to sleep the moment you open it
- **No tracking:** no network requests, no analytics. Everything stays on your computer.

> The interface is in Turkish.

### How it works

| Time | What happens |
|---|---|
| End − 30 s | Volume of every playing `<video>` / `<audio>` fades to 0 |
| End | Everything pauses and the original volume is restored |
| End + 3 s | Tabs that are still making sound get muted (and unmuted when you come back) |
| End + 4 s | The Mac goes to sleep (`pmset sleepnow`) |

Chrome extensions can't put the computer to sleep on their own, so `helper/uyku_host.py` is
registered as a [native messaging host](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging).
It accepts messages only from this extension's ID and only does two things: reply to `ping`
and run `pmset sleepnow`.

### Requirements

- Chrome 120+ (or another Chromium-based browser: Brave, Edge, Arc)
- For the Mac sleep feature: macOS with `/usr/bin/python3` (install with `xcode-select --install` if it's missing)
- On Windows/Linux the fade-out and pause still work, but the Mac sleep step doesn't

### Install

1. Clone the repo:
   ```bash
   git clone https://github.com/ErenCAkpinar/chrome-sleep-timer.git
   ```
2. In Chrome, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**,
   and select the **`extension`** folder inside the repo (not the repo root).
3. Install the Mac sleep helper:
   ```bash
   cd chrome-sleep-timer
   bash helper/install.sh
   ```
4. Pin the extension from the puzzle icon. If the popup shows no yellow "helper not installed"
   warning, everything is ready.

The extension ID is always `kmochbkkboenioinkkoldeogplbdalii` (it comes from the `key` in
`manifest.json`), so the helper knows which extension to trust.

### Permissions

| Permission | Why |
|---|---|
| `<all_urls>`, `scripting`, `tabs` | to find and pause media players on any site |
| `alarms`, `storage` | to keep the timer running after Chrome unloads the background worker |
| `idle` | to unmute tabs when you come back |
| `nativeMessaging` | to ask the helper to put the Mac to sleep |

### Development

```bash
npm test                          # timer logic tests (Node 20+)
python3 -m http.server 8765       # then open:
#   http://localhost:8765/test/media.html          fade/pause test page
#   http://localhost:8765/test/popup-preview.html  popup outside the extension
```

The helper can be tested without putting the Mac to sleep:

```bash
python3 -c 'import json,struct,subprocess;m=json.dumps({"cmd":"sleep","dryRun":True}).encode();o=subprocess.run(["helper/uyku_host.py"],input=struct.pack("@I",len(m))+m,capture_output=True).stdout;print(o[4:].decode())'
```

### Uninstall

Remove the extension from `chrome://extensions`, then run:

```bash
bash helper/uninstall.sh
```

---

## Türkçe

### Neden

Mac'te video izlerken uyuyakalıyorum. Ne macOS'ta ne YouTube'da uyku zamanlayıcı var;
video sabaha kadar oynuyor ve Mac hiç uyumuyor. Bu eklenti o sorunu çözüyor.

### Özellikler

- **Her sitede çalışır:** YouTube, Netflix, Prime Video, Disney+, Twitch, iframe ve Shadow DOM içindeki gömülü oynatıcılar
- **Süre seçenekleri:** hazır süreler (15 dk – 2 sa), özel dakika (1–600) veya saat (ör. 02:30; saat geçtiyse ertesi güne kurulur)
- **Yavaşça kısma:** son 30 saniyede ses azalır, sonra tüm oynatıcılar durur. Ses seviyesi eski haline döner, sabah 0'da kalmaz.
- **Mac'i uyutur** (isteğe bağlı, macOS): küçük bir native messaging yardımcısıyla
- **Uyanınca güvenli:** Mac zamanlayıcı dolmadan uyuduysa geç gelen alarm yok sayılır; sabah açınca Mac birden uykuya geçmez
- **Takip yok:** hiçbir ağ isteği veya analitik yok, her şey bilgisayarında kalır

### Nasıl çalışır

| Zaman | Ne olur |
|---|---|
| Bitişten 30 sn önce | Çalan her video/sesin sesi yavaşça 0'a iner |
| Bitiş | Hepsi durdurulur, ses seviyesi eski haline getirilir |
| +3 sn | Hâlâ ses çıkaran sekmeler susturulur (geri dönünce sesleri açılır) |
| +4 sn | Mac uyur (`pmset sleepnow`) |

### Kurulum

1. Repoyu indir:
   ```bash
   git clone https://github.com/ErenCAkpinar/chrome-sleep-timer.git
   ```
2. Chrome'da `chrome://extensions` aç → sağ üstten **Geliştirici modu**'nu aç →
   **Paketlenmemiş öğe yükle** → repo içindeki **`extension`** klasörünü seç (ana klasörü değil).
3. Mac uyutma yardımcısını kur:
   ```bash
   cd chrome-sleep-timer
   bash helper/install.sh
   ```
4. Yapboz ikonundan eklentiyi sabitle 📌. Popup'ta sarı "yardımcı kurulu değil" uyarısı yoksa her şey hazır.

### Kullanım

- **Hazır süre:** 15 dk, 30 dk, 45 dk, 1 sa, 1,5 sa, 2 sa (tek tık)
- **Özel:** istediğin dakika
- **Saat:** ör. 02:30
- **Süre dolunca Mac'i de uyut:** kapatırsan sadece video durur
- Zamanlayıcı çalışırken popup geri sayımı gösterir; **İptal et** ile durdurursun. Ses kısılırken iptal edersen ses geri gelir.

### Sorun giderme

- **Mac uyumadı:** `~/Library/Logs/UykuZamanlayici.log` dosyasına bak. "sleep: Mac uyutuluyor" satırı yoksa
  yardımcı çağrılmamıştır: `bash helper/install.sh`'i tekrar çalıştır ve eklentiyi `chrome://extensions`'ta yenile (↻).
- **Bir sitede video durmadı:** o sekme yine de susturulur ve Mac uyur. Hangi site olduğunu bir issue olarak aç.

### Kaldırma

`chrome://extensions` → Uyku Zamanlayıcı → **Kaldır**, sonra:

```bash
bash helper/uninstall.sh
```

---

## Project structure · Dosya yapısı

```
extension/        Chrome extension (Manifest V3)
  background.js     timer, alarms, pause + sleep flow
  media.js          fade-out / pause code injected into pages
  timer-logic.js    pure time calculations (unit-tested)
  popup.*           UI
helper/           macOS sleep helper (native messaging host)
tools/            icon generator
test/             Node tests + browser test pages
docs/             screenshots
```

## License

[MIT](LICENSE)
