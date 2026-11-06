import numpy as np, sys
from garments import *
from render import render, sheet
imgs = []
for g, st in (('m', 'sneaker'), ('m', 'dress'), ('m', 'boot'), ('f', 'flat'), ('f', 'sneaker')):
    vid, Fb = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    Vb = Z[g + '_V'][vid]
    keep = Z[g + '_legT'][vid] < 1.03
    Fb2 = Fb[keep[Fb].all(1)]
    V, F, W, T, tone = shoe_style(g, st, 'near')
    allV = np.concatenate([Vb, V]); allF = np.concatenate([Fb2, F + len(Vb)])
    sc = np.where(tone[:, 0:1] < SHOE[st]['sole'], np.array([[0.9, 0.9, 0.88]]), np.array([[0.25, 0.3, 0.45]]))
    col = np.concatenate([np.ones((len(Vb), 3)) * [0.85, 0.7, 0.6], sc])
    for yaw in (0.6, -1.5):
        imgs.append(render(allV, allF, col, size=(260, 260), yaw=yaw, pitch=0.25, center=[0.19, 0.08, 0.06], scale=900))
sheet(imgs, 5).save(sys.argv[1])
