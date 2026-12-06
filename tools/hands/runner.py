# BoomTak hand renders - runs inside a background Blender:
#   blender --background --factory-startup --python runner.py -- jobs.json
# jobs.json: {"lib": ".../bt_hand.py", "out": dir, "mode": "preview"|"final", "ppu": 2.0, "jobs": [...]}
import bpy, sys, json, math, time, os, traceback
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
cfg = json.load(open(argv[0], encoding='utf-8'))
g = {'__name__': 'bt_hand'}
exec(compile(open(cfg['lib'], encoding='utf-8').read(), cfg['lib'], 'exec'), g)
W, U, CY, TOP_Z = g['W'], g['U'], g['CY'], g['TOP_Z']
MODE = cfg.get('mode', 'final')
PPU = cfg.get('ppu', 2.0)
OUT = cfg['out']
os.makedirs(OUT, exist_ok=True)


def gpu():
    try:
        cp = bpy.context.preferences.addons['cycles'].preferences
        cp.compute_device_type = 'OPTIX'
        cp.refresh_devices()
        for d in cp.devices:
            d.use = d.type == 'OPTIX'
        print('GPU:', [(d.name, d.type) for d in cp.devices if d.use])
    except Exception as e:
        print('GPU setup failed:', e)


gpu()
sc = g['setup_render'](samples=cfg.get('samples', 160), transparent=(MODE == 'final'))
sc.cycles.device = 'GPU'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = cfg.get('exposure', 0.0)
bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Strength'].default_value = cfg.get('sky', 0.45)
g['guitar_catchers']()
g['debug_guitar'](MODE == 'preview')
GUITAR = [bpy.data.objects[n] for n in ('BT_Body', 'BT_Neck', 'BT_Head')]


def sun(name, to_light, strength, angle):
    g['drop'](name)
    ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, 'SUN')
    ld.type = 'SUN'
    ld.energy = strength
    ld.angle = math.radians(angle)
    ld.color = (1.0, 0.96, 0.91)
    ob = bpy.data.objects.new(name, ld)
    g['link'](ob)
    ob.rotation_euler = (-Vector(to_light).normalized()).to_track_quat('-Z', 'Y').to_euler()
    return ob


sun('BT_Sun', (-0.35, -0.45, 0.82), cfg.get('sun', 3.2), 9.0)
for n in ('BT_Key', 'BT_Fill'):
    g['drop'](n)
fill = g['light']('BT_Fill', W(980, 520, 0.9), W(600, 210, 0), cfg.get('fill', 18.0), 1.6, (0.86, 0.91, 1.0))


# ---------------------------------------------------------------- helpers
def orient(fdir, roll=0.0, up=(0, 0, 1)):
    Yw = Vector(fdir).normalized()
    up = Vector(up)
    Zw = (up - Yw * Yw.dot(up)).normalized()
    Xw = Yw.cross(Zw)
    if roll:
        r = math.radians(roll)
        Xw, Zw = Xw * math.cos(r) + Zw * math.sin(r), -Xw * math.sin(r) + Zw * math.cos(r)
    return Xw, Yw, Zw


def anchor_point(name, pose):
    if name == 'wrist':
        return Vector((0, 0, 0))
    if name == 'heel':
        return Vector((0.002, 0.020, -0.019))
    if name == 'ulnar':
        return Vector((0.037, 0.042, -0.011))
    kind, f = name.split(':')
    if f == 'thumb':
        P, R = g['thumb_chain'](pose['thumb'])
    else:
        P, R = g['finger_chain'](f, pose[f])
    if kind == 'tip':
        return P[3]
    if kind == 'pad':
        return g['press_point'](P, R)
    if kind == 'mid':
        return P[1].lerp(P[2], 0.5)
    if kind == 'pip':
        return P[1]
    if kind == 'ip':
        return P[2]
    if kind == 'nail':
        X2, T2, Z2 = g['cols'](R[2])
        return P[3] - T2 * 0.004 + Z2 * 0.004
    raise KeyError(name)


def deps():
    vl = sc.view_layers[0]
    vl.update()
    return vl.depsgraph


def hand_bbox_svg(root):
    lo = [1e9, 1e9]
    hi = [-1e9, -1e9]
    dg = deps()
    for ob in root.children:
        ev = ob.evaluated_get(dg)
        for c in ev.bound_box:
            p = ob.matrix_world @ Vector(c)
            x, y = p.x / U, p.y / U + CY
            lo = [min(lo[0], x), min(lo[1], y)]
            hi = [max(hi[0], x), max(hi[1], y)]
    return lo, hi


def svg(p):
    return [round(p.x / U, 1), round(p.y / U + CY, 1)]


def render_job(job, root, clip, extra=None):
    lo, hi = hand_bbox_svg(root)
    m = 14
    x0, y0 = max(clip[0], lo[0] - m), max(clip[1], lo[1] - m)
    x1, y1 = min(clip[2], hi[0] + m + 26), min(clip[3], hi[1] + m + 30)   # room for the shadow (light from the upper left)
    x0, y0, x1, y1 = [math.floor(v) for v in (x0, y0)] + [math.ceil(v) for v in (x1, y1)]
    g['ortho_cam'](x0, y0, x1, y1, PPU)
    meta = {'id': job['id'], 'rect': [x0, y0, x1, y1], 'ppu': PPU}
    if extra:
        meta.update(extra)
    t = time.time()
    if MODE == 'preview':
        for o in root.children:
            o.visible_camera = True
        g['render_to'](os.path.join(OUT, job['id'] + '_prev.png'))
    else:
        for o in GUITAR:
            o.is_shadow_catcher = False
            o.is_holdout = True
        for o in root.children:
            o.visible_camera = True
        g['render_to'](os.path.join(OUT, job['id'] + '_hand.png'))
        for o in GUITAR:
            o.is_holdout = False
            o.is_shadow_catcher = True
        for o in root.children:
            o.visible_camera = False
        g['render_to'](os.path.join(OUT, job['id'] + '_shadow.png'))
        for o in root.children:
            o.visible_camera = True
    meta['t_render'] = round(time.time() - t, 1)
    return meta


def clear_hands():
    for ob in list(bpy.data.objects):
        if ob.name.startswith(('BT_L', 'BT_R', 'BT_N')) and ob.name not in ('BT_Neck',):
            if ob.type in ('MESH', 'EMPTY'):
                g['drop'](ob.name)


# ---------------------------------------------------------------- strumming poses
RELAX = {'index': (-3, 10, 20, 8), 'middle': (0, 12, 22, 9), 'ring': (3, 14, 24, 10), 'little': (8, 16, 26, 11)}
FLAT = {'index': (-5, 2, 4, 2), 'middle': (0, 2, 4, 2), 'ring': (4, 3, 5, 2), 'little': (9, 4, 6, 3)}
CURL = {'index': (-2, 35, 50, 30), 'middle': (0, 38, 54, 32), 'ring': (3, 40, 56, 34), 'little': (7, 42, 58, 36)}
FIST = {'index': (0, 82, 96, 62), 'middle': (0, 84, 96, 62), 'ring': (2, 86, 96, 62), 'little': (5, 88, 96, 62)}


def P(base, **over):
    d = dict(base)
    d.update(over)
    return d


STRUM = {
    'rest': dict(fdir=(-0.42, 0.91, -0.22), roll=0, anchor='wrist', at=(836, 104, 0.062),
                 pose=P(RELAX, thumb=(26, 8, 0, 6, 10))),
    'K': dict(fdir=(-0.42, 0.91, 0.10), roll=10, anchor='heel', at=(805, 112, TOP_Z + 0.0015),
              pose=P(RELAX, index=(-3, 18, 26, 12), middle=(0, 20, 28, 13), ring=(3, 22, 30, 14), little=(8, 24, 32, 15), thumb=(18, 10, 0, 10, 12))),
    'S': dict(fdir=(-0.22, 0.97, -0.04), roll=0, anchor='mid:middle', at=(606, 205, 0.0175),
              pose=P(FLAT, thumb=(30, 5, 0, 5, 8))),
    'H': dict(fdir=(-0.42, 0.91, -0.30), roll=0, anchor='nail:index', at=(700, 232, 0.0125),
              pose=P(CURL, index=(-2, 14, 34, 20), thumb=(24, 10, 0, 10, 14))),
    'X': dict(fdir=(-0.40, 0.92, -0.05), roll=0, anchor='mid:middle', at=(765, 215, 0.0185),
              pose=P(FLAT, thumb=(30, 5, 0, 5, 8))),
    'N': dict(fdir=(-0.60, 0.45, -0.66), roll=0, anchor='pip:middle', at=(905, 54, TOP_Z + 0.0125), elbow=(1060, -60, 0.12),
              pose=P(FIST, thumb=(22, 24, 0, 28, 30))),
    'M': dict(fdir=(-0.45, 0.88, -0.10), roll=-38, anchor='ulnar', at=(872, 212, 0.0125),
              pose=P(CURL, thumb=(28, 10, 0, 10, 14))),
    'T': dict(fdir=(-0.25, 0.95, -0.22), roll=0, anchor='tip:thumb', at=(765, 188, 0.0135),
              pose=P(CURL, thumb=(34, 8, 0, 4, 6))),
    'F': dict(fdir=(-0.25, 0.95, -0.30), roll=0, anchor='pad:middle', at=(792, 233, 0.0150),
              pose=P(CURL, index=(-3, 42, 58, 36), middle=(0, 44, 60, 38), ring=(3, 46, 62, 40), little=(7, 55, 70, 45), thumb=(36, 6, 0, 4, 6))),
    'B': dict(fdir=(-0.10, 0.99, -0.15), roll=12, anchor='ip:thumb', at=(652, 182, 0.0220),
              pose=P(CURL, thumb=(12, -12, 0, 2, 2))),
    'TP': dict(fdir=(-0.55, 0.80, -0.25), roll=0, anchor='tip:index', at=(500, 215, 0.0140),
               pose=P(FIST, index=(-2, 8, 14, 8), thumb=(20, 20, 0, 20, 20))),
}


def strum_job(job):
    d = STRUM[job['pose']]
    pose = dict(d['pose'])
    if d.get('Y', 1) is None:   # knock: knuckles straight down, back of the hand toward the camera at 45 degrees
        h = Vector(d['h']).normalized()
        z = Vector((0, 0, 1))
        Yw = (h * 0.707 - z * 0.707).normalized()
        Zw = (h * 0.707 + z * 0.707).normalized()
        Xw = Yw.cross(Zw)
    else:
        Xw, Yw, Zw = orient(d['fdir'], d.get('roll', 0))
    s = g['STRUM_SCALE']
    R = Matrix((Xw, Yw, Zw)).transposed()
    target = W(d['at'][0], d['at'][1], d['at'][2])
    origin = target - R @ (anchor_point(d['anchor'], pose) * s)
    pose['forearm'] = R.transposed() @ (W(*d.get('elbow', g['ELBOW_R'])) - origin).normalized()
    root, skin, nails, info = g['hand_object'](pose, 'BT_R', forearm=0.32)
    g['place'](root, origin, Xw, Yw, Zw, s)
    deps()
    return render_job(job, root, (380, -170, 1130, 440), {'kind': 'strum', 'pose': job['pose']})


# ---------------------------------------------------------------- fretting hand
def fret_job(job):
    chord = job.get('chord')
    note = tuple(job['note']) if job.get('note') else None
    pose, LP, err = g['fret_pose'](chord, note, verbose=True, outer=job.get('outer', 28))
    root, info = g['fret_hand']('BT_L', pose, LP)
    deps()
    tips = {}
    if chord and chord not in ('N', 'Open'):
        f, fg = g['CHORDS'][chord]
        for i, ch in enumerate(f):
            if ch in 'x0':
                continue
            fn = g['FNAME'][int(fg[i])]
            Pp, Rr = g['finger_chain'](fn, pose[fn])
            tips[str(6 - i)] = svg(LP.pt(g['press_point'](Pp, Rr)))
    if note:
        Pp, Rr = g['finger_chain']('index', pose['index'])
        tips[str(note[0])] = svg(LP.pt(g['press_point'](Pp, Rr)))
    return render_job(job, root, (0, 100, 1000, 440), {'kind': 'fret', 'chord': chord, 'note': note, 'tips': tips,
                                                       'err': {k: round(v, 2) for k, v in err.items()}})


# ---------------------------------------------------------------- the two hands for the finger names
def names_job(job):
    """Both hands palm down, fingers up, seen from above. Built mirrored because every image is flipped."""
    pose = {'index': (-7, 6, 12, 6), 'middle': (-1, 5, 10, 5), 'ring': (5, 6, 11, 5), 'little': (13, 7, 13, 6),
            'thumb': (42, -4, 0, 6, 6), 'forearm': (0, -1, 0)}
    metas = []
    plane = 'BT_NamesTable'
    g['drop'](plane)
    tbl = None
    for side, left, x in (('names-fret', False, 4.85), ('names-pick', True, 5.25)):
        root, skin, nails, info = g['hand_object'](pose, 'BT_N' + side[-4:], forearm=0.07, left=left, short_nails=(side == 'names-fret'))
        Xw, Yw, Zw = Vector((-1, 0, 0)), Vector((0, -1, 0)), Vector((0, 0, 1))
        g['place'](root, Vector((x, 0.0, 0)), Xw, Yw, Zw, 1.0)
        dg = deps()
        lo, hi = [1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]
        for ob in root.children:
            for c in ob.evaluated_get(dg).bound_box:
                p = ob.matrix_world @ Vector(c)
                lo = [min(lo[i], p[i]) for i in range(3)]
                hi = [max(hi[i], p[i]) for i in range(3)]
        if tbl is None:
            zt = lo[2] - 0.0004
            me_t = bpy.data.meshes.new(plane)
            me_t.from_pydata([(4.4, -0.5, zt), (5.8, -0.5, zt), (5.8, 0.5, zt), (4.4, 0.5, zt)], [], [(0, 1, 2, 3)])
            tbl = bpy.data.objects.new(plane, me_t)
            g['link'](tbl)
            tbl.is_shadow_catcher = True
        mg = 0.008
        x0, x1, y0, y1 = lo[0] - mg, hi[0] + mg + 0.006, lo[1] - mg, min(hi[1], 0.014)
        ppu = 3600.0
        cam = g['camera']('BT_Cam', Vector(((x0 + x1) / 2, (y0 + y1) / 2, 1.0)), Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0.0)), ortho=max(x1 - x0, y1 - y0))
        cam.rotation_euler = (0, 0, 0)
        sc.render.resolution_x = int(round((x1 - x0) * ppu))
        sc.render.resolution_y = int(round((y1 - y0) * ppu))
        tips = {}
        for f in g['FING']:
            Pp, Rr = g['finger_chain'](f, pose[f])
            q = root.matrix_world @ (Vector((Pp[3].x * (1 if not left else -1), Pp[3].y, Pp[3].z)))
            tips[f] = [round((q.x - x0) / (x1 - x0), 4), round((q.y - y0) / (y1 - y0), 4)]
        Pp, Rr = g['thumb_chain'](pose['thumb'])
        q = root.matrix_world @ (Vector((Pp[3].x * (1 if not left else -1), Pp[3].y, Pp[3].z)))
        tips['thumb'] = [round((q.x - x0) / (x1 - x0), 4), round((q.y - y0) / (y1 - y0), 4)]
        meta = {'id': side, 'size_m': [round(x1 - x0, 4), round(y1 - y0, 4)], 'tips': tips}
        others = [o for o in bpy.data.objects if o.name.startswith('BT_N') and o.name != plane and o.parent is not None and o.parent != root]
        for o in others:
            o.hide_render = True
        if MODE == 'preview':
            g['render_to'](os.path.join(OUT, side + '_prev.png'))
        else:
            for o in root.children:
                o.visible_camera = True
            tbl.is_holdout, tbl.is_shadow_catcher = True, False
            g['render_to'](os.path.join(OUT, side + '_hand.png'))
            tbl.is_holdout, tbl.is_shadow_catcher = False, True
            for o in root.children:
                o.visible_camera = False
            g['render_to'](os.path.join(OUT, side + '_shadow.png'))
            for o in root.children:
                o.visible_camera = True
        for o in others:
            o.hide_render = False
        metas.append(meta)
    return metas


# ---------------------------------------------------------------- run
metas = []
mp = os.path.join(OUT, cfg.get('meta', 'meta.json'))
if os.path.exists(mp):
    try:
        metas = json.load(open(mp, encoding='utf-8'))
    except Exception:
        metas = []
t_all = time.time()
for job in cfg['jobs']:
    t = time.time()
    try:
        clear_hands()
        if job['kind'] == 'fret':
            res = [fret_job(job)]
        elif job['kind'] == 'strum':
            res = [strum_job(job)]
        elif job['kind'] == 'names':
            res = names_job(job)
        else:
            raise ValueError(job['kind'])
        for r in res:
            r['t_total'] = round(time.time() - t, 1)
            metas = [m for m in metas if m['id'] != r['id']] + [r]
            print('DONE', json.dumps(r))
        json.dump(metas, open(mp, 'w', encoding='utf-8'), indent=1)
    except Exception:
        print('FAILED', job.get('id'))
        traceback.print_exc()
print('ALL DONE in %.0fs' % (time.time() - t_all))
