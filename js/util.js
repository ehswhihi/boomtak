/* BoomTak – shared helpers: DOM builders, icons, state store, toast and modal. */
(function () {
  'use strict';
  const BT = (window.BT = window.BT || {});

  /* ---------- DOM ---------- */
  function append(el, kids) {
    for (const c of kids) {
      if (c == null || c === false || c === true) continue;
      if (Array.isArray(c)) append(el, c);
      else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
  }
  BT.h = function (tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style') el.style.cssText = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    append(el, kids);
    return el;
  };
  const SVGNS = 'http://www.w3.org/2000/svg';
  BT.s = function (tag, attrs, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'text') el.textContent = v;
        else el.setAttribute(k, v);
      }
    }
    for (const c of kids.flat(3)) if (c) el.appendChild(c);
    return el;
  };
  BT.clear = function (el) { while (el && el.firstChild) el.removeChild(el.firstChild); return el; };
  BT.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  BT.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  BT.lerp = (a, b, t) => a + (b - a) * t;
  BT.round = (v, n = 0) => { const p = Math.pow(10, n); return Math.round(v * p) / p; };

  /* ---------- Dates & time ---------- */
  BT.todayKey = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  BT.keyToDate = function (k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  BT.addDays = function (d, n) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  BT.fmtMin = function (sec) {
    const m = Math.round((sec || 0) / 60);
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  };

  /* ---------- Icons (24px, stroked) ---------- */
  const IC = {
    learn: 'M3 5.5c2.5-1 5.5-1 9 1 3.5-2 6.5-2 9-1v13c-2.5-1-5.5-1-9 1-3.5-2-6.5-2-9-1z M12 6.5v13',
    songs: 'M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    practice: 'M7 21L10.2 3h3.6L17 21z M12 15.5l4.6-7 M5 21h14',
    me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1-4 4.5-6 8-6s7 2 8 6',
    back: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    close: 'M6 6l12 12M18 6L6 18',
    check: 'M5 12.5l4.5 4.5L19 7',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
    loop: 'M17 2l3 3-3 3 M4 11V9a4 4 0 0 1 4-4h12 M7 22l-3-3 3-3 M20 13v2a4 4 0 0 1-4 4H4',
    mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z M5 11a7 7 0 0 0 14 0 M12 18v3',
    tap: 'M9 11V5a1.5 1.5 0 0 1 3 0v5 M12 10V8.5a1.5 1.5 0 0 1 3 0V11 M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14.5a1.5 1.5 0 0 1 2.5-1.7L9 16',
    ear: 'M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0 M10 9a2 2 0 0 1 4 0',
    guitar: 'M20 4l-7 7 M18.5 2.5l3 3 M13.4 10.6a3.4 3.4 0 0 0-4.8 0c-.9.9-1 2.2-2.3 2.5C4.3 13.5 3 15 3 16.8 3 19.1 4.9 21 7.2 21c1.8 0 3.3-1.3 3.7-3.3.3-1.3 1.6-1.4 2.5-2.3a3.4 3.4 0 0 0 0-4.8z M8.3 15.7l0 .01',
    tuner: 'M4 18a8 8 0 1 1 16 0 M12 18l3.5-6 M3 21h18',
    chord: 'M6 3v18 M10 3v18 M14 3v18 M18 3v18 M4 7h16 M4 12h16 M4 17h16',
    timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 9v4l2 2 M9 2h6',
    grid: 'M3 8h4v8H3z M10 8h4v8h-4z M17 8h4v8h-4z',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5 M12 7.5v.5',
    warn: 'M12 3l10 18H2z M12 10v5 M12 18v.5',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    refresh: 'M20 11a8 8 0 0 0-14.5-4.5L4 8 M4 3v5h5 M4 13a8 8 0 0 0 14.5 4.5L20 16 M20 21v-5h-5',
    copy: 'M8 8h12v12H8z M16 8V4H4v12h4',
    install: 'M12 3v12 M7 10l5 5 5-5 M4 19h16',
    volume: 'M4 9h4l5-4v14l-5-4H4z M16.5 8.5a5 5 0 0 1 0 7',
    trophy: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4a3 3 0 0 0 3 4 M17 6h3a3 3 0 0 1-3 4',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    up: 'M12 19V5 M5 12l7-7 7 7',
    wave: 'M2 12h3l2-6 3 12 3-9 2 5 2-2h5',
    hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V12 M11 11V4a1.5 1.5 0 0 1 3 0v7 M14 11V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7 6 6 0 0 1-5.2-3L3 14.5a1.5 1.5 0 0 1 2.6-1.5L8 16',
    sliders: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M20 18h0 M16 4v4 M10 10v4 M18 16v4',
  };
  const FILLED = {
    play: 'M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z',
    stop: 'M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
    star: 'M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z',
    flame: 'M12 22c4.1 0 7-2.9 7-7 0-4.2-3-6.4-4-9.6-.6 2.6-2 4-3.5 4.6.6-3.2-1-6.2-3.6-8 .6 4.2-3.9 6.6-3.9 12.9C4 19.1 7.6 22 12 22z',
    dot: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  };
  BT.icon = function (name, cls) {
    const filled = FILLED[name];
    const svg = BT.s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: cls || null,
      fill: filled ? 'currentColor' : 'none', stroke: filled ? 'none' : 'currentColor',
      'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.appendChild(BT.s('path', { d: filled || IC[name] || IC.info }));
    return svg;
  };
  BT.stars = function (n, max = 3) {
    const w = BT.h('span', { class: 'stars', 'aria-label': n + ' of ' + max + ' stars' });
    for (let i = 0; i < max; i++) w.appendChild(BT.icon('star', i < n ? '' : 'off'));
    return w;
  };

  /* ---------- Toast & modal ---------- */
  let toastTimer = 0;
  BT.toast = function (msg, ms) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || 2400);
  };
  BT.modal = function ({ title, body, actions }) {
    const root = document.getElementById('modalRoot');
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    const acts = (actions || [{ label: 'Close' }]).map(a => BT.h('button', {
      class: 'btn ' + (a.kind || ''), type: 'button',
      onclick: () => { const keep = a.onClick && a.onClick() === false; if (!keep) close(); },
    }, a.label));
    const box = BT.h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' },
      title ? BT.h('h2', null, title) : null,
      typeof body === 'string' ? BT.h('p', { class: 'muted' }, body) : body,
      BT.h('div', { class: 'modal-actions' }, acts));
    const back = BT.h('div', { class: 'modal-back', onclick: e => { if (e.target === back) close(); } }, box);
    root.appendChild(back);
    document.addEventListener('keydown', onKey);
    const f = box.querySelector('button.primary') || box.querySelector('button');
    if (f) setTimeout(() => f.focus(), 30);
    return close;
  };

  /* Fastest "finger down" event the browser has (old iPhones lack pointer events). */
  BT.onPress = function (el, fn) {
    if (window.PointerEvent) el.addEventListener('pointerdown', fn);
    else { el.addEventListener('touchstart', fn, { passive: false }); el.addEventListener('mousedown', fn); }
  };

  BT.debounce = function (fn, ms) {
    let t = 0;
    return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); };
  };

  /* ---------- State ----------
     state: synced between devices (lessons, scores, practice log)
     local: this device only (volumes, timing calibration, mic) */
  const KEY = 'boomtak.v1', LKEY = 'boomtak.local.v1';
  BT.defaultState = () => ({
    v: 1,
    set: { lefty: false, hw: 1, countIn: 1, at: 0 },
    lessons: {},   // id -> { done, stars, at }
    best: {},      // exercise key -> { acc, bpm, at }
    songs: {},     // song id -> { acc, bpm, plays, at }
    log: {},       // 'YYYY-MM-DD' -> seconds practised
    changes: {},   // 'Em>D' -> [{ n, at }]
    quiz: {},      // lesson id -> true when all first tries were right
    daily: { date: '', done: [] },
    last: { lesson: '', song: '' },
    custom: [],    // saved grooves from the groove builder
    ear: {},       // best streak per ear-training game
    reading: {},   // best accuracy per reading level
  });
  BT.defaultLocal = () => ({ volume: 0.9, metro: 0.75, tapOff: 0, micOff: null, micSens: 0.5, tuning: 'std', a4: 440 });
  function readJSON(k) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  BT.state = Object.assign(BT.defaultState(), readJSON(KEY) || {});
  BT.local = Object.assign(BT.defaultLocal(), readJSON(LKEY) || {});
  BT.saveHooks = [];
  const persist = BT.debounce(() => {
    writeJSON(KEY, BT.state);
    for (const f of BT.saveHooks) { try { f(BT.state); } catch (e) { console.warn(e); } }
  }, 700);
  BT.save = function () { persist(); };
  BT.saveLocal = function () { writeJSON(LKEY, BT.local); };
  BT.isLefty = () => !!BT.state.set.lefty;

  /* Merge two progress states (used for cloud sync and backup codes). */
  BT.mergeState = function (a, b) {
    const out = Object.assign(BT.defaultState(), JSON.parse(JSON.stringify(a || {})));
    if (!b) return out;
    for (const id in b.lessons || {}) {
      const x = out.lessons[id], y = b.lessons[id];
      out.lessons[id] = !x ? y : { done: x.done || y.done, stars: Math.max(x.stars || 0, y.stars || 0), at: Math.max(x.at || 0, y.at || 0) };
    }
    for (const k of ['best', 'songs']) {
      for (const id in b[k] || {}) {
        const x = out[k][id], y = b[k][id];
        if (!x) { out[k][id] = y; continue; }
        const better = (y.acc || 0) > (x.acc || 0) || ((y.acc || 0) === (x.acc || 0) && (y.bpm || 0) > (x.bpm || 0));
        const m = better ? Object.assign({}, y) : Object.assign({}, x);
        if (k === 'songs') m.plays = Math.max(x.plays || 0, y.plays || 0);
        out[k][id] = m;
      }
    }
    for (const d in b.log || {}) out.log[d] = Math.max(out.log[d] || 0, b.log[d] || 0);
    for (const id in b.changes || {}) {
      const seen = new Set((out.changes[id] || []).map(r => r.at));
      out.changes[id] = (out.changes[id] || []).concat((b.changes[id] || []).filter(r => !seen.has(r.at))).sort((p, q) => p.at - q.at).slice(-60);
    }
    for (const id in b.quiz || {}) out.quiz[id] = out.quiz[id] || b.quiz[id];
    for (const k of ['ear', 'reading']) for (const id in b[k] || {}) out[k][id] = Math.max(out[k][id] || 0, b[k][id] || 0);
    { const seen = new Map((out.custom || []).map(g => [g.id, g])); for (const g of b.custom || []) { const x = seen.get(g.id); if (!x || (g.at || 0) > (x.at || 0)) seen.set(g.id, g); } out.custom = Array.from(seen.values()); }
    if ((b.set && b.set.at || 0) > (out.set.at || 0)) out.set = Object.assign({}, out.set, b.set);
    if (b.daily && b.daily.date && b.daily.date >= (out.daily.date || '')) {
      out.daily = b.daily.date === out.daily.date
        ? { date: b.daily.date, done: Array.from(new Set(out.daily.done.concat(b.daily.done))) }
        : b.daily;
    }
    if (b.last) out.last = Object.assign({}, b.last, out.last.lesson ? { lesson: out.last.lesson } : {}, out.last.song ? { song: out.last.song } : {});
    return out;
  };

  /* Practice time: call with seconds; adds to today's log. */
  BT.track = function (sec) {
    const k = BT.todayKey();
    BT.state.log[k] = Math.round((BT.state.log[k] || 0) + sec);
    BT.save();
  };
  BT.streak = function () {
    let n = 0, d = new Date();
    if ((BT.state.log[BT.todayKey(d)] || 0) < 300) d = BT.addDays(d, -1); // today not done yet: count from yesterday
    while ((BT.state.log[BT.todayKey(d)] || 0) >= 300) { n++; d = BT.addDays(d, -1); }
    return n;
  };
  BT.markDaily = function (id) {
    const k = BT.todayKey();
    if (BT.state.daily.date !== k) BT.state.daily = { date: k, done: [] };
    if (!BT.state.daily.done.includes(id)) { BT.state.daily.done.push(id); BT.save(); }
  };
  BT.dailyDone = id => BT.state.daily.date === BT.todayKey() && BT.state.daily.done.includes(id);
})();
