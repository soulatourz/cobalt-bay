import numpy as np, sys
from render import render, sheet
from rig import fk, new_pose, NSEG
Z = np.load('out/people_body.npz')
segw = Z['segw']
out = sys.argv[1]
imgs = []
def lbs(Vb, Wn, Wb, w):
    o = np.zeros_like(Vb)
    for s in range(NSEG):
        m = w[:, s] > 0
        if not m.any(): continue
        M = Wn[s] @ np.linalg.inv(Wb[s])
        o[m] += w[m, s, None] * (Vb[m] @ M[:3, :3].T + M[:3, 3])
    return o
for g in ('m', 'f'):
    dims = dict(zip(('shX', 'shY', 'nY', 'hipX'), Z[g + '_dims']))
    Wb = Z[g + '_bindW']
    for lod in ('near', 'far'):
        vid, F = Z['%s_%s_vid' % (g, lod)], Z['%s_%s_faces' % (g, lod)]
        V = Z[g + '_V'][vid]
        w = segw[vid]
        p = new_pose(); p.update(aFl0=0.02, aAb0=0.09, eFl0=-0.16, aFl1=0.02, aAb1=0.09, eFl1=-0.16, lAb0=0.03, kFl0=0.04, lAb1=0.03, kFl1=0.04)
        Vs = lbs(V, fk(p, dims), Wb, w)
        ao = Z[g + '_ao'][vid]; ao = np.clip(ao / np.percentile(ao, 95), 0, 1)
        armT, legT = Z[g + '_armT'][vid], Z[g + '_legT'][vid]
        col = np.stack([0.3 + 0.6 * ao] * 3, 1)
        imgs.append(render(Vs, F, col, size=(300, 600), center=[0, 0.9, 0], scale=300))
        if lod == 'near':
            # region test: sleeves to 0.3, trousers to 1.0
            c2 = np.ones((len(V), 3)) * [0.85, 0.65, 0.5]
            top = (armT < 0.3) & (Vs[:, 1] > 0.95) & (Z[g + '_V'][vid][:, 1] < 1.47)
            c2[top | (armT == -2) & (V[:, 1] > 0.95) & (V[:, 1] < 1.45)] = [0.2, 0.3, 0.7]
            c2[(legT > -2) & (legT < 1.0) | (legT == -2) & (V[:, 1] <= 0.95) & (V[:, 1] > 0.8)] = [0.15, 0.15, 0.2]
            imgs.append(render(Vs, F, c2 * col, size=(300, 600), center=[0, 0.9, 0], scale=300))
            # fist morph
            Vf = V + Z[g + '_D_fist'][vid]
            p2 = dict(p); p2.update(aFl0=-1.4, eFl0=-1.2, aFl1=-1.4, eFl1=-1.2)
            Vs2 = lbs(Vf, fk(p2, dims), Wb, w)
            imgs.append(render(Vs2, F, col, size=(300, 600), yaw=0.8, center=[0, 0.9, 0], scale=300))
sheet(imgs, 4).save(out)
