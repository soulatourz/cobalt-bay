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
    Vb = fit.retarget(V)
    p = new_pose()
    p.update(aFl0=0.02, aAb0=0.09, eFl0=-0.16, aFl1=0.02, aAb1=0.09, eFl1=-0.16, lAb0=0.03, kFl0=0.04, lAb1=0.03, kFl1=0.04)
    Vs = lbs(Vb, fk(p, fit.dims), fit.W)
    col = np.ones((len(V), 3)) * 0.8
    for yaw in (0, 0.6, 2.5):
        imgs.append(render(Vs, F, col, size=(500, 500), yaw=yaw, center=[0, 1.3, 0], scale=900))
sheet(imgs, 3).save(out)
