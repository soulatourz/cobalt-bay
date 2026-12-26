# quick look at the V48 cuts: each from the front quarter, the side and the back quarter
import numpy as np, sys, time
from garments import *
from render import render, sheet
out = sys.argv[1]
styles = [s.split(':') for s in sys.argv[2].split(',')]
lod = sys.argv[3] if len(sys.argv) > 3 else 'near'
imgs = []
for g, st in styles:
    t0 = time.time()
    vid, Fb = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    Vb = Z[g + '_V'][vid]
    V, F, W, T, tone = (hair_style2 if st in HAIR_M2 + HAIR_F2 and not (st == 'buzz' and g == 'm') else hair_style)(g, st, lod)
    print(g, st, lod, len(V), 'verts', len(F), 'tris', '%.1fs' % (time.time() - t0))
    allV = np.concatenate([Vb, V]); allF = np.concatenate([Fb, F + len(Vb)])
    col = np.concatenate([np.ones((len(Vb), 3)) * [0.85, 0.7, 0.6], np.ones((len(V), 3)) * [0.35, 0.22, 0.12] * (0.75 + 0.25 * np.cos(tone[:, 0:1] * 40))])
    eye = Vb[Z['mat'][vid] == 1].mean(0) * [0, 1, 1]
    for yaw in (0.5, 1.57, 2.6):
        imgs.append(render(allV, allF, col, size=(220, 260), yaw=yaw, center=eye + [0, 0.0, -0.045], scale=700))
sheet(imgs, 6).save(out)
print('saved', out)
