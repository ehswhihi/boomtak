/* BoomTak – the play-along player: scrolling note highway, groove grid, animated guitar,
   tempo/loop/metronome controls and timing checks by tapping or (PC file version) listening. */
(function () {
  'use strict';
  const BT = window.BT, h = BT.h;

  /* Theme colours for the canvas, re-read when the theme changes. */
  let COL = null;
  function colors() {
    if (COL) return COL;
    const cs = getComputedStyle(document.documentElement);
    const g = n => cs.getPropertyValue('--' + n).trim() || '#888';
    COL = {};
    for (const n of ['bg', 'panel', 'panel-2', 'line', 'ink', 'ink-2', 'ink-3', 'pearl', 'kick', 'snare', 'tick', 'strum', 'slap', 'thumb', 'finger', 'harm', 'knock', 'ok', 'meh', 'bad']) COL[n] = g(n);
    return COL;
  }
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { COL = null; }); } catch (e) { /* old browser */ }
  new MutationObserver(() => { COL = null; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const GRADE = {
    perfect: { w: 1, label: 'Perfect', col: 'ok' },
    good: { w: 0.8, label: 'Good', col: 'ok' },
    ok: { w: 0.5, label: 'OK', col: 'meh' },
    wrong: { w: 0.3, label: 'Wrong pad', col: 'meh' },
    miss: { w: 0, label: 'Miss', col: 'bad' },
  };
  const PERC = new Set(['K', 'S', 'H', 'B', 'N']);

  /* ---------- Highway canvas ---------- */
  class Highway {
    constructor(canvas, p) { this.cv = canvas; this.p = p; this.g = canvas.getContext('2d'); this.resize(); }
    resize() {
      const r = this.cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = Math.max(40, r.width); this.H = Math.max(60, r.height);
      this.cv.width = Math.round(this.w * dpr); this.cv.height = Math.round(this.H * dpr);
      this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.topH = this.p.drumOnly ? 8 : 26;
      this.cntH = 22;
      const avail = this.H - this.topH - this.cntH - 4;
      if (this.p.drumOnly) { this.unit = avail; this.drumY = this.topH + avail / 2; this.drumH = avail; }
      else { this.unit = avail / 7.3; this.drumH = this.unit * 1.3; this.drumY = this.topH + this.drumH / 2; }
      this.strTop = this.topH + this.drumH;
      this.hitX = Math.max(64, this.w * 0.2);
      this.ppb = BT.clamp(this.w / 6.2, 64, 160) * (BT.state.set.hw || 1);
    }
    sy(st) { return this.strTop + (st - 0.5) * this.unit; }
    draw(B) {
      const g = this.g, p = this.p, C = colors(), W = this.w, H = this.H, u = this.unit;
      g.clearRect(0, 0, W, H);
      g.fillStyle = C.panel; g.fillRect(0, 0, W, H);
      g.fillStyle = C['panel-2']; g.fillRect(0, this.topH, W, this.drumH);
      if (!p.drumOnly) {
        for (let st = 1; st <= 6; st++) {
          g.strokeStyle = C['ink-3']; g.globalAlpha = 0.55; g.lineWidth = 0.8 + (st - 1) * 0.32;
          g.beginPath(); g.moveTo(0, this.sy(st)); g.lineTo(W, this.sy(st)); g.stroke();
        }
        g.globalAlpha = 1;
      }
      const len = p.len, r0 = p.r0, comp = p.c, beats = comp.beats, grid = comp.grid;
      const Bmin = B - this.hitX / this.ppb - 0.6, Bmax = B + (W - this.hitX) / this.ppb + 0.6;
      const X = b => this.hitX + (b - B) * this.ppb;
      const ks = [];
      if (p.loop) for (let k = Math.max(0, Math.floor(Bmin / len)); k <= Math.floor(Bmax / len); k++) ks.push(k);
      else ks.push(0);
      const bottom = H - this.cntH;
      g.textAlign = 'center';
      for (const k of ks) {
        const n = Math.round(len * grid);
        for (let j = 0; j <= n; j++) {
          const b = j / grid, ab = k * len + b;
          if (ab < Bmin || ab > Bmax || (j === n && (p.loop || k > 0))) continue;
          if (!p.loop && b > len) continue;
          const x = X(ab), songBeat = r0 + b;
          const inBar = Math.round(((songBeat % beats) + beats) % beats * grid);
          const isBar = inBar === 0, isBeat = inBar % grid === 0;
          g.strokeStyle = isBar ? C['ink-2'] : C.line; g.lineWidth = isBar ? 2 : 1;
          if (isBar || isBeat) { g.beginPath(); g.moveTo(x, this.topH); g.lineTo(x, bottom); g.stroke(); }
          if (j < n) {
            g.fillStyle = isBeat ? C['ink-2'] : C['ink-3'];
            g.font = (isBeat ? '700 ' : '600 ') + '12px "JetBrains Mono", ui-monospace, Consolas, monospace';
            g.fillText(BT.countLabel(inBar, grid), x, H - 7);
          }
        }
        if (!p.drumOnly) {
          g.textAlign = 'left';
          g.font = '800 15px Archivo, system-ui, sans-serif';
          for (const bar of comp.bars) {
            if (bar.start < r0 - 1e-6 || bar.start >= r0 + len - 1e-6) continue;
            let prev = null;
            for (const ch of bar.chords) {
              const ab = k * len + (ch.beat - r0);
              if (ab < Bmin - 3 || ab > Bmax || ch.name === 'N') continue;
              if (ch.name === prev && ch !== bar.chords[0]) continue;
              prev = ch.name;
              g.fillStyle = C.ink; g.fillText(ch.name, X(ab) + 4, this.topH - 8);
            }
          }
          g.textAlign = 'center';
        }
      }
      for (const k of ks) {
        for (let i = 0; i < p.evs.length; i++) {
          const e = p.evs[i], ab = k * len + (e.beat - r0);
          if (ab < Bmin || ab > Bmax) continue;
          const x = X(ab), res = p.judged.get(k + ':' + i);
          g.globalAlpha = ab < B - 0.03 && !res ? 0.4 : 1;
          for (const hh of e.hits) this.hit(hh, e, x, C);
          g.globalAlpha = 1;
          if (res && res.grade !== 'skip') this.judge(res, e, x, C);
        }
      }
      g.globalAlpha = 0.16; g.fillStyle = C.pearl; g.fillRect(this.hitX - 12, this.topH, 24, bottom - this.topH);
      g.globalAlpha = 1; g.strokeStyle = C.pearl; g.lineWidth = 3;
      g.beginPath(); g.moveTo(this.hitX, this.topH); g.lineTo(this.hitX, bottom); g.stroke();
      // lane labels
      g.fillStyle = C.panel; g.globalAlpha = 0.85; g.fillRect(0, this.topH, 26, bottom - this.topH); g.globalAlpha = 1;
      g.font = '700 11px Archivo, system-ui, sans-serif'; g.fillStyle = C['ink-2']; g.textAlign = 'center';
      if (!p.drumOnly) {
        for (let st = 1; st <= 6; st++) g.fillText(st + BT.STRING_NAMES[st], 13, this.sy(st) + 4);
        g.fillText('drum', 13, this.drumY + 4);
      }
    }
    center(e) {
      if (e.hits.some(x => PERC.has(x.k)) || this.p.drumOnly) return this.drumY;
      const ys = [];
      for (const x of e.hits) {
        if (x.s) ys.push(this.sy(x.s));
        else BT.chordStrings(e.chord !== 'N' ? e.chord : 'Open').forEach(s2 => ys.push(this.sy(s2)));
      }
      return ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : this.drumY;
    }
    hit(x0, e, x, C) {
      const g = this.g, u = this.unit;
      const font = sz => '800 ' + Math.round(sz) + 'px Archivo, system-ui, sans-serif';
      const label = (t, y, sz, col) => { g.fillStyle = col || '#fff'; g.font = font(sz); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); g.textBaseline = 'alphabetic'; };
      const R = this.p.drumOnly ? Math.min(u * 0.3, this.ppb * 0.4, 24) : Math.min(u * 0.46, this.ppb * 0.4);
      switch (x0.k) {
        case 'K':
          g.fillStyle = C.kick; g.beginPath(); g.arc(x, this.drumY, R, 0, Math.PI * 2); g.fill();
          label('K', this.drumY, R * 1.05); break;
        case 'S':
          g.fillStyle = C.snare; g.beginPath();
          g.moveTo(x, this.drumY - R * 1.1); g.lineTo(x + R * 1.1, this.drumY); g.lineTo(x, this.drumY + R * 1.1); g.lineTo(x - R * 1.1, this.drumY); g.closePath(); g.fill();
          label('S', this.drumY, R * 0.95, '#2b1a00'); break;
        case 'H':
          g.fillStyle = C.tick; g.beginPath(); g.arc(x, this.drumY, R * 0.42, 0, Math.PI * 2); g.fill(); break;
      }
      if (x0.acc && PERC.has(x0.k)) {
        g.strokeStyle = C.ink; g.lineWidth = 2.5;
        g.beginPath(); g.arc(x, this.drumY, R * 1.28, 0, Math.PI * 2); g.stroke();
      }
      switch (x0.k) {
        case 'B':
          g.fillStyle = C.thumb; g.beginPath(); g.arc(x, this.drumY, R, 0, Math.PI * 2); g.fill();
          label('B', this.drumY, R); break;
        case 'N':
          g.fillStyle = C.knock; roundRect(g, x - R * 0.9, this.drumY - R * 0.9, R * 1.8, R * 1.8, R * 0.35); g.fill();
          label('N', this.drumY, R); break;
        case 'M': {
          let strs = BT.chordStrings(e.chord !== 'N' ? e.chord : 'Open').filter(s2 => s2 >= 3);
          if (!strs.length) strs = [6, 5, 4];
          const top = this.sy(Math.min(...strs)) - u * 0.38, bot = this.sy(Math.max(...strs)) + u * 0.38;
          const bw = Math.max(12, u * 0.62);
          g.fillStyle = C.strum; const ga = g.globalAlpha; g.globalAlpha = ga * 0.6;
          roundRect(g, x - bw / 2, top, bw, bot - top, 5); g.fill(); g.globalAlpha = ga;
          label('pm', (top + bot) / 2, Math.max(10, u * 0.42));
          break;
        }
        case 'D': case 'U': case 'X': {
          let strs = BT.chordStrings(e.chord !== 'N' ? e.chord : 'Open');
          if (x0.k === 'U') strs = strs.filter(s2 => s2 <= 4);
          const top = this.sy(Math.min(...strs)) - u * 0.38, bot = this.sy(Math.max(...strs)) + u * 0.38;
          const bw = Math.max(12, u * 0.62);
          g.fillStyle = x0.k === 'X' ? C.slap : C.strum;
          if (x0.k === 'U') g.globalAlpha *= 0.85;
          roundRect(g, x - bw / 2, top, bw, bot - top, bw / 2); g.fill();
          g.globalAlpha = g.globalAlpha > 0.5 ? 1 : g.globalAlpha;
          label(x0.k === 'D' ? '↓' : x0.k === 'U' ? '↑' : '✕', (top + bot) / 2, Math.max(13, u * 0.62));
          break;
        }
        case 'P': case 'HO': case 'PO': case 'TP': {
          const y = this.sy(x0.s), gw = Math.max(20, u * 0.9), gh = Math.max(16, u * 0.78);
          const col = x0.k === 'TP' ? C.harm : x0.role === 'thumb' ? C.thumb : C.finger;
          g.fillStyle = col; roundRect(g, x - gw / 2, y - gh / 2, gw, gh, 6); g.fill();
          label(String(x0.f), y, Math.max(11, u * 0.56));
          if (x0.k !== 'P') { g.fillStyle = col; g.font = font(11); g.textAlign = 'center'; g.fillText(x0.k === 'HO' ? 'h' : x0.k === 'PO' ? 'p' : 'tap', x, y - gh / 2 - 3); }
          break;
        }
        case 'HM': {
          const y = this.sy(x0.s), r = Math.max(10, u * 0.5);
          g.fillStyle = C.harm; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill();
          label(String(x0.f), y, Math.max(10, u * 0.42));
          break;
        }
      }
    }
    judge(res, e, x, C) {
      const g = this.g, y = this.center(e), info = GRADE[res.grade];
      if (!info) return;
      g.strokeStyle = C[info.col]; g.lineWidth = 3;
      g.beginPath(); g.arc(x, y, Math.max(14, (this.p.drumOnly ? Math.min(this.unit * 0.3, this.ppb * 0.4, 24) : this.unit * 0.5) + 6), 0, Math.PI * 2); g.stroke();
    }
  }
  function roundRect(g, x, y, w, hgt, r) {
    r = Math.min(r, w / 2, hgt / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hgt, r); g.arcTo(x + w, y + hgt, x, y + hgt, r);
    g.arcTo(x, y + hgt, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  /* ---------- Groove grid (one bar of the pattern) ---------- */
  function gridFor(c, bar) {
    const cells = [];
    const cols = c.steps;
    const grid = h('div', { class: 'ggrid', style: 'grid-template-columns:repeat(' + cols + ',minmax(' + (cols > 8 ? 30 : 34) + 'px,1fr))' });
    for (let st = 0; st < cols; st++) {
      const e = c.events.find(x => x.bar === bar && x.step === st);
      const hits = h('div', { class: 'hits' });
      if (e) {
        const seen = new Set();
        for (const hh of e.hits) {
          const gl = BT.glyph(hh);
          if (hh.k === 'HM') { if (seen.has('HM')) continue; seen.add('HM'); }
          hits.appendChild(h('span', { class: 'g small ' + gl.c }, gl.t));
        }
      }
      const cell = h('div', { class: 'gcell' + (st % c.grid === 0 ? ' beat' : '') }, h('span', { class: 'cnt' }, BT.countLabel(st, c.grid)), hits);
      cells.push(cell);
      grid.appendChild(cell);
    }
    return { el: h('div', { class: 'grid-wrap' }, grid), cells };
  }
  BT.gridFor = gridFor;

  /* ---------- Player ---------- */
  const live = new Set();
  BT.livePlayers = live;
  BT.stopAllPlayers = () => { for (const p of Array.from(live)) p.destroy(); };

  class Player {
    constructor(host, ex, o) {
      this.o = o = o || {};
      this.ex = ex;
      this.c = BT.compile(ex);
      this.full = !!o.full;
      this.key = o.key || ex.id || null;
      this.bpm = BT.clamp(Math.round(o.bpm || ex.bpm || 70), ex.min || 30, ex.max || 220);
      this.loop = o.loop != null ? o.loop : ex.loop !== false;
      this.click = o.click != null ? o.click : true;
      this.guide = true;
      this.check = o.check === 'tap' ? 'tap' : 'off';
      this.goalMet = !!o.goalMet;
      this.speedUp = false;
      this.range = null;
      this.judged = new Map();
      this.extras = [];
      this.drumOnly = this.c.events.length > 0 && this.c.events.every(e => e.hits.every(x => PERC.has(x.k)));
      this.tp = new BT.Transport({ onEnd: () => this.finish() });
      this.applyRange();
      this.build(host);
      live.add(this);
    }
    applyRange() {
      const r = this.range;
      this.r0 = r ? r[0] : 0;
      this.len = r ? r[1] - r[0] : this.c.total;
      this.evs = this.c.events.filter(e => e.beat >= this.r0 - 1e-6 && e.beat < this.r0 + this.len - 1e-6);
    }
    build(host) {
      const o = this.o, c = this.c;
      const root = (this.root = h('div', { class: 'player' + (this.full ? ' full' : '') }));
      if (this.full) {
        root.appendChild(h('div', { class: 'pl-top' },
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close player', onclick: () => this.close() }, BT.icon('close')),
          h('div', { class: 'grow' }, h('div', { class: 'pl-title' }, o.title || c.title || 'Play along'), o.sub ? h('div', { class: 'pl-sub' }, o.sub) : null),
          (this.scoreChip = h('span', { class: 'pill teal', hidden: true }))));
      }
      const stage = (this.stage = h('div', { class: 'pl-stage' }));
      const hasChords = c.events.some(e => e.chord !== 'N');
      if (hasChords && o.highway !== false) {
        this.chordSlot = h('div', { class: 'pl-chord' });
        this.nextEl = h('div', { class: 'pl-next' });
        this.barEl = h('div', { class: 'pl-barpos' });
        stage.appendChild(h('div', { class: 'pl-chordrow' }, this.chordSlot, this.nextEl, this.barEl));
      } else if (this.full) stage.appendChild(this.barEl = h('div', { class: 'pl-barpos', style: 'margin:0' }));
      if (o.highway !== false) {
        this.cv = h('canvas', { 'aria-label': 'Note highway: notes move to the line, play when they reach it' });
        this.countEl = h('div', { class: 'pl-count', hidden: true });
        this.judgeEl = h('div', { class: 'pl-judge' });
        this.hwBox = h('div', { class: 'pl-hw' }, this.cv, this.countEl, this.judgeEl);
        if (!this.full && this.drumOnly) this.hwBox.style.height = 'clamp(150px, 30vw, 190px)';
        BT.onPress(this.hwBox, e => { if (this.check === 'tap') { e.preventDefault(); this.tapInput(e, null); } });
        stage.appendChild(this.hwBox);
      } else {
        this.countEl = h('div', { class: 'pl-count', hidden: true, style: 'position:static;font-size:56px;min-height:0' });
      }
      if (c.hasLyrics) stage.appendChild((this.lyricEl = h('div', { class: 'pl-lyric' })));
      const lower = h('div', { class: 'pl-lower' + (o.guitar !== false ? ' two' : '') });
      this.gridSlot = h('div');
      lower.appendChild(this.gridSlot);
      if (o.guitar !== false) {
        this.gtr = BT.draw.guitar({ crop: o.bigGuitar ? 'full' : 'body', zones: true, labels: !!o.bigGuitar });
        if (BT.draw.preloadChords) BT.draw.preloadChords(BT.chordsUsed(c));
        const gbox = h('div', { class: 'pl-gtr' }, this.gtr.el);
        if (o.bigGuitar) lower.insertBefore(gbox, this.gridSlot); else lower.appendChild(gbox);
      }
      if (o.highway === false) stage.appendChild(this.countEl);
      stage.appendChild(lower);
      root.appendChild(stage);
      this.renderGrid(0);
      this.updateChord(0, true);

      // pads for tap checking
      this.pads = h('div', { class: 'pl-pads' + (c.twoPad ? ' two' : ''), hidden: true });
      const mkPad = (lane, title, key) => {
        const p = h('div', { class: 'pad ' + (lane || ''), role: 'button', tabindex: '0' }, h('div', null, title, h('small', null, key)));
        BT.onPress(p, e => { e.preventDefault(); this.tapInput(e, lane); p.classList.add('flash'); setTimeout(() => p.classList.remove('flash'), 90); });
        return p;
      };
      if (c.twoPad) { this.pads.appendChild(mkPad('K', 'Kick', 'key F')); this.pads.appendChild(mkPad('S', 'Snare', 'key J')); }
      else this.pads.appendChild(mkPad(null, 'Tap on every note', 'or press Space'));

      // controls
      const ctrl = h('div', { class: 'pl-ctrl' });
      this.bpmEl = h('b', null, String(this.bpm));
      this.pctEl = h('span', null, 'BPM');
      this.playBtn = h('button', { class: 'btn primary big pl-play', type: 'button', onclick: () => this.toggle() });
      ctrl.appendChild(h('div', { class: 'pl-row' },
        h('div', { class: 'pl-tempo' },
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Slower', onclick: () => this.setBpm(this.bpm - 5) }, BT.icon('minus')),
          h('div', { class: 'pl-bpm' }, this.bpmEl, this.pctEl),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Faster', onclick: () => this.setBpm(this.bpm + 5) }, BT.icon('plus'))),
        this.playBtn));
      this.range_ = h('input', { type: 'range', class: 'tempo-range', min: String(this.ex.min || 40), max: String(this.ex.max || 160), value: String(this.bpm), 'aria-label': 'Tempo' });
      this.range_.addEventListener('input', () => this.setBpm(+this.range_.value, true));
      ctrl.appendChild(this.range_);
      const chips = h('div', { class: 'chips' });
      const chip = (label, icon, get, set, title) => {
        const b = h('button', { class: 'chip', type: 'button', title: title || label }, BT.icon(icon), label);
        const sync = () => b.classList.toggle('on', !!get());
        b.addEventListener('click', () => { set(!get()); sync(); });
        sync();
        chips.appendChild(b);
        return b;
      };
      chip('Loop', 'loop', () => this.loop, v => { this.loop = v; if (this.tp.playing) this.restart(); });
      if (this.full && this.gtr) chip('Guitar', 'guitar', () => this.root.classList.contains('show-gtr'), v => this.root.classList.toggle('show-gtr', v), 'Show the animated guitar').classList.add('gtr-chip');
      chip('Click', 'practice', () => this.click, v => { this.click = v; this.tp.click = v; }, 'Metronome click');
      this.guideChip = chip('Guide sound', 'volume', () => this.guide, v => { this.guide = v; this.tp.guide = v; }, 'Hear the part played for you');
      if (o.scoring !== false) {
        chip('Speed trainer', 'up', () => this.speedUp, v => { this.speedUp = v; if (v) BT.toast('Speed trainer: +5 BPM after each clean loop'); });
        const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Check my timing' });
        const modes = [['off', 'No check'], ['tap', 'Tap'], ['listen', 'Listen']];
        this.segBtns = modes.map(([m, l]) => {
          const b = h('button', { type: 'button', onclick: () => this.setCheck(m) }, l);
          seg.appendChild(b);
          return [m, b];
        });
        chips.appendChild(seg);
      }
      if (o.sections !== false && c.bars.some(b => b.sec)) {
        const sel = h('select', { class: 'sel', 'aria-label': 'Practise a part' }, h('option', { value: '' }, 'Whole song'));
        const secs = [];
        c.bars.forEach((b, i) => { if (b.sec) secs.push([i, b.sec]); });
        secs.forEach(([i, name], j) => {
          const end = j + 1 < secs.length ? secs[j + 1][0] : c.bars.length;
          sel.appendChild(h('option', { value: i + ':' + end }, name + ' (bars ' + (i + 1) + '–' + end + ')'));
        });
        sel.addEventListener('change', () => {
          const v = sel.value;
          this.range = v ? v.split(':').map(n => +n * c.beats) : null;
          if (v) this.loop = true;
          this.applyRange(); this.renderGrid(Math.floor(this.r0 / c.beats)); this.updateChord(this.r0, true);
          chips.querySelector('.chip').classList.toggle('on', this.loop);
          if (this.tp.playing) this.restart(); else this.drawIdle();
        });
        chips.appendChild(sel);
      }
      ctrl.appendChild(chips);
      this.noteEl = h('div', { class: 'pl-note', hidden: true });
      ctrl.appendChild(this.noteEl);
      this.goalEl = o.goal ? h('div', { class: 'pl-goal' }) : null;
      if (this.goalEl) ctrl.appendChild(this.goalEl);
      this.resultEl = h('div', { class: 'pl-result', hidden: true });
      ctrl.appendChild(this.resultEl);
      root.appendChild(this.pads);
      root.appendChild(ctrl);
      this.syncCheck();
      this.syncPlay();
      this.syncGoal();
      if (this.full) {
        document.body.appendChild(root);
        document.body.style.overflow = 'hidden';
        this.onKey = e => { if (e.key === 'Escape') this.close(); };
        document.addEventListener('keydown', this.onKey);
      } else if (host) host.appendChild(root);
      this.keyH = e => this.keyInput(e);
      document.addEventListener('keydown', this.keyH);
      if (this.cv) {
        this.hw = new Highway(this.cv, this);
        const onResize = () => { this.hw.resize(); if (!this.tp.playing) this.drawIdle(); };
        if (window.ResizeObserver) { this.ro = new ResizeObserver(onResize); this.ro.observe(this.hwBox); }
        else { window.addEventListener('resize', onResize); this.ro = { disconnect: () => window.removeEventListener('resize', onResize) }; setTimeout(onResize, 50); }
        this.drawIdle();
      }
      this.onVis = () => { if (document.hidden && this.tp.playing) this.stop(); };
      document.addEventListener('visibilitychange', this.onVis);
    }
    syncPlay() {
      BT.clear(this.playBtn);
      const on = this.tp.playing;
      this.playBtn.append(BT.icon(on ? 'stop' : 'play'), on ? 'Stop' : 'Play');
    }
    syncCheck() {
      if (!this.segBtns) return;
      for (const [m, b] of this.segBtns) b.classList.toggle('on', m === this.check);
      this.pads.hidden = this.check !== 'tap';
      let note = '';
      if (this.check === 'tap') note = this.c.twoPad ? 'Tap the Kick pad (F) and the Snare pad (J) in time. Your score appears after each loop.' : 'Tap the pad (or Space) on every note. This trains your timing.';
      if (this.check === 'listen') note = 'Listening: play on your guitar. ' + (this.guide ? 'Use headphones, or turn Guide sound off so the microphone only hears you.' : 'Only the click plays, so the microphone hears just you.');
      this.noteEl.textContent = note;
      this.noteEl.hidden = !note;
    }
    syncGoal() {
      if (!this.goalEl) return;
      const g = this.o.goal, met = this.goalMet;
      BT.clear(this.goalEl);
      this.goalEl.className = 'pl-goal' + (met ? ' met' : '');
      this.goalEl.append(met ? 'Goal reached: ' : 'Goal: ', Math.round(g.acc * 100) + '% accuracy at ' + g.bpm + ' BPM' + (met ? '' : ' (with Tap or Listen check)'));
    }
    async setCheck(m) {
      if (m === 'listen') {
        const ok = await BT.mic.start();
        if (!ok) {
          BT.toast(BT.mic.state === 'blocked' ? 'The microphone is blocked. Allow it for this site in your browser settings, or use Tap.' : 'This browser has no microphone access. Use Tap instead.', 4200);
          return;
        }
        if (this.guide) { this.guide = false; this.tp.guide = false; this.guideChip.classList.remove('on'); }
      }
      this.check = m;
      this.syncCheck();
      if (this.tp.playing) this.restart();
    }
    setBpm(v, fromRange) {
      v = BT.clamp(Math.round(v), this.ex.min || 40, this.ex.max || 160);
      this.bpm = v;
      this.tp.setBpm(v);
      this.bpmEl.textContent = String(v);
      const base = this.ex.bpm || v;
      this.pctEl.textContent = v === base ? 'BPM' : 'BPM · ' + Math.round((v / base) * 100) + '%';
      if (!fromRange) this.range_.value = String(v);
    }
    toggle() { if (this.tp.playing) this.stop(); else this.play(); }
    play() {
      for (const p of live) if (p !== this && p.tp.playing) p.stop();
      if (!BT.audio.ensure()) { BT.toast('Sound is not available in this browser.'); return; }
      this.judged.clear(); this.extras = []; this.passIdx = 0; this.lastB = -1e9; this.speedCount = 0;
      this.tp.load(this.c, { bpm: this.bpm, loop: this.loop, click: this.click, guide: this.guide, countIn: BT.state.set.countIn, range: this.range });
      if (!this.tp.start()) return;
      this.resultEl.hidden = true;
      if (this.check === 'listen') this.startListen();
      this.syncPlay();
      this.lock();
      this.lastFrame = performance.now(); this.acc = 0;
      const frame = () => { if (!this.tp.playing) return; this.frame(); this.raf = requestAnimationFrame(frame); };
      this.raf = requestAnimationFrame(frame);
      if (this.o.onPlay) this.o.onPlay();
    }
    restart() { this.stop(); this.play(); }
    stop() {
      this.tp.stop();
      cancelAnimationFrame(this.raf);
      if (this.offOnset) { this.offOnset(); this.offOnset = null; }
      BT.mic.gateDb = -Infinity;
      this.flushTime();
      this.unlock();
      this.syncPlay();
      if (this.countEl) this.countEl.hidden = true;
      this.drawIdle();
    }
    finish() { this.evaluate(0, true); this.syncPlay(); this.flushTime(); this.unlock(); this.drawIdle(); }
    flushTime() { if (this.acc > 0.5) { BT.track(this.acc); this.acc = 0; } }
    async lock() { try { if (navigator.wakeLock) this.wl = await navigator.wakeLock.request('screen'); } catch (e) { this.wl = null; } }
    unlock() { try { if (this.wl) this.wl.release(); } catch (e) { /* ignore */ } this.wl = null; }
    startListen() {
      const ci = this.tp.ci;
      let maxBleed = -Infinity;
      this.offOnset = BT.mic.onOnset((t, db) => {
        const off = BT.local.micOff != null ? BT.local.micOff : ((BT.audio.ctx().outputLatency || BT.audio.ctx().baseLatency || 0.02) + 0.03);
        const B = this.tp.posAt(t - off);
        if (B < -0.4) { maxBleed = Math.max(maxBleed, db); return; }
        this.input(t - off, null);
      });
      setTimeout(() => { if (maxBleed > -Infinity) BT.mic.gateDb = maxBleed + 4; }, Math.max(0, (this.tp.timeOf(-0.4) - BT.audio.ctx().currentTime) * 1000));
      void ci;
    }
    keyInput(e) {
      if (e.repeat || !this.tp.playing || this.check !== 'tap') return;
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      let lane = null;
      if (k === 'f') lane = 'K'; else if (k === 'j') lane = 'S'; else if (k !== ' ' && k !== 'k' && k !== 'd') return;
      e.preventDefault();
      this.tapInput(e, this.c.twoPad ? lane : null);
    }
    tapInput(e, lane) {
      if (!this.tp.playing) return;
      this.input(BT.audio.eventTime(e.timeStamp) - (BT.local.tapOff || 0), lane);
    }
    input(t, lane) {
      const B = this.tp.posAt(t);
      if (B < -0.45) return;
      const win = 0.16;
      let best = null, bestScore = Infinity;
      const k0 = this.loop ? Math.floor(B / this.len) : 0;
      for (const k of this.loop ? [k0 - 1, k0, k0 + 1] : [0]) {
        if (k < 0) continue;
        for (let i = 0; i < this.evs.length; i++) {
          const key = k + ':' + i;
          if (this.judged.has(key)) continue;
          const e = this.evs[i];
          const dt = t - this.tp.timeOf(k * this.len + (e.beat - this.r0));
          if (Math.abs(dt) > win) continue;
          const sc = Math.abs(dt) + (lane && this.c.twoPad && e.lane !== 'x' && e.lane !== lane ? 0.06 : 0);
          if (sc < bestScore) { bestScore = sc; best = { key, k, i, dt }; }
        }
      }
      if (!best) { this.extras.push(t); this.flashJudge('Extra', 'ink-3'); return; }
      const e = this.evs[best.i], a = Math.abs(best.dt);
      let grade = a <= 0.045 ? 'perfect' : a <= 0.09 ? 'good' : 'ok';
      if (lane && this.c.twoPad && e.lane !== 'x' && e.lane !== lane) grade = 'wrong';
      this.judged.set(best.key, { grade, dt: best.dt, k: best.k });
      const lab = grade === 'ok' ? (best.dt < 0 ? 'Early' : 'Late') : GRADE[grade].label;
      this.flashJudge(lab, GRADE[grade].col);
    }
    flashJudge(text, col) {
      if (!this.judgeEl) return;
      this.judgeEl.textContent = text;
      this.judgeEl.style.background = 'var(--' + col + ')';
      if (this.judgeEl.animate) this.judgeEl.animate([{ opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 0, transform: 'translate(-50%,-10px)' }], { duration: 650, easing: 'ease-out' });
    }
    frame() {
      const now = performance.now();
      this.acc += Math.min(0.25, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      if (this.acc > 15) this.flushTime();
      const B = this.tp.pos();
      // count-in
      if (this.countEl) {
        if (B < 0) { this.countEl.hidden = false; this.countEl.textContent = String(Math.floor(B + this.tp.ci) + 1); }
        else this.countEl.hidden = true;
      }
      // events crossing the line -> guitar + grid
      if (B >= 0) {
        const from = Math.max(this.lastB, -0.001);
        const ks = this.loop ? [Math.floor(from / this.len), Math.floor(B / this.len)] : [0];
        const seen = new Set();
        for (const k of ks) {
          if (seen.has(k)) continue;
          seen.add(k);
          for (const e of this.evs) {
            const ab = k * this.len + (e.beat - this.r0);
            if (ab > from && ab <= B) {
              if (this.gtr) for (const hh of e.hits) this.gtr.flash(hh, e.chord);
              this.lightStep(e.bar, e.step);
            }
          }
        }
        const songBeat = this.r0 + (this.loop ? ((B % this.len) + this.len) % this.len : Math.min(B, this.len - 0.001));
        this.updateChord(songBeat);
      }
      this.lastB = B;
      // misses and pass results
      if (this.check !== 'off') {
        const tNow = BT.audio.audibleTime();
        const kc = this.loop ? Math.max(0, Math.floor(B / this.len)) : 0;
        for (const k of this.loop ? [kc - 1, kc] : [0]) {
          if (k < 0) continue;
          this.evs.forEach((e, i) => {
            const key = k + ':' + i;
            if (this.judged.has(key)) return;
            if (this.tp.timeOf(k * this.len + (e.beat - this.r0)) + 0.17 < tNow) this.judged.set(key, { grade: e.opt ? 'skip' : 'miss', k });
          });
        }
        if (this.loop && tNow > this.tp.timeOf((this.passIdx + 1) * this.len) + 0.25) { this.evaluate(this.passIdx); this.passIdx++; }
      } else if (this.loop && B >= (this.passIdx + 1) * this.len) {
        this.passIdx++;
        if (this.o.onPass) this.o.onPass({ acc: null, bpm: this.bpm });
        if (this.speedUp && this.passIdx % 2 === 0) this.bump();
      }
      if (this.hw) this.hw.draw(B);
    }
    evaluate(k, final) {
      if (this.check === 'off') {
        if (final && this.o.song && this.key) {
          const s0 = BT.state.songs[this.key] || {};
          BT.state.songs[this.key] = Object.assign({}, s0, { plays: (s0.plays || 0) + 1, at: Date.now() });
          BT.save();
        }
        if (final && this.o.onPass) this.o.onPass({ acc: null, bpm: this.bpm });
        return;
      }
      let sum = 0, n = 0, dts = [];
      this.evs.forEach((e, i) => {
        const r = this.judged.get(k + ':' + i);
        if (!r) { if (!e.opt) n++; return; }
        if (r.grade === 'skip') return;
        n++;
        sum += GRADE[r.grade].w;
        if (r.dt != null) dts.push(r.dt);
      });
      if (!n) return;
      const t0 = this.tp.timeOf(k * this.len) - 0.17, t1 = this.tp.timeOf((k + 1) * this.len) - 0.17;
      const extra = this.extras.filter(t => t >= t0 && t < t1).length;
      if (!dts.length && !extra) {
        BT.clear(this.resultEl).append(h('span', { class: 'muted' }, this.check === 'listen' ? 'No hits heard in that loop. Play louder or raise the microphone sensitivity in Me.' : 'No taps in that loop. Tap the pad (or press Space) with every note.'));
        this.resultEl.hidden = false;
        return;
      }
      const acc = BT.clamp(sum / n - extra * 0.05, 0, 1);
      const mean = dts.length ? dts.reduce((a, b) => a + b, 0) / dts.length : 0;
      this.showResult(acc, mean, extra);
      this.record(acc);
      if (this.loop && this.speedUp && acc >= 0.9) this.bump();
      if (this.o.onPass) this.o.onPass({ acc, bpm: this.bpm, mode: this.check });
    }
    bump() {
      const max = this.ex.max || 160;
      if (this.bpm >= max) return;
      this.setBpm(this.bpm + 5);
      BT.toast('Speed trainer: ' + this.bpm + ' BPM');
    }
    record(acc) {
      const st = BT.state, key = this.key;
      if (!key) return;
      const bag = this.o.song ? st.songs : st.best;
      const old = bag[key];
      const better = !old || acc > (old.acc || 0) + 0.001 || (Math.abs(acc - (old.acc || 0)) < 0.001 && this.bpm > (old.bpm || 0));
      const at = Date.now();
      if (this.o.song) bag[key] = Object.assign({}, old || {}, better ? { acc, bpm: this.bpm } : {}, { plays: ((old && old.plays) || 0) + 1, at });
      else if (better) bag[key] = { acc, bpm: this.bpm, at };
      const g = this.o.goal;
      if (g && acc >= g.acc && this.bpm >= g.bpm && !this.goalMet) { this.goalMet = true; this.syncGoal(); BT.toast('Goal reached!'); if (this.o.onGoal) this.o.onGoal(); }
      BT.save();
    }
    showResult(acc, mean, extra) {
      const el = this.resultEl;
      BT.clear(el);
      el.hidden = false;
      const pct = Math.round(acc * 100);
      const stars = acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : acc >= 0.5 ? 1 : 0;
      const ms = Math.round(mean * 1000);
      const tend = Math.abs(ms) < 18 ? 'Your timing is centred. ' : ms < 0 ? 'You are a bit early (' + -ms + ' ms): relax and wait for the click. ' : 'You are a bit late (' + ms + ' ms): listen ahead. ';
      el.append(h('span', { class: 'acc' }, pct + '%'), BT.stars(stars), h('span', { class: 'muted' }, tend + (extra ? extra + ' extra hit' + (extra > 1 ? 's' : '') + '. ' : '') + (acc >= 0.9 ? 'Clean! Try +5 BPM.' : acc >= 0.7 ? 'Good. Loop it again.' : 'Slow down 10 BPM and loop it.')));
      if (this.scoreChip) { this.scoreChip.hidden = false; this.scoreChip.textContent = pct + '%'; }
    }
    lightStep(bar, step) {
      if (bar !== this.gridBar) this.renderGrid(bar);
      if (!this.gridCells) return;
      if (this.lit) this.lit.classList.remove('now');
      this.lit = this.gridCells[step];
      if (this.lit) this.lit.classList.add('now');
    }
    renderGrid(bar) {
      const c = this.c;
      const b = c.bars[bar];
      if (!b) return;
      const sig = b.pat + '|' + b.chords.join(',');
      this.gridBar = bar;
      if (sig === this.gridSig) return;
      this.gridSig = sig;
      const g = gridFor(c, bar);
      this.gridCells = g.cells;
      this.lit = null;
      BT.clear(this.gridSlot).appendChild(g.el);
    }
    updateChord(beat, force) {
      const c = this.c;
      const name = BT.chordAt(c, beat);
      const bar = Math.floor(beat / c.beats);
      if (this.barEl && (force || bar !== this.shownBar)) {
        this.shownBar = bar;
        this.barEl.textContent = 'Bar ' + (bar + 1) + ' of ' + c.bars.length;
        if (this.lyricEl) this.showLyric(bar);
      }
      if (!force && name === this.curChord) return;
      this.curChord = name;
      if (this.gtr) this.gtr.setChord(name);
      if (!this.chordSlot) return;
      BT.clear(this.chordSlot);
      if (name !== 'N') this.chordSlot.append(BT.draw.chord(name, { names: false }), h('span', { class: 'pl-chordname' }, name));
      else this.chordSlot.append(h('span', { class: 'pl-chordname' }, 'Muted'));
      const nx = BT.nextChordAfter(c, beat, this.len, this.r0);
      BT.clear(this.nextEl);
      if (nx) this.nextEl.append('Next: ', h('b', null, nx.name));
    }
    showLyric(bar) {
      const c = this.c;
      let cur = -1;
      for (let i = bar; i >= 0; i--) if (c.bars[i].lyric) { cur = i; break; }
      let nxt = -1;
      for (let i = bar + 1; i < c.bars.length; i++) if (c.bars[i].lyric) { nxt = i; break; }
      BT.clear(this.lyricEl);
      this.lyricEl.append(cur >= 0 ? c.bars[cur].lyric : '', nxt >= 0 ? h('small', null, c.bars[nxt].lyric) : '');
    }
    drawIdle() {
      if (!this.hw) return;
      const B = this.tp.playing ? this.tp.pos() : -(BT.state.set.countIn * this.c.beats) * 0.25;
      this.hw.draw(B);
    }
    close() {
      this.destroy();
      if (this.o.onClose) this.o.onClose();
    }
    destroy() {
      if (this.tp.playing) this.stop();
      live.delete(this);
      document.removeEventListener('keydown', this.keyH);
      document.removeEventListener('visibilitychange', this.onVis);
      if (this.onKey) document.removeEventListener('keydown', this.onKey);
      if (this.ro) this.ro.disconnect();
      if (this.full) { this.root.remove(); document.body.style.overflow = ''; }
    }
  }
  BT.Player = Player;
  BT.openPlayer = function (ex, o) { return new Player(null, ex, Object.assign({ full: true }, o || {})); };
})();
