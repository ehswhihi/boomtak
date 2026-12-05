/* BoomTak – extra pictures for lesson steps and "go deeper" explanations:
   hand poses on the guitar, the strumming pendulum, string vibration, body resonance, fretting close-ups. */
(function () {
  'use strict';
  const BT = window.BT;
  const STEP = {
    l01: { 3: 'posture' },
    l23: { 0: ['pose:K', 'pose:S'] },
    l31: { 0: 'pose:T' },
    l32: { 0: ['hands', 'pose:F'] },
    l33: { 0: ['tabview', 'tab'] },
    l34: { 0: ['pose:T', 'pose:S'] },
    l41: { 0: ['press', 'neck-press'] },
    l43: { 1: 'pendulum:D . D . D . D .' },
    l45: { 0: 'pendulum' },
    l54: { 0: 'pendulum:D . X U . U X U' },
    l56: { 0: 'pendulum16' },
    l71: { 0: ['pose:T', 'pose:S'] },
    l73: { 0: 'pose:F' },
    l74: { 0: 'pose:T' },
    l75: { 0: 'pose:B' },
    l83: { 0: ['neck-tap', 'pose:TP'] },
    l85: { 0: 'pose:TP' },
  };
  for (const id in STEP) {
    const L = BT.lessonById(id);
    if (!L) continue;
    for (const i in STEP[id]) {
      const st = L.steps[+i];
      if (st && st.t === 'read') st.pic = STEP[id][i];
      else console.warn('[BoomTak] picture target is not a read step:', id, i);
    }
  }
  const DEEP = {
    l02: 'vibration', l21: 'air', l22: 'pose:S', l36: 'vibration', l44: 'pendulum:D . X . D . X .',
    l65: 'pose:M', l81: 'vibration', l85: 'vibration',
  };
  for (const id in DEEP) if (BT.DEEP[id]) BT.DEEP[id].pic = DEEP[id];
})();
