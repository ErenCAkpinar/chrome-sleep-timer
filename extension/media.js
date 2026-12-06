// Bu fonksiyonlar chrome.scripting.executeScript({ func }) ile sayfalara (tüm iframe'ler
// dahil) enjekte edilir. Chrome her fonksiyonu tek başına metne çevirip gönderdiği için
// hiçbiri dışarıdaki bir değişkene veya başka bir fonksiyona dayanamaz: yardımcılar içeride.

/**
 * Çalan tüm video/ses öğelerinin sesini `seconds` boyunca yavaşça kısar, sonra durdurur
 * ve ses seviyesini eski haline getirir (sabah ses 0'da kalmasın diye).
 * Dönen değer: kısılmaya başlanan öğe sayısı.
 */
export function fadeAndPause(seconds) {
  const KEY = '__uykuZamanlayici';

  function allMedia() {
    const found = new Set(document.querySelectorAll('video, audio'));
    const walk = (root) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) {
          el.shadowRoot.querySelectorAll('video, audio').forEach((m) => found.add(m));
          walk(el.shadowRoot);
        }
      }
    };
    walk(document);
    return [...found];
  }

  function restore(state) {
    for (const o of state.items) {
      try { o.el.volume = o.volume; } catch (e) { /* bazı oynatıcılar izin vermez */ }
    }
  }

  // Önceki bir kısma sürüyorsa onu bitir ve sesi geri koy.
  const prev = window[KEY];
  if (prev) {
    clearInterval(prev.timer);
    restore(prev);
  }

  const playing = allMedia().filter((m) => !m.paused && !m.ended);
  if (playing.length === 0) {
    window[KEY] = null;
    return 0;
  }

  const state = {
    items: playing.map((el) => ({ el, volume: el.volume })),
    start: performance.now(),
    total: Math.max(0.5, Number(seconds) || 30) * 1000,
    timer: 0,
  };

  state.timer = setInterval(() => {
    const t = Math.min(1, (performance.now() - state.start) / state.total);
    const k = (1 - t) * (1 - t); // kulağa doğal gelen azalma
    for (const o of state.items) {
      try { o.el.volume = o.volume * k; } catch (e) { /* yok say */ }
    }
    if (t >= 1) {
      clearInterval(state.timer);
      for (const o of state.items) {
        try { o.el.pause(); } catch (e) { /* yok say */ }
      }
      // Duraklama oturduktan sonra sesi geri koy.
      setTimeout(() => restore(state), 400);
      window[KEY] = null;
    }
  }, 100);

  window[KEY] = state;
  return playing.length;
}

/**
 * Sürüyorsa kısmayı keser, çalan her şeyi hemen durdurur, sesi geri koyar.
 * Dönen değer: durdurulan öğe sayısı.
 */
export function hardPause() {
  const KEY = '__uykuZamanlayici';

  const found = new Set(document.querySelectorAll('video, audio'));
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) {
        el.shadowRoot.querySelectorAll('video, audio').forEach((m) => found.add(m));
        walk(el.shadowRoot);
      }
    }
  };
  walk(document);

  const state = window[KEY];
  if (state) clearInterval(state.timer);

  let paused = 0;
  for (const m of found) {
    if (!m.paused && !m.ended) {
      try { m.pause(); paused++; } catch (e) { /* yok say */ }
    }
  }

  if (state) {
    setTimeout(() => {
      for (const o of state.items) {
        try { o.el.volume = o.volume; } catch (e) { /* yok say */ }
      }
    }, 400);
    window[KEY] = null;
  }
  return paused;
}

/** Zamanlayıcı iptal edilince: sürmekte olan kısmayı durdurur, sesi eski haline getirir. */
export function cancelFade() {
  const KEY = '__uykuZamanlayici';
  const state = window[KEY];
  if (!state) return false;
  clearInterval(state.timer);
  for (const o of state.items) {
    try { o.el.volume = o.volume; } catch (e) { /* yok say */ }
  }
  window[KEY] = null;
  return true;
}
