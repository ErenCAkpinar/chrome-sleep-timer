// Uyku Zamanlayıcı: arka plan (MV3 service worker).
// Durum chrome.storage.local'da tutulur; service worker uykuya geçse de alarmlar onu uyandırır.

import { fadeAndPause, hardPause, cancelFade } from './media.js';
import { fadeAlarmTime, fadeSecondsLeft, isStale, formatEnd } from './timer-logic.js';

const HOST = 'com.eren.uyku_zamanlayici';
const ALARM_FADE = 'uyku-fade';
const ALARM_END = 'uyku-end';
// Chrome'un "ses çalıyor" bilgisi ses durduktan ~2 sn sonra düşer; o yüzden bekleriz.
const AUDIBLE_SETTLE_MS = 3000;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function getTimer() {
  const { timer } = await chrome.storage.local.get('timer');
  return timer ?? null;
}

async function setTitle(timer) {
  const title = timer ? `Uyku Zamanlayıcı · bitiş ${formatEnd(timer.endTime)}` : 'Uyku Zamanlayıcı';
  await chrome.action.setTitle({ title });
}

async function scheduleAlarms(endTime) {
  await chrome.alarms.clear(ALARM_FADE);
  await chrome.alarms.clear(ALARM_END);
  await chrome.alarms.create(ALARM_FADE, { when: fadeAlarmTime(endTime, Date.now()) });
  await chrome.alarms.create(ALARM_END, { when: endTime });
}

/** Fonksiyonu tüm web sekmelerine (iframe'ler dahil) enjekte eder; dönen sayıları toplar. */
async function runInTabs(func, args = []) {
  const tabs = await chrome.tabs.query({});
  const targets = tabs.filter(
    (t) => t.id != null && !t.discarded && /^(https?|file):/.test(t.url || '')
  );
  const inject = async (tabId) => {
    try {
      return await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, func, args });
    } catch (e) {
      // Bazı iframe'lere erişilemezse en azından ana sayfayı dene.
      return chrome.scripting.executeScript({ target: { tabId }, func, args });
    }
  };
  const results = await Promise.allSettled(targets.map((t) => inject(t.id)));
  let count = 0;
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    for (const frame of r.value) count += Number(frame.result) || 0;
  }
  return count;
}

async function unmuteOurTabs() {
  const { mutedByUs } = await chrome.storage.local.get('mutedByUs');
  if (!mutedByUs?.length) return;
  await Promise.allSettled(mutedByUs.map((id) => chrome.tabs.update(id, { muted: false })));
  await chrome.storage.local.remove('mutedByUs');
}

async function clearTimer() {
  await chrome.alarms.clear(ALARM_FADE);
  await chrome.alarms.clear(ALARM_END);
  await chrome.storage.local.remove('timer');
  await setTitle(null);
}

async function startTimer(endTime, sleepMac) {
  if (!Number.isFinite(endTime) || endTime <= Date.now()) {
    throw new Error('Geçersiz bitiş zamanı');
  }
  const timer = { endTime, sleepMac: !!sleepMac, startedAt: Date.now() };
  await chrome.storage.local.set({ timer, sleepMac: !!sleepMac });
  await scheduleAlarms(endTime);
  await setTitle(timer);
  // Önceki bir zamanlayıcıdan kalan kısma / susturma varsa geri al.
  await runInTabs(cancelFade);
  await unmuteOurTabs();
  return timer;
}

async function cancelTimer() {
  await clearTimer();
  await runInTabs(cancelFade);
  await unmuteOurTabs();
  return null;
}

async function setSleepMac(value) {
  await chrome.storage.local.set({ sleepMac: !!value });
  const timer = await getTimer();
  if (!timer) return null;
  const updated = { ...timer, sleepMac: !!value };
  await chrome.storage.local.set({ timer: updated });
  return updated;
}

/** Süre doldu: her şeyi durdur, inatçı sekmeleri sustur, gerekirse Mac'i uyut. */
async function finish(timer) {
  await clearTimer(); // önce temizle: iki kez çalışmasın
  const paused = await runInTabs(hardPause);

  await wait(AUDIBLE_SETTLE_MS);
  const audible = await chrome.tabs.query({ audible: true });
  const muted = [];
  for (const t of audible) {
    if (t.mutedInfo?.muted) continue;
    try {
      await chrome.tabs.update(t.id, { muted: true });
      muted.push(t.id);
    } catch (e) { /* sekme kapanmış olabilir */ }
  }
  if (muted.length) await chrome.storage.local.set({ mutedByUs: muted });
  console.log(`Uyku Zamanlayıcı: ${paused} öğe durduruldu, ${muted.length} sekme susturuldu.`);

  if (timer.sleepMac) {
    try {
      await chrome.runtime.sendNativeMessage(HOST, { cmd: 'sleep' });
    } catch (e) {
      console.warn('Mac uyutulamadı (yardımcı kurulu mu?):', e?.message || e);
    }
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_FADE && alarm.name !== ALARM_END) return;
  const timer = await getTimer();
  if (!timer) return;
  const now = Date.now();

  if (isStale(now, timer.endTime)) {
    // Mac uykudaydı, alarm sabah geldi: hiçbir şeye dokunma.
    console.log('Uyku Zamanlayıcı: bayat alarm, atlandı.');
    await clearTimer();
    return;
  }

  if (alarm.name === ALARM_FADE) {
    if (now < timer.endTime - 500) {
      await runInTabs(fadeAndPause, [fadeSecondsLeft(timer.endTime, now)]);
    }
  } else {
    await finish(timer);
  }
});

// Mac uyanıp kullanıcı geri dönünce bizim susturduğumuz sekmelerin sesini aç.
chrome.idle.onStateChanged.addListener((state) => {
  if (state === 'active') unmuteOurTabs();
});

async function reconcile() {
  const timer = await getTimer();
  if (!timer) {
    await setTitle(null);
    return;
  }
  if (timer.endTime <= Date.now()) {
    await clearTimer();
    return;
  }
  const end = await chrome.alarms.get(ALARM_END);
  if (!end) await scheduleAlarms(timer.endTime);
  await setTitle(timer);
}

chrome.runtime.onStartup.addListener(reconcile);
chrome.runtime.onInstalled.addListener(reconcile);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  const handlers = {
    start: () => startTimer(msg.endTime, msg.sleepMac),
    cancel: () => cancelTimer(),
    status: () => getTimer(),
    setSleepMac: () => setSleepMac(msg.value),
  };
  const handler = handlers[msg?.type];
  if (!handler) return false;
  Promise.resolve()
    .then(handler)
    .then(
      (result) => sendResponse({ ok: true, result: result ?? null }),
      (e) => sendResponse({ ok: false, error: String(e?.message || e) })
    );
  return true; // cevap asenkron
});
