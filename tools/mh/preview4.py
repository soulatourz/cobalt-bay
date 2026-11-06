import numpy as np, sys
from body import *
from render import render, quads_to_tris, sheet
out = sys.argv[1]
imgs = []
for g in ('m', 'f'):
    V = shape(g)
    fit = Fit(g, V)
    Vb = fit.retarget(V)
    col = np.ones((NV, 3)) * 0.85
    for grp, c in (('helper-l-eye', (0.9, 0.9, 1.0)), ('helper-r-eye', (0.9, 0.9, 1.0)), ('helper-l-eyelashes-1', (0.1, 0.1, 0.1)), ('helper-l-eyelashes-2', (0.3, 0.1, 0.1)), ('helper-r-eyelashes-1', (0.1, 0.1, 0.1)), ('helper-r-eyelashes-2', (0.3, 0.1, 0.1)), ('helper-skirt', (0.2, 0.5, 0.9)), ('helper-hair', (0.6, 0.4, 0.2))):
        col[B.groups[grp]] = c
    Fq, _ = B.faces('body', 'helper-l-eye', 'helper-r-eye', 'helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2')
    F = quads_to_tris(Fq)
    hc = Vb[B.groups['joint-head']].mean(0) if False else None
    eye = (Vb[B.groups['helper-l-eye']].mean(0) + Vb[B.groups['helper-r-eye']].mean(0)) / 2
    imgs.append(render(Vb, F, col, size=(500, 500), yaw=0.0, center=eye - [0, 0.03, 0], scale=2600))
    imgs.append(render(Vb, F, col, size=(500, 500), yaw=0.5, center=eye - [0, 0.03, 0], scale=2600))
    Fq2, _ = B.faces('body', 'helper-skirt', 'helper-hair')
    imgs.append(render(Vb, quads_to_tris(Fq2), col, size=(500, 500), yaw=0.6, center=[0, 1.1, 0], scale=500))
sheet(imgs, 3).save(out)
print('lash verts', [len(B.groups[k]) for k in B.groups if 'lash' in k])
