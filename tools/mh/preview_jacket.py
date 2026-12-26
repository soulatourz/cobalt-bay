import numpy as np, sys
from garments import *
from render import render, sheet
imgs = []
for g in 'mf':
    vid, Fb = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    Vb = Z[g + '_V'][vid]
    V, F, W, tone, src = jacket(g, 'near')
    allV = np.concatenate([Vb, V]); allF = np.concatenate([Fb, F + len(Vb)])
    lap = (tone[:, 0:1] < 0.03).astype(float)
    col = np.concatenate([np.ones((len(Vb), 3)) * [0.85, 0.7, 0.6], np.ones((len(V), 3)) * [0.25, 0.27, 0.32] * (1 - 0.3 * lap)])
    for yaw in (0.3, 2.8):
        imgs.append(render(allV, allF, col, size=(300, 400), yaw=yaw, center=[0, 1.15, 0], scale=520))
    if g == 'f':
        Vs, Fs, Ws, ts = skirt(g, 'near', 1.0, 0.25)
        allV = np.concatenate([Vb, Vs]); allF = np.concatenate([Fb, Fs + len(Vb)])
        col = np.concatenate([np.ones((len(Vb), 3)) * [0.85, 0.7, 0.6], np.ones((len(Vs), 3)) * [0.6, 0.2, 0.25]])
        for yaw in (0.3, 1.6):
            imgs.append(render(allV, allF, col, size=(300, 400), yaw=yaw, center=[0, 0.85, 0], scale=520))
sheet(imgs, 6).save(sys.argv[1])
