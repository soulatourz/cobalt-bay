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
    vid, F = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    V = Z[g + '_V'][vid]; w = segw[vid]
    p = new_pose(); p.update(aFl0=-0.5, aAb0=0.09, eFl0=-0.9, aFl1=-0.5, aAb1=0.09, eFl1=-0.9)
    Wn = fk(p, dims)
    for fist in (0.0, 1.0):
        Vs = lbs(V + fist * Z[g + '_D_fist'][vid], Wn, Wb, w)
        for side in (9, 10):
            hc = Wn[side][:3, 3] + Wn[side][:3, :3] @ np.array([0, -0.07, 0])
            for yaw in (0.0, 1.2 if side == 9 else -1.2):
                imgs.append(render(Vs, F, None, size=(240, 240), yaw=yaw, pitch=0.3, center=hc, scale=1300))
sheet(imgs, 8).save(out)
