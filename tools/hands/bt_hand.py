# BoomTak - realistic hands for the app pictures. Loaded by runner.py inside a background Blender (bpy + numpy + openvdb).
# A pose -> forward kinematics -> signed-distance primitives (bones, muscles, tendons) blended with
# smooth unions -> OpenVDB mesh. Nails are separate plates. Units: metres. The right hand is built in
# its palm frame: x = toward the little finger, y = toward the fingertips, z = back of the hand.
import bpy, bmesh, math, time
import numpy as np
import openvdb as vdb
from mathutils import Vector, Matrix

SCN = 'BoomTak_Hands'


def scene():
    sc = bpy.data.scenes.get(SCN)
    if sc is None:
        sc = bpy.data.scenes.new(SCN)
    return sc


def activate():
    sc = scene()
    w = bpy.context.window
    if w is not None and w.scene != sc:
        w.scene = sc
    return sc


def drop(name):
    ob = bpy.data.objects.get(name)
    if ob is None:
        return
    if any(s.name != SCN for s in ob.users_scene):
        raise RuntimeError('refusing to delete ' + name + ' - it is used in another scene')
    data = ob.data
    bpy.data.objects.remove(ob, do_unlink=True)
    if isinstance(data, bpy.types.Mesh) and data.users == 0:
        bpy.data.meshes.remove(data)


def link(ob):
    sc = scene()
    if ob.name not in sc.collection.objects:
        sc.collection.objects.link(ob)
    return ob


def rot(axis, deg):
    return Matrix.Rotation(math.radians(deg), 3, axis)


def cols(R):
    return Vector(R.col[0]), Vector(R.col[1]), Vector(R.col[2])


def frame(T, Zhint):
    T = T.normalized()
    Z = (Zhint - T * Zhint.dot(T)).normalized()
    return T.cross(Z), T, Z


def mat3(X, T, Z):
    return Matrix((X, T, Z)).transposed()


# ---------------------------------------------------------------- signed distance primitives
# Each primitive: dict(kind, R (3x3 local->parent), C (origin), params, lo/hi bounds in parent frame)
def round_cone(a, b, r1, r2, zhint, kd=1.0, kp=1.0):
    """Tapered capsule a->b, radii r1, r2 (half width). kd / kp squash the back / front (z) side;
    each may be a pair (value at a, value at b)."""
    X, T, Z = frame(b - a, zhint)
    L = (b - a).length
    m = max(r1, r2)
    pts = [a, b]
    lo = Vector([min(p[i] for p in pts) - m for i in range(3)])
    hi = Vector([max(p[i] for p in pts) + m for i in range(3)])
    kd = kd if isinstance(kd, tuple) else (kd, kd)
    kp = kp if isinstance(kp, tuple) else (kp, kp)
    return {'kind': 'cone', 'R': mat3(X, T, Z), 'C': a.copy(), 'L': L, 'r1': r1, 'r2': r2, 'kd': kd, 'kp': kp, 'lo': lo, 'hi': hi}


def ellip(c, X, T, Z, rx, rt, rz):
    m = max(rx, rt, rz)
    return {'kind': 'ell', 'R': mat3(X, T, Z), 'C': c.copy(), 'r': (rx, rt, rz),
            'lo': c - Vector((m, m, m)), 'hi': c + Vector((m, m, m))}


def rbox(c, X, T, Z, half, r, taper=None):
    m = max(half) + r
    return {'kind': 'box', 'R': mat3(X, T, Z), 'C': c.copy(), 'half': half, 'rr': r, 'taper': taper,
            'lo': c - Vector((m, m, m)), 'hi': c + Vector((m, m, m))}


def _local(pr, xs, ys, zs):
    R, C = pr['R'], pr['C']
    dx, dy, dz = xs - C.x, ys - C.y, zs - C.z
    lx = dx * R[0][0] + dy * R[1][0] + dz * R[2][0]
    ly = dx * R[0][1] + dy * R[1][1] + dz * R[2][1]
    lz = dx * R[0][2] + dy * R[1][2] + dz * R[2][2]
    return lx, ly, lz


def sdf(pr, xs, ys, zs):
    x, y, z = _local(pr, xs, ys, zs)
    k = pr['kind']
    if k == 'cone':
        L, r1, r2 = pr['L'], pr['r1'], pr['r2']
        (kd1, kd2), (kp1, kp2) = pr['kd'], pr['kp']
        tl = np.clip(y / L, 0.0, 1.0)
        kz = np.where(z > 0, kd1 + (kd2 - kd1) * tl, kp1 + (kp2 - kp1) * tl)
        zs_ = z / kz
        q2 = x * x + zs_ * zs_
        q = np.sqrt(q2)
        rr = r1 - r2
        a2 = L * L - rr * rr
        sa = math.sqrt(max(a2, 1e-12))
        h = y
        d_end = np.sqrt(q2 + (h - L) ** 2) - r2
        d_start = np.sqrt(q2 + h * h) - r1
        d_mid = (q * sa + h * rr) / L - r1
        # where along the slanted side the closest point lies (before the start circle, on the side, past the end)
        tt = (h * sa - q * rr) / L
        d = np.where(tt <= 0, d_start, np.where(tt >= sa, d_end, d_mid))
        w = zs_ * zs_ / (q2 + 1e-14)
        return d * (1.0 + (kz - 1.0) * w)
    if k == 'ell':
        rx, rt, rz = pr['r']
        k0 = np.sqrt((x / rx) ** 2 + (y / rt) ** 2 + (z / rz) ** 2)
        k1 = np.sqrt((x / rx ** 2) ** 2 + (y / rt ** 2) ** 2 + (z / rz ** 2) ** 2)
        return k0 * (k0 - 1.0) / (k1 + 1e-12)
    if k == 'box':
        hx, hy, hz = pr['half']
        if pr['taper']:
            y0, y1, s0 = pr['taper']   # x half-size scales from s0 at y<=y0 to 1 at y>=y1
            t = np.clip((y - y0) / (y1 - y0), 0, 1)
            sc = s0 + (1 - s0) * t * t * (3 - 2 * t)
            x = x / sc
        qx, qy, qz = np.abs(x) - hx, np.abs(y) - hy, np.abs(z) - hz
        out = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
        inn = np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0)
        return out + inn - pr['rr']
    raise ValueError(k)


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


class Grid:
    def __init__(self, lo, hi, h):
        self.h = h
        self.O = np.array(lo, dtype=np.float64)
        self.n = np.ceil((np.array(hi) - self.O) / h).astype(int) + 1
        self.F = np.full(self.n, 1.0, dtype=np.float32)

    def box(self, lo, hi, pad):
        i0 = np.clip(np.floor((np.array(lo) - pad - self.O) / self.h).astype(int), 0, self.n - 1)
        i1 = np.clip(np.ceil((np.array(hi) + pad - self.O) / self.h).astype(int) + 1, 0, self.n)
        return i0, i1

    def coords(self, i0, i1):
        O, h = self.O, self.h
        xs = (O[0] + h * np.arange(i0[0], i1[0]))[:, None, None]
        ys = (O[1] + h * np.arange(i0[1], i1[1]))[None, :, None]
        zs = (O[2] + h * np.arange(i0[2], i1[2]))[None, None, :]
        return xs, ys, zs


KMAX = 0.018   # the largest blend radius anywhere: every primitive is evaluated at least this far out


def field(grid, prims, k, base=None, pad=0.0):
    """Union (smooth, radius k) of prims into a new array (or into base)."""
    F = np.full(grid.n, 1.0, dtype=np.float32) if base is None else base
    for pr in prims:
        kk = pr.get('k', k)
        i0, i1 = grid.box(pr['lo'], pr['hi'], max(kk, KMAX) + pad + 3 * grid.h)
        if np.any(i1 <= i0):
            continue
        xs, ys, zs = grid.coords(i0, i1)
        d = sdf(pr, xs, ys, zs).astype(np.float32)
        sl = (slice(i0[0], i1[0]), slice(i0[1], i1[1]), slice(i0[2], i1[2]))
        F[sl] = smin(F[sl], d, kk)
    return F


def blend_group(grid, F, prims, k):
    """Hard union of a chain of primitives (no bead at the joints), then one smooth blend into F."""
    if not prims:
        return F
    lo, hi = bounds(prims, 0.0)
    pad = max(k, KMAX) + 3 * grid.h
    i0, i1 = grid.box(lo, hi, pad)
    if np.any(i1 <= i0):
        return F
    G = np.full(tuple(i1 - i0), 1.0, dtype=np.float32)
    for pr in prims:
        j0, j1 = grid.box(pr['lo'], pr['hi'], pad)
        j0 = np.maximum(j0, i0)
        j1 = np.minimum(j1, i1)
        if np.any(j1 <= j0):
            continue
        xs, ys, zs = grid.coords(j0, j1)
        d = sdf(pr, xs, ys, zs).astype(np.float32)
        sub = (slice(j0[0] - i0[0], j1[0] - i0[0]), slice(j0[1] - i0[1], j1[1] - i0[1]), slice(j0[2] - i0[2], j1[2] - i0[2]))
        G[sub] = np.minimum(G[sub], d)
    sl = (slice(i0[0], i1[0]), slice(i0[1], i1[1]), slice(i0[2], i1[2]))
    F[sl] = smin(F[sl], G, k)
    return F


# ---------------------------------------------------------------- the hand (right hand, palm frame)
FING = ('index', 'middle', 'ring', 'little')
MCP = {'index': (-0.0262, 0.0930, 0.0010), 'middle': (-0.0055, 0.0968, 0.0015),
       'ring': (0.0138, 0.0925, 0.0005), 'little': (0.0310, 0.0815, -0.0015)}
LEN = {'index': (0.0415, 0.0245, 0.0225), 'middle': (0.0460, 0.0285, 0.0235),
       'ring': (0.0430, 0.0272, 0.0228), 'little': (0.0340, 0.0198, 0.0205)}
SPLAY = {'index': -4.0, 'middle': 0.0, 'ring': 4.0, 'little': 9.0}
SIZE = {'index': 1.0, 'middle': 1.03, 'ring': 0.965, 'little': 0.85}
# half widths of an index finger at: base, mid proximal, PIP, mid middle, DIP, mid distal, tip sphere
FR = {'mcp': 0.0093, 'p': 0.0083, 'pip': 0.0088, 'm': 0.0077, 'dip': 0.0079, 'd': 0.0076, 'tip': 0.0068}
THUMB_CMC = Vector((-0.0210, 0.0215, -0.0085))
THUMB_LEN = (0.0440, 0.0315, 0.0290)
TR = {'base': 0.0135, 'mcp': 0.0111, 'p': 0.0102, 'ip': 0.0104, 'd': 0.0101, 'tip': 0.0089}

REST = {
    'index': (0, 8, 12, 6), 'middle': (0, 8, 12, 6), 'ring': (0, 9, 13, 6), 'little': (0, 10, 14, 7),
    'thumb': (30, 10, 0, 10, 10),   # abduct, oppose, roll, mcp, ip (degrees)
    'wrist': (0, 0),                # forearm: flexion, deviation (degrees)
}


def finger_chain(name, pose):
    sp, a0, a1, a2 = pose[:4]
    P0 = Vector(MCP[name])
    R0 = rot('Z', -(SPLAY[name] + sp)) @ rot('X', -a0)
    L = LEN[name]
    P1 = P0 + R0 @ Vector((0, L[0], 0))
    R1 = R0 @ rot('X', -a1)
    P2 = P1 + R1 @ Vector((0, L[1], 0))
    R2 = R1 @ rot('X', -a2)
    P3 = P2 + R2 @ Vector((0, L[2], 0))
    return [P0, P1, P2, P3], [R0, R1, R2]


def thumb_chain(pose):
    ab, op, roll, a1, a2 = pose[:5]
    base = rot('Z', 38.0 - op) @ rot('X', -(ab - 20.0))
    X0, T0, Z0 = frame(base @ Vector((0, 1, 0)), base @ Vector((-0.80, 0.0, 0.60)))
    R0 = mat3(X0, T0, Z0) @ rot('Y', roll)
    P0 = THUMB_CMC.copy()
    L = THUMB_LEN
    P1 = P0 + R0 @ Vector((0, L[0], 0))
    R1 = R0 @ rot('X', -a1)
    P2 = P1 + R1 @ Vector((0, L[1], 0))
    R2 = R1 @ rot('X', -a2)
    P3 = P2 + R2 @ Vector((0, L[2], 0))
    return [P0, P1, P2, P3], [R0, R1, R2]


def press_point(P, R):
    X, T, Z = cols(R[2])
    return P[3] - T * 0.0030 - Z * 0.0042


def digit_prims(P, R, rad, thumb=False):
    """Round cones along one finger (hard union) + small dorsal knuckle bumps."""
    X0, T0, Z0 = cols(R[0])
    X1, T1, Z1 = cols(R[1])
    X2, T2, Z2 = cols(R[2])
    out = []
    rt = rad['tip']
    L2 = (P[3] - P[2]).length
    if thumb:
        st = [(P[0] - T0 * 0.004, rad['base'], 0.80, 0.95, Z0), (P[0].lerp(P[1], 0.55), rad['base'] * 0.97, 0.80, 0.95, Z0),
              (P[1], rad['mcp'], 0.78, 0.92, None), (P[1].lerp(P[2], 0.5), rad['p'], 0.72, 0.88, Z1),
              (P[2], rad['ip'], 0.72, 0.82, None), (P[2] + T2 * (L2 * 0.45), rad['d'], 0.66, 0.88, Z2),
              (P[3] - T2 * rt * 0.98, rt, 0.62, 0.95, Z2)]
    else:
        st = [(P[0] - T0 * 0.010, rad['mcp'], 0.74, 0.92, Z0), (P[0], rad['mcp'], 0.72, 0.92, Z0),
              (P[0].lerp(P[1], 0.55), rad['p'], 0.68, 0.90, Z0), (P[1], rad['pip'], 0.70, 0.84, None),
              (P[1].lerp(P[2], 0.5), rad['m'], 0.68, 0.86, Z1), (P[2], rad['dip'], 0.68, 0.80, None),
              (P[2] + T2 * (L2 * 0.45), rad['d'], 0.64, 0.86, Z2), (P[3] - T2 * rt * 0.98, rt, 0.60, 0.95, Z2)]
    for (a, ra, kda, kpa, za), (b, rb, kdb, kpb, zb) in zip(st[:-1], st[1:]):
        zh = za if za is not None else zb
        out.append(round_cone(a, b, ra, rb, zh, (kda, kdb), (kpa, kpb)))
    return out


def knuckle_prims(P, R, rad, thumb=False):
    out = []
    joints = ((1, 'mcp' if thumb else 'pip'), (2, 'ip' if thumb else 'dip'))
    for i, key in joints:
        Xa, Ta, Za = cols(R[i - 1])
        Xb, Tb, Zb = cols(R[i])
        T = (Ta + Tb).normalized()
        Z = (Za + Zb).normalized()
        X, T, Z = frame(T, Z)
        r = rad[key]
        e = ellip(P[i] + Z * (r * 0.16), X, T, Z, r * 0.42, r * 0.36, r * 0.28)
        e['k'] = 0.0025
        out.append(e)
    return out


def palm_prims(th, fingers):
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    out = []
    body = rbox(Vector((0.0030, 0.0440, -0.0048)), X, Y, Z, (0.0285, 0.0360, 0.0042), 0.0090, taper=(-0.004, 0.040, 0.80))
    body['k'] = 0.0
    out.append(body)
    for f in FING:
        m = Vector(MCP[f])
        s = SIZE[f]
        base = Vector((m.x * 0.42, 0.012, 0.0000))
        c = round_cone(base, m, 0.0080, 0.0086 * s, Z, 0.92, 1.15)
        c['k'] = 0.006
        out.append(c)
        hd = ellip(m + Z * 0.0002 - Y * 0.0012, X, Y, Z, 0.0075 * s, 0.0082 * s, 0.0069 * s)
        hd['k'] = 0.0050
        out.append(hd)
        pad = ellip(Vector((m.x * 0.95, m.y - 0.0095, -0.0105)), X, Y, Z, 0.0098 * s, 0.0105, 0.0068)
        pad['k'] = 0.006
        out.append(pad)
    P, R = th
    X0, T0, Z0 = cols(R[0])
    th_ball = ellip(THUMB_CMC + T0 * 0.017 - Z0 * 0.0045 + Vector((0.0045, 0.0015, -0.0045)), X0, T0, Z0, 0.0140, 0.0235, 0.0115)
    th_ball['k'] = 0.010
    out.append(th_ball)
    hyp = ellip(Vector((0.0270, 0.0400, -0.0095)), X, Y, Z, 0.0110, 0.0290, 0.0105)
    hyp['k'] = 0.008
    out.append(hyp)
    a = P[0].lerp(P[1], 0.65)
    b = Vector((-0.0215, 0.0620, 0.0005))
    web = round_cone(a, b, 0.0068, 0.0064, Z, 0.85, 0.85)
    web['k'] = 0.008
    out.append(web)
    for f1, f2 in (('index', 'middle'), ('middle', 'ring'), ('ring', 'little')):
        Pa, Ra = fingers[f1]
        Pb, Rb = fingers[f2]
        qa = Pa[0].lerp(Pa[1], 0.16) - cols(Ra[0])[2] * 0.0042
        qb = Pb[0].lerp(Pb[1], 0.16) - cols(Rb[0])[2] * 0.0042
        w = round_cone(qa, qb, 0.0046, 0.0046, Z, 0.9, 0.9)
        w['k'] = 0.004
        out.append(w)
    return out


def _col_z(grid, F, i, j):
    if not (0 <= i < grid.n[0] and 0 <= j < grid.n[1]):
        return float('nan')
    col = F[i, j, :]
    neg = np.nonzero(col < 0)[0]
    if len(neg) == 0 or neg[-1] + 1 >= len(col):
        return float('nan')
    k = neg[-1]
    a, b = col[k], col[k + 1]
    return float(grid.O[2] + grid.h * (k + a / (a - b)))


def surf_z(grid, F, x, y):
    """Height of the top surface of field F above (x, y) in the hand frame (bilinear, nan if none)."""
    fx = (x - grid.O[0]) / grid.h
    fy = (y - grid.O[1]) / grid.h
    i, j = int(math.floor(fx)), int(math.floor(fy))
    tx, ty = fx - i, fy - j
    z00, z10 = _col_z(grid, F, i, j), _col_z(grid, F, i + 1, j)
    z01, z11 = _col_z(grid, F, i, j + 1), _col_z(grid, F, i + 1, j + 1)
    return (z00 * (1 - tx) + z10 * tx) * (1 - ty) + (z01 * (1 - tx) + z11 * tx) * ty


def _smooth_z(pts, it=3):
    z = np.array([p.z for p in pts])
    for _ in range(it):
        z[1:-1] = 0.25 * z[:-2] + 0.5 * z[1:-1] + 0.25 * z[2:]
    for p, v in zip(pts, z):
        p.z = float(v)
    return pts


def smooth_path(pts, n=14):
    pts = [Vector(p) for p in pts]
    out = []
    m = len(pts)
    for i in range(m - 1):
        p0, p1, p2 = pts[max(0, i - 1)], pts[i], pts[i + 1]
        p3 = pts[min(m - 1, i + 2)]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1])
    return out


VEINS = [
    [(-0.013, -0.004), (-0.016, 0.022), (-0.019, 0.048), (-0.0175, 0.072)],
    [(0.009, -0.006), (0.007, 0.024), (0.004, 0.052), (0.0045, 0.074)],
    [(0.023, 0.004), (0.021, 0.034), (0.022, 0.058), (0.0235, 0.070)],
    [(-0.016, 0.044), (-0.006, 0.051), (0.006, 0.049), (0.019, 0.046)],
]


def surface_prims(grid, Fp):
    """Extensor tendons and the dorsal veins, laid on the surface of the palm block."""
    out = []
    paths = []
    for f in FING:
        m = Vector(MCP[f])
        a = Vector((0.002 + m.x * 0.55, 0.004, 0))
        b = Vector((m.x, m.y - 0.0080, 0))
        pts = []
        for t in np.linspace(0, 1, 8):
            q = a.lerp(b, float(t))
            z = surf_z(grid, Fp, q.x, q.y)
            if z == z:
                sink = 0.0027 + 0.0050 * max(0.0, 1.0 - float(t) / 0.60) ** 1.5 + 0.0012 * max(0.0, (float(t) - 0.85) / 0.15)
                pts.append(Vector((q.x, q.y, z - sink)))
        if len(pts) < 2:
            continue
        _smooth_z(pts)
        out.append(([round_cone(p1, p2, 0.0022, 0.0022, Vector((0, 0, 1))) for p1, p2 in zip(pts[:-1], pts[1:])], 0.0045))
    for v in VEINS:
        pts = []
        path = smooth_path([Vector((x, y, 0)) for x, y in v], 4)
        npt = len(path)
        for i, q in enumerate(path):
            z = surf_z(grid, Fp, q.x, q.y)
            if z == z:
                t = i / max(1, npt - 1)
                fade = max(0.0, 1.0 - min(t, 1.0 - t) / 0.22)
                pts.append(Vector((q.x, q.y, z - 0.0007 - 0.0022 * fade * fade)))
        if len(pts) < 2:
            continue
        _smooth_z(pts)
        paths.append(pts)
        out.append(([round_cone(p1, p2, 0.00085, 0.00085, Vector((0, 0, 1))) for p1, p2 in zip(pts[:-1], pts[1:])], 0.0020))
    return out, paths


def forearm_prims(pose, length):
    if pose.get('forearm') is not None:
        D = Vector(pose['forearm']).normalized()       # local direction from the wrist to the elbow
        Zh = Vector((0, 0, 1))
    else:
        fl, dv = pose.get('wrist', (0, 0))
        R = rot('Z', dv) @ rot('X', fl)
        D = R @ Vector((0, -1, 0))
        Zh = R @ Vector((0, 0, 1))
    X, T, Z = frame(-D, Zh)
    out = []
    st = [(0.000, 0.0285, 0.66, 0.66), (0.030, 0.0300, 0.66, 0.66), (0.075, 0.0330, 0.66, 0.66),
          (0.140, 0.0372, 0.66, 0.66), (0.230, 0.0405, 0.66, 0.66), (0.330, 0.0420, 0.66, 0.66), (0.600, 0.0420, 0.66, 0.66)]
    st = [s for s in st if s[0] < length] + [(length,) + tuple(np.interp(length, [s[0] for s in st], [s[i] for s in st]) for i in (1, 2, 3))]
    for (d1, r1, kd1, kp1), (d2, r2, kd2, kp2) in zip(st[:-1], st[1:]):
        c = round_cone(D * d1, D * d2, r1, r2, Zh, (kd1, kd2), (kp1, kp2))
        c['k'] = 0.004
        out.append(c)
    out[0]['k'] = 0.012
    ul = ellip(D * 0.018 + X * 0.0200 + Z * 0.0085, X, T, Z, 0.0050, 0.0062, 0.0042)
    ul['k'] = 0.005
    out.append(ul)
    return out, D


def bounds(prims, pad):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for p in prims:
        for i in range(3):
            lo[i] = min(lo[i], p['lo'][i])
            hi[i] = max(hi[i], p['hi'][i])
    return lo - Vector((pad, pad, pad)), hi + Vector((pad, pad, pad))


def mesh_from_grid(name, F, grid):
    g = vdb.FloatGrid(1.0)
    g.copyFromArray(F, ijk=(0, 0, 0), tolerance=0.0)
    g.transform = vdb.createLinearTransform(voxelSize=grid.h)
    pts, quads = g.convertToQuads(isovalue=0.0)
    pts = np.asarray(pts, dtype=np.float64) + grid.O[None, :]
    quads = np.asarray(quads, dtype=np.int64)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(pts))
    me.vertices.foreach_set('co', pts.astype(np.float32).ravel())
    nq = len(quads)
    me.loops.add(nq * 4)
    me.loops.foreach_set('vertex_index', quads[:, ::-1].astype(np.int32).ravel())
    me.polygons.add(nq)
    me.polygons.foreach_set('loop_start', np.arange(0, nq * 4, 4, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate(clean_customdata=False)
    return me


def build_skin(pose, name='BT_Skin', h=0.0006, forearm=0.26):
    t0 = time.time()
    activate()
    fingers = {f: finger_chain(f, pose[f]) for f in FING}
    th = thumb_chain(pose['thumb'])
    palm = palm_prims(th, fingers)
    fore, D = forearm_prims(pose, forearm)
    digits = {}
    for f in FING:
        rad = {k: v * SIZE[f] for k, v in FR.items()}
        digits[f] = (digit_prims(*fingers[f], rad), knuckle_prims(*fingers[f], rad))
    tdig = (digit_prims(*th, TR, thumb=True), knuckle_prims(*th, TR, thumb=True))
    allp = palm + fore + [p for d in digits.values() for p in d[0] + d[1]] + tdig[0] + tdig[1]
    lo, hi = bounds(allp, 0.004)
    grid = Grid(lo, hi, h)
    # palm + forearm block (smooth, per-primitive radius), then tendons and veins on its surface
    cones = [p for p in fore if p['kind'] == 'cone']
    Fp = field(grid, palm + [p for p in fore if p['kind'] != 'cone'], 0.008)
    Fp = blend_group(grid, Fp, cones, 0.012)
    surf, veins = surface_prims(grid, Fp)
    F = Fp
    for grp, k in surf:
        F = blend_group(grid, F, grp, k)
    # each finger: hard union of its bones + soft knuckle bumps, blended into everything so far
    for f in FING + ('thumb',):
        bones, knk = digits[f] if f != 'thumb' else tdig
        Ff = field(grid, bones, 0.0)
        Ff = field(grid, knk, 0.0025, base=Ff)
        kb = 0.009 if f == 'thumb' else 0.0050
        lo2, hi2 = bounds(bones, KMAX)
        i0, i1 = grid.box(lo2, hi2, 0)
        sl = (slice(i0[0], i1[0]), slice(i0[1], i1[1]), slice(i0[2], i1[2]))
        # blend softly only close to the palm; touching fingers further out meet with a crease
        kk = kb * np.clip(1.0 - np.maximum(Fp[sl], 0.0) / 0.012, 0.0, 1.0)
        a_, b_ = F[sl], Ff[sl]
        hh = np.maximum(kk - np.abs(a_ - b_), 0.0) / np.maximum(kk, 1e-9)
        F[sl] = np.minimum(a_, b_) - hh * hh * kk * 0.25
    t1 = time.time()
    drop(name)
    me = mesh_from_grid(name, F, grid)
    ob = bpy.data.objects.new(name, me)
    link(ob)
    try:
        me.shade_smooth()
    except Exception:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    info = {'fingers': fingers, 'thumb': th, 'forearm_dir': D, 'veins': veins, 'grid': tuple(int(v) for v in grid.n),
            't_field': round(t1 - t0, 2), 't_total': round(time.time() - t0, 2)}
    return ob, info


# ---------------------------------------------------------------- nails
def finger_field_fn(bones, knk):
    """Return f(points Nx3 array) -> sdf of one finger (hard union of bones, soft knuckles)."""
    def f(p):
        xs, ys, zs = p[:, 0], p[:, 1], p[:, 2]
        d = np.full(len(p), 1.0)
        for pr in bones:
            d = np.minimum(d, sdf(pr, xs, ys, zs))
        for pr in knk:
            d = smin(d, sdf(pr, xs, ys, zs), pr.get('k', 0.0025))
        return d
    return f


def surface_height(f, base, X, Z, xs, top=0.02, step=0.00005):
    """For lateral offsets xs at point base, find the height along Z where f crosses zero (ray from above)."""
    n = len(xs)
    zs = np.arange(top, -0.012, -step)
    P = (np.array(base)[None, None, :] + np.array(X)[None, None, :] * xs[:, None, None]
         + np.array(Z)[None, None, :] * zs[None, :, None])
    d = f(P.reshape(-1, 3)).reshape(n, len(zs))
    out = np.full(n, np.nan)
    for i in range(n):
        idx = np.nonzero(d[i] < 0)[0]
        if len(idx):
            j = idx[0]
            if j > 0:
                a, b = d[i, j - 1], d[i, j]
                out[i] = zs[j - 1] + (zs[j] - zs[j - 1]) * (a / (a - b))
            else:
                out[i] = zs[0]
    return out


def nail_mesh(name, P, R, rad, f, thumb=False, free=0.30):
    X2, T2, Z2 = cols(R[2])
    L2 = (P[3] - P[2]).length
    rt = rad['tip']
    u0, u1 = 0.40 * L2, L2 - free * rt
    nu, ns = 16, 13
    verts, tt, ss = [], [], []
    uref = L2 - 1.05 * rt
    zref = None
    for iu in range(nu):
        t = iu / (nu - 1)
        u = u0 + (u1 - u0) * t
        r_here = np.interp(u, [0, 0.45 * L2, L2 - rt], [rad['ip' if thumb else 'dip'], rad['d'], rt])
        wf = 1.0 if t > 0.16 else math.sqrt(max(0.0, 1 - (1 - t / 0.16) ** 2)) * 0.75 + 0.25
        wn = 0.73 * r_here * wf
        s = np.linspace(-1, 1, ns)
        xs = s * wn
        uu = u - (u1 - u0) * 0.07 * (s ** 2) * (t ** 6)        # arched free edge
        uu = uu + (u1 - u0) * 0.05 * (s ** 2) * ((1 - t) ** 6)  # arched cuticle
        hs = []
        for k in range(ns):
            base = P[2] + T2 * float(uu[k])
            h = surface_height(f, base, X2, Z2, np.array([xs[k]]))[0]
            hs.append(h)
        hs = np.array(hs)
        if zref is None or u <= uref:
            href = hs
        if u > uref:
            # past the start of the fingertip dome: let the free edge run on instead of curling down
            dz = (u - uref) * 0.22
            hs = np.where(np.isnan(hs), -1, hs)
            hs = np.maximum(hs, href - dz)
        zref = 1
        lift = 0.00032 - 0.00055 * (np.abs(s) ** 4) - 0.00045 * max(0.0, 1 - t / 0.10)
        for k in range(ns):
            p = P[2] + T2 * float(uu[k]) + X2 * float(xs[k]) + Z2 * float(hs[k] + lift[k])
            verts.append(p)
            tt.append(t)
            ss.append(float(s[k]))
    faces = []
    for iu in range(nu - 1):
        for k in range(ns - 1):
            a = iu * ns + k
            faces.append((a, a + 1, a + ns + 1, a + ns))
    drop(name)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    at = me.attributes.new('nail_t', 'FLOAT', 'POINT')
    at.data.foreach_set('value', tt)
    a2 = me.attributes.new('nail_s', 'FLOAT', 'POINT')
    a2.data.foreach_set('value', ss)
    ob = bpy.data.objects.new(name, me)
    link(ob)
    # make sure the plate faces outward (+Z2)
    me.calc_normals_split() if hasattr(me, 'calc_normals_split') else None
    nrm = me.polygons[len(me.polygons) // 2].normal
    if Vector(nrm).dot(Z2) < 0:
        for poly in me.polygons:
            poly.flip()
    sol = ob.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.00045
    sol.offset = -1.0
    sol.use_even_offset = True
    try:
        me.shade_smooth()
    except Exception:
        pass
    return ob


# ---------------------------------------------------------------- materials
def _node(nt, kind, loc):
    n = nt.nodes.new(kind)
    n.location = loc
    return n


def _inp(node, *names):
    for nm in names:
        s = node.inputs.get(nm)
        if s is not None:
            return s
    raise KeyError(names)


def skin_material(name='BT_SkinMat', tone=(0.62, 0.37, 0.25), sss=0.0030):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    nt.nodes.clear()
    L = nt.links
    out = _node(nt, 'ShaderNodeOutputMaterial', (1300, 0))
    b = _node(nt, 'ShaderNodeBsdfPrincipled', (1000, 0))
    b.subsurface_method = 'RANDOM_WALK_SKIN'
    tc = _node(nt, 'ShaderNodeTexCoord', (-1300, 0))

    def attr(nm, y):
        a = _node(nt, 'ShaderNodeAttribute', (-1000, y))
        a.attribute_name = nm
        return a.outputs['Fac']

    def mixc(fac, c1, c2, y):
        mx = _node(nt, 'ShaderNodeMix', (300, y))
        mx.data_type = 'RGBA'
        if isinstance(fac, float):
            mx.inputs['Factor'].default_value = fac
        else:
            L.new(fac, mx.inputs['Factor'])
        for sock, c in ((mx.inputs[6], c1), (mx.inputs[7], c2)):
            if isinstance(c, tuple):
                sock.default_value = c + (1,) if len(c) == 3 else c
            else:
                L.new(c, sock)
        return mx.outputs[2]

    def math_(op, a, b2=None, y=0, x=0):
        n = _node(nt, 'ShaderNodeMath', (x, y))
        n.operation = op
        for i, v in enumerate((a, b2)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                L.new(v, n.inputs[i])
        return n.outputs[0]
    # blotchy colour variation (yellowish <-> pinkish)
    nz = _node(nt, 'ShaderNodeTexNoise', (-1000, 400))
    nz.inputs['Scale'].default_value = 38.0
    nz.inputs['Detail'].default_value = 4.0
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = _node(nt, 'ShaderNodeValToRGB', (-750, 400))
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.30, (tone[0] * 0.97, tone[1] * 0.98, tone[2] * 0.86, 1)
    cr.elements[1].position, cr.elements[1].color = 0.72, (tone[0] * 1.03, tone[1] * 0.95, tone[2] * 1.02, 1)
    L.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    # fine mottling
    nz2 = _node(nt, 'ShaderNodeTexNoise', (-1000, 650))
    nz2.inputs['Scale'].default_value = 420.0
    nz2.inputs['Detail'].default_value = 2.0
    L.new(tc.outputs['Object'], nz2.inputs['Vector'])
    mott = math_('MULTIPLY_ADD', nz2.outputs['Fac'], 0.10, y=650, x=-750)
    mott.node.inputs[2].default_value = 0.95
    c = mixc(1.0, ramp.outputs['Color'], ramp.outputs['Color'], 400)
    cm = _node(nt, 'ShaderNodeMix', (0, 650))
    cm.data_type = 'RGBA'
    cm.blend_type = 'MULTIPLY'
    cm.inputs['Factor'].default_value = 1.0
    L.new(ramp.outputs['Color'], cm.inputs[6])
    cc = _node(nt, 'ShaderNodeCombineColor', (-500, 650))
    for i in range(3):
        L.new(mott, cc.inputs[i])
    L.new(cc.outputs[0], cm.inputs[7])
    c = cm.outputs[2]
    # knuckles / fingertips redder, veins bluish
    c = mixc(math_('MULTIPLY', attr('red', 200), 0.85, y=200, x=0), c, (tone[0] * 0.92, tone[1] * 0.50, tone[2] * 0.46), 200)
    vf = math_('MULTIPLY', attr('vein', 0), 0.40, y=0, x=0)
    c = mixc(vf, c, (tone[0] * 0.62, tone[1] * 0.68, tone[2] * 0.95), 0)
    # crevices a bit darker and redder (pointiness)
    geo = _node(nt, 'ShaderNodeNewGeometry', (-1000, -200))
    pr = _node(nt, 'ShaderNodeMapRange', (-750, -200))
    pr.inputs['From Min'].default_value = 0.47
    pr.inputs['From Max'].default_value = 0.53
    pr.inputs['To Min'].default_value = 1.0
    pr.inputs['To Max'].default_value = 0.0
    L.new(geo.outputs['Pointiness'], pr.inputs['Value'])
    cav = math_('MULTIPLY', pr.outputs['Result'], 0.35, y=-200, x=-500)
    c = mixc(cav, c, (tone[0] * 0.80, tone[1] * 0.55, tone[2] * 0.52), -200)
    # wrinkle valleys: darker and redder (uses the same pattern as the bump, see below)
    wcol = _node(nt, 'ShaderNodeMix', (700, -100))
    wcol.data_type = 'RGBA'
    L.new(c, wcol.inputs[6])
    wcol.inputs[7].default_value = (tone[0] * 0.70, tone[1] * 0.40, tone[2] * 0.36, 1)
    c = wcol.outputs[2]
    L.new(c, _inp(b, 'Base Color'))
    _inp(b, 'Subsurface Weight').default_value = 1.0
    _inp(b, 'Subsurface Radius').default_value = (1.0, 0.40, 0.22)
    _inp(b, 'Subsurface Scale').default_value = sss
    _inp(b, 'IOR').default_value = 1.40
    _inp(b, 'Specular IOR Level').default_value = 0.42
    rn = _node(nt, 'ShaderNodeTexNoise', (-1000, -450))
    rn.inputs['Scale'].default_value = 160.0
    L.new(tc.outputs['Object'], rn.inputs['Vector'])
    rr = _node(nt, 'ShaderNodeMapRange', (-750, -450))
    rr.inputs['To Min'].default_value = 0.36
    rr.inputs['To Max'].default_value = 0.56
    L.new(rn.outputs['Fac'], rr.inputs['Value'])
    L.new(rr.outputs['Result'], _inp(b, 'Roughness'))
    try:
        _inp(b, 'Coat Weight').default_value = 0.08
        _inp(b, 'Coat Roughness').default_value = 0.32
        _inp(b, 'Sheen Weight').default_value = 0.0
        _inp(b, 'Sheen Roughness').default_value = 0.50
    except KeyError:
        pass
    # micro relief: pores + fine texture + knuckle wrinkles
    vor = _node(nt, 'ShaderNodeTexVoronoi', (-1000, -700))
    vor.inputs['Scale'].default_value = 2400.0
    L.new(tc.outputs['Object'], vor.inputs['Vector'])
    fine = _node(nt, 'ShaderNodeTexNoise', (-1000, -950))
    fine.inputs['Scale'].default_value = 1300.0
    fine.inputs['Detail'].default_value = 6.0
    L.new(tc.outputs['Object'], fine.inputs['Vector'])
    micro = math_('MULTIPLY_ADD', vor.outputs['Distance'], 0.5, y=-800, x=-750)
    L.new(fine.outputs['Fac'], micro.node.inputs[2])
    wob = _node(nt, 'ShaderNodeTexNoise', (-1000, -1200))
    wob.inputs['Scale'].default_value = 260.0
    L.new(tc.outputs['Object'], wob.inputs['Vector'])
    ph = math_('MULTIPLY_ADD', attr('ju', -1400), math.pi / 0.00115, y=-1300, x=-750)
    L.new(math_('MULTIPLY', wob.outputs['Fac'], 2.2, y=-1200, x=-750), ph.node.inputs[2])
    wr = math_('POWER', math_('ABSOLUTE', math_('SINE', ph, y=-1300, x=-550), y=-1300, x=-400), 0.45, y=-1300, x=-250)
    valley = math_('MULTIPLY', math_('SUBTRACT', 1.0, wr, y=-1450, x=-100), attr('wmask', -1700), y=-1450, x=50)
    L.new(math_('MULTIPLY', valley, 0.55, y=-1450, x=200), wcol.inputs['Factor'])
    wr = math_('MULTIPLY', wr, attr('wmask', -1550), y=-1300, x=-100)
    h = math_('MULTIPLY_ADD', wr, 2.5, y=-900, x=100)
    L.new(micro, h.node.inputs[2])
    bump = _node(nt, 'ShaderNodeBump', (600, -600))
    bump.inputs['Strength'].default_value = 0.20
    bump.inputs['Distance'].default_value = 0.00025
    L.new(h, bump.inputs['Height'])
    L.new(bump.outputs['Normal'], _inp(b, 'Normal'))
    L.new(b.outputs[0], out.inputs['Surface'])
    return m


def nail_material(name='BT_NailMat'):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    nt.nodes.clear()
    out = _node(nt, 'ShaderNodeOutputMaterial', (700, 0))
    b = _node(nt, 'ShaderNodeBsdfPrincipled', (400, 0))
    at = _node(nt, 'ShaderNodeAttribute', (-500, 100))
    at.attribute_name = 'nail_t'
    ramp = _node(nt, 'ShaderNodeValToRGB', (-200, 100))
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.74, 0.46, 0.42, 1)
    cr.elements[1].position = 0.22
    cr.elements[1].color = (0.68, 0.36, 0.33, 1)
    e = cr.elements.new(0.80)
    e.color = (0.70, 0.39, 0.35, 1)
    e = cr.elements.new(0.94)
    e.color = (0.86, 0.78, 0.68, 1)
    nt.links.new(at.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], _inp(b, 'Base Color'))
    _inp(b, 'Roughness').default_value = 0.40
    _inp(b, 'Subsurface Weight').default_value = 0.35
    _inp(b, 'Subsurface Radius').default_value = (1.0, 0.5, 0.35)
    _inp(b, 'Subsurface Scale').default_value = 0.0012
    try:
        _inp(b, 'Coat Weight').default_value = 0.12
        _inp(b, 'Coat Roughness').default_value = 0.25
    except KeyError:
        pass
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    return m


def build_nails(info, prefix='BT_Nail_', free=0.30, mat=None):
    out = []
    for f in FING:
        P, R = info['fingers'][f]
        rad = {k: v * SIZE[f] for k, v in FR.items()}
        fn = finger_field_fn(digit_prims(P, R, rad)[-3:], knuckle_prims(P, R, rad)[1:])
        out.append(nail_mesh(prefix + f, P, R, rad, fn, free=free))
    P, R = info['thumb']
    fn = finger_field_fn(digit_prims(P, R, TR, thumb=True)[-3:], knuckle_prims(P, R, TR, thumb=True)[1:])
    out.append(nail_mesh(prefix + 'thumb', P, R, TR, fn, thumb=True, free=free))
    if mat is not None:
        for ob in out:
            ob.data.materials.clear()
            ob.data.materials.append(mat)
    return out


# ---------------------------------------------------------------- per-vertex shading masks
def skin_attributes(ob, info):
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3).astype(np.float64)
    red = np.zeros(n)
    wm = np.zeros(n)
    ju = np.zeros(n)
    J = []
    for f in FING:
        P, R = info['fingers'][f]
        s = SIZE[f]
        for i, key, sig in ((1, 'pip', 0.0046), (2, 'dip', 0.0032)):
            Xa, Ta, Za = cols(R[i - 1])
            Xb, Tb, Zb = cols(R[i])
            X, T, Z = frame((Ta + Tb).normalized(), (Za + Zb).normalized())
            bend = math.degrees(Ta.angle(Tb))
            J.append((P[i], X, T, Z, FR[key] * s, sig, 1.0, 0.75, bend))
        X0, T0, Z0 = cols(R[0])
        J.append((P[0], X0, T0, Z0, FR['mcp'] * s, 0.0065, 0.35, 0.55, 0.0))
        X2, T2, Z2 = cols(R[2])
        J.append((P[3] - T2 * 0.0045, X2, T2, Z2, FR['tip'] * s, 0.0055, 0.0, 0.8, -1.0))
    P, R = info['thumb']
    for i, key, sig in ((1, 'mcp', 0.0050), (2, 'ip', 0.0042)):
        Xa, Ta, Za = cols(R[i - 1])
        Xb, Tb, Zb = cols(R[i])
        X, T, Z = frame((Ta + Tb).normalized(), (Za + Zb).normalized())
        J.append((P[i], X, T, Z, TR[key], sig, 1.0 if i == 2 else 0.6, 0.6, math.degrees(Ta.angle(Tb))))
    X2, T2, Z2 = cols(R[2])
    J.append((P[3] - T2 * 0.005, X2, T2, Z2, TR['tip'], 0.006, 0.0, 0.8, -1.0))
    for C, X, T, Z, r, sig, kw, kr, bend in J:
        d = co - np.array(C)
        a = d @ np.array(T)
        lat = d @ np.array(X)
        up = d @ np.array(Z)
        side = np.exp(-(lat / (0.78 * r)) ** 4)
        near = np.exp(-(np.maximum(np.abs(up) - 1.15 * r, 0.0) / (0.35 * r)) ** 2)
        dors = np.clip((up / r - 0.10) / 0.55, 0.0, 1.0) * near
        if bend < 0:
            red = np.maximum(red, kr * np.exp(-(a / sig) ** 2) * np.exp(-(lat / (1.2 * r)) ** 2) * near)
            continue
        m = np.exp(-(a / sig) ** 2) * side * dors
        w = m * kw * (1.0 - 0.5 * min(bend, 100.0) / 100.0)
        upd = w > wm
        wm = np.where(upd, w, wm)
        ju = np.where(upd, a + 0.30 * lat * lat / r, ju)
        red = np.maximum(red, kr * np.exp(-(a / (sig * 1.25)) ** 2) * np.exp(-(lat / r) ** 2) * dors)
    vein = np.zeros(n)
    for path in info.get('veins', []):
        if len(path) < 2:
            continue
        A = np.array([tuple(p) for p in path[:-1]])
        B = np.array([tuple(p) for p in path[1:]])
        for a, b in zip(A, B):
            ab = b - a
            L2 = float(ab @ ab) or 1e-12
            t = np.clip(((co - a) @ ab) / L2, 0, 1)
            d = np.linalg.norm(co - (a[None, :] + t[:, None] * ab[None, :]), axis=1)
            vein = np.maximum(vein, np.exp(-(d / 0.0016) ** 2))
    for nm, arr in (('red', red), ('wmask', wm), ('ju', ju), ('vein', vein)):
        at = me.attributes.get(nm) or me.attributes.new(nm, 'FLOAT', 'POINT')
        at.data.foreach_set('value', arr.astype(np.float32))
    return ob


# ---------------------------------------------------------------- render setup
def setup_render(samples=96, res=(900, 700), transparent=False, exposure=0.0):
    sc = activate()
    try:
        sc.render.engine = 'CYCLES'
    except TypeError as e:
        print('engine:', e)
    sc.cycles.device = 'GPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPTIX'
    except Exception:
        pass
    sc.cycles.max_bounces = 8
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'None'
    except TypeError:
        pass
    sc.view_settings.exposure = exposure
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.color_depth = '8'
    w = bpy.data.worlds.get('BT_World') or bpy.data.worlds.new('BT_World')
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.62, 0.64, 0.68, 1)
    bg.inputs['Strength'].default_value = 0.55
    sc.world = w
    return sc


def light(name, loc, target, power, size, color=(1.0, 0.97, 0.93)):
    drop(name)
    ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, 'AREA')
    ld.type = 'AREA'
    ld.energy = power
    ld.size = size
    ld.color = color
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    d = (Vector(target) - Vector(loc)).normalized()
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob


def camera(name, loc, target, lens=85.0, ortho=None, up='Y'):
    drop(name)
    cd = bpy.data.cameras.get(name) or bpy.data.cameras.new(name)
    if ortho:
        cd.type = 'ORTHO'
        cd.ortho_scale = ortho
    else:
        cd.type = 'PERSP'
        cd.lens = lens
    cd.clip_start, cd.clip_end = 0.005, 20.0
    ob = bpy.data.objects.new(name, cd)
    link(ob)
    ob.location = loc
    d = (Vector(target) - Vector(loc)).normalized()
    ob.rotation_euler = d.to_track_quat('-Z', up).to_euler()
    scene().camera = ob
    return ob


def render_to(path):
    sc = activate()
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True, scene=sc.name)
    return round(time.time() - t, 1)


# ---------------------------------------------------------------- the guitar stand-ins (shadow catchers)
# SVG geometry of the app (viewBox 1000 x 420): world X = svg_x * U, world Y = (svg_y - CY) * U,
# so the bass side is -Y. The camera looks down -Z; renders are flipped vertically afterwards.
U = 0.001
CY = 210.0
NUT, SADDLE, SCALE = 120.0, 880.0, 760.0
BODY = [[525, 0], [527, 46], [536, 88], [553, 113], [582, 126], [618, 128], [655, 120], [690, 108], [714, 106],
        [742, 117], [786, 146], [836, 166], [880, 172], [926, 163], [962, 136], [984, 96], [994, 48], [996, 0]]
FB_END = 642.0
TOP_Z = -0.006   # guitar top, below the fretboard surface (z = 0)


def fret_x(n):
    return NUT + SCALE * (1 - 2 ** (-n / 12.0))


def sp(x):
    return 12 + 4 * (x - NUT) / (SADDLE - NUT)


def str_y(st, x):
    return CY + (6 - st - 2.5) * sp(x)


def half_neck(x):
    return sp(x) * 2.5 + 8


def W(x, y, z=0.0):
    """svg point -> world"""
    return Vector((x * U, (y - CY) * U, z))


def catmull(pts, closed=True, steps=8):
    out = []
    n = len(pts)
    last = n if closed else n - 1
    for i in range(last):
        p0 = pts[(i - 1) % n] if closed else pts[max(0, i - 1)]
        p1, p2 = pts[i], pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed else pts[min(n - 1, i + 2)]
        for k in range(steps):
            t = k / steps
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    return out


def _slab(name, outline, z0, z1):
    """Closed prism from an svg outline (list of (x, y)) between heights z0 < z1."""
    drop(name)
    bm = bmesh.new()
    bot = [bm.verts.new(W(x, y, z0)) for x, y in outline]
    top = [bm.verts.new(W(x, y, z1)) for x, y in outline]
    n = len(outline)
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    link(ob)
    return ob


def guitar_catchers():
    activate()
    top = [(x, CY - hw) for x, hw in BODY]
    bot = [(x, CY + hw) for x, hw in BODY[1:-1]][::-1]
    body = _slab('BT_Body', catmull(top + bot, True, 6), TOP_Z - 0.10, TOP_Z)
    # neck: fretboard face at z=0, rounded back 28 mm deep
    drop('BT_Neck')
    bm = bmesh.new()
    rings = []
    xs = list(np.linspace(NUT - 6, FB_END, 60))
    nseg = 16
    for x in xs:
        hw = half_neck(min(max(x, NUT), FB_END))
        r = []
        r.append(bm.verts.new(W(x, CY - hw, 0.0)))
        r.append(bm.verts.new(W(x, CY + hw, 0.0)))
        for k in range(1, nseg):
            a = math.pi * k / nseg
            r.append(bm.verts.new(W(x, CY + hw * math.cos(a), -0.028 * math.sin(a))))
        rings.append(r)
    m = len(rings[0])
    for a, b in zip(rings[:-1], rings[1:]):
        for j in range(m):
            k = (j + 1) % m
            bm.faces.new((a[j], b[j], b[k], a[k]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new('BT_Neck')
    bm.to_mesh(me)
    bm.free()
    neck = bpy.data.objects.new('BT_Neck', me)
    link(neck)
    head = _slab('BT_Head', [(120, CY - 38), (106, CY - 58), (92, CY - 67), (30, CY - 72), (15, CY - 56), (14, CY + 56),
                             (30, CY + 72), (92, CY + 67), (106, CY + 58), (120, CY + 38)], -0.016, -0.002)
    for ob in (body, neck, head):
        ob.is_shadow_catcher = True
        ob.data.materials.clear()
    return body, neck, head


def ortho_cam(x0, y0, x1, y1, ppu):
    """Top-down camera over the svg rectangle (x0, y0)-(x1, y1); ppu = pixels per svg unit."""
    sc = activate()
    w, h = x1 - x0, y1 - y0
    c = W((x0 + x1) / 2, (y0 + y1) / 2, 1.0)
    cam = camera('BT_Cam', c, c - Vector((0, 0, 1)), ortho=max(w, h) * U)
    cam.rotation_euler = (0, 0, 0)
    sc.render.resolution_x = int(round(w * ppu))
    sc.render.resolution_y = int(round(h * ppu))
    return cam


def place(ob, origin, Xw, Yw, Zw, scale, mirror=False):
    """Put a hand built in its palm frame into the world: local x/y/z -> Xw/Yw/Zw (orthonormal)."""
    M = Matrix((Xw, Yw, Zw)).transposed().to_4x4() @ Matrix.Diagonal((scale, scale, scale, 1.0))
    M.translation = origin
    ob.matrix_world = M
    return M


def mirror_x(ob):
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co[0::3] *= -1
    me.vertices.foreach_set('co', co)
    for p in me.polygons:
        p.flip()
    me.update()


def debug_guitar(on=True):
    """on: visible wood-coloured stand-ins (for judging the look); off: invisible shadow catchers."""
    cols = {'BT_Body': (0.80, 0.52, 0.22), 'BT_Neck': (0.10, 0.045, 0.025), 'BT_Head': (0.10, 0.045, 0.025)}
    for nm, c in cols.items():
        ob = bpy.data.objects.get(nm)
        if ob is None:
            continue
        ob.is_shadow_catcher = not on
        ob.data.materials.clear()
        if on:
            m = bpy.data.materials.get('BT_Dbg_' + nm) or bpy.data.materials.new('BT_Dbg_' + nm)
            try:
                m.use_nodes = True
            except Exception:
                pass
            b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            b.inputs['Base Color'].default_value = c + (1,)
            b.inputs['Roughness'].default_value = 0.5
            ob.data.materials.append(m)
    # strings
    for st in range(1, 7):
        nm = 'BT_DbgStr%d' % st
        drop(nm)
        if not on:
            continue
        a = W(NUT, str_y(st, NUT), 0.004)
        b = W(SADDLE, str_y(st, SADDLE), 0.010)
        bm = bmesh.new()
        r = {6: 1.7, 5: 1.5, 4: 1.3, 3: 1.1, 2: 0.8, 1: 0.65}[st] * U
        loft(bm, [(a, Vector((0, 1, 0)), Vector((0, 0, 1)), r, r, r, 2.0), (b, Vector((0, 1, 0)), Vector((0, 0, 1)), r, r, r, 2.0)], n=8)
        me = bpy.data.meshes.new(nm)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(nm, me)
        link(ob)
        m = bpy.data.materials.get('BT_DbgStr') or bpy.data.materials.new('BT_DbgStr')
        try:
            m.use_nodes = True
        except Exception:
            pass
        b2 = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b2.inputs['Base Color'].default_value = (0.75, 0.62, 0.35, 1)
        b2.inputs['Metallic'].default_value = 1.0
        b2.inputs['Roughness'].default_value = 0.3
        me.materials.append(m)


def loft(bm, st, n=8):
    """Plain round tube through the station centres (used for the debug strings)."""
    a, b = st[0][0], st[-1][0]
    X, T, Z = frame(b - a, st[0][2])
    vr = []
    for c, _x, _z, w, td, tp, p in st:
        vr.append([bm.verts.new(c + X * (w * math.cos(2 * math.pi * i / n)) + Z * (w * math.sin(2 * math.pi * i / n))) for i in range(n)])
    for r1, r2 in zip(vr[:-1], vr[1:]):
        for j in range(n):
            k = (j + 1) % n
            bm.faces.new((r1[j], r2[j], r2[k], r1[k]))
    bm.faces.new(vr[0])
    bm.faces.new(list(reversed(vr[-1])))


def hand_object(pose, name, forearm=0.26, left=False, h=0.0006, short_nails=None):
    """Skin + nails for one pose, in the hand's own frame (parented to an empty that places it)."""
    ob, info = build_skin(pose, name=name, h=h, forearm=forearm)
    skin_attributes(ob, info)
    ob.data.materials.clear()
    ob.data.materials.append(skin_material())
    short = left if short_nails is None else short_nails
    nails = build_nails(info, prefix=name + '_Nail_', mat=nail_material(), free=0.22 if short else 0.05)
    if left:
        mirror_x(ob)
        for nl in nails:
            mirror_x(nl)
    root = bpy.data.objects.get(name + '_Root')
    if root is None:
        root = bpy.data.objects.new(name + '_Root', None)
        link(root)
    for o in [ob] + nails:
        o.parent = root
        o.matrix_parent_inverse = Matrix.Identity(4)
    return root, ob, nails, info


ELBOW_R = (1040, -100, -0.05)


def strum_hand(name, wrist, fdir, zhint, pose, scale=1.25, elbow=None, forearm=0.32):
    """Right (strumming) hand: wrist position (world), finger direction and back-of-hand hint (world)."""
    Yw = Vector(fdir).normalized()
    Zw = (Vector(zhint) - Yw * Yw.dot(Vector(zhint))).normalized()
    Xw = Yw.cross(Zw)
    R = Matrix((Xw, Yw, Zw)).transposed()
    elbow = elbow or W(*ELBOW_R)
    pose = dict(pose)
    pose['forearm'] = R.transposed() @ (elbow - wrist).normalized()
    root, skin, nails, info = hand_object(pose, name, forearm=forearm)
    place(root, wrist, Xw, Yw, Zw, scale)
    info['R'] = R
    info['wrist'] = wrist
    info['scale'] = scale
    return root, info


# ---------------------------------------------------------------- fretting hand (left hand) and its solver
FRET_SCALE = 1.32
STRUM_SCALE = 1.32
NECK_DEPTH = 0.028
FORE_L = Vector((0.35, 0.55, -0.75)).normalized()   # from the left wrist toward the elbow (world): down, toward the body, back


def tip_x(fr):
    return fret_x(fr) - (fret_x(fr) - fret_x(fr - 1)) * 0.30


def fret_frame(tilt=0.62, yaw=0.0):
    Xw = Vector((-1.0, 0.0, 0.0))
    Yw = Vector((0.0, -tilt, math.sqrt(max(0.0, 1 - tilt * tilt)))).normalized()
    if yaw:
        Rz = rot('Z', yaw)
        Xw, Yw = Rz @ Xw, Rz @ Yw
    Zw = Xw.cross(Yw)
    return Xw, Yw, Zw


class LeftPlace:
    """Maps right-model local points to the world for a mirrored (left) hand."""
    def __init__(self, origin, Xw, Yw, Zw, s):
        self.o, self.R, self.s = origin, Matrix((Xw, Yw, Zw)).transposed(), s
        self.Xw, self.Yw, self.Zw = Xw, Yw, Zw

    def pt(self, p):
        return self.o + self.R @ (Vector((-p.x, p.y, p.z)) * self.s)

    def dir(self, v):
        return (self.R @ Vector((-v.x, v.y, v.z))).normalized()

    def to_model(self, w):
        q = self.R.transposed() @ (w - self.o) / self.s
        return Vector((-q.x, q.y, q.z))

    def dir_to_model(self, w):
        q = self.R.transposed() @ w
        return Vector((-q.x, q.y, q.z)).normalized()


def neck_d(p):
    """Signed distance to the neck (rounded-rectangle cross-section), negative inside."""
    xs = p.x / U
    if xs < NUT - 4:
        return 1.0
    hw = half_neck(min(max(xs, NUT), FB_END)) * U
    r = 0.004
    qy = abs(p.y) - (hw - r)
    qz = abs(p.z + NECK_DEPTH / 2) - (NECK_DEPTH / 2 - r)
    return math.hypot(max(qy, 0.0), max(qz, 0.0)) + min(max(qy, qz), 0.0) - r


def nelder_mead(f, x0, step, iters=260):
    n = len(x0)
    pts = [list(x0)] + [[x0[j] + (step[j] if j == i else 0.0) for j in range(n)] for i in range(n)]
    vals = [f(p) for p in pts]
    for _ in range(iters):
        order = sorted(range(n + 1), key=lambda i: vals[i])
        pts = [pts[i] for i in order]
        vals = [vals[i] for i in order]
        c = [sum(p[j] for p in pts[:-1]) / n for j in range(n)]
        w = pts[-1]
        xr = [c[j] + (c[j] - w[j]) for j in range(n)]
        fr = f(xr)
        if fr < vals[0]:
            xe = [c[j] + 2.0 * (c[j] - w[j]) for j in range(n)]
            fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]:
            pts[-1], vals[-1] = xr, fr
        else:
            xc = [c[j] + 0.5 * (w[j] - c[j]) for j in range(n)]
            fc = f(xc)
            if fc < vals[-1]:
                pts[-1], vals[-1] = xc, fc
            else:
                b = pts[0]
                pts = [b] + [[b[j] + 0.5 * (p[j] - b[j]) for j in range(n)] for p in pts[1:]]
                vals = [vals[0]] + [f(p) for p in pts[1:]]
    i = min(range(n + 1), key=lambda k: vals[k])
    return pts[i], vals[i]


LIM = [(-22, 22), (-6, 92), (8, 112), (0, 85)]


def finger_samples(f, q, LP, rad=None):
    """World sample points (n x 3) and radii along a posed finger, for collision tests."""
    rad = rad or {k: v * SIZE[f] for k, v in FR.items()}
    P, R = finger_chain(f, q)
    pts, rr = [], []
    radii = (rad['p'], rad['m'], rad['d'])
    for i in range(3):
        for t in (0.15, 0.4, 0.65, 0.9):
            pts.append(tuple(LP.pt(P[i].lerp(P[i + 1], t))))
            rr.append(radii[i] * LP.s)
    return np.array(pts), np.array(rr), P, R


ORDER = {}   # finger -> x of its tip, for the fingers already placed (fretting hand)


def _order_cost(f, x):
    i = FING.index(f)
    c = 0.0
    for g2, x2 in ORDER.items():
        j = FING.index(g2)
        if j < i and x < x2 - 0.002:
            c += ((x2 - 0.002 - x) / 0.001) ** 2
        elif j > i and x > x2 + 0.002:
            c += ((x - x2 - 0.002) / 0.001) ** 2
    return c * 2.0


def _finger_cost(f, q, LP, target, mode, rad, others=None, band=None):
    pen = 0.0
    for (lo, hi), v in zip(LIM, q):
        if v < lo:
            pen += ((lo - v) / 3.0) ** 2
        elif v > hi:
            pen += ((v - hi) / 3.0) ** 2
    pts, rr, P, R = finger_samples(f, q, LP, rad)
    T2 = LP.dir(cols(R[2])[1])
    if mode == 'press':
        pp = LP.pt(press_point(P, R))
        dv = (pp - target) / 0.001
        if band:
            x0, x1 = band
            dx = (x0 - pp.x if pp.x < x0 else (pp.x - x1 if pp.x > x1 else 0.0)) / 0.001
            e2 = dx * dx + dv.y * dv.y + dv.z * dv.z + 0.015 * dv.x * dv.x
        else:
            e2 = (dv.x * 0.40) ** 2 + dv.y ** 2 + dv.z ** 2
        want = Vector((0.0, -0.45, -0.89))
        cost = e2 + 22.0 * (1.0 - T2.dot(want)) ** 2
    elif mode == 'flat':      # lying across the strings to mute them
        tip = LP.pt(P[3] - cols(R[2])[2] * 0.0045)
        e = (tip - target).length / 0.001
        cost = e * e + 30.0 * (T2.y + 1.0) ** 2
    else:                     # hovering: only the tip position matters, loosely
        e = (LP.pt(P[3]) - target).length / 0.001
        cost = 0.4 * e * e
    cost += ((q[3] - 0.70 * q[2]) / 22.0) ** 2 + (q[0] / 14.0) ** 2 + pen
    if ORDER and isinstance(LP, LeftPlace):
        cost += _order_cost(f, LP.pt(P[3]).x)
    # keep every bone outside the neck (the pressing fingertip itself may touch)
    for k in range(len(pts)):
        if mode == 'press' and k >= 10:
            continue
        d = neck_d(Vector(pts[k])) - rr[k] * 0.92
        if d < 0:
            cost += (d / 0.001) ** 2 * 40.0
    # and away from the fingers placed before
    if others is not None and len(others[0]):
        op, orr = others
        dd = np.linalg.norm(pts[:, None, :] - op[None, :, :], axis=2) - (rr[:, None] + orr[None, :]) * 0.80
        neg = dd[dd < 0]
        if len(neg):
            cost += float(np.sum((neg / 0.001) ** 2)) * 3.0
    return cost


def solve_finger(f, LP, target, mode='press', starts=None, others=None, band=None):
    rad = {k: v * SIZE[f] for k, v in FR.items()}
    best = (None, 1e18)
    starts = starts or [[0, 10, 60, 42], [0, 30, 80, 55], [-6, 20, 95, 65], [6, 40, 55, 38], [0, 0, 100, 70]]
    for x0 in starts:
        q, v = nelder_mead(lambda q: _finger_cost(f, q, LP, target, mode, rad, others, band), x0, [6, 12, 15, 12], 320)
        if v < best[1]:
            best = (q, v)
    return best


def _thumb_cost(q, LP, target):
    ab, op, roll, a1, a2 = q
    P, R = thumb_chain(q)
    tip = LP.pt(P[3] - cols(R[2])[2] * 0.004)
    e = (tip - target).length / 0.001
    cost = e * e + ((roll) / 25.0) ** 2 + ((a1 - 15) / 30.0) ** 2 + ((a2 - 15) / 30.0) ** 2
    for i, r in ((0, TR['base']), (1, TR['p']), (2, TR['d'])):
        for t in (0.3, 0.6, 0.95):
            p = LP.pt(P[i].lerp(P[i + 1], t))
            d = neck_d(p) - r * LP.s * 0.95
            if d < 0:
                cost += (d / 0.001) ** 2 * 40.0
    for lo, hi, v in ((-20, 80, ab), (-30, 60, op), (-40, 40, roll), (-10, 70, a1), (-10, 80, a2)):
        if v < lo:
            cost += ((lo - v) / 3.0) ** 2
        elif v > hi:
            cost += ((v - hi) / 3.0) ** 2
    return cost


def solve_thumb(LP, target):
    best = (None, 1e18)
    for x0 in ([30, 10, 0, 15, 15], [50, 25, 10, 10, 20], [15, 0, -10, 25, 10]):
        q, v = nelder_mead(lambda q: _thumb_cost(q, LP, target), x0, [10, 10, 10, 10, 10], 360)
        if v < best[1]:
            best = (q, v)
    return best


CHORDS = {
    'N': ('xxxxxx', 'xxxxxx'), 'Open': ('000000', '000000'), 'Em': ('022000', '023000'), 'Asus2': ('x02200', 'x02300'),
    'D': ('xx0232', 'xx0132'), 'Em7': ('022033', '012034'), 'G': ('320033', '210034'), 'Cadd9': ('x32033', 'x21034'),
    'Dsus4': ('xx0233', 'xx0134'), 'Am': ('x02210', 'x02310'), 'E': ('022100', '023100'), 'C': ('x32010', 'x32010'),
    'Dm': ('xx0231', 'xx0231'), 'Fmaj7': ('xx3210', 'xx3210'), 'E5': ('022xxx', '023xxx'), 'G5': ('355xxx', '134xxx'),
    'A5': ('x022xx', 'x023xx'), 'B5': ('x244xx', 'x134xx'), 'Cmaj7': ('x32000', 'x32000'), 'A7sus4': ('x02033', 'x01034'),
    'E7': ('020100', '020100'), 'D69': ('2x0200', '1x0200'),
}
FNAME = {1: 'index', 2: 'middle', 3: 'ring', 4: 'little'}
MOFF = {f: MCP[f][0] - MCP['middle'][0] for f in FING}   # right-model x offsets of the knuckles from the middle one


BANDS = {}


def fret_band(fr):
    a, b = fret_x(fr - 1), fret_x(fr)
    return ((b - (b - a) * 0.62) * U, (b - (b - a) * 0.12) * U)


def fret_targets(chord=None, note=None):
    targets = {}
    BANDS.clear()
    if chord and chord != 'N':
        f, fg = CHORDS[chord]
        for i, ch in enumerate(f):
            st = 6 - i
            if ch in 'x0':
                continue
            fr, n = int(ch), int(fg[i])
            x = tip_x(fr)
            targets[FNAME[n]] = W(x, str_y(st, x), 0.0022)
            BANDS[FNAME[n]] = fret_band(fr)
    if note:
        st, fr = note
        x = tip_x(fr)
        targets['index'] = W(x, str_y(st, x), 0.0022)
        BANDS['index'] = fret_band(fr)
    return targets


def _place(targets, prm, s):
    dxc, dy, zk, yaw, tilt = prm
    if targets:
        xc = sum(t.x - MOFF[f] * s for f, t in targets.items()) / len(targets)
    else:
        xc = tip_x(2) * U
    xc += dxc
    Xw, Yw, Zw = fret_frame(tilt, yaw)
    K = Vector((xc, half_neck(xc / U) * U + dy, zk))
    m = Vector(MCP['middle'])
    origin = K - (Xw * (-m.x) + Yw * m.y + Zw * m.z) * s
    return LeftPlace(origin, Xw, Yw, Zw, s)


def press_err(f, q, LP, target):
    """Distance (mm) of the pressing pad from its string, inside the allowed part of the fret space."""
    P, R = finger_chain(f, q)
    pp = LP.pt(press_point(P, R))
    x0, x1 = BANDS.get(f, (target.x, target.x))
    dx = x0 - pp.x if pp.x < x0 else (pp.x - x1 if pp.x > x1 else 0.0)
    return math.sqrt(dx * dx + (pp.y - target.y) ** 2 + (pp.z - target.z) ** 2) * 1000


def _solve_all(targets, LP, mute, warm=None, quick=False):
    pose, total, err = {}, 0.0, {}
    ORDER.clear()
    op, orr = np.zeros((0, 3)), np.zeros(0)
    # fingers pressing strings near the treble edge have the least room: place them first
    order = sorted([f for f in FING if f in targets], key=lambda g: -targets[g].y) + [f for f in FING if f not in targets]
    for f in order:
        kx = LP.pt(Vector(MCP[f])).x
        starts = None
        if warm is not None:
            starts = [list(warm[f]), [0, 20, 80, 55]] if quick else [list(warm[f]), [0, 10, 60, 42], [0, 30, 80, 55], [6, 40, 55, 38], [0, 5, 100, 70]]
        others = (op, orr)
        if f in targets:
            q, v = solve_finger(f, LP, targets[f], 'press', starts, others, BANDS.get(f))
            total += v
            err[f] = press_err(f, q, LP, targets[f])
        elif mute:
            xm = kx + 0.004
            q, v = solve_finger(f, LP, W(xm / U, CY - half_neck(xm / U) + 7, 0.0085), 'flat', starts, others)
            total += 0.3 * v
        else:
            hx = kx + 0.006
            st = {'index': 4.2, 'middle': 3.6, 'ring': 3.0, 'little': 2.2}[f]
            q, v = solve_finger(f, LP, W(hx / U, str_y(st, hx / U), 0.020), 'hover', starts, others)
            total += 0.1 * v
        pose[f] = tuple(q)
        pts, rr, Pq, _ = finger_samples(f, q, LP)
        ORDER[f] = LP.pt(Pq[3]).x
        op, orr = np.vstack([op, pts]), np.concatenate([orr, rr])
    # second sweep: every pressing finger again, now aware of all the others
    if targets and not quick:
        total = 0.0
        for f in sorted([g for g in FING if g in targets], key=lambda g: -err.get(g, 0)) * 2:
            rest = [finger_samples(g, pose[g], LP) for g in FING if g != f]
            others = (np.vstack([r[0] for r in rest]), np.concatenate([r[1] for r in rest]))
            ORDER.pop(f, None)
            q, v = solve_finger(f, LP, targets[f], 'press', [list(pose[f]), [0, 20, 80, 55]], others, BANDS.get(f))
            pose[f] = tuple(q)
            ORDER[f] = LP.pt(finger_chain(f, q)[0][3]).x
            total += v
            err[f] = press_err(f, q, LP, targets[f])
    return pose, total, err


def fret_pose(chord=None, note=None, s=FRET_SCALE, verbose=False, outer=36):
    targets = fret_targets(chord, note)
    mute = chord == 'N'
    prm0 = [0.0, 0.012, 0.000, 0.0, 0.45]
    LP = _place(targets, prm0, s)
    pose, total, err = _solve_all(targets, LP, mute)
    best = [prm0, pose, total, err]
    if targets and outer:
        def cost(prm):
            prm = list(prm)
            reg = (prm[0] / 0.03) ** 2 + ((prm[1] - 0.012) / 0.03) ** 2 + (prm[2] / 0.02) ** 2 + (prm[3] / 18.0) ** 2 + ((prm[4] - 0.45) / 0.25) ** 2
            if not (0.20 <= prm[4] <= 0.75) or prm[1] < -0.004:
                return 1e9
            LP2 = _place(targets, prm, s)
            ps, tot, er = _solve_all(targets, LP2, mute, warm=best[1], quick=True)
            c = tot + reg * 10.0
            if c < best[2]:
                best[:] = [prm, ps, c, er]
            return c
        nelder_mead(cost, prm0, [0.008, 0.006, 0.006, 6.0, 0.08], outer)
    prm = best[0]
    LP = _place(targets, prm, s)
    pose, total, err = _solve_all(targets, LP, mute, warm=best[1])
    tx = LP.pt(Vector(MCP['index'])).x - 0.002 * s
    qt, vt = solve_thumb(LP, W(tx / U, CY - 6, -NECK_DEPTH - 0.006))
    pose['thumb'] = tuple(qt)
    pose['forearm'] = LP.dir_to_model(FORE_L)
    if verbose:
        print('fret pose', chord, note, 'err mm', {k: round(v, 2) for k, v in err.items()}, 'placement', [round(v, 4) for v in prm], 'thumb', round(vt, 1))
    return pose, LP, err


def fret_hand(name, pose, LP, forearm=0.26):
    root, skin, nails, info = hand_object(pose, name, forearm=forearm, left=True)
    place(root, LP.o, LP.Xw, LP.Yw, LP.Zw, LP.s)
    return root, info
