# (V231) Photo people: one picture sheet per avatar (face 1024, body 768, hair 384, on 1792 x 1152, hair cut out by alpha)
# and one half-size sheet of its relief (red, green) and where there's skin (blue). Then everything packed for the page.
# python3 tools/photo/textures.py <rocketbox>/Assets/Avatars <ids.txt> <dir from convert.mjs> assets/models
import sys, os, glob, json, base64, gzip
import numpy as np
from PIL import Image, ImageFilter
R, lst, D, OUT = sys.argv[1:5]
W, H = 1792, 1152
RECT = {'head': (4, 4, 1016), 'body': (1028, 4, 760), 'opacity': (1028, 772, 376)}
def put(sheet, im, rc):
    x, y, s = rc
    im = im.resize((s, s), Image.LANCZOS); a = np.asarray(im); p = np.pad(a, ((4, 4), (4, 4), (0, 0)), mode='edge')
    sheet[y - 4:y + s + 4, x - 4:x + s + 4, :p.shape[2]] = p
M = {m['id']: m for m in json.load(open(D + '/meshes.json'))}
blob = b''; out = []
for p in open(lst).read().split():
    n = p.split('/')[1]; t = f'{R}/{p}/Textures/'; m = M[n]
    f = lambda s: (glob.glob(t + '*_' + s + '.tga') or [None])[0]
    im = {k: Image.open(f(k + '_color')).convert('RGB') for k in ('head', 'body')}
    op = Image.open(f('opacity_color')).convert('RGBA') if f('opacity_color') else None
    sheet = np.zeros((H, W, 4), np.uint8); sheet[..., 3] = 255
    for k in im: put(sheet, im[k], RECT[k])
    if op is not None:
        # colour under the see-through parts bled out from the hair, so its edges don't go pale with distance
        a = np.asarray(op).astype(np.float32); al = a[..., 3:] / 255; c = a[..., :3] * al; w = al.copy(); C, K = c.copy(), w.copy()
        bl = lambda x, r: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
        for r in (4, 12, 40):
            bc = np.dstack([bl(c[..., i], r) for i in range(3)]); bw = bl(w[..., 0] * 255, r)[..., None] / 255
            z = (K < 0.02); C = np.where(z, bc, C); K = np.where(z, bw, K)
        rgb = np.clip(C / np.maximum(K, 1e-4), 0, 255); mean = (c.sum((0, 1)) / max(w.sum(), 1)); rgb = np.where(K < 1e-3, mean, rgb)
        put(sheet, Image.fromarray(np.concatenate([rgb, a[..., 3:]], 2).astype(np.uint8), 'RGBA'), RECT['opacity'])
    # the face's own colour, then whatever has nearly that colour is skin
    hd = np.asarray(im['head'].resize((1024, 1024), Image.LANCZOS)).astype(np.float32)
    face = np.median(np.concatenate([hd[330:390, 380:440].reshape(-1, 3), hd[330:390, 590:650].reshape(-1, 3), hd[190:230, 470:560].reshape(-1, 3)]), 0)
    def ycc(x): y = x @ np.array([.299, .587, .114]); return y, (x[..., 2] - y) * .564, (x[..., 0] - y) * .713
    fy, fb, fr = ycc(face)
    def skin(a):
        y, b, r = ycc(a); g = np.maximum(y, 8) / fy     # (chroma scales with brightness)
        d = ((b / g - fb) ** 2 + (r / g - fr) ** 2) / (11 ** 2); s = np.exp(-d * .5) * np.clip((y / fy - .33) / .2, 0, 1)
        s = np.clip((s - .35) / .3, 0, 1); return np.asarray(Image.fromarray((s * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.5)))
    half = np.zeros((H // 2, W // 2, 3), np.uint8); half[..., :2] = 128
    for k in im:
        x, y, s = RECT[k]; x, y, s = x // 2, y // 2, s // 2; nm = np.asarray(Image.open(f(k + '_normal')).convert('RGB').resize((s, s), Image.LANCZOS)); sk = np.asarray(Image.fromarray(skin(np.asarray(im[k].resize((1024, 1024), Image.LANCZOS)).astype(np.float32))).resize((s, s), Image.LANCZOS))
        half[y - 2:y + s + 2, x - 2:x + s + 2] = np.pad(np.dstack([nm[..., 0], nm[..., 1], sk]), ((2, 2), (2, 2), (0, 0)), mode='edge')
    Image.fromarray(sheet, 'RGBA').save(f'{OUT}/pp_{n}.webp', quality=82, method=6, alpha_quality=90)
    Image.fromarray(half).save(f'{OUT}/pp_{n}_n.webp', quality=86, method=6)
    # its colours, for everything in the game that asks what somebody is wearing
    b = open(f'{D}/{n}.bin', 'rb').read(); nv = m['nv']; rd = lambda o, t, c: np.frombuffer(b, t, c, o)
    pos = rd(m['pos'], np.uint16, nv * 3).reshape(-1, 3) / 65535 * np.array(m['span']) + np.array(m['lo']); uv = rd(m['uv'], np.uint16, nv * 2).reshape(-1, 2) / 65535; fl = rd(m['fl'], np.uint8, nv); si = rd(m['si'], np.uint8, nv * 4).reshape(-1, 4)[:, 0]
    px = sheet[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)][:, :4]; sk = half[np.clip((uv[:, 1] * H / 2).astype(int), 0, H // 2 - 1), np.clip((uv[:, 0] * W / 2).astype(int), 0, W // 2 - 1)][:, 2]
    hx = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in c)
    def med(q, fb='#808080'): return hx(np.median(px[q][:, :3], 0)) if q.sum() > 5 else fb
    body = fl == 0
    m['col'] = {'skin': hx(face), 'hair': med((fl == 1) & (pos[:, 1] > 1.72) & (sk < 90)), 'top': med(body & (pos[:, 1] > 1.1) & (pos[:, 1] < 1.4) & (abs(pos[:, 0]) < .17) & (pos[:, 2] > .05) & (sk < 120)),
        'bottom': med(body & (pos[:, 1] > .55) & (pos[:, 1] < .9) & (sk < 120)), 'shoes': med(body & (pos[:, 1] < .1)), 'legs': round(float((sk[body & (pos[:, 1] > .2) & (pos[:, 1] < .4)] > 128).mean()), 2), 'arms': round(float((sk[body & ((si == 7) | (si == 8))] > 128).mean()), 2)}
    m['at'] = len(blob); blob += b; out.append(m)
    print(n, os.path.getsize(f'{OUT}/pp_{n}.webp') // 1024, os.path.getsize(f'{OUT}/pp_{n}_n.webp') // 1024, m['col'])
z = gzip.compress(blob, 9); json.dump({'people': out, 'gz': base64.b64encode(z).decode()}, open(f'{OUT}/photo_people.json', 'w'), separators=(',', ':'))
print('meshes', len(blob) // 1024, 'KB ->', len(z) * 4 // 3 // 1024, 'KB')
