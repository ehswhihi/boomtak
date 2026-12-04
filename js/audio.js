/* BoomTak – sound: plucked-string synth (Karplus-Strong), guitar-body percussion,
   metronome clicks and a look-ahead transport that keeps music and pictures in time. */
(function () {
  'use strict';
  const BT = window.BT;
  const A = (BT.audio = {});
  let ctx = null, master, strBus, percBus, clickBus, noiseBuf;
  const voices = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  const cache = new Map();
  let TUN = 'std', CAPO = 0; // tuning and capo used while scheduling the current hit
  const om = s => BT.openMidi(s, TUN) + CAPO;

  A.ctx = () => ctx;
  A.ensure = function () {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
      buildGraph();
    }
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) { /* needs a tap */ } }
    return ctx;
  };

  function buildGraph() {
    master = ctx.createGain();
    master.gain.value = BT.local.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.16;
    const lo = biquad('lowshelf', 140, 0.7, 3), body = biquad('peaking', 220, 1.1, 2.5), hi = biquad('highshelf', 4500, 0.7, -4);
    strBus = ctx.createGain();
    strBus.connect(lo); lo.connect(body); body.connect(hi); hi.connect(comp);
    percBus = ctx.createGain();
    percBus.connect(comp);
    const verb = ctx.createConvolver();
    verb.buffer = makeIR(1.5, 3.2);
    const send = ctx.createGain(); send.gain.value = 0.17;
    const psend = ctx.createGain(); psend.gain.value = 0.08;
    hi.connect(send); percBus.connect(psend); psend.connect(verb); send.connect(verb); verb.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    clickBus = ctx.createGain();
    clickBus.gain.value = BT.local.metro;
    clickBus.connect(master);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function biquad(type, f, q, gain) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q; if (gain != null) b.gain.value = gain;
    return b;
  }
  function makeIR(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 200 ? i / 200 : 1);
    }
    return b;
  }
  A.setVolume = v => { BT.local.volume = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); };
  A.setMetro = v => { BT.local.metro = v; if (clickBus) clickBus.gain.setTargetAtTime(v, ctx.currentTime, 0.02); };

  /* ---------- Timing helpers ---------- */
  /* Audio-clock time of the sound that is leaving the speakers right now. */
  A.audibleTime = function () {
    if (!ctx) return 0;
    if (ctx.getOutputTimestamp) {
      const ts = ctx.getOutputTimestamp();
      if (ts && ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
    }
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  };
  /* Audio-clock time (as heard) of a DOM event, from event.timeStamp. */
  A.eventTime = function (stamp) {
    if (!ctx) return 0;
    if (ctx.getOutputTimestamp) {
      const ts = ctx.getOutputTimestamp();
      if (ts && ts.performanceTime > 0) return ts.contextTime + (stamp - ts.performanceTime) / 1000;
    }
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) + (stamp - performance.now()) / 1000;
  };

  /* ---------- Plucked string (Karplus-Strong with fractional-delay tuning) ---------- */
  function ks(midi, bright, sus) {
    bright = Math.round(bright * 10) / 10;
    const key = midi.toFixed(2) + '|' + bright + '|' + (sus ? 1 : 0);
    let buf = cache.get(key);
    if (buf) return buf;
    const sr = ctx.sampleRate, f = BT.mtof(midi, BT.local.a4);
    const P = sr / f;
    let N = Math.floor(P - 0.5), frac = P - 0.5 - N;
    if (frac < 0.15) { N -= 1; frac += 1; }
    const C = (1 - frac) / (1 + frac);
    const dur = sus ? 5 : midi < 52 ? 3.4 : 2.7;
    const len = Math.floor(sr * dur);
    const out = new Float32Array(len), line = new Float32Array(N);
    let lp = 0;
    const a = 0.12 + 0.85 * bright;
    for (let i = 0; i < N; i++) { lp += a * ((Math.random() * 2 - 1) - lp); line[i] = lp; }
    const M = Math.max(1, Math.round(N * 0.17)); // pluck position
    for (let i = N - 1; i >= M; i--) line[i] -= line[i - M];
    let mean = 0;
    for (let i = 0; i < N; i++) mean += line[i];
    mean /= N;
    let mx = 0;
    for (let i = 0; i < N; i++) { line[i] -= mean; mx = Math.max(mx, Math.abs(line[i])); }
    const g = mx > 0 ? 0.9 / mx : 1;
    for (let i = 0; i < N; i++) line[i] *= g;
    const t60 = sus ? 7 : midi < 50 ? 4.4 : midi < 60 ? 3.4 : 2.6;
    const rho = Math.pow(0.001, 1 / (t60 * f));
    let idx = 0, prev = 0, apx = 0, apy = 0;
    for (let i = 0; i < len; i++) {
      const x = line[idx];
      out[i] = x;
      const avg = 0.5 * (x + prev);
      prev = x;
      const y = C * avg + apx - C * apy;
      apx = avg; apy = y;
      line[idx] = y * rho;
      if (++idx === N) idx = 0;
    }
    const fade = Math.min(len, Math.floor(sr * 0.06));
    for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
    buf = ctx.createBuffer(1, len, sr);
    buf.getChannelData(0).set(out);
    cache.set(key, buf);
    if (cache.size > 140) cache.delete(cache.keys().next().value);
    return buf;
  }
  function dstStr(sess) { return (sess && sess.str) || strBus; }
  function dstPerc(sess) { return (sess && sess.perc) || percBus; }
  function holdAt(param, t) {
    if (param.cancelAndHoldAtTime) { try { param.cancelAndHoldAtTime(t); return; } catch (e) { /* fall through */ } }
    param.cancelScheduledValues(t);
  }
  function choke(s, t, tc) {
    for (const v of voices[s]) {
      try { holdAt(v.g.gain, t); v.g.gain.setTargetAtTime(0, t, tc || 0.012); v.stop(t + 0.2); } catch (e) { /* already ended */ }
    }
    voices[s] = [];
  }
  function chokeAll(t, tc) { for (let s = 1; s <= 6; s++) choke(s, t, tc); }
  function register(s, src, g, extra) {
    const v = { g, stop: w => { try { src.stop(w); } catch (e) { /* stopped */ } if (extra) try { extra.stop(w); } catch (e) { /* stopped */ } } };
    voices[s].push(v);
    src.onended = () => { const i = voices[s].indexOf(v); if (i >= 0) voices[s].splice(i, 1); try { g.disconnect(); } catch (e) { /* gone */ } };
  }
  function pluck(t, midi, o) {
    o = o || {};
    const buf = ks(midi, o.bright == null ? 0.6 : o.bright, o.sus);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime((o.vel == null ? 0.8 : o.vel) * 0.5, t);
    src.connect(g);
    g.connect(dstStr(o.sess));
    if (o.s) { choke(o.s, t); register(o.s, src, g); }
    else src.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } };
    if (o.dur) g.gain.setTargetAtTime(0, t + o.dur, 0.01);
    src.start(t);
    return src;
  }
  function noise(t, o) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = biquad(o.type || 'bandpass', o.f || 2000, o.q || 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vel), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(o.dst || percBus);
    src.start(t, Math.random() * 0.9, o.dur + 0.05);
    src.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } };
  }
  function thump(t, f0, f1, dur, vel, dst) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vel), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 2.4);
    o.connect(g); g.connect(dst || percBus);
    o.start(t); o.stop(t + dur * 2.5);
    o.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } };
  }

  /* ---------- Instrument sounds ---------- */
  A.kick = function (t, vel, sess) {
    vel = vel == null ? 1 : vel;
    const dst = dstPerc(sess);
    thump(t, 145, 48, 0.15, 0.95 * vel, dst);
    thump(t, 104, 96, 0.22, 0.3 * vel, dst);
    noise(t, { type: 'lowpass', f: 1100, q: 0.4, dur: 0.028, vel: 0.42 * vel, dst });
  };
  A.snare = function (t, vel, sess) {
    vel = vel == null ? 1 : vel;
    const dst = dstPerc(sess);
    chokeAll(t, 0.008);
    noise(t, { type: 'bandpass', f: 2400, q: 0.55, dur: 0.13, vel: 0.72 * vel, dst });
    noise(t, { type: 'highpass', f: 6500, q: 0.6, dur: 0.05, vel: 0.32 * vel, dst });
    thump(t, 235, 150, 0.06, 0.38 * vel, dst);
    [45, 50, 55].forEach((m, i) => pluck(t + i * 0.002, m, { vel: 0.24 * vel, bright: 1, dur: 0.045, sess }));
  };
  A.tick = function (t, vel, sess) {
    vel = vel == null ? 1 : vel;
    const dst = dstPerc(sess);
    noise(t, { type: 'highpass', f: 7000, q: 0.7, dur: 0.04, vel: 0.3 * vel, dst });
    noise(t, { type: 'bandpass', f: 3200, q: 1, dur: 0.018, vel: 0.12 * vel, dst });
  };
  A.thumbSlap = function (t, chord, vel, sess) {
    vel = vel == null ? 1 : vel;
    const dst = dstPerc(sess);
    for (const s of [6, 5, 4]) choke(s, t, 0.006);
    noise(t, { type: 'bandpass', f: 820, q: 0.9, dur: 0.08, vel: 0.55 * vel, dst });
    noise(t, { type: 'bandpass', f: 3000, q: 0.7, dur: 0.03, vel: 0.22 * vel, dst });
    thump(t, 125, 58, 0.13, 0.7 * vel, dst);
    const c = BT.CHORDS[chord] ? chord : 'Open';
    for (const s of [6, 5]) { const f = BT.fretOf(c, s); if (f >= 0) pluck(t, om(s) + f, { vel: 0.35 * vel, bright: 0.9, dur: 0.06, sess }); }
  };
  A.slap = function (t, chord, vel, sess) {
    vel = vel == null ? 1 : vel;
    const dst = dstPerc(sess);
    chokeAll(t, 0.006);
    noise(t, { type: 'bandpass', f: 1650, q: 0.8, dur: 0.085, vel: 0.66 * vel, dst });
    noise(t, { type: 'highpass', f: 4800, q: 0.6, dur: 0.03, vel: 0.28 * vel, dst });
    thump(t, 165, 75, 0.09, 0.5 * vel, dst);
    const c = BT.CHORDS[chord] && chord !== 'N' ? chord : 'Open';
    BT.chordStrings(c).forEach((s, i) => pluck(t + i * 0.003, om(s) + BT.fretOf(c, s), { vel: 0.2 * vel, bright: 0.9, dur: 0.03, sess }));
  };
  A.strum = function (t, chord, dir, vel, sess) {
    vel = vel == null ? 1 : vel;
    if (!BT.CHORDS[chord] || chord === 'N') { A.slap(t, 'Open', 0.6 * vel, sess); return; }
    let strs = BT.chordStrings(chord);
    if (dir === 'U') strs = strs.filter(s => s <= 4).reverse();
    const gap = dir === 'U' ? 0.009 : 0.013;
    const base = (dir === 'U' ? 0.55 : 0.82) * vel;
    strs.forEach((s, i) => {
      pluck(t + i * gap, om(s) + BT.fretOf(chord, s), {
        s, vel: base * (0.86 + Math.random() * 0.22) * (dir === 'D' && i === 0 ? 1.08 : 1), bright: 0.6, sess,
      });
    });
    noise(t, { type: 'bandpass', f: 2600, q: 0.7, dur: 0.03, vel: 0.07 * vel, dst: dstPerc(sess) });
  };
  const HRATIO = { 12: 2, 7: 3, 19: 3, 5: 4, 24: 4, 4: 5, 9: 5, 16: 5 };
  A.harmonic = function (t, s, f, vel, sess) {
    vel = vel == null ? 1 : vel;
    const fr = BT.mtof(om(s), BT.local.a4) * (HRATIO[f] || 2);
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    o.frequency.value = fr; o2.frequency.value = fr * 2; g2.gain.value = 0.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.24 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 3.4);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dstStr(sess));
    choke(s, t);
    register(s, o, g, o2);
    o.start(t); o2.start(t); o.stop(t + 3.5); o2.stop(t + 3.5);
  };
  A.note = function (t, s, f, o) {
    o = o || {};
    return pluck(t, om(s) + f, { s, vel: o.vel == null ? 0.8 : o.vel, bright: o.bright == null ? 0.55 : o.bright, sess: o.sess, sus: o.sus });
  };
  A.tone = function (midi, sus) { const c = A.ensure(); if (!c) return; pluck(c.currentTime + 0.02, midi, { vel: 0.9, bright: 0.5, sus }); };
  A.click = function (t, acc, sess, countIn) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = acc ? 1900 : 1350;
    const v = (countIn ? 0.55 : 0.42) * (acc ? 1.25 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g); g.connect((sess && sess.click) || clickBus);
    o.start(t); o.stop(t + 0.06);
    o.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } };
  };
  A.palmMute = function (t, chord, vel, sess) {
    vel = vel == null ? 1 : vel;
    const c = BT.CHORDS[chord] && chord !== 'N' ? chord : 'Open';
    BT.chordStrings(c).filter(s => s >= 3).forEach((s, i) => pluck(t + i * 0.008, om(s) + BT.fretOf(c, s), { s, vel: 0.8 * vel, bright: 0.25, dur: 0.11, sess }));
    thump(t, 115, 80, 0.05, 0.22 * vel, dstPerc(sess));
  };
  A.knock = function (t, vel, sess) {
    vel = vel == null ? 1 : vel;
    const dst = dstPerc(sess);
    thump(t, 520, 380, 0.025, 0.45 * vel, dst);
    noise(t, { type: 'bandpass', f: 1400, q: 3, dur: 0.05, vel: 0.5 * vel, dst });
    noise(t, { type: 'bandpass', f: 650, q: 4, dur: 0.07, vel: 0.35 * vel, dst });
  };
  A.hit = function (t, h, chord, sess, tun, capo) {
    TUN = tun || 'std';
    CAPO = capo || 0;
    try { return hit1(t, h, chord, sess); } finally { TUN = 'std'; CAPO = 0; }
  };
  function hit1(t, h, chord, sess) {
    const v = h.acc ? 1.2 : 1;
    switch (h.k) {
      case 'N': return A.knock(t, v, sess);
      case 'M': return A.palmMute(t, chord, v, sess);
      case 'K': return A.kick(t, v, sess);
      case 'S': return A.snare(t, v, sess);
      case 'H': return A.tick(t, v, sess);
      case 'B': return A.thumbSlap(t, chord, v, sess);
      case 'D': return A.strum(t, chord, 'D', v, sess);
      case 'U': return A.strum(t, chord, 'U', v, sess);
      case 'X': return A.slap(t, chord, v, sess);
      case 'P': return pluck(t, om(h.s) + h.f, { s: h.s, vel: (h.role === 'thumb' ? 0.95 : 0.78) * v, bright: h.role === 'thumb' ? 0.4 : 0.6, sess });
      case 'HM': return A.harmonic(t, h.s, h.f, v, sess);
      case 'HO': case 'PO': return pluck(t, om(h.s) + h.f, { s: h.s, vel: 0.55 * v, bright: 0.4, sess });
      case 'TP': return pluck(t, om(h.s) + h.f, { s: h.s, vel: 0.68 * v, bright: 0.5, sess });
    }
  }
  /* Play one event right now (used by previews and buttons). */
  A.playNow = function (hits, chord) {
    const c = A.ensure();
    if (!c) return;
    const t = c.currentTime + 0.03;
    for (const h of hits) A.hit(t, h, chord);
  };
  A.strumNow = function (chord, capo) { const c = A.ensure(); if (!c) return; CAPO = capo || 0; try { A.strum(c.currentTime + 0.03, chord, 'D', 1); } finally { CAPO = 0; } };
  A.prewarm = function (comp) {
    if (!ctx) return;
    TUN = comp.tuning || 'std';
    CAPO = comp.capo || 0;
    const seen = new Set();
    const add = (m, b) => { const k = m + '|' + b; if (!seen.has(k)) { seen.add(k); ks(m, b); } };
    for (const name of BT.chordsUsed(comp)) for (const s of BT.chordStrings(name)) add(om(s) + BT.fretOf(name, s), 0.6);
    for (const e of comp.events) for (const h of e.hits) if (h.k === 'P') add(om(h.s) + h.f, h.role === 'thumb' ? 0.4 : 0.6);
    TUN = 'std';
    CAPO = 0;
  };
  /* Play a list of MIDI notes one after another (theory demos). */
  A.arp = function (midis, gap, sus) {
    const c = A.ensure();
    if (!c) return;
    midis.forEach((m, i) => pluck(c.currentTime + 0.04 + i * (gap || 0.45), m, { vel: 0.85, bright: 0.55, sus }));
  };
  /* Play several MIDI notes together as a soft chord. */
  A.chordNotes = function (midis) {
    const c = A.ensure();
    if (!c) return;
    midis.forEach((m, i) => pluck(c.currentTime + 0.04 + i * 0.015, m, { vel: 0.7, bright: 0.55 }));
  };
  A.newSession = function () {
    const s = { str: ctx.createGain(), perc: ctx.createGain(), click: ctx.createGain() };
    s.str.connect(strBus); s.perc.connect(percBus); s.click.connect(clickBus);
    return s;
  };
  A.endSession = function (s) {
    if (!s || !ctx) return;
    const t = ctx.currentTime;
    for (const g of [s.str, s.perc, s.click]) { holdAt(g.gain, t); g.gain.setTargetAtTime(0, t, 0.02); }
    chokeAll(t + 0.05, 0.05);
    setTimeout(() => { for (const g of [s.str, s.perc, s.click]) { try { g.disconnect(); } catch (e) { /* gone */ } } }, 600);
  };
  A.silence = function () { if (ctx) chokeAll(ctx.currentTime, 0.03); };

  /* ---------- Transport: look-ahead scheduler ----------
     Positions are in beats. B = 0 is the start of the playing range; the count-in is negative. */
  class Transport {
    constructor(cb) { this.cb = cb || {}; this.playing = false; this.timer = 0; this.sess = null; }
    load(c, o) {
      this.c = c;
      this.loop = !!o.loop;
      this.bpm = o.bpm;
      this.click = o.click !== false;
      this.guide = o.guide !== false;
      this.countIn = o.countIn == null ? 1 : o.countIn;
      this.setRange(o.range);
    }
    setRange(r) {
      this.r0 = r ? r[0] : 0;
      this.len = r ? r[1] - r[0] : this.c.total;
      this.evs = this.c.events.filter(e => e.beat >= this.r0 - 1e-6 && e.beat < this.r0 + this.len - 1e-6);
    }
    get spb() { return 60 / this.bpm; }
    start() {
      const c = A.ensure();
      if (!c) return false;
      A.prewarm(this.c);
      this.sess = A.newSession();
      this.ci = Math.round(this.countIn * this.c.beats);
      this.t0 = c.currentTime + 0.15 + this.ci * this.spb;
      this.schedB = -this.ci;
      this.playing = true;
      this.done = false;
      this.tick();
      this.timer = setInterval(() => this.tick(), 25);
      return true;
    }
    stop() {
      if (!this.playing) return;
      this.playing = false;
      clearInterval(this.timer);
      A.endSession(this.sess);
      this.sess = null;
    }
    timeOf(B) { return this.t0 + B * this.spb; }
    posAt(t) { return (t - this.t0) / this.spb; }
    pos() { return this.posAt(A.audibleTime()); }
    setBpm(bpm) {
      if (this.playing && ctx) {
        const now = ctx.currentTime, B = this.posAt(now);
        this.bpm = bpm;
        this.t0 = now - B * this.spb;
      } else this.bpm = bpm;
    }
    tick() {
      if (!this.playing) return;
      const to = this.posAt(ctx.currentTime + 0.14), from = this.schedB;
      if (to <= from) return;
      const beats = this.c.beats;
      for (let n = Math.ceil(from - 1e-9); n < to; n++) {
        if (!this.loop && n >= this.len) break;
        if (n < 0 || this.click) {
          const inBar = (((n + this.r0) % beats) + beats) % beats;
          A.click(this.timeOf(n), this.c.accents.includes(inBar), this.sess, n < 0);
        }
      }
      if (to > 0 && this.evs.length) {
        const lo = Math.max(0, from);
        const k0 = Math.floor(lo / this.len), k1 = this.loop ? Math.floor((to - 1e-9) / this.len) : 0;
        for (let k = k0; k <= k1; k++) {
          for (const e of this.evs) {
            const B = k * this.len + (e.beat - this.r0);
            if (B >= lo - 1e-9 && B < to - 1e-9) {
              const t = this.timeOf(B);
              if (this.guide) for (const h of e.hits) A.hit(t, h, e.chord, this.sess, this.c.tuning, this.c.capo);
              if (this.cb.onSched) this.cb.onSched(e, B, t);
            }
          }
        }
      }
      this.schedB = to;
      if (!this.loop && to >= this.len + 1 && !this.done) {
        this.done = true;
        const wait = (this.timeOf(this.len + 1) - ctx.currentTime) * 1000 + 700;
        setTimeout(() => { if (this.playing) { this.stop(); if (this.cb.onEnd) this.cb.onEnd(); } }, Math.max(0, wait));
      }
    }
  }
  BT.Transport = Transport;
})();
