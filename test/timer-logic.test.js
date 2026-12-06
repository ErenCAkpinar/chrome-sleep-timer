import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  endTimeFromMinutes,
  endTimeFromClock,
  fadeAlarmTime,
  fadeSecondsLeft,
  isStale,
  formatRemaining,
  formatEnd,
  FADE_MS,
  STALE_GRACE_MS,
} from '../extension/timer-logic.js';

const at = (h, m, s = 0) => new Date(2026, 11, 6, h, m, s).getTime(); // 6 Aralık 2026

test('dakika → bitiş zamanı', () => {
  const now = at(23, 0);
  assert.equal(endTimeFromMinutes(30, now), now + 30 * 60_000);
  assert.equal(endTimeFromMinutes('45', now), now + 45 * 60_000);
  assert.throws(() => endTimeFromMinutes(0, now), RangeError);
  assert.throws(() => endTimeFromMinutes(601, now), RangeError);
  assert.throws(() => endTimeFromMinutes('abc', now), RangeError);
});

test('saat: ileride ise bugün, geçtiyse yarın', () => {
  assert.equal(endTimeFromClock('23:30', at(23, 0)), at(23, 30));
  // 23:00'te 02:30 seçilirse ertesi gün 02:30
  assert.equal(endTimeFromClock('02:30', at(23, 0)), new Date(2026, 11, 7, 2, 30).getTime());
  // tam şu an → yarın
  assert.equal(endTimeFromClock('23:00', at(23, 0)), new Date(2026, 11, 7, 23, 0).getTime());
  // bir dakika sonrası → bugün
  assert.equal(endTimeFromClock('23:01', at(23, 0, 30)), at(23, 1));
  assert.throws(() => endTimeFromClock('25:00', at(23, 0)), RangeError);
  assert.throws(() => endTimeFromClock('bla', at(23, 0)), RangeError);
});

test('ses kısma alarmı bitişten 30 sn önce, geçmişte değil', () => {
  const now = at(23, 0);
  const end = now + 10 * 60_000;
  assert.equal(fadeAlarmTime(end, now), end - FADE_MS);
  // bitişe 10 sn kaldıysa hemen (yarım sn sonra)
  assert.equal(fadeAlarmTime(now + 10_000, now), now + 500);
  assert.equal(fadeSecondsLeft(end, end - FADE_MS), 30);
  assert.equal(fadeSecondsLeft(now + 10_000, now), 10);
  assert.equal(fadeSecondsLeft(now, now), 1);
});

test('bayat alarm: Mac uykudan sabah uyanınca hiçbir şey yapma', () => {
  const end = at(1, 0);
  assert.equal(isStale(end, end), false);
  assert.equal(isStale(end + 5_000, end), false);
  assert.equal(isStale(end + STALE_GRACE_MS + 1, end), true);
  assert.equal(isStale(at(8, 30), end), true);
});

test('biçimlendirme', () => {
  assert.equal(formatRemaining(29 * 60_000 + 59_000), '29:59');
  assert.equal(formatRemaining(3_909_000), '1:05:09');
  assert.equal(formatRemaining(-5), '00:00');
  assert.equal(formatRemaining(400), '00:01'); // yukarı yuvarla
  assert.equal(formatEnd(at(23, 47), at(23, 0)), '23:47');
  assert.equal(formatEnd(new Date(2026, 11, 7, 1, 47).getTime(), at(23, 0)), 'yarın 01:47');
});
