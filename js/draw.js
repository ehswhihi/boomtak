/* BoomTak – drawings: the guitar (player's view, with hit zones), chord boxes,
   hands, posture, a fretboard map and TAB. All SVG, all built in code. */
(function () {
  'use strict';
  const BT = window.BT, s = BT.s;
  const D = (BT.draw = {});

  /* ---------- Guitar geometry (viewBox 1000 x 420, neck to the left = right-handed player's view) ---------- */
  const G = { W: 1000, H: 420, cy: 210, nut: 120, saddle: 880, scale: 760 };
  G.fretX = n => G.nut + G.scale * (1 - Math.pow(2, -n / 12));
  G.sp = x => 12 + (4 * (x - G.nut)) / (G.saddle - G.nut);
  G.strY = (str, x) => G.cy + (6 - str - 2.5) * G.sp(x);
  G.halfNeck = x => G.sp(x) * 2.5 + 8;
  D.G = G;
  const BODY = [[525, 0], [527, 46], [536, 88], [553, 113], [582, 126], [618, 128], [655, 120], [690, 108], [714, 106],
    [742, 117], [786, 146], [836, 166], [880, 172], [926, 163], [962, 136], [984, 96], [994, 48], [996, 0]];
  const WIDTH = { 6: 3.4, 5: 3, 4: 2.6, 3: 2.2, 2: 1.6, 1: 1.3 };
  const STRCOL = s2 => (s2 >= 3 ? '#b8893a' : '#9aa0a6');

  function f1(v) { return Math.round(v * 10) / 10; }
  function catmull(pts, closed) {
    const n = pts.length;
    let d = 'M' + f1(pts[0][0]) + ',' + f1(pts[0][1]);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], p1 = pts[i], p2 = pts[(i + 1) % n];
      const p3 = pts[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += 'C' + [c1x, c1y, c2x, c2y, p2[0], p2[1]].map(f1).join(',');
    }
    return d + (closed ? 'Z' : '');
  }
  let gid = 0;

  /* Build the guitar's static parts into group g. mx mirrors x for left-handed players. */
  function guitarParts(g, mx, uid, simple) {
    const cy = G.cy;
    const top = BODY.map(([x, hw]) => [mx(x), cy - hw]);
    const bot = BODY.slice(1, -1).reverse().map(([x, hw]) => [mx(x), cy + hw]);
    const bodyD = catmull(top.concat(bot), true);
    const defs = s('defs', null,
      s('radialGradient', { id: 'sb' + uid, cx: mx(800) / G.W, cy: 0.5, r: 0.55, fx: mx(790) / G.W, fy: 0.5 },
        s('stop', { offset: '0', 'stop-color': '#f6dca6' }),
        s('stop', { offset: '0.55', 'stop-color': '#e9be72' }),
        s('stop', { offset: '0.82', 'stop-color': '#b8702f' }),
        s('stop', { offset: '1', 'stop-color': '#5a2a12' })),
      s('linearGradient', { id: 'fb' + uid, x1: 0, y1: 0, x2: 0, y2: 1 },
        s('stop', { offset: '0', 'stop-color': '#3b1d12' }),
        s('stop', { offset: '0.5', 'stop-color': '#4e2818' }),
        s('stop', { offset: '1', 'stop-color': '#3b1d12' })));
    g.appendChild(defs);
    g.appendChild(s('path', { d: bodyD, fill: 'url(#sb' + uid + ')', stroke: '#2a140b', 'stroke-width': 7 }));
    g.appendChild(s('path', { d: bodyD, fill: 'none', stroke: '#f4e6c8', 'stroke-width': 2.5, opacity: 0.9 }));
    // rosette + soundhole
    g.appendChild(s('circle', { cx: mx(700), cy, r: 67, fill: 'none', stroke: '#6b3a1c', 'stroke-width': 3 }));
    g.appendChild(s('circle', { cx: mx(700), cy, r: 61, fill: 'none', stroke: '#2a140b', 'stroke-width': 5 }));
    g.appendChild(s('circle', { cx: mx(700), cy, r: 52, fill: '#1a0c06' }));
    if (!simple) {
      const pg = [[712, 264], [762, 266], [806, 290], [800, 322], [786, 344], [744, 340], [720, 318], [705, 292]].map(([x, y]) => [mx(x), y]);
      g.appendChild(s('path', { d: catmull(pg, true), fill: '#3a1a0e', opacity: 0.85 }));
    }
    // bridge
    g.appendChild(s('rect', { x: Math.min(mx(855), mx(910)), y: cy - 62, width: 55, height: 124, rx: 12, fill: '#2b140a' }));
    g.appendChild(s('line', { x1: mx(880), y1: cy - 47, x2: mx(880), y2: cy + 47, stroke: '#efe4cc', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    for (let st = 1; st <= 6; st++) g.appendChild(s('circle', { cx: mx(897), cy: G.strY(st, 897), r: 4, fill: '#efe4cc' }));
    // headstock
    const hs = [[120, cy - 38], [106, cy - 58], [92, cy - 67], [30, cy - 72], [15, cy - 56], [14, cy + 56], [30, cy + 72], [92, cy + 67], [106, cy + 58], [120, cy + 38]];
    g.appendChild(s('path', { d: 'M' + hs.map(([x, y]) => f1(mx(x)) + ',' + y).join(' L') + 'Z', fill: '#3b1d12', stroke: '#1c0c05', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    const pegX = [92, 66, 40];
    pegX.forEach(x => {
      g.appendChild(s('rect', { x: mx(x) - 8, y: cy - 98, width: 16, height: 26, rx: 5, fill: '#d6d0c4', stroke: '#7d776d', 'stroke-width': 1.5 }));
      g.appendChild(s('rect', { x: mx(x) - 8, y: cy + 72, width: 16, height: 26, rx: 5, fill: '#d6d0c4', stroke: '#7d776d', 'stroke-width': 1.5 }));
      g.appendChild(s('circle', { cx: mx(x), cy: cy - 50, r: 5, fill: '#cfc8bb' }));
      g.appendChild(s('circle', { cx: mx(x), cy: cy + 50, r: 5, fill: '#cfc8bb' }));
    });
    // fretboard
    const fbEnd = 642;
    g.appendChild(s('path', {
      d: 'M' + mx(G.nut) + ',' + (cy - G.halfNeck(G.nut)) + ' L' + mx(fbEnd) + ',' + f1(cy - G.halfNeck(fbEnd)) +
        ' L' + mx(fbEnd) + ',' + f1(cy + G.halfNeck(fbEnd)) + ' L' + mx(G.nut) + ',' + (cy + G.halfNeck(G.nut)) + 'Z',
      fill: 'url(#fb' + uid + ')',
    }));
    for (let n = 1; n <= 20; n++) {
      const x = G.fretX(n), h = G.halfNeck(x) - 1;
      g.appendChild(s('line', { x1: mx(x), y1: f1(cy - h), x2: mx(x), y2: f1(cy + h), stroke: '#c9c2b4', 'stroke-width': n === 12 ? 3 : 2.4 }));
    }
    [3, 5, 7, 9, 15, 17].forEach(n => g.appendChild(s('circle', { cx: f1(mx((G.fretX(n - 1) + G.fretX(n)) / 2)), cy, r: 5.5, fill: '#efe7d6', opacity: 0.85 })));
    [-16, 16].forEach(dy => g.appendChild(s('circle', { cx: f1(mx((G.fretX(11) + G.fretX(12)) / 2)), cy: cy + dy, r: 5.5, fill: '#efe7d6', opacity: 0.85 })));
    g.appendChild(s('rect', { x: Math.min(mx(115), mx(123)), y: cy - 40, width: 8, height: 80, rx: 2, fill: '#efe4cc' }));
  }
  function stringLines(g, mx) {
    const lines = {};
    for (let st = 6; st >= 1; st--) {
      const y1 = G.strY(st, G.nut), y2 = G.strY(st, G.saddle);
      g.appendChild(s('line', { x1: mx(G.nut), y1: y1 + 1.4, x2: mx(G.saddle), y2: y2 + 1.4, stroke: '#000', 'stroke-width': WIDTH[st], opacity: 0.28 }));
      const ln = s('line', { x1: mx(G.nut), y1, x2: mx(G.saddle), y2, stroke: STRCOL(st), 'stroke-width': WIDTH[st], 'stroke-linecap': 'round' });
      g.appendChild(ln);
      lines[st] = ln;
      const post = st >= 4 ? [92, 66, 40][6 - st] : [40, 66, 92][3 - st];
      g.appendChild(s('line', { x1: mx(G.nut), y1, x2: mx(post), y2: G.cy + (st >= 4 ? -50 : 50), stroke: STRCOL(st), 'stroke-width': WIDTH[st] * 0.8, opacity: 0.9 }));
    }
    return lines;
  }

  /* ---------- The interactive guitar ----------
     o.crop: 'full' | 'body'; o.zones: show hit zones; o.labels: zone names; o.anatomy: part hotspots */
  D.guitar = function (o) {
    o = o || {};
    const lefty = o.lefty == null ? BT.isLefty() : o.lefty;
    const mx = x => (lefty ? G.W - x : x);
    const uid = ++gid;
    const vb = o.crop === 'body' ? (lefty ? '0 22 560 376' : '440 22 560 376')
      : o.crop === 'neck' ? (lefty ? '590 118 400 184' : '10 118 400 184') : '0 0 1000 420';
    const svg = s('svg', { viewBox: vb, class: 'gtr pic', role: 'img', 'aria-label': o.alt || 'Acoustic guitar seen from the player’s seat' });
    const base = s('g');
    guitarParts(base, mx, uid, false);
    svg.appendChild(base);
    const cy = G.cy;

    // zones (under the strings)
    const zg = s('g', { class: 'zones' });
    const zones = {};
    const baseOf = id => (o.zones && 'KSHR'.includes(id) ? 0.32 : 0);
    const zone = (id, el, col) => { el.setAttribute('class', 'zone'); el.setAttribute('style', 'fill:var(--' + col + ')'); el.setAttribute('opacity', baseOf(id)); zg.appendChild(el); zones[id] = el; return el; };
    const sY = x => [G.strY(6, x) - 12, G.strY(1, x) + 12];
    zone('N', s('ellipse', { cx: mx(905), cy: 50, rx: 46, ry: 16 }), 'knock');
    { const [a, b] = sY(880); zone('P', s('rect', { x: Math.min(mx(850), mx(906)), y: a, width: 56, height: b - a, rx: 12 }), 'strum'); }
    zone('K', s('ellipse', { cx: mx(805), cy: 112, rx: 54, ry: 31 }), 'kick');
    { const [a, b] = sY(606); zone('S', s('rect', { x: Math.min(mx(570), mx(642)), y: a, width: 72, height: b - a, rx: 14 }), 'snare'); }
    { zone('H', s('rect', { x: Math.min(mx(678), mx(722)), y: G.strY(3, 700) - 9, width: 44, height: G.strY(1, 700) - G.strY(3, 700) + 18, rx: 10 }), 'tick'); }
    { const [a, b] = sY(770); zone('R', s('rect', { x: Math.min(mx(738), mx(802)), y: a, width: 64, height: b - a, rx: 14 }), 'strum'); }
    svg.appendChild(zg);

    const sg = s('g');
    const lines = stringLines(sg, mx);
    svg.appendChild(sg);
    const fing = s('g');
    svg.appendChild(fing);
    const fx = s('g');
    svg.appendChild(fx);

    if (o.zones && o.labels !== false) {
      const lab = (t, x, y, col) => fx.appendChild(s('text', { x: mx(x), y, 'text-anchor': 'middle', class: 'zlabel', style: 'fill:var(--' + col + ');stroke:#24170f', text: t }));
      lab('Kick', 805, 70, 'kick');
      lab('Snare', 600, 300, 'snare');
      lab('Tick', 700, 300, 'tick');
      lab('Strum', 800, 300, 'strum');
    }
    if (o.extraLabels) {
      const lab2 = (t, x, y, col) => fx.appendChild(s('text', { x: mx(x), y, 'text-anchor': 'middle', class: 'zlabel', style: 'fill:var(--' + col + ');stroke:#24170f', text: t }));
      if (o.extraLabels.includes('N')) lab2('Knock', 905, 28, 'knock');
      if (o.extraLabels.includes('P')) lab2('Palm', 878, 300, 'strum');
    }

    function pulse(el, peak, base0, dur) {
      if (!el || !el.animate) return;
      el.animate([{ opacity: peak }, { opacity: base0 }], { duration: dur || 320, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
    function ring(x, y, col, size) {
      const c = s('circle', { cx: x, cy: y, r: size || 34, fill: 'none', 'stroke-width': 6, style: 'stroke:var(--' + col + ');transform-box:fill-box;transform-origin:center' });
      fx.appendChild(c);
      const a = c.animate ? c.animate([{ transform: 'scale(.35)', opacity: 0.95 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 430, easing: 'ease-out' }) : null;
      if (a) a.onfinish = () => c.remove(); else setTimeout(() => c.remove(), 450);
    }
    function vib(st, col) {
      const ln = lines[st];
      if (!ln || !ln.animate) return;
      ln.animate([{ strokeWidth: WIDTH[st] * 2.6, stroke: col || '#fff3cf' }, { strokeWidth: WIDTH[st], stroke: STRCOL(st) }], { duration: 650, easing: 'ease-out' });
    }
    function sweep(dir, col) {
      const top = G.strY(6, 770) - 6, bot = G.strY(1, 770) + 6;
      const r = s('rect', { x: Math.min(mx(742), mx(798)), y: dir === 'U' ? bot - 10 : top, width: 56, height: 10, rx: 5, style: 'fill:var(--' + col + ')' });
      fx.appendChild(r);
      const dy = (bot - top - 10) * (dir === 'U' ? -1 : 1);
      const a = r.animate ? r.animate([{ transform: 'translateY(0)', opacity: 0.95 }, { transform: 'translateY(' + dy + 'px)', opacity: 0.2 }], { duration: 150, easing: 'ease-in' }) : null;
      if (a) a.onfinish = () => r.remove(); else setTimeout(() => r.remove(), 160);
    }
    const api = {
      el: svg,
      flash(h, chord) {
        const base0 = () => baseOf(h.k === 'M' ? 'P' : h.k === 'D' || h.k === 'U' || h.k === 'X' ? 'R' : h.k);
        switch (h.k) {
          case 'N': pulse(zones.N, 0.95, base0()); ring(mx(905), 50, 'knock', 30); break;
          case 'M': pulse(zones.P, 0.85, base0(), 200); BT.chordStrings(chord && chord !== 'N' ? chord : 'Open').filter(x => x >= 3).forEach(x => vib(x, '#b9c6e8')); break;
          case 'K': pulse(zones.K, 0.95, base0()); ring(mx(805), 112, 'kick', 40); break;
          case 'S': pulse(zones.S, 0.95, base0()); ring(mx(606), cy, 'snare', 40); for (let i = 1; i <= 6; i++) vib(i, '#ffffff'); break;
          case 'H': pulse(zones.H, 0.9, base0(), 200); break;
          case 'B': pulse(zones.S, 0.7, base0()); ring(mx(640), G.strY(6, 640), 'thumb', 26); vib(6, '#bff5d6'); vib(5, '#bff5d6'); break;
          case 'D': case 'U': {
            pulse(zones.R, 0.6, base0(), 220); sweep(h.k, 'strum');
            let strs = BT.chordStrings(chord && chord !== 'N' ? chord : 'Open');
            if (h.k === 'U') strs = strs.filter(x => x <= 4);
            strs.forEach(x => vib(x));
            break;
          }
          case 'X': pulse(zones.R, 0.95, base0(), 260); sweep('D', 'slap'); ring(mx(770), cy, 'slap', 40); break;
          case 'P': vib(h.s, h.role === 'thumb' ? '#bff5d6' : '#e4d4ff'); ring(mx(790), G.strY(h.s, 790), h.role === 'thumb' ? 'thumb' : 'finger', 14); break;
          case 'HM': case 'TP': {
            const x = mx(G.fretX(h.f));
            ring(x, G.strY(h.s, G.fretX(h.f)), 'harm', 16); vib(h.s, '#c9fbfb'); break;
          }
          case 'HO': case 'PO': ring(mx((G.fretX(Math.max(0, h.f - 1)) + G.fretX(Math.max(1, h.f))) / 2), G.strY(h.s, G.fretX(h.f)), 'finger', 12); vib(h.s); break;
        }
      },
      setChord(name) {
        BT.clear(fing);
        const c = BT.CHORDS[name];
        if (!c || name === 'N') {
          if (name === 'N') fing.appendChild(s('rect', { x: Math.min(mx(150), mx(230)), y: cy - 44, width: 80, height: 88, rx: 16, fill: '#f0d6b0', opacity: 0.55 }));
          return;
        }
        for (let st = 1; st <= 6; st++) {
          const fr = BT.fretOf(name, st), y = G.strY(st, G.nut);
          if (fr < 0) fing.appendChild(s('text', { x: mx(104), y: y + 5, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: '#ff8a7a', text: '×' }));
          else if (fr === 0) fing.appendChild(s('circle', { cx: mx(104), cy: y, r: 4.5, fill: 'none', stroke: '#bff5d6', 'stroke-width': 2 }));
          else {
            const x = G.fretX(fr) - (G.fretX(fr) - G.fretX(fr - 1)) * 0.32, yy = G.strY(st, x);
            fing.appendChild(s('circle', { cx: mx(x), cy: yy, r: 10, fill: '#fff4dc', stroke: '#24170f', 'stroke-width': 1.5 }));
            fing.appendChild(s('text', { x: mx(x), y: yy + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#24170f', text: String(BT.fingerOf(name, st)) }));
          }
        }
      },
      showZones(on) { o.zones = on; for (const k in zones) zones[k].setAttribute('opacity', baseOf(k)); },
      focusZone(id) { for (const k in zones) zones[k].setAttribute('opacity', k === id ? 0.75 : (o.zones && 'KSHR'.includes(k) ? 0.14 : 0)); },
    };
    if (o.chord) api.setChord(o.chord);

    if (o.anatomy) {
      const parts = D.PARTS;
      const hl = s('g');
      svg.appendChild(hl);
      const hot = s('g');
      parts.forEach(p => {
        const c = s('circle', { cx: mx(p.x), cy: p.y, r: 30, fill: 'transparent', class: 'hot', tabindex: '0', role: 'button', 'aria-label': p.label });
        c.addEventListener('click', () => api.select(p.id));
        c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api.select(p.id); } });
        hot.appendChild(c);
      });
      svg.appendChild(hot);
      api.select = function (id) {
        const p = parts.find(q => q.id === id);
        BT.clear(hl);
        if (!p) return;
        const c = s('circle', { cx: mx(p.x), cy: p.y, r: 26, fill: 'none', stroke: '#19c3b2', 'stroke-width': 6 });
        hl.appendChild(c);
        hl.appendChild(s('circle', { cx: mx(p.x), cy: p.y, r: 7, fill: '#19c3b2' }));
        if (c.animate) c.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1200, iterations: Infinity });
        if (o.onSelect) o.onSelect(p);
      };
    }
    return api;
  };
  D.PARTS = [
    { id: 'head', label: 'Headstock', x: 58, y: 210, desc: 'The end of the neck. It holds the six tuning pegs.' },
    { id: 'pegs', label: 'Tuning pegs', x: 66, y: 112, desc: 'Turn a peg to tune its string. Tighter = higher note, looser = lower note.' },
    { id: 'nut', label: 'Nut', x: 119, y: 250, desc: 'The small white bar where the strings leave the headstock. An “open string” rings from here.' },
    { id: 'neck', label: 'Neck', x: 300, y: 262, desc: 'The long part your fretting hand holds. Your thumb rests behind it.' },
    { id: 'board', label: 'Fretboard', x: 370, y: 210, desc: 'The dark wood on the front of the neck. You press the strings down onto it.' },
    { id: 'frets', label: 'Frets', x: 241, y: 172, desc: 'Metal bars across the neck. “Fret 3” means: press just behind the 3rd bar, counted from the nut.' },
    { id: 'dots', label: 'Fret markers', x: 312, y: 210, desc: 'Dots on frets 3, 5, 7, 9, 12 (double), 15 and 17. They help you find your place fast.' },
    { id: 'strings', label: 'Strings', x: 470, y: 228, desc: 'Six strings. String 6 is the thickest (closest to your face), string 1 the thinnest (closest to the floor).' },
    { id: 'body', label: 'Top (body)', x: 880, y: 300, desc: 'The big wooden front. It amplifies the strings — and it is your drum.' },
    { id: 'hole', label: 'Soundhole', x: 700, y: 210, desc: 'The round hole. Your strumming hand usually works just behind it, toward the bridge.' },
    { id: 'bridge', label: 'Bridge & saddle', x: 882, y: 210, desc: 'Holds the strings at the body end. Never hit the bridge — it can crack.' },
    { id: 'guard', label: 'Pickguard', x: 760, y: 305, desc: 'A thin plate that protects the top from scratches.' },
    { id: 'upper', label: 'Upper bout', x: 600, y: 98, desc: 'The smaller curve of the body, nearer the neck.' },
    { id: 'lower', label: 'Lower bout', x: 880, y: 62, desc: 'The big round part of the body. Your forearm rests on its edge; your kick lives here.' },
  ];

  /* ---------- Chord box ---------- */
  D.chord = function (name, o) {
    o = o || {};
    const c = BT.CHORDS[name];
    const lefty = o.lefty == null ? BT.isLefty() : o.lefty;
    const svg = s('svg', { viewBox: '0 0 120 150', class: 'chordbox', role: 'img', 'aria-label': (c ? c.name : name) + ' chord diagram' });
    if (!c) return svg;
    const X = i => (lefty ? 20 + (5 - i) * 16 : 20 + i * 16), y0 = 30, dy = 24;
    const frs = [6, 5, 4, 3, 2, 1].map(st => BT.fretOf(name, st)).filter(f => f > 0);
    const base = frs.length && Math.max(...frs) > 4 ? Math.min(...frs) : 1;
    if (base === 1) svg.appendChild(s('rect', { x: 17, y: y0 - 5, width: 86, height: 6, rx: 1.5, style: 'fill:var(--ink)' }));
    else {
      svg.appendChild(s('line', { x1: 20, y1: y0, x2: 100, y2: y0, style: 'stroke:var(--ink-3)', 'stroke-width': 1.6 }));
      svg.appendChild(s('text', { x: lefty ? 104 : 1, y: y0 + dy * 0.5 + 4, 'font-size': 10.5, 'font-weight': 700, style: 'fill:var(--ink-2)', text: base + 'fr' }));
    }
    for (let j = 1; j <= 4; j++) svg.appendChild(s('line', { x1: 20, y1: y0 + j * dy, x2: 100, y2: y0 + j * dy, style: 'stroke:var(--ink-3)', 'stroke-width': 1.6 }));
    for (let i = 0; i < 6; i++) svg.appendChild(s('line', { x1: X(i), y1: y0, x2: X(i), y2: y0 + 4 * dy, style: 'stroke:var(--ink-2)', 'stroke-width': 2.6 - i * 0.28 }));
    for (let i = 0; i < 6; i++) {
      const st = 6 - i, f = BT.fretOf(name, st);
      if (f < 0) svg.appendChild(s('text', { x: X(i), y: 20, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, style: 'fill:var(--bad)', text: '×' }));
      else if (f === 0) svg.appendChild(s('circle', { cx: X(i), cy: 15, r: 4.6, fill: 'none', style: 'stroke:var(--ink)', 'stroke-width': 2 }));
      else {
        const y = y0 + (f - base + 0.5) * dy;
        const isBass = st === c.bass;
        svg.appendChild(s('circle', { cx: X(i), cy: y, r: 8.8, style: 'fill:var(' + (isBass ? '--thumb' : '--ink') + ')' }));
        svg.appendChild(s('text', { x: X(i), y: y + 4.6, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 800, style: 'fill:var(--bg)', text: String(BT.fingerOf(name, st)) }));
      }
      if (o.names !== false) svg.appendChild(s('text', { x: X(i), y: 145, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, style: 'fill:var(--ink-3)', text: BT.STRING_NAMES[st] }));
    }
    return svg;
  };

  /* ---------- Hands with finger names ---------- */
  D.hands = function (o) {
    o = o || {};
    const lefty = o.lefty == null ? BT.isLefty() : o.lefty;
    const svg = s('svg', { viewBox: '0 0 360 230', class: 'pic', role: 'img', 'aria-label': 'Finger names for both hands' });
    const skin = 'var(--panel-2)', edge = 'var(--ink-3)';
    function hand(ox, thumbRight, labels, col, title) {
      const g = s('g');
      const fx = x => (thumbRight ? ox + x : ox + 150 - x);
      const fingers = [[30, 64, 60], [52, 40, 74], [76, 32, 82], [100, 44, 72]]; // x, top y, length
      fingers.forEach(([x, top]) => g.appendChild(s('rect', { x: fx(x) - 10, y: top, width: 20, height: 110 - top + 30, rx: 10, style: 'fill:' + skin + ';stroke:' + edge, 'stroke-width': 1.5 })));
      g.appendChild(s('rect', { x: Math.min(fx(18), fx(118)), y: 104, width: 100, height: 82, rx: 30, style: 'fill:' + skin + ';stroke:' + edge, 'stroke-width': 1.5 }));
      const th = thumbRight ? 'M' + fx(112) + ',158 L' + fx(146) + ',112' : 'M' + fx(112) + ',158 L' + fx(146) + ',112';
      g.appendChild(s('path', { d: th, style: 'stroke:' + edge, 'stroke-width': 23, 'stroke-linecap': 'round', fill: 'none' }));
      g.appendChild(s('path', { d: th, style: 'stroke:' + skin, 'stroke-width': 20, 'stroke-linecap': 'round', fill: 'none' }));
      const tips = [[30, 72], [52, 48], [76, 40], [100, 52], [146, 112]];
      tips.forEach(([x, y], i) => {
        const lb = labels[i];
        if (!lb) return;
        g.appendChild(s('circle', { cx: fx(x), cy: y, r: 12, style: 'fill:var(--' + col + ')' }));
        g.appendChild(s('text', { x: fx(x), y: y + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#fff', text: lb }));
      });
      g.appendChild(s('text', { x: ox + 75, y: 214, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, style: 'fill:var(--ink)', text: title }));
      return g;
    }
    const fret = ['4', '3', '2', '1', 'T'], pick = ['', 'a', 'm', 'i', 'p'];
    if (!lefty) {
      svg.appendChild(hand(10, true, fret, 'pearl', 'Left hand: fretting'));
      svg.appendChild(hand(200, false, pick, 'finger', 'Right hand: strumming'));
    } else {
      svg.appendChild(hand(10, true, pick, 'finger', 'Left hand: strumming'));
      svg.appendChild(hand(200, false, fret, 'pearl', 'Right hand: fretting'));
    }
    return svg;
  };

  /* ---------- Posture (front view: the player facing you) ---------- */
  D.posture = function (o) {
    o = o || {};
    const lefty = o.lefty == null ? BT.isLefty() : o.lefty;
    const W = 380;
    const svg = s('svg', { viewBox: '0 0 380 330', class: 'pic', role: 'img', 'aria-label': 'Seated playing position' });
    const scene = s('g', { transform: lefty ? 'translate(' + W + ',0) scale(-1,1)' : null });
    svg.appendChild(scene);
    const person = 'var(--line)', edge = 'var(--ink-3)';
    // guitar transform: front view = mirrored player's view, scaled, rotated (neck up)
    const sc = 0.3, ang = (-18 * Math.PI) / 180, C = [150, 202];
    const T = ([x, y]) => {
      const px = (G.W - x) * sc + 78, py = y * sc + 139;
      const dx = px - C[0], dy = py - C[1];
      return [C[0] + dx * Math.cos(ang) - dy * Math.sin(ang), C[1] + dx * Math.sin(ang) + dy * Math.cos(ang)];
    };
    // chair
    scene.appendChild(s('rect', { x: 100, y: 74, width: 140, height: 150, rx: 14, style: 'fill:var(--panel-2)' }));
    scene.appendChild(s('rect', { x: 70, y: 224, width: 200, height: 14, rx: 5, style: 'fill:var(--ink-3)' }));
    scene.appendChild(s('path', { d: 'M86,238 L80,322 M254,238 L260,322', style: 'stroke:var(--ink-3)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    // body
    const blob = (d) => scene.appendChild(s('path', { d, style: 'fill:' + person + ';stroke:' + edge, 'stroke-width': 2 }));
    blob('M128,222 L124,250 Q124,262 140,262 L160,262 L164,222 Z');
    blob('M176,222 L180,262 L200,262 Q216,262 216,250 L212,222 Z');
    blob('M132,262 L132,312 Q132,322 146,322 L156,322 L158,262 Z');
    blob('M182,262 L184,322 L196,322 Q210,322 208,312 L208,262 Z');
    blob('M126,108 Q170,92 214,108 L222,200 Q222,228 196,228 L144,228 Q118,228 118,200 Z');
    scene.appendChild(s('rect', { x: 162, y: 80, width: 16, height: 20, style: 'fill:' + person + ';stroke:' + edge, 'stroke-width': 2 }));
    scene.appendChild(s('circle', { cx: 170, cy: 60, r: 26, style: 'fill:' + person + ';stroke:' + edge, 'stroke-width': 2 }));
    // guitar
    const gg = s('g', { transform: 'rotate(-18 ' + C[0] + ' ' + C[1] + ') translate(78 139) scale(' + sc + ') translate(1000 0) scale(-1 1)' });
    guitarParts(gg, x => x, ++gid, true);
    stringLines(gg, x => x);
    scene.appendChild(gg);
    // arms (drawn over the guitar)
    const arm = (pts, w) => {
      const d = 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L');
      scene.appendChild(s('path', { d, fill: 'none', style: 'stroke:' + edge, 'stroke-width': w + 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      scene.appendChild(s('path', { d, fill: 'none', style: 'stroke:' + person, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    };
    const hand = T([760, 205]), edgeP = T([880, 44]), fretHand = T([(G.fretX(2) + G.fretX(3)) / 2, 196]);
    arm([[130, 112], [96, 168], [edgeP[0] - 4, edgeP[1] + 2], hand], 17);
    arm([[212, 112], [262, 196], fretHand], 17);
    // numbered markers (kept upright for left-handers)
    const marks = [[170, 30, '1'], [140, 252, '2'], [edgeP[0] - 2, edgeP[1] - 18, '3'], [T([300, 160])[0], T([300, 160])[1] - 24, '4'], [fretHand[0] + 18, fretHand[1] + 18, '5']];
    marks.forEach(([x, y, t]) => {
      const X = lefty ? W - x : x;
      svg.appendChild(s('circle', { cx: X, cy: y, r: 12, style: 'fill:var(--pearl)' }));
      svg.appendChild(s('text', { x: X, y: y + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, style: 'fill:var(--pearl-ink)', text: t }));
    });
    return svg;
  };

  /* ---------- Fretboard map (player's view: string 6 on top) ---------- */
  D.neck = function (o) {
    o = o || {};
    const lefty = o.lefty == null ? BT.isLefty() : o.lefty;
    const frets = o.frets || 15, W = 1000, H = 236;
    const X = n => { const x = 70 + 1500 * (1 - Math.pow(2, -n / 12)); return lefty ? W - x : x; };
    const Y = st => 40 + (6 - st) * 30;
    const svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'pic', role: 'img', 'aria-label': o.alt || 'Fretboard map' });
    const x0 = X(0), x1 = X(frets + 0.6);
    svg.appendChild(s('rect', { x: Math.min(x0, x1), y: 26, width: Math.abs(x1 - x0), height: 178, rx: 6, fill: '#4a2516' }));
    for (let n = 1; n <= frets; n++) svg.appendChild(s('line', { x1: X(n), y1: 26, x2: X(n), y2: 204, stroke: '#c9c2b4', 'stroke-width': n === 12 ? 4 : 3 }));
    svg.appendChild(s('rect', { x: x0 - 4, y: 24, width: 8, height: 182, fill: '#efe4cc' }));
    [3, 5, 7, 9, 15].filter(n => n <= frets).forEach(n => svg.appendChild(s('circle', { cx: (X(n - 1) + X(n)) / 2, cy: 115, r: 7, fill: '#efe7d6', opacity: 0.7 })));
    if (frets >= 12) [85, 145].forEach(y => svg.appendChild(s('circle', { cx: (X(11) + X(12)) / 2, cy: y, r: 7, fill: '#efe7d6', opacity: 0.7 })));
    for (let st = 6; st >= 1; st--) {
      svg.appendChild(s('line', { x1: x0, y1: Y(st), x2: x1, y2: Y(st), stroke: STRCOL(st), 'stroke-width': WIDTH[st] }));
      svg.appendChild(s('text', { x: lefty ? x0 + 52 : x0 - 52, y: Y(st) + 5, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, style: 'fill:var(--ink-2)', text: st + ' ' + BT.STRING_NAMES[st] }));
    }
    const cellX = f => (f === 0 ? x0 + (lefty ? 22 : -22) : (X(f - 1) + X(f)) / 2);
    if (o.showNotes) {
      for (let st = 6; st >= 1; st--) {
        if (o.strings && !o.strings.includes(st)) continue;
        for (let f = 0; f <= frets; f++) {
          const m = BT.openMidi(st) + f, nat = !BT.noteName(m).includes('#');
          if (o.showNotes === 'natural' && !nat) continue;
          svg.appendChild(s('circle', { cx: cellX(f), cy: Y(st), r: 11, style: 'fill:var(' + (nat ? '--bg' : '--panel-2') + ')', stroke: '#c9c2b4', 'stroke-width': 1 }));
          svg.appendChild(s('text', { x: cellX(f), y: Y(st) + 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--ink)', text: BT.noteName(m) }));
        }
      }
    }
    if (o.onTap) {
      for (let st = 6; st >= 1; st--) {
        if (o.strings && !o.strings.includes(st)) continue;
        for (let f = 0; f <= frets; f++) {
          const w = f === 0 ? 40 : Math.abs(X(f) - X(f - 1));
          const r = s('rect', { x: cellX(f) - w / 2, y: Y(st) - 15, width: w, height: 30, fill: 'transparent', style: 'cursor:pointer', role: 'button', 'aria-label': 'String ' + st + ' fret ' + f });
          r.addEventListener('click', () => o.onTap(st, f));
          svg.appendChild(r);
        }
      }
    }
    for (let n = 1; n <= frets; n++) if ([1, 3, 5, 7, 9, 12, 15].includes(n)) svg.appendChild(s('text', { x: (X(n - 1) + X(n)) / 2, y: 226, 'text-anchor': 'middle', 'font-size': 16, style: 'fill:var(--ink-3)', text: String(n) }));
    (o.marks || []).forEach(m => {
      const y = Y(m.s);
      const x = m.kind === 'harm' || m.kind === 'tap' ? X(m.f) : m.f === 0 ? cellX(0) : (X(m.f - 1) + X(m.f)) / 2;
      const col = m.kind === 'harm' ? 'harm' : m.kind === 'tap' ? 'kick' : m.kind === 'thumb' ? 'thumb' : m.kind === 'ok' ? 'ok' : m.kind === 'bad' ? 'bad' : m.kind === 'pearl' ? 'pearl' : 'finger';
      if (m.kind === 'harm') svg.appendChild(s('rect', { x: x - 11, y: y - 11, width: 22, height: 22, transform: 'rotate(45 ' + x + ' ' + y + ')', style: 'fill:var(--' + col + ')', stroke: '#fff', 'stroke-width': 2, 'pointer-events': 'none' }));
      else svg.appendChild(s('circle', { cx: x, cy: y, r: 13, style: 'fill:var(--' + col + ')', stroke: '#fff', 'stroke-width': 2, 'pointer-events': 'none' }));
      if (m.label) svg.appendChild(s('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: '#fff', text: m.label, 'pointer-events': 'none' }));
    });
    return svg;
  };

  /* ---------- TAB (string 1 on top) ---------- */
  D.tab = function (c, o) {
    o = o || {};
    const from = o.from || 0, count = Math.min(o.count || c.bars.length, c.bars.length - from);
    const stepW = o.stepW || (c.steps > 8 ? 22 : 30), pad = 16;
    const barW = c.steps * stepW + pad;
    const W = 34 + count * barW + 4, H = 176;
    const svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': 'TAB notation' });
    const LY = st => 62 + (st - 1) * 17;
    for (let st = 1; st <= 6; st++) svg.appendChild(s('line', { x1: 8, y1: LY(st), x2: W - 2, y2: LY(st), style: 'stroke:var(--ink-3)', 'stroke-width': 1.2 }));
    ['T', 'A', 'B'].forEach((t, i) => svg.appendChild(s('text', { x: 18, y: 84 + i * 17, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, style: 'fill:var(--ink-2)', text: t })));
    const txt = (x, y, t, col, size, weight, mono) => svg.appendChild(s('text', {
      x, y, 'text-anchor': 'middle', 'font-size': size || 14, 'font-weight': weight || 700,
      style: 'fill:var(--' + (col || 'ink') + ')' + (mono ? ';font-family:var(--f-mono)' : ''), text: t }));
    const num = (x, st, t, col, light) => {
      const y = LY(st);
      svg.appendChild(s('rect', { x: x - 8, y: y - 8, width: 16, height: 16, style: 'fill:var(--bg)' }));
      svg.appendChild(s('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700,
        style: 'fill:var(--' + (col || 'ink') + ');font-family:var(--f-mono)' + (light ? ';opacity:.5' : ''), text: t }));
    };
    for (let b = 0; b < count; b++) {
      const bar = c.bars[from + b], bx = 34 + b * barW;
      svg.appendChild(s('line', { x1: bx, y1: LY(1), x2: bx, y2: LY(6), style: 'stroke:var(--ink)', 'stroke-width': 2 }));
      for (const ch of bar.chords) {
        const x = bx + pad / 2 + ((ch.beat - bar.start) * c.grid) * stepW + 4;
        if (ch.name !== 'N') svg.appendChild(s('text', { x, y: 16, 'font-size': 15, 'font-weight': 800, style: 'fill:var(--ink)', text: ch.name }));
      }
      for (let st = 0; st < c.steps; st++) {
        const x = bx + pad / 2 + st * stepW + stepW / 2;
        txt(x, 172, BT.countLabel(st, c.grid), st % c.grid === 0 ? 'ink-2' : 'ink-3', 12, st % c.grid === 0 ? 800 : 600, true);
      }
      c.events.filter(e => e.bar === from + b).forEach(e => {
        const x = bx + pad / 2 + e.step * stepW + stepW / 2;
        let row = 38;
        for (const h of e.hits) {
          const gl = BT.glyph(h);
          if ('KSHBDUX'.includes(h.k)) {
            const col = { K: 'kick', S: 'snare', H: 'tick', B: 'thumb', D: 'strum', U: 'strum', X: 'slap' }[h.k];
            txt(x, row, gl.t, col, 16, 800);
            row -= 0;
            if (h.k === 'D' || h.k === 'U' || h.k === 'X') {
              let strs = BT.chordStrings(e.chord !== 'N' ? e.chord : 'Open');
              if (h.k === 'U') strs = strs.filter(q => q <= 4);
              strs.forEach(q => num(x, q, h.k === 'X' ? 'x' : String(BT.fretOf(e.chord !== 'N' ? e.chord : 'Open', q)), 'ink', true));
            }
          } else if (h.k === 'P') num(x, h.s, String(h.f), h.role === 'thumb' ? 'thumb' : 'finger');
          else if (h.k === 'HM') num(x, h.s, '<' + h.f + '>', 'harm');
          else { num(x, h.s, String(h.f), 'finger'); txt(x, 38, h.k === 'HO' ? 'h' : h.k === 'PO' ? 'p' : 'T', 'finger', 13, 800); }
        }
      });
    }
    svg.appendChild(s('line', { x1: W - 3, y1: LY(1), x2: W - 3, y2: LY(6), style: 'stroke:var(--ink)', 'stroke-width': 2 }));
    return svg;
  };

  /* ---------- Small helpers for lesson pictures ---------- */
  D.glyph = function (h, small) {
    const g = BT.glyph(h);
    return BT.h('span', { class: 'g ' + g.c + (small ? ' small' : '') }, g.t);
  };
  D.kindBadge = function (k) {
    const info = BT.KINDS[k];
    return BT.h('span', { class: 'g ' + info.cls }, info.glyph);
  };
  /* App icon for the desktop app (PNG data URL). */
  D.appIcon = function () {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const x = cv.getContext('2d');
    x.fillStyle = '#3f1d12';
    x.beginPath(); x.roundRect ? x.roundRect(0, 0, 256, 256, 56) : x.rect(0, 0, 256, 256); x.fill();
    const gr = x.createRadialGradient(128, 128, 10, 128, 128, 100);
    gr.addColorStop(0, '#f6dca6'); gr.addColorStop(0.7, '#e3b46a'); gr.addColorStop(1, '#a8622a');
    x.fillStyle = gr;
    x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#1a0c06';
    x.beginPath(); x.arc(128, 128, 40, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#e0533a';
    x.beginPath(); x.arc(186, 76, 22, 0, Math.PI * 2); x.fill();
    return cv.toDataURL('image/png');
  };
})();
