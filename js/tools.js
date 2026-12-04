/* BoomTak – practice tools (tuner, metronome, chord changes, chord library, grooves)
   and the Me screen (stats, settings, timing calibration, backup, desktop app). */
(function () {
  'use strict';
  const BT = window.BT, h = BT.h, s = BT.s;
  const T = (BT.tools = {});
  const V = BT.views;
  let stopTool = null;
  BT.stopTools = () => { if (stopTool) { try { stopTool(); } catch (e) { /* ignore */ } stopTool = null; } };

  function page(main, title, sub) {
    const wrap = h('div', { class: 'wrap narrow' });
    wrap.appendChild(h('div', { class: 'section', style: 'padding-bottom:4px' },
      h('a', { class: 'btn ghost small', href: '#practice', style: 'justify-self:start;padding-left:0' }, BT.icon('back'), 'Practice'),
      h('h1', null, title), sub ? h('p', { class: 'muted' }, sub) : null));
    main.appendChild(wrap);
    const body = h('div', { class: 'section' });
    wrap.appendChild(body);
    return body;
  }

  /* ---------- Practice hub ---------- */
  V.practice = function (main) {
    const wrap = h('div', { class: 'wrap' });
    const tools = [
      ['#session', 'play', 'Guided session', '15–20 minutes, station by station'],
      ['#tuner', 'tuner', 'Tuner', 'Reference tones and microphone tuner'],
      ['#metronome', 'practice', 'Metronome', 'Clicks or a guitar-drum beat'],
      ['#grooves', 'grid', 'Groove library', 'Every pattern, over any chord'],
      ['#builder', 'sliders', 'Groove builder', 'Design and save your own grooves'],
      ['#reading', 'eye', 'Rhythm reading', 'New patterns to read and tap'],
      ['#ear', 'ear', 'Ear training', 'Drum sounds, major or minor, strings'],
      ['#fretboard', 'guitar', 'Fretboard explorer', 'Every note on the neck'],
      ['#changes', 'timer', 'Chord changes', 'One-minute change trainer'],
      ['#chords', 'chord', 'Chord library', 'All chords with sound and diagrams'],
      ['#glossary', 'learn', 'Glossary', 'Every music word explained'],
      ['#me', 'me', 'Timing and settings', 'Calibrate, left-handed, backup'],
    ];
    wrap.appendChild(h('section', { class: 'section' }, h('h1', null, 'Practice'),
      h('p', { class: 'muted', style: 'max-width:62ch' }, 'Tools for your daily routine. Tune first, warm up with a groove, then drill the chord change that slows you down.'),
      h('div', { class: 'tool-grid' }, tools.map(([href, ic, t, d]) => h('a', { class: 'tool-card', href }, h('span', { class: 'tool-ico' }, BT.icon(ic)), h('span', null, h('b', null, t), h('span', null, d)))))));
    main.appendChild(wrap);
  };

  /* ---------- Tuner ---------- */
  T.tuner = function (host, o) {
    o = o || {};
    const box = h('div', { class: 'tuner' });
    host.appendChild(box);
    let tuning = o.tuning || BT.local.tuning || 'std';
    let selected = null, repeatT = 0, micT = 0, hist = [];
    const sel = h('select', { class: 'sel', 'aria-label': 'Tuning' }, Object.keys(BT.TUNINGS).map(k => h('option', { value: k, selected: k === tuning ? '' : null }, BT.TUNINGS[k].name)));
    // gauge
    const g = s('svg', { viewBox: '0 0 300 175', class: 'tuner-gauge', role: 'img', 'aria-label': 'Tuning needle' });
    const cx = 150, cy = 160, R = 128;
    const pt = (deg, r) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
    const arc = (a0, a1, r) => { const p0 = pt(a0, r), p1 = pt(a1, r); return 'M' + p0[0] + ',' + p0[1] + ' A' + r + ',' + r + ' 0 0 1 ' + p1[0] + ',' + p1[1]; };
    g.appendChild(s('path', { d: arc(-62, 62, R), fill: 'none', style: 'stroke:var(--line)', 'stroke-width': 16, 'stroke-linecap': 'round' }));
    g.appendChild(s('path', { d: arc(-7.4, 7.4, R), fill: 'none', style: 'stroke:var(--ok)', 'stroke-width': 16 }));
    for (let c = -50; c <= 50; c += 10) {
      const a = (c / 50) * 60, p0 = pt(a, R - 16), p1 = pt(a, R - (c % 50 === 0 || c === 0 ? 32 : 24));
      g.appendChild(s('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], style: 'stroke:var(--ink-3)', 'stroke-width': c === 0 ? 3 : 2 }));
    }
    g.appendChild(s('text', { x: 28, y: 170, 'font-size': 13, style: 'fill:var(--ink-3)', text: 'low' }));
    g.appendChild(s('text', { x: 254, y: 170, 'font-size': 13, style: 'fill:var(--ink-3)', text: 'high' }));
    const needle = s('line', { x1: cx, y1: cy, x2: cx, y2: cy - R + 6, style: 'stroke:var(--ink-3);transition:transform .12s linear;transform-origin:150px 160px', 'stroke-width': 4, 'stroke-linecap': 'round' });
    g.appendChild(needle);
    g.appendChild(s('circle', { cx, cy, r: 8, style: 'fill:var(--ink)' }));
    const note = h('div', { class: 'tuner-note' }, '–');
    const cents = h('div', { class: 'tuner-cents' }, 'Play a string or tap one below');
    const hint = h('div', { class: 'tuner-hint' });
    const btns = h('div', { class: 'string-btns' });
    const micBtn = h('button', { class: 'btn primary', type: 'button' }, BT.icon('mic'), 'Start microphone tuner');
    const rep = h('button', { class: 'chip', type: 'button' }, BT.icon('loop'), 'Repeat tone');
    const micNote = h('p', { class: 'small muted', style: 'max-width:56ch;text-align:center' });
    let repeatOn = false;
    function midiOf(st) { return BT.TUNINGS[tuning].notes[6 - st]; }
    function drawBtns() {
      BT.clear(btns);
      for (const st of [6, 5, 4, 3, 2, 1]) {
        const m = midiOf(st);
        const b = h('button', { class: 'string-btn' + (selected === st ? ' on' : ''), type: 'button', dataset: { s: String(st) } },
          h('b', null, BT.noteName(m)), h('span', null, 'string ' + st));
        b.addEventListener('click', () => { selected = st; BT.markDaily('tune'); play(); drawBtns(); });
        btns.appendChild(b);
      }
    }
    function play() {
      if (!selected) return;
      BT.audio.tone(midiOf(selected), true);
      note.textContent = BT.noteName(midiOf(selected));
      cents.textContent = 'String ' + selected + ' should sound like this';
      clearInterval(repeatT);
      if (repeatOn) repeatT = setInterval(() => BT.audio.tone(midiOf(selected), true), 2600);
    }
    rep.addEventListener('click', () => { repeatOn = !repeatOn; rep.classList.toggle('on', repeatOn); if (repeatOn) { if (!selected) selected = 6; drawBtns(); play(); } else clearInterval(repeatT); });
    sel.addEventListener('change', () => { tuning = sel.value; BT.local.tuning = tuning; BT.saveLocal(); drawBtns(); });
    function setNeedle(c, ok) {
      needle.style.transform = 'rotate(' + BT.clamp((c / 50) * 60, -62, 62) + 'deg)';
      needle.style.stroke = ok ? 'var(--ok)' : 'var(--ink-3)';
    }
    function micLoop() {
      const p = BT.mic.pitch();
      if (!p || !p.f || p.conf < 0.82) { hist = []; return; }
      const m = BT.ftom(p.f, BT.local.a4);
      hist.push(m);
      if (hist.length > 5) hist.shift();
      const med = hist.slice().sort((a, b) => a - b)[hist.length >> 1];
      let target = null, best = 99;
      for (let st = 1; st <= 6; st++) { const d = Math.abs(med - midiOf(st)); if (d < best) { best = d; target = st; } }
      const tm = best < 2.6 ? midiOf(target) : Math.round(med);
      const c = Math.round((med - tm) * 100);
      note.textContent = BT.noteName(tm);
      cents.textContent = (c > 0 ? '+' : '') + c + ' cents · ' + p.f.toFixed(1) + ' Hz' + (best < 2.6 ? ' · string ' + target : '');
      const ok = Math.abs(c) <= 5;
      hint.className = 'tuner-hint' + (ok ? ' good' : '');
      hint.textContent = best >= 2.6 ? 'Far from any string: check the peg' : ok ? 'In tune' : c < 0 ? 'Too low: tighten a little' : 'Too high: loosen a little';
      setNeedle(c, ok);
      if (ok && best < 2.6) { BT.markDaily('tune'); const b = btns.querySelector('[data-s="' + target + '"]'); if (b) b.classList.add('ok'); }
    }
    micBtn.addEventListener('click', async () => {
      if (BT.mic.active()) { BT.mic.stop(); clearInterval(micT); BT.clear(micBtn).append(BT.icon('mic'), 'Start microphone tuner'); return; }
      const ok = await BT.mic.start();
      if (!ok) {
        micNote.textContent = BT.mic.state === 'blocked'
          ? (window.claude && window.claude.use
            ? 'The Claude app never allows the microphone. Open BoomTak in a normal browser (Safari, Chrome, Edge) for the microphone tuner, or tune by ear with the buttons above.'
            : 'Microphone access was blocked. Allow it for this site (iPhone Safari: tap “aA” in the address bar → Website Settings → Microphone → Allow), then tap the button again. Or tune by ear with the buttons above.')
          : 'This browser gives no microphone access. Tune by ear with the buttons above.';
        return;
      }
      BT.clear(micBtn).append(BT.icon('stop'), 'Stop microphone');
      micNote.textContent = 'Pluck one string at a time and let it ring.';
      micT = setInterval(micLoop, 60);
    });
    drawBtns();
    setNeedle(0, false);
    box.append(h('div', { class: 'pl-row', style: 'justify-content:center' }, sel, rep), g, note, cents, hint, btns, micBtn, micNote,
      h('details', { class: 'card', style: 'width:100%;max-width:560px' }, h('summary', { style: 'cursor:pointer;font-weight:650' }, 'How to tune by ear'),
        h('ol', { class: 'small', style: 'margin:8px 0 0;padding-left:20px;display:grid;gap:6px' },
          h('li', null, 'Tap a string above and switch on “Repeat tone”.'),
          h('li', null, 'Pluck the same string on your guitar. Hum both notes: is yours lower or higher?'),
          h('li', null, 'Lower: tighten the peg a little. Higher: loosen it a little. Pluck again.'),
          h('li', null, 'Close to in tune you hear a slow “wah-wah” wobble. When the wobble stops, the string is in tune.'),
          h('li', null, 'Do strings 6 to 1, then check them all once more.'))));
    const cleanup = () => { clearInterval(repeatT); clearInterval(micT); BT.mic.stop(); };
    if (!o.embedded) stopTool = cleanup;
    else { const prev = BT.stopAllPlayers; BT.stopAllPlayers = function () { cleanup(); BT.stopAllPlayers = prev; prev(); }; }
    return cleanup;
  };
  V.tuner = function (main) { T.tuner(page(main, 'Tuner', 'Tune every time you pick up the guitar.')); };

  /* ---------- Metronome ---------- */
  V.metronome = function (main) {
    const body = page(main, 'Metronome', 'Practise anything in time. Try “Guitar drums” for a backing beat.');
    let bpm = 80, beats = 4, sub = 1, mode = 'click', tapTimes = [];
    const tp = new BT.Transport({});
    const bpmEl = h('div', { class: 'metro-bpm' }, String(bpm));
    const dots = h('div', { class: 'metro-dots' });
    const playB = h('button', { class: 'btn primary big', type: 'button' }, BT.icon('play'), 'Start');
    const range = h('input', { type: 'range', class: 'tempo-range', min: '30', max: '240', value: String(bpm), 'aria-label': 'Tempo', style: 'max-width:420px' });
    function ex() {
      const n = beats * sub, toks = [];
      for (let i = 0; i < n; i++) {
        const onBeat = i % sub === 0, b = i / sub;
        if (mode === 'drum') toks.push(onBeat ? (b % 2 === 0 ? 'K' : 'S') : 'H');
        else toks.push(onBeat ? '.' : 'H');
      }
      return BT.compile({ pat: { A: toks.join(' ') }, bars: 'N:A', beats, grid: sub, bpm });
    }
    function drawDots(active) {
      BT.clear(dots);
      for (let i = 0; i < beats; i++) dots.appendChild(h('i', { class: (i === 0 ? 'acc' : '') + (i === active ? ' on' : '') }));
    }
    let raf = 0;
    function loop() {
      if (!tp.playing) return;
      const B = tp.pos();
      drawDots(B < 0 ? -1 : Math.floor(((B % beats) + beats) % beats));
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (!BT.audio.ensure()) return;
      tp.load(ex(), { bpm, loop: true, click: mode !== 'drum', guide: true, countIn: 0 });
      tp.start();
      BT.clear(playB).append(BT.icon('stop'), 'Stop');
      raf = requestAnimationFrame(loop);
    }
    function stop() { tp.stop(); cancelAnimationFrame(raf); BT.clear(playB).append(BT.icon('play'), 'Start'); drawDots(-1); }
    function restartIf() { if (tp.playing) { stop(); start(); } }
    function setBpm(v) { bpm = BT.clamp(Math.round(v), 30, 240); bpmEl.textContent = String(bpm); range.value = String(bpm); tp.setBpm(bpm); }
    playB.addEventListener('click', () => (tp.playing ? stop() : start()));
    range.addEventListener('input', () => setBpm(+range.value));
    const tapB = h('button', { class: 'btn', type: 'button' }, BT.icon('tap'), 'Tap tempo');
    BT.onPress(tapB, e => {
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      tapTimes = tapTimes.filter(t => now - t < 2500);
      tapTimes.push(now);
      if (tapTimes.length >= 3) {
        const d = (tapTimes[tapTimes.length - 1] - tapTimes[0]) / (tapTimes.length - 1);
        setBpm(60000 / d);
      }
    });
    const segOf = (opts, get, set) => {
      const seg = h('div', { class: 'seg' });
      opts.forEach(([v, l]) => {
        const b = h('button', { type: 'button', class: get() === v ? 'on' : '' }, l);
        b.addEventListener('click', () => { set(v); for (const x of seg.children) x.classList.remove('on'); b.classList.add('on'); drawDots(-1); restartIf(); });
        seg.appendChild(b);
      });
      return seg;
    };
    drawDots(-1);
    body.appendChild(h('div', { class: 'metro' },
      dots, bpmEl, h('div', { class: 'tiny muted' }, 'BPM'),
      h('div', { class: 'pl-row', style: 'justify-content:center' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Slower', onclick: () => setBpm(bpm - 5) }, BT.icon('minus')),
        playB,
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Faster', onclick: () => setBpm(bpm + 5) }, BT.icon('plus'))),
      range, tapB,
      h('div', { class: 'pl-row', style: 'justify-content:center' }, h('span', { class: 'small muted' }, 'Beats'), segOf([[2, '2'], [3, '3'], [4, '4'], [6, '6']], () => beats, v => { beats = v; })),
      h('div', { class: 'pl-row', style: 'justify-content:center' }, h('span', { class: 'small muted' }, 'Ticks'), segOf([[1, 'None'], [2, '&'], [4, 'e & a']], () => sub, v => { sub = v; })),
      h('div', { class: 'pl-row', style: 'justify-content:center' }, segOf([['click', 'Click'], ['drum', 'Guitar drums']], () => mode, v => { mode = v; }))));
    stopTool = stop;
  };

  /* ---------- Chord changes trainer ---------- */
  T.changes = function (host, a, b) {
    const free = !a;
    a = a || 'Em'; b = b || 'D';
    const box = h('div', { class: 'card' });
    host.appendChild(box);
    let t = 60, n = 0, timer = 0, running = false;
    const timeEl = h('div', { class: 'timer-big' }, '60');
    const cnt = h('button', { class: 'btn primary counter-btn', type: 'button', disabled: true }, 'Changed! (0)');
    const startB = h('button', { class: 'btn big', type: 'button' }, BT.icon('timer'), 'Start 60 seconds');
    const hist = h('div', { class: 'small muted' });
    const boxes = h('div', { style: 'display:flex;gap:14px;justify-content:center;flex-wrap:wrap' });
    const key = () => a + '>' + b;
    function drawBoxes() {
      BT.clear(boxes);
      for (const c of [a, b]) {
        const d = BT.draw.chord(c);
        d.style.width = '110px';
        boxes.appendChild(h('button', { class: 'chord-card', type: 'button', onclick: () => BT.openChord(c) }, h('b', null, c), d));
      }
      const rec = BT.state.changes[key()] || [];
      const best = rec.reduce((m, r) => Math.max(m, r.n), 0);
      hist.textContent = rec.length ? 'Best: ' + best + ' changes · last: ' + rec.slice(-5).map(r => r.n).join(', ') : 'No result yet. Most players start around 10–20 and reach 40+ within two weeks.';
    }
    function finish() {
      clearInterval(timer);
      running = false;
      cnt.disabled = true;
      BT.clear(startB).append(BT.icon('refresh'), 'Again');
      BT.state.changes[key()] = (BT.state.changes[key()] || []).concat([{ n, at: Date.now() }]).slice(-60);
      BT.save();
      BT.track(60);
      BT.toast(n + ' changes in one minute');
      drawBoxes();
    }
    startB.addEventListener('click', () => {
      if (running) return;
      BT.audio.ensure();
      running = true; t = 60; n = 0;
      timeEl.textContent = '60';
      cnt.disabled = false;
      BT.clear(cnt).append('Changed! (0)');
      BT.clear(startB).append('Running…');
      timer = setInterval(() => { t--; timeEl.textContent = String(t); if (t <= 0) finish(); }, 1000);
    });
    cnt.addEventListener('click', () => { if (!running) return; n++; BT.clear(cnt).append('Changed! (' + n + ')'); });
    box.appendChild(h('h2', null, 'One-minute changes: ' + a + ' ↔ ' + b));
    box.appendChild(h('p', { class: 'small' }, 'Switch between the two chords as often as you can in 60 seconds. Strum once on each chord, and press the button every time you land a clean chord. Speed comes from repetition; this is the fastest drill there is.'));
    if (free) {
      const opts = sel0 => BT.CHORD_ORDER.map(c => h('option', { value: c, selected: c === sel0 ? '' : null }, c));
      const sa = h('select', { class: 'sel', 'aria-label': 'First chord' }, opts(a)), sb = h('select', { class: 'sel', 'aria-label': 'Second chord' }, opts(b));
      sa.addEventListener('change', () => { a = sa.value; box.querySelector('h2').textContent = 'One-minute changes: ' + a + ' ↔ ' + b; drawBoxes(); });
      sb.addEventListener('change', () => { b = sb.value; box.querySelector('h2').textContent = 'One-minute changes: ' + a + ' ↔ ' + b; drawBoxes(); });
      box.appendChild(h('div', { class: 'pl-row' }, sa, h('span', null, '↔'), sb));
    }
    box.append(boxes, timeEl, startB, cnt, hist);
    drawBoxes();
    const prev = stopTool;
    stopTool = () => { clearInterval(timer); if (prev) prev(); };
  };
  V.changes = function (main) { T.changes(page(main, 'Chord changes', 'The drill that makes chord changes automatic.')); };

  /* ---------- Chord library ---------- */
  V.chords = function (main) {
    const body = page(main, 'Chord library', 'Tap a chord for finger steps, sound and the shape on the guitar.');
    const fams = ['Start', 'Anchor', 'A minor family', 'Power'];
    for (const f of fams) {
      const list = BT.CHORD_ORDER.filter(c => BT.CHORDS[c].fam === f);
      body.appendChild(h('h2', null, { Start: 'First chords', Anchor: 'The anchor family', 'A minor family': 'The A minor family', Power: 'Power chords' }[f]));
      body.appendChild(h('div', { class: 'lib-grid' }, list.map(c => h('button', { class: 'chord-card', type: 'button', style: 'width:auto', onclick: () => BT.openChord(c) },
        h('b', null, c), BT.draw.chord(c), h('span', { class: 'tiny muted' }, BT.CHORDS[c].name)))));
    }
  };

  /* ---------- Groove library ---------- */
  V.grooves = function (main) {
    const body = page(main, 'Groove library', 'Every pattern from the course. Pick a chord and loop it with the speed trainer.');
    const mine = BT.state.custom || [];
    body.appendChild(h('div', { class: 'section-head' }, h('h2', null, 'Your grooves'), h('a', { class: 'btn small', href: '#builder' }, BT.icon('plus'), 'Build one')));
    if (!mine.length) body.appendChild(h('p', { class: 'small muted' }, 'Grooves you save in the groove builder show up here.'));
    mine.forEach(g => {
      const meter = { e8: [4, 2], s16: [4, 4], w34: [3, 2], c68: [6, 1] }[g.meter] || [4, 2];
      const ex = { title: g.name, pat: { A: g.pat }, bars: (g.chords && g.chords.length ? g.chords : ['Em']).map(c => c + ':A').join(' '), beats: meter[0], grid: meter[1], accents: meter[0] === 6 ? [0, 3] : undefined, bpm: 72, min: 40, max: 200, loop: true };
      body.appendChild(h('div', { class: 'card' }, h('div', { class: 'section-head' }, h('h3', null, g.name), h('span', { class: 'tiny muted' }, (g.chords || []).join(' · '))),
        BT.gridFor(BT.compile(ex), 0).el,
        h('div', { class: 'pl-row' }, h('button', { class: 'btn primary small', type: 'button', onclick: () => BT.openPlayer(ex, { title: g.name, sub: 'Your groove', key: 'custom-' + g.id }) }, BT.icon('play'), 'Play along'))));
    });
    body.appendChild(h('h2', null, 'Course grooves'));
    for (const g of BT.GROOVES) {
      const c = BT.compile(BT.grooveEx(g));
      const best = BT.state.best['groove-' + g.id];
      const uses = g.chord !== 'N';
      const chordSel = uses ? h('select', { class: 'sel', 'aria-label': 'Chord' }, BT.CHORD_ORDER.map(x => h('option', { value: x, selected: x === g.chord ? '' : null }, x))) : null;
      body.appendChild(h('div', { class: 'card' },
        h('div', { class: 'section-head' }, h('h3', null, g.name), h('span', { class: 'tiny muted' }, (best ? 'Best ' + Math.round(best.acc * 100) + '% at ' + best.bpm + ' BPM · ' : '') + 'from lesson ' + BT.lessonNumber(g.needs))),
        BT.gridFor(c, 0).el,
        h('div', { class: 'pl-row' }, chordSel, h('button', { class: 'btn primary small', type: 'button', onclick: () => {
          BT.openPlayer(BT.grooveEx(g, chordSel ? chordSel.value : null), { title: g.name, sub: uses ? 'Chord: ' + chordSel.value : 'Body percussion', key: 'groove-' + g.id, onPass: () => BT.markDaily('warm') });
        } }, BT.icon('play'), 'Play along'))));
    }
  };

  /* ---------- Me: stats, settings ---------- */
  V.me = function (main) {
    const wrap = h('div', { class: 'wrap narrow' });
    main.appendChild(wrap);
    const pr = BT.progress();
    const total = Object.values(BT.state.log).reduce((a, b) => a + b, 0);
    const songsPlayed = Object.values(BT.state.songs).filter(x => x.plays || x.acc != null).length;
    wrap.appendChild(h('section', { class: 'section' }, h('h1', null, 'Your progress'),
      h('div', { class: 'stats' },
        stat(BT.streak(), 'day streak'), stat(BT.fmtMin(BT.state.log[BT.todayKey()] || 0), 'today'), stat(BT.fmtMin(total), 'practised in total'),
        stat(pr.done + '/' + pr.total, 'lessons'), stat(BT.totalStars(), 'stars'), stat(songsPlayed + '/' + BT.SONGS.length, 'songs played'))));
    // 14 days
    const days = h('div', { class: 'days', role: 'img', 'aria-label': 'Minutes practised, last 14 days' });
    const vals = [];
    for (let i = 13; i >= 0; i--) { const d = BT.addDays(new Date(), -i); vals.push([d, BT.state.log[BT.todayKey(d)] || 0]); }
    const mx = Math.max(600, ...vals.map(v => v[1]));
    for (const [d, v] of vals) {
      days.appendChild(h('div', { class: 'day', title: BT.fmtMin(v) },
        h('i', { class: v ? '' : 'zero', style: 'height:' + Math.max(3, Math.round((v / mx) * 100)) + '%' }),
        h('span', null, 'MTWTFSS'[(d.getDay() + 6) % 7])));
    }
    wrap.appendChild(h('section', { class: 'section' }, h('h2', null, 'Last 14 days'), days, h('p', { class: 'small muted' }, 'A day counts for your streak at 5 minutes. Minutes are counted while a player, tuner or trainer is running.')));

    // settings
    const list = h('div', { class: 'set-list' });
    const row = (title, desc, ctrl) => list.appendChild(h('div', { class: 'set-row' }, h('span', { class: 'lbl' }, h('b', null, title), desc ? h('span', null, desc) : null), ctrl));
    const sw = (get, set) => {
      const b = h('button', { class: 'switch' + (get() ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': String(!!get()) });
      b.addEventListener('click', () => { set(!get()); b.classList.toggle('on', !!get()); b.setAttribute('aria-checked', String(!!get())); });
      return b;
    };
    const syncSet = () => { BT.state.set.at = Date.now(); BT.save(); };
    row('Left-handed', 'Flips the guitar, hands and chord boxes', sw(() => BT.state.set.lefty, v => { BT.state.set.lefty = v; syncSet(); }));
    const speed = h('select', { class: 'sel', 'aria-label': 'Highway speed' }, [[0.8, 'Slow'], [1, 'Normal'], [1.3, 'Fast']].map(([v, l]) => h('option', { value: v, selected: BT.state.set.hw === v ? '' : null }, l)));
    speed.addEventListener('change', () => { BT.state.set.hw = +speed.value; syncSet(); });
    row('Highway speed', 'How fast notes scroll (not the tempo)', speed);
    const ci = h('select', { class: 'sel', 'aria-label': 'Count-in' }, [[1, '1 bar'], [2, '2 bars']].map(([v, l]) => h('option', { value: v, selected: BT.state.set.countIn === v ? '' : null }, l)));
    ci.addEventListener('change', () => { BT.state.set.countIn = +ci.value; syncSet(); });
    row('Count-in', 'Clicks before the music starts', ci);
    const vol = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(BT.local.volume), 'aria-label': 'Sound volume' });
    vol.addEventListener('input', () => { BT.audio.setVolume(+vol.value); BT.saveLocal(); });
    row('Sound volume', null, vol);
    const mv = h('input', { type: 'range', min: '0', max: '1.5', step: '0.05', value: String(BT.local.metro), 'aria-label': 'Click volume' });
    mv.addEventListener('input', () => { BT.audio.setMetro(+mv.value); BT.saveLocal(); });
    row('Click volume', null, mv);
    row('Tap timing', 'Tap along with clicks so scores match your device. Now ' + Math.round((BT.local.tapOff || 0) * 1000) + ' ms', h('button', { class: 'btn small', type: 'button', onclick: () => calibrate('tap') }, 'Calibrate'));
    if (BT.mic.supported()) {
      row('Listening (microphone)', 'For the Listen check. Hit the guitar body along with the clicks.', h('button', { class: 'btn small', type: 'button', onclick: () => calibrate('mic') }, 'Calibrate'));
      const sens = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(BT.local.micSens), 'aria-label': 'Microphone sensitivity' });
      sens.addEventListener('input', () => { BT.local.micSens = +sens.value; BT.saveLocal(); });
      row('Microphone sensitivity', 'Higher hears softer hits; lower ignores room noise', sens);
    }
    wrap.appendChild(BT.features.badges());
    const sec = h('section', { class: 'section' }, h('h2', null, 'Settings'), list);
    wrap.appendChild(sec);
    const appSlot = h('div');
    sec.appendChild(appSlot);
    desktopRow(appSlot);

    // backup
    const code = h('textarea', { class: 'code', id: 'backupCode', readonly: '', 'aria-label': 'Progress code' });
    const paste = h('textarea', { class: 'code', id: 'restoreCode', placeholder: 'Paste a progress code here', 'aria-label': 'Paste a progress code' });
    wrap.appendChild(h('section', { class: 'section' }, h('h2', null, 'Move or back up your progress'),
      h('p', { class: 'small muted' }, BT.cloudOn ? 'Your progress is saved to your Claude account and shows up on every device where you open BoomTak in the Claude app.' : 'Your progress is saved in this browser on this device. On iPhone, add BoomTak to your Home Screen so Safari keeps it safe, and copy a backup code now and then.'),
      h('p', { class: 'small' }, 'Switching between phone and PC? Copy the code on one device and paste it on the other. Progress is merged, nothing is lost.'),
      h('div', { class: 'pl-row' },
        h('button', { class: 'btn small', type: 'button', onclick: () => {
          const json = JSON.stringify(BT.state);
          code.value = 'BT1:' + btoa(unescape(encodeURIComponent(json)));
          code.hidden = false;
          const done = () => BT.toast('Progress code copied');
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.value).then(done, () => { code.select(); BT.toast('Select and copy the code'); });
          else { code.select(); BT.toast('Select and copy the code'); }
        } }, BT.icon('copy'), 'Copy progress code')),
      code,
      paste,
      h('div', { class: 'pl-row' }, h('button', { class: 'btn small', type: 'button', onclick: () => {
        try {
          const raw = paste.value.trim().replace(/^BT1:/, '');
          const obj = JSON.parse(decodeURIComponent(escape(atob(raw))));
          if (!obj || obj.v !== 1) throw new Error('bad');
          BT.state = BT.mergeState(BT.state, obj);
          BT.save();
          BT.toast('Progress merged');
          BT.route();
        } catch (e) { BT.toast('That code doesn’t look right. Copy it again, complete.'); }
      } }, 'Merge pasted code'))));
    code.hidden = true;

    wrap.appendChild(h('section', { class: 'section' }, h('h2', null, 'Start over'),
      h('div', { class: 'pl-row' }, h('button', { class: 'btn small', type: 'button', onclick: () => {
        BT.modal({ title: 'Reset all progress?', body: 'Lessons, stars, scores and practice minutes are deleted on this device and in your account. This cannot be undone.', actions: [
          { label: 'Keep my progress', kind: 'primary' },
          { label: 'Reset everything', onClick: () => { const set = BT.state.set; BT.state = BT.defaultState(); BT.state.set = set; BT.save(); BT.route(); } },
        ] });
      } }, 'Reset progress'))));
  };
  function stat(v, l) { return h('div', { class: 'stat' }, h('b', null, String(v)), h('span', null, l)); }

  async function desktopRow(slot) {
    try {
      if (!window.claude || !window.claude.use) return;
      const desktop = await window.claude.use('desktop');
      if (!desktop || !desktop.install) return;
      const st = await desktop.install.state();
      if (st === 'available') {
        const b = h('button', { class: 'btn small', type: 'button' }, BT.icon('install'), 'Install');
        b.addEventListener('click', () => desktop.install.request().then(r => { if (r === 'installed') BT.toast('Installing BoomTak as an app'); }, () => {}));
        slot.appendChild(h('div', { class: 'set-list', style: 'margin-top:10px' }, h('div', { class: 'set-row' }, h('span', { class: 'lbl' }, h('b', null, 'Windows app'), h('span', null, 'Install BoomTak with its own window and icon')), b)));
      } else if (st === 'installed' && desktop.install.open) {
        const b = h('button', { class: 'btn small', type: 'button' }, 'Open app');
        b.addEventListener('click', () => desktop.install.open().catch(() => {}));
        slot.appendChild(h('div', { class: 'set-list', style: 'margin-top:10px' }, h('div', { class: 'set-row' }, h('span', { class: 'lbl' }, h('b', null, 'Windows app'), h('span', null, 'BoomTak is installed on this computer')), b)));
      }
    } catch (e) { /* not in the Claude desktop app */ }
  }

  /* Timing calibration: 4 clicks to listen, then 8 clicks to tap or hit along with. */
  function calibrate(kind) {
    const tp = new BT.Transport({});
    const c = BT.compile({ pat: { A: '. . . . . . . .' }, bars: 'N:A*2', bpm: 90 });
    const offs = [];
    const msg = h('p', null, kind === 'tap' ? 'Press Start. Listen to 4 clicks, then tap the pad on the next 8 clicks.' : 'Press Start. Stay quiet for 4 clicks, then hit the guitar body (kick) on the next 8 clicks.');
    const pad = h('div', { class: 'pad', role: 'button', tabindex: '0', style: 'min-height:110px' }, kind === 'tap' ? 'Tap here' : 'Listening…');
    let off = null;
    const take = t => {
      const B = tp.posAt(t);
      const n = Math.round(B);
      if (n < 0 || n > 7 || Math.abs(B - n) > 0.35) return;
      offs.push(t - tp.timeOf(n));
      pad.textContent = offs.length + ' / 8';
    };
    BT.onPress(pad, e => { if (kind === 'tap' && tp.playing) { e.preventDefault(); take(BT.audio.eventTime(e.timeStamp)); } });
    const startB = h('button', { class: 'btn primary', type: 'button' }, 'Start');
    startB.addEventListener('click', async () => {
      offs.length = 0;
      if (kind === 'mic') {
        const ok = await BT.mic.start();
        if (!ok) { msg.textContent = 'The microphone is not available here. Allow it in your browser settings (it never works inside the Claude app).'; return; }
        if (off) off();
        off = BT.mic.onOnset(t => { if (tp.playing) take(t); });
      }
      tp.load(c, { bpm: 90, loop: false, click: true, guide: false, countIn: 1 });
      tp.start();
      setTimeout(() => {
        tp.stop();
        if (off) { off(); off = null; }
        if (offs.length < 5) { msg.textContent = 'Only ' + offs.length + ' hits detected. Try again' + (kind === 'mic' ? ', a little louder, or raise the sensitivity.' : '.'); return; }
        offs.sort((a, b) => a - b);
        const med = offs[offs.length >> 1];
        if (kind === 'tap') BT.local.tapOff = med; else BT.local.micOff = med;
        BT.saveLocal();
        msg.textContent = 'Done. Measured offset: ' + Math.round(med * 1000) + ' ms. Saved for this device.';
      }, (60 / 90) * 13 * 1000 + 600);
    });
    BT.modal({ title: kind === 'tap' ? 'Tap timing' : 'Listening timing', body: h('div', { style: 'display:grid;gap:12px' }, msg, pad, startB), actions: [{ label: 'Close', onClick: () => { tp.stop(); if (off) off(); } }] });
  }
})();
