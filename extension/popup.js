import {
  endTimeFromMinutes,
  endTimeFromClock,
  formatRemaining,
  formatEnd,
  FADE_SECONDS,
} from './timer-logic.js';

const HOST = 'com.eren.uyku_zamanlayici';
const $ = (id) => document.getElementById(id);

let hostOk = null; // null: bilinmiyor
let tick = 0;

async function send(type, extra = {}) {
  const res = await chrome.runtime.sendMessage({ type, ...extra });
  if (!res?.ok) throw new Error(res?.error || 'Bilinmeyen hata');
  return res.result;
}

function showError(text) {
  $('error').textContent = text;
  $('error').hidden = !text;
}

function updateHostWarn() {
  $('hostWarn').hidden = !($('sleepMac').checked && hostOk === false);
}

function render(timer) {
  clearInterval(tick);
  $('idle').hidden = !!timer;
  $('active').hidden = !timer;
  if (!timer) return;

  const update = () => {
    const left = timer.endTime - Date.now();
    $('countdown').textContent = formatRemaining(left);
    $('endsAt').textContent = `Bitiş: ${formatEnd(timer.endTime)}`;
    $('status').textContent =
      left <= FADE_SECONDS * 1000
        ? 'Ses yavaşça kısılıyor…'
        : `Son ${FADE_SECONDS} sn'de ses yavaşça kısılır.`;
    if (left <= 0) {
      clearInterval(tick);
      setTimeout(refresh, 1500);
    }
  };
  update();
  tick = setInterval(update, 250);
}

async function refresh() {
  try {
    render(await send('status'));
  } catch (e) {
    showError(e.message);
  }
}

async function start(makeEndTime) {
  showError('');
  try {
    const endTime = makeEndTime();
    render(await send('start', { endTime, sleepMac: $('sleepMac').checked }));
  } catch (e) {
    showError(e.message);
  }
}

async function checkHost() {
  try {
    const r = await chrome.runtime.sendNativeMessage(HOST, { cmd: 'ping' });
    hostOk = !!r?.ok;
  } catch (e) {
    hostOk = false;
  }
  updateHostWarn();
}

async function init() {
  const prefs = await chrome.storage.local.get(['sleepMac', 'lastCustom', 'lastClock']);
  $('sleepMac').checked = prefs.sleepMac ?? true;
  if (prefs.lastCustom) $('customMin').value = prefs.lastCustom;
  $('clockTime').value = prefs.lastClock || '02:00';

  document.querySelectorAll('.presets button').forEach((btn) => {
    btn.addEventListener('click', () => start(() => endTimeFromMinutes(Number(btn.dataset.min))));
  });

  $('customForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const value = $('customMin').value;
    chrome.storage.local.set({ lastCustom: value });
    start(() => endTimeFromMinutes(value));
  });

  $('clockForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const value = $('clockTime').value;
    chrome.storage.local.set({ lastClock: value });
    start(() => endTimeFromClock(value));
  });

  $('cancel').addEventListener('click', async () => {
    showError('');
    try {
      render(await send('cancel'));
    } catch (e) {
      showError(e.message);
    }
  });

  $('sleepMac').addEventListener('change', async () => {
    updateHostWarn();
    try {
      await send('setSleepMac', { value: $('sleepMac').checked });
    } catch (e) {
      showError(e.message);
    }
  });

  await refresh();
  checkHost();
}

init();
