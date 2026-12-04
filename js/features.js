/* BoomTak – v2 features: ear training, fretboard explorer, groove builder, glossary,
   guided practice session, rhythm reading drill, achievements, song learning steps. */
(function () {
  'use strict';
  const BT = window.BT, h = BT.h;
  const F = (BT.features = {});
  const V = BT.views;
  const pick = a => a[Math.floor(Math.random() * a.length)];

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

  /* ---------- Fretboard explorer ---------- */
  F.fretExplorer = function (host, o) {
    o = o || {};
    const strings = o.strings || [6, 5, 4, 3, 2, 1];
    const frets = o.frets || 12;
    let showNotes = false, quiz = false, target = null, last = null, right = 0, tries = 0;
    const fig = h('div', { class: 'figure' });
    const info = h('p', { class: 'anat-desc' }, 'Tap any fret to hear it and see its name.');
    const score = h('span', { class: 'pill', hidden: true });
    const notesB = h('button', { class: 'chip', type: 'button' }, BT.icon('eye'), 'Show note names');
    const quizB = h('button', { class: 'chip', type: 'button' }, BT.icon('trophy'), 'Find the note');
    notesB.addEventListener('click', () => { showNotes = !showNotes; notesB.classList.toggle('on', showNotes); draw(); });
    quizB.addEventListener('click', () => {
      quiz = !quiz; quizB.classList.toggle('on', quiz); score.hidden = !quiz;
      if (quiz) { showNotes = false; notesB.classList.remove('on'); right = tries = 0; newTarget(); } else { target = null; info.textContent = 'Tap any fret to hear it and see its name.'; }
      draw();
    });
    function newTarget() {
      target = pick(['C', 'D', 'E', 'F', 'G', 'A', 'B'].filter(n => n !== target));
      BT.clear(info).append('Find a ', h('b', null, target), ' on ' + (strings.length === 1 ? 'string ' + strings[0] : 'strings ' + strings.join(', ')) + '.');
      score.textContent = right + ' / ' + tries;
    }
    function onTap(s, f) {
      const ctx = BT.audio.ensure();
      if (ctx) BT.audio.note(ctx.currentTime + 0.02, s, f, { vel: 0.85 });
      const m = BT.openMidi(s) + f, name = BT.noteName(m);
      if (quiz && target) {
        tries++;
        const ok = name === target;
        if (ok) right++;
        last = { s, f, ok };
        score.textContent = right + ' / ' + tries;
        if (ok) { BT.clear(info).append(h('b', null, 'Yes! '), name + ' is string ' + s + ', fret ' + f + '.'); setTimeout(() => { if (quiz) { last = null; newTarget(); draw(); } }, 1100); }
        else BT.clear(info).append('That is ' + name.replace('#', '♯') + '. Find ', h('b', null, target), '.');
      } else {
        last = { s, f };
        BT.clear(info).append(h('b', null, name.replace('#', '♯') + BT.noteOct(m)), ' · string ' + s + ', fret ' + f + (f === 0 ? ' (open)' : '') + (f === 12 ? ' · one octave above the open string' : ''));
      }
      draw();
    }
    function draw() {
      const marks = last ? [{ s: last.s, f: last.f, kind: last.ok === false ? 'bad' : last.ok ? 'ok' : 'pearl', label: BT.noteName(BT.openMidi(last.s) + last.f).replace('#', '♯') }] : [];
      const svg = BT.draw.neck({ frets, strings, showNotes, onTap, marks, alt: 'Interactive fretboard' });
      BT.clear(fig).append(svg, info);
    }
    host.appendChild(h('div', { class: 'chips' }, notesB, o.quiz === false ? null : quizB, score));
    host.appendChild(fig);
    draw();
  };
  V.fretboard = function (main) {
    const b = page(main, 'Fretboard explorer', 'Every note on the neck. Tap to hear it, show the names, or play “Find the note”.');
    F.fretExplorer(b, { frets: 12 });
    b.appendChild(h('div', { class: 'callout' }, BT.icon('info'), h('div', null, 'Start with the natural notes on strings 6 and 5. They are the bass notes of almost every chord you play.')));
  };

  /* ---------- Ear training ---------- */
  const GAMES = {
    drums: { name: 'Drum sounds', q: 'Which sound is this?', opts: [['K', 'Kick'], ['S', 'Snare slap'], ['X', 'Slap strum'], ['H', 'Tick'], ['N', 'Knock']],
      play: a => BT.playSound({ hit: a, chord: 'Em' }), explain: a => BT.KINDS[a].desc },
    quality: { name: 'Major or minor', q: 'Is this chord major or minor?', chords: { major: ['E', 'C', 'D', 'G'], minor: ['Em', 'Am', 'Dm'] }, opts: [['major', 'Major (bright)'], ['minor', 'Minor (dark)']] },
    strings: { name: 'Which string?', q: 'Which open string is this?', opts: [['6', '6 · E'], ['5', '5 · A'], ['4', '4 · D'], ['3', '3 · G'], ['2', '2 · B'], ['1', '1 · e']],
      play: a => BT.audio.tone(BT.openMidi(+a)), explain: a => BT.STRING_LONG[a] },
  };
  V.ear = function (main) {
    const b = page(main, 'Ear training', 'Short listening games. Good ears make everything else faster.');
    BT.state.ear = BT.state.ear || {};
    let game = 'drums', answer = null, chord = null, streak = 0, right = 0, total = 0, locked = false;
    const seg = h('div', { class: 'seg' });
    const card = h('div', { class: 'card game' });
    Object.keys(GAMES).forEach(k => {
      const btn = h('button', { type: 'button', class: k === game ? 'on' : '' }, GAMES[k].name);
      btn.addEventListener('click', () => { game = k; streak = right = total = 0; for (const x of seg.children) x.classList.remove('on'); btn.classList.add('on'); next(); });
      seg.appendChild(btn);
    });
    b.append(seg, card);
    function playIt() {
      const g = GAMES[game];
      if (game === 'quality') BT.audio.strumNow(chord); else g.play(answer);
    }
    function next() {
      const g = GAMES[game];
      locked = false;
      if (game === 'quality') { answer = Math.random() < 0.5 ? 'major' : 'minor'; chord = pick(g.chords[answer]); }
      else answer = pick(g.opts.filter(x => game !== 'drums' || x[0] !== 'N' || BT.lessonDone('l27')).map(x => x[0]));
      render();
      setTimeout(playIt, 250);
    }
    function render(fb) {
      const g = GAMES[game], best = BT.state.ear[game] || 0;
      const opts = g.opts.filter(x => game !== 'drums' || x[0] !== 'N' || BT.lessonDone('l27'));
      BT.clear(card).append(
        h('p', { class: 'game-q' }, g.q),
        h('div', { class: 'pl-row' }, h('button', { class: 'btn primary big', type: 'button', onclick: playIt }, BT.icon('volume'), 'Play again')),
        h('div', { class: 'game-opts' }, opts.map(([v, l]) => h('button', { class: 'opt' + (fb && v === answer ? ' right' : '') + (fb && fb.pick === v && v !== answer ? ' wrong' : ''), type: 'button', onclick: () => choose(v) }, l))),
        h('p', { class: 'quiz-fb' }, fb ? fb.text : 'Listen, then pick an answer.'),
        h('div', { class: 'game-score' }, h('span', { class: 'pill teal' }, right + ' / ' + total + ' right'), h('span', { class: 'pill' }, BT.icon('flame'), streak + ' in a row'), h('span', { class: 'pill' }, BT.icon('trophy'), 'Best ' + best)));
    }
    function choose(v) {
      if (locked) return;
      locked = true;
      total++;
      const ok = v === answer;
      if (ok) { right++; streak++; } else streak = 0;
      if (streak > (BT.state.ear[game] || 0)) { BT.state.ear[game] = streak; BT.save(); }
      const g = GAMES[game];
      const reveal = game === 'quality' ? 'It was ' + chord + ' (' + BT.CHORDS[chord].name + ').' : g.explain(answer);
      render({ pick: v, text: (ok ? 'Right! ' : 'Not this time. ') + reveal });
      BT.track(4);
      setTimeout(next, ok ? 1100 : 2200);
    }
    next();
  };

  /* ---------- Groove builder ---------- */
  const ROWS = [
    { k: 'K', l: 'Kick', c: 'kick' }, { k: 'S', l: 'Snare', c: 'snare' }, { k: 'H', l: 'Tick', c: 'tick' }, { k: 'N', l: 'Knock', c: 'knock' },
    { k: 'D', l: 'Down ↓', c: 'strum', g: 's' }, { k: 'U', l: 'Up ↑', c: 'strum', g: 's' }, { k: 'X', l: 'Slap ✕', c: 'slap', g: 's' }, { k: 'M', l: 'Palm mute', c: 'strum', g: 's' },
    { k: 'T', l: 'Bass T', c: 'thumb', g: 'b' }, { k: 't', l: 'Alt bass t', c: 'thumb', g: 'b' }, { k: '3', l: 'i · str 3', c: 'finger' }, { k: '2', l: 'm · str 2', c: 'finger' }, { k: '1', l: 'a · str 1', c: 'finger' },
  ];
  const METERS = { e8: { l: '4/4 eighths', beats: 4, grid: 2 }, s16: { l: '4/4 sixteenths', beats: 4, grid: 4 }, w34: { l: '3/4', beats: 3, grid: 2 }, c68: { l: '6/8', beats: 6, grid: 1, accents: [0, 3] } };
  function tokensToCells(pat, steps) {
    const cells = {};
    ROWS.forEach(r => { cells[r.k] = Array(steps).fill(false); });
    String(pat).trim().split(/\s+/).forEach((tok, i) => {
      if (i >= steps || tok === '.') return;
      tok.split('+').forEach(p => { const k = p.replace('!', ''); if (cells[k]) cells[k][i] = true; });
    });
    return cells;
  }
  F.builder = function (host, o) {
    o = o || {};
    BT.state.custom = BT.state.custom || [];
    let meter = 'e8', chords = ['Em', 'Em', 'D', 'D'], player = null, editId = null;
    let cells = tokensToCells('K . S . K . S .', 8);
    const wrap = h('div', { style: 'display:grid;gap:12px' });
    host.appendChild(wrap);
    const gridBox = h('div', { class: 'builder' });
    const playSlot = h('div');
    const nameIn = h('input', { class: 'search', id: 'grooveName', placeholder: 'Name your groove', maxlength: '40', style: 'max-width:320px' });
    const list = h('div', { style: 'display:grid;gap:8px' });
    const steps = () => METERS[meter].beats * METERS[meter].grid;
    function pattern() {
      const n = steps(), out = [];
      for (let i = 0; i < n; i++) {
        const on = ROWS.filter(r => cells[r.k][i]).map(r => r.k);
        out.push(on.length ? on.join('+') : '.');
      }
      return out.join(' ');
    }
    function exDef() {
      const m = METERS[meter];
      const used = chords.filter(c => c && c !== '-');
      return { title: nameIn.value || 'My groove', pat: { A: pattern() }, bars: (used.length ? used : ['Em']).map(c => c + ':A').join(' '), beats: m.beats, grid: m.grid, accents: m.accents, bpm: 70, min: 40, max: 180, loop: true };
    }
    function rebuildPlayer() {
      const was = player && player.tp.playing;
      if (player) player.destroy();
      BT.clear(playSlot);
      player = new BT.Player(playSlot, exDef(), { sections: false, guitar: !o.compact, key: editId ? 'custom-' + editId : null });
      if (was) player.play();
    }
    const rebuildSoon = BT.debounce(rebuildPlayer, 250);
    function drawGrid() {
      const n = steps(), m = METERS[meter];
      const cols = '96px repeat(' + n + ', minmax(' + (n > 8 ? 26 : 32) + 'px, 1fr))';
      BT.clear(gridBox);
      gridBox.appendChild(h('div', { class: 'brow', style: 'grid-template-columns:' + cols }, h('span', { class: 'bl' }), Array.from({ length: n }, (_, i) => h('span', { class: 'bhead' }, BT.countLabel(i, m.grid)))));
      ROWS.forEach(r => {
        gridBox.appendChild(h('div', { class: 'brow', style: 'grid-template-columns:' + cols }, h('span', { class: 'bl' }, r.l),
          Array.from({ length: n }, (_, i) => {
            const on = cells[r.k][i];
            const b = h('button', { class: 'bcell' + (on ? ' on' : '') + (i % m.grid === 0 ? ' beat' : ''), type: 'button', 'aria-label': r.l + ' step ' + (i + 1), 'aria-pressed': String(on), style: on ? 'background:var(--' + r.c + ')' : null }, on ? BT.glyph(r.k === 'T' || r.k === 't' ? { k: 'P', role: 'thumb', s: 6 } : /[123]/.test(r.k) ? { k: 'P', role: 'finger', s: +r.k } : { k: r.k }).t : '');
            b.addEventListener('click', () => {
              const nv = !cells[r.k][i];
              if (nv && r.g) ROWS.filter(x => x.g === r.g).forEach(x => { cells[x.k][i] = false; });
              cells[r.k][i] = nv;
              drawGrid();
              rebuildSoon();
            });
            return b;
          })));
      });
    }
    const meterSel = h('select', { class: 'sel', 'aria-label': 'Time' }, Object.keys(METERS).map(k => h('option', { value: k }, METERS[k].l)));
    meterSel.addEventListener('change', () => { meter = meterSel.value; cells = tokensToCells('', steps()); drawGrid(); rebuildPlayer(); });
    const chordSels = [0, 1, 2, 3].map(i => {
      const s = h('select', { class: 'sel', 'aria-label': 'Chord for bar ' + (i + 1) }, i ? h('option', { value: '-' }, '– no bar') : null, BT.CHORD_ORDER.map(c => h('option', { value: c }, c)));
      s.value = chords[i] || '-';
      s.addEventListener('change', () => { chords[i] = s.value; rebuildPlayer(); });
      return s;
    });
    const presetSel = h('select', { class: 'sel', 'aria-label': 'Start from a groove' }, h('option', { value: '' }, 'Start from…'), BT.GROOVES.map(g => h('option', { value: g.id }, g.name)));
    presetSel.addEventListener('change', () => {
      const g = BT.GROOVES.find(x => x.id === presetSel.value);
      if (!g) return;
      meter = g.beats === 3 ? 'w34' : g.beats === 6 ? 'c68' : g.grid === 4 ? 's16' : 'e8';
      meterSel.value = meter;
      cells = tokensToCells(g.pat, steps());
      if (g.chord && g.chord !== 'N') { chords = [g.chord, '-', '-', '-']; chordSels.forEach((s, i) => { s.value = chords[i]; }); }
      editId = null; nameIn.value = g.name + ' (mine)';
      drawGrid(); rebuildPlayer();
      presetSel.value = '';
    });
    function drawList() {
      BT.clear(list);
      const mine = BT.state.custom;
      if (!mine.length) { list.appendChild(h('p', { class: 'small muted' }, 'No saved grooves yet. Build one above and press Save.')); return; }
      mine.forEach(g => list.appendChild(h('div', { class: 'set-row', style: 'border-radius:12px;border:1px solid var(--line)' },
        h('span', { class: 'lbl' }, h('b', null, g.name), h('span', { class: 'mono' }, g.pat)),
        h('span', { class: 'pl-row' },
          h('button', { class: 'btn small', type: 'button', onclick: () => {
            meter = METERS[g.meter] ? g.meter : 'e8'; meterSel.value = meter; cells = tokensToCells(g.pat, steps());
            chords = (g.chords || ['Em']).concat(['-', '-', '-']).slice(0, 4); chordSels.forEach((s, i) => { s.value = chords[i]; });
            nameIn.value = g.name; editId = g.id; drawGrid(); rebuildPlayer();
          } }, 'Edit'),
          h('button', { class: 'btn small ghost', type: 'button', onclick: () => {
            BT.modal({ title: 'Delete “' + g.name + '”?', body: 'This removes the saved groove.', actions: [{ label: 'Keep it', kind: 'primary' }, { label: 'Delete', onClick: () => { BT.state.custom = BT.state.custom.filter(x => x.id !== g.id); BT.save(); drawList(); } }] });
          } }, 'Delete')))));
    }
    const saveB = h('button', { class: 'btn primary', type: 'button' }, BT.icon('check'), 'Save groove');
    saveB.addEventListener('click', () => {
      const name = nameIn.value.trim() || 'My groove ' + (BT.state.custom.length + 1);
      const rec = { id: editId || 'g' + Date.now().toString(36), name, pat: pattern(), meter, chords: chords.filter(c => c && c !== '-'), at: Date.now() };
      BT.state.custom = BT.state.custom.filter(x => x.id !== rec.id).concat([rec]);
      editId = rec.id;
      BT.save();
      BT.toast('Saved “' + name + '”');
      drawList();
    });
    wrap.append(
      h('div', { class: 'pl-row' }, meterSel, presetSel, h('button', { class: 'btn small', type: 'button', onclick: () => { cells = tokensToCells('', steps()); drawGrid(); rebuildPlayer(); } }, 'Clear')),
      h('div', { class: 'pl-row' }, h('span', { class: 'small muted' }, 'Chords, one per bar:'), chordSels),
      gridBox,
      h('p', { class: 'small muted' }, 'Strums share one row group: picking ↓ removes ↑ on the same step. Bass T and the fingers use the chord of each bar.'),
      playSlot,
      h('div', { class: 'pl-row' }, nameIn, saveB),
      h('h3', null, 'Your saved grooves'), list);
    drawGrid();
    rebuildPlayer();
    drawList();
  };
  V.builder = function (main) { F.builder(page(main, 'Groove builder', 'Design your own percussive grooves, hear them, save them.')); };

  /* ---------- Glossary ---------- */
  const GLOSS = [
    ['Accent', 'A note played louder than the others. Shown with a ring in the player and ! in patterns.'],
    ['Arpeggio', 'A chord played one note at a time instead of all at once.'],
    ['Backbeat', 'Accents on beats 2 and 4. The snare’s job in most pop and rock.'],
    ['Bar', 'A group of beats, usually four. Also called a measure.'],
    ['Bass note', 'The lowest note of a chord, usually its root, played by the thumb.'],
    ['Beat', 'The steady pulse of music, what you tap your foot to.'],
    ['BPM', 'Beats per minute: the tempo. 60 BPM = one beat per second.'],
    ['Capo', 'A clamp that presses all strings at one fret, raising every chord shape.'],
    ['Chord', 'Three or more notes sounding together.'],
    ['Chord box', 'A diagram of the neck standing upright: strings vertical, frets horizontal, dots = fingers.'],
    ['Count-in', 'Clicks before the music starts so you can feel the tempo.'],
    ['DADGAD', 'An open tuning (D A D G A D) popular with percussive and Celtic players.'],
    ['Down strum', 'Strumming from the thick strings toward the thin ones (toward the floor).'],
    ['Dynamics', 'Loud and soft in music.'],
    ['Eighth note', 'Half a beat. Counted 1 & 2 & 3 & 4 &.'],
    ['Fret', 'A metal bar across the neck. “Fret 3” is the space just behind the third bar.'],
    ['Fretboard', 'The front of the neck where you press the strings.'],
    ['Ghost note', 'A very soft hit you feel more than hear.'],
    ['Groove', 'A rhythmic pattern that feels good and makes people move.'],
    ['Half step', 'The smallest step in Western music: one fret.'],
    ['Hammer-on', 'Sounding a note by slamming a fretting finger down, without plucking.'],
    ['Harmonic', 'A bell-like tone made by touching a string lightly at a fraction of its length (fret 12, 7, 5).'],
    ['Key', 'A family of seven notes and the chords built on them, with one “home” chord.'],
    ['Kick', 'The bass drum. On the guitar: the heel of the hand on the top.'],
    ['Major', 'A bright-sounding chord or key. Its third is 4 half steps above the root.'],
    ['Metronome', 'A device that clicks a steady beat at a chosen tempo.'],
    ['Minor', 'A darker-sounding chord or key. Its third is 3 half steps above the root.'],
    ['Nut', 'The small bar at the headstock end of the neck where open strings start.'],
    ['Octave', 'The same note at double the frequency. Fret 12 = one octave above open.'],
    ['Open string', 'A string played without pressing any fret. Written 0 in TAB.'],
    ['Palm mute', 'Resting the edge of the hand on the strings at the bridge for a short, chunky sound.'],
    ['Power chord', 'A two-note chord (root and fifth), neither major nor minor.'],
    ['Pull-off', 'Flicking a fretting finger off the string to sound a lower note.'],
    ['Rest', 'A silence of a measured length. You keep counting.'],
    ['Root', 'The note a chord is named after.'],
    ['Saddle', 'The thin white strip on the bridge that the strings rest on.'],
    ['Slap strum', 'A strum where the flat hand lands on the strings, muting them with a crack. Written ✕.'],
    ['Snare', 'The sharp backbeat drum. On the guitar: flat fingers slapping the strings at the end of the neck.'],
    ['Swing', 'A feel where the & comes late: long–short pairs of eighth notes.'],
    ['Syncopation', 'Accents on unexpected places, like the & instead of the beat.'],
    ['TAB', 'Tablature: six lines for the strings (string 1 on top) with fret numbers.'],
    ['Tap', 'Sounding a note by hammering the fretboard with a strumming-hand finger.'],
    ['Tempo', 'The speed of the beat, measured in BPM.'],
    ['Tick', 'A soft nail tap on muted strings, like a hi-hat. Written ·.'],
    ['Time signature', 'Two numbers like 4/4: beats per bar over the note that counts as one beat.'],
    ['Travis picking', 'A fingerstyle pattern with the thumb alternating between two bass strings.'],
    ['Triad', 'The basic chord: root, third and fifth.'],
    ['Tuning', 'Adjusting the strings to the right pitches; also the set of open-string notes (e.g. standard, DADGAD).'],
    ['Up strum', 'Strumming back up from the thin strings, usually lighter.'],
    ['Whole step', 'Two half steps: two frets.'],
  ];
  V.glossary = function (main) {
    const b = page(main, 'Glossary', 'Every guitar and music word used in this app, in plain language.');
    const q = h('input', { class: 'search', id: 'glossSearch', type: 'search', placeholder: 'Search a word', 'aria-label': 'Search the glossary' });
    const list = h('div', { class: 'gloss' });
    const draw = () => {
      const s = q.value.trim().toLowerCase();
      BT.clear(list);
      const hits = GLOSS.filter(([t, d]) => !s || t.toLowerCase().includes(s) || d.toLowerCase().includes(s));
      if (!hits.length) list.appendChild(h('p', { class: 'muted' }, 'No word matches “' + q.value + '”.'));
      hits.forEach(([t, d]) => list.appendChild(h('div', { class: 'gloss-item' }, h('b', null, t), h('p', null, d))));
    };
    q.addEventListener('input', draw);
    b.append(q, list);
    draw();
  };

  /* ---------- Guided practice session ---------- */
  BT.ui.session = BT.ui.session || null;
  function changesPair() {
    const done = BT.LESSONS.filter(l => BT.lessonDone(l.id));
    for (let i = done.length - 1; i >= 0; i--) {
      const st = done[i].steps.find(s => s.t === 'changes');
      if (st) return [st.a, st.b];
    }
    return ['Em', 'Asus2'];
  }
  V.session = function (main) {
    const b = page(main, 'Guided session', 'A complete 15–20 minute practice, station by station, with a timer.');
    const next = BT.nextLesson(), song = BT.todaySong(), warm = BT.warmGroove(), pair = changesPair();
    const stations = [
      { id: 'tune', t: 'Tune up', min: 2, d: 'Tune all six strings.' },
      { id: 'warm', t: 'Warm-up: ' + warm.name, min: 3, d: 'Loop it relaxed, then use the speed trainer.' },
      { id: 'changes', t: 'Chord changes: ' + pair.join(' ↔ '), min: 2, d: 'One-minute changes, twice.' },
      { id: 'lesson', t: next ? 'New skill: ' + next.title : 'Review a lesson', min: 6, d: next ? 'Work through the next lesson.' : 'Repeat any lesson that felt shaky.' },
      { id: 'song', t: 'Song: ' + song.title, min: 5, d: 'Play it slowly first, then at full tempo.' },
    ];
    let s = BT.ui.session && BT.ui.session.date === BT.todayKey() ? BT.ui.session : { date: BT.todayKey(), i: 0, started: false };
    BT.ui.session = s;
    let timer = 0, left = 0;
    const bar = h('div', { class: 'station-bar' });
    const panel = h('div', { class: 'station card' });
    b.append(bar, panel);
    function drawBar() {
      BT.clear(bar);
      stations.forEach((st, i) => bar.appendChild(h('span', { class: i < s.i ? 'done' : i === s.i && s.started ? 'now' : '' }, (i + 1) + '. ' + st.t.split(':')[0] + ' · ' + st.min + ' min')));
    }
    function stopTimer() { clearInterval(timer); }
    function show() {
      BT.stopAllPlayers();
      stopTimer();
      drawBar();
      BT.clear(panel);
      if (!s.started) {
        panel.append(h('h2', null, 'Today’s session'), h('ol', { style: 'margin:0;padding-left:20px;display:grid;gap:6px' }, stations.map(st => h('li', null, h('b', null, st.t), ' · ' + st.min + ' min. ' + st.d))),
          h('button', { class: 'btn primary big', type: 'button', onclick: () => { s.started = true; s.i = 0; show(); } }, BT.icon('play'), 'Start session'));
        return;
      }
      if (s.i >= stations.length) {
        panel.append(h('h2', null, 'Session complete'), h('p', null, 'Great work. Same time tomorrow: daily practice is what makes it stick.'), BT.stars(3),
          h('div', { class: 'pl-row' }, h('a', { class: 'btn primary', href: '#learn' }, 'Back to Learn'), h('button', { class: 'btn', type: 'button', onclick: () => { s.i = 0; s.started = false; show(); } }, 'Start again')));
        ['tune', 'warm', 'song'].forEach(BT.markDaily);
        return;
      }
      const st = stations[s.i];
      left = st.min * 60;
      const clock = h('span', { class: 'pill teal mono' });
      const tick = () => {
        clock.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
        if (left === 0) { BT.toast('Time! Move on when you are ready.'); const c = BT.audio.ctx(); if (c) { BT.audio.click(c.currentTime + 0.02, true); BT.audio.click(c.currentTime + 0.25, true); } }
        if (left > 0) left--;
      };
      tick();
      timer = setInterval(tick, 1000);
      const body = h('div', { style: 'display:grid;gap:12px' });
      panel.append(h('div', { class: 'section-head' }, h('h2', null, (s.i + 1) + '. ' + st.t), clock), h('p', { class: 'muted' }, st.d), body,
        h('div', { class: 'pl-row' },
          s.i > 0 ? h('button', { class: 'btn', type: 'button', onclick: () => { s.i--; show(); } }, BT.icon('back'), 'Back') : null,
          h('button', { class: 'btn primary', type: 'button', style: 'margin-left:auto', onclick: () => { BT.markDaily(st.id); s.i++; show(); } }, s.i < stations.length - 1 ? 'Next station' : 'Finish', BT.icon('next'))));
      if (st.id === 'tune') BT.tools.tuner(body, { embedded: true });
      else if (st.id === 'warm') new BT.Player(body, BT.grooveEx(warm), { key: 'groove-' + warm.id, sections: false });
      else if (st.id === 'changes') BT.tools.changes(body, pair[0], pair[1]);
      else if (st.id === 'lesson') body.appendChild(next ? h('a', { class: 'btn wood big', href: '#lesson-' + next.id }, BT.icon('learn'), 'Open lesson ' + BT.lessonNumber(next.id)) : h('a', { class: 'btn', href: '#learn' }, 'Pick a lesson'));
      else if (st.id === 'song') new BT.Player(body, song, { song: true, key: song.id, sections: true });
      if (st.id === 'lesson') body.appendChild(h('p', { class: 'small muted' }, 'When the lesson is done, come back here (Practice → Guided session) to continue with the song.'));
    }
    const prevStop = BT.stopTools;
    void prevStop;
    show();
    const old = BT.stopAllPlayers;
    BT.stopAllPlayers = function () { stopTimer(); BT.stopAllPlayers = old; old(); };
  };

  /* ---------- Rhythm reading drill ---------- */
  const LEVELS = [
    { l: 'Quarter notes', grid: 2 }, { l: 'Eighth notes', grid: 2 }, { l: 'Strums on Em', grid: 2 }, { l: 'Sixteenths', grid: 4 },
  ];
  function gen(level) {
    const r = Math.random;
    let toks;
    for (let tries = 0; tries < 50; tries++) {
      toks = [];
      if (level === 0) for (let i = 0; i < 8; i++) toks.push(i % 2 ? '.' : r() < 0.18 ? '.' : (i % 4 === 0 ? (r() < 0.8 ? 'K' : 'S') : (r() < 0.8 ? 'S' : 'K')));
      if (level === 1) for (let i = 0; i < 8; i++) toks.push(i % 2 === 0 ? (r() < 0.12 ? '.' : i % 4 === 0 ? 'K' : 'S') : (r() < 0.45 ? (r() < 0.6 ? 'K' : 'S') : '.'));
      if (level === 2) for (let i = 0; i < 8; i++) toks.push(i % 2 === 0 ? (i % 4 === 2 ? 'X' : r() < 0.15 ? '.' : 'D') : (r() < 0.55 ? 'U' : '.'));
      if (level === 3) for (let i = 0; i < 16; i++) toks.push(i === 0 ? 'K' : i === 4 || i === 12 ? 'S' : r() < 0.28 ? (r() < 0.6 ? 'K' : 'S') : '.');
      const hits = toks.filter(t => t !== '.').length;
      if (hits >= 3 && hits <= toks.length - 2) break;
    }
    return toks.join(' ');
  }
  V.reading = function (main) {
    const b = page(main, 'Rhythm reading', 'Read a new pattern, tap it in time. The fastest way to read rhythms at sight.');
    BT.state.reading = BT.state.reading || {};
    let level = 0, player = null;
    const seg = h('div', { class: 'seg' });
    const slot = h('div', { style: 'display:grid;gap:12px' });
    LEVELS.forEach((L, i) => {
      const btn = h('button', { type: 'button', class: i === level ? 'on' : '' }, L.l);
      btn.addEventListener('click', () => { level = i; for (const x of seg.children) x.classList.remove('on'); btn.classList.add('on'); fresh(); });
      seg.appendChild(btn);
    });
    function fresh() {
      if (player) player.destroy();
      BT.clear(slot);
      const pat = gen(level);
      const ex = { title: 'Reading', pat: { A: pat }, bars: (level === 2 ? 'Em' : 'N') + ':A', grid: LEVELS[level].grid, bpm: level === 3 ? 56 : 70, min: 40, max: 160, loop: true };
      const best = BT.state.reading[level];
      slot.append(
        h('div', { class: 'section-head' }, h('h3', null, 'Read it, count it, tap it'), h('span', { class: 'tiny muted' }, best ? 'Best ' + Math.round(best * 100) + '%' : '')),
        h('p', { class: 'small muted' }, 'Look at the grid and count it out loud first. Then press Play and tap the pad on every symbol.'));
      player = new BT.Player(slot, ex, { check: 'tap', sections: false, guitar: false, key: null, onPass: r => {
        if (r.acc != null && r.acc > (BT.state.reading[level] || 0)) { BT.state.reading[level] = r.acc; BT.save(); }
      } });
      slot.appendChild(h('button', { class: 'btn primary', type: 'button', onclick: fresh }, BT.icon('refresh'), 'New pattern'));
    }
    b.append(seg, slot);
    fresh();
  };

  /* ---------- Achievements ---------- */
  function bestStreak() {
    const days = Object.keys(BT.state.log).filter(k => BT.state.log[k] >= 300).sort();
    let best = 0, run = 0, prev = null;
    for (const k of days) {
      const d = BT.keyToDate(k);
      run = prev && Math.round((d - prev) / 86400000) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }
    return best;
  }
  F.achievements = function () {
    const st = BT.state, pr = BT.progress();
    const unitDone = id => BT.UNITS.find(u => u.id === id).lessons.every(l => BT.lessonDone(l.id));
    const songsPlayed = Object.values(st.songs).filter(x => x.plays || x.acc != null).length;
    const total = Object.values(st.log).reduce((a, b) => a + b, 0);
    const threes = Object.values(st.lessons).filter(l => l.stars >= 3).length;
    const ear = Math.max(0, ...Object.values(st.ear || {}));
    return [
      ['check', 'First steps', 'Finish your first lesson', pr.done >= 1],
      ['grid', 'Body drummer', 'Finish unit 2: The guitar is a drum', unitDone('u2')],
      ['chord', 'First chord', 'Finish the E minor lesson', BT.lessonDone('l43')],
      ['guitar', 'Strummer', 'Finish unit 4: first chords and the slap strum', unitDone('u4')],
      ['learn', 'Theory head', 'Finish the chord and key lessons', BT.lessonDone('l49') && BT.lessonDone('l55')],
      ['hand', 'Fingerstylist', 'Finish unit 7: percussive fingerstyle', unitDone('u7')],
      ['songs', 'Songbird', 'Play 3 different songs', songsPlayed >= 3],
      ['trophy', 'Song master', 'Score 90% on any song', Object.values(st.songs).some(x => x.acc >= 0.9)],
      ['flame', 'On fire', 'Practise 7 days in a row', bestStreak() >= 7],
      ['clock', 'Ten hours', 'Practise 10 hours in total', total >= 36000],
      ['star', 'Perfectionist', 'Earn 3 stars in 20 lessons', threes >= 20],
      ['ear', 'Golden ears', '10 right in a row in ear training', ear >= 10],
      ['sliders', 'Composer', 'Save a groove in the builder', (st.custom || []).length > 0],
      ['trophy', 'Graduate', 'Finish every lesson', pr.done === pr.total],
    ];
  };
  F.badges = function () {
    const list = F.achievements();
    const got = list.filter(a => a[3]).length;
    return h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', null, 'Achievements'), h('span', { class: 'muted small' }, got + ' of ' + list.length)),
      h('div', { class: 'badges' }, list.map(([ic, n, d, ok]) => h('div', { class: 'badge' + (ok ? ' got' : '') }, h('span', { class: 'bi' }, BT.icon(ic)), h('span', null, h('b', null, n), h('span', null, d))))));
  };

  /* ---------- Song learning steps ---------- */
  F.songSteps = function (sg) {
    const rec = BT.state.songs[sg.id] = BT.state.songs[sg.id] || {};
    rec.steps = rec.steps || [];
    const items = [
      'Learn the chords: tap each chord card, then run one-minute changes for the hardest pair',
      'Loop each pattern on one chord at 80% tempo until it’s clean',
      'Play the whole song at 70% tempo without stopping',
      'Play it at full tempo with the Tap or Listen check',
      'Play it for someone, or record it',
    ];
    const list = h('div', { class: 'checklist' });
    items.forEach((t, j) => {
      const b = h('button', { class: 'check' + (rec.steps[j] ? ' on' : ''), type: 'button', 'aria-pressed': String(!!rec.steps[j]) }, h('span', { class: 'box' }, BT.icon('check')), h('span', null, t));
      b.addEventListener('click', () => { rec.steps[j] = !rec.steps[j]; b.classList.toggle('on', rec.steps[j]); b.setAttribute('aria-pressed', String(rec.steps[j])); rec.at = Date.now(); BT.save(); });
      list.appendChild(b);
    });
    return h('section', { class: 'section' }, h('h2', null, 'Learn it step by step'), list);
  };
})();
