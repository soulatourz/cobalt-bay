#!/usr/bin/env python3
"""Packs the pictures made for the game (art/<ID>.png|jpg|jpeg|webp, IDs from the image shot list) into
src/03d_art.js as webp data URIs: cropped to the shape each one is shown at, sized to its texture cell,
graffiti cut out of its white wall. Run it, then build.

  python3 tools/pack_art.py            # every picture in art/
"""
import base64, glob, io, os, re, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'art')
OUT = os.path.join(ROOT, 'src', '03d_art.js')

# how each picture is used: (width, height, mode, quality); mode: cover = crop to fill, alpha = graffiti cut-out
SPEC = {}
for i in range(1, 14): SPEC[f'A{i}'] = (682, 256, 'cover', 82)          # billboard cells (8:3)
SPEC['A13'] = (682, 256, 'extend', 84)                                  # a square studio shot, widened
for k in ('T1', 'T2'): SPEC[k] = (1920, 1080, 'cover', 80)              # title / loading backgrounds
for i in range(1, 10): SPEC[f'P{i}'] = (256, 256, 'portrait', 86)       # subtitle portraits
for k in ('S1', 'S2', 'S7'): SPEC[k] = (640, 360, 'cover', 82)          # TV screens, the gig banner (16:9)
for k in ('S3', 'S4', 'S5', 'S6'): SPEC[k] = (512, 256, 'cover', 84)    # wall art (2:1)
for k in ('S8', 'S9'): SPEC[k] = (256, 384, 'cover', 84)                # base posters (2:3)
SPEC['S10'] = (256, 256, 'cover', 84)                                   # police poster
# pictures that want a tighter frame before they're fitted (fractions of the source: left, top, right, bottom)
PRECROP = {'A13': (0.0, 0.22, 1.0, 0.86)}
for i in range(1, 9): SPEC[f'G{i}'] = (256, 256, 'alpha', 86)           # graffiti
for i in range(1, 17): SPEC[f'R{i}'] = (256, 256, 'figure', 86)         # residents: a face cut from a full-body photo
for i in range(1, 7): SPEC[f'C{i}'] = (682, 256, 'extend', 84)          # car photos, widened into billboards

# the characters chat's names for its pictures (people-isaiah.png, car-taglio.png) and the IDs they become
ALIASES = {f'people-{n}': f'R{i}' for i, n in enumerate(['isaiah', 'jalen', 'darius', 'aaliyah', 'luis', 'sofia', 'camila', 'harpreet', 'priya', 'grace', 'daniel', 'layla', 'nina', 'ryan', 'bill', 'emily'], 1)}
ALIASES.update({f'car-{n}': f'C{i}' for i, n in enumerate(['falke', 'aurel', 'vespra', 'taglio', 'apex', 'filigrana'], 1)})


def cover(im, w, h, fy=0.5):
    iw, ih = im.size
    s = max(w / iw, h / ih)
    sw, sh = w / s, h / s
    x0 = (iw - sw) / 2
    y0 = (ih - sh) * fy
    return im.resize((w, h), Image.LANCZOS, box=(x0, y0, x0 + sw, y0 + sh))


def extend(im, w, h):
    """A square studio shot on a dark backdrop, made wide: the picture on the right, the backdrop carried on
    to the left from the picture's own left edge, the seam feathered."""
    im = im.convert('RGB')
    H = 900
    sq = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    W = round(H * w / h)
    a = np.asarray(sq).astype(np.float32)
    edge = a[:, :12, :].mean(axis=1)                       # the backdrop's colour down its left edge
    # soften it vertically so the fill carries no detail, then lay it across the new width
    edge_img = Image.fromarray(np.clip(edge[:, None, :], 0, 255).astype(np.uint8).repeat(8, axis=1))
    edge = np.asarray(edge_img.filter(ImageFilter.GaussianBlur(18))).astype(np.float32)[:, 0, :]
    canvas = np.repeat(edge[:, None, :], W, axis=1)
    # a touch of falloff toward the far left, like a studio light
    xs = np.linspace(0.82, 1.0, W - sq.width)[None, :, None]
    canvas[:, :W - sq.width, :] *= xs
    x0 = W - sq.width
    feather = 160
    ramp = np.clip(np.arange(sq.width) / feather, 0, 1)[None, :, None]
    canvas[:, x0:, :] = canvas[:, x0:, :] * (1 - ramp) + a * ramp
    out = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    return out.resize((w, h), Image.LANCZOS)


def portrait(im, w, h):
    im = im.convert('RGB')
    iw, ih = im.size
    side = min(iw, ih)
    # head-and-shoulders: keep the top of the frame when it's tall
    x0 = (iw - side) / 2
    y0 = max(0, (ih - side) * 0.25)
    return im.resize((w, h), Image.LANCZOS, box=(x0, y0, x0 + side, y0 + side))


def figure(im, w, h):
    """A full-body photo on a plain backdrop: find the person, then the head at the top of them, and frame
    the head and shoulders."""
    rgb = im.convert('RGB')
    a = np.asarray(rgb).astype(np.float32)
    H, W = a.shape[:2]
    # the backdrop's colour from the border, the person = whatever differs from it
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    diff = np.abs(a - bg).sum(axis=2)
    mask = diff > 38
    rows = np.where(mask.mean(axis=1) > 0.004)[0]
    if len(rows) < 10:
        return portrait(im, w, h)
    top, bot = rows[0], rows[-1]
    ph = bot - top
    # the head: the top ~13% of the figure; centre it on that band's columns
    band = mask[top:top + max(4, int(ph * 0.13))]
    cols = np.where(band.any(axis=0))[0]
    cx = (cols[0] + cols[-1]) / 2 if len(cols) else W / 2
    head = ph * 0.13
    side = min(W, H, head * 2.6)
    cy = top + head * 0.95
    x0 = max(0, min(W - side, cx - side / 2)); y0 = max(0, min(H - side, cy - side * 0.42))
    return rgb.resize((w, h), Image.LANCZOS, box=(x0, y0, x0 + side, y0 + side))


def cutout(im, w, h):
    """Graffiti on a white wall: the white goes clear, the paint keeps its colour (un-mixed from the white)."""
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    wht = a.min(axis=2)
    # how much paint: none on the white wall, all of it on full colour
    t = np.clip((wht - 0.78) / (0.96 - 0.78), 0, 1)
    alpha = 1 - t * t * (3 - 2 * t)
    # also count strong colour as paint even where it is light
    sat = a.max(axis=2) - a.min(axis=2)
    alpha = np.clip(np.maximum(alpha, sat * 2.2), 0, 1)
    rgb = np.where(alpha[..., None] > 0.02, (a - (1 - alpha[..., None])) / np.maximum(alpha[..., None], 0.02), 0)
    rgba = np.dstack([np.clip(rgb, 0, 1), alpha])
    img = Image.fromarray((rgba * 255).astype(np.uint8), 'RGBA')
    # trim to the paint, then fit inside the cell with a margin
    ys, xs = np.where(alpha > 0.12)
    if len(xs):
        pad = 6
        img = img.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(img.width, xs.max() + pad), min(img.height, ys.max() + pad)))
    s = min((w - 12) / img.width, (h - 12) / img.height)
    img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    cell = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    cell.paste(img, ((w - img.width) // 2, (h - img.height) // 2), img)
    return cell


def pack(path):
    # the ID from the file name: A1.png, a01-kestrel.jpg, "P3 (2).png" ... (an upload's hash prefix dropped)
    base = re.sub(r'^[0-9a-f]{8}-', '', os.path.splitext(os.path.basename(path))[0])
    al = next((v for k, v in ALIASES.items() if re.search(r'(?<![a-z])' + re.escape(k) + r'(?![a-z])', base.lower())), None)
    if al and not re.search(r'(side|rear|back|front)$', base.lower()):
        base = al
    m = re.search(r'(?<![A-Za-z0-9])([ATPSGRCatpsgrc])\s*-?\s*0*(\d{1,2})(?!\d)', base)
    key = (m.group(1).upper() + m.group(2)) if m else base.upper()
    if key not in SPEC:
        print('skipped (no such ID):', os.path.basename(path)); return None
    w, h, mode, q = SPEC[key]
    im = Image.open(path)
    im.load()
    if key in PRECROP:
        l, t, r, b = PRECROP[key]
        im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
    if mode == 'alpha': out = cutout(im, w, h)
    elif mode == 'extend': out = extend(im, w, h)
    elif mode == 'portrait': out = portrait(im, w, h)
    elif mode == 'figure': out = figure(im, w, h)
    else: out = cover(im.convert('RGB'), w, h)
    buf = io.BytesIO()
    out.save(buf, 'WEBP', quality=q, method=6)
    data = buf.getvalue()
    print(f'{key:4s} {os.path.basename(path):28s} -> {w}x{h} {mode:8s} {len(data) // 1024} KB')
    return key, 'data:image/webp;base64,' + base64.b64encode(data).decode()


def main():
    files = sorted(glob.glob(os.path.join(ART, '*')))
    items = [r for r in (pack(f) for f in files if re.search(r'\.(png|jpe?g|webp)$', f, re.I)) if r]
    items.sort(key=lambda kv: (kv[0][0], int(kv[0][1:])))
    body = ',\n'.join(f"  {k}: '{v}'" for k, v in items)
    js = ('// ============================================================\n'
          '// Pictures made for the game: billboard photos, the title art, portraits, screens, wall art, posters\n'
          '// and graffiti. Generated by tools/pack_art.py from art/ (IDs from the image shot list); do not edit.\n'
          '// ============================================================\n'
          'const ART = {\n' + body + ('\n' if body else '') + '};\n')
    open(OUT, 'w').write(js)
    print(f'{len(items)} pictures, {len(js) // 1024} KB -> {os.path.relpath(OUT, ROOT)}')


if __name__ == '__main__':
    main()
