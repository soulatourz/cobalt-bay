# The game's rig (src/07a_body.js) in Python: segment frames from a pose, so the bind skeleton used to retarget
# the meshes is exactly the one the game computes.
import numpy as np

NSEG = 17
# per-gender skeleton dims in body units (S = 1 is a 1.80 m man; women are drawn at S ~ 0.95)
DIMS = {
    'm': dict(shX=0.212, shY=0.362, nY=0.48, hipX=0.108),
    'f': dict(shX=0.176, shY=0.381, nY=0.48, hipX=0.102),
}
UARM, FARM, THIGH, SHIN = 0.28, 0.25, 0.44, 0.42


def trs(tx, ty, tz, ry, rx, rz):
    """Translation and rotation Ry(ry) Rx(rx) Rz(rz) (three.js 'YXZ'), as in setTRS."""
    a, b = np.cos(rx), np.sin(rx)
    c, d = np.cos(ry), np.sin(ry)
    e, f = np.cos(rz), np.sin(rz)
    ce, cf, de, df = c * e, c * f, d * e, d * f
    M = np.eye(4)
    M[0, :3] = [ce + df * b, de * b - cf, a * d]
    M[1, :3] = [a * f, a * e, -b]
    M[2, :3] = [cf * b - de, df + ce * b, a * c]
    M[:3, 3] = [tx, ty, tz]
    return M


def new_pose():
    return dict(hipY=0.96, hipX=0, hipZ=0, bodyPitch=0, bodyRoll=0, pY=0, pX=0, pZ=0, sY=0, sX=0, sZ=0, nY=0, nX=0, nZ=0,
                aFl0=0, aAb0=0, aYw0=0, eFl0=0, wr0=0, aFl1=0, aAb1=0, aYw1=0, eFl1=0, wr1=0,
                lFl0=0, lAb0=0, lYw0=0, kFl0=0, fFl0=0, lFl1=0, lAb1=0, lYw1=0, kFl1=0, fFl1=0)


AK = [['aFl0', 'aAb0', 'aYw0', 'eFl0', 'wr0'], ['aFl1', 'aAb1', 'aYw1', 'eFl1', 'wr1']]
LK = [['lFl0', 'lAb0', 'lYw0', 'kFl0', 'fFl0'], ['lFl1', 'lAb1', 'lYw1', 'kFl1', 'fFl1']]


def fk(p, dims, root=None):
    """Segment world matrices (17 x 4x4) for pose p, as Rig.fk does (root: 4x4, default identity)."""
    W = [None] * NSEG
    R = np.eye(4) if root is None else root
    W[0] = R @ trs(p['hipX'], p['hipY'], p['hipZ'], p['pY'], p['bodyPitch'] + p['pX'], p['bodyRoll'] + p['pZ'])
    W[1] = W[0] @ trs(0, 0.08, 0, p['sY'], p['sX'], p['sZ'])
    W[2] = W[1] @ trs(0, dims['nY'], 0, p['nY'], p['nX'], p['nZ'])
    W[3] = W[2].copy(); W[4] = W[2].copy()
    for i in range(2):
        s = -1 if i else 1
        a, l = AK[i], LK[i]
        W[5 + i] = W[1] @ trs(s * dims['shX'], dims['shY'], 0, -s * p[a[2]], p[a[0]], s * p[a[1]])
        W[7 + i] = W[5 + i] @ trs(0, -UARM, 0, 0, p[a[3]], 0)
        tw = p.get('tw%d' % i, 0)          # forearm twist (supination +), half in the forearm, half at the wrist
        if tw:
            W[7 + i] = W[7 + i] @ trs(0, 0, 0, s * tw / 2, 0, 0)
        W[9 + i] = W[7 + i] @ trs(0, -FARM, 0, 0, p[a[4]], 0)
        if tw:
            W[9 + i] = W[9 + i] @ trs(0, 0, 0, s * tw / 2, 0, 0)
        W[11 + i] = W[0] @ trs(s * dims['hipX'], -0.03, 0, -s * p[l[2]], p[l[0]], s * p[l[1]])
        W[13 + i] = W[11 + i] @ trs(0, -THIGH, 0, 0, p[l[3]], 0)
        W[15 + i] = W[13 + i] @ trs(0, -SHIN, 0, 0, p[l[4]], 0)
    return np.array(W)
