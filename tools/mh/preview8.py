import numpy as np, sys
from PIL import Image
from render import render, sheet
Z = np.load('out/people_body.npz')
out = sys.argv[1]
imgs = []
for g in 'mf':
    tex = np.asarray(Image.open('out/face_%s.png' % g)).astype(float)[::-1] / 255
    vid, F = Z['%s_near_vid' % g], Z['%s_near_faces' % g]
    V = Z[g + '_V'][vid]; uv = Z[g + '_fuv'][vid]
    px = np.clip((uv[:, 0] * 511).astype(int), 0, 511); py = np.clip((uv[:, 1] * 511).astype(int), 0, 511)
    t = tex[py, px]
    col = np.ones((len(V), 3)) * [0.85, 0.68, 0.58]
    col *= (1 - 0.85 * t[:, 0:1])
    col = col * (1 - t[:, 1:2]) + t[:, 1:2] * [0.7, 0.35, 0.35]
    col = col * (1 - 0.7 * t[:, 2:3]) + 0.7 * t[:, 2:3] * [0.25, 0.22, 0.22]
    col *= (1 - 0.5 * t[:, 3:4])
    eye = (Z[g + '_V'][Z['mat'] == 1].mean(0) + Z[g + '_V'][Z['mat'] == 2].mean(0)) / 2
    for yaw in (0, 0.7, 1.4):
        imgs.append(render(V, F, col, size=(400, 400), yaw=yaw, center=eye - [0, 0.04, 0], scale=1700))
sheet(imgs, 3).save(out)
im = Image.open('out/face_m.png'); a = np.asarray(im).astype(float)
print('alpha coverage', (a[..., 3] > 0).mean(), 'beard', (a[..., 2] > 0).mean())
