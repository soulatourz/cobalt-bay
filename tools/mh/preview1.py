import numpy as np, sys
from body import *
from render import render, quads_to_tris, sheet
from rig import fk, new_pose
out = sys.argv[1]
imgs = []
Fq, _ = B.faces('body', 'helper-l-eye', 'helper-r-eye')
F = quads_to_tris(Fq)
for g in ('m', 'f'):
    V = shape(g)
    fit = Fit(g, V)
    fit.report()
    Vb = fit.retarget(V)
    # a standing game pose
    p = new_pose()
    p.update(aFl0=0.02, aAb0=0.09, eFl0=-0.16, aFl1=0.02, aAb1=0.09, eFl1=-0.16, lAb0=0.03, kFl0=0.04, lAb1=0.03, kFl1=0.04)
    Wn = fk(p, fit.dims)
    Vs = lbs(Vb, Wn, fit.W)
    col = np.ones((len(V), 3)) * 0.8
    for VV in (fit.metres(V), Vb, Vs):
        imgs.append(render(VV, F, col, size=(300, 600), center=[0, 0.9, 0], scale=300))
    imgs.append(render(Vs, F, col, size=(300, 600), yaw=np.pi / 2, center=[0, 0.9, 0], scale=300))
sheet(imgs, 4).save(out)
