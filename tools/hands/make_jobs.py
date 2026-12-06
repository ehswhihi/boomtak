"""Write the Blender job lists for every hand picture of the app.

    python tools/hands/make_jobs.py <render dir>
    blender --background --factory-startup --python tools/hands/runner.py -- <render dir>/jobs_1.json   (also _2, _3; they can run side by side)
    python tools/hands/post.py <render dir> meta_1.json,meta_2.json,meta_3.json img/hands js/hands-data.js

bt_hand.py builds a hand from bones, muscles, tendons and veins as one smooth surface, poses it (the fretting
hand with a small solver that puts each fingertip on its string inside the fret), and renders it with Cycles
from the player's seat. Every picture is rendered twice: the hand (guitar as a hole) and its shadow on the guitar.
"""
import json, os, sys

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'renders'))
os.makedirs(out, exist_ok=True)
base = {'lib': os.path.join(here, 'bt_hand.py'), 'out': out, 'mode': 'final', 'ppu': 2.0, 'samples': 160,
        'sky': 0.25, 'sun': 3.0, 'fill': 8.0}
C = lambda c: {'id': 'chord-' + c, 'kind': 'fret', 'chord': c}
S = lambda p: {'id': 'strum-' + p, 'kind': 'strum', 'pose': p}
N = lambda st: {'id': 'note-s%d' % st, 'kind': 'fret', 'note': [st, 5], 'outer': 16}
groups = [
    [C(c) for c in ('N', 'Open', 'Em', 'Asus2', 'D', 'Em7', 'G', 'Cadd9')] + [S(p) for p in ('rest', 'K', 'S', 'H')],
    [C(c) for c in ('Dsus4', 'Am', 'E', 'C', 'Dm', 'Fmaj7', 'E5')] + [S(p) for p in ('X', 'N', 'M', 'T')] + [{'id': 'names', 'kind': 'names'}],
    [C(c) for c in ('G5', 'A5', 'B5', 'Cmaj7', 'A7sus4', 'E7', 'D69')] + [N(st) for st in range(1, 7)] + [S(p) for p in ('F', 'B', 'TP')],
]
for i, jobs in enumerate(groups, 1):
    with open(os.path.join(out, 'jobs_%d.json' % i), 'w') as f:
        json.dump(dict(base, meta='meta_%d.json' % i, jobs=jobs), f, indent=1)
print('job lists written to', out)
