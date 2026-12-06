// Saf zamanlayıcı mantığı: Chrome API'si kullanmaz, node ile test edilir.

export const FADE_SECONDS = 30;
export const FADE_MS = FADE_SECONDS * 1000;
// Alarm bitişten bu kadar geç gelirse "bayat" sayılır (Mac zaten uyumuştu, sabah
// uyanınca kaçırılmış alarm tetikleniyor): o zaman hiçbir şey durdurulmaz, Mac uyutulmaz.
export const STALE_GRACE_MS = 2 * 60 * 1000;
export const MIN_MINUTES = 1;
export const MAX_MINUTES = 600;

/** "dk" girişinden bitiş zamanı (ms). Geçersizse RangeError. */
export function endTimeFromMinutes(minutes, now = Date.now()) {
  const m = Number(minutes);
  if (!Number.isFinite(m) || m < MIN_MINUTES || m > MAX_MINUTES) {
    throw new RangeError(`Süre ${MIN_MINUTES}–${MAX_MINUTES} dk arasında olmalı`);
  }
  return now + Math.round(m * 60) * 1000;
}

/** "HH:MM" saatinden bitiş zamanı (ms). Saat bugün geçtiyse (veya şu an ise) yarına kurulur. */
export function endTimeFromClock(hhmm, now = Date.now()) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm).trim());
  if (!match) throw new RangeError('Saat SS:DD biçiminde olmalı (ör. 02:30)');
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) throw new RangeError('Geçersiz saat');
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  if (target.getTime() <= now) target.setDate(target.getDate() + 1);
  return target.getTime();
}

/** Ses kısma alarmının zamanı: bitişten 30 sn önce, ama geçmişte olamaz. */
export function fadeAlarmTime(endTime, now = Date.now()) {
  return Math.max(endTime - FADE_MS, now + 500);
}

/** Ses kısma başladığında bitişe kalan saniye (1–30 arası). */
export function fadeSecondsLeft(endTime, now = Date.now()) {
  const s = (endTime - now) / 1000;
  return Math.min(FADE_SECONDS, Math.max(1, s));
}

export function isStale(now, endTime) {
  return now - endTime > STALE_GRACE_MS;
}

/** Kalan süreyi "1:05:09" veya "29:59" biçiminde yazar. */
export function formatRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Bitiş saatini "01:47" veya "yarın 01:47" olarak yazar. */
export function formatEnd(endTime, now = Date.now()) {
  const end = new Date(endTime);
  const clock = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
  const today = new Date(now);
  const sameDay =
    end.getFullYear() === today.getFullYear() &&
    end.getMonth() === today.getMonth() &&
    end.getDate() === today.getDate();
  return sameDay ? clock : `yarın ${clock}`;
}
