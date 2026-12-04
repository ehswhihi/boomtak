/* BoomTak – music data: tunings, chord shapes, hit kinds and the pattern compiler.

   Pattern language (one token per grid step, separated by spaces):
     .        rest
     K S H B  kick, snare slap, tick (soft tap), thumb slap
     D U X    down strum, up strum, slap strum (all use the bar's chord)
     T t      thumb plucks the chord's bass string / alternate bass string
     1-6      pluck that string (fret taken from the chord)
     *12      natural harmonics on strings 4-1 at that fret
     s@f      explicit note: string s, fret f; suffix * harmonic, h hammer-on, p pull-off, ^ tap
     a+b      several hits at the same moment; a trailing ! makes a hit accented
   Bars: "Em:A Em:A*3 D,Em:B" = chord(s):patternKey, *n repeats, commas split a bar between chords. */
(function () {
  'use strict';
  const BT = window.BT;
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  BT.noteName = m => NAMES[((Math.round(m) % 12) + 12) % 12];
  BT.noteOct = m => Math.floor(Math.round(m) / 12) - 1;
  BT.mtof = (m, a4) => (a4 || 440) * Math.pow(2, (m - 69) / 12);
  BT.ftom = (f, a4) => 69 + 12 * Math.log2(f / (a4 || 440));

  // index 0 = string 6 (thickest) ... index 5 = string 1 (thinnest)
  BT.TUNINGS = {
    std: { name: 'Standard  E A D G B E', notes: [40, 45, 50, 55, 59, 64] },
    dropd: { name: 'Drop D  D A D G B E', notes: [38, 45, 50, 55, 59, 64] },
    dadgad: { name: 'DADGAD', notes: [38, 45, 50, 55, 57, 62] },
    opend: { name: 'Open D  D A D F# A D', notes: [38, 45, 50, 54, 57, 62] },
  };
  BT.STD = BT.TUNINGS.std.notes;
  BT.openMidi = (s, tun) => (BT.TUNINGS[tun] || BT.TUNINGS.std).notes[6 - s];
  BT.STRING_NAMES = { 6: 'E', 5: 'A', 4: 'D', 3: 'G', 2: 'B', 1: 'e' };
  BT.STRING_LONG = {
    6: 'String 6 · low E · the thickest',
    5: 'String 5 · A',
    4: 'String 4 · D',
    3: 'String 3 · G',
    2: 'String 2 · B',
    1: 'String 1 · high E · the thinnest',
  };

  /* Chord shapes. f = frets for strings 6..1 (x = don't play), fg = fingers (0 = open). */
  BT.CHORDS = {
    N: { f: 'xxxxxx', fg: 'xxxxxx', bass: 6, alt: 4, name: 'No chord (strings muted)' },
    Open: { f: '000000', fg: '000000', bass: 6, alt: 4, name: 'Open strings', fam: 'Start',
      tip: 'No fretting fingers at all. Every string rings open.' },
    Em: { f: '022000', fg: '023000', bass: 6, alt: 4, name: 'E minor', fam: 'Start',
      tip: 'Stand your fingertips up so strings 3, 2 and 1 can ring freely.' },
    Asus2: { f: 'x02200', fg: 'x02300', bass: 5, alt: 4, name: 'A sus2', fam: 'Start',
      tip: 'The E minor shape moved one string toward the floor. Skip string 6.' },
    D: { f: 'xx0232', fg: 'xx0132', bass: 4, alt: 3, name: 'D major', fam: 'Start',
      tip: 'Strum only strings 4 to 1. Aim your strum at the D string.' },
    Em7: { f: '022033', fg: '012034', bass: 6, alt: 4, name: 'E minor 7', fam: 'Anchor',
      tip: 'Fingers 3 and 4 on fret 3 are the anchor. They stay down for G, Cadd9 and Dsus4 too.' },
    G: { f: '320033', fg: '210034', bass: 6, alt: 4, name: 'G major', fam: 'Anchor',
      tip: 'Keep the anchor. Finger 2 reaches up to string 6, finger 1 stays on string 5.' },
    Cadd9: { f: 'x32033', fg: 'x21034', bass: 5, alt: 4, name: 'C add9', fam: 'Anchor',
      tip: 'From G, move fingers 1 and 2 one string toward the floor. Anchor stays. Skip string 6.' },
    Dsus4: { f: 'xx0233', fg: 'xx0134', bass: 4, alt: 3, name: 'D sus4', fam: 'Anchor',
      tip: 'Only finger 1 moves: string 3, fret 2. Strum strings 4 to 1.' },
    Am: { f: 'x02210', fg: 'x02310', bass: 5, alt: 4, name: 'A minor', fam: 'A minor family',
      tip: 'The E major shape, one string toward the floor. Skip string 6.' },
    E: { f: '022100', fg: '023100', bass: 6, alt: 4, name: 'E major', fam: 'A minor family',
      tip: 'Same shape as A minor, one string toward your face. All six strings.' },
    C: { f: 'x32010', fg: 'x32010', bass: 5, alt: 4, name: 'C major', fam: 'A minor family',
      tip: 'From A minor keep fingers 1 and 2; finger 3 jumps to string 5, fret 3.' },
    Dm: { f: 'xx0231', fg: 'xx0231', bass: 4, alt: 3, name: 'D minor', fam: 'A minor family',
      tip: 'Strum strings 4 to 1. Keep finger 1 arched so string 2 is not touched.' },
    Fmaj7: { f: 'xx3210', fg: 'xx3210', bass: 4, alt: 3, name: 'F major 7', fam: 'A minor family',
      tip: 'The easy F. From C, fingers 3 and 2 move one string toward the floor, finger 1 stays.' },
    E5: { f: '022xxx', fg: '023xxx', bass: 6, alt: 5, name: 'E power chord', fam: 'Power',
      tip: 'Same fingers as E minor. Strum only strings 6, 5 and 4.' },
    G5: { f: '355xxx', fg: '134xxx', bass: 6, alt: 5, name: 'G power chord', fam: 'Power',
      tip: 'The movable shape: finger 1 on string 6, fingers 3 and 4 two frets higher on strings 5 and 4.' },
    A5: { f: 'x022xx', fg: 'x023xx', bass: 5, alt: 4, name: 'A power chord', fam: 'Power',
      tip: 'Like E5, one string toward the floor. Skip string 6.' },
    B5: { f: 'x244xx', fg: 'x134xx', bass: 5, alt: 4, name: 'B power chord', fam: 'Power',
      tip: 'The movable shape on strings 5, 4, 3: finger 1 on fret 2, fingers 3 and 4 on fret 4.' },
  };
  Object.assign(BT.CHORDS, {
    Cmaj7: { f: 'x32000', fg: 'x32000', bass: 5, alt: 4, name: 'C major 7', fam: 'Song chords',
      tip: 'C major without finger 1: strings 2 and 1 ring open. Soft and dreamy.' },
    A7sus4: { f: 'x02033', fg: 'x01034', bass: 5, alt: 4, name: 'A7 sus4', fam: 'Song chords',
      tip: 'Anchor family: fingers 3 and 4 stay on fret 3, finger 1 goes to string 4, fret 2. Skip string 6.' },
    E7: { f: '020100', fg: '020100', bass: 6, alt: 4, name: 'E7', fam: 'Song chords',
      tip: 'E major with finger 3 lifted: string 4 rings open. Bluesy, pulls toward A minor.' },
  });
  BT.CHORD_ORDER = ['Em', 'Asus2', 'D', 'Em7', 'G', 'Cadd9', 'Dsus4', 'Am', 'E', 'C', 'Dm', 'Fmaj7', 'E5', 'G5', 'A5', 'B5', 'Cmaj7', 'A7sus4', 'E7'];
  /* Chord quality for ear training and theory: notes as semitones above the root. */
  BT.QUALITY = { major: [0, 4, 7], minor: [0, 3, 7] };
  BT.fretOf = function (chord, s) {
    const c = BT.CHORDS[chord] || BT.CHORDS.N;
    const ch = c.f[6 - s];
    return ch === 'x' ? -1 : parseInt(ch, 10);
  };
  BT.fingerOf = (chord, s) => { const c = BT.CHORDS[chord]; const ch = c ? c.fg[6 - s] : 'x'; return ch === 'x' ? -1 : parseInt(ch, 10); };
  BT.chordStrings = chord => [6, 5, 4, 3, 2, 1].filter(s => BT.fretOf(chord, s) >= 0);
  BT.chordMidis = chord => BT.chordStrings(chord).map(s => BT.openMidi(s) + BT.fretOf(chord, s));
  /* Plain-language placement steps generated from the shape. */
  BT.chordSteps = function (chord) {
    const c = BT.CHORDS[chord];
    if (!c) return [];
    const steps = [];
    const fretted = [6, 5, 4, 3, 2, 1].filter(s => BT.fretOf(chord, s) > 0)
      .sort((a, b) => BT.fingerOf(chord, a) - BT.fingerOf(chord, b));
    for (const s of fretted) steps.push('Finger ' + BT.fingerOf(chord, s) + ' on string ' + s + ', fret ' + BT.fretOf(chord, s));
    const muted = [6, 5, 4, 3, 2, 1].filter(s => BT.fretOf(chord, s) < 0);
    const play = BT.chordStrings(chord);
    if (muted.length) steps.push('Strum strings ' + play[0] + ' to ' + play[play.length - 1] + ' only (X = don’t play string ' + muted.join(' and ') + ')');
    else steps.push('Strum all six strings');
    return steps;
  };

  /* Hit kinds: name, glyph, css class for colour, short how-to. */
  BT.KINDS = {
    K: { name: 'Kick', glyph: 'K', cls: 'K', desc: 'Heel of your hand hits the top of the guitar: a deep “boom”.' },
    S: { name: 'Snare slap', glyph: 'S', cls: 'S', desc: 'Flat fingers slap the strings at the end of the neck: a sharp “tak”.' },
    H: { name: 'Tick', glyph: '·', cls: 'H', desc: 'A soft tap with a fingernail on the muted strings. Quiet.' },
    B: { name: 'Thumb slap', glyph: 'B', cls: 'B', desc: 'Side of the thumb slaps the low strings onto the frets.' },
    N: { name: 'Side knock', glyph: 'N', cls: 'N', desc: 'Knuckles knock on the edge of the body near your forearm: a hollow, woody click.' },
    M: { name: 'Palm-mute strum', glyph: 'pm', cls: 'D', desc: 'The edge of your palm rests on the strings at the bridge while you strum: a short, chunky note.' },
    D: { name: 'Down strum', glyph: '↓', cls: 'D', desc: 'Strum from the thick strings toward the thin ones.' },
    U: { name: 'Up strum', glyph: '↑', cls: 'U', desc: 'Strum back up, catching only the thin strings.' },
    X: { name: 'Slap strum', glyph: '✕', cls: 'X', desc: 'Your hand lands flat on the strings: they crack and go silent.' },
    T: { name: 'Thumb bass', glyph: 'T', cls: 'T', desc: 'Thumb plucks the chord’s bass string. The number is the fret.' },
    F: { name: 'Finger pluck', glyph: 'i', cls: 'F', desc: 'i, m, a pluck strings 3, 2, 1. The number is the fret.' },
    HM: { name: 'Harmonic', glyph: '◇', cls: 'M', desc: 'Touch the string lightly right above the fret wire, pluck, lift.' },
    HO: { name: 'Hammer-on', glyph: 'h', cls: 'F', desc: 'Fretting finger slams down: the note sounds without plucking.' },
    PO: { name: 'Pull-off', glyph: 'p', cls: 'F', desc: 'Fretting finger flicks off sideways and plucks the lower note.' },
    TP: { name: 'Tap', glyph: '✦', cls: 'M', desc: 'A strumming-hand finger hammers the fret like a drumstick.' },
  };
  const OPT = new Set(['H', 'HO', 'PO']);
  const FINGER = { 3: 'i', 2: 'm', 1: 'a' };
  BT.glyph = function (h) {
    switch (h.k) {
      case 'P': return h.role === 'thumb' ? { t: 'T', c: 'T' } : { t: FINGER[h.s] || String(h.s), c: 'F' };
      case 'HM': return { t: '◇' + h.f, c: 'M' };
      case 'HO': return { t: 'h' + h.f, c: 'F' };
      case 'PO': return { t: 'p' + h.f, c: 'F' };
      case 'TP': return { t: '✦' + h.f, c: 'M' };
      default: { const k = BT.KINDS[h.k]; return { t: k ? k.glyph : h.k, c: k ? k.cls : '' }; }
    }
  };

  function parseToken(tok, chord, warn) {
    const hits = [];
    if (tok === '.' || tok === '-') return hits;
    for (let part of tok.split('+')) {
      let acc = false;
      if (part.endsWith('!')) { acc = true; part = part.slice(0, -1); }
      let m;
      if (/^[KSHBDUXMN]$/.test(part)) hits.push({ k: part, acc });
      else if (part === 'T' || part === 't') {
        const c = BT.CHORDS[chord] || BT.CHORDS.N;
        const s = part === 'T' ? c.bass : c.alt;
        const f = BT.fretOf(chord, s);
        if (f < 0) warn('“' + part + '” on muted string with chord ' + chord);
        else hits.push({ k: 'P', s, f, role: 'thumb', acc });
      } else if (/^[1-6]$/.test(part)) {
        const s = +part, f = BT.fretOf(chord, s);
        if (f < 0) warn('string ' + s + ' is muted in ' + chord);
        else hits.push({ k: 'P', s, f, role: s >= 4 ? 'thumb' : 'finger', acc });
      } else if ((m = /^\*(\d+)$/.exec(part))) {
        for (const s of [4, 3, 2, 1]) hits.push({ k: 'HM', s, f: +m[1], acc });
      } else if ((m = /^([1-6])@(\d+)([*hp^]?)$/.exec(part))) {
        const s = +m[1], f = +m[2], suf = m[3];
        const k = suf === '*' ? 'HM' : suf === 'h' ? 'HO' : suf === 'p' ? 'PO' : suf === '^' ? 'TP' : 'P';
        hits.push({ k, s, f, role: s >= 4 ? 'thumb' : 'finger', acc });
      } else warn('unknown token “' + part + '”');
    }
    return hits;
  }

  function parseBars(spec, warn) {
    const out = [];
    for (const tok of String(spec).trim().split(/\s+/)) {
      if (!tok || tok === '|') continue;
      const m = /^([^:]+):([^*]+)(?:\*(\d+))?$/.exec(tok);
      if (!m) { warn('bad bar “' + tok + '”'); continue; }
      const chords = m[1].split(',');
      for (const c of chords) if (!BT.CHORDS[c]) warn('unknown chord ' + c);
      for (let i = 0; i < (m[3] ? +m[3] : 1); i++) out.push({ chords, pat: m[2] });
    }
    return out;
  }

  BT.countLabel = function (step, grid) {
    const beat = Math.floor(step / grid) + 1, sub = step % grid;
    if (sub === 0) return String(beat);
    if (grid === 2) return '&';
    if (grid === 4) return ['', 'e', '&', 'a'][sub];
    if (grid === 3) return ['', 'trip', 'let'][sub];
    return '';
  };

  /* Compile an exercise/song definition into timed events. */
  BT.compile = function (ex) {
    const name = ex.title || ex.id || 'exercise';
    const warn = msg => console.warn('[BoomTak] ' + name + ': ' + msg);
    const beats = ex.beats || 4, grid = ex.grid || 2, steps = beats * grid;
    const pats = ex.pat || {};
    const bars = parseBars(ex.bars || 'N:A', warn);
    const events = [], barInfo = [];
    const lyr = ex.lyrics || [], secs = ex.sections || {};
    bars.forEach((b, bi) => {
      const src = pats[b.pat];
      if (src == null) warn('missing pattern ' + b.pat);
      const toks = String(src || '').trim().split(/\s+/);
      if (toks.length !== steps) warn('pattern ' + b.pat + ' has ' + toks.length + ' steps, expected ' + steps);
      const start = bi * beats;
      barInfo.push({
        start, pat: b.pat,
        chords: b.chords.map((c, i) => ({ name: c, beat: start + (i * beats) / b.chords.length })),
        lyric: Array.isArray(lyr) ? (lyr[bi] || '') : (lyr[bi] || ''),
        sec: secs[bi] || '',
      });
      toks.forEach((tok, si) => {
        if (si >= steps) return;
        const chord = b.chords[Math.min(b.chords.length - 1, Math.floor((si * b.chords.length) / steps))];
        const hits = parseToken(tok, chord, warn);
        if (!hits.length) return;
        let beat = start + si / grid;
        if (ex.swing && si % 2 === 1 && (grid === 2 || grid === 4)) beat += grid === 2 ? ex.swing : ex.swing / 2;
        events.push({
          beat, bar: bi, step: si, chord, hits,
          label: BT.countLabel(si, grid),
          opt: hits.every(h => OPT.has(h.k)),
          lane: hits.some(h => h.k === 'K') ? 'K' : hits.some(h => h.k === 'S') ? 'S' : 'x',
        });
      });
    });
    const total = bars.length * beats;
    const twoPad = events.some(e => e.lane === 'K') && events.some(e => e.lane === 'S') &&
      events.every(e => e.opt || e.hits.every(h => h.k === 'K' || h.k === 'S' || h.k === 'H'));
    return Object.assign({}, ex, { beats, grid, steps, events, bars: barInfo, total, twoPad, tuning: ex.tuning || 'std',
      accents: ex.accents || [0], hasLyrics: barInfo.some(b => b.lyric) });
  };

  BT.chordAt = function (c, beat) {
    const bi = BT.clamp(Math.floor(beat / c.beats), 0, c.bars.length - 1);
    const bar = c.bars[bi];
    let name = bar.chords[0].name;
    for (const ch of bar.chords) if (beat >= ch.beat - 1e-6) name = ch.name;
    return name;
  };
  BT.nextChordAfter = function (c, beat, loopLen, r0) {
    const cur = BT.chordAt(c, beat);
    const end = (r0 || 0) + (loopLen || c.total);
    for (let b = Math.floor(beat / c.beats); b < c.bars.length; b++) {
      for (const ch of c.bars[b].chords) if (ch.beat > beat + 1e-6 && ch.beat < end && ch.name !== cur) return { name: ch.name, beat: ch.beat };
    }
    return null;
  };
  BT.chordsUsed = c => Array.from(new Set(c.bars.flatMap(b => b.chords.map(x => x.name)))).filter(n => n !== 'N');

  /* Shorthands for writing lessons. */
  BT.ex = function (pattern, chords, bpm, more) {
    const list = Array.isArray(chords) ? chords : [chords || 'N'];
    return Object.assign({ pat: { A: pattern }, bars: list.map(c => c + ':A').join(' '), bpm: bpm || 70, loop: true }, more || {});
  };
})();
