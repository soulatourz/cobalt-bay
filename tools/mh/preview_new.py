# Quick looks at the newer garments on the bind-pose bodies: python3 preview_new.py out.png [what...]
import sys, time
import numpy as np
from garments import Z
from garments2 import locs, twists, braid, dastar, hijab, hardhat, carried, camera
from render import render, sheet

out = sys.argv[1]
what = sys.argv[2:] or ['locs', 'twists', 'braid', 'dastar', 'hijab', 'hard']
FN = {'locs': ('m', locs, [0.1, 0.1, 0.1]), 'locsf': ('f', locs, [0.1, 0.1, 0.1]), 'twists': ('m', twists, [0.08, 0.06, 0.05]), 'braid': ('f', braid, [0.06, 0.05, 0.05]),
      'dastar': ('m', dastar, [0.42, 0.08, 0.15]), 'hijab': ('f', hijab, [0.6, 0.68, 0.56]), 'hard': ('m', hardhat, [0.92, 0.92, 0.9])}
imgs = []
for w in what:
    lod = 'near'
    if w.endswith(':far'):
        w, lod = w[:-4], 'far'
    if w in FN:
        g, fn, c = FN[w]
        t0 = time.time()
        V, F, W, T, tone = fn(g, lod)
        print(w, lod, len(V), 'verts', len(F), 'tris', '%.1fs' % (time.time() - t0))
        zoom, cy = (650, -0.12) if w in ('braid', 'hijab', 'locs', 'locsf') else (900, -0.05)
    else:
        g = 'f' if w.endswith('f') else 'm'
        kind = w.rstrip('fm') if w not in ('camera', 'cameraf') else 'camera'
        V, F, W, T, tone = camera(g, lod) if kind == 'camera' else carried(g, kind, lod)
        c = [0.85, 0.85, 0.85]
        zoom, cy = 300, None
    vid, Fb = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    Vb = Z[g + '_V'][vid]
    allV = np.concatenate([Vb, V]); allF = np.concatenate([Fb, F + len(Vb)])
    col = np.concatenate([np.ones((len(Vb), 3)) * [0.85, 0.66, 0.52], np.ones((len(V), 3)) * c * (0.8 + 0.2 * np.clip(tone[:, 1:2], 0, 1))])
    eye = Vb[Z['mat'][vid] == 1].mean(0) * [0, 1, 1]
    center = eye + [0, cy, -0.04] if cy is not None else V.mean(0)
    for yaw in (0.4, 1.6, 2.9):
        imgs.append(render(allV, allF, col, size=(300, 340), yaw=yaw, center=center, scale=zoom))
sheet(imgs, 6).save(out)
print('saved', out)
