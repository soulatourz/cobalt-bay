# More garments for Cobalt Bay's people (the residents asked for them): locs gathered in a bun, short twists,
# a single braid over the shoulder, a dastar, a hijab, a hard hat; things carried in the hand at the side (a
# full-face helmet, a hard hat, rolled drawings) and a camera on a strap. Built on garments.py's helpers and
# written into the same garments.npz.
#   python3 garments2.py            # all of them
#   python3 garments2.py hair hat   # some kinds (hair, hat, held, camera)
import os, sys
import numpy as np
from garments import (Z, Mesh, SURF, FB, HeadRays, finish, grid_faces, onehot, smooth01, interp_angle, unit_rows, curl_noise,
                      hand_frame, lathe, ray_mesh, ray_first, NV, SEGW, MAT, USED, OUT, log)
from body import unit

_R = np.random.default_rng(23)


def head_torso_w(V, eyes_y, lo=0.2, span=0.1):
    """Skin weights: the head above the neck, the chest below (so a turn of the head doesn't tear it)."""
    wh = smooth01((V[:, 1] - (eyes_y - lo)) / span)
    W = np.zeros((len(V), 17)); W[:, 2] = wh; W[:, 1] = 1 - wh
    return W


def rope(path, rad, seg, v0=0.05, v1=0.3, u0=0.0):
    """A tube along a path with a twist-free frame. tone: x round it (u0 + 0..1), y along (v0..v1), z 0."""
    path = np.asarray(path, float); n = len(path)
    T = np.gradient(path, axis=0); T = T / np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
    a = np.cross(T[0], [0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.cross(T[0], [1.0, 0, 0])
    a = unit(a)
    V, Tg, tone = [], [], []
    for i in range(n):
        if i:
            # carry the frame along (parallel transport)
            a = a - T[i] * (a @ T[i]); a = unit(a)
        b = np.cross(T[i], a)
        for k in range(seg):
            ang = k / seg * 2 * np.pi
            V.append(path[i] + (a * np.cos(ang) + b * np.sin(ang)) * rad[i])
            Tg.append(T[i]); tone.append([u0 + k / seg, v0 + (v1 - v0) * i / max(n - 1, 1), 0])
    F = grid_faces(n, seg, wrap=True, flip=True)
    return np.array(V), F, np.array(Tg), np.array(tone)


def outside(g, P, need):
    """Push points out of the body: at least `need` off its surface along the surface normal."""
    V = Z[g + '_V']
    tri, bary, dist = SURF[g].closest(P)
    fa = FB[tri]
    C = (V[fa] * bary[:, :, None]).sum(1)
    Nn = np.cross(V[fa[:, 1]] - V[fa[:, 0]], V[fa[:, 2]] - V[fa[:, 0]]); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9)
    # normals pointing out: away from the head's centre up high, from the body's upright axis below
    ref = np.where((C[:, 1] > 1.5)[:, None], np.array([0, 1.66, 0.04]), np.stack([np.zeros(len(C)), C[:, 1], np.zeros(len(C))], 1))
    Nn[(Nn * (C - ref)).sum(1) < 0] *= -1
    h = ((P - C) * Nn).sum(1)
    need = np.broadcast_to(need, h.shape)
    return np.where((h < need)[:, None], C + Nn * need[:, None], P)


def scalp_shell(H, lod, TH, part=False):
    """The shell over the scalp to the hairline, as in garments.hair_style (thickness: crown, front, sides, back)."""
    ncol = {'near': 72, 'far': 24}[lod]; nrow = {'near': 11, 'far': 4}[lod]
    phis = np.linspace(-np.pi, np.pi, ncol, endpoint=False) + np.pi / ncol
    ths = np.array([H.hairline_theta(p) for p in phis])
    ts = np.linspace(0, 1, nrow + 1)
    rows, dirs_ = [], []
    for t in ts:
        theta = np.maximum(ths * t, 0.02)
        P, d = H.scalp(theta, phis)
        a = np.abs(np.arctan2(np.sin(phis), np.cos(phis))) / np.pi
        side = np.clip(1 - np.abs(a - 0.5) * 2, 0, 1)
        top = TH[0] * (1 - t) ** 1.2 + (TH[1] * (1 - a) + TH[3] * a) * (1 - (1 - t) ** 1.2)
        thick = top * (1 - side * smooth01(t * 1.6)) + TH[2] * side * smooth01(t * 1.6)
        thick = thick * (1 - smooth01((t - 0.78) / 0.22) * 0.97)
        if part:
            # a middle parting: the hair lies flatter along it, from the forehead back over the crown
            pa = np.exp(-(np.arctan2(np.sin(phis), np.cos(phis)) / 0.09) ** 2) * (1 - smooth01((t - 0.15) / 0.2) * 0) * smooth01(t / 0.12)
            thick = thick * (1 - 0.55 * pa * (a < 0.5))
        rows.append(P + d * (thick[:, None] + 0.0015)); dirs_.append(d)
    R = np.array(rows)
    F = grid_faces(nrow + 1, ncol, wrap=True)
    T = np.zeros_like(R); T[1:-1] = R[2:] - R[:-2]; T[0] = R[1] - R[0]; T[-1] = R[-1] - R[-2]
    T = unit_rows(T)
    u = np.broadcast_to((phis / (2 * np.pi) + 0.5)[None], R.shape[:2])
    v = np.broadcast_to(ts[:, None], R.shape[:2])
    edge = np.broadcast_to(smooth01((ts - 0.86) / 0.14)[:, None], R.shape[:2])
    tone = np.stack([u, v * 0.35, edge], -1).reshape(-1, 3)
    return R, np.array(dirs_), F, T.reshape(-1, 3), tone, phis, ths


_CORE = {}
def core_radius(g, H, p, y):
    """Horizontal distance from the head's upright axis to the head, neck or trunk (not the arms) toward p."""
    if g not in _CORE:
        core = (SEGW[:, 0] + SEGW[:, 1] + SEGW[:, 2] > 0.6) & USED & (MAT == 0)
        _CORE[g] = FB[core[FB].all(1)]
    o = np.array([0, y, H.c[2]]); d = np.array([np.sin(p), 0, np.cos(p)])
    t = ray_mesh(o, d[None], Z[g + '_V'], _CORE[g])[0]
    return 0.05 if np.isnan(t) else t


# ---------- locs, gathered half-up in a bun on top ----------
def locs(g, lod):
    H = HeadRays(g)
    ey = H.eyes[1]
    M = Mesh()
    # the scalp: a thin, lumpy layer (the roots of the locs)
    R, D, F, T, tone, phis, ths = scalp_shell(H, lod, (0.012, 0.012, 0.009, 0.01))
    R = R + D * (curl_noise(R, 0.004, period=0.03) * (1 - smooth01((np.linspace(0, 1, len(R))[:, None, None] - 0.85) / 0.15)))
    M.add(R.reshape(-1, 3), F, onehot(R.shape[0] * R.shape[1], 2), T, tone)
    # the bun: high on the crown, a little back
    th0 = H.hairline_theta(np.pi) * 0.3
    p0, d0 = H.scalp(np.array([th0]), np.array([np.pi]))
    cen = p0[0] + d0[0] * 0.034 + [0, 0.006, 0]
    nb = {'near': 16, 'far': 7}[lod]
    rows, cols = nb // 2 + 1, nb
    Vb = []
    for i in range(rows):
        th = i / (rows - 1) * np.pi
        for j in range(cols):
            ph = j / cols * 2 * np.pi
            Vb.append(cen + np.array([np.sin(th) * np.cos(ph) * 0.05, np.cos(th) * 0.04, np.sin(th) * np.sin(ph) * 0.046]))
    Vb = np.array(Vb)
    Vb = Vb + unit_rows(Vb - cen) * curl_noise(Vb, 0.006, period=0.022)
    Fb = grid_faces(rows, cols, wrap=True, flip=True)
    Tb = unit_rows(np.cross(Vb - cen, [0, 1, 0]) + 1e-6)
    M.add(Vb, Fb, onehot(len(Vb), 2), Tb, np.stack([np.arange(len(Vb)) % cols / cols, np.full(len(Vb), 0.2), np.zeros(len(Vb))], 1))
    if lod == 'far':
        # far off: the hanging locs as one curtain round the back and sides to the shoulders
        cphi = phis[np.abs(phis) > np.radians(70)]
        cols_ = []
        for p in np.sort(np.where(cphi < 0, cphi + 2 * np.pi, cphi)):
            th_h = H.hairline_theta(p)
            P, d = H.scalp(np.array([th_h * 0.75, th_h]), np.array([p, p]))
            top = P + d * 0.012
            dirh = np.array([np.sin(p), 0, np.cos(p)])
            col = list(top)
            for y in np.linspace(top[-1][1] - 0.04, ey - 0.2, 4):
                r = H.body_radius(p, [y])[0] + 0.02
                q = H.c + dirh * r; col.append([q[0], y, q[2]])
            cols_.append(col)
        C = np.array(cols_).transpose(1, 0, 2)
        nr, nc = C.shape[:2]
        Vc = C.reshape(-1, 3)
        Tc = np.zeros_like(C); Tc[1:-1] = C[2:] - C[:-2]; Tc[0] = C[1] - C[0]; Tc[-1] = C[-1] - C[-2]
        tc = np.stack([np.broadcast_to(np.arange(nc)[None] / nc * 3, (nr, nc)), np.broadcast_to(np.linspace(0.05, 0.3, nr)[:, None], (nr, nc)), np.zeros((nr, nc))], -1).reshape(-1, 3)
        M.add(Vc, grid_faces(nr, nc), head_torso_w(Vc, ey), unit_rows(Tc.reshape(-1, 3)), tc)
        return M.build()
    # the pulled-back locs: from the front and sides up over the top into the bun, lying on the shell
    seg = 6
    for p in np.radians(np.linspace(-80, 80, 9)):
        th_h = H.hairline_theta(p)
        ts_ = np.linspace(1.0, 0.25, 8)
        P, d = H.scalp(th_h * ts_, np.full(8, p))
        path = P + d * 0.016
        path = np.vstack([path, cen + unit(path[-1] - cen) * 0.035])
        rad = np.linspace(0.0075, 0.0068, len(path))
        Vt, Ft, Tt, tt = rope(path, rad, seg, 0.05, 0.3, u0=_R.uniform(0, 3))
        M.add(Vt, Ft, onehot(len(Vt), 2), Tt, tt)
    # the rest hang from the sides and back to the shoulders, each its own rope, clear of the neck
    n_locs = 30
    for k in range(n_locs):
        p = np.radians(-150 + 300 * (k + _R.uniform(-0.3, 0.3)) / (n_locs - 1)) + np.pi
        p = np.arctan2(np.sin(p), np.cos(p))
        a = abs(p) / np.pi
        if a < 0.36:            # (not over the face)
            continue
        th_h = H.hairline_theta(p)
        root_t = _R.uniform(0.62, 0.95)
        P, d = H.scalp(np.linspace(th_h * root_t, th_h, 4), np.full(4, p))
        pts = list(P + d * 0.013)
        dirh = np.array([np.sin(p), 0, np.cos(p)])
        # shoulder length at the back, to the jaw at the sides
        y_end = ey - _R.uniform(0.17, 0.21) + 0.06 * smooth01((0.8 - a) / 0.3)
        ys = np.linspace(pts[-1][1] - 0.03, y_end, 6)
        for y in ys:
            r = core_radius(g, H, p, y)
            Ph, _ = H.scalp(np.linspace(th_h * 0.8, 1.9, 10), np.full(10, p))
            if y > ey - 0.13:
                r = max(r, (((Ph - H.c) * [1, 0, 1]) @ dirh).max())
            r += 0.012 + 0.012 * smooth01((pts[-1][1] - y) / 0.15)
            q = H.c + dirh * r
            pts.append([q[0], y, q[2]])
        pts = np.array(pts, float)
        for _ in range(2):
            pts[1:-1] = pts[1:-1] * 0.5 + (pts[:-2] + pts[2:]) * 0.25
        pts = outside(g, pts, 0.011)
        rad = np.linspace(0.0072, 0.0058, len(pts)); rad[-1] = 0.003
        Vt, Ft, Tt, tt = rope(pts, rad, seg, 0.05, 0.33, u0=_R.uniform(0, 3))
        M.add(Vt, Ft, head_torso_w(Vt, ey), Tt, tt)
    return M.build()


# ---------- short twists on top, the sides cut close ----------
def twists(g, lod):
    H = HeadRays(g)
    M = Mesh()
    R, D, F, T, tone, phis, ths = scalp_shell(H, lod, (0.012, 0.014, 0.0028, 0.0035) if lod == 'near' else (0.03, 0.032, 0.003, 0.004))
    M.add(R.reshape(-1, 3), F, onehot(R.shape[0] * R.shape[1], 2), T, tone)
    if lod == 'far':
        return M.build()
    # the twists: short tapered ropes standing up off the top, leaning back a little
    n = 0
    rng = np.random.default_rng(5)
    for i in range(900):
        if n >= 120:
            break
        p = rng.uniform(-np.pi, np.pi)
        a = abs(p) / np.pi
        th_h = H.hairline_theta(p)
        t = np.sqrt(rng.uniform(0, 1)) * (0.78 if a < 0.6 else 0.62)
        if t * th_h > 1.25:
            continue
        P, d = H.scalp(np.array([max(th_h * t, 0.03)]), np.array([p]))
        root = P[0] + d[0] * 0.008
        back = np.array([0, 0, -1.0]) + d[0] * 0.2
        L = rng.uniform(0.018, 0.03) * (1 - 0.3 * smooth01((t - 0.55) / 0.25))
        dirv = unit(d[0] * 0.9 + unit(back) * 0.25 + rng.normal(0, 0.07, 3))
        bend = unit(np.cross(dirv, [1.0, 0, 0]) + 1e-6) * 0.1
        path = np.array([root + (dirv * s + bend * s * s * 4) * L for s in np.linspace(0, 1, 4)])
        rad = np.array([0.0078, 0.0074, 0.0064, 0.0042])
        Vt, Ft, Tt, tt = rope(path, rad, 5, 0.06, 0.2, u0=rng.uniform(0, 2))
        M.add(Vt, Ft, onehot(len(Vt), 2), Tt, tt)
        n += 1
    return M.build()


# ---------- one braid, over the right shoulder and down the front ----------
def braid(g, lod):
    H = HeadRays(g)
    ey = H.eyes[1]
    M = Mesh()
    R, D, F, T, tone, phis, ths = scalp_shell(H, lod, (0.011, 0.012, 0.009, 0.011), part=True)
    M.add(R.reshape(-1, 3), F, onehot(R.shape[0] * R.shape[1], 2), T, tone)
    # the gathered hair at the nape, drawn to the right side, into the braid
    V = Z[g + '_V']
    side = -1.0                       # the right shoulder (model x is to the person's left)
    p_back = np.pi - side * 0.55      # behind the right ear
    th_h = H.hairline_theta(p_back)
    P0, d0 = H.scalp(np.array([th_h * 0.92]), np.array([p_back]))
    start = P0[0] + d0[0] * 0.02
    # a path: round the side of the neck, over the front of the shoulder, down the chest
    way = [start,
           np.array([side * 0.072, ey - 0.13, -0.035]),
           np.array([side * 0.088, ey - 0.205, 0.03]),
           np.array([side * 0.09, ey - 0.27, 0.085]),
           np.array([side * 0.086, ey - 0.36, 0.115]),
           np.array([side * 0.082, ey - 0.45, 0.118])]
    dense = []
    for i in range(len(way) - 1):
        for f in np.linspace(0, 1, 5)[:-1]:
            dense.append(way[i] * (1 - f) + way[i + 1] * f)
    dense.append(way[-1])
    path = np.array(dense)
    for _ in range(3):
        path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
    n = len(path)
    rad = 0.023 - 0.009 * np.linspace(0, 1, n) ** 0.8
    path = outside(g, path, rad + 0.004)
    for _ in range(2):
        path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
    path = outside(g, path, rad + 0.003)
    seg = 10 if lod == 'near' else 5
    # (tone.y from 2.6 up marks a braid: the hair paint draws the woven lobes)
    Vt, Ft, Tt, tt = rope(path, rad, seg, 2.6, 2.6 + (n - 1) * 0.25)
    M.add(Vt, Ft, head_torso_w(Vt, ey), Tt, tt)
    # the tie and the tuft at the end
    tip, tdir = path[-1], unit(path[-1] - path[-2])
    tie = np.array([tip - tdir * 0.004, tip + tdir * 0.008])
    Vt2, Ft2, Tt2, tt2 = rope(tie, np.array([rad[-1] * 0.85, rad[-1] * 0.85]), seg, 0.0, 0.01)
    tt2[:, 2] = 2.0       # (tone.z 2: the hair tie)
    M.add(Vt2, Ft2, head_torso_w(Vt2, ey), Tt2, tt2)
    tuft = np.array([tip + tdir * 0.006, tip + tdir * 0.03, tip + tdir * 0.05])
    Vt3, Ft3, Tt3, tt3 = rope(tuft, np.array([rad[-1] * 0.95, rad[-1] * 1.15, 0.002]), seg, 0.36, 0.5)
    tt3[:, 2] = np.repeat([0.0, 0.5, 1.0], seg)
    M.add(Vt3, Ft3, head_torso_w(Vt3, ey), Tt3, tt3)
    return M.build()


# ---------- headwear ----------
def band_rows(H, band, nrow, ncol, thick_fn):
    """Rows over the scalp from the crown (t=0) to a band whose height above the eyes is given by angle."""
    ey = H.eyes[1]
    phis = np.linspace(-np.pi, np.pi, ncol, endpoint=False) + np.pi / ncol
    def band_theta(p):
        target = ey + interp_angle(band, p)
        ths = np.linspace(0.05, 2.3, 60)
        P, _ = H.scalp(ths, np.full_like(ths, p))
        i = np.argmax(P[:, 1] < target)
        if i == 0:
            return ths[-1]
        f = (P[i - 1, 1] - target) / max(P[i - 1, 1] - P[i, 1], 1e-9)
        return ths[i - 1] + (ths[i] - ths[i - 1]) * f
    thb = np.array([band_theta(p) for p in phis])
    rows, dirs = [], []
    for j in range(nrow + 1):
        t = j / nrow
        P, d = H.scalp(np.maximum(thb * t, 0.03), phis)
        rows.append(P + d * np.broadcast_to(thick_fn(t, phis), phis.shape)[:, None]); dirs.append(d)
    return np.array(rows), np.array(dirs), phis


def dastar(g, lod):
    """A dastar: tied up high and round over the top of the head, down across the upper forehead in front,
    over the tops of the ears and low at the nape; its layers wrap round from the back and cross in a peak over
    the forehead."""
    H = HeadRays(g)
    ey = H.eyes[1]
    ncol, nrow = {'near': 64, 'far': 18}[lod], {'near': 16, 'far': 5}[lod]
    band = [(0, 0.05), (35, 0.044), (60, 0.03), (80, 0.014), (95, 0.006), (120, -0.022), (150, -0.046), (180, -0.054)]
    B, D, phis = band_rows(H, band, 1, ncol, lambda t, ph: 0.012)
    base = B[-1]                                     # the band, just off the skin
    a = np.abs(np.arctan2(np.sin(phis), np.cos(phis))) / np.pi        # 0 front .. 1 back
    front = np.exp(-(np.arctan2(np.sin(phis), np.cos(phis)) / 0.6) ** 2)
    apex = np.array([0.0, ey + 0.212, H.c[2] + 0.012])
    cen = np.array([0.0, 0.0, H.c[2]])
    pw = 2.5
    rows = []
    ss = np.linspace(0, 1, nrow + 1)
    for s in ss:
        # a rounded dome from the band up to the top, fuller part-way up, the front standing a little prouder
        k = np.cos(s * np.pi / 2) ** (2 / pw) * (1 + (0.09 + 0.04 * front) * np.sin(np.pi * s) ** 0.8)
        hgt = np.sin(s * np.pi / 2) ** (2 / pw)
        rad = (base - cen) * [1, 0, 1]
        q = cen + rad * k[:, None] + (apex - cen) * [1, 0, 1] * (1 - k)[:, None] * 0.0
        q[:, 0] += apex[0] * hgt; q[:, 2] = cen[2] + (base[:, 2] - cen[2]) * k + (apex[2] - cen[2]) * hgt
        q[:, 1] = base[:, 1] + (apex[1] + 0.008 * front - base[:, 1]) * hgt
        rows.append(q)
    R = np.array(rows)
    # never inside the head: at each height, clear the scalp by a centimetre and a half
    for j in range(1, nrow + 1):
        for i_, p in enumerate(phis):
            q = R[j, i_]
            if q[1] > ey + 0.15:
                continue
            hr = core_radius(g, H, p, q[1])
            rr = np.hypot(q[0] - cen[0], q[2] - cen[2])
            if rr < hr + 0.015:
                f = (hr + 0.015) / max(rr, 1e-6)
                R[j, i_, 0] = cen[0] + (q[0] - cen[0]) * f; R[j, i_, 2] = cen[2] + (q[2] - cen[2]) * f
    # the folds: each layer's edge stands proud of the one under it; they wrap from low at the back to a peak
    # in front (stepped, as cloth wound round)
    x = ss[:, None] * 6.5 + a[None] * 3.4
    if lod == 'near':
        Nrm = np.zeros_like(R)
        Nrm[:, :, :] = (R - np.array([0, ey + 0.02, H.c[2]])) * [1, 0.6, 1]
        Nrm = unit_rows(Nrm)
        saw = x - np.floor(x)
        R += Nrm * (0.0032 * saw * smooth01(ss[:, None] / 0.12) * smooth01((1 - ss[:, None]) / 0.1))[:, :, None]
    Vg = R.reshape(-1, 3)
    F = grid_faces(nrow + 1, ncol, wrap=True)
    cent = Vg.mean(0)
    fn = np.cross(Vg[F[:, 1]] - Vg[F[:, 0]], Vg[F[:, 2]] - Vg[F[:, 0]])
    if ((Vg[F].mean(1) - cent) * fn).sum() < 0:
        F = F[:, [0, 2, 1]]
    tone = np.stack([np.broadcast_to(x, R.shape[:2]), np.broadcast_to(1 - ss[:, None], R.shape[:2]), np.broadcast_to(a[None], R.shape[:2])], -1).reshape(-1, 3)
    M = Mesh()
    M.add(Vg, F, onehot(len(Vg), 2), np.zeros((len(Vg), 3)), tone)
    # (a band of cloth under the edge, against the forehead, so the edge has some thickness)
    inner = base + (base - np.array([0, base[:, 1].mean(), H.c[2]])) * [-0.08, 0, -0.08]
    Vi = np.vstack([base, inner]); Fi = grid_faces(2, ncol, wrap=True)
    fn = np.cross(Vi[Fi[:, 1]] - Vi[Fi[:, 0]], Vi[Fi[:, 2]] - Vi[Fi[:, 0]])
    if (fn[:, 1]).sum() > 0:
        Fi = Fi[:, [0, 2, 1]]
    M.add(Vi, Fi, onehot(len(Vi), 2), np.zeros((len(Vi), 3)), np.tile([0.0, 1.0, 0.0], (len(Vi), 1)))
    return M.build()


def hijab(g, lod):
    """A hijab: over the head (fuller at the back, over the hair beneath), framing the face, snug under the
    chin and round the neck, draped over the shoulders and the top of the chest. The head part follows the
    scalp out from the head's centre; below the cheekbones, rings round the neck and shoulders. The face is
    left open: an oval from the hairline to just under the chin, in front of the ears."""
    H = HeadRays(g)
    ey = H.eyes[1]
    V = Z[g + '_V']
    ncol = {'near': 96, 'far': 24}[lod]
    phis = np.linspace(-np.pi, np.pi, ncol, endpoint=False) + np.pi / ncol
    sph = np.arctan2(np.sin(phis), np.cos(phis))
    a = np.abs(sph) / np.pi
    y_join = ey - 0.04
    # ---- over the head: from the crown down to the join height, out along the head's own rays ----
    def theta_at(p, target):
        ths = np.linspace(0.05, 2.4, 70)
        P, _ = H.scalp(ths, np.full_like(ths, p))
        i = np.argmax(P[:, 1] < target)
        if i == 0:
            return ths[-1]
        f = (P[i - 1, 1] - target) / max(P[i - 1, 1] - P[i, 1], 1e-9)
        return ths[i - 1] + (ths[i] - ths[i - 1]) * f
    thj = np.array([theta_at(p, y_join) for p in phis])
    n_up = {'near': 14, 'far': 5}[lod]
    rows = []
    for t in np.linspace(0, 1, n_up + 1):
        theta = np.maximum(thj * t, 0.04)
        P, d = H.scalp(theta, phis)
        y = P[:, 1]
        # fuller over the back of the head (hair pinned up beneath), a little standing off everywhere
        bulge = 0.024 * smooth01((a - 0.5) / 0.35) * np.sin(np.pi * np.clip(t * 1.15, 0, 1)) ** 1.2
        rows.append(P + d * (0.013 + bulge)[:, None])
    # ---- the neck and the drape: rings down to a hem that's lowest in front ----
    hem = ey - (0.37 - 0.11 * smooth01((a - 0.2) / 0.25) + 0.07 * smooth01((a - 0.62) / 0.3))
    for _ in range(4):
        hem = hem * 0.5 + (np.roll(hem, 1) + np.roll(hem, -1)) * 0.25
    n_dn = {'near': 14, 'far': 4}[lod]
    last = rows[-1]
    r_prev = np.hypot(last[:, 0], last[:, 2] - H.c[2])
    for k in range(1, n_dn + 1):
        f = (k / n_dn) ** 0.9
        y = y_join + (hem - y_join) * f
        r = np.array([core_radius(g, H, p, yy) for p, yy in zip(phis, y)])
        below = smooth01((ey - 0.15 - y) / 0.05)          # under the chin the cloth hangs, it doesn't cling
        off = 0.013 + 0.003 * below
        r = r + off + 0.006 * below * np.sin(phis * 9 + 0.6) * smooth01((ey - 0.22 - y) / 0.1)
        for _ in range(3):
            r = r * 0.5 + (np.roll(r, 1) + np.roll(r, -1)) * 0.25
        # cloth falls from the chin: below it, never tucked back in toward the neck
        r = np.where(y < ey - 0.12, np.maximum(r, r_prev * (1.0 - 0.06 * (1 - below)) - 0.002), r)
        r_prev = r
        rows.append(np.stack([np.sin(phis) * r, y, H.c[2] + np.cos(phis) * r], 1))
    Pts = np.array(rows)
    nr = len(Pts)
    # ---- the face opening ----
    yc, hy, A0 = ey - 0.04, 0.112, np.radians(74)
    def A_of(y):
        s_ = np.clip((y - yc) / hy, -1, 1)
        return A0 * np.sqrt(np.clip(1 - s_ * s_, 0, 1)) ** 0.75
    win = np.abs(sph)[None] < A_of(Pts[:, :, 1])
    # columns just outside the opening move onto its edge (so it reads as a clean oval, not steps)
    step = 2 * np.pi / ncol
    for i in range(nr):
        A = A_of(Pts[i, 0, 1] if True else 0)
        if not win[i].any():
            continue
        for sgn in (-1, 1):
            js = np.where(~win[i] & (np.sign(sph) == sgn) & (np.abs(sph) < A_of(Pts[i, :, 1]) + step))[0]
            for j in js:
                yy = Pts[i, j, 1]
                p = sgn * A_of(yy)
                r = core_radius(g, H, p, yy) + 0.013
                Pts[i, j] = [np.sin(p) * r, yy, H.c[2] + np.cos(p) * r]
    Vg = Pts.reshape(-1, 3)
    Fg = grid_faces(nr, ncol, wrap=True)
    Fg = Fg[~win.reshape(-1)[Fg].any(1)]
    top = np.array([0, Pts[0, :, 1].max() + 0.004, Pts[0, :, 2].mean()])
    Vc = np.vstack([top, Vg[:ncol]])
    Fc = np.array([[0, 1 + k, 1 + (k + 1) % ncol] for k in range(ncol)])
    c0 = np.array([0, ey - 0.06, H.c[2]])
    def outward(Vx, Fx):
        fn = np.cross(Vx[Fx[:, 1]] - Vx[Fx[:, 0]], Vx[Fx[:, 2]] - Vx[Fx[:, 0]])
        return Fx if ((Vx[Fx].mean(1) - c0) * fn).sum() > 0 else Fx[:, [0, 2, 1]]
    Fg = outward(Vg, Fg); Fc = outward(Vc, Fc)
    # tone: x how far (radians) from the face opening's edge, y down the cloth (0 crown .. 1 hem), z round it
    edge_d = np.full((nr, ncol), 9.0)
    for i in range(nr):
        A = A_of(Pts[i, :, 1])
        if (A > 0).any():
            edge_d[i] = np.where(A > 0, np.maximum(0, np.abs(sph) - A), 9.0)
    vv = np.linspace(0, 1, nr)[:, None] * np.ones((1, ncol))
    tone = np.stack([edge_d, vv, np.broadcast_to(a[None], (nr, ncol))], -1).reshape(-1, 3)
    M = Mesh()
    M.add(Vg, Fg, head_torso_w(Vg, ey, lo=0.17, span=0.07), np.zeros((len(Vg), 3)), tone)
    M.add(Vc, Fc, onehot(len(Vc), 2), np.zeros((len(Vc), 3)), np.zeros((len(Vc), 3)) + [9, 0, 0])
    return M.build()


def hardhat(g, lod, frame=None):
    """A hard hat: a domed shell with a ridge along the top and a brim all round, longer at the front."""
    H = HeadRays(g)
    ey = H.eyes[1]
    ncol, nrow = {'near': (40, 7), 'far': (14, 3)}[lod]
    band = [(0, 0.06), (60, 0.05), (95, 0.04), (140, 0.032), (180, 0.03)]
    R, D, phis = band_rows(H, band, nrow, ncol, lambda t, ph: 0.026 + 0.012 * (1 - t) ** 2)
    ts = np.linspace(0, 1, nrow + 1)
    for j, t in enumerate(ts):
        # a ridge front to back over the top
        ridge = np.exp(-(np.sin(phis) / 0.12) ** 2) * (1 - t) ** 0.6 * smooth01((0.95 - t) / 0.3)
        R[j] += D[j] * (0.006 * ridge)[:, None]
        R[j][:, 1] += 0.012 * (1 - t) ** 2
    M = Mesh()
    Vg = R.reshape(-1, 3)
    tone = np.stack([np.zeros(len(Vg)), np.repeat(ts, ncol), np.zeros(len(Vg))], 1)
    M.add(Vg, grid_faces(nrow + 1, ncol, wrap=True), onehot(len(Vg), 2), np.zeros((len(Vg), 3)), tone)
    rim = R[-1]
    cen = H.c * [1, 0, 1]
    radial = (rim - cen) * [1, 0, 1]
    dirh = radial / np.maximum(np.linalg.norm(radial, axis=1, keepdims=True), 1e-9)
    fr = np.cos(np.arctan2(np.sin(phis), np.cos(phis)))
    L = 0.024 + 0.03 * np.clip(fr, 0, 1) ** 2
    kb = 3 if lod == 'near' else 1
    rowsB = [rim + dirh * (L * i / kb)[:, None] + np.array([0, -0.006 * (i / kb) ** 1.5, 0]) for i in range(kb + 1)]
    Pb = np.array(rowsB)
    top = Pb.reshape(-1, 3); bot = top + [0, -0.004, 0]
    Fb = grid_faces(kb + 1, ncol, wrap=True)
    Vb = np.vstack([top, bot]); Fb2 = np.vstack([Fb, Fb[:, [0, 2, 1]] + len(top)])
    tb = np.stack([np.ones(len(Vb)), np.zeros(len(Vb)), np.zeros(len(Vb))], 1)
    M.add(Vb, Fb2, onehot(len(Vb), 2), np.zeros((len(Vb), 3)), tb)
    V0, F0, W0, T0, tone0 = M.build()
    if frame is None:
        return V0, F0, W0, T0, tone0
    # (to be carried: the same hat, moved into the hand's frame)
    return V0, F0, W0, T0, tone0


# ---------- carried at the side, in the right hand (the shopping bag's grip and arm) ----------
def carried(g, kind, lod):
    R, o, Lh, band = hand_frame(g, 10)
    to_w = lambda L: np.asarray(L) @ R.T + o
    k = 1.0 if g == 'm' else 0.94
    M = Mesh()
    seg = 10 if lod == 'near' else 6
    if kind == 'helmet':
        # a full-face helmet held by the chin bar: hanging below the fingers, the visor facing forward
        c = np.array([0.03, -0.25 * k, 0.0])
        rows, cols = (12, 18) if lod == 'near' else (6, 9)
        Vh, tone = [], []
        for i in range(rows + 1):
            th = i / rows * np.pi
            for j in range(cols):
                ph = j / cols * 2 * np.pi
                n = np.array([np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)])
                # (in the hand's frame: -y is down the fingers, z across the hand; the helmet's crown points down)
                rr = np.array([0.125, 0.14, 0.13]) * k
                q = n * rr
                Vh.append(c + np.array([q[0], -q[1], q[2]]))
                # the visor: a band on the side facing +z (forward with the arm at the side)
                vis = 1.0 if (n[2] > 0.45 and abs(n[1] + 0.05) < 0.32) else 0.0
                stripe = 1.0 if abs(n[0]) < 0.12 and n[2] < 0.5 else 0.0
                tone.append([vis, stripe, 0])
        Vh = np.array(Vh)
        Fh = grid_faces(rows + 1, cols, wrap=True, flip=False)
        cen = c
        fn = np.cross(Vh[Fh[:, 1]] - Vh[Fh[:, 0]], Vh[Fh[:, 2]] - Vh[Fh[:, 0]])
        if ((Vh[Fh].mean(1) - cen) * fn).sum() < 0:
            Fh = Fh[:, [0, 2, 1]]
        M.add(to_w(Vh), Fh, onehot(len(Vh), 10), None, np.array(tone))
    elif kind == 'hardhat':
        V0, F0, W0, T0, tone0 = hardhat(g, lod)
        H = HeadRays(g)
        # turned over and hung from the fingers by the brim: crown down
        c0 = V0.mean(0)
        q = V0 - c0
        q = np.stack([q[:, 0], -q[:, 1], q[:, 2]], 1)
        Vq = q + np.array([0.03, -0.2 * k, 0.0])
        Fq = F0[:, [0, 2, 1]]
        M.add(to_w(Vq), Fq, onehot(len(Vq), 10), None, tone0)
    elif kind == 'roll':
        # rolled drawings held in the fist, along the hand's width (forward and back), a band round the middle
        L, r = 0.62, 0.034
        prof = [(0, 0), (0, r), (L, r), (L, 0)]
        ax = lambda t: np.array([0.012, -0.075, -L / 2 + t])
        Vr, Fr = lathe(prof, seg, ax, np.array([1.0, 0, 0]), np.array([0, 1.0, 0]))
        tr = np.zeros((len(Vr), 3)); tr[:, 1] = np.repeat([p[0] / L for p in prof], seg)
        tr[:, 0] = np.repeat([1, 0, 0, 1], seg)        # (the ends: x 1)
        M.add(to_w(Vr), Fr, onehot(len(Vr), 10), None, tr)
    return M.build()


# ---------- a camera on a strap, against the chest ----------
def camera(g, lod):
    V = Z[g + '_V']
    torso = np.where((SEGW[:, 1] + SEGW[:, 0] > 0.6) & USED & (MAT == 0))[0]
    tm = np.zeros(NV, bool); tm[torso] = True
    Ft = FB[tm[FB].all(1)]
    y = 1.205 if g == 'm' else 1.215
    t = ray_first(np.array([[0.0, y, 0.0]]), np.array([[0, 0, 1.0]]), V, Ft)[0]
    zf = (t if not np.isnan(t) else 0.12) + 0.012 + (0.025 if g == 'f' else 0.0)
    M = Mesh()
    w, h, d = 0.128, 0.078, 0.042
    c = np.array([0.0, y, zf + d / 2])
    x0, x1, y0, y1, z0, z1 = c[0] - w / 2, c[0] + w / 2, c[1] - h / 2, c[1] + h / 2, c[2] - d / 2, c[2] + d / 2
    corners = np.array([[x, yy, z] for z in (z0, z1) for yy in (y0, y1) for x in (x0, x1)])
    # 0..3 back face (z0): (x0,y0) (x1,y0) (x0,y1) (x1,y1); 4..7 front
    Fb = np.array([[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]])
    M.add(corners, Fb, onehot(8, 1), None, np.zeros((8, 3)))
    # the grip bulge on the right, the viewfinder hump on top
    hump = np.array([[x, yy, z] for z in (z0 + 0.006, z1 - 0.012) for yy in (y1, y1 + 0.016) for x in (-0.022, 0.022)])
    M.add(hump, Fb, onehot(8, 1), None, np.zeros((8, 3)))
    # the lens, forward
    seg = 14 if lod == 'near' else 7
    prof = [(0, 0.031), (0.046, 0.03), (0.05, 0.026), (0.05, 0.0)]
    ax = lambda tt: np.array([0.012, y - 0.004, z1 + tt])
    Vl, Fl = lathe(prof, seg, ax, np.array([1.0, 0, 0]), np.array([0, 1.0, 0]))
    tl = np.zeros((len(Vl), 3)); tl[:, 0] = 1; tl[-seg * 2:, 0] = 2      # (x 1 the barrel, 2 the glass)
    M.add(Vl, Fl, onehot(len(Vl), 1), None, tl)
    return M.build()


# ---------- build ----------
def main(kinds):
    path = os.path.join(OUT, 'garments.npz')
    old = dict(np.load(path, allow_pickle=True))
    store = {}
    for g in ('m', 'f'):
        for lod in ('near', 'far'):
            if 'hair' in kinds:
                for st, fn in (('locs', locs), ('twists', twists)) + ((('braid', braid),) if g == 'f' else ()):
                    V, F, W, T, tone = fn(g, lod)
                    finish('hair_%s_%s_%s' % (st, g, lod), g, V, F, W, uvw=T, tone=tone, store=store)
            if 'hat' in kinds:
                for st, fn in (('hard', hardhat),) + ((('dastar', dastar),) if g == 'm' else (('hijab', hijab),)):
                    V, F, W, T, tone = fn(g, lod)
                    finish('hat_%s_%s_%s' % (st, g, lod), g, V, F, W, tone=tone, store=store)
            if 'held' in kinds:
                for st in ('helmet', 'hardhat', 'roll'):
                    V, F, W, T, tone = carried(g, st, lod)
                    finish('%s_%s_%s' % (st, g, lod), g, V, F, W, tone=tone, morph=False, store=store)
            if 'camera' in kinds:
                V, F, W, T, tone = camera(g, lod)
                finish('camera_%s_%s' % (g, lod), g, V, F, W, tone=tone, store=store)
    names = sorted(set(old['names'].tolist()) | set(store))
    for nm in store:
        for k in [k for k in old if k.startswith(nm + '_')]:
            del old[k]
        for k, v in store[nm].items():
            old['%s_%s' % (nm, k)] = v
    old['names'] = np.array(names)
    np.savez_compressed(path, **old)
    log('updated %s; %d garments' % (', '.join(sorted(store)), len(names)))


if __name__ == '__main__':
    main(sys.argv[1:] or ['hair', 'hat', 'held', 'camera'])
