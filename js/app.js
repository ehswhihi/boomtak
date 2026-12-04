/* BoomTak – app shell: navigation, hash routing, account sync (Claude app), desktop app icon, boot. */
(function () {
  'use strict';
  const BT = window.BT, h = BT.h;
  const NAV = [['learn', 'learn', 'Learn'], ['songs', 'songs', 'Songs'], ['practice', 'practice', 'Practice'], ['me', 'me', 'Me']];
  const GROUP = { lesson: 'learn', song: 'songs', tuner: 'practice', metronome: 'practice', changes: 'practice', chords: 'practice', grooves: 'practice', ear: 'practice', fretboard: 'practice', builder: 'practice', glossary: 'practice', session: 'practice', reading: 'practice' };

  function buildNav(active) {
    const links = document.getElementById('navLinks');
    BT.clear(links);
    for (const [id, ic, label] of NAV) {
      links.appendChild(h('a', { class: 'nav-link' + (id === active ? ' on' : ''), href: '#' + id, 'aria-current': id === active ? 'page' : null }, BT.icon(ic), h('span', null, label)));
    }
  }

  BT.route = function () {
    const raw = (location.hash || '#learn').slice(1);
    BT.stopAllPlayers();
    BT.stopTools();
    document.querySelectorAll('.player.full').forEach(n => n.remove());
    document.body.style.overflow = '';
    const main = document.getElementById('main');
    BT.clear(main);
    let view = raw, arg = null;
    const m = /^(lesson|song)-(.+)$/.exec(raw);
    if (m) { view = m[1]; arg = m[2]; }
    if (!BT.views[view]) view = 'learn';
    BT.currentView = view;
    document.body.classList.toggle('focus', view === 'lesson');
    buildNav(GROUP[view] || view);
    try { BT.views[view](main, arg); } catch (e) {
      console.error(e);
      main.appendChild(h('div', { class: 'wrap section' }, h('h2', null, 'This screen failed to load'), h('p', { class: 'muted' }, String((e && e.message) || e)), h('a', { class: 'btn', href: '#learn' }, 'Back to Learn')));
    }
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', BT.route);

  /* First tap anywhere unlocks audio (iPhone needs this inside a gesture). */
  const evs = window.PointerEvent ? ['pointerdown'] : ['touchstart', 'mousedown'];
  const unlock = () => { BT.audio.ensure(); evs.forEach(n => window.removeEventListener(n, unlock, true)); };
  evs.forEach(n => window.addEventListener(n, unlock, true));

  /* Offline support and home-screen install when served from a normal website. */
  const inClaude = !!(window.claude && window.claude.use);
  if (!inClaude && 'serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  /* Progress sync through the Claude app: one private document per person. */
  BT.cloudOn = false;
  async function cloud() {
    const C = window.claude;
    if (!C || !C.use) return;
    let db = null, user = null;
    try { [db, user] = await Promise.all([C.use('db'), C.use('user')]); } catch (e) { return; }
    if (!db || !user) return;
    let uid = null;
    try { uid = await user.id(); } catch (e) { uid = null; }
    if (!uid) return;
    const ref = db.doc('data/users/' + uid + '/progress');
    let snap = null;
    try {
      snap = await Promise.race([ref.get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
    } catch (e) { console.warn('[BoomTak] progress not loaded from account', e && (e.code || e.message)); return; }
    if (snap && snap.exists) {
      try {
        const d = snap.data();
        const remote = d && d.json ? JSON.parse(d.json) : null;
        if (remote && remote.v === 1) BT.state = BT.mergeState(BT.state, remote);
      } catch (e) { console.warn('[BoomTak] bad stored progress', e); }
    }
    BT.cloudOn = true;
    let writing = false, again = false;
    const push = async () => {
      if (writing) { again = true; return; }
      writing = true;
      try { await ref.set({ json: JSON.stringify(BT.state), at: Date.now() }); }
      catch (e) { console.warn('[BoomTak] progress not saved to account', e && e.code); }
      writing = false;
      if (again) { again = false; push(); }
    };
    BT.saveHooks.push(BT.debounce(push, 2500));
    BT.save();
    if (['learn', 'songs', 'me'].includes(BT.currentView) && !document.querySelector('.player.full')) BT.route();
  }

  async function desktopIcon() {
    try {
      const C = window.claude;
      if (!C || !C.use) return;
      const d = await C.use('desktop');
      if (d && d.app && d.app.dock) d.app.dock.setIcon(BT.draw.appIcon()).catch(() => {});
    } catch (e) { /* not in the desktop app */ }
  }

  function start(data) {
    if (data && data.step) Object.assign(BT.ui.step, data.step);
    if (data && data.hash && !location.hash) history.replaceState(null, '', data.hash);
    BT.route();
    cloud();
    desktopIcon();
  }
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(() => ({ hash: location.hash, step: BT.ui.step })); } catch (e) { /* no viewer */ }
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
