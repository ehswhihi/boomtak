/* BoomTak – microphone: tuner pitch (YIN) and hit detection for "Listen" checking.
   Inside the Claude app the microphone is blocked; everything here then reports "blocked"
   and the rest of the app falls back to reference tones and tapping. */
(function () {
  'use strict';
  const BT = window.BT;
  const M = (BT.mic = {});
  let stream = null, src = null, analyser = null, proc = null, sink = null;
  let tbuf = null, ds = null, dbuf = null;
  const listeners = new Set();
  M.state = 'idle'; // idle | on | blocked | unsupported
  M.gateDb = -Infinity;

  M.supported = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false;
  M.active = () => !!stream;

  M.start = async function () {
    if (stream) return true;
    if (!M.supported()) { M.state = 'unsupported'; return false; }
    const ctx = BT.audio.ensure();
    if (!ctx) { M.state = 'unsupported'; return false; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      M.state = 'blocked';
      M.error = (e && (e.name || e.message)) || 'blocked';
      return false;
    }
    src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;
    src.connect(analyser);
    setupDetector(ctx);
    M.state = 'on';
    return true;
  };
  M.stop = function () {
    if (!stream) return;
    try { stream.getTracks().forEach(t => t.stop()); } catch (e) { /* ignore */ }
    for (const n of [src, analyser, proc, sink]) { try { n && n.disconnect(); } catch (e) { /* ignore */ } }
    if (proc) proc.onaudioprocess = null;
    stream = src = analyser = proc = sink = null;
    M.state = 'idle';
  };
  M.onOnset = function (cb) { listeners.add(cb); return () => listeners.delete(cb); };

  /* Hit detector: energy rise in the full band and in a high-emphasis band, with an adaptive floor. */
  function setupDetector(ctx) {
    const bs = 1024, sr = ctx.sampleRate, hop = 256;
    proc = ctx.createScriptProcessor(bs, 1, 1);
    sink = ctx.createGain();
    sink.gain.value = 0;
    src.connect(proc);
    proc.connect(sink);
    sink.connect(ctx.destination);
    let t0 = null, n = 0;
    const st = { hpX: 0, hpY: 0, dPrev: 0, floor: -60, histE: [], histH: [], last: -1 };
    proc.onaudioprocess = e => {
      const x = e.inputBuffer.getChannelData(0);
      const expect = ctx.currentTime - bs / sr;
      if (t0 === null || Math.abs(t0 + n / sr - expect) > 0.12) { t0 = expect; n = 0; }
      for (let i = 0; i + hop <= x.length; i += hop) {
        let eF = 0, eH = 0;
        for (let j = i; j < i + hop; j++) {
          const v = x[j];
          const hp = 0.992 * (st.hpY + v - st.hpX);
          st.hpX = v; st.hpY = hp;
          eF += hp * hp;
          const d = v - st.dPrev;
          st.dPrev = v;
          eH += d * d;
        }
        const E = 10 * Math.log10(eF / hop + 1e-12), H = 10 * Math.log10(eH / hop + 1e-12);
        st.floor = E < st.floor ? E : st.floor + (E - st.floor) * 0.002;
        const minE = st.histE.length ? Math.min(...st.histE) : E;
        const minH = st.histH.length ? Math.min(...st.histH) : H;
        const rise = Math.max(E - minE, H - minH);
        const t = t0 + (n + i) / sr;
        const thr = 13 - 8 * BT.local.micSens; // 5..13 dB
        if (rise > thr && E > st.floor + 12 && E > M.gateDb && t - st.last > 0.075) {
          st.last = t;
          for (const cb of listeners) { try { cb(t, E); } catch (err) { console.warn(err); } }
        }
        st.histE.push(E); st.histH.push(H);
        if (st.histE.length > 5) { st.histE.shift(); st.histH.shift(); }
      }
      n += x.length;
    };
  }

  /* Pitch for the tuner. Returns { f, conf, rms } or null without a usable signal. */
  M.pitch = function () {
    if (!analyser) return null;
    const ctx = BT.audio.ctx();
    const N = analyser.fftSize;
    if (!tbuf || tbuf.length !== N) { tbuf = new Float32Array(N); ds = new Float32Array(N >> 1); }
    if (analyser.getFloatTimeDomainData) analyser.getFloatTimeDomainData(tbuf);
    else { // older Safari: bytes only
      const b = new Uint8Array(N);
      analyser.getByteTimeDomainData(b);
      for (let i = 0; i < N; i++) tbuf[i] = (b[i] - 128) / 128;
    }
    let rms = 0;
    for (let i = 0; i < N; i++) rms += tbuf[i] * tbuf[i];
    rms = Math.sqrt(rms / N);
    if (rms < 0.006 * (1.6 - BT.local.micSens)) return { f: 0, conf: 0, rms };
    for (let i = 0; i < ds.length; i++) ds[i] = 0.5 * (tbuf[2 * i] + tbuf[2 * i + 1]);
    const r = yin(ds, ctx.sampleRate / 2);
    return r ? { f: r.f, conf: r.conf, rms } : { f: 0, conf: 0, rms };
  };
  function yin(x, sr) {
    const tauMax = Math.min(Math.floor(sr / 65), (x.length >> 1) - 2), tauMin = Math.max(2, Math.floor(sr / 1100));
    const W = x.length - tauMax;
    if (!dbuf || dbuf.length < tauMax + 2) dbuf = new Float32Array(tauMax + 2);
    const d = dbuf;
    d[0] = 1;
    for (let tau = 1; tau <= tauMax; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const q = x[i] - x[i + tau]; s += q * q; }
      d[tau] = s;
    }
    let run = 0;
    for (let tau = 1; tau <= tauMax; tau++) { run += d[tau]; d[tau] = run ? (d[tau] * tau) / run : 1; }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) {
      if (d[t] < 0.12) { while (t + 1 <= tauMax && d[t + 1] < d[t]) t++; tau = t; break; }
    }
    if (tau < 0) {
      let best = 1, bi = -1;
      for (let t = tauMin; t <= tauMax; t++) if (d[t] < best) { best = d[t]; bi = t; }
      if (best > 0.28) return null;
      tau = bi;
    }
    const a = d[tau - 1], b = d[tau], c = tau + 1 <= tauMax ? d[tau + 1] : d[tau];
    const den = a + c - 2 * b;
    const shift = den ? (a - c) / (2 * den) : 0;
    return { f: sr / (tau + BT.clamp(shift, -1, 1)), conf: 1 - b };
  }
})();
