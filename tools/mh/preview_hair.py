import numpy as np, sys
from garments import *
from render import render, sheet
out = sys.argv[1]
styles = [('f', 'long'), ('f', 'bob'), ('m', 'short'), ('f', 'pixie')]
imgs = []
for g, st in styles:
    vid, Fb = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    Vb = Z[g + '_V'][vid]
    V, F, W, T, tone = hair_style(g, st, 'near')
    allV = np.concatenate([Vb, V]); allF = np.concatenate([Fb, F + len(Vb)])
    col = np.concatenate([np.ones((len(Vb), 3)) * [0.85, 0.7, 0.6], np.ones((len(V), 3)) * [0.35, 0.22, 0.12] * (0.7 + 0.3 * tone[:, 1:2].clip(0, 1))])
    eye = Vb[Z['mat'][vid] == 1].mean(0) * [0, 1, 1]
    for yaw in (0.5, 2.6):
        imgs.append(render(allV, allF, col, size=(260, 300), yaw=yaw, center=eye + [0, -0.05, -0.04], scale=900))
sheet(imgs, 8).save(out)
