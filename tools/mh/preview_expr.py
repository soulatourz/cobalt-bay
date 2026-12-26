import numpy as np, sys
from render import render, sheet
Z = np.load('out/people_body.npz')
imgs = []
for g in 'mf':
    vid, F = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    V = Z[g + '_V'][vid]
    eye = V[Z['mat'][vid] == 1].mean(0) * [0, 1, 1]
    for name, w in (('none', {}), ('blink', {'blink': 1}), ('smile', {'smile': 1}), ('talk', {'mouth': 0.5}), ('angry', {'browsDown': 1}), ('scared', {'browsUp': 1, 'mouth': 0.35})):
        P = V.copy()
        for k, a in w.items():
            P += a * Z['%s_D_%s' % (g, k)][vid]
        imgs.append(render(P, F, None, size=(220, 240), yaw=0.25, center=eye + [0, -0.035, 0], scale=1500))
sheet(imgs, 6).save(sys.argv[1])
