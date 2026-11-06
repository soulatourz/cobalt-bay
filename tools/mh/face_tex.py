# Face detail textures (one per body), in the face projection made by build_people.py:
#   R brows, G lips, B beard area (men) / eye shadow area (women), A eyelids and lash line.
# Lips and eyelids come from the MPFB (CC0) masks in MakeHuman UV space; brows and the beard are drawn here.
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from mhlib import RAW
from body import B, NV, SEGW
from build_people import FQ, FTQ, OUT, log

N = 512
Z = np.load(os.path.join(OUT, 'people_body.npz'))


def load_mask(name):
    return np.asarray(Image.open(RAW + '/textures/' + name).convert('L'), dtype=np.float32) / 255


def sample(img, uv):
    h, w = img.shape
    x = np.clip(uv[..., 0] * (w - 1), 0, w - 1); y = np.clip((1 - uv[..., 1]) * (h - 1), 0, h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1)
    fx = x - x0; fy = y - y0
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x1] * fx * (1 - fy) + img[y1, x0] * (1 - fx) * fy + img[y1, x1] * fx * fy)


def rasterize(g):
    """Per texel of the face texture: bind position (3) and MakeHuman uv (2), plus a coverage mask."""
    V = Z[g + '_V']; fuv = Z[g + '_fuv']
    inside = Z[g + '_finside']
    quads = [(q, t) for q, t in zip(FQ, FTQ) if inside[q].all()]
    P = np.zeros((N, N, 3), np.float32); UV = np.zeros((N, N, 2), np.float32); M = np.zeros((N, N), bool); Zb = np.full((N, N), -1e9, np.float32)
    for q, t in quads:
        for tri in ((0, 1, 2), (0, 2, 3)):
            vi = q[list(tri)]; ti = t[list(tri)]
            uv = fuv[vi] * (N - 1)
            if (fuv[vi] < -0.05).any() or (fuv[vi] > 1.05).any():
                continue
            x0, x1 = int(max(0, np.floor(uv[:, 0].min()))), int(min(N - 1, np.ceil(uv[:, 0].max())))
            y0, y1 = int(max(0, np.floor(uv[:, 1].min()))), int(min(N - 1, np.ceil(uv[:, 1].max())))
            if x1 < x0 or y1 < y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            (ax, ay), (bx, by), (cx, cy) = uv
            d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(d) < 1e-9:
                continue
            w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d
            w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d
            w2 = 1 - w0 - w1
            m = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
            if not m.any():
                continue
            pos = w0[..., None] * V[vi[0]] + w1[..., None] * V[vi[1]] + w2[..., None] * V[vi[2]]
            # the front-most surface wins where the projection folds (ears)
            depth = pos[..., 2]
            sub = Zb[y0:y1 + 1, x0:x1 + 1]
            m &= depth > sub - 0.0  # keep the outermost
            muv = w0[..., None] * B.VT[ti[0]] + w1[..., None] * B.VT[ti[1]] + w2[..., None] * B.VT[ti[2]]
            sub[m] = depth[m]
            P[y0:y1 + 1, x0:x1 + 1][m] = pos[m]
            UV[y0:y1 + 1, x0:x1 + 1][m] = muv[m]
            M[y0:y1 + 1, x0:x1 + 1][m] = True
    return P, UV, M


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def landmarks(g):
    V = Z[g + '_V']
    eL = V[B.groups['helper-l-eye']].mean(0); eR = V[B.groups['helper-r-eye']].mean(0)
    head = np.where(SEGW[:, 2] > 0.9)[0]
    H = V[head]
    mid = np.abs(H[:, 0]) < 0.006
    eye_y = (eL[1] + eR[1]) / 2
    band = mid & (H[:, 1] < eye_y - 0.015) & (H[:, 1] > eye_y - 0.07)
    nose = H[band][np.argmax(H[band][:, 2])]
    chin_band = mid & (H[:, 1] < nose[1] - 0.05)
    chin = H[chin_band][np.argmax(H[chin_band][:, 2])]
    jaw_low = H[mid & (H[:, 2] > chin[2] - 0.05)][:, 1].min()
    ear_band = (np.abs(H[:, 1] - (eye_y - 0.02)) < 0.02)
    ear_x = np.abs(H[ear_band][:, 0]).max()
    return dict(eL=eL, eR=eR, eye_y=eye_y, nose=nose, chin=chin, jaw_low=jaw_low, ear_x=ear_x)


def make(g):
    log('face texture', g)
    P, UV, M = rasterize(g)
    L = landmarks(g)
    lips = sample(load_mask('mpfb_lips.jpg'), UV) * M
    lids = sample(load_mask('mpfb_eyelids.jpg'), UV) * M
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    ax = np.abs(x)
    ex = abs(L['eL'][0]); ey = L['eye_y']; ez = L['eL'][2]
    rng = np.random.default_rng(3 if g == 'm' else 5)
    # ---- brows: a tapered band over each eye, with hair strokes ----
    u = (ax - (ex - 0.026)) / 0.052                         # 0 at the inner end, 1 at the outer end
    if g == 'm':
        centre = ey + 0.0175 + 0.0035 * np.sin(np.clip(u, 0, 1) * np.pi * 0.9) - 0.003 * np.clip(u - 0.8, 0, 1) * 5
        half = 0.0042 * (1 - 0.45 * np.clip(u, 0, 1)) + 0.0006
    else:
        centre = ey + 0.0185 + 0.0065 * np.sin(np.clip(u, 0, 1.0) ** 0.8 * np.pi * 0.95) - 0.004 * np.clip(u - 0.75, 0, 1) * 4
        half = 0.0028 * (1 - 0.5 * np.clip(u, 0, 1)) + 0.0004
    along = smoothstep(-0.08, 0.05, u) * (1 - smoothstep(0.92, 1.08, u))
    across = 1 - smoothstep(half * 0.55, half * 1.25, np.abs(y - centre))
    band = along * across * (z > ez - 0.015) * M
    # individual hairs: rooted all over the band, rising steeply at the inner end and lying along the brow
    # further out, each a little different in angle, length and darkness (no regular hatching)
    hairs = np.zeros_like(band)
    n_h = 900 if g == 'm' else 650
    roots_u = rng.uniform(-0.05, 1.02, n_h)
    xs = (ex - 0.026) + roots_u * 0.052
    def centre_at(uu):
        uu = np.clip(uu, 0, 1)
        if g == 'm':
            return ey + 0.0175 + 0.0035 * np.sin(uu * np.pi * 0.9) - 0.003 * np.clip(uu - 0.8, 0, 1) * 5
        return ey + 0.0185 + 0.0065 * np.sin(uu ** 0.8 * np.pi * 0.95) - 0.004 * np.clip(uu - 0.75, 0, 1) * 4
    def half_at(uu):
        uu = np.clip(uu, 0, 1)
        return (0.0042 * (1 - 0.45 * uu) + 0.0006) if g == 'm' else (0.0028 * (1 - 0.5 * uu) + 0.0004)
    ys = centre_at(roots_u) + rng.uniform(-1, 1, n_h) * half_at(roots_u) * 0.9
    angs = np.where(roots_u < 0.18, np.radians(68), np.radians(12) + np.radians(10) * (1 - roots_u)) + rng.normal(0, np.radians(9), n_h)
    lens = rng.uniform(0.0035, 0.0075, n_h) * (1.0 if g == 'm' else 0.8)
    dark = rng.uniform(0.55, 1.0, n_h)
    tex_xy = np.stack([ax, y], -1)
    width = 0.00028 if g == 'm' else 0.00022
    for k in range(n_h):
        a, b0 = angs[k], np.array([xs[k], ys[k]])
        d = np.array([np.cos(a), np.sin(a)])
        b1 = b0 + d * lens[k]
        lo = np.minimum(b0, b1) - 0.001; hi = np.maximum(b0, b1) + 0.001
        win = (tex_xy[..., 0] > lo[0]) & (tex_xy[..., 0] < hi[0]) & (tex_xy[..., 1] > lo[1]) & (tex_xy[..., 1] < hi[1])
        if not win.any():
            continue
        q = tex_xy[win] - b0
        t = np.clip(q @ d / lens[k], 0, 1)
        dist = np.linalg.norm(q - np.outer(t, d * lens[k]), axis=1)
        # thinner toward the tip
        w = width * (1.2 - 0.7 * t)
        v = dark[k] * np.clip(1 - dist / w, 0, 1)
        hairs[win] = np.maximum(hairs[win], v)
    brow = np.clip(band * 0.28 + hairs * 0.8 * (0.45 + 0.55 * band), 0, 1) * (z > ez - 0.015) * M
    brow = np.asarray(Image.fromarray((brow * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.45)), np.float32) / 255
    # ---- beard area (men): moustache, chin, jaw and cheeks below a line from the mouth corner to the
    # sideburn, sideburns in front of the ears, fading under the jaw ----
    nose_y = L['nose'][1]
    lp = P[(lips > 0.5)]
    lip_top, lip_bot, lip_mid = lp[:, 1].max(), lp[:, 1].min(), lp[:, 1].mean()
    ear = L['ear_x']
    front = z > 0.02
    tx = np.clip((ax - 0.028) / (ear - 0.015 - 0.028), 0, 1)
    # (V48: a softer cheek line, rising further toward the ear to meet the sideburn)
    cheek_line = (lip_mid + 0.012) + (nose_y + 0.008 - (lip_mid + 0.012)) * tx ** 0.85
    under = cheek_line - y
    cheeks = smoothstep(-0.006, 0.009, under)
    jaw_line = L['jaw_low'] + (nose_y - 0.035 - L['jaw_low']) * np.clip(ax / ear, 0, 1) ** 1.6
    neck = smoothstep(jaw_line - 0.045, jaw_line + 0.002, y)
    mous = (1 - smoothstep(0.022, 0.034, ax)) * smoothstep(lip_top - 0.003, lip_top + 0.002, y) * (1 - smoothstep(nose_y - 0.018, nose_y - 0.009, y))
    # sideburns: a couple of centimetres wide in front of the ears, from the cheeks up, thinning toward the temple
    # where the hair takes over
    side = smoothstep(ear - 0.03, ear - 0.023, ax) * (1 - smoothstep(ear - 0.01, ear - 0.003, ax)) * smoothstep(nose_y - 0.025, nose_y - 0.012, y) * (1 - smoothstep(L['eye_y'] - 0.03, L['eye_y'] - 0.004, y)) * smoothstep(0.018, 0.034, z) * 0.75
    lower = cheeks * neck * smoothstep(0.03, 0.045, z + 0.02 * (1 - tx))
    beard = np.maximum(np.maximum(lower, mous), side) * (1 - np.clip(lips * 1.8, 0, 1)) * front * M
    # denser on the chin, the moustache and along the jaw than up the cheeks
    dens = 0.62 + 0.38 * np.clip(under / 0.03, 0, 1)
    dens = np.maximum(dens, mous)
    beard = np.clip(beard * dens, 0, 1)
    # ---- eye shadow area (women): the lids and a soft wing above ----
    shadow = np.clip(lids * 1.3, 0, 1)
    above = (1 - smoothstep(0.0, 0.012, np.abs(y - (ey + 0.008)))) * (1 - smoothstep(0.012, 0.03, np.abs(ax - ex))) * (z > ez - 0.02) * M
    shadow = np.clip(np.maximum(shadow, above * 0.6), 0, 1)
    third = beard if g == 'm' else shadow
    # ---- lash line: the upper lid's edge, darker at the outer corner ----
    lid_edge = lids * (y > ey - 0.003) * (y < ey + 0.009)
    alpha = np.clip(np.maximum(lids * 0.55, lid_edge), 0, 1)
    img = np.stack([brow, np.clip(lips * 1.15, 0, 1), third, alpha], -1)
    # bleed the edges outward a few texels so mipmaps don't pull in black
    # RGB only: alpha would let encoders and browsers drop the colour under transparent texels
    out = Image.fromarray((np.clip(img[..., :3], 0, 1) * 255).astype(np.uint8)[::-1], 'RGB')
    return out, M


if __name__ == '__main__':
    for g in ('m', 'f'):
        im, M = make(g)
        im.save(os.path.join(OUT, 'face_%s.png' % g))
        log('saved face_%s.png' % g)
