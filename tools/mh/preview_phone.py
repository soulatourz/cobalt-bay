# The phone pose: right forearm raised and turned palm-up, a phone in the palm, head down.
import numpy as np, sys
from garments import Z, phone, SEGW
from render import render, sheet
from rig import fk, new_pose
from body import lbs
segw = Z['segw']
tw = float(sys.argv[2]) if len(sys.argv) > 2 else 1.15
imgs = []
for g in 'mf':
    dims = dict(zip(('shX', 'shY', 'nY', 'hipX'), Z[g + '_dims']))
    Wb = Z[g + '_bindW']
    vid, Fb = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    Vb = Z[g + '_V'][vid].copy(); w = segw[vid]
    fist = 0.42 * (w[:, 10] + w[:, 8] * 0.0)
    Vb = Vb + fist[:, None] * Z[g + '_D_fist'][vid] * (Z[g + '_V'][vid][:, 0:1] < 0)
    Vp, Fp, Wp, Tp, tone = phone(g, 'near')
    p = new_pose()
    p.update(aFl0=0.02, aAb0=0.09, eFl0=-0.16, aFl1=-0.42, aAb1=0.14, aYw1=0.32, eFl1=-1.95, wr1=0.25, nX=0.42, sX=0.04, tw1=tw)
    Wn = fk(p, dims)
    Vs = lbs(Vb, Wn, Wb, w)
    Vps = lbs(Vp, Wn, Wb, Wp)
    allV = np.concatenate([Vs, Vps]); allF = np.concatenate([Fb, Fp + len(Vs)])
    col = np.concatenate([np.ones((len(Vs), 3)) * [0.85, 0.68, 0.58], np.where(tone[:, 0:1] > 0.5, [0.15, 0.35, 0.6], [0.12, 0.12, 0.13])])
    hc = Wn[10][:3, 3]
    for yaw, pitch, cen, sc in ((0.5, 0.15, [0, 1.15, 0], 420), (-1.4, 0.1, [0, 1.15, 0], 420), (2.6, 0.5, hc, 1500), (0.3, 0.9, hc, 1500)):
        imgs.append(render(allV, allF, col, size=(320, 420), yaw=yaw, pitch=pitch, center=cen, scale=sc))
sheet(imgs, 4).save(sys.argv[1])
