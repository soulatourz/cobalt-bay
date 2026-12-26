# Garments for Cobalt Bay's people, built around the bind-pose bodies from build_people.py:
# hairstyles, shoes, an open jacket, skirts, caps and sunglasses. Each is skinned to the game's segments
# and carries the body's shape morphs (taken from the nearest point of the body) so it follows every body.
# Writes tools/mh/out/garments.npz for pack.py.
import os, sys, time
import numpy as np
from scipy.spatial import cKDTree
from body import B, NV, SEGW, unit
from build_people import FQ, F_ALL, MAT, USED, OUT, log
from render import quads_to_tris

Z = np.load(os.path.join(OUT, 'people_body.npz'))
MORPHS = ('heavy', 'slim', 'muscle', 'faceA', 'faceB', 'faceC', 'old', 'faceD', 'faceE')
FB = quads_to_tris(B.faces('body')[0])               # the body surface (full detail, no eyes/lashes)


# ---------- closest points on the body: transfer weights and morphs ----------
class Surface:
    def __init__(self, g):
        self.g = g
        self.V = Z[g + '_V']
        self.F = FB
        A, Bv, C = self.V[FB[:, 0]], self.V[FB[:, 1]], self.V[FB[:, 2]]
        self.A, self.Bv, self.C = A, Bv, C
        self.tree = cKDTree((A + Bv + C) / 3)
        self.D = {k: Z['%s_D_%s' % (g, k)] for k in MORPHS}

    def closest(self, P, k=24):
        """Closest point on the body for each of P: (triangle index, barycentric (n,3), distance)."""
        _, cand = self.tree.query(P, k=k)
        best_d = np.full(len(P), 1e9); best_t = np.zeros(len(P), int); best_b = np.zeros((len(P), 3))
        for j in range(k):
            t = cand[:, j]
            b, d = closest_on_tri(P, self.A[t], self.Bv[t], self.C[t])
            m = d < best_d
            best_d[m] = d[m]; best_t[m] = t[m]; best_b[m] = b[m]
        return best_t, best_b, best_d

    def sample(self, P, arrays, k=24):
        t, b, d = self.closest(P, k)
        tri = self.F[t]
        out = [(a[tri[:, 0]] * b[:, 0:1] + a[tri[:, 1]] * b[:, 1:2] + a[tri[:, 2]] * b[:, 2:3]) for a in arrays]
        return out, d


def closest_on_tri(P, A, Bv, C):
    """Vectorised closest point on triangles (Ericson). Returns barycentrics (n,3) and distances."""
    ab, ac, ap = Bv - A, C - A, P - A
    d1, d2 = (ab * ap).sum(1), (ac * ap).sum(1)
    bp = P - Bv; d3, d4 = (ab * bp).sum(1), (ac * bp).sum(1)
    cp = P - C; d5, d6 = (ab * cp).sum(1), (ac * cp).sum(1)
    va = d3 * d6 - d5 * d4; vb = d5 * d2 - d1 * d6; vc = d1 * d4 - d3 * d2
    n = len(P)
    bary = np.zeros((n, 3))
    done = np.zeros(n, bool)
    def setb(mask, u, v, w):
        m = mask & ~done
        bary[m, 0] = u[m] if np.ndim(u) else u; bary[m, 1] = v[m] if np.ndim(v) else v; bary[m, 2] = w[m] if np.ndim(w) else w
        done[m] = True
    one, zero = np.ones(n), np.zeros(n)
    setb((d1 <= 0) & (d2 <= 0), one, zero, zero)
    setb((d3 >= 0) & (d4 <= d3), zero, one, zero)
    with np.errstate(divide='ignore', invalid='ignore'):
        v = d1 / (d1 - d3)
        setb((vc <= 0) & (d1 >= 0) & (d3 <= 0), 1 - v, v, zero)
        setb((d6 >= 0) & (d5 <= d6), zero, zero, one)
        w = d2 / (d2 - d6)
        setb((vb <= 0) & (d2 >= 0) & (d6 <= 0), 1 - w, zero, w)
        w2 = (d4 - d3) / ((d4 - d3) + (d5 - d6))
        setb((va <= 0) & ((d4 - d3) >= 0) & ((d5 - d6) >= 0), zero, 1 - w2, w2)
        den = 1 / (va + vb + vc)
        vv, ww = vb * den, vc * den
        setb(np.ones(n, bool), 1 - vv - ww, vv, ww)
    bary = np.nan_to_num(bary)
    Q = A * bary[:, 0:1] + Bv * bary[:, 1:2] + C * bary[:, 2:3]
    return bary, np.linalg.norm(P - Q, axis=1)


def ray_mesh(o, dirs, V, F):
    """Distance along each ray from o to the farthest hit on the mesh (Moller-Trumbore), or nan."""
    A, Bv, C = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    e1, e2 = Bv - A, C - A
    out = np.full(len(dirs), np.nan)
    for i, d in enumerate(dirs):
        p = np.cross(d, e2)
        det = (e1 * p).sum(1)
        ok = np.abs(det) > 1e-12
        inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
        tv = o - A
        u = (tv * p).sum(1) * inv
        q = np.cross(tv, e1)
        v = (q * d).sum(1) * inv
        t = (e2 * q).sum(1) * inv
        hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0)
        if hit.any():
            out[i] = t[hit].max()
    return out


# ---------- a garment under construction ----------
class Mesh:
    def __init__(self):
        self.V, self.F, self.W, self.uvw, self.tone = [], [], [], [], []

    def add(self, V, F, W=None, uvw=None, tone=None):
        base = sum(len(v) for v in self.V)
        self.V.append(np.asarray(V, float)); self.F.append(np.asarray(F, int) + base)
        n = len(V)
        self.W.append(np.asarray(W, float) if W is not None else None)
        self.uvw.append(np.asarray(uvw, float) if uvw is not None else np.zeros((n, 3)))
        self.tone.append(np.asarray(tone, float) if tone is not None else np.zeros((n, 3)))
        return base

    def build(self):
        V = np.concatenate(self.V); F = np.concatenate(self.F)
        W = None if any(w is None for w in self.W) else np.concatenate(self.W)
        return V, F, W, np.concatenate(self.uvw), np.concatenate(self.tone)


def grid_faces(rows, cols, wrap=False, flip=False):
    """Quads of a rows x cols vertex grid (row-major), as triangles."""
    F = []
    cmax = cols if wrap else cols - 1
    for r in range(rows - 1):
        for c in range(cmax):
            c1 = (c + 1) % cols
            a, b, cc, d = r * cols + c, r * cols + c1, (r + 1) * cols + c1, (r + 1) * cols + c
            F += [[a, cc, b], [a, d, cc]] if not flip else [[a, b, cc], [a, cc, d]]
    return np.array(F)


def onehot(n, seg):
    W = np.zeros((n, 17)); W[:, seg] = 1; return W


def finish(name, g, V, F, W, uvw=None, tone=None, surf=None, morph=True, head_only=False, store=None):
    """Morph deltas from the nearest body point; skin weights given or transferred. Stores into `store`."""
    if surf is None:
        surf = SURF[g]
    arrays = [surf.D[k] for k in MORPHS] + ([SEGW] if W is None else [])
    vals, dist = surf.sample(V, arrays)
    D = {k: vals[i] for i, k in enumerate(MORPHS)}
    if W is None:
        W = vals[-1]
    if not morph:
        for k in D: D[k] = D[k] * 0
    if head_only:
        for k in ('heavy', 'slim', 'muscle'): D[k] = D[k] * 0
    # top 4 weights
    idx = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, idx, 1); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-9)
    q = np.round(ww * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    store[name] = dict(V=V, F=F, si=np.where(q > 0, idx, 0).astype(np.uint8), sw=np.clip(q, 0, 255).astype(np.uint8),
                       uvw=uvw if uvw is not None else np.zeros((len(V), 3)), tone=tone if tone is not None else np.zeros((len(V), 3)),
                       **{'d_' + k: D[k] for k in MORPHS})
    log('  %-16s %5d verts %5d tris  (body within %.3f..%.3f)' % (name, len(V), len(F), dist.min(), dist.max()))


SURF = {g: Surface(g) for g in ('m', 'f')}


def head_frame(g):
    V = Z[g + '_V']
    eL, eR = V[MAT == 1].mean(0), V[MAT == 2].mean(0)
    eyes = (eL + eR) / 2
    hv = np.where(SEGW[:, 2] > 0.95)[0]
    hv = hv[USED[hv] & (MAT[hv] == 0)]
    return V, eyes, hv


# ---------- hair ----------
def smooth01(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def interp_angle(table, phi):
    """Piecewise-linear lookup in |phi| (degrees, 0 front .. 180 back)."""
    a = np.abs(np.degrees(np.arctan2(np.sin(phi), np.cos(phi))))
    xs, ys = zip(*table)
    return np.interp(a, xs, ys)


HAIRLINE = {  # height of the hairline above the eyes (m) by angle round the head
    'm': [(0, 0.07), (30, 0.078), (55, 0.06), (72, 0.032), (80, -0.012), (86, -0.012), (92, 0.026), (105, 0.02), (125, -0.03), (150, -0.062), (180, -0.072)],
    'f': [(0, 0.064), (30, 0.062), (55, 0.05), (72, 0.03), (80, 0.012), (86, 0.012), (92, 0.026), (105, 0.016), (125, -0.03), (150, -0.066), (180, -0.078)],
}


class HeadRays:
    def __init__(self, g):
        V, eyes, hv = head_frame(g)
        self.g, self.eyes = g, eyes
        H = V[hv]
        top = H[H[:, 1] > eyes[1] - 0.02]
        self.c = np.array([0, eyes[1] + 0.01, (top[:, 2].max() + top[:, 2].min()) / 2])
        # head triangles only (fast rays)
        hs = np.zeros(NV, bool); hs[hv] = True
        tri = FB[hs[FB].all(1)]
        self.V, self.F = V, tri
        # the whole body too, for hair that falls past the neck
        self.FB = FB

    def scalp(self, theta, phi):
        d = np.stack([np.sin(theta) * np.sin(phi), np.cos(theta), np.sin(theta) * np.cos(phi)], -1)
        shp = d.shape[:-1]
        d = d.reshape(-1, 3)
        t = ray_mesh(self.c, d, self.V, self.F)
        # rays that miss (rare, at the very edge) borrow a neighbour's distance
        if np.isnan(t).any():
            ok = ~np.isnan(t); t[~ok] = np.interp(np.flatnonzero(~ok), np.flatnonzero(ok), t[ok])
        P = self.c + d * t[:, None]
        return P.reshape(shp + (3,)), d.reshape(shp + (3,))

    def hairline_theta(self, phi, extra=0.0):
        """Polar angle (from the top) where the scalp reaches the hairline height at azimuth phi."""
        target = self.eyes[1] + interp_angle(HAIRLINE[self.g], phi) + extra
        ths = np.linspace(0.05, 2.3, 60)
        P, _ = self.scalp(ths, np.full_like(ths, phi))
        y = P[:, 1]
        i = np.argmax(y < target)
        if i == 0:
            return ths[-1]
        f = (y[i - 1] - target) / max(y[i - 1] - y[i], 1e-9)
        return ths[i - 1] + (ths[i] - ths[i - 1]) * f

    def body_radius(self, phi, ys):
        """Horizontal distance from the body axis to the body surface at heights ys, toward azimuth phi."""
        d = np.array([np.sin(phi), 0, np.cos(phi)])
        out = []
        for y in ys:
            o = np.array([0, y, self.c[2]])
            t = ray_mesh(o, d[None], self.V_all(), self.FB)
            out.append(t[0] if not np.isnan(t[0]) else 0.0)
        return np.array(out)

    def V_all(self):
        return self.V


_CURL = np.random.default_rng(17)
_CURL_F = _CURL.normal(0, 1, (7, 3)); _CURL_F /= np.linalg.norm(_CURL_F, axis=1, keepdims=True)
_CURL_P = _CURL.uniform(0, 2 * np.pi, 7)
def unit_rows(A):
    return A / np.maximum(np.linalg.norm(A, axis=-1, keepdims=True), 1e-9)


def curl_noise(P, amp, period=0.026):
    """Bumps the size of curls: a few crossed sine waves, 0..amp."""
    k = 2 * np.pi / period
    n = sum(np.sin((P @ f) * k * (0.8 + 0.1 * i) + ph) for i, (f, ph) in enumerate(zip(_CURL_F, _CURL_P))) / len(_CURL_P)
    return (n[..., None] * 0.5 + 0.5) * amp


def hair_style(g, style, lod):
    """A hairstyle mesh: a shell over the scalp down to the hairline, plus a curtain, tail or bun."""
    H = HeadRays(g)
    ncol = {'near': 72, 'far': 24}[lod]
    nrow = {'near': 11, 'far': 4}[lod]
    phis = np.linspace(-np.pi, np.pi, ncol, endpoint=False) + np.pi / ncol
    M = Mesh()
    # thickness of the shell by style: (crown, front top, sides, back) in metres
    TH = {'buzz': (0.0028, 0.0028, 0.0022, 0.0022), 'short': (0.012, 0.016, 0.0055, 0.006), 'medium': (0.028, 0.036, 0.011, 0.012),
          'afro': (0.042, 0.04, 0.034, 0.036), 'long': (0.011, 0.012, 0.009, 0.01), 'bob': (0.012, 0.012, 0.01, 0.011),
          'ponytail': (0.006, 0.007, 0.005, 0.005), 'bun': (0.006, 0.007, 0.005, 0.005), 'pixie': (0.018, 0.024, 0.008, 0.008),
          'curly': (0.032, 0.036, 0.02, 0.022) if g == 'm' else (0.03, 0.03, 0.024, 0.026), 'wavy': (0.012, 0.013, 0.01, 0.011)}[style]
    rows, dirs_ = [], []
    ths = np.array([H.hairline_theta(p) for p in phis])
    ts = np.linspace(0, 1, nrow + 1)
    for j, t in enumerate(ts):
        theta = np.maximum(ths * t, 0.02)
        P, d = H.scalp(theta, phis)
        a = np.abs(np.arctan2(np.sin(phis), np.cos(phis))) / np.pi            # 0 front .. 1 back
        side = np.clip(1 - np.abs(a - 0.5) * 2, 0, 1)
        top = TH[0] * (1 - t) ** 1.2 + (TH[1] * (1 - a) + TH[3] * a) * (1 - (1 - t) ** 1.2)
        thick = top * (1 - side * smooth01(t * 1.6)) + TH[2] * side * smooth01(t * 1.6)
        thick = thick * (1 - smooth01((t - 0.78) / 0.22) * 0.97)
        rows.append(P + d * (thick[:, None] + 0.0015)); dirs_.append(d)
    R = np.array(rows)                                    # (nrow+1, ncol, 3)
    if style == 'curly':
        # tight curls: a lumpy surface, flattening out at the hairline
        D3 = np.array(dirs_)
        R = R + D3 * (curl_noise(R, 0.006 if g == 'm' else 0.008) * (1 - smooth01((ts[:, None, None] - 0.8) / 0.2)))
    if style == 'afro':
        # round the outline: smooth the outer radius over neighbours
        for _ in range(6):
            Rn = R.copy()
            Rn[1:-1] = (R[:-2] + R[2:] + np.roll(R, 1, 1)[1:-1] + np.roll(R, -1, 1)[1:-1]) / 4
            R = R * 0.5 + Rn * 0.5
    # the crown converges: one vertex for the first row
    Vg = R.reshape(-1, 3)
    F = grid_faces(nrow + 1, ncol, wrap=True)
    # strand directions: down the rows (crown to hairline)
    T = np.zeros_like(R)
    T[1:-1] = R[2:] - R[:-2]; T[0] = R[1] - R[0]; T[-1] = R[-1] - R[-2]
    T = T / np.maximum(np.linalg.norm(T, axis=-1, keepdims=True), 1e-9)
    if style == 'curly':
        T = unit_rows(T + _CURL.normal(0, 0.9, T.shape))
    u = np.broadcast_to((phis / (2 * np.pi) + 0.5)[None], R.shape[:2])
    v = np.broadcast_to(ts[:, None], R.shape[:2])
    edge = np.broadcast_to(smooth01((ts - 0.86) / 0.14)[:, None], R.shape[:2])
    tone = np.stack([u, v * 0.35, edge], -1).reshape(-1, 3)
    W = onehot(len(Vg), 2)
    M.add(Vg, F, W, T.reshape(-1, 3), tone)
    eyes_y = H.eyes[1]
    # ---- curtains (long, bob): from high on the head, over the shell, then falling free ----
    if style in ('long', 'bob', 'wavy') or (style == 'curly' and g == 'f'):
        long_ = style != 'bob'
        y_end_back = eyes_y - (0.36 if style in ('long', 'wavy') else 0.25 if style == 'curly' else 0.12)
        y_end_side = eyes_y - (0.17 if long_ else 0.105)
        cphi = phis[np.abs(phis) > np.radians(48)]
        cphi = np.sort(np.where(cphi < 0, cphi + 2 * np.pi, cphi))
        n_on, n_off = {'near': (6, 13), 'far': (2, 5)}[lod]
        cols = []
        for p in cphi:
            a = abs(np.arctan2(np.sin(p), np.cos(p))) / np.pi                    # 0 front .. 1 back
            th_h = H.hairline_theta(p)
            th0 = th_h * (0.32 + 0.3 * (1 - smooth01((a - 0.3) / 0.6)))          # starts near the crown at the back
            thetas = np.linspace(th0, th_h, n_on)
            P, d = H.scalp(thetas, np.full_like(thetas, p))
            on = P + d * (TH[2] + 0.006 + 0.004 * np.linspace(0, 1, n_on))[:, None]
            dirh = np.array([np.sin(p), 0, np.cos(p)])
            # below the hairline: clear the widest part of the head, the neck and the shoulders
            ths_ = np.linspace(th_h * 0.85, 1.8, 12)
            Ph, _ = H.scalp(ths_, np.full_like(ths_, p))
            r_head = ((Ph - H.c) * [1, 0, 1]) @ dirh
            r0 = max(r_head.max() + 0.014, ((on[-1] - H.c) * [1, 0, 1]) @ dirh)
            col = list(on)
            r_prev = ((on[-1] - H.c) * [1, 0, 1]) @ dirh
            if long_:
                # long hair: past the jaw every column swings round behind the shoulders and lies on the back
                # (a curtain about as wide as the head, not a cape out to the shoulder tips)
                y_end = y_end_back + 0.08 * (1 - smooth01((a - 0.27) / 0.73)) ** 1.5
                ys = np.linspace(on[-1][1], y_end, n_off + 1)[1:]
                pb = np.pi + (p - np.pi) * 0.3
                y_a, y_b = eyes_y - 0.05, eyes_y - 0.17
                for k, y in enumerate(ys):
                    f = (k + 1) / len(ys)
                    bl = smooth01((y_a - y) / (y_a - y_b))
                    pk = p + (pb - p) * bl
                    dk = np.array([np.sin(pk), 0, np.cos(pk)])
                    rb = H.body_radius(pk, [y])[0]
                    r = rb + 0.016
                    if y > eyes_y - 0.14:          # still beside the head: clear the jaw and the ear
                        Ph, _ = H.scalp(ths_, np.full_like(ths_, pk))
                        r = max(r, (((Ph - H.c) * [1, 0, 1]) @ dk).max() + 0.014)
                    r = r_prev + (r - r_prev) * min(1, 0.6 + 0.4 * f)
                    r_prev = r
                    rr = r
                    if style == 'wavy':
                        rr += 0.009 * np.sin((eyes_y - y) * 2 * np.pi / 0.075 + pk * 2.0) * smooth01(f * 2)
                    elif style == 'curly':
                        rr += 0.012 + 0.03 * f      # curls spring out and widen toward the ends
                    q = H.c + dk * rr
                    col.append([q[0], y, q[2]])
            else:
                y_end = y_end_side + (y_end_back - y_end_side) * smooth01((a - 0.56) / 0.2)
                ys = np.linspace(on[-1][1], y_end, n_off + 1)[1:]
                for k, y in enumerate(ys):
                    f = (k + 1) / len(ys)
                    r = r0 + 0.008 * f
                    r = r_prev + (r - r_prev) * min(1, 0.55 + 0.45 * f)           # ease out from the head
                    r -= 0.012 * smooth01((f - 0.7) / 0.3)                         # a bob tucks under at the ends
                    r_prev = r
                    q = H.c + dirh * r
                    col.append([q[0], y, q[2]])
            cols.append(col)
        C = np.array(cols, float).transpose(1, 0, 2)          # rows (down) x cols
        if style == 'curly':
            # the curtain in curls too, outward from the head's axis
            out_ = (C - H.c) * [1, 0, 1]
            out_ /= np.maximum(np.linalg.norm(out_, axis=-1, keepdims=True), 1e-9)
            C = C + out_ * curl_noise(C, 0.014)
        nr, nc = C.shape[:2]
        Vc = C.reshape(-1, 3)
        Fc = grid_faces(nr, nc, wrap=False)
        Tc = np.zeros_like(C); Tc[1:-1] = C[2:] - C[:-2]; Tc[0] = C[1] - C[0]; Tc[-1] = C[-1] - C[-2]
        Tc = Tc / np.maximum(np.linalg.norm(Tc, axis=-1, keepdims=True), 1e-9)
        if style == 'curly':
            Tc = unit_rows(Tc + _CURL.normal(0, 0.9, Tc.shape))      # curls catch the light every which way
        uu = np.broadcast_to((np.arange(nc) / max(nc - 1, 1))[None], (nr, nc))
        vv = np.broadcast_to(np.linspace(0, 1, nr)[:, None], (nr, nc))
        ends = np.maximum(smooth01((vv - 0.82) / 0.18), smooth01((np.abs(uu - 0.5) * 2 - 0.88) / 0.12))
        tc = np.stack([uu * 3.0, 0.2 + vv * 1.8, ends], -1).reshape(-1, 3)
        # head at the top, then the chest takes over below the neck so turning the head doesn't tear the hair
        y = Vc[:, 1]
        wh = smooth01((y - (eyes_y - 0.2)) / 0.1)
        Wc = np.zeros((len(Vc), 17)); Wc[:, 2] = wh; Wc[:, 1] = 1 - wh
        M.add(Vc, Fc, Wc, Tc.reshape(-1, 3), tc)
    # ---- ponytail ----
    if style == 'ponytail':
        th = H.hairline_theta(np.pi) * 0.55
        p0, d0 = H.scalp(np.array([th]), np.array([np.pi]))
        root = p0[0] + d0[0] * 0.01
        path = [root, root + [0, -0.02, -0.035], root + [0, -0.09, -0.05], root + [0, -0.17, -0.045], root + [0, -0.25, -0.03], root + [0, -0.3, -0.02]]
        rad = [0.02, 0.026, 0.024, 0.019, 0.012, 0.003]
        Vt, Ft, Tt, tt, Wt = tube(path, rad, {'near': 10, 'far': 5}[lod], eyes_y)
        M.add(Vt, Ft, Wt, Tt, tt)
    if style == 'bun':
        th = H.hairline_theta(np.pi) * 0.45
        p0, d0 = H.scalp(np.array([th]), np.array([np.pi]))
        cen = p0[0] + d0[0] * 0.03
        Vb_, Fb_ = sphere(cen, (0.042, 0.036, 0.034), {'near': 14, 'far': 6}[lod])
        Tb = np.cross(Vb_ - cen, [0, 1, 0]); Tb = Tb / np.maximum(np.linalg.norm(Tb, axis=1, keepdims=True), 1e-9)
        M.add(Vb_, Fb_, onehot(len(Vb_), 2), Tb, np.stack([np.zeros(len(Vb_)), np.full(len(Vb_), 0.4), np.zeros(len(Vb_))], 1))
    return M.build()


# ---------- V48, the barber's: more cuts ----------
# men: a textured crop, a quiff, slicked back, a side part, 360 waves, cornrows, locs, a man bun, long to the
# shoulders; women: box braids, a long bob, long with a fringe, an afro puff, a buzz cut, locs, cornrows
HAIR_M2 = ('crop', 'quiff', 'slick', 'sidepart', 'waves', 'cornrows', 'locs', 'manbun', 'long')
HAIR_F2 = ('braids', 'lob', 'bangs', 'puff', 'buzz', 'locs', 'cornrows')
TH2 = {'crop': (0.013, 0.016, 0.005, 0.006), 'quiff': (0.026, 0.062, 0.005, 0.006), 'slick': (0.011, 0.014, 0.006, 0.008),
       'sidepart': (0.015, 0.02, 0.006, 0.007), 'waves': (0.0042, 0.0042, 0.0036, 0.0036), 'cornrows': (0.0055, 0.0055, 0.005, 0.005),
       'locs': (0.004, 0.004, 0.0035, 0.0035), 'braids': (0.0035, 0.0035, 0.003, 0.003), 'manbun': (0.009, 0.011, 0.007, 0.008),
       'long': (0.012, 0.013, 0.01, 0.011), 'lob': (0.012, 0.013, 0.01, 0.011), 'bangs': (0.011, 0.012, 0.009, 0.01),
       'puff': (0.008, 0.009, 0.007, 0.008), 'buzz': (0.0028, 0.0028, 0.0022, 0.0022)}
PART_X = 0.036          # a side part: on the left of the head (+x)


def proj_tangent(d, v):
    """v in the plane square to each d (rows of unit vectors), normalised."""
    t = v - (d * v).sum(-1, keepdims=True) * d
    return unit_rows(t)


def thick2(style, t, a, side, front, x):
    TH = TH2[style]
    s16 = smooth01(t * 1.6)
    top = TH[0] * (1 - t) ** 1.2 + (TH[1] * (1 - a) + TH[3] * a) * (1 - (1 - t) ** 1.2)
    th = top * (1 - side * s16) + TH[2] * side * s16
    edge = smooth01((t - 0.78) / 0.22)
    taper = th * (1 - edge * 0.97)
    if style in ('crop', 'bangs'):
        # a blunt fringe over the forehead, as thick at its end as a few millimetres of hair
        fr = th + ((0.0055 if style == 'crop' else 0.0065) - th) * smooth01((t - 0.55) / 0.45)
        return taper * (1 - front) + fr * front
    if style == 'quiff':
        # the front stands up off the forehead and ends in a face a centimetre high
        fr = th * (1 - smooth01((t - 0.86) / 0.14) * 0.72)
        return taper * (1 - front) + fr * front
    if style == 'sidepart':
        # combed over from the part: full on the far side, thin along the part, lighter on the near side
        k = 0.45 + 0.55 * smooth01((PART_X - x) / 0.028)
        k = np.where(x > PART_X + 0.004, 0.7, k)
        return taper * (1 - (1 - k) * (1 - side) * (1 - edge))
    if style in ('waves', 'cornrows', 'locs', 'braids', 'buzz'):
        # close to the scalp, edged up crisp at the hairline
        return th * (1 - edge * 0.8)
    return taper


def shell2(H, style, lod):
    """The scalp shell for the new cuts: rows from the crown (t 0) to the hairline (t 1; a fringe runs on past it)."""
    ncol = {'near': 72, 'far': 24}[lod]
    nrow = {'near': 13, 'far': 5}[lod]
    phis = np.linspace(-np.pi, np.pi, ncol, endpoint=False) + np.pi / ncol
    a = np.abs(np.arctan2(np.sin(phis), np.cos(phis))) / np.pi            # 0 front .. 1 back
    side = np.clip(1 - np.abs(a - 0.5) * 2, 0, 1)
    front = 1 - smooth01((a - 0.16) / 0.14)
    ths = np.array([H.hairline_theta(p) for p in phis])
    if style == 'crop':
        # a straight fringe across the forehead (no corners showing at the temples), round to the sides
        fc = 1 - smooth01((a - 0.25) / 0.1)
        ths = np.array([H.hairline_theta(p, (0.052 - interp_angle(HAIRLINE[H.g], p)) * f) for p, f in zip(phis, fc)])
    ts = np.linspace(0, 1, nrow + 1)
    over = {'bangs': 0.4}.get(style, 0.0)
    rows, dirs_ = [], []
    for t in ts:
        theta = np.maximum(ths * t * (1 + over * front), 0.02)
        P, d = H.scalp(theta, phis)
        th = thick2(style, t, a, side, front, P[:, 0])
        od = d
        if style == 'quiff':
            # swept up off the forehead: the offset at the front turns upward
            k = (front * smooth01((t - 0.3) / 0.45))[:, None]
            od = unit_rows(d + np.array([0.0, 0.9, 0.0]) * k)
        rows.append(P + od * (th[:, None] + 0.0015)); dirs_.append(d)
    R = np.array(rows); D3 = np.array(dirs_)
    if style == 'crop':
        # texture: short pieces pushed about, flattening out at the edges
        R = R + D3 * (curl_noise(R, 0.0032, 0.019) * (1 - smooth01((ts[:, None, None] - 0.75) / 0.25)))
    # strand directions: down the rows (crown to hairline), or as the cut lies
    T = np.zeros_like(R)
    T[1:-1] = R[2:] - R[:-2]; T[0] = R[1] - R[0]; T[-1] = R[-1] - R[-2]
    T = unit_rows(T)
    if style in ('slick', 'manbun', 'puff'):
        T = proj_tangent(D3, np.array([0.0, -0.25, -1.0]))                 # combed straight back
    elif style == 'sidepart':
        lat = np.where(R[..., 0:1] > PART_X, 1.0, -1.0) * np.array([1.0, 0, 0]) + np.array([0, -0.35, -0.2])
        T = proj_tangent(D3, lat)
    elif style == 'quiff':
        T = -T                                                              # up and back from the forehead
    u = np.broadcast_to((phis / (2 * np.pi) + 0.5)[None], R.shape[:2])
    v = np.broadcast_to(ts[:, None], R.shape[:2])
    edge = np.broadcast_to(smooth01((ts - 0.86) / 0.14)[:, None], R.shape[:2])
    tone = np.stack([u, v * 0.35, edge], -1).reshape(-1, 3)
    return R.reshape(-1, 3), grid_faces(len(ts), len(phis), wrap=True), T.reshape(-1, 3), tone, phis


def curtain(H, g, style, lod, phis, side_th, y_back, y_side, long_):
    """Hair falling from high on the head past the hairline (the sides and back; the face stays clear): long hair
    swings round behind the shoulders, a bob or a long bob hangs straight and tucks under at the ends."""
    eyes_y = H.eyes[1]
    y_end_back, y_end_side = eyes_y - y_back, eyes_y - y_side
    cphi = phis[np.abs(phis) > np.radians(48)]
    cphi = np.sort(np.where(cphi < 0, cphi + 2 * np.pi, cphi))
    n_on, n_off = {'near': (6, 13), 'far': (2, 5)}[lod]
    cols = []
    for p in cphi:
        a = abs(np.arctan2(np.sin(p), np.cos(p))) / np.pi
        th_h = H.hairline_theta(p)
        th0 = th_h * (0.32 + 0.3 * (1 - smooth01((a - 0.3) / 0.6)))
        thetas = np.linspace(th0, th_h, n_on)
        P, d = H.scalp(thetas, np.full_like(thetas, p))
        on = P + d * (side_th + 0.006 + 0.004 * np.linspace(0, 1, n_on))[:, None]
        dirh = np.array([np.sin(p), 0, np.cos(p)])
        ths_ = np.linspace(th_h * 0.85, 1.8, 12)
        Ph, _ = H.scalp(ths_, np.full_like(ths_, p))
        r_head = ((Ph - H.c) * [1, 0, 1]) @ dirh
        r0 = max(r_head.max() + 0.014, ((on[-1] - H.c) * [1, 0, 1]) @ dirh)
        col = list(on)
        r_prev = ((on[-1] - H.c) * [1, 0, 1]) @ dirh
        if long_:
            y_end = y_end_back + 0.08 * (1 - smooth01((a - 0.27) / 0.73)) ** 1.5 * (y_back / 0.36)
            ys = np.linspace(on[-1][1], y_end, n_off + 1)[1:]
            pb = np.pi + (p - np.pi) * 0.3
            y_a, y_b = eyes_y - 0.05, eyes_y - 0.17
            for k, y in enumerate(ys):
                f = (k + 1) / len(ys)
                bl = smooth01((y_a - y) / (y_a - y_b))
                pk = p + (pb - p) * bl
                dk = np.array([np.sin(pk), 0, np.cos(pk)])
                r = H.body_radius(pk, [y])[0] + 0.016
                if y > eyes_y - 0.14:
                    Ph, _ = H.scalp(ths_, np.full_like(ths_, pk))
                    r = max(r, (((Ph - H.c) * [1, 0, 1]) @ dk).max() + 0.014)
                r = r_prev + (r - r_prev) * min(1, 0.6 + 0.4 * f)
                r_prev = r
                q = H.c + dk * r
                col.append([q[0], y, q[2]])
        else:
            y_end = y_end_side + (y_end_back - y_end_side) * smooth01((a - 0.56) / 0.2)
            ys = np.linspace(on[-1][1], y_end, n_off + 1)[1:]
            for k, y in enumerate(ys):
                f = (k + 1) / len(ys)
                r = r0 + 0.008 * f
                if y < eyes_y - 0.12:
                    # (a long bob reaches the shoulders: clear them)
                    r = max(r, H.body_radius(p, [y])[0] + 0.014)
                r = r_prev + (r - r_prev) * min(1, 0.55 + 0.45 * f)
                r -= 0.009 * smooth01((f - 0.75) / 0.25)
                r_prev = r
                q = H.c + dirh * r
                col.append([q[0], y, q[2]])
        cols.append(col)
    C = np.array(cols, float).transpose(1, 0, 2)
    nr, nc = C.shape[:2]
    Vc = C.reshape(-1, 3)
    Fc = grid_faces(nr, nc, wrap=False)
    Tc = np.zeros_like(C); Tc[1:-1] = C[2:] - C[:-2]; Tc[0] = C[1] - C[0]; Tc[-1] = C[-1] - C[-2]
    Tc = unit_rows(Tc)
    uu = np.broadcast_to((np.arange(nc) / max(nc - 1, 1))[None], (nr, nc))
    vv = np.broadcast_to(np.linspace(0, 1, nr)[:, None], (nr, nc))
    ends = np.maximum(smooth01((vv - 0.82) / 0.18), smooth01((np.abs(uu - 0.5) * 2 - 0.88) / 0.12))
    tc = np.stack([uu * 3.0, 0.2 + vv * 1.8, ends], -1).reshape(-1, 3)
    y = Vc[:, 1]
    wh = smooth01((y - (eyes_y - 0.2)) / 0.1)
    Wc = np.zeros((len(Vc), 17)); Wc[:, 2] = wh; Wc[:, 1] = 1 - wh
    return Vc, Fc, Wc, Tc.reshape(-1, 3), tc


def strand_tube(path, rad, seg, eyes_y, sid):
    """One lock or braid: a tube along the path; tone x is the strand's number plus the way round it, y the way
    along it (0.4 .. 1.6), z how near the end."""
    path = np.array(path, float)
    n = len(path)
    V, T, tone = [], [], []
    xprev = None
    for i, p in enumerate(path):
        a = path[max(0, i - 1)]; b = path[min(n - 1, i + 1)]
        t = unit(b - a)
        # a frame carried along the strand (no twisting where it bends)
        x = unit(np.cross(t, [0, 0, 1]) if abs(t[2]) < 0.9 else np.cross(t, [1, 0, 0])) if xprev is None else unit(xprev - t * (xprev @ t))
        xprev = x
        y = np.cross(t, x)
        for k in range(seg):
            ang = k / seg * 2 * np.pi
            V.append(p + (x * np.cos(ang) + y * np.sin(ang)) * rad[i])
            T.append(t); tone.append([sid + k / seg, 0.4 + i / (n - 1) * 1.2, max(0, (i - n + 2.5) / 1.5)])
    # a cap on the end (the tip of the lock)
    F = list(grid_faces(n, seg, wrap=True, flip=True))
    tip = len(V); V.append(path[-1] + unit(path[-1] - path[-2]) * rad[-1] * 0.6); T.append(T[-1]); tone.append([sid, 1.62, 1.0])
    for k in range(seg):
        F.append([(n - 1) * seg + k, tip, (n - 1) * seg + (k + 1) % seg])
    V = np.array(V)
    wh = smooth01((V[:, 1] - (eyes_y - 0.2)) / 0.1)
    W = np.zeros((len(V), 17)); W[:, 2] = wh; W[:, 1] = 1 - wh
    return V, np.array(F), np.array(T), np.array(tone), W


def strands(H, g, n, rad, lod, y_back, y_side, seed, end_k):
    """Locs or box braids: tubes rooted all over the scalp (a spiral, even by area), lying over the head to the
    hairline (the ones from the front go round to the sides, clear of the face), then falling to the shoulders or
    down the back, the higher roots over the lower."""
    rng = np.random.default_rng(seed)
    seg = {'near': 6, 'far': 4}[lod]
    eyes_y = H.eyes[1]
    M = Mesh()
    ks = np.arange(n)
    phis = (ks * 2.399963) % (2 * np.pi) - np.pi
    for i in range(n):
        p0 = phis[i]
        a0 = abs(np.arctan2(np.sin(p0), np.cos(p0))) / np.pi
        thh0 = H.hairline_theta(p0)
        frac = np.sqrt((i + 0.5) / n)
        th0 = 0.04 + thh0 * 0.9 * frac
        layer = 0.0025 + 0.006 * (1 - frac)          # (the higher roots lie on top)
        # (the ones from the front fall beside the face, not over it)
        pt = p0 if a0 > 0.25 else (np.sign(p0) if p0 != 0 else 1.0) * max(abs(p0), 0.8)
        on = []
        m = 6
        for j in range(m):
            f = j / (m - 1)
            p = p0 + (pt - p0) * smooth01(f * 1.15)
            th = th0 + (H.hairline_theta(p) * 0.97 - th0) * f
            P, d = H.scalp(np.array([th]), np.array([p]))
            on.append(P[0] + d[0] * (rad + layer + 0.0015))
        # falling: swinging round behind the shoulders below the jaw, clear of the head, jaw and body
        p = pt if pt > 0 else pt + 2 * np.pi
        a = abs(np.arctan2(np.sin(p), np.cos(p))) / np.pi
        y_end = eyes_y - (y_side + (y_back - y_side) * smooth01((a - 0.3) / 0.5)) + rng.uniform(-0.025, 0.02)
        nf = {'near': 8, 'far': 5}[lod]
        ys = np.linspace(on[-1][1], y_end, nf + 1)[1:]
        pb = np.pi + (p - np.pi) * 0.35
        y_a, y_b = eyes_y - 0.06, eyes_y - 0.18
        r_prev = (((on[-1] - H.c) * [1, 0, 1]) @ np.array([np.sin(p), 0, np.cos(p)]))
        path = list(on)
        ths_ = np.linspace(H.hairline_theta(p) * 0.85, 1.8, 10)
        jit = rng.normal(0, 0.0035, 2)
        for k, y in enumerate(ys):
            f = (k + 1) / len(ys)
            pk = p + (pb - p) * smooth01((y_a - y) / (y_a - y_b))
            dk = np.array([np.sin(pk), 0, np.cos(pk)])
            r = H.body_radius(pk, [y])[0] + rad + 0.012 + layer
            if y > eyes_y - 0.15:
                Ph, _ = H.scalp(ths_, np.full_like(ths_, pk))
                r = max(r, (((Ph - H.c) * [1, 0, 1]) @ dk).max() + rad + 0.01 + layer)
            r = r_prev + (r - r_prev) * min(1, 0.6 + 0.4 * f)
            r_prev = r
            q = H.c + dk * r
            path.append([q[0] + jit[0] * f, y, q[2] + jit[1] * f])
        nn = len(path)
        rr = np.full(nn, rad)
        rr[0] *= 0.8
        rr[-2:] *= [1 - 0.5 * end_k, 1 - end_k]
        V, F, T, tone, W = strand_tube(path, rr, seg, eyes_y, i)
        M.add(V, F, W, T, tone)
    return M


def hair_style2(g, style, lod):
    H = HeadRays(g)
    M = Mesh()
    V, F, T, tone, phis = shell2(H, style, lod)
    M.add(V, F, onehot(len(V), 2), T, tone)
    if style in ('long', 'lob', 'bangs'):
        L = {'long': (0.21, 0.15, True), 'lob': (0.21, 0.17, False), 'bangs': (0.36, 0.17, True)}[style]
        Vc, Fc, Wc, Tc, tc = curtain(H, g, style, lod, phis, TH2[style][2], L[0], L[1], L[2])
        M.add(Vc, Fc, Wc, Tc, tc)
    if style in ('locs', 'braids'):
        if style == 'locs':
            n, rad = ({'near': 72, 'far': 22}[lod], {'near': 0.0062, 'far': 0.0105}[lod])
            yb, ys = (0.3, 0.2) if g == 'm' else (0.38, 0.24)
            S = strands(H, g, n, rad, lod, yb, ys, 48, 0.25)
        else:
            n, rad = ({'near': 84, 'far': 26}[lod], {'near': 0.0044, 'far': 0.0078}[lod])
            S = strands(H, g, n, rad, lod, 0.44, 0.3, 49, 0.55)
        Vs, Fs, Ws, Ts, ts_ = S.build()
        M.add(Vs, Fs, Ws, Ts, ts_)
    if style in ('manbun', 'puff'):
        k, r = (0.36, (0.034, 0.03, 0.031)) if style == 'manbun' else (0.5, (0.072, 0.066, 0.066))
        th = H.hairline_theta(np.pi) * k
        p0, d0 = H.scalp(np.array([th]), np.array([np.pi]))
        cen = p0[0] + d0[0] * (r[2] * 0.85)
        Vb_, Fb_ = sphere(cen, r, {'near': 16 if style == 'puff' else 14, 'far': 6}[lod])
        nb = unit_rows(Vb_ - cen)
        if style == 'puff':
            Vb_ = Vb_ + nb * curl_noise(Vb_, 0.011, 0.03)
        Tb = np.cross(Vb_ - cen, [0, 1, 0]); Tb = unit_rows(Tb + (_CURL.normal(0, 0.8, Tb.shape) if style == 'puff' else 0))
        M.add(Vb_, Fb_, onehot(len(Vb_), 2), Tb, np.stack([np.zeros(len(Vb_)), np.full(len(Vb_), 0.3), np.zeros(len(Vb_))], 1))
    return M.build()


BEARD_LAYERS = 5        # (src/07_humanparts.js counts on this many)


def beard_shell(g, store):
    """V48: layers for the beard: the man's face from the cheeks down the jaw to under the chin, a millimetre off the
    skin, BEARD_LAYERS shells of it that the shader spreads out from the skin to the beard's length (none at its
    edges), the hairs thinning toward their tips. Its vertices are the body's own, so it takes the body's own morphs,
    the smile and the open mouth among them. tone: the layer plus how far it may stand off here, and the face map's
    uv (the beard's area and style are painted per pixel from that)."""
    from PIL import Image
    vid, Fn = Z[g + '_near_vid'], Z[g + '_near_faces']
    V = Z[g + '_V'][vid]
    fuv = Z[g + '_fuv'][vid]; fin = Z[g + '_finside'][vid]
    img = np.asarray(Image.open(os.path.join(OUT, 'face_%s.png' % g)).convert('RGB'), np.float32) / 255
    Bm = img[..., 2]
    h, w = Bm.shape
    ui = np.clip(np.round(fuv[:, 0] * (w - 1)).astype(int), 0, w - 1)
    vi = np.clip(np.round((1 - fuv[:, 1]) * (h - 1)).astype(int), 0, h - 1)
    m = np.where(fin & (MAT[vid] == 0), Bm[vi, ui], 0.0)
    sel = m[Fn].max(1) > 0.03
    used = np.zeros(len(V), bool); used[Fn[sel].ravel()] = True
    F = Fn[used[Fn].any(1)]
    keep = np.unique(F.ravel())
    remap = -np.ones(len(V), int); remap[keep] = np.arange(len(keep))
    F2 = remap[F]
    # normals from all the body's faces round each vertex
    tri = V[Fn]; fnrm = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, Fn[:, k], fnrm)
    N = unit_rows(N)[keep]
    V2 = V[keep] + N * 0.0012
    lift = smooth01((m[keep] - 0.04) / 0.45)
    T = proj_tangent(N, np.array([0.0, -1.0, 0.2]))
    W = SEGW[vid][keep]
    idx = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, idx, 1); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-9)
    q = np.round(ww * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    D = {k: Z['%s_D_%s' % (g, k)][vid][keep] for k in MORPHS + ('smile', 'mouth')}
    # (in BEARD_LAYERS shells, the skin out to the tips: tone x is the layer plus how far it may stand off here)
    n, NL = len(V2), BEARD_LAYERS
    tone1 = np.stack([lift * 0.999, fuv[keep, 0], fuv[keep, 1]], 1)
    tone = np.concatenate([tone1 + np.array([k, 0.0, 0.0]) for k in range(NL)])
    rep = lambda a: np.concatenate([a] * NL)
    store['beard_%s_near' % g] = dict(V=rep(V2), F=np.concatenate([F2 + k * n for k in range(NL)]),
                                     si=rep(np.where(q > 0, idx, 0).astype(np.uint8)), sw=rep(np.clip(q, 0, 255).astype(np.uint8)),
                                     uvw=rep(T), tone=tone, **{'d_' + k: rep(D[k]) for k in D})
    log('  %-16s %5d verts %5d tris (%d layers)' % ('beard_%s_near' % g, n * NL, len(F2) * NL, NL))


def tube(path, rad, seg, eyes_y):
    path = np.array(path, float)
    V, T, tone = [], [], []
    for i, p in enumerate(path):
        a = path[max(0, i - 1)]; b = path[min(len(path) - 1, i + 1)]
        t = unit(b - a)
        x = unit(np.cross(t, [0, 0, 1]) if abs(t[2]) < 0.9 else np.cross(t, [1, 0, 0]))
        y = np.cross(t, x)
        for k in range(seg):
            ang = k / seg * 2 * np.pi
            V.append(p + (x * np.cos(ang) + y * np.sin(ang)) * rad[i])
            T.append(t); tone.append([k / seg, 0.4 + i / (len(path) - 1) * 1.2, max(0, (i - len(path) + 2.5) / 1.5)])
    F = grid_faces(len(path), seg, wrap=True, flip=True)
    V = np.array(V)
    wh = smooth01((V[:, 1] - (eyes_y - 0.2)) / 0.1)
    W = np.zeros((len(V), 17)); W[:, 2] = wh; W[:, 1] = 1 - wh
    return V, F, np.array(T), np.array(tone), W


def sphere(c, r, n):
    V, F = [], []
    rows, cols = n // 2 + 1, n
    for i in range(rows):
        th = i / (rows - 1) * np.pi
        for j in range(cols):
            ph = j / cols * 2 * np.pi
            V.append(c + np.array([np.sin(th) * np.cos(ph) * r[0], np.cos(th) * r[1], np.sin(th) * np.sin(ph) * r[2]]))
    F = grid_faces(rows, cols, wrap=True, flip=True)
    return np.array(V), F


# ---------- shoes ----------
SHOE = {  # sole thickness, margin round the foot, toe taper, collar height at the heel (local y), shaft top (boots)
    'sneaker': dict(sole=0.026, margin=0.0075, taper=0.35, collar=-0.008, shaft=None, toe_lift=0.012),
    'dress': dict(sole=0.012, margin=0.0045, taper=0.75, collar=-0.022, shaft=None, toe_lift=0.006),
    'boot': dict(sole=0.022, margin=0.007, taper=0.4, collar=0.03, shaft=0.17, toe_lift=0.01),
    'flat': dict(sole=0.008, margin=0.0035, taper=0.55, collar=-0.03, shaft=None, toe_lift=0.004),
}


def shoe_style(g, style, lod):
    V = Z[g + '_V']; Wb = Z[g + '_bindW']; legT = Z[g + '_legT']
    S = SHOE[style]
    nring, nsl = {'near': (12, 13), 'far': (8, 6)}[lod]
    M = Mesh()
    for side in (0, 1):
        seg = 15 + side
        R = Wb[seg][:3, :3]; o = Wb[seg][:3, 3]
        sx = 1 if side == 0 else -1
        foot = (legT > 0.97) & (V[:, 0] * sx > 0) & USED & (MAT == 0)
        L = (V[foot] - o) @ R
        z0, z1 = L[:, 2].min() - 0.008, L[:, 2].max() + 0.012
        ground = L[:, 1].min() - 0.002
        zs = z0 + (z1 - z0) * (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, nsl)))   # denser at heel and toe
        rings = []
        for z in zs:
            sel = np.abs(L[:, 2] - z) < 0.016
            if sel.sum() < 4:
                sel = np.argsort(np.abs(L[:, 2] - z))[:12]
            xs, ys = L[sel, 0], L[sel, 1]
            f = (z - z0) / (z1 - z0)
            cx = (xs.max() + xs.min()) / 2
            hw = (xs.max() - xs.min()) / 2 + S['margin']
            # round the heel and the toe off
            hw *= np.sqrt(np.clip(1 - ((f - 0.42) / 0.58) ** 8, 0.05, 1)) * (1 - S['taper'] * 0.35 * smooth01((f - 0.78) / 0.22))
            top = ys.max() + S['margin'] + 0.004
            if f < 0.33:
                top = max(top, S['collar']) if S['shaft'] is None else max(top, S['collar'])
            bot = ground + S['toe_lift'] * smooth01((f - 0.8) / 0.2) + 0.004 * smooth01((0.08 - f) / 0.08)
            top = max(top, bot + S['sole'] + 0.012)
            ring = []
            for k in range(nring):
                a = k / nring * 2 * np.pi
                c, s_ = np.cos(a), np.sin(a)
                e = 2 / 3.2
                x = cx + hw * np.sign(c) * abs(c) ** e
                yy = (top + bot) / 2 + (top - bot) / 2 * np.sign(s_) * abs(s_) ** e
                ring.append([x, yy, z])
            rings.append(ring)
        Rg = np.array(rings)
        # close the ends with a centre point each
        Vl = Rg.reshape(-1, 3)
        F = grid_faces(nsl, nring, wrap=True)
        cap0 = len(Vl); Vl = np.vstack([Vl, Rg[0].mean(0) + [0, 0, -0.004], Rg[-1].mean(0) + [0, 0, 0.004]])
        caps = []
        for k in range(nring):
            k1 = (k + 1) % nring
            caps.append([cap0, k1, k])
            caps.append([cap0 + 1, (nsl - 1) * nring + k, (nsl - 1) * nring + k1])
        F = np.vstack([F, caps])
        # the right shoe is the mirror image: flip the winding
        tone = np.stack([Vl[:, 1] - ground, (Vl[:, 2] - z0) / (z1 - z0), Vl[:, 0] - (Rg[:, :, 0].mean())], 1)
        Wl = onehot(len(Vl), seg)
        parts = [(Vl, F, Wl, tone)]
        if S['shaft']:
            # a boot's shaft: a tube up the shin, riding on the shin
            yb = S['collar'] - 0.03
            nr = {'near': 6, 'far': 3}[lod]
            sh_rings = []
            for j, yy in enumerate(np.linspace(yb, S['shaft'], nr)):
                sel = (V[:, 0] * sx > 0) & USED & (MAT == 0) & (legT > 0.6) & (legT < 1.05)
                Ls = (V[sel] - o) @ R
                near_ = np.abs(Ls[:, 1] - yy) < 0.02
                if near_.sum() < 6:
                    near_ = np.argsort(np.abs(Ls[:, 1] - yy))[:20]
                xs, zs_ = Ls[near_, 0], Ls[near_, 2]
                cx, cz = (xs.max() + xs.min()) / 2, (zs_.max() + zs_.min()) / 2
                rx, rz = (xs.max() - xs.min()) / 2 + 0.008, (zs_.max() - zs_.min()) / 2 + 0.008
                sh_rings.append([[cx + rx * np.cos(k / nring * 2 * np.pi), yy, cz + rz * np.sin(k / nring * 2 * np.pi)] for k in range(nring)])
            Sr = np.array(sh_rings).reshape(-1, 3)
            Fs = grid_faces(nr, nring, wrap=True, flip=True)
            ts = np.stack([Sr[:, 1] - ground, np.full(len(Sr), 0.15), np.zeros(len(Sr))], 1)
            ws = smooth01((Sr[:, 1] - 0.0) / 0.08)
            Ws = np.zeros((len(Sr), 17)); Ws[:, seg] = 1 - ws; Ws[:, seg - 2] = ws
            parts.append((Sr, Fs, Ws, ts))
        for Vp, Fp, Wp, tp in parts:
            P = Vp @ R.T + o                                   # back to the bind pose
            Fp = Fp[:, [0, 2, 1]]                              # the loft winds clockwise: flip it
            M.add(P, Fp, Wp, np.zeros((len(P), 3)), tp)
    return M.build()


# ---------- an open jacket: the trunk and arms of the body, stood off and opened down the front ----------
import pymeshlab
def jacket(g, lod):
    V = Z[g + '_V']; armT = Z[g + '_armT']
    Fq, _ = B.faces('body')
    F = quads_to_tris(Fq)
    n = len(V)
    N = np.zeros((n, 3))
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3):
        np.add.at(N, F[:, k], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    x, y, z = V[:, 0], V[:, 1], V[:, 2]
    arm = armT > -1.5
    neckY = np.where(z > 0, 1.452 + 1.2 * x ** 2, 1.495)
    keep = (~arm & (y > 0.875) & (y < neckY)) | (arm & (armT < 0.975))
    keep &= (SEGW[:, 2] < 0.35)
    # the open front: the lapels part wide at the collar and hang a hand's width apart down to the hem
    def half_at(yy):
        return 0.045 + 0.02 * smooth01((1.36 - yy) / 0.16)
    opening = (z > 0.02) & (np.abs(x) < half_at(y)) & ~arm
    keep &= ~opening
    tri = F[keep[F].all(1)]
    off = 0.011 + 0.006 * smooth01((-z) / 0.08) + 0.004 * smooth01((y - 1.32) / 0.08) + np.where(arm, 0.002 + 0.006 * smooth01((armT - 0.85) / 0.12), 0)
    P = V + N * off[:, None]
    used = np.unique(tri)
    remap = -np.ones(n, int); remap[used] = np.arange(len(used))
    Vj = P[used].copy(); Fj = remap[tri]
    src0 = used
    # boundary vertices (edges used by one triangle)
    from collections import Counter
    E = Counter()
    for t_ in Fj:
        for i in range(3):
            a_, b_ = sorted((t_[i], t_[(i + 1) % 3])); E[(a_, b_)] += 1
    bnd = np.zeros(len(Vj), bool)
    for (a_, b_), c in E.items():
        if c == 1: bnd[a_] = bnd[b_] = True
    # snap the front edges onto a clean line
    yy = Vj[:, 1]
    front_edge = bnd & (Vj[:, 2] > 0.0) & (np.abs(Vj[:, 0]) < half_at(yy) + 0.03) & ~arm[src0] & (yy < 1.44)
    Vj[front_edge, 0] = np.sign(Vj[front_edge, 0]) * (half_at(yy[front_edge]) + 0.004)
    # below the waist the cloth hangs straight over the seat instead of following every curve
    adj = [[] for _ in range(len(Vj))]
    for t_ in Fj:
        for i in range(3):
            adj[t_[i]].append(t_[(i + 1) % 3]); adj[t_[i]].append(t_[(i + 2) % 3])
    low = (~arm[src0]) & (yy < 1.06) & ~bnd
    wlow = smooth01((1.06 - yy) / 0.12)
    for _ in range(40):
        avg = np.array([Vj[a_].mean(0) if a_ else Vj[i] for i, a_ in enumerate(adj)])
        Vj[low] = Vj[low] + (avg[low] - Vj[low]) * (0.5 * wlow[low, None])
    # keep it outside the body: push out along the body normal where it sank in
    body = SURF[g]
    t_, b_, d_ = body.closest(Vj)
    tri_ = body.F[t_]
    Q = body.V[tri_[:, 0]] * b_[:, 0:1] + body.V[tri_[:, 1]] * b_[:, 1:2] + body.V[tri_[:, 2]] * b_[:, 2:3]
    Nq = N[tri_[:, 0]] * b_[:, 0:1] + N[tri_[:, 1]] * b_[:, 1:2] + N[tri_[:, 2]] * b_[:, 2:3]
    Nq /= np.maximum(np.linalg.norm(Nq, axis=1, keepdims=True), 1e-9)
    depth = ((Vj - Q) * Nq).sum(1)
    need = depth < 0.008
    Vj[need] += Nq[need] * (0.008 - depth[need])[:, None]
    target = {'near': 3600, 'far': 700}[lod]
    ms = pymeshlab.MeshSet()
    ms.add_mesh(pymeshlab.Mesh(vertex_matrix=Vj, face_matrix=Fj))
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=target, preserveboundary=True, boundaryweight=4.0, preservenormal=True, preservetopology=True, optimalplacement=False, planarquadric=True, autoclean=True)
    m = ms.current_mesh()
    Vo, Fo = m.vertex_matrix(), m.face_matrix()
    idx = cKDTree(Vj).query(Vo)[1]
    src = src0[idx]
    edge_d = np.abs(np.abs(Vo[:, 0]) - half_at(Vo[:, 1]))
    tone = np.stack([np.where(arm[src], 9.0, edge_d), np.where(arm[src], armT[src], -1.0), Vo[:, 1]], 1)
    W = SEGW[src]
    return Vo, Fo, W, tone, src


# ---------- skirts: the MakeHuman skirt helper, flared into an A-line ----------
def skirt(g, lod, length=1.0, flare=0.22):
    V = Z[g + '_V']
    Fq, _ = B.faces('helper-skirt')
    F = quads_to_tris(Fq)
    used = np.unique(F)
    P = V[used].copy()
    remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
    F = remap[F]
    ytop, ybot = P[:, 1].max(), P[:, 1].min()
    t = (ytop - P[:, 1]) / (ytop - ybot)                      # 0 at the waist .. 1 at the hem
    # stretch or shorten, then flare out from the centre of the hips
    P[:, 1] = ytop - t * (ytop - ybot) * length
    cx, cz = 0.0, np.mean(P[:, 2])
    k = 1 + flare * t ** 1.4
    P[:, 0] = cx + (P[:, 0] - cx) * k
    P[:, 2] = cz + (P[:, 2] - cz) * (1 + flare * 0.8 * t ** 1.4) + 0.006
    # the waist sits snug a few mm off the body
    P[:, 0] *= 1.02; 
    # (the helper skirt was cut for MakeHuman's own figure: on ours the seat and the hips stand out through it.
    # Held clear of the body, then hung: below whatever stands out, the cloth falls straight on, front and back,
    # instead of tucking back in under it)
    body = SURF[g]
    Vb = body.V
    Nb = np.zeros_like(Vb)
    fn = np.cross(Vb[body.F[:, 1]] - Vb[body.F[:, 0]], Vb[body.F[:, 2]] - Vb[body.F[:, 0]])
    for k in range(3):
        np.add.at(Nb, body.F[:, k], fn)
    Nb /= np.maximum(np.linalg.norm(Nb, axis=1, keepdims=True), 1e-12)
    for _ in range(3):
        t_, b_, d_ = body.closest(P)
        tri_ = body.F[t_]
        Q = Vb[tri_[:, 0]] * b_[:, 0:1] + Vb[tri_[:, 1]] * b_[:, 1:2] + Vb[tri_[:, 2]] * b_[:, 2:3]
        Nq = Nb[tri_[:, 0]] * b_[:, 0:1] + Nb[tri_[:, 1]] * b_[:, 1:2] + Nb[tri_[:, 2]] * b_[:, 2:3]
        Nq /= np.maximum(np.linalg.norm(Nq, axis=1, keepdims=True), 1e-9)
        depth = ((P - Q) * Nq).sum(1)
        clear = 0.006 + 0.01 * smooth01(t / 0.25)        # (snug at the waistband, a finger's width lower down)
        need = depth < clear
        P[need] += Nq[need] * (clear[need] - depth[need])[:, None]
    cz2 = np.mean(P[:, 2])
    for sgn in (1, -1):
        side = (P[:, 2] - cz2) * sgn > 0.02
        idx = np.where(side)[0]
        tree = cKDTree(P[idx][:, [0, 1]])
        z = P[idx, 2] * sgn
        want = z.copy()
        for i, nb in enumerate(tree.query_ball_point(P[idx][:, [0, 1]], 0.12)):
            nb = np.array(nb)
            dy = P[idx[nb], 1] - P[idx[i], 1]
            nb = nb[dy > 0]
            if len(nb):
                want[i] = max(want[i], (z[nb] - 0.12 * (P[idx[nb], 1] - P[idx[i], 1]) - 0.5 * np.abs(P[idx[nb], 0] - P[idx[i], 0])).max())
        P[idx, 2] = want * sgn
    # skinning: the hips carry the top, each thigh pulls its own side lower down
    side = smooth01((P[:, 0] + 0.05) / 0.1)                  # 0 right .. 1 left
    leg = 0.8 * smooth01(t / 0.9) ** 1.2
    W = np.zeros((len(P), 17))
    W[:, 0] = 1 - leg; W[:, 11] = leg * side; W[:, 12] = leg * (1 - side)
    if lod == 'far':
        ms = pymeshlab.MeshSet()
        ms.add_mesh(pymeshlab.Mesh(vertex_matrix=P, face_matrix=F))
        ms.meshing_decimation_quadric_edge_collapse(targetfacenum=220, preserveboundary=True, boundaryweight=3.0, optimalplacement=False, autoclean=True)
        m = ms.current_mesh(); Vo, Fo = m.vertex_matrix(), m.face_matrix()
        idx = cKDTree(P).query(Vo)[1]
        return Vo, Fo, W[idx], np.stack([t[idx], np.zeros(len(idx)), np.zeros(len(idx))], 1)
    return P, F, W, np.stack([t, np.zeros(len(t)), np.zeros(len(t))], 1)


# ---------- caps ----------
def cap(g, style, lod):
    H = HeadRays(g)
    ey = H.eyes[1]
    ncol, nrow = {'near': (40, 7), 'far': (14, 3)}[lod]
    phis = np.linspace(-np.pi, np.pi, ncol, endpoint=False) + np.pi / ncol
    band = {'cap': [(0, 0.058), (60, 0.042), (95, 0.028), (140, 0.012), (180, 0.008)],
            'police': [(0, 0.052), (60, 0.05), (95, 0.046), (140, 0.04), (180, 0.04)],
            'beanie': [(0, 0.052), (60, 0.042), (95, 0.026), (140, 0.012), (180, 0.006)],
            'sunhat': [(0, 0.062), (60, 0.05), (95, 0.04), (140, 0.03), (180, 0.026)]}[style]
    def band_theta(p):
        target = ey + interp_angle(band, p)
        ths = np.linspace(0.05, 2.2, 50)
        P, _ = H.scalp(ths, np.full_like(ths, p))
        i = np.argmax(P[:, 1] < target)
        return ths[max(i, 1)]
    thb = np.array([band_theta(p) for p in phis])
    M = Mesh()
    rows = []
    for j in range(nrow + 1):
        t = j / nrow
        P, d = H.scalp(np.maximum(thb * t, 0.03), phis)
        thick = 0.009 + 0.012 * (1 - t) ** 2
        if style == 'beanie':
            # knit: a soft crown that slouches a little to the back, a folded cuff round the bottom
            back = np.clip(-np.cos(phis), 0, 1)
            # (thick enough to sit over any hair: long hair starts high on the head)
            thick = 0.023 + 0.008 * (1 - t) ** 2 * (0.6 + 0.6 * back) + 0.004 * smooth01((t - 0.7) / 0.1)
        elif style == 'sunhat':
            thick = 0.025 + 0.022 * (1 - t) ** 2
        rows.append(P + d * (thick[:, None] if np.ndim(thick) else thick))
    R = np.array(rows)
    if style == 'police':
        # a tall crown with a wide flat top, then the band
        top_y = ey + 0.135
        cen = H.c * [1, 0, 1]
        for j in range(nrow + 1):
            t = j / nrow
            q = R[j]
            radial = (q - cen) * [1, 0, 1]
            rr = np.linalg.norm(radial, axis=1, keepdims=True)
            dirh = radial / np.maximum(rr, 1e-9)
            r_band = np.linalg.norm((R[-1] - cen) * [1, 0, 1], axis=1, keepdims=True)
            r_new = r_band * (1.0 + 0.16 * smooth01((0.75 - t) / 0.4)) * np.where(t < 0.05, 0.0, 1.0) + r_band * 0.0
            y_new = np.where(t < 0.55, top_y - (0.55 - t) * 0.01, top_y - (t - 0.55) / 0.45 * (top_y - R[-1][:, 1]))
            R[j] = cen + dirh * np.maximum(r_new, 0.001) + np.stack([np.zeros(len(q)), y_new, np.zeros(len(q))], 1) * [1, 1, 1]
            R[j][:, 1] = y_new
    Vg = R.reshape(-1, 3)
    F = grid_faces(nrow + 1, ncol, wrap=True)
    tone = np.stack([np.zeros(len(Vg)), np.repeat(np.linspace(0, 1, nrow + 1), ncol), np.zeros(len(Vg))], 1)
    M.add(Vg, F, onehot(len(Vg), 2), np.zeros((len(Vg), 3)), tone)
    if style in ('beanie', 'sunhat'):
        if style == 'sunhat':
            # a wide brim all round, drooping a little toward its edge
            rim = R[-1]
            cen = H.c * [1, 0, 1]
            radial = (rim - cen) * [1, 0, 1]
            dirh = radial / np.maximum(np.linalg.norm(radial, axis=1, keepdims=True), 1e-9)
            kb = 5 if lod == 'near' else 2
            rowsB = [rim + dirh * (0.095 * i / kb) + np.array([0, -0.022 * (i / kb) ** 1.6, 0]) for i in range(kb + 1)]
            Pb = np.array(rowsB)
            top = Pb.reshape(-1, 3); bot = top + [0, -0.004, 0]
            Fb_ = grid_faces(kb + 1, ncol, wrap=True)
            Vb_ = np.vstack([top, bot]); Fb2 = np.vstack([Fb_, Fb_[:, [0, 2, 1]] + len(top)])
            tb = np.stack([np.full(len(Vb_), 1.0), np.tile(np.repeat(np.linspace(0, 1, kb + 1), ncol), 2), np.zeros(len(Vb_))], 1)
            M.add(Vb_, Fb2, onehot(len(Vb_), 2), np.zeros((len(Vb_), 3)), tb)
        return M.build()
    # the peak
    front = np.abs(phis) < np.radians(62)
    fp = phis[front]
    order = np.argsort(fp); fp = fp[order]
    rim = R[-1][front][order]
    L = (0.072 if style == 'cap' else 0.055) * np.cos(fp / np.radians(62) * np.pi / 2) ** 0.6
    tilt = np.radians(10 if style == 'cap' else 28)
    out_dir = np.stack([np.sin(fp), -np.tan(tilt) * np.ones_like(fp), np.cos(fp)], 1)
    k = 4 if lod == 'near' else 2
    rowsV = [rim + out_dir * (L * (i / k))[:, None] + np.array([0, -0.006 * (i / k) ** 2, 0]) for i in range(k + 1)]
    Pv = np.array(rowsV)
    top = Pv.reshape(-1, 3); bot = top + [0, -0.004, 0]
    nv = len(fp)
    Ft = grid_faces(k + 1, nv)
    Vv = np.vstack([top, bot]); Fv = np.vstack([Ft, Ft[:, [0, 2, 1]] + len(top)])
    tv = np.stack([np.full(len(Vv), 1.0), np.zeros(len(Vv)), np.zeros(len(Vv))], 1)
    M.add(Vv, Fv, onehot(len(Vv), 2), np.zeros((len(Vv), 3)), tv)
    return M.build()


# ---------- sunglasses ----------
def glasses(g, lod):
    V = Z[g + '_V']
    eL, eR = V[MAT == 1].mean(0), V[MAT == 2].mean(0)
    M = Mesh()
    nseg = 14 if lod == 'near' else 6
    for c in (eL, eR):
        cen = c + [0, 0.004, 0.0275]                # a lens sits about 13 mm in front of the cornea
        ang = np.linspace(0, 2 * np.pi, nseg, endpoint=False)
        w, h = 0.0255, 0.0195
        ring = np.stack([cen[0] + w * np.sign(np.cos(ang)) * np.abs(np.cos(ang)) ** 0.7, cen[1] + h * np.sign(np.sin(ang)) * np.abs(np.sin(ang)) ** 0.75, cen[2] - 0.004 * np.cos(ang) ** 2], 1)
        # the inner (nose) side stands a little further forward, clear of the bridge of the nose
        inner = np.clip(-(ring[:, 0] - cen[0]) * np.sign(cen[0]) / w, 0, 1)
        ring[:, 2] += 0.007 * inner ** 1.5 * (0.6 + 0.4 * np.clip((ring[:, 1] - cen[1]) / h + 0.5, 0, 1))
        # lens (a fan) and frame (a band round it)
        Vl = np.vstack([cen, ring]); Fl = np.array([[0, 1 + k, 1 + (k + 1) % nseg] for k in range(nseg)])
        M.add(Vl, Fl, onehot(len(Vl), 2), np.zeros((len(Vl), 3)), np.stack([np.full(len(Vl), 1.0), np.zeros(len(Vl)), np.zeros(len(Vl))], 1))
        outer = cen + (ring - cen) * np.where((ring[:, 1] > cen[1])[:, None], 1.15, 1.07) + [0, 0, 0.001]
        Vf = np.vstack([ring + [0, 0, 0.0015], outer]); Ff = []
        for k in range(nseg):
            k1 = (k + 1) % nseg
            Ff += [[k, nseg + k, nseg + k1], [k, nseg + k1, k1]]
        M.add(Vf, np.array(Ff), onehot(len(Vf), 2), np.zeros((len(Vf), 3)), np.zeros((len(Vf), 3)))
        # the arm back to the ear
        s = np.sign(cen[0])
        a0 = cen + [s * 0.031, 0.008, -0.004]; a1 = np.array([s * 0.074, c[1] + 0.004, c[2] - 0.095])
        Va = np.array([a0, a0 + [0, 0.004, 0], a1, a1 + [0, 0.004, 0]])
        Fa = np.array([[0, 2, 1], [1, 2, 3], [0, 1, 2], [1, 3, 2]])
        M.add(Va, Fa, onehot(4, 2), np.zeros((4, 3)), np.zeros((4, 3)))
    # the bridge
    b0, b1 = eR + [0.025, 0.012, 0.0345], eL + [-0.025, 0.012, 0.0345]
    Vb_ = np.array([b0, b1, b0 + [0, 0.003, 0], b1 + [0, 0.003, 0]])
    M.add(Vb_, np.array([[0, 1, 3], [0, 3, 2], [0, 3, 1], [0, 2, 3]]), onehot(4, 2), np.zeros((4, 3)), np.zeros((4, 3)))
    return M.build()


# ---------- a phone in the right hand ----------
def phone(g, lod, x_off=0.0, y_c=-0.092, z_c=0.0):
    """A phone lying in the right palm, rigid on the hand (segment 10). In the hand's bind frame x points out of
    the palm, -y runs down the fingers and z across the hand; the screen faces out of the palm. tone.x marks the
    screen (1) against the case (0)."""
    Wh = Z[g + '_bindW'][10]
    R, o = Wh[:3, :3], Wh[:3, 3]
    V = Z[g + '_V']
    hv = np.where(SEGW[:, 10] > 0.9)[0]
    hv = hv[USED[hv]]
    Lh = (V[hv] - o) @ R
    band = (Lh[:, 1] < -0.035) & (Lh[:, 1] > -0.075) & (np.abs(Lh[:, 2]) < 0.02)
    palm_x = np.percentile(Lh[band, 0], 97)
    k = 0.92 if g == 'f' else 1.0
    Ln, Wd, T, rc = 0.146 * k, 0.071 * k, 0.0085, 0.009
    cx = palm_x + T / 2 + 0.002 + x_off
    nc = 3 if lod == 'near' else 1
    # the outline: a rounded rectangle in (y, z)
    pts = []
    for cy_, cz_, a0 in ((Ln / 2 - rc, Wd / 2 - rc, 0), (-Ln / 2 + rc, Wd / 2 - rc, 90), (-Ln / 2 + rc, -Wd / 2 + rc, 180), (Ln / 2 - rc, -Wd / 2 + rc, 270)):
        for a in np.radians(np.linspace(a0, a0 + 90, nc + 1)):
            pts.append((cy_ + rc * np.cos(a), cz_ + rc * np.sin(a)))
    P2 = np.array(pts)
    n = len(P2)
    M = Mesh()
    W1 = lambda m: onehot(m, 10)
    def to_world(Lp):
        Lp = np.asarray(Lp, float)
        Lp = Lp + [0, y_c, z_c]
        return Lp @ R.T + o
    # sides (their own vertices so the shading stays crisp)
    xs = (cx - T / 2, cx + T / 2)
    Vs = np.array([[x, y, z] for x in xs for (y, z) in P2])
    Fs = []
    for i in range(n):
        j = (i + 1) % n
        Fs += [[i, j, n + j], [i, n + j, n + i]]
    M.add(to_world(Vs), np.array(Fs), W1(len(Vs)), None, np.zeros((len(Vs), 3)))
    # back: a fan
    Vb = np.vstack([[cx - T / 2, 0, 0], np.c_[np.full(n, cx - T / 2), P2]])
    Fb = np.array([[0, 1 + (i + 1) % n, 1 + i] for i in range(n)])
    M.add(to_world(Vb), Fb, W1(len(Vb)), None, np.zeros((len(Vb), 3)))
    # front: the bezel ring (case) and the screen inside it
    inner = P2 * [(Ln / 2 - 0.006) / (Ln / 2), (Wd / 2 - 0.0035) / (Wd / 2)]
    Vf = np.vstack([np.c_[np.full(n, cx + T / 2), P2], np.c_[np.full(n, cx + T / 2 + 0.0002), inner], [[cx + T / 2 + 0.0002, 0, 0]]])
    Ff = []
    for i in range(n):
        j = (i + 1) % n
        Ff += [[i, n + i, n + j], [i, n + j, j], [2 * n, n + j, n + i]]
    tone = np.zeros((len(Vf), 3)); tone[n:, 0] = 1
    # the screen's own coordinates (for its glow): y along, z across, -1..1
    tone[n:, 1] = np.r_[inner[:, 0], 0] / (Ln / 2); tone[n:, 2] = np.r_[inner[:, 1], 0] / (Wd / 2)
    M.add(to_world(Vf), np.array(Ff), W1(len(Vf)), None, tone)
    return M.build()


# ---------- things carried in the hands: an iced coffee (left), a shopping bag (right) ----------
def hand_frame(g, seg):
    Wh = Z[g + '_bindW'][seg]
    R, o = Wh[:3, :3], Wh[:3, 3]
    V = Z[g + '_V']
    hv = np.where(SEGW[:, seg] > 0.9)[0]
    hv = hv[USED[hv]]
    Lh = (V[hv] - o) @ R
    band = (Lh[:, 1] < -0.035) & (Lh[:, 1] > -0.075) & (np.abs(Lh[:, 2]) < 0.02)
    return R, o, Lh, band


def lathe(profile, nseg, axis_pts, frame_u, frame_v):
    """Surface of revolution: profile [(t, r)], axis from axis_pts(t); returns V (rows x nseg) and faces."""
    V = []
    for t, r in profile:
        c = axis_pts(t)
        for k in range(nseg):
            a = 2 * np.pi * k / nseg
            V.append(c + (np.cos(a) * frame_u + np.sin(a) * frame_v) * r)
    return np.array(V), grid_faces(len(profile), nseg, wrap=True)


def cup(g, lod):
    """An iced coffee held in the left hand (segment 9): a tapered clear cup with a domed lid and a straw, its
    axis across the hand so it stands upright when the forearm is level. tone: x 0 cup, 1 lid, 2 straw; y up it."""
    R, o, Lh, band = hand_frame(g, 9)
    palm_x = np.percentile(Lh[band, 0], 3)          # the left palm faces -x
    k = 1.0 if g == 'm' else 0.94
    H, r0, r1 = 0.125 * k, 0.03 * k, 0.042 * k
    cx = palm_x - r1 * 0.95
    c0 = np.array([cx, -0.07, -H * 0.5 + 0.012])     # bottom centre (local); the axis runs along +z
    ns = 14 if lod == 'near' else 7
    to_w = lambda L: np.asarray(L) @ R.T + o
    ax = lambda t: c0 + np.array([0, 0, t])
    eu, ev = np.array([1.0, 0, 0]), np.array([0, 1.0, 0])
    M = Mesh()
    prof = [(0.0, 0.0), (0.0, r0), (H * 0.35, r0 + (r1 - r0) * 0.35), (H, r1)]
    Vc, Fc = lathe(prof, ns, ax, eu, ev)
    tc = np.zeros((len(Vc), 3)); tc[:, 1] = np.repeat([p[0] / H for p in prof], ns)
    M.add(to_w(Vc), Fc, onehot(len(Vc), 9), None, tc)
    lid = [(H, r1 * 1.04), (H + 0.006, r1 * 1.0), (H + 0.018 * k, r1 * 0.7), (H + 0.024 * k, r1 * 0.25), (H + 0.025 * k, 0.0)]
    Vl, Fl = lathe(lid, ns, ax, eu, ev)
    tl = np.zeros((len(Vl), 3)); tl[:, 0] = 1
    M.add(to_w(Vl), Fl, onehot(len(Vl), 9), None, tl)
    st = [(H * 0.2, 0.0035), (H + 0.07 * k, 0.0035)]
    sax = lambda t: c0 + np.array([0.008, 0.004, t])
    Vs_, Fs_ = lathe(st, 6 if lod == 'near' else 4, sax, eu, ev)
    ts_ = np.zeros((len(Vs_), 3)); ts_[:, 0] = 2
    M.add(to_w(Vs_), Fs_, onehot(len(Vs_), 9), None, ts_)
    return M.build()


def shopping_bag(g, lod):
    """A paper shopping bag hanging from the right hand (segment 10) by its handles: the bag below the fingers,
    flat faces to the sides. tone: x 0 bag / 1 handles; y up the bag; z across."""
    R, o, Lh, band = hand_frame(g, 10)
    k = 1.0 if g == 'm' else 0.92
    Wd, Hh, Dd = 0.3 * k, 0.33 * k, 0.11 * k
    y_top = -0.135                                  # just below the curled fingers
    to_w = lambda L: np.asarray(L) @ R.T + o
    M = Mesh()
    # a box: x across (thin), z along the hand's width, -y down
    x0, x1 = 0.035 - Dd / 2, 0.035 + Dd / 2
    corners = np.array([[x, y, z] for y in (y_top - Hh, y_top) for z in (-Wd / 2, Wd / 2) for x in (x0, x1)])
    # 0..3 bottom ring, 4..7 top ring: (z-, x0), (z-, x1), (z+, x0), (z+, x1)
    F = np.array([[0, 1, 3], [0, 3, 2],                    # bottom
                  [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6],   # ends (z-) and (z+)
                  [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])  # sides (x0) and (x1)
    tone = np.zeros((8, 3)); tone[:, 1] = [0, 0, 0, 0, 1, 1, 1, 1]; tone[:, 2] = [0, 0, 1, 1, 0, 0, 1, 1]
    M.add(to_w(corners), F, onehot(8, 10), None, tone)
    # handles: two arcs from each long side's top up to the grip
    nh = 7 if lod == 'near' else 3
    for xs in (x0 + 0.004, x1 - 0.004):
        pts = []
        for i in range(nh):
            u = i / (nh - 1)
            z = (u - 0.5) * Wd * 0.45
            y = y_top + 0.065 * np.sin(np.pi * u)
            pts.append([xs, y, z])
        P = np.array(pts)
        Vh = np.vstack([P, P + np.array([0, -0.011, 0])])
        Fh = [[i, i + 1, nh + i + 1] for i in range(nh - 1)] + [[i, nh + i + 1, nh + i] for i in range(nh - 1)]
        th = np.tile([1.0, 1.0, 0.0], (len(Vh), 1))
        M.add(to_w(Vh), np.array(Fh), onehot(len(Vh), 10), None, th)
    return M.build()


# ---------- a backpack ----------
def ray_first(o, dirs, V, F):
    """Distance to the nearest hit along each ray (or nan)."""
    A, Bv, C = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    e1, e2 = Bv - A, C - A
    out = np.full(len(dirs), np.nan)
    for i, d in enumerate(dirs):
        p = np.cross(d, e2)
        det = (e1 * p).sum(1)
        ok = np.abs(det) > 1e-12
        inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
        tv = o[i] - A
        u = (tv * p).sum(1) * inv
        q = np.cross(tv, e1)
        v = (q * d).sum(1) * inv
        t = (e2 * q).sum(1) * inv
        hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0)
        if hit.any():
            out[i] = t[hit].min()
    return out


def backpack(g, lod):
    """A daypack on the upper back with two straps over the shoulders and under the arms, rigid on the torso.
    tone: x 0 pack / 1 straps; y up the pack (-1..1); z out from the back (0 against it .. 1 the outer face)."""
    V = Z[g + '_V']
    torso = np.where((SEGW[:, 1] + SEGW[:, 0] > 0.6) & USED & (MAT == 0))[0]
    tm = np.zeros(NV, bool); tm[torso] = True
    Ft = FB[tm[FB].all(1)]
    k = 1.0 if g == 'm' else 0.9
    W_, H_, D_ = 0.29 * k, 0.4 * k, 0.14 * k
    yc = 1.2 if g == 'm' else 1.23
    # the back under the pack: the most rearward point it has to clear
    xs = np.linspace(-W_ / 2 + 0.03, W_ / 2 - 0.03, 7); ys = np.linspace(yc - H_ / 2 + 0.04, yc + H_ / 2 - 0.04, 7)
    O = np.array([[x, y, 0.03] for x in xs for y in ys])
    t = ray_first(O, np.tile([0, 0, -1.0], (len(O), 1)), V, Ft)
    back_z = np.nanmin(0.03 - t)
    # the pack lies along the back: tilted to match its slope (scapulae to the small of the back)
    rows = []
    for y in ys:
        Oy = np.array([[x, y, 0.03] for x in xs])
        ty = ray_first(Oy, np.tile([0, 0, -1.0], (len(Oy), 1)), V, Ft)
        rows.append(np.nanmin(0.03 - ty))
    slope, icpt = np.polyfit(ys, rows, 1)
    tilt = np.arctan(slope)                    # negative: the top further back
    # the face against the back clears its most rearward point (relative to the slope)
    off = np.min(np.array(rows) - (icpt + slope * ys))
    zc = icpt + slope * yc + off - 0.012 - D_ / 2 * 0.35
    nu, nv = (16, 12) if lod == 'near' else (8, 6)
    M = Mesh()
    th = np.linspace(-np.pi / 2, np.pi / 2, nv + 1)
    ph = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    e = 0.28
    def sp(x):
        return np.sign(x) * np.abs(x) ** e
    pts, tone = [], []
    for a in th:
        for b_ in ph:
            n = np.array([np.cos(a) * np.cos(b_), np.sin(a), np.cos(a) * np.sin(b_)])
            q = sp(n) * [W_ / 2, H_ / 2, D_ / 2]
            # the side against the back is flatter, the outer face fuller toward the bottom
            if q[2] > 0:
                q[2] *= 0.35
            else:
                q[2] *= 1.0 + 0.15 * (-q[1] / (H_ / 2))
            y_ = q[1]
            q = np.array([q[0], q[1] * np.cos(tilt) - q[2] * np.sin(tilt), q[1] * np.sin(tilt) + q[2] * np.cos(tilt)])   # tilt < 0: top back
            pts.append(q + [0, yc, zc]); tone.append([0, y_ / (H_ / 2), np.clip(-n[2] * 0.5 + 0.5, 0, 1)])
    P = np.array(pts)
    F = []
    for i in range(nv):
        for j in range(nu):
            j1 = (j + 1) % nu
            a_, b2, c_, d_ = i * nu + j, i * nu + j1, (i + 1) * nu + j1, (i + 1) * nu + j
            F += [[a_, b2, c_], [a_, c_, d_]]
    F = np.array(F)
    # outward winding
    cen = P.mean(0)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if ((P[F].mean(1) - cen) * fn).sum() < 0:
        F = F[:, [0, 2, 1]]
    M.add(P, F, onehot(len(P), 1), None, np.array(tone))
    # straps: from the pack's top, over the trapezius, down the chest, under the arm and back to the pack's
    # lower corner, lying on the body (projected onto it) a little off the clothes
    face_z = lambda y: zc + D_ / 2 * 0.35 + (y - yc) * np.tan(tilt)
    y_top, y_bot = yc + H_ / 2 * 0.82, yc - H_ / 2 * 0.72
    fy = 0.02 if g == 'f' else 0.0
    body_path = [(140, 1.42 + fy), None, (58, 1.41 + fy), (50, 1.34 + fy), (56, 1.27 + fy), (70, 1.21), (90, 1.16), (115, 1.12)]
    ns = 4 if lod == 'near' else 1
    w = (0.042 if g == 'm' else 0.036) / 2
    for side in (1, -1):
        Q = [np.array([0.075 * side, y_top - 0.01, face_z(y_top - 0.01) + 0.004])]
        for item in body_path:
            if item is None:
                # over the top of the shoulder: straight down onto it
                xo = 0.118 * side if g == 'm' else 0.105 * side
                tt = ray_first(np.array([[xo, 1.75, -0.012]]), np.array([[0, -1.0, 0]]), V, FB)[0]
                Q.append(np.array([xo, 1.75 - tt, -0.012]))
                continue
            a, y = item
            phi = np.radians(a) * side
            d = np.array([np.sin(phi), 0, np.cos(phi)])
            tt = ray_first(np.array([[0, y, 0.0]]), d[None], V, Ft)[0]
            if np.isnan(tt):
                continue
            Q.append(np.array([0, y, 0.0]) + d * tt)
        Q.append(np.array([0.115 * side, y_bot + 0.02, face_z(y_bot + 0.02) + 0.004]))
        Q = np.array(Q)
        dense = []
        for i in range(len(Q) - 1):
            for f in np.linspace(0, 1, ns + 1)[:-1]:
                dense.append(Q[i] * (1 - f) + Q[i + 1] * f)
        dense.append(Q[-1])
        Q = np.array(dense)
        for _ in range(3):
            Q[1:-1] = Q[1:-1] * 0.5 + (Q[:-2] + Q[2:]) * 0.25
        # onto the body, then out along its normal (the two ends stay on the pack)
        tri, bary, dist = SURF[g].closest(Q)
        fa = FB[tri]
        Pc = (V[fa] * bary[:, :, None]).sum(1)
        nrm = np.cross(V[fa[:, 1]] - V[fa[:, 0]], V[fa[:, 2]] - V[fa[:, 0]])
        nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
        radial = (Pc - [0, 0, 0]) * [1, 0, 1] + [0, 0.25, 0] * (Pc[:, 1:2] > 1.4)
        nrm[(nrm * radial).sum(1) < 0] *= -1
        inner = np.ones(len(Q), bool); inner[[0, -1]] = False
        Q[inner] = Pc[inner] + nrm[inner] * 0.014
        tng = np.gradient(Q, axis=0)
        bn = np.cross(tng, nrm); bn /= np.maximum(np.linalg.norm(bn, axis=1, keepdims=True), 1e-9)
        Vs = np.vstack([Q - bn * w, Q + bn * w])
        n = len(Q)
        Fs = [[i, i + 1, n + i + 1] for i in range(n - 1)] + [[i, n + i + 1, n + i] for i in range(n - 1)]
        tn = np.zeros((len(Vs), 3)); tn[:, 0] = 1
        tn[:, 1] = np.r_[np.linspace(0, 1, n), np.linspace(0, 1, n)]
        M.add(Vs, np.array(Fs), onehot(len(Vs), 1), None, tn)
    return M.build()


# ---------- trouser legs that hang ----------
def trousers(g, lod):
    """Straight trouser legs from mid-thigh to the top of the shoe. The painted trousers hug the leg; these
    stand off it below the knee the way real trousers do. Rings round each leg's bone axis, following the leg's
    own cross-section near the top and opening to a straight tube toward the hem. tone: x legT, y round the leg."""
    Wb = Z[g + '_bindW']
    V = Z[g + '_V']
    nseg, nring = (16, 13) if lod == 'near' else (8, 5)
    r_hem = 0.057 if g == 'm' else 0.052
    M = Mesh()
    for side in (0, 1):
        hip, knee, ankle = Wb[11 + side][:3, 3], Wb[13 + side][:3, 3], Wb[15 + side][:3, 3]
        legm = (SEGW[:, [11 + side, 13 + side]].sum(1) > 0.5) & USED & (MAT == 0)
        Fl = FB[legm[FB].all(1)]
        t_rings = np.linspace(0.42, 1.06, nring)
        rings, prof = [], None
        for k, lt in enumerate(t_rings):
            if lt <= 0.5:
                c = hip + (knee - hip) * (lt / 0.5); d = unit(knee - hip)
            else:
                c = knee + (ankle - knee) * ((lt - 0.5) / 0.5); d = unit(ankle - knee)
            if 0.44 < lt < 0.56:
                d = unit(unit(knee - hip) * (0.56 - lt) / 0.12 + unit(ankle - knee) * (lt - 0.44) / 0.12)
            u = unit(np.cross(d, [0, 0, 1.0])); v = np.cross(d, u)
            angs = np.linspace(0, 2 * np.pi, nseg, endpoint=False)
            dirs = np.array([np.cos(a) * u + np.sin(a) * v for a in angs])
            if lt <= 0.95:
                rb = ray_first(np.tile(c, (nseg, 1)), dirs, V, Fl)
                rb = np.where(np.isnan(rb), np.nanmean(rb) if not np.all(np.isnan(rb)) else 0.05, rb)
                # cloth is smoother than the leg under it
                for _ in range(3):
                    rb = rb * 0.5 + (np.roll(rb, 1) + np.roll(rb, -1)) * 0.25
                prof = rb
            rb = prof
            ease = 0.0105 + 0.005 * smooth01((lt - 0.45) / 0.3)
            rmin = r_hem * smooth01((lt - 0.52) / 0.33)
            r = np.maximum(rb + ease, rmin)
            # toward the hem the tube settles to a round opening
            r = r * (1 - 0.6 * smooth01((lt - 0.7) / 0.3)) + max(r.mean(), rmin) * 0.6 * smooth01((lt - 0.7) / 0.3)
            rings.append(c + dirs * r[:, None])
        R = np.array(rings)
        Vt = R.reshape(-1, 3)
        Ft = grid_faces(nring, nseg, wrap=True)
        # outward winding
        cen = R.mean(1)
        fc = Vt[Ft].mean(1)
        fn = np.cross(Vt[Ft[:, 1]] - Vt[Ft[:, 0]], Vt[Ft[:, 2]] - Vt[Ft[:, 0]])
        ring_of = Ft[:, 0] // nseg
        if ((fc - cen[ring_of]) * fn).sum() < 0:
            Ft = Ft[:, [0, 2, 1]]
        lt_v = np.repeat(t_rings, nseg)
        Wt = np.zeros((len(Vt), 17))
        wk = smooth01((lt_v - 0.44) / 0.12)
        Wt[:, 11 + side] = 1 - wk; Wt[:, 13 + side] = wk
        tone = np.stack([lt_v, np.tile(np.arange(nseg) / nseg, nring), np.zeros(len(Vt))], 1)
        M.add(Vt, Ft, Wt, None, tone)
    return M.build()


# ---------- a hoodie's hood ----------
def hood(g, lod):
    """The hood of a hoodie lying down: a soft roll round the back of the neck from collarbone to collarbone, the
    hood itself lying on the upper back, and two drawstrings. Rigid on the torso.
    tone: x 0 roll / 1 hood panel / 2 strings; y along."""
    V = Z[g + '_V']
    torso = np.where((SEGW[:, 1] + SEGW[:, 0] > 0.6) & USED & (MAT == 0))[0]
    tm = np.zeros(NV, bool); tm[torso] = True
    Ft = FB[tm[FB].all(1)]
    k = 1.0 if g == 'm' else 0.92
    M = Mesh()
    # the roll: an oval round the base of the neck, coming forward and down to the collarbones, pushed out
    # wherever the body would poke through it
    y0 = 1.452 if g == 'm' else 1.47
    rx, rz, cz = (0.083, 0.074, -0.012) if g == 'm' else (0.075, 0.066, -0.01)
    na = 15 if lod == 'near' else 7
    angs = np.radians(np.linspace(-150, 150, na)) + np.pi       # through the back (pi)
    path, nrm = [], []
    roll_r = 0.028 * k
    for a in angs:
        front = max(0.0, np.cos(a))
        q = np.array([rx * np.sin(a), y0 - 0.05 * front ** 1.5, cz + rz * np.cos(a)])
        d = unit(np.array([np.sin(a) / rx, 0, np.cos(a) / rz]))
        path.append(q); nrm.append(d)
    path = np.array(path); nrm = np.array(nrm)
    tri, bary, dist = SURF[g].closest(path)
    fa = FB[tri]
    C = (V[fa] * bary[:, :, None]).sum(1)
    Nn = np.cross(V[fa[:, 1]] - V[fa[:, 0]], V[fa[:, 2]] - V[fa[:, 0]]); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9)
    Nn[(Nn * nrm).sum(1) < 0] *= -1
    h = ((path - C) * Nn).sum(1)
    need = roll_r * 0.85 + 0.004
    path = np.where((h < need)[:, None], C + Nn * need, path)
    for _ in range(2):
        path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
    nr = 8 if lod == 'near' else 5
    ring = np.linspace(0, 2 * np.pi, nr, endpoint=False)
    pts = []
    for i, (c, n_) in enumerate(zip(path, nrm)):
        tng = unit(path[min(i + 1, na - 1)] - path[max(i - 1, 0)])
        b = unit(np.cross(tng, n_))
        rad = roll_r * (0.85 + 0.3 * np.cos(angs[i] - np.pi) ** 2)   # fuller at the back
        for r_ in ring:
            pts.append(c + n_ * np.cos(r_) * rad * 0.8 + b * np.sin(r_) * rad)
    P = np.array(pts)
    F = grid_faces(na, nr, wrap=True)
    tone = np.stack([np.zeros(len(P)), np.repeat(np.linspace(0, 1, na), nr), np.zeros(len(P))], 1)
    M.add(P, F, onehot(len(P), 1), None, tone)
    # the hood lying on the upper back: a curved panel under the roll
    W_, H_ = 0.25 * k, 0.17 * k
    nu, nv = (9, 6) if lod == 'near' else (4, 3)
    grid = []
    for j in range(nv):
        y = y0 - 0.01 - H_ * j / (nv - 1)
        for i in range(nu):
            x = -W_ / 2 + W_ * i / (nu - 1)
            wdt = 1 - 0.55 * (j / (nv - 1)) ** 1.5       # narrowing to a rounded point
            x *= wdt
            t = ray_first(np.array([[x, y, 0.03]]), np.array([[0, 0, -1.0]]), V, Ft)[0]
            z = 0.03 - (t if not np.isnan(t) else 0.1) - 0.016
            grid.append([x, y, z])
    G = np.array(grid)
    Fg = grid_faces(nv, nu)
    tg = np.stack([np.ones(len(G)), np.repeat(np.linspace(0, 1, nv), nu), np.tile(np.linspace(0, 1, nu), nv)], 1)
    M.add(G, Fg, onehot(len(G), 1), None, tg)
    # drawstrings, from the front of the roll
    for sx in (-1, 1):
        c0 = np.array([sx * 0.032 * k, y0 - 0.06, 0.0])
        t = ray_first(np.array([[c0[0], c0[1], -0.02]]), np.array([[0, 0, 1.0]]), V, Ft)[0]
        zf = -0.02 + (t if not np.isnan(t) else 0.1) + 0.012
        a0 = np.array([c0[0], c0[1], zf]); a1 = a0 + [sx * 0.004, -0.16 * k, 0.012]
        Vs_ = np.array([a0 - [0.0025, 0, 0], a0 + [0.0025, 0, 0], a1 - [0.0025, 0, 0], a1 + [0.0025, 0, 0]])
        M.add(Vs_, np.array([[0, 2, 1], [1, 2, 3]]), onehot(4, 1), None, np.tile([2.0, 0, 0], (4, 1)))
    return M.build()


# ---------- loose shorts ----------
def shorts_legs(g, lod):
    """The legs of loose shorts: open tubes round each thigh from the crotch to just above the knee, flaring a
    little toward the hem; the top starts inside the painted shorts so it has no visible edge.
    tone: x legT, y round the leg."""
    Wb = Z[g + '_bindW']
    V = Z[g + '_V']
    nseg, nring = (16, 7) if lod == 'near' else (8, 3)
    M = Mesh()
    for side in (0, 1):
        hip, knee = Wb[11 + side][:3, 3], Wb[13 + side][:3, 3]
        legm = (SEGW[:, [11 + side, 13 + side]].sum(1) > 0.5) & USED & (MAT == 0)
        Fl = FB[legm[FB].all(1)]
        d = unit(knee - hip)
        u = unit(np.cross(d, [0, 0, 1.0])); v = np.cross(d, u)
        angs = np.linspace(0, 2 * np.pi, nseg, endpoint=False)
        dirs = np.array([np.cos(a) * u + np.sin(a) * v for a in angs])
        t_rings = np.linspace(0.13, 0.44, nring)
        rings = []
        for lt in t_rings:
            c = hip + (knee - hip) * (lt / 0.5)
            rb = ray_first(np.tile(c, (nseg, 1)), dirs, V, Fl)
            ok = ~np.isnan(rb)
            rb = np.where(ok, rb, np.nanmedian(rb) if ok.any() else 0.07)
            for _ in range(3):
                rb = rb * 0.5 + (np.roll(rb, 1) + np.roll(rb, -1)) * 0.25
            f = (lt - 0.13) / 0.31
            ease = (0.003 + 0.024 * smooth01(f) ** 1.3) * (0.8 if g == 'f' else 1.0)
            rings.append(c + dirs * (rb + ease)[:, None])
        R = np.array(rings)
        Vt = R.reshape(-1, 3)
        Ft = grid_faces(nring, nseg, wrap=True)
        cen = R.mean(1)
        fc = Vt[Ft].mean(1)
        fn = np.cross(Vt[Ft[:, 1]] - Vt[Ft[:, 0]], Vt[Ft[:, 2]] - Vt[Ft[:, 0]])
        if ((fc - cen[Ft[:, 0] // nseg]) * fn).sum() < 0:
            Ft = Ft[:, [0, 2, 1]]
        lt_v = np.repeat(t_rings, nseg)
        Wt = np.zeros((len(Vt), 17))
        k = smooth01((lt_v - 0.1) / 0.12)
        Wt[:, 0] = 1 - k; Wt[:, 11 + side] = k
        tone = np.stack([lt_v, np.tile(np.arange(nseg) / nseg, nring), np.zeros(len(Vt))], 1)
        M.add(Vt, Ft, Wt, None, tone)
    return M.build()


# ---------- short sleeves that stand off the arm ----------
def sleeves(g, lod):
    """T-shirt sleeves: open tubes round the upper arm from the shoulder to just above mid-bicep, a little
    looser toward the hem. tone: x armT, y round the arm."""
    Wb = Z[g + '_bindW']
    V = Z[g + '_V']
    nseg, nring = (14, 6) if lod == 'near' else (8, 3)
    M = Mesh()
    for side in (0, 1):
        sh, el = Wb[5 + side][:3, 3], Wb[7 + side][:3, 3]
        armm = (SEGW[:, 5 + side] > 0.5) & USED & (MAT == 0)
        Fa = FB[armm[FB].all(1)]
        d = unit(el - sh)
        u = unit(np.cross(d, [0, 0, 1.0])); v = np.cross(d, u)
        t_rings = np.linspace(0.0, 0.235, nring)
        angs = np.linspace(0, 2 * np.pi, nseg, endpoint=False)
        dirs = np.array([np.cos(a) * u + np.sin(a) * v for a in angs])
        rings = []
        for at in t_rings:
            c = sh + (el - sh) * (at / 0.5)
            rb = ray_first(np.tile(c, (nseg, 1)), dirs, V, Fa)
            ok = ~np.isnan(rb)
            rb = np.where(ok, rb, np.nanmedian(rb) if ok.any() else 0.045)
            for _ in range(3):
                rb = rb * 0.5 + (np.roll(rb, 1) + np.roll(rb, -1)) * 0.25
            # the top starts inside the painted shirt (so it has no visible edge) and the sleeve comes out of it
            f = at / 0.235
            ease = (0.002 + 0.016 * smooth01(f) ** 1.4) * (0.85 if g == 'f' else 1.0)
            rings.append(c + dirs * (rb + ease)[:, None])
        R = np.array(rings)
        Vt = R.reshape(-1, 3)
        Ft = grid_faces(nring, nseg, wrap=True)
        cen = R.mean(1)
        fc = Vt[Ft].mean(1)
        fn = np.cross(Vt[Ft[:, 1]] - Vt[Ft[:, 0]], Vt[Ft[:, 2]] - Vt[Ft[:, 0]])
        if ((fc - cen[Ft[:, 0] // nseg]) * fn).sum() < 0:
            Ft = Ft[:, [0, 2, 1]]
        at_v = np.repeat(t_rings, nseg)
        Wt = np.zeros((len(Vt), 17))
        k = smooth01((at_v + 0.01) / 0.1)
        Wt[:, 1] = 1 - k; Wt[:, 5 + side] = k
        tone = np.stack([at_v, np.tile(np.arange(nseg) / nseg, nring), np.zeros(len(Vt))], 1)
        M.add(Vt, Ft, Wt, None, tone)
    return M.build()


# ---------- the hairline painted on the scalp (the body shader draws fine hair there) ----------
def scalp_map(g):
    H = HeadRays(g)
    V = Z[g + '_V']
    out = np.full(len(V), -1.0)
    head = (SEGW[:, 2] > 0.3) & USED & (MAT == 0)
    d = V[head] - H.c
    r = np.linalg.norm(d, axis=1)
    theta = np.arccos(np.clip(d[:, 1] / np.maximum(r, 1e-9), -1, 1))
    phi = np.arctan2(d[:, 0], d[:, 2])
    phis = np.linspace(-np.pi, np.pi, 145)
    ths = np.array([H.hairline_theta(p) for p in phis])
    th_h = np.interp(phi, phis, ths)
    out[head] = (th_h - theta) * r
    return out


# ---------- everything ----------
HAIR_M = ('buzz', 'short', 'medium', 'afro', 'curly')
HAIR_F = ('long', 'bob', 'ponytail', 'bun', 'afro', 'pixie', 'curly', 'wavy')
def build_some(kinds):
    """Rebuild only the given kinds ('glasses', 'phone', 'hat', 'jacket') into the existing garments.npz."""
    path = os.path.join(OUT, 'garments.npz')
    old = dict(np.load(path, allow_pickle=True))
    store = {}
    only2 = [k.split(':', 1)[1] for k in kinds if k.startswith('hair2:')]
    if 'beard' in kinds:
        beard_shell('m', store)
    for g in ('m', 'f'):
        if 'hair2' in kinds or only2:
            for st in (HAIR_M2 if g == 'm' else HAIR_F2):
                if only2 and st not in only2:
                    continue
                for lod in ('near', 'far'):
                    V, F, W, T, tone = hair_style2(g, st, lod)
                    finish('hair_%s_%s_%s' % (st, g, lod), g, V, F, W, uvw=T, tone=tone, head_only=False, store=store)
        if 'hair' in kinds:
            for st in (HAIR_M if g == 'm' else HAIR_F):
                for lod in ('near', 'far'):
                    V, F, W, T, tone = hair_style(g, st, lod)
                    finish('hair_%s_%s_%s' % (st, g, lod), g, V, F, W, uvw=T, tone=tone, head_only=False, store=store)
        for lod in ('near', 'far'):
            if 'glasses' in kinds:
                V, F, W, T, tone = glasses(g, lod)
                finish('glasses_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            if 'phone' in kinds:
                V, F, W, T, tone = phone(g, lod)
                finish('phone_%s_%s' % (g, lod), g, V, F, W, tone=tone, morph=False, store=store)
            if 'hood' in kinds:
                V, F, W, T, tone = hood(g, lod)
                finish('hood_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            if 'shorts' in kinds:
                V, F, W, T, tone = shorts_legs(g, lod)
                finish('shorts_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            if 'sleeves' in kinds:
                V, F, W, T, tone = sleeves(g, lod)
                finish('sleeves_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            if 'trousers' in kinds:
                V, F, W, T, tone = trousers(g, lod)
                finish('trousers_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            if 'cup' in kinds:
                V, F, W, T, tone = cup(g, lod)
                finish('cup_%s_%s' % (g, lod), g, V, F, W, tone=tone, morph=False, store=store)
            if 'bag' in kinds:
                V, F, W, T, tone = shopping_bag(g, lod)
                finish('bag_%s_%s' % (g, lod), g, V, F, W, tone=tone, morph=False, store=store)
            if 'backpack' in kinds:
                V, F, W, T, tone = backpack(g, lod)
                finish('backpack_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            if 'hat' in kinds:
                for st in ('cap', 'police', 'beanie') + (('sunhat',) if g == 'f' else ()):
                    V, F, W, T, tone = cap(g, st, lod)
                    finish('hat_%s_%s_%s' % (st, g, lod), g, V, F, W, tone=tone, store=store)
            if 'jacket' in kinds:
                V, F, W, tone, src = jacket(g, lod)
                finish('jacket_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
        if 'skirt' in kinds and g == 'f':
            for nm, length, flare in (('mini', 0.39, 0.22), ('knee', 0.62, 0.28), ('midi', 0.8, 0.32)):
                for lod in ('near', 'far'):
                    V, F, W, tone = skirt(g, lod, length, flare)
                    finish('skirt_%s_%s_%s' % (nm, g, lod), g, V, F, W, tone=tone, store=store)
    names = sorted(set(old['names'].tolist()) | set(store))
    for nm in store:
        for k in [k for k in old if k.startswith(nm + '_')]:
            del old[k]
        for k, v in store[nm].items():
            old['%s_%s' % (nm, k)] = v
    old['names'] = np.array(names)
    np.savez_compressed(path, **old)
    log('updated %s; %d garments' % (', '.join(sorted(store)), len(names)))


def build_all():
    store = {}
    for g in ('m', 'f'):
        for st in (HAIR_M if g == 'm' else HAIR_F):
            for lod in ('near', 'far'):
                V, F, W, T, tone = hair_style(g, st, lod)
                finish('hair_%s_%s_%s' % (st, g, lod), g, V, F, W, uvw=T, tone=tone, head_only=False, store=store)
        for st in (HAIR_M2 if g == 'm' else HAIR_F2):
            for lod in ('near', 'far'):
                V, F, W, T, tone = hair_style2(g, st, lod)
                finish('hair_%s_%s_%s' % (st, g, lod), g, V, F, W, uvw=T, tone=tone, head_only=False, store=store)
        for st in ('sneaker', 'dress', 'boot') + (('flat',) if g == 'f' else ()):
            for lod in ('near', 'far'):
                V, F, W, T, tone = shoe_style(g, st, lod)
                finish('shoe_%s_%s_%s' % (st, g, lod), g, V, F, W, tone=tone, morph=False, store=store)
        for lod in ('near', 'far'):
            V, F, W, tone, src = jacket(g, lod)
            finish('jacket_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            for st in ('cap', 'police', 'beanie') + (('sunhat',) if g == 'f' else ()):
                V, F, W, T, tone = cap(g, st, lod)
                finish('hat_%s_%s_%s' % (st, g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = glasses(g, lod)
            finish('glasses_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = phone(g, lod)
            finish('phone_%s_%s' % (g, lod), g, V, F, W, tone=tone, morph=False, store=store)
            V, F, W, T, tone = backpack(g, lod)
            finish('backpack_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = trousers(g, lod)
            finish('trousers_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = sleeves(g, lod)
            finish('sleeves_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = shorts_legs(g, lod)
            finish('shorts_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = hood(g, lod)
            finish('hood_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
            V, F, W, T, tone = cup(g, lod)
            finish('cup_%s_%s' % (g, lod), g, V, F, W, tone=tone, morph=False, store=store)
            V, F, W, T, tone = shopping_bag(g, lod)
            finish('bag_%s_%s' % (g, lod), g, V, F, W, tone=tone, morph=False, store=store)
        if g == 'f':
            for nm, length, flare in (('mini', 0.39, 0.22), ('knee', 0.62, 0.28), ('midi', 0.8, 0.32)):
                for lod in ('near', 'far'):
                    V, F, W, tone = skirt(g, lod, length, flare)
                    finish('skirt_%s_%s_%s' % (nm, g, lod), g, V, F, W, tone=tone, store=store)
    names = sorted(store)
    arrs = {'names': np.array(names)}
    for g in ('m', 'f'):
        arrs['scalp_' + g] = scalp_map(g)
    for nm in names:
        for k, v in store[nm].items():
            arrs['%s_%s' % (nm, k)] = v
    np.savez_compressed(os.path.join(OUT, 'garments.npz'), **arrs)
    log('saved %d garments' % len(names))


if __name__ == '__main__':
    if len(sys.argv) > 1:
        build_some(sys.argv[1:])
    else:
        build_all()
