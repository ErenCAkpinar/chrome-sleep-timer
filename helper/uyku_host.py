#!/usr/bin/python3
"""Uyku Zamanlayıcı: Native Messaging yardımcısı.

Chrome eklentisi bir mesaj gönderir; bu script onu okur ve gerekirse Mac'i uyutur.
Protokol: 4 bayt uzunluk (yerel bayt sırası) + UTF-8 JSON, iki yönde de.

Komutlar:
  {"cmd": "ping"}                   -> {"ok": true, "version": ...}
  {"cmd": "sleep"}                  -> Mac'i 1 sn sonra uyutur (pmset sleepnow, sudo gerekmez)
  {"cmd": "sleep", "dryRun": true}  -> uyutmaz, sadece "uyuturdum" der (test için)
"""
import datetime
import json
import os
import shlex
import struct
import subprocess
import sys

VERSION = "1.0.0"
LOG = os.path.expanduser("~/Library/Logs/UykuZamanlayici.log")


def log(text):
    try:
        stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        with open(LOG, "a", encoding="utf-8") as f:
            f.write("%s  %s\n" % (stamp, text))
    except OSError:
        pass


def read_message():
    raw = sys.stdin.buffer.read(4)
    if len(raw) < 4:
        return None
    (length,) = struct.unpack("@I", raw)
    if length > 1024 * 1024:
        return None
    data = sys.stdin.buffer.read(length)
    return json.loads(data.decode("utf-8"))


def send(obj):
    data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    sys.stdout.buffer.write(struct.pack("@I", len(data)) + data)
    sys.stdout.buffer.flush()


def sleep_mac():
    # Chrome cevabı aldıktan sonra bu süreci kapatabilir; o yüzden uyutma işini
    # ayrı bir oturumda (start_new_session) başlatıp hemen cevap veriyoruz.
    cmd = "sleep 1; /usr/bin/pmset sleepnow >> %s 2>&1" % shlex.quote(LOG)
    subprocess.Popen(
        ["/bin/sh", "-c", cmd],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
        close_fds=True,
    )


def main():
    try:
        msg = read_message() or {}
    except (ValueError, UnicodeDecodeError) as e:
        send({"ok": False, "error": "mesaj okunamadı: %s" % e})
        return

    cmd = msg.get("cmd")
    if cmd == "ping":
        send({"ok": True, "version": VERSION})
    elif cmd == "sleep":
        if msg.get("dryRun"):
            log("sleep (deneme): Mac uyutulmadı")
            send({"ok": True, "dryRun": True, "message": "uyuturdum (deneme)"})
        else:
            log("sleep: Mac uyutuluyor")
            sleep_mac()
            send({"ok": True, "sleeping": True})
    else:
        send({"ok": False, "error": "bilinmeyen komut: %r" % (cmd,)})


if __name__ == "__main__":
    main()
