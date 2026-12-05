/* BoomTak – screens: Learn (home + course path), lessons and their steps, Songs. */
(function () {
  'use strict';
  const BT = window.BT, h = BT.h;
  const V = (BT.views = {});
  BT.ui = { step: {}, quiz: {}, checks: {}, goals: {} };

  /* ---------- progress helpers ---------- */
  BT.lessonDone = id => !!(BT.state.lessons[id] && BT.state.lessons[id].done);
  BT.nextLesson = () => BT.LESSONS.find(l => !BT.lessonDone(l.id)) || null;
  BT.progress = function () {
    const done = BT.LESSONS.filter(l => BT.lessonDone(l.id)).length;
    return { done, total: BT.LESSONS.length };
  };
  BT.totalStars = () => Object.values(BT.state.lessons).reduce((a, l) => a + (l.stars || 0), 0);
  BT.songStars = acc => (acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : acc >= 0.5 ? 1 : 0);
  BT.unlockedSongs = () => BT.SONGS.filter(s => !s.needs || BT.lessonDone(s.needs));
  BT.todaySong = function () {
    const un = BT.unlockedSongs();
    if (!un.length) return BT.SONGS[0];
    const fresh = un.filter(s => !(BT.state.songs[s.id] && BT.state.songs[s.id].acc >= 0.9));
    return (fresh.length ? fresh : un)[(fresh.length ? fresh : un).length - 1];
  };
  BT.warmGroove = function () {
    const un = BT.GROOVES.filter(g => BT.lessonDone(g.needs));
    return un.length ? un[un.length - 1] : BT.GROOVES[0];
  };
  BT.grooveEx = function (g, chord) {
    return { title: g.name, id: 'groove-' + g.id, pat: { A: g.pat }, bars: (chord || g.chord) + ':A', bpm: g.bpm, beats: g.beats || 4, grid: g.grid || 2, accents: g.accents, swing: g.swing, min: 40, max: 200, loop: true };
  };

  function sectionHead(title, extra) {
    return h('div', { class: 'section-head' }, h('h2', null, title), extra || null);
  }
  function levelDots(n) {
    const w = h('span', { class: 'lvl', 'aria-label': 'Level ' + n + ' of 5' });
    for (let i = 1; i <= 5; i++) w.appendChild(h('i', { class: i <= n ? 'on' : '' }));
    return w;
  }
  BT.levelDots = levelDots;

  /* A lesson's steps plus its "go deeper" extras. */
  BT.lessonSteps = function (L) {
    const d = BT.DEEP && BT.DEEP[L.id];
    if (!d) return L.steps;
    const extra = [];
    if (d.why) extra.push({ t: 'deep', title: 'Understand it deeper', body: d.why, sounds: d.sounds, pic: d.pic });
    if (d.mistakes && d.mistakes.length) extra.push({ t: 'mistakes', items: d.mistakes });
    if (d.practice || d.ready) extra.push({ t: 'plan', practice: d.practice, ready: d.ready });
    return L.steps.concat(extra);
  };
  /* Sound demo buttons used in explanations. */
  BT.playSound = function (sd) {
    const ctx = BT.audio.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.05;
    if (sd.notesHz) return BT.audio.chordNotes(sd.notesHz.map(f => BT.ftom(f)));
    if (sd.notes) return sd.together ? BT.audio.chordNotes(sd.notes) : BT.audio.arp(sd.notes, sd.gap || 0.45);
    if (sd.chords) { sd.chords.forEach((c, i) => setTimeout(() => BT.audio.strumNow(c), i * 1300)); return; }
    if (sd.chord && !sd.hits && !sd.hit) return BT.audio.strumNow(sd.chord);
    const hits = sd.hits || (sd.hit ? [sd.hit] : []);
    hits.forEach((k, i) => {
      const t = t0 + i * 0.5;
      const hs = k.indexOf('HM') === 0 ? [4, 3, 2, 1].map(s2 => ({ k: 'HM', s: s2, f: +k.slice(2) })) : [{ k }];
      hs.forEach(hh => BT.audio.hit(t, hh, sd.chord || 'Em'));
    });
  };
  BT.soundButtons = function (list) {
    return h('div', { class: 'sound-btns' }, list.map(sd => h('button', { class: 'btn small', type: 'button', onclick: () => BT.playSound(sd) }, BT.icon('volume'), sd.label)));
  };

  /* ---------- Learn (home) ---------- */
  V.learn = function (main) {
    const next = BT.nextLesson();
    const pr = BT.progress();
    const today = BT.state.log[BT.todayKey()] || 0;
    const streak = BT.streak();
    const hero = h('section', { class: 'band' });
    const pic = BT.draw.guitar({ crop: 'full', zones: true, labels: true });
    const playDemo = () => {
      const ex = { pat: { A: 'K+T 3 S 2 K+T 1 S 2' }, bars: 'Em:A Cadd9:A', bpm: 88 };
      const c = BT.compile(ex), ctx = BT.audio.ensure();
      if (!ctx) return;
      const spb = 60 / 88, t0 = ctx.currentTime + 0.1;
      c.events.forEach(e => {
        const t = t0 + e.beat * spb;
        for (const hh of e.hits) BT.audio.hit(t, hh, e.chord);
        setTimeout(() => { for (const hh of e.hits) pic.flash(hh, e.chord); pic.setChord(e.chord); }, (t - ctx.currentTime) * 1000);
      });
    };
    const copy = h('div', { class: 'hero-copy' },
      h('p', { class: 'hero-kicker' }, next ? 'Next up · Lesson ' + BT.lessonNumber(next.id) : 'Course complete'),
      h('h1', null, next ? next.title : 'You finished every lesson'),
      h('p', { class: 'muted' }, next ? BT.UNITS.find(u => u.id === next.unit).title + ' · about ' + next.min + ' min' : 'Keep the songs at full tempo and record yourself.'),
      h('div', { class: 'progressbar', role: 'progressbar', 'aria-valuenow': pr.done, 'aria-valuemax': pr.total, 'aria-label': 'Course progress' },
        h('i', { style: 'width:' + Math.round((pr.done / pr.total) * 100) + '%' })),
      h('p', { class: 'tiny muted' }, pr.done + ' of ' + pr.total + ' lessons done'),
      h('div', { class: 'hero-actions' },
        next ? h('a', { class: 'btn wood big', href: '#lesson-' + next.id }, BT.icon('play'), pr.done ? 'Continue' : 'Start lesson 1') : h('a', { class: 'btn wood big', href: '#songs' }, 'Play songs'),
        h('button', { class: 'btn ghost', type: 'button', style: 'color:var(--wood-ink)', onclick: playDemo }, BT.icon('volume'), 'Hear a groove')));
    hero.appendChild(h('div', { class: 'wrap hero' },
      h('div', { class: 'hero-top' },
        h('div', { class: 'hero-stats' },
          h('span', { class: 'pill', title: 'Days in a row with 5+ minutes' }, BT.icon('flame'), streak + ' day streak'),
          h('span', { class: 'pill' }, BT.icon('clock'), BT.fmtMin(today) + ' today'),
          h('span', { class: 'pill' }, BT.icon('star'), BT.totalStars() + ' stars'))),
      h('div', { class: 'hero-main' }, copy, h('div', { class: 'hero-pic' }, pic.el))));
    main.appendChild(hero);

    // today's plan
    const song = BT.todaySong(), warm = BT.warmGroove();
    const items = [
      { id: 'tune', icon: 'tuner', t: 'Tune up', d: '2 min · every string', href: '#tuner' },
      { id: 'warm', icon: 'grid', t: 'Warm-up: ' + warm.name, d: '3 min · loop it until it feels easy', act: () => {
        BT.openPlayer(BT.grooveEx(warm), { title: 'Warm-up: ' + warm.name, sub: 'Loop it, then try the speed trainer', key: 'groove-' + warm.id, onPass: () => BT.markDaily('warm'), onClose: () => BT.route() });
      } },
      next ? { id: 'lesson', icon: 'learn', t: 'New skill: ' + next.title, d: 'about ' + next.min + ' min', href: '#lesson-' + next.id } : null,
      { id: 'song', icon: 'songs', t: 'Song: ' + song.title, d: '5 min · ' + song.by, href: '#song-' + song.id },
    ].filter(Boolean);
    const plan = h('div', { class: 'plan' });
    for (const it of items) {
      const done = BT.dailyDone(it.id);
      const el = h(it.href ? 'a' : 'button', { class: 'plan-item' + (done ? ' done' : ''), href: it.href || null, type: it.href ? null : 'button', style: it.href ? null : 'text-align:left;font:inherit' , onclick: it.act || null },
        h('span', { class: 'plan-ico' }, BT.icon(done ? 'check' : it.icon)),
        h('span', null, h('b', null, it.t), h('span', { class: 'tiny' }, it.d)),
        BT.icon('next'));
      plan.appendChild(el);
    }
    const wrap = h('div', { class: 'wrap' });
    wrap.appendChild(h('section', { class: 'section' }, sectionHead('Today’s practice', h('a', { class: 'btn small primary', href: '#session' }, BT.icon('play'), 'Guided session')), plan, h('p', { class: 'small muted' }, 'About 15–20 minutes. The guided session walks you through all of it with a timer.')));

    // course path
    const path = h('section', { class: 'section' }, sectionHead('The course'));
    BT.UNITS.forEach((u, ui) => {
      const doneN = u.lessons.filter(l => BT.lessonDone(l.id)).length;
      const list = h('div', { class: 'lessons' });
      u.lessons.forEach((l, li) => {
        const st = BT.state.lessons[l.id];
        const isNext = next && next.id === l.id;
        list.appendChild(h('a', { class: 'lesson-row' + (st && st.done ? ' done' : '') + (isNext ? ' next' : ''), href: '#lesson-' + l.id },
          h('span', { class: 'num' }, st && st.done ? BT.icon('check') : String(li + 1)),
          h('span', null, h('span', { class: 't', style: 'display:block' }, l.title), h('span', { class: 'm' }, isNext ? 'Next · ' + l.min + ' min' : l.min + ' min')),
          st && st.done ? BT.stars(st.stars || 1) : h('span')));
      });
      path.appendChild(h('div', { class: 'unit' },
        h('div', { class: 'unit-head' }, h('span', { class: 'unit-num' }, 'Unit ' + ui + ' · ' + doneN + '/' + u.lessons.length), h('h3', null, u.title), h('p', { class: 'muted small' }, u.sub)),
        list));
    });
    wrap.appendChild(path);
    main.appendChild(wrap);
  };

  /* ---------- Lesson ---------- */
  V.lesson = function (main, id) {
    const L = BT.lessonById(id);
    if (!L) { location.hash = '#learn'; return; }
    const steps = BT.lessonSteps(L);
    BT.state.last.lesson = id;
    BT.save();
    BT.ui.goals[id] = BT.ui.goals[id] || new Set();
    BT.ui.quiz[id] = BT.ui.quiz[id] || {};
    let i = Math.min(BT.ui.step[id] || 0, steps.length - 1);
    const title = h('div', { class: 'lt' }, 'Lesson ' + BT.lessonNumber(id) + ' · ' + L.title);
    const bar = h('i');
    const count = h('span', { class: 'tiny muted mono' });
    main.appendChild(h('div', { class: 'lesson-bar' }, h('div', { class: 'wrap narrow' },
      h('a', { class: 'icon-btn plain', href: '#learn', 'aria-label': 'Back to the course' }, BT.icon('back')),
      h('div', { class: 'grow' }, title, h('div', { class: 'progressbar light' }, bar)), count)));
    const body = h('div', { class: 'wrap narrow' });
    main.appendChild(body);
    const back = h('button', { class: 'btn', type: 'button' }, BT.icon('back'), 'Back');
    const nextB = h('button', { class: 'btn primary big', type: 'button' });
    main.appendChild(h('div', { class: 'lesson-foot' }, h('div', { class: 'wrap narrow' }, back, nextB)));
    back.addEventListener('click', () => { if (i > 0) show(i - 1); else location.hash = '#learn'; });
    nextB.addEventListener('click', () => { if (i < steps.length - 1) show(i + 1); else finish(); });
    function show(n) {
      BT.stopAllPlayers();
      BT.stopTools();
      i = n;
      BT.ui.step[id] = n;
      BT.clear(body).appendChild(renderStep(L, steps[n], n));
      bar.style.width = Math.round(((n + 1) / steps.length) * 100) + '%';
      count.textContent = n + 1 + '/' + steps.length;
      BT.clear(nextB).append(n < steps.length - 1 ? 'Next' : 'Finish lesson', BT.icon(n < steps.length - 1 ? 'next' : 'check'));
      window.scrollTo(0, 0);
    }
    function finish() {
      BT.stopAllPlayers();
      const quizSteps = steps.map((s, j) => (s.t === 'quiz' ? j : -1)).filter(j => j >= 0);
      const quizOK = quizSteps.every(j => BT.ui.quiz[id][j] !== false);
      const goalSteps = steps.map((s, j) => (s.t === 'play' && s.goal ? j : -1)).filter(j => j >= 0);
      const goalsOK = goalSteps.every(j => BT.ui.goals[id].has(j));
      const stars = 1 + (quizOK ? 1 : 0) + (goalsOK ? 1 : 0);
      const old = BT.state.lessons[id];
      BT.state.lessons[id] = { done: true, stars: Math.max(stars, (old && old.stars) || 0), at: Date.now() };
      BT.markDaily('lesson');
      BT.save();
      BT.ui.step[id] = 0;
      const nx = BT.nextLesson();
      const msg = h('div', { style: 'display:grid;gap:10px' },
        BT.stars(stars),
        h('p', null, stars === 3 ? 'Perfect lesson.' : !goalsOK && goalSteps.length ? 'Done. For the third star, reach the play-along goals (Tap or Listen check, or “I played it cleanly”).' : 'Done. Answer every question right on the first try for the extra star.'),
        nx ? h('p', { class: 'muted' }, 'Next: ' + nx.title) : null);
      BT.modal({ title: 'Lesson complete', body: msg, actions: [
        { label: 'Course', onClick: () => { location.hash = '#learn'; } },
        nx ? { label: 'Next lesson', kind: 'primary', onClick: () => { location.hash = '#lesson-' + nx.id; } } : null,
      ].filter(Boolean) });
    }
    show(i);
  };

  const POSE_ZONE = { K: 'K', S: 'S', H: 'H', X: 'R', D: 'R', U: 'R', N: 'N', M: 'P', B: 'S' };
  const POSE_CAP = {
    K: 'Kick: the heel of your hand drops onto the top near your forearm.',
    S: 'Snare: the flat fingers slap the strings where the neck meets the body.',
    H: 'Tick: the index fingernail taps the muted strings softly.',
    X: 'Slap strum: the open hand lands flat on all strings at once.',
    N: 'Knock: the knuckles knock on the edge of the body.',
    M: 'Palm mute: the edge of the hand rests on the strings at the bridge.',
    T: 'Thumb (p): pushes down through a bass string, strings 6, 5 or 4.',
    F: 'Fingers: i, m, a pluck strings 3, 2, 1 upward into the palm.',
    B: 'Thumb slap: the side of the thumb strikes the low strings near the neck.',
    TP: 'Tap: a strumming-hand finger hammers the fret like a drumstick.',
  };
  function picFor(name) {
    if (Array.isArray(name)) return h('div', { style: 'display:grid;gap:12px' }, name.map(picFor).filter(Boolean));
    if (name.indexOf('pose:') === 0) {
      const p = name.slice(5), f = h('div', { class: 'figure' });
      const g = BT.draw.guitar({ crop: p === 'TP' ? 'full' : 'body', zones: true, labels: false, pose: p, chord: p === 'T' || p === 'F' ? 'Em' : 'N' });
      if (POSE_ZONE[p]) g.focusZone(POSE_ZONE[p]);
      f.append(g.el, h('div', { class: 'cap' }, POSE_CAP[p] || ''));
      return f;
    }
    const DCAP = {
      pendulum: 'The hand never stops: down on the numbers, up on the &s. Dashed arrows swing past without touching the strings.',
      pendulum16: 'Sixteenths: down on 1 and &, up on e and a. Same pendulum, twice as fast.',
      vibration: 'A light touch above fret 12 or 7 forces a still point (red). The string rings in parts and the note jumps up.',
      air: 'The top and the air inside swing about 100 times a second. That low swing is the boom of your kick.',
      press: 'Press with the fingertip right next to the fret wire, on the headstock side. Less pressure, clean note.',
      tabview: 'TAB is flipped: its top line is the thinnest string. A 3 on the top line means string 1, fret 3.',
    };
    if (name.indexOf('pendulum:') === 0) return h('div', { class: 'figure' }, BT.draw.diagram('pendulum', name.slice(9)), h('div', { class: 'cap' }, DCAP.pendulum));
    const dg = BT.draw.diagram(name);
    if (dg) return h('div', { class: 'figure' }, dg, DCAP[name] ? h('div', { class: 'cap' }, DCAP[name]) : null);
    const fig = h('div', { class: 'figure' });
    if (name === 'zones') fig.appendChild(BT.draw.guitar({ crop: 'full', zones: true, labels: true }).el);
    else if (name === 'zones-plain') {
      fig.appendChild(BT.draw.guitar({ crop: 'full', zones: false }).el);
      fig.appendChild(h('div', { class: 'cap' }, 'Seen from your seat: string 6 (thickest) is the top line in this picture, string 1 (thinnest) the bottom line.'));
    } else if (name.startsWith('zone:')) {
      const z = name.slice(5);
      const g = BT.draw.guitar({ crop: 'body', zones: true, labels: true, extraLabels: ['N', 'P'].includes(z) ? [z] : null, pose: { K: 'K', S: 'S', H: 'H', R: 'X', N: 'N', P: 'M' }[z] });
      g.focusZone(z);
      fig.appendChild(g.el);
      const zp = { K: 'K', S: 'S', H: 'H', R: 'X', N: 'N', P: 'M' }[z];
      if (zp) fig.appendChild(h('div', { class: 'cap' }, POSE_CAP[zp]));
    } else if (name === 'ladder') {
      const rows = [['Whole note', 1], ['Half notes', 2], ['Quarter notes', 4], ['Eighth notes', 8], ['Sixteenths', 16]];
      fig.appendChild(h('div', { class: 'ladder' }, rows.map(([l, n]) => h('div', { class: 'ladder-row' }, h('span', null, l),
        h('div', { class: 'ladder-cells', style: 'grid-template-columns:repeat(' + n + ',minmax(0,1fr))' }, Array.from({ length: n }, () => h('i')))))));
      fig.appendChild(h('div', { class: 'cap' }, 'One bar of 4/4 split into smaller and smaller notes. Every row lasts exactly the same time.'));
    } else if (name === 'alphabet') {
      const names = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
      fig.appendChild(h('div', { class: 'alpha' }, names.map(n => h('span', { class: n.includes('#') ? '' : 'nat' }, n.replace('#', '♯')))));
      fig.appendChild(h('div', { class: 'cap' }, 'All 12 notes. The white boxes are the 7 letter notes. Between B and C, and between E and F, there is no ♯ note.'));
    } else if (name === 'posture') fig.appendChild(BT.draw.posture());
    else if (name === 'hands') fig.appendChild(BT.draw.hands());
    else if (name === 'grid-demo') fig.appendChild(BT.gridFor(BT.compile(BT.ex('K . S . K K S .', 'N', 80)), 0).el);
    else if (name === 'tab') {
      const c = BT.compile({ pat: { A: '6 3 2 1 5@2 3 2 1' }, bars: 'Open:A', bpm: 60 });
      fig.appendChild(h('div', { class: 'tabwrap' }, BT.draw.tab(c, {})));
      fig.appendChild(h('div', { class: 'cap' }, 'String 6 open, then strings 3, 2, 1 open; string 5 at fret 2; strings 3, 2, 1 again.'));
    } else if (name === 'chordbox') {
      const w = h('div', { style: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' });
      const cb = BT.draw.chord('Em');
      cb.style.width = '150px';
      w.append(cb, h('div', { class: 'small muted', style: 'max-width:30ch' }, 'E minor: finger 2 on string 5, fret 2; finger 3 on string 4, fret 2. All six strings ring (○).'));
      fig.appendChild(w);
    } else if (name === 'neck-fret') fig.appendChild(BT.draw.neck({ frets: 7, marks: [{ s: 5, f: 2, label: '2', kind: 'finger' }] }));
    else if (name === 'neck-press') fig.appendChild(BT.draw.neck({ frets: 7, marks: [{ s: 1, f: 3, label: '3', kind: 'finger' }] }));
    else if (name === 'neck-harm') fig.appendChild(BT.draw.neck({ frets: 12, marks: [12, 7, 5].flatMap(f => [4, 3, 2, 1].map(s => ({ s, f, kind: 'harm' }))) }));
    else if (name === 'neck-tap') fig.appendChild(BT.draw.neck({ frets: 12, marks: [{ s: 1, f: 12, kind: 'tap', label: 'T' }, { s: 1, f: 7, label: '1', kind: 'finger' }, { s: 1, f: 8, label: '2', kind: 'finger' }] }));
    else return null;
    const svg = fig.querySelector('svg');
    if (svg) svg.classList.add('pic');
    return fig;
  }

  function leftySwitch(onChange) {
    const sw = h('button', { class: 'switch' + (BT.isLefty() ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': String(BT.isLefty()), 'aria-label': 'I play left-handed' });
    sw.addEventListener('click', () => {
      BT.state.set.lefty = !BT.isLefty();
      BT.state.set.at = Date.now();
      BT.save();
      onChange();
    });
    return h('label', { class: 'set-row', style: 'border-radius:14px;border:1px solid var(--line)' }, h('span', { class: 'lbl' }, h('b', null, 'I play left-handed'), h('span', null, 'Flips every picture in the app')), sw);
  }

  function renderStep(L, s, idx) {
    const box = h('div', { class: 'step' });
    const head = t => (t ? box.appendChild(h('h2', null, t)) : null);
    const prose = html => (html ? box.appendChild(h('div', { class: 'prose', html })) : null);
    const callouts = () => {
      if (s.tip) box.appendChild(h('div', { class: 'callout' }, BT.icon('info'), h('div', null, s.tip)));
      if (s.warn) box.appendChild(h('div', { class: 'callout warn' }, BT.icon('warn'), h('div', null, s.warn)));
    };
    switch (s.t) {
      case 'read': {
        head(s.title);
        if (s.lefty) box.appendChild(leftySwitch(() => { BT.clear(box.parentNode).appendChild(renderStep(L, s, idx)); }));
        if (s.pic) { const f = picFor(s.pic); if (f) box.appendChild(f); }
        prose(s.body);
        callouts();
        break;
      }
      case 'anatomy': {
        head(s.title);
        prose(s.body);
        const desc = h('p', { class: 'anat-desc' }, 'Tap a part to see its name and job.');
        let chips;
        const g = BT.draw.guitar({ crop: 'full', zones: false, anatomy: true, onSelect: p => {
          BT.clear(desc).append(h('b', null, p.label + ': '), p.desc);
          for (const c of chips.children) c.classList.toggle('on', c.dataset.id === p.id);
        } });
        chips = h('div', { class: 'chips' }, BT.draw.PARTS.map(p => h('button', { class: 'chip', type: 'button', dataset: { id: p.id }, onclick: () => g.select(p.id) }, p.label)));
        box.appendChild(h('div', { class: 'figure' }, g.el, desc));
        box.appendChild(chips);
        break;
      }
      case 'strings': {
        head(s.title);
        prose(s.body);
        const g = BT.draw.guitar({ crop: 'full', zones: false });
        const info = h('p', { class: 'anat-desc' }, 'Tap a string below.');
        const btns = h('div', { class: 'string-btns' });
        for (const st of [6, 5, 4, 3, 2, 1]) {
          const dim = s.focus && !s.focus.includes(st);
          const b = h('button', { class: 'string-btn', type: 'button', style: dim ? 'opacity:.45' : null },
            h('b', null, String(st)), h('span', null, BT.STRING_NAMES[st] + (st === 6 ? ' · thick' : st === 1 ? ' · thin' : '')));
          b.addEventListener('click', () => {
            BT.audio.tone(BT.openMidi(st));
            g.flash({ k: 'P', s: st, f: 0, role: st >= 4 ? 'thumb' : 'finger' });
            info.textContent = BT.STRING_LONG[st];
            for (const x of btns.children) x.classList.remove('on');
            b.classList.add('on');
          });
          btns.appendChild(b);
        }
        box.appendChild(h('div', { class: 'figure' }, g.el, info));
        box.appendChild(btns);
        break;
      }
      case 'listen': {
        head(s.title);
        prose(s.body);
        new BT.Player(box, s.ex, { highway: false, scoring: false, bigGuitar: !!s.bigGuitar, sections: false });
        break;
      }
      case 'play': {
        head(s.title);
        prose(s.body);
        const goals = BT.ui.goals[L.id];
        let passes = 0;
        const self = s.goal ? h('button', { class: 'btn small', type: 'button', disabled: true }, BT.icon('check'), 'I played it cleanly 3 times') : null;
        const markGoal = () => { goals.add(idx); if (self) { self.disabled = true; BT.clear(self).append(BT.icon('check'), 'Goal done'); } };
        new BT.Player(box, s.ex, {
          key: L.id + '-' + idx, goal: s.goal, check: s.check, goalMet: goals.has(idx), sections: false,
          onGoal: markGoal,
          onPass: r => {
            if (!s.goal || goals.has(idx)) return;
            if (r.bpm >= s.goal.bpm) passes++;
            if (passes >= 3 && self) self.disabled = false;
          },
        });
        if (self) {
          self.addEventListener('click', markGoal);
          if (goals.has(idx)) markGoal();
          box.appendChild(h('div', { class: 'pl-row' }, self, h('span', { class: 'tiny muted' }, 'Unlocks after 3 loops at ' + s.goal.bpm + ' BPM or faster')));
        }
        callouts();
        break;
      }
      case 'quiz': {
        const qs = BT.ui.quiz[L.id];
        const fb = h('p', { class: 'quiz-fb' });
        const wrap = h('div', { class: 'quiz' }, h('p', { class: 'quiz-q' }, s.q));
        if (s.sound) wrap.appendChild(h('button', { class: 'btn', type: 'button', onclick: () => (s.sound.chord ? BT.audio.strumNow(s.sound.chord) : BT.audio.tone(BT.openMidi(s.sound.s))) }, BT.icon('volume'), 'Play the sound'));
        let answered = false;
        s.opts.forEach((o, j) => {
          const b = h('button', { class: 'opt', type: 'button' }, o);
          b.addEventListener('click', () => {
            if (answered && b.classList.contains('right')) return;
            if (j === s.a) {
              b.classList.add('right');
              if (!answered && qs[idx] == null) qs[idx] = true;
              answered = true;
              fb.textContent = 'Right. ' + (s.why || '');
            } else {
              b.classList.add('wrong');
              if (qs[idx] == null) qs[idx] = false;
              fb.textContent = 'Not quite. Try again.';
            }
          });
          wrap.appendChild(b);
        });
        wrap.appendChild(fb);
        box.appendChild(h('h2', null, 'Quick check'));
        box.appendChild(wrap);
        break;
      }
      case 'check': {
        head(s.title);
        const st = (BT.ui.checks[L.id + idx] = BT.ui.checks[L.id + idx] || {});
        const list = h('div', { class: 'checklist' });
        s.items.forEach((it, j) => {
          const b = h('button', { class: 'check' + (st[j] ? ' on' : ''), type: 'button', 'aria-pressed': String(!!st[j]) }, h('span', { class: 'box' }, BT.icon('check')), h('span', null, it));
          b.addEventListener('click', () => { st[j] = !st[j]; b.classList.toggle('on', st[j]); b.setAttribute('aria-pressed', String(st[j])); });
          list.appendChild(b);
        });
        box.appendChild(list);
        box.appendChild(h('p', { class: 'small muted' }, 'Can’t tick something yet? Repeat the previous step tomorrow. It will click.'));
        break;
      }
      case 'chord': box.appendChild(BT.chordPanel(s.chord, s.body)); break;
      case 'tuner': head(s.title); BT.tools.tuner(box, { embedded: true, tuning: s.tuning }); break;
      case 'changes': BT.tools.changes(box, s.a, s.b); break;
      case 'legend': {
        head(s.title);
        const lg = h('div', { class: 'legend' });
        for (const kk of s.kinds) {
          const info = BT.KINDS[kk];
          lg.appendChild(h('div', { class: 'legend-item' }, h('span', { class: 'g ' + info.cls }, kk === 'F' ? 'i' : kk === 'HM' ? '◇' : info.glyph), h('span', null, h('b', null, info.name + '. '), info.desc)));
        }
        box.appendChild(lg);
        break;
      }
      case 'deep': {
        box.appendChild(h('p', { class: 'step-kicker' }, 'Go deeper'));
        head(s.title);
        if (s.pic) { const f = picFor(s.pic); if (f) box.appendChild(f); }
        prose(s.body);
        if (s.sounds) box.appendChild(BT.soundButtons(s.sounds));
        break;
      }
      case 'sounds': {
        head(s.title);
        prose(s.body);
        box.appendChild(BT.soundButtons(s.sounds || []));
        callouts();
        break;
      }
      case 'mistakes': {
        box.appendChild(h('p', { class: 'step-kicker' }, 'Go deeper'));
        head('Common mistakes and fixes');
        box.appendChild(h('div', { class: 'mistakes' }, s.items.map(([p, f]) => h('div', { class: 'mistake' }, h('b', null, p), h('span', null, f)))));
        break;
      }
      case 'plan': {
        box.appendChild(h('p', { class: 'step-kicker' }, 'Go deeper'));
        head('Your practice plan');
        box.appendChild(h('div', { class: 'planbox' },
          s.practice ? h('div', null, h('h3', null, 'How to practise this'), h('p', null, s.practice)) : null,
          s.ready ? h('div', null, h('h3', null, 'Move on when…'), h('p', null, s.ready)) : null));
        box.appendChild(h('p', { class: 'small muted' }, 'Not there yet? Finish the lesson anyway and repeat its play-alongs tomorrow. Short daily repeats beat one long session.'));
        break;
      }
      case 'fretmap': {
        head(s.title);
        prose(s.body);
        BT.features.fretExplorer(box, { strings: s.strings, frets: s.frets || 12, quiz: s.quiz, compact: true });
        callouts();
        break;
      }
      case 'builder': {
        head(s.title);
        prose(s.body);
        BT.features.builder(box, { compact: true });
        break;
      }
      case 'song': {
        const sg = BT.songById(s.id);
        head('Song time');
        box.appendChild(songCard(sg));
        break;
      }
    }
    return box;
  }

  /* Chord panel: box, guitar with finger dots, steps, sounds. */
  BT.chordPanel = function (name, bodyHtml) {
    const c = BT.CHORDS[name];
    const w = h('div', { class: 'step', style: 'padding:0' });
    w.appendChild(h('h2', null, name + ' · ' + c.name));
    const cb = BT.draw.chord(name);
    cb.style.width = '150px';
    cb.style.flex = 'none';
    const g = BT.draw.guitar({ crop: 'neck', zones: false, chord: name, alt: name + ' on the neck, seen from your seat' });
    w.appendChild(h('div', { class: 'figure' }, h('div', { style: 'display:flex;gap:14px;align-items:center;flex-wrap:wrap' }, cb,
      h('ol', { class: 'small', style: 'margin:0;padding-left:20px;display:grid;gap:4px;flex:1;min-width:200px' }, BT.chordSteps(name).map(t => h('li', null, t)))), g.el));
    if (bodyHtml) w.appendChild(h('div', { class: 'prose', html: bodyHtml }));
    if (c.tip) w.appendChild(h('div', { class: 'callout' }, BT.icon('info'), h('div', null, c.tip)));
    const arp = () => {
      const ctx = BT.audio.ensure();
      if (!ctx) return;
      BT.chordStrings(name).forEach((st, j) => {
        const t = ctx.currentTime + 0.05 + j * 0.42;
        BT.audio.note(t, st, BT.fretOf(name, st), { vel: 0.85 });
        setTimeout(() => g.flash({ k: 'P', s: st, f: BT.fretOf(name, st), role: st >= 4 ? 'thumb' : 'finger' }), (t - ctx.currentTime) * 1000);
      });
    };
    w.appendChild(h('div', { class: 'pl-row' },
      h('button', { class: 'btn primary', type: 'button', onclick: () => { BT.audio.strumNow(name); g.flash({ k: 'D' }, name); } }, BT.icon('volume'), 'Hear the chord'),
      h('button', { class: 'btn', type: 'button', onclick: arp }, 'String by string')));
    w.appendChild(h('p', { class: 'small muted' }, 'Check yourself: pluck each string slowly. Every string should ring clearly; × strings stay silent. A dull or buzzing string means a finger is touching it or is too far from the fret.'));
    return w;
  };
  BT.openChord = function (name) {
    BT.modal({ title: '', body: BT.chordPanel(name), actions: [{ label: 'Close', kind: 'primary' }] });
  };

  /* ---------- Songs ---------- */
  function songCard(sg) {
    const best = BT.state.songs[sg.id];
    const chords = BT.chordsUsed(BT.compile(sg));
    const unlocked = !sg.needs || BT.lessonDone(sg.needs);
    return h('a', { class: 'song-card', href: '#song-' + sg.id },
      h('div', { class: 'top' }, h('div', null, h('h3', null, sg.title), h('p', { class: 'small muted' }, sg.by)), levelDots(sg.level)),
      h('p', { class: 'small' }, sg.about),
      sg.capo ? h('span', { class: 'pill teal' }, 'Capo ' + sg.capo + ' · ' + sg.key) : null,
      h('div', { class: 'chips' }, chords.length ? chords.map(c => h('span', { class: 'pill' }, c)) : h('span', { class: 'pill' }, 'Body percussion')),
      h('div', { class: 'tiny muted' }, best && best.acc != null ? 'Best ' + Math.round(best.acc * 100) + '% at ' + best.bpm + ' BPM' : best && best.plays ? 'Played ' + best.plays + '×' : unlocked ? 'Ready to play' : 'Best after lesson ' + BT.lessonNumber(sg.needs) + ' (you can try it now)'));
  }
  V.songs = function (main) {
    const wrap = h('div', { class: 'wrap' });
    wrap.appendChild(h('section', { class: 'section' },
      h('h1', null, 'Songs'),
      h('p', { class: 'muted', style: 'max-width:62ch' }, 'Popular songs arranged as percussive covers, plus traditional tunes and grooves written for this course. Every song plays along with you, slows down, and loops any part.')));
    wrap.appendChild(h('section', { class: 'section' }, h('h2', null, 'Popular songs as percussive covers'), h('p', { class: 'small muted' }, 'Real songs in their original key (use the capo shown). Chords, structure and grooves only; lyrics are not included.'), h('div', { class: 'song-grid' }, BT.SONGS.filter(s => s.cover).slice().sort((x, y) => x.level - y.level).map(songCard))));
    for (let lv = 1; lv <= 5; lv++) {
      const list = BT.SONGS.filter(s => s.level === lv && !s.cover);
      if (!list.length) continue;
      wrap.appendChild(h('section', { class: 'section' },
        h('h2', null, ['', 'Level 1 · no chords', 'Level 2 · first chords', 'Level 3 · four-chord songs', 'Level 4 · fingerstyle and 6/8', 'Level 5 · show-off'][lv]),
        h('div', { class: 'song-grid' }, list.map(songCard))));
    }
    main.appendChild(wrap);
  };
  V.song = function (main, id) {
    const sg = BT.songById(id);
    if (!sg) { location.hash = '#songs'; return; }
    BT.state.last.song = id;
    BT.save();
    const c = BT.compile(sg);
    const chords = BT.chordsUsed(c);
    const best = BT.state.songs[id];
    const open = () => BT.openPlayer(sg, {
      title: sg.title, sub: sg.by + (sg.capo ? ' · Capo ' + sg.capo : ''), song: true, key: id,
      onPass: () => BT.markDaily('song'), onPlay: () => BT.markDaily('song'), onClose: () => BT.route(),
    });
    const head = h('section', { class: 'band' }, h('div', { class: 'wrap song-head' },
      h('a', { class: 'btn ghost small', href: '#songs', style: 'color:var(--wood-ink);justify-self:start;padding-left:0' }, BT.icon('back'), 'All songs'),
      h('h1', null, sg.title),
      h('div', { class: 'row' }, h('span', { class: 'muted' }, sg.by), levelDots(sg.level),
        h('span', { class: 'pill', style: 'background:var(--wood-2);color:var(--wood-ink)' }, sg.bpm + ' BPM · ' + c.beats + '/' + (c.grid === 1 ? 8 : 4))),
      h('p', { style: 'max-width:60ch' }, sg.about),
      sg.cover ? h('p', { style: 'max-width:60ch;font-weight:650' }, (sg.capo ? 'Put a capo on fret ' + sg.capo + '. The chord shapes are what you finger; with the capo they sound in ' + sg.key + ', the original key.' : 'No capo needed. Key: ' + sg.key + '.')) : null,
      sg.cover ? h('a', { href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(sg.title + ' ' + sg.artist + ' percussive guitar cover'), target: '_blank', rel: 'noopener', style: 'color:var(--spruce)' }, 'Watch percussive covers of this song on YouTube') : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn wood big', type: 'button', onclick: open }, BT.icon('play'), 'Play along'),
        h('button', { class: 'btn big', type: 'button', style: 'background:var(--wood-2);color:var(--wood-ink);border-color:var(--wood-2)', onclick: () => BT.openPlayer(BT.easySong(sg), { title: sg.title + ' · easy', sub: 'One strum and one slap per beat pair, 80% tempo' + (sg.capo ? ' · Capo ' + sg.capo : ''), song: true, key: id + '-easy', onClose: () => BT.route() }) }, 'Easy version'),
        best && best.acc != null ? h('span', { class: 'pill', style: 'background:var(--wood-2);color:var(--wood-ink)' }, BT.icon('trophy'), 'Best ' + Math.round(best.acc * 100) + '% at ' + best.bpm + ' BPM') : null)));
    main.appendChild(head);
    const wrap = h('div', { class: 'wrap' });
    if (sg.tuning && sg.tuning !== 'std') {
      wrap.appendChild(h('section', { class: 'section' }, h('div', { class: 'callout warn' }, BT.icon('warn'), h('div', null, 'This song uses the ' + BT.TUNINGS[sg.tuning].name + ' tuning. Tune to it first in the ', h('a', { href: '#tuner' }, 'Tuner'), ', and back to standard afterwards.'))));
    } else if (chords.length) {
      wrap.appendChild(h('section', { class: 'section' }, sectionHead('Chords'),
        h('div', { class: 'chord-strip' }, chords.map(n => h('button', { class: 'chord-card', type: 'button', onclick: () => BT.openChord(n) }, h('b', null, n), BT.draw.chord(n))))));
    }
    wrap.appendChild(BT.features.songSteps(sg));
    // patterns
    const pats = [];
    c.bars.forEach((b, i) => { if (!pats.find(p => p.key === b.pat)) pats.push({ key: b.pat, bar: i }); });
    const pw = h('div', { style: 'display:grid;gap:14px' });
    for (const p of pats) {
      const bars = c.bars.filter(b => b.pat === p.key).length;
      pw.appendChild(h('div', { class: 'card' },
        h('div', { class: 'section-head' }, h('h3', null, 'Pattern ' + p.key), h('span', { class: 'tiny muted' }, bars + ' bar' + (bars > 1 ? 's' : ''))),
        BT.gridFor(c, p.bar).el,
        h('div', { class: 'pl-row' }, h('button', { class: 'btn small', type: 'button', onclick: () => {
          BT.openPlayer({ title: sg.title + ' · pattern ' + p.key, pat: { A: sg.pat[p.key] }, bars: c.bars[p.bar].chords.join(',') + ':A', bpm: Math.round(sg.bpm * 0.8), beats: c.beats, grid: c.grid, accents: c.accents, min: sg.min, max: sg.max, loop: true },
            { title: 'Pattern ' + p.key, sub: sg.title + ' · loop it until it’s easy', key: id + '-pat-' + p.key });
        } }, BT.icon('loop'), 'Loop this pattern'))));
    }
    wrap.appendChild(h('section', { class: 'section' }, sectionHead('How to play it'), h('p', { class: 'muted small' }, 'Learn each pattern on one chord first, then play the whole song slowly.'), pw));
    // chart
    const chart = h('div', { class: 'chart' });
    for (let r = 0; r < c.bars.length; r += 4) {
      const line = h('div', { class: 'chart-line' });
      const sec = c.bars.slice(r, r + 4).find(b => b.sec);
      if (sec) line.appendChild(h('div', { class: 'chart-sec' }, sec.sec));
      line.appendChild(h('div', { class: 'chart-bars' }, c.bars.slice(r, r + 4).map(b => h('div', { class: 'chart-bar' },
        h('span', { class: 'cn' }, b.chords.map(x => (x.name === 'N' ? '–' : x.name)).join(' · ')), h('span', { class: 'pn' }, 'pattern ' + b.pat)))));
      const lyr = c.bars.slice(r, r + 4).map(b => b.lyric).filter(Boolean);
      if (lyr.length) line.appendChild(h('div', { class: 'chart-lyr' }, lyr.join(' / ')));
      chart.appendChild(line);
    }
    const tabBox = h('div', { hidden: true, style: 'display:grid;gap:10px' });
    let tabDone = false;
    const tg = h('div', { class: 'seg' });
    const showTab = on => {
      chart.hidden = on; tabBox.hidden = !on;
      tg.children[0].classList.toggle('on', !on); tg.children[1].classList.toggle('on', on);
      if (on && !tabDone) {
        tabDone = true;
        for (let r = 0; r < c.bars.length; r += 2) tabBox.appendChild(h('div', { class: 'tabwrap' }, BT.draw.tab(c, { from: r, count: 2 })));
      }
    };
    tg.append(h('button', { type: 'button', class: 'on', onclick: () => showTab(false) }, 'Chart'), h('button', { type: 'button', onclick: () => showTab(true) }, 'TAB'));
    wrap.appendChild(h('section', { class: 'section' }, sectionHead('The whole song', tg), chart, tabBox));
    main.appendChild(wrap);
  };
  BT.songCard = songCard;
})();
