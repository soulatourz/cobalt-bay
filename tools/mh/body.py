# Bodies for Cobalt Bay from the MakeHuman (CC0) base mesh: shapes, segment weights for the game rig,
# and retargeting onto the rig's bind skeleton.
import numpy as np
from mhlib import Base, macro_shape, load_weights, T
from rig import DIMS, fk, new_pose, NSEG, UARM, FARM, THIGH, SHIN

B = Base()
NV = len(B.V)

# MakeHuman game-engine bones -> game segments
# 0 pelvis 1 torso 2 head | 5/6 upper arm L/R 7/8 forearm 9/10 hand | 11/12 thigh 13/14 shin 15/16 foot
def seg_of(bone):
    if bone in ('Root', 'pelvis'):
        return 0
    if bone.startswith('spine') or bone.startswith('clavicle'):
        return 1
    if bone in ('neck_01', 'head'):
        return 2
    side = 0 if bone.endswith('_l') else 1
    if bone.startswith('upperarm'):
        return 5 + side
    if bone.startswith('lowerarm'):
        return 7 + side
    if bone.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')):
        return 9 + side
    if bone.startswith('thigh'):
        return 11 + side
    if bone.startswith('calf'):
        return 13 + side
    if bone.startswith(('foot', 'ball')):
        return 15 + side
    raise ValueError(bone)


def segment_weights():
    W = np.zeros((NV, NSEG))
    for bone, lst in load_weights().items():
        s = seg_of(bone)
        for vi, w in lst:
            W[vi, s] += w
    tot = W.sum(1, keepdims=True)
    W = W / np.where(tot > 0, tot, 1)
    return W


SEGW = segment_weights()


def shape(gender, kind='avg'):
    """Base-mesh positions (dm) for a young adult of the given gender ('m'/'f')."""
    g = 1.0 if gender == 'm' else 0.0
    if kind == 'avg':
        return macro_shape(B, g, ideal=0.6)
    if kind == 'heavy':
        return macro_shape(B, g, weight=1.0, ideal=0.6)
    if kind == 'slim':
        return macro_shape(B, g, weight=0.0, ideal=0.6)
    if kind == 'muscle':
        return macro_shape(B, g, muscle=1.0, ideal=0.6)
    if kind == 'old':
        return macro_shape(B, g, ideal=0.6, old=0.6)     # about 64
    if kind in ('african', 'asian', 'caucasian'):
        r = {'african': (1, 0, 0), 'asian': (0, 1, 0), 'caucasian': (0, 0, 1)}[kind]
        return macro_shape(B, g, races=r, ideal=0.6)
    raise ValueError(kind)


def mh_joints(V):
    """Joint positions of a shape in metres (x left, y up from the ground, z forward)."""
    g = B.joint(V, 'ground')
    def J(n):
        j = B.joint(V, n)
        return np.array([j[0], j[1] - g[1], j[2]]) / 10
    out = {}
    for n in ['pelvis', 'neck', 'head', 'head-2', 'l-shoulder', 'r-shoulder', 'l-elbow', 'r-elbow', 'l-hand', 'r-hand', 'l-hand-3', 'r-hand-3',
              'l-finger-3-1', 'r-finger-3-1', 'l-upper-leg', 'r-upper-leg', 'l-knee', 'r-knee', 'l-ankle', 'r-ankle', 'l-foot-1', 'r-foot-1', 'l-foot-2', 'r-foot-2',
              'l-eye', 'r-eye', 'jaw', 'spine-1', 'spine-2', 'spine-3', 'spine-4']:
        out[n] = J(n)
    out['hipmid'] = (out['l-upper-leg'] + out['r-upper-leg']) / 2
    return out


def to_metres(V):
    g = B.joint(V, 'ground')
    return np.stack([V[:, 0], V[:, 1] - g[1], V[:, 2]], 1) / 10


def rot_between(a, b):
    """Smallest rotation matrix taking unit vector a to unit vector b."""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(np.dot(a, b))
    if c > 1 - 1e-9:
        return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))


def unit(v):
    return v / np.linalg.norm(v)


class Fit:
    """Scale, bind pose and per-segment retarget transforms for one gender, from its average shape."""
    def __init__(self, gender, V):
        self.g = gender
        self.dims = dict(DIMS[gender])
        J = mh_joints(V)
        # scale so the hip-to-neck length matches the rig's
        rig_trunk = 0.03 + 0.08 + self.dims['nY']
        self.scale = rig_trunk / np.linalg.norm(J['neck'] - J['hipmid'])
        # place the scaled mesh with its hip centre on the rig's hip centre
        self.offset = np.array([0, 0.93, 0]) - J['hipmid'] * self.scale
        Js = {k: v * self.scale + self.offset for k, v in J.items()}
        self.J = Js
        # bind pose: the rig's angles fitted to the shape's limbs (left side; the right mirrors it)
        p = new_pose()
        for i, (sh, el, wr, hp, kn, an, toe) in enumerate([
                ('l-shoulder', 'l-elbow', 'l-hand', 'l-upper-leg', 'l-knee', 'l-ankle', 'l-foot-2'),
                ('r-shoulder', 'r-elbow', 'r-hand', 'r-upper-leg', 'r-knee', 'r-ankle', 'r-foot-2')]):
            s = -1 if i else 1
            sfx = str(i)
            u = unit(Js[el] - Js[sh])
            th = np.arcsin(np.clip(u[0] * s, -1, 1))
            ph = np.arcsin(np.clip(-u[2] / np.cos(th), -1, 1))
            p['aAb' + sfx], p['aFl' + sfx] = th, ph
            t = unit(Js[kn] - Js[hp])
            la = np.arcsin(np.clip(t[0] * s, -1, 1))
            lf = np.arcsin(np.clip(-t[2] / np.cos(la), -1, 1))
            p['lAb' + sfx], p['lFl' + sfx] = la, lf
        # elbows, knees and feet in their parent frames
        W = fk(p, self.dims)
        for i, (sh, el, wr, kn, an, toe) in enumerate([('l-shoulder', 'l-elbow', 'l-hand', 'l-knee', 'l-ankle', 'l-foot-2'),
                                                     ('r-shoulder', 'r-elbow', 'r-hand', 'r-knee', 'r-ankle', 'r-foot-2')]):
            sfx = str(i)
            f = W[5 + i][:3, :3].T @ unit(Js[wr] - Js[el])
            p['eFl' + sfx] = np.arctan2(-f[2], -f[1])
            sh_ = W[11 + i][:3, :3].T @ unit(Js[an] - Js[kn])
            p['kFl' + sfx] = np.arctan2(-sh_[2], -sh_[1])
        W = fk(p, self.dims)
        for i, (an, toe) in enumerate([('l-ankle', 'l-foot-2'), ('r-ankle', 'r-foot-2')]):
            # the foot frame's forward axis lies along the sole (level), not down the ankle-to-toe line
            g_ = W[13 + i][:3, :3].T @ unit((Js[toe] - Js[an]) * [1, 0, 1])
            p['fFl' + str(i)] = np.arctan2(-g_[1], g_[2])
        self.pose = p
        self.W = fk(p, self.dims)
        # per segment: MH joint -> rig joint, and the rotation turning the MH bone onto the rig bone
        self.o_mh = np.zeros((NSEG, 3)); self.o_rig = np.zeros((NSEG, 3)); self.Rfix = np.tile(np.eye(3), (NSEG, 1, 1))
        o = lambda m: m[:3, 3]
        self.o_mh[0] = Js['hipmid'] + [0, 0.03, 0]; self.o_rig[0] = o(self.W[0])
        self.o_mh[1] = self.o_mh[0] + [0, 0.08, 0]; self.o_rig[1] = o(self.W[1])
        self.o_mh[2] = Js['neck']; self.o_rig[2] = o(self.W[2])
        for k in (3, 4):
            self.o_mh[k] = self.o_mh[2]; self.o_rig[k] = self.o_rig[2]
        chains = [('l-shoulder', 'l-elbow', 'l-hand', 'l-finger-3-1', 'l-upper-leg', 'l-knee', 'l-ankle', 'l-foot-2'),
                  ('r-shoulder', 'r-elbow', 'r-hand', 'r-finger-3-1', 'r-upper-leg', 'r-knee', 'r-ankle', 'r-foot-2')]
        for i, (sh, el, wr, fi, hp, kn, an, toe) in enumerate(chains):
            for seg, a, b in ((5 + i, sh, el), (7 + i, el, wr), (9 + i, wr, fi), (11 + i, hp, kn), (13 + i, kn, an)):
                self.o_mh[seg] = Js[a]; self.o_rig[seg] = o(self.W[seg])
                d_rig = -self.W[seg][:3, 1]
                self.Rfix[seg] = rot_between(d_rig, unit(Js[b] - Js[a]))
            seg = 15 + i
            self.o_mh[seg] = Js[an]; self.o_rig[seg] = o(self.W[seg])
            fwd_rig = self.W[seg][:3, 2]
            fwd_mh = unit((Js[toe] - Js[an]) * [1, 0, 1])
            self.Rfix[seg] = rot_between(fwd_rig, fwd_mh)

    def metres(self, V):
        return to_metres(V) * self.scale + self.offset

    def retarget(self, V):
        """Mesh positions (dm, base topology) -> the rig's bind pose (body units)."""
        P = self.metres(V)
        out = np.zeros_like(P)
        for s in range(NSEG):
            w = SEGW[:, s]
            m = w > 0
            if not m.any():
                continue
            q = (P[m] - self.o_mh[s]) @ self.Rfix[s]          # R^T applied to row vectors
            out[m] += w[m, None] * (q + self.o_rig[s])
        return out

    def report(self):
        p = self.pose
        print('[%s] scale %.4f  arms ab %.1f fl %.1f elbow %.1f | legs ab %.1f fl %.1f knee %.1f foot %.1f' % (
            self.g, self.scale, np.degrees(p['aAb0']), np.degrees(p['aFl0']), np.degrees(p['eFl0']),
            np.degrees(p['lAb0']), np.degrees(p['lFl0']), np.degrees(p['kFl0']), np.degrees(p['fFl0'])))
        names = ['pelvis', 'torso', 'head', '', '', 'uarmL', 'uarmR', 'farmL', 'farmR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']
        for s in range(NSEG):
            if names[s]:
                print('   %-7s mh %s rig %s  d=%.3f' % (names[s], np.round(self.o_mh[s], 3), np.round(self.o_rig[s], 3), np.linalg.norm(self.o_mh[s] - self.o_rig[s])))


def lbs(Vbind, W_now, W_bind, weights=None):
    """Skin bind-pose positions with segment matrices (for previews)."""
    weights = SEGW if weights is None else weights
    out = np.zeros_like(Vbind)
    for s in range(NSEG):
        w = weights[:, s]
        m = w > 0
        if not m.any():
            continue
        M = W_now[s] @ np.linalg.inv(W_bind[s])
        q = Vbind[m] @ M[:3, :3].T + M[:3, 3]
        out[m] += w[m, None] * q
    return out
