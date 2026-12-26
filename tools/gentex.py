#!/usr/bin/env python3
"""Procedural texture set for Cobalt Bay's Los Angeles look.

Every texture here is generated from noise and simple drawing, so there are no outside assets or licences
to track. All surface textures tile seamlessly (noise is made periodic with an FFT, and every neighbourhood
lookup wraps around). Output: assets/*.webp plus src/03b_assets.js, which embeds them as data URIs.

  python3 tools/gentex.py            # build everything
  python3 tools/gentex.py asphalt    # just the named ones (handy while tuning)
"""
import base64, io, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets')
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- helpers
def rng(seed):
    return np.random.default_rng(seed)

def fnoise(n, beta=2.0, seed=0, m=None, fmin=1.0, fmax=None):
    """Periodic fractal noise, n x m, values normalised to 0..1. beta ~ spectral slope (higher = smoother)."""
    m = m or n
    r = rng(seed)
    white = r.standard_normal((n, m))
    F = np.fft.fft2(white)
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(m)[None, :] * m
    f = np.sqrt(fx * fx + fy * fy)
    amp = np.where(f < fmin, 0.0, 1.0 / np.maximum(f, 1e-6) ** (beta / 2.0))
    if fmax is not None:
        amp *= np.exp(-(f / fmax) ** 2)
    out = np.real(np.fft.ifft2(F * amp))
    out -= out.min(); out /= max(out.max(), 1e-9)
    return out

def band(n, f0, f1, seed, m=None):
    """Periodic noise limited to a frequency band (cycles per tile)."""
    m = m or n
    r = rng(seed)
    F = np.fft.fft2(r.standard_normal((n, m)))
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(m)[None, :] * m
    f = np.sqrt(fx * fx + fy * fy)
    out = np.real(np.fft.ifft2(F * ((f >= f0) & (f <= f1))))
    out -= out.min(); out /= max(out.max(), 1e-9)
    return out

def cells(n, count, seed, m=None, jitter=1.0):
    """Periodic Voronoi: returns (F1, F2, id) arrays for an n x m tile with `count` random sites."""
    m = m or n
    r = rng(seed)
    pts = r.random((count, 2)) * [m, n]
    tiled, ids = [], []
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            tiled.append(pts + [dx * m, dy * n]); ids.append(np.arange(count))
    tree = cKDTree(np.concatenate(tiled))
    idx = np.concatenate(ids)
    yy, xx = np.mgrid[0:n, 0:m]
    q = np.stack([xx.ravel() + 0.5, yy.ravel() + 0.5], 1)
    d, k = tree.query(q, k=2)
    return d[:, 0].reshape(n, m), d[:, 1].reshape(n, m), idx[k[:, 0]].reshape(n, m)

def blur_wrap(a, s):
    return ndimage.gaussian_filter(a, s, mode='wrap')

def normal_map(h, strength):
    """Tangent-space normal map (OpenGL / three.js convention: green = +v) from a periodic height field."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * strength
    nx, ny, nz = -dx, dy, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5
    return (np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)

def to8(a):
    return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)

def srgb_img(rgb):
    return Image.fromarray(to8(rgb), 'RGB')

saved = {}
def save(name, img, q=82, lossless=False):
    path = os.path.join(OUT, name + '.webp')
    img.save(path, 'WEBP', quality=q, method=6, lossless=lossless)
    saved[name] = path
    print(f'  {name:18s} {img.size[0]}x{img.size[1]} {img.mode:4s} {os.path.getsize(path) // 1024:5d} KB')

def lerp(a, b, t):
    return a + (b - a) * t

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- surfaces
def asphalt():
    """Road surface, about 3.5 m per tile: fine aggregate in dark binder, low contrast, sun-bleached in patches."""
    n = 1024
    f1, f2, cid = cells(n, 26000, 11)
    r = rng(12)
    stone_tone = r.random(26000)[cid]
    edge = f2 - f1
    stones = smooth(0.4, 1.6, edge) * (f1 < 3.4)
    fine = fnoise(n, 1.0, 13)
    mid = fnoise(n, 2.2, 14)
    big = fnoise(n, 3.2, 15)
    h = stones * (0.5 + 0.5 * stone_tone) + 0.3 * fine + 0.2 * mid
    binder = 0.1 + 0.025 * mid
    chip = lerp(0.12, 0.24, stone_tone ** 1.4) * (0.9 + 0.2 * fine)
    g = lerp(binder, chip, stones * 0.7)
    g *= 0.9 + 0.2 * big
    rgb = np.stack([g * 1.01, g * 1.0, g * 0.98], -1)
    save('asphalt_c', srgb_img(np.power(rgb, 1 / 2.2)), q=85)
    save('asphalt_n', Image.fromarray(normal_map(h, 1.1)).resize((512, 512), Image.LANCZOS), q=86)

def concrete():
    """Sidewalk concrete, about 3 m per tile: broom-finish grain, mottling, pits and the odd stain."""
    n = 1024
    r = rng(21)
    mott = fnoise(n, 2.6, 22)
    fine = fnoise(n, 0.9, 23)
    # broom finish: fine streaks along one direction
    streak = fnoise(n, 1.4, 24, fmax=None)
    streak = blur_wrap(streak, (0.6, 9))
    f1, f2, cid = cells(n, 2600, 25)
    pits = (f1 < r.random(2600)[cid] * 1.6) * (r.random(2600)[cid] < 0.35)
    h = 0.5 * fine + 0.35 * streak + 0.15 * mott - pits * 0.6
    tone = 0.56 + 0.1 * (mott - 0.5) + 0.05 * (fine - 0.5) + 0.05 * (streak - 0.5) - pits * 0.18
    stain = smooth(0.72, 0.9, fnoise(n, 3.4, 26)) * 0.12
    tone -= stain
    rgb = np.stack([tone * 1.02, tone * 1.0, tone * 0.96], -1)
    save('concrete_c', srgb_img(rgb), q=85)
    save('concrete_n', Image.fromarray(normal_map(blur_wrap(h, 0.7), 2.2)), q=90)

def stucco():
    """Sand-finish stucco, about 2 m per tile, near white (buildings tint it): soft trowel blobs and grit."""
    n = 512
    lace = fnoise(n, 2.4, 31, fmin=3)
    lace = smooth(0.48, 0.62, lace)                                     # flattened splatter patches
    grit = fnoise(n, 0.6, 32)
    swirl = fnoise(n, 2.0, 33)
    h = 0.55 * lace + 0.3 * grit + 0.15 * swirl
    tone = 0.86 + 0.06 * (lace - 0.5) + 0.05 * (grit - 0.5) + 0.04 * (fnoise(n, 3.0, 34) - 0.5)
    save('stucco_c', Image.fromarray(to8(np.stack([tone] * 3, -1)), 'RGB'), q=85)
    save('stucco_n', Image.fromarray(normal_map(blur_wrap(h, 0.6), 3.0)), q=90)

def brick():
    """Running-bond red brick, 8 bricks by 16 courses per tile (about 1.7 x 1.07 m), recessed mortar."""
    W, H = 1024, 640
    cols, rows = 8, 16
    bw, bh = W / cols, H / rows
    r = rng(41)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    row = np.floor(yy / bh).astype(int)
    off = (row % 2) * bw / 2
    col = np.floor(((xx + off) % W) / bw).astype(int)
    lx = ((xx + off) % W) - col * bw
    ly = yy - row * bh
    m = 5.5                                                             # mortar joint in pixels
    wob = (fnoise(W, 1.8, 42, m=None)[:H, :W] if False else fnoise(H, 1.8, 42, m=W)) * 2.5
    inside = np.minimum.reduce([lx - m / 2 + wob - 1.2, bw - lx - m / 2 + wob - 1.2, ly - m / 2 + wob - 1.2, bh - ly - m / 2 + wob - 1.2])
    bmask = smooth(-0.8, 1.6, inside)
    bid = row * cols + col
    tone = r.random(cols * rows)[bid]
    hue = r.random(cols * rows)[bid]
    fine = fnoise(H, 1.0, 43, m=W)
    mid = fnoise(H, 2.0, 44, m=W)
    base = np.stack([lerp(0.42, 0.62, tone), lerp(0.17, 0.27, tone), lerp(0.12, 0.17, tone)], -1)
    base = lerp(base, np.stack([np.full_like(tone, 0.36), np.full_like(tone, 0.24), np.full_like(tone, 0.2)], -1), (hue > 0.82)[..., None] * 0.7)
    base *= (0.82 + 0.3 * fine)[..., None] * (0.92 + 0.16 * mid)[..., None]
    mortar = np.stack([0.62 + 0.08 * fine, 0.6 + 0.08 * fine, 0.56 + 0.08 * fine], -1)
    rgb = lerp(mortar, base, bmask[..., None])
    # soot near the bottom of each brick, chipped corners darker
    rgb *= (1 - 0.08 * smooth(0.6, 1.0, ly / bh))[..., None]
    h = bmask * (0.8 + 0.2 * fine) + 0.15 * mid
    save('brick_c', srgb_img(rgb), q=86)
    save('brick_n', Image.fromarray(normal_map(blur_wrap(h, 0.8), 3.5)), q=90)

def rooftile():
    """Clay barrel ('Spanish') roof tiles: 6 barrels across and 5 courses per tile (about 1.4 m square)."""
    n = 512
    cols, rows = 6, 5
    cw, rh = n / cols, n / rows
    r = rng(51)
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    row = np.floor(yy / rh).astype(int)
    off = (row % 2) * 0.0
    col = np.floor(((xx + off) % n) / cw).astype(int)
    lx = (((xx + off) % n) - col * cw) / cw                               # 0..1 across a barrel
    ly = (yy - row * rh) / rh                                             # 0 top .. 1 bottom (downslope)
    barrel = np.cos((lx - 0.5) * math.pi) ** 0.7
    pan = 0.25 + 0.0 * lx
    tid = row * cols + col
    tone = r.random(cols * rows)[tid]
    # each course overlaps the next: tile ends slightly raised, shadow line underneath
    lip = smooth(0.82, 0.98, ly) * 0.25
    shadow = smooth(0.0, 0.08, ly)
    h = barrel * 0.85 + lip + 0.05 * fnoise(n, 1.2, 52)
    base = np.stack([lerp(0.55, 0.72, tone), lerp(0.26, 0.36, tone), lerp(0.16, 0.22, tone)], -1)
    weather = fnoise(n, 2.8, 53)
    base = lerp(base, base * np.array([0.7, 0.68, 0.66]), smooth(0.55, 0.8, weather)[..., None])
    base *= (0.6 + 0.4 * barrel)[..., None] * (0.55 + 0.45 * shadow)[..., None]
    base *= (0.9 + 0.2 * fnoise(n, 1.0, 54))[..., None]
    save('rooftile_c', srgb_img(base), q=86)
    save('rooftile_n', Image.fromarray(normal_map(blur_wrap(h, 1.0), 6.0)), q=90)

def corrugated():
    """Corrugated metal siding: 24 ribs per tile (about 2 m), with rust streaks hanging from the top."""
    n = 512
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    ribs = 24
    h = 0.5 + 0.5 * np.sin(xx / n * ribs * 2 * math.pi)
    dent = fnoise(n, 2.4, 61) * 0.15
    streak = blur_wrap(fnoise(n, 1.4, 62), (14, 0.8))
    rust = smooth(0.6, 0.85, streak) * (0.4 + 0.6 * fnoise(n, 2.0, 63))
    tone = 0.78 + 0.08 * (fnoise(n, 2.0, 64) - 0.5)
    rgb = np.stack([tone, tone, tone * 1.02], -1)
    rgb = lerp(rgb, np.stack([np.full_like(tone, 0.42), np.full_like(tone, 0.28), np.full_like(tone, 0.18)], -1), (rust * 0.55)[..., None])
    rgb *= (0.86 + 0.14 * h)[..., None]
    save('corr_c', srgb_img(rgb), q=84)
    save('corr_n', Image.fromarray(normal_map(h + dent, 6.0)), q=90)

def grass():
    """Watered lawn, about 2.5 m per tile: dense short blades, a few dry patches."""
    n = 512
    r = rng(71)
    img = Image.new('RGB', (n * 2, n * 2), (52, 78, 30))
    d = ImageDraw.Draw(img)
    dry = fnoise(n * 2, 3.0, 72)
    for _ in range(90000):
        x, y = r.random() * n * 2, r.random() * n * 2
        a = r.normal(-math.pi / 2, 0.5)
        L = 6 + r.random() * 12
        dr = dry[int(y) % (n * 2), int(x) % (n * 2)]
        g = r.random()
        if dr > 0.7 and r.random() < 0.6:
            col = (int(120 + 50 * g), int(115 + 40 * g), int(55 + 25 * g))
        else:
            col = (int(40 + 45 * g), int(80 + 70 * g), int(25 + 30 * g))
        x1, y1 = x + math.cos(a) * L, y + math.sin(a) * L
        for ox in (-n * 2, 0, n * 2):
            for oy in (-n * 2, 0, n * 2):
                if 0 <= x + ox < n * 2 + 20 and 0 <= y + oy < n * 2 + 20:
                    d.line([(x + ox, y + oy), (x1 + ox, y1 + oy)], fill=col, width=2)
    img = img.resize((n, n), Image.LANCZOS)
    save('grass_c', img, q=84)

def terrain():
    """Dry Southern California hillside, about 60 m per tile: golden grass, dark chaparral clumps, dirt."""
    n = 1024
    big = fnoise(n, 3.2, 81)
    mid = fnoise(n, 2.2, 82)
    fine = fnoise(n, 1.1, 83)
    f1, f2, cid = cells(n, 1800, 84)
    clump = smooth(9.0, 3.0, f1) * (rng(85).random(1800)[cid] < 0.55)
    scrub = np.clip(clump * (0.6 + 0.6 * mid) + smooth(0.62, 0.8, big) * 0.7, 0, 1)
    grassc = np.stack([0.62 + 0.1 * mid, 0.52 + 0.08 * mid, 0.32 + 0.05 * mid], -1)
    dirt = np.stack([0.52 + 0.05 * fine, 0.42 + 0.04 * fine, 0.32 + 0.03 * fine], -1)
    shrub = np.stack([0.16 + 0.06 * fine, 0.22 + 0.07 * fine, 0.12 + 0.04 * fine], -1)
    rgb = lerp(grassc, dirt, smooth(0.6, 0.85, fnoise(n, 2.6, 86))[..., None] * 0.7)
    rgb = lerp(rgb, shrub, scrub[..., None])
    rgb *= (0.85 + 0.3 * fine)[..., None]
    save('terrain_c', srgb_img(rgb), q=82)

def ocean():
    """Ocean ripples normal map from a directional wave spectrum (seamless)."""
    n = 512
    r = rng(91)
    F = np.fft.fft2(r.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(n)[None, :] * n
    f = np.sqrt(fx * fx + fy * fy)
    ang = np.arctan2(fy, fx)
    dirw = np.cos(ang - 0.4) ** 2 * 0.75 + 0.25
    amp = np.where(f < 2, 0, 1 / np.maximum(f, 1) ** 1.9) * dirw * np.exp(-(f / 90) ** 2)
    h = np.real(np.fft.ifft2(F * amp))
    h = (h - h.min()) / (h.max() - h.min())
    save('ocean_n', Image.fromarray(normal_map(h, 26.0)), q=90)

# ---------------------------------------------------------------- bark
def bark_fan():
    """Mexican fan palm trunk: smooth grey with faint leaf-scar rings and long fibre cracks. 1 tile = 2 m."""
    W, H = 256, 1024
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    rings = 0.5 + 0.5 * np.sin(yy / H * 2 * math.pi * 26 + 2.0 * fnoise(H, 2.4, 101, m=W))
    rings = rings ** 6
    fib = blur_wrap(fnoise(H, 0.8, 102, m=W), (18, 0.6))
    crack = smooth(0.62, 0.72, fib)
    h = 0.45 * rings + 0.4 * fib - 0.5 * crack + 0.15 * fnoise(H, 1.6, 103, m=W)
    tone = 0.42 + 0.12 * (fnoise(H, 2.2, 104, m=W) - 0.5) - 0.1 * crack + 0.06 * rings
    rgb = np.stack([tone * 1.05, tone * 1.0, tone * 0.92], -1)
    save('bark_fan_c', srgb_img(rgb), q=84)
    save('bark_fan_n', Image.fromarray(normal_map(h, 4.0)), q=90)

def bark_date():
    """Canary date palm trunk: diamond leaf-base scars. 4 diamonds around, 4 up per tile."""
    n = 512
    yy, xx = np.mgrid[0:n, 0:n].astype(float) / n
    u, v = xx * 4, yy * 4
    a, b = (u + v) % 1.0, (u - v) % 1.0
    dia = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)) * 2       # 0 at the scar edges, 1 mid
    knob = smooth(0.0, 0.5, dia)
    fib = blur_wrap(fnoise(n, 1.0, 111), (6, 1.0))
    h = 0.8 * knob + 0.2 * fib
    tone = 0.36 + 0.16 * knob + 0.08 * (fnoise(n, 2.0, 112) - 0.5)
    rgb = np.stack([tone * 1.12, tone * 0.98, tone * 0.78], -1)
    save('bark_date_c', srgb_img(rgb), q=84)
    save('bark_date_n', Image.fromarray(normal_map(blur_wrap(h, 1.0), 5.0)), q=90)

# ---------------------------------------------------------------- foliage cards (RGBA)
def supersample(draw_fn, w, h, ss=3):
    img = Image.new('RGBA', (w * ss, h * ss), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(img), w * ss, h * ss, ss)
    return img.resize((w, h), Image.LANCZOS)

def bleed(img):
    """Spread leaf colour into the transparent pixels so mipmaps don't fringe dark."""
    a = np.array(img).astype(float)
    alpha = a[..., 3] > 8
    rgb = a[..., :3]
    out = rgb.copy()
    filled = alpha.copy()
    for _ in range(24):
        if filled.all():
            break
        acc = np.zeros_like(rgb); cnt = np.zeros(alpha.shape)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                m = np.roll(np.roll(filled, dy, 0), dx, 1)
                acc += np.roll(np.roll(out, dy, 0), dx, 1) * m[..., None]
                cnt += m
        newly = (~filled) & (cnt > 0)
        out[newly] = acc[newly] / cnt[newly][:, None]
        filled |= newly
    out[~filled] = rgb[alpha].mean(0) if alpha.any() else 0
    res = np.concatenate([out, a[..., 3:4]], -1)
    return Image.fromarray(np.clip(res, 0, 255).astype(np.uint8), 'RGBA')

def frond_fan(name, green=True, seed=121):
    """A fan palm leaf from above: ~44 segments radiating from the base, split and drooping at the tips."""
    W = H = 512
    r = rng(seed)
    def draw(d, w, h, ss):
        cx, cy = w * 0.5, h * 0.96
        R = h * 0.92
        nseg = 44
        for k in range(nseg):
            t = k / (nseg - 1)
            ang = math.radians(-170 + 160 * t) + r.normal(0, 0.012)
            L = R * (0.82 + 0.18 * math.sin(t * math.pi)) * (0.9 + 0.1 * r.random())
            wid = 0.032 * R
            if green:
                g = r.random()
                col = (int(60 + 40 * g), int(102 + 50 * g), int(42 + 26 * g), 255)
                dark = (int(40 + 20 * g), int(74 + 30 * g), int(32 + 14 * g), 255)
            else:
                g = r.random()
                col = (int(150 + 50 * g), int(118 + 40 * g), int(70 + 30 * g), 255)
                dark = (int(110 + 30 * g), int(84 + 26 * g), int(50 + 18 * g), 255)
            # the segment: a long thin wedge, a fold line down the middle, a split tip
            pts = []
            steps = 14
            for s in range(steps + 1):
                q = s / steps
                rr_ = 0.12 * R + q * (L - 0.12 * R)
                ww = wid * (0.35 + 0.65 * math.sin(min(q * 1.2, 1.0) * math.pi / 2)) * (1 - 0.55 * q ** 3)
                pts.append((rr_, ww))
            left = [(cx + math.cos(ang) * p - math.sin(ang) * wv, cy + math.sin(ang) * p + math.cos(ang) * wv) for p, wv in pts]
            right = [(cx + math.cos(ang) * p + math.sin(ang) * wv, cy + math.sin(ang) * p - math.cos(ang) * wv) for p, wv in pts]
            d.polygon(left + right[::-1], fill=col)
            d.line([(cx + math.cos(ang) * pts[0][0], cy + math.sin(ang) * pts[0][0]), (cx + math.cos(ang) * L * 0.97, cy + math.sin(ang) * L * 0.97)], fill=dark, width=max(1, int(ss * 1.2)))
            # tattered tips
            if r.random() < 0.6:
                tip = (cx + math.cos(ang) * L, cy + math.sin(ang) * L)
                d.line([tip, (tip[0] + math.cos(ang + 0.5) * R * 0.08, tip[1] + math.sin(ang + 0.5) * R * 0.08)], fill=col, width=max(1, int(ss * 2)))
        # hastula and petiole stub
        d.ellipse([cx - R * 0.07, cy - R * 0.07, cx + R * 0.07, cy + R * 0.07], fill=(90, 96, 60, 255) if green else (130, 100, 60, 255))
        d.polygon([(cx - R * 0.025, cy), (cx + R * 0.025, cy), (cx + R * 0.02, h), (cx - R * 0.02, h)], fill=(110, 110, 70, 255) if green else (140, 108, 64, 255))
    img = supersample(draw, W, H)
    save(name, bleed(img), q=88)

def frond_pinnate(name='frond_pin', seed=131, dry=False):
    """A feather palm frond (date or queen palm), base on the left, tip on the right."""
    W, H = 1024, 256
    r = rng(seed)
    def draw(d, w, h, ss):
        cy = h * 0.5
        x0, x1 = w * 0.02, w * 0.98
        n = 70
        for side in (-1, 1):
            for k in range(n):
                t = k / (n - 1)
                x = lerp(x0 + 0.1 * w, x1, t)
                L = h * 0.48 * math.sin(min(1.0, (t * 0.9 + 0.1)) * math.pi) ** 0.6 * (0.85 + 0.15 * r.random())
                ang = side * (math.radians(38) + r.normal(0, 0.06))
                ex, ey = x + math.cos(ang) * L * 0.8, cy + math.sin(ang) * L
                g = r.random()
                col = (int(150 + 40 * g), int(120 + 30 * g), int(70 + 20 * g), 255) if dry else (int(48 + 40 * g), int(96 + 50 * g), int(36 + 24 * g), 255)
                # a slim leaflet as a narrow polygon
                nx, ny = -(ey - cy), (ex - x)
                l = math.hypot(nx, ny) or 1
                wv = h * 0.012
                nx, ny = nx / l * wv, ny / l * wv
                d.polygon([(x, cy), (x + nx * 0.5 + (ex - x) * 0.5, cy + ny * 0.5 + (ey - cy) * 0.5 + 0), (ex, ey), (x - nx * 0.6 + (ex - x) * 0.5, cy - ny * 0.6 + (ey - cy) * 0.5)], fill=col)
        d.line([(x0, cy), (x1, cy)], fill=(120, 116, 70, 255) if not dry else (150, 120, 70, 255), width=int(ss * 3))
    img = supersample(draw, W, H, ss=2)
    save(name, bleed(img), q=88)

def leaf_atlas():
    """2x2 atlas of leafy clusters for tree canopies: ficus, sycamore, jacaranda (purple), bougainvillea (magenta)."""
    S = 512
    atlas = Image.new('RGBA', (S * 2, S * 2), (0, 0, 0, 0))
    specs = [
        ('ficus', [(38, 70, 30), (50, 88, 36), (30, 58, 26)], None, 0.0, 9, 1700),
        ('syc', [(84, 122, 52), (100, 140, 60), (70, 104, 44)], None, 0.0, 13, 900),
        ('jaca', [(60, 96, 46), (74, 112, 54)], [(146, 110, 196), (128, 92, 182), (166, 132, 214)], 0.55, 8, 1800),
        ('boug', [(52, 92, 40), (64, 108, 46)], [(206, 40, 132), (190, 30, 118), (226, 70, 150)], 0.5, 8, 1700),
    ]
    for i, (nm, greens, flowers, fprob, size, count) in enumerate(specs):
        r = rng(141 + i)
        def draw(d, w, h, ss, greens=greens, flowers=flowers, fprob=fprob, size=size, count=count, r=r):
            cx, cy = w / 2, h / 2
            for k in range(count):
                # cluster shape: a lumpy disc, denser in the middle
                rad = math.sqrt(r.random()) * w * 0.47
                a = r.random() * math.tau
                lump = 1.0 + 0.12 * math.sin(a * 5 + 1.3) + 0.08 * math.sin(a * 9)
                x, y = cx + math.cos(a) * rad * lump, cy + math.sin(a) * rad * lump
                depth = rad / (w * 0.47)
                is_f = flowers is not None and r.random() < fprob
                pal = flowers if is_f else greens
                c = pal[int(r.random() * len(pal))]
                shade = 0.62 + 0.38 * depth + r.normal(0, 0.06)
                col = tuple(int(np.clip(ch * shade, 0, 255)) for ch in c) + (255,)
                L = size * ss * (0.7 + 0.6 * r.random()) * (0.55 if is_f else 1.0)
                ang = r.random() * math.tau
                wv = L * (0.34 if not is_f else 0.8)
                ca, sa = math.cos(ang), math.sin(ang)
                pts = [(x - ca * L, y - sa * L), (x - sa * wv, y + ca * wv), (x + ca * L, y + sa * L), (x + sa * wv, y - ca * wv)]
                d.polygon(pts, fill=col)
        img = supersample(draw, S, S, ss=2)
        atlas.paste(img, ((i % 2) * S, (i // 2) * S))
    save('leaves', bleed(atlas), q=82)

def shrub():
    """A rounded shrub/hedge card (also used for bougainvillea-covered walls via the atlas)."""
    S = 256
    r = rng(151)
    def draw(d, w, h, ss):
        for k in range(1400):
            x = r.random() * w
            yb = h * (0.25 + 0.75 * (1 - math.sqrt(max(0.0, 1 - ((x - w / 2) / (w / 2)) ** 2))) * 0.6)
            y = yb + r.random() * (h - yb)
            g = r.random()
            depth = (y - yb) / max(1.0, h - yb)
            shade = 1.0 - 0.45 * depth
            col = (int((34 + 30 * g) * shade), int((66 + 46 * g) * shade), int((28 + 20 * g) * shade), 255)
            L = 5 * ss * (0.7 + 0.6 * r.random())
            ang = r.random() * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            d.polygon([(x - ca * L, y - sa * L), (x - sa * L * 0.4, y + ca * L * 0.4), (x + ca * L, y + sa * L), (x + sa * L * 0.4, y - ca * L * 0.4)], fill=col)
    img = supersample(draw, S, S, ss=2)
    save('shrub', bleed(img), q=88)


def shingle():
    """Asphalt shingle roofing: staggered tabs, 10 across and 8 courses per tile (about 3 x 1.6 m)."""
    W, H = 512, 512
    cols, rows = 10, 8
    cw, rh = W / cols, H / rows
    r = rng(161)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    row = np.floor(yy / rh).astype(int)
    off = (row % 2) * cw / 2 + (row % 3) * cw * 0.17
    col = np.floor(((xx + off) % W) / cw).astype(int)
    lx = ((xx + off) % W) - col * cw
    ly = (yy - row * rh) / rh
    tid = row * cols + col
    tone = r.random(cols * rows)[tid]
    grain = fnoise(W, 0.5, 162)
    gap = (lx < 2.2) | (lx > cw - 1.0)
    edge = smooth(0.86, 0.99, ly)
    h = (1 - ly) * 0.35 + 0.5 * grain * 0.3 - gap * 0.5 + edge * 0.15
    g = 0.22 + 0.06 * (tone - 0.5) + 0.06 * (grain - 0.5) - 0.08 * gap - 0.06 * smooth(0.0, 0.12, 1 - ly)
    rgb = np.stack([g * 1.0, g * 0.98, g * 0.95], -1)
    save('shingle_c', srgb_img(rgb), q=84)
    save('shingle_n', Image.fromarray(normal_map(blur_wrap(h, 0.8), 5.0)), q=88)

def gravel():
    """Flat-roof membrane with a scattering of gravel and seams, light grey (cool roof), about 6 m per tile."""
    n = 512
    f1, f2, cid = cells(n, 7000, 171)
    r = rng(172)
    stones = smooth(0.4, 1.4, f2 - f1) * (f1 < 2.6)
    tone = r.random(7000)[cid]
    mott = fnoise(n, 2.8, 173)
    g = 0.62 + 0.08 * (mott - 0.5) - 0.05 * stones * (tone - 0.3)
    seam = np.zeros((n, n)); seam[:, ::128] = 1; seam = blur_wrap(seam, 0.8)
    g -= seam * 0.06
    h = stones * (0.5 + 0.5 * tone) + 0.2 * mott - seam * 0.4
    rgb = np.stack([g, g * 0.99, g * 0.97], -1)
    save('gravel_c', srgb_img(rgb), q=82)
    save('gravel_n', Image.fromarray(normal_map(blur_wrap(h, 0.6), 2.0)), q=86)

# ---------------------------------------------------------------- embed
ALL = {
    'asphalt': asphalt, 'concrete': concrete, 'stucco': stucco, 'brick': brick, 'rooftile': rooftile,
    'corrugated': corrugated, 'grass': grass, 'terrain': terrain, 'ocean': ocean,
    'bark_fan': bark_fan, 'bark_date': bark_date,
    'frond_fan': lambda: frond_fan('frond_fan', True, 121), 'frond_dead': lambda: frond_fan('frond_dead', False, 122),
    'frond_pin': lambda: frond_pinnate('frond_pin', 131), 'leaves': leaf_atlas, 'shrub': shrub, 'shingle': shingle, 'gravel': gravel,
}

def embed():
    names = sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.webp'))
    lines = ['// ============================================================',
             '// Generated by tools/gentex.py: procedural textures embedded as data URIs. Do not edit by hand.',
             '// ============================================================',
             'const ASSETS = {']
    total = 0
    for nm in names:
        b = open(os.path.join(OUT, nm + '.webp'), 'rb').read()
        total += len(b)
        lines.append(f"  {nm}: 'data:image/webp;base64,{base64.b64encode(b).decode()}',")
    lines.append('};')
    open(os.path.join(ROOT, 'src', '03b_assets.js'), 'w').write('\n'.join(lines) + '\n')
    print(f'embedded {len(names)} textures, {total // 1024} KB raw')

if __name__ == '__main__':
    want = sys.argv[1:] or list(ALL)
    for k in want:
        print(k)
        ALL[k]()
    embed()
