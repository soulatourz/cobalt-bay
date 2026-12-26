import numpy as np, sys
from body import *
from render import render, quads_to_tris, sheet
from rig import fk, new_pose
import scipy.sparse as sp
out = sys.argv[1]
Fq, _ = B.faces('body', 'helper-l-eye', 'helper-r-eye')
F = quads_to_tris(Fq)
# adjacency over the body quads
Fb, _ = B.faces('body')
rows, cols = [], []
for k in range(4):
    a, b = Fb[:, k], Fb[:, (k + 1) % 4]
    rows += [a, b]; cols += [b, a]
rows = np.concatenate(rows); cols = np.concatenate(cols)
A = sp.coo_matrix((np.ones(len(rows)), (rows, cols)), shape=(NV, NV)).tocsr()
A.data[:] = 1
deg = np.asarray(A.sum(1)).ravel()
Dinv = sp.diags(1 / np.maximum(deg, 1))
Lavg = Dinv @ A
def smooth_weights(W, segs, iters, alpha=0.5):
    W = W.copy()
    # region: vertices touching any of segs with partial weights, grown a few rings
    reg = (W[:, segs].sum(1) > 0.02) & (W[:, segs].sum(1) < 0.98)
    for _ in range(4):
        reg = reg | (A @ reg.astype(float) > 0)
    reg &= W[:, segs].sum(1) > 0.0
    for _ in range(iters):
        Wn = Lavg @ W
        W[reg] = (1 - alpha) * W[reg] + alpha * Wn[reg]
    W /= W.sum(1, keepdims=True)
    return W
imgs = []
for g in ('m', 'f'):
    V = shape(g)
    fit = Fit(g, V)
    Vb = fit.retarget(V)
    p = new_pose()
    p.update(aFl0=0.02, aAb0=0.09, eFl0=-0.16, aFl1=0.02, aAb1=0.09, eFl1=-0.16, lAb0=0.03, kFl0=0.04, lAb1=0.03, kFl1=0.04)
    Wn = fk(p, fit.dims)
    for it in (0, 12, 30):
        Ws = smooth_weights(SEGW, [1, 5, 6], it) if it else SEGW
        Vs = lbs(Vb, Wn, fit.W, Ws)
        col = np.stack([0.4 + 0.6 * Ws[:, 5] + 0.6 * Ws[:, 6], 0.75 * np.ones(NV), 0.4 + 0.6 * Ws[:, 1]], 1) * 0.9
        imgs.append(render(Vs, F, col, size=(400, 400), yaw=0.35, center=[0, 1.3, 0], scale=750))
sheet(imgs, 3).save(out)
