# Builds the people meshes for Cobalt Bay from the MakeHuman (CC0) base mesh:
#   male and female bodies on the game rig's bind skeleton, morph deltas (weight, muscle, face, fist),
#   skin weights for the game's 17 segments, region coordinates for painted clothes, a face projection,
#   baked ambient occlusion, and two levels of detail. Writes tools/mh/out/people_body.npz for pack.py.
import os, sys, json, time
import numpy as np
import scipy.sparse as sp
from scipy.spatial import cKDTree
from PIL import Image
import pymeshlab
from mhlib import RAW, T
from body import B, NV, SEGW, shape, Fit, mh_joints, unit, lbs
from render import quads_to_tris

OUT = os.path.join(os.path.dirname(__file__), 'out')
os.makedirs(OUT, exist_ok=True)
t0 = time.time()
def log(*a):
    print('[%5.1fs]' % (time.time() - t0), *a, flush=True)

BODY_GROUPS = ('body', 'helper-l-eye', 'helper-r-eye', 'helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2')
FQ, FTQ = B.faces(*BODY_GROUPS)
F_ALL = quads_to_tris(FQ)
FT_ALL = quads_to_tris(FTQ)
# material per base vertex: 0 body, 1 left eye, 2 right eye, 3 lashes
MAT = np.zeros(NV, np.int64)
MAT[B.groups['helper-l-eye']] = 1
MAT[B.groups['helper-r-eye']] = 2
for k in ('helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'):
    MAT[B.groups[k]] = 3
USED = np.zeros(NV, bool); USED[F_ALL.ravel()] = True

# ---------- mesh adjacency over the body ----------
Fb, FbT = B.faces('body')
r_, c_ = [], []
for k in range(4):
    a, b = Fb[:, k], Fb[:, (k + 1) % 4]
    r_ += [a, b]; c_ += [b, a]
ADJ = sp.coo_matrix((np.ones(sum(len(x) for x in r_)), (np.concatenate(r_), np.concatenate(c_))), shape=(NV, NV)).tocsr()
ADJ.data[:] = 1
DEG = np.asarray(ADJ.sum(1)).ravel()
LAVG = sp.diags(1 / np.maximum(DEG, 1)) @ ADJ

def grow(mask, rings):
    m = mask.copy()
    for _ in range(rings):
        m = m | (ADJ @ m.astype(float) > 0)
    return m

def uv_mask(png, thresh=0.08):
    """Per-vertex max of a MakeHuman UV-space mask texture over the vertex's face corners."""
    im = np.asarray(Image.open(RAW + '/textures/' + png).convert('L'), dtype=np.float64) / 255
    h, w = im.shape
    out = np.zeros(NV)
    uv = B.VT[FbT.ravel()]
    px = np.clip((uv[:, 0] * (w - 1)).astype(int), 0, w - 1)
    py = np.clip(((1 - uv[:, 1]) * (h - 1)).astype(int), 0, h - 1)
    np.maximum.at(out, Fb.ravel(), im[py, px])
    return out

def smooth_region(V, region, iters=12, alpha=0.6):
    V = V.copy()
    for _ in range(iters):
        Vn = LAVG @ V
        V[region] = (1 - alpha) * V[region] + alpha * Vn[region]
    return V

# nipples smoothed away (everyone wears tops); applied to every shape so the deltas stay consistent
AREOLA = grow(uv_mask('mpfb_aureolae.jpg') > 0.08, 3)
AREOLA_RING = grow(AREOLA, 4) & ~AREOLA
log('areola region', AREOLA.sum())
# how deep inside the region each vertex is (in rings), for a soft blend at its edge
_inner = AREOLA.copy(); AREOLA_DEPTH = np.zeros(NV)
for _k in range(1, 6):
    _inner = _inner & ~grow(~_inner, 1)
    AREOLA_DEPTH[_inner] = _k

def fit_sphere(P):
    """Least-squares sphere through points: centre and radius."""
    A = np.c_[2 * P, np.ones(len(P))]
    b = (P * P).sum(1)
    x, *_ = np.linalg.lstsq(A, b, rcond=None)
    c = x[:3]
    return c, np.sqrt(max(x[3] + c @ c, 1e-12))

def prep(V, g):
    """Nipples smoothed away (everyone wears tops). A woman's are laid onto the dome of the breast round them
    (a sphere fitted to the surrounding skin), blended in softly at the edge, then lightly relaxed; a man's
    flatter chest just gets relaxed."""
    if g == 'm':
        return smooth_region(V, AREOLA, 14, 0.6)
    V = V.copy()
    for side in (1, -1):
        reg = AREOLA & (np.sign(V[:, 0]) == side)
        ring = AREOLA_RING & (np.sign(V[:, 0]) == side)
        c, r = fit_sphere(V[ring])
        d = V[reg] - c
        on = c + d / np.linalg.norm(d, axis=1, keepdims=True) * r
        w = np.clip(AREOLA_DEPTH[reg] / 2.0 + 0.35, 0, 1)[:, None]
        V[reg] = V[reg] * (1 - w) + on * w
    return smooth_region(V, AREOLA, 4, 0.5)

# ---------- fingers: a relaxed curl for the bind pose and a full fist for the fist morph ----------
FINGERS = [('index', 2), ('middle', 3), ('ring', 4), ('pinky', 5), ('thumb', 1)]
from mhlib import load_weights
MHW = load_weights()
def bone_weights(name):
    w = np.zeros(NV)
    for vi, x in MHW.get(name, []):
        w[vi] += x
    return w

from body import rot_between
# thumb bone directions in the hand frame (h: wrist to knuckles, a: index to pinky, n: the palm side)
THUMB_RELAX = [(0.62, -0.38, 0.69), (0.82, -0.2, 0.54), (0.86, -0.08, 0.5)]
THUMB_FIST = [(0.5, 0.05, 0.86), (0.08, 0.72, 0.69), (-0.22, 0.9, 0.38)]

def curl_hand(V, amount, side):
    """Curl one hand's fingers (amount 0..1 of a fist; RELAX is the resting hand) in the base mesh space (dm)."""
    s = side
    J = lambda n: B.joint(V, n)
    wrist = J(s + '-hand')
    base_i, base_p = J(s + '-finger-2-1'), J(s + '-finger-5-1')
    h = unit((base_i + base_p) / 2 - wrist)
    a = unit(base_p - base_i); a = unit(a - h * np.dot(a, h))
    palm = -unit(np.cross(h, a))                     # the side the fingers curl toward
    if side == 'r':
        palm = -palm                                  # the mirror image flips the cross product
    out = V.copy()
    # fist angles per joint (radians) for the four fingers
    ANG = (1.45, 1.65, 1.1)
    for nm, fi in FINGERS:
        joints = [J('%s-finger-%d-%d' % (s, fi, k)) for k in (1, 2, 3, 4)]
        bones = ['%s_0%d_%s' % (nm, k, s) for k in (1, 2, 3)]
        # world transforms down the chain (rotation about each joint, accumulated)
        R_acc = np.eye(3); t_acc = np.zeros(3)
        mats = []
        for k in range(3):
            j = R_acc @ joints[k] + t_acc                   # this joint after the parents moved
            d = R_acc @ unit(joints[k + 1] - joints[k])     # this bone's direction after the parents moved
            if nm == 'thumb':
                frame = np.stack([h, a, palm], 1)
                rest = unit(np.array(THUMB_RELAX[k]) @ frame.T)
                fist = unit(np.array(THUMB_FIST[k]) @ frame.T)
                mh = unit(joints[k + 1] - joints[k])
                if amount <= RELAX:
                    tgt = unit(mh + (rest - mh) * (amount / RELAX))
                else:
                    tgt = unit(rest + (fist - rest) * ((amount - RELAX) / (1 - RELAX)))
                Rk = rot_between(d, tgt)
            else:
                # hinge about the knuckle line (taken from the bone at rest: it doesn't turn as the finger curls)
                axis = R_acc @ unit(np.cross(unit(joints[k + 1] - joints[k]), palm))
                th = ANG[k] * amount
                K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
                Rk = np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * K @ K
            # new transform: rotate about the moved joint, after the parents' transform
            R_new = Rk @ R_acc
            t_new = Rk @ (t_acc - j) + j
            R_acc, t_acc = R_new, t_new
            mats.append((R_acc.copy(), t_acc.copy()))
        for k, bn in enumerate(bones):
            w = bone_weights(bn)
            m = w > 0
            if not m.any():
                continue
            R, t = mats[k]
            out[m] += w[m, None] * ((V[m] @ R.T + t) - V[m])
    return out

def curled(V, amount):
    return curl_hand(curl_hand(V, amount, 'l'), amount, 'r')

RELAX = 0.22

# ---------- face detail targets: one random mix per morph ----------
DETAIL = ['head/head-oval', 'head/head-round', 'head/head-square', 'head/head-rectangular', 'head/head-triangular', 'head/head-invertedtriangular', 'head/head-diamond',
          'nose/nose-scale-horiz-incr', 'nose/nose-scale-vert-incr', 'nose/nose-hump-incr', 'nose/nose-point-width-incr', 'nose/nose-flaring-incr', 'nose/nose-volume-incr', 'nose/nose-trans-up', 'nose/nose-curve-concave', 'nose/nose-greek-incr',
          'chin/chin-prominent-incr', 'chin/chin-width-incr', 'chin/chin-height-incr', 'chin/chin-bones-incr',
          'cheek/l-cheek-bones-incr', 'cheek/r-cheek-bones-incr', 'cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr',
          'mouth/mouth-scale-horiz-incr', 'mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr',
          'eyes/l-eye-scale-incr', 'eyes/r-eye-scale-incr', 'eyebrows/eyebrows-trans-forward', 'forehead/forehead-scale-vert-incr']
def detail_mix(seed):
    rng = np.random.default_rng(seed)
    D = np.zeros((NV, 3))
    picks = {}
    for name in DETAIL:
        w = rng.normal(0, 0.55)
        picks[name] = w
    # symmetric pairs share a weight
    for a, b in (('cheek/l-cheek-bones-incr', 'cheek/r-cheek-bones-incr'), ('cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr'), ('eyes/l-eye-scale-incr', 'eyes/r-eye-scale-incr')):
        picks[b] = picks[a]
    for name, w in picks.items():
        D += w * T(name)
    return D

# ---------- region coordinates ----------
def arm_leg_coords(Vb, fit):
    """armT: 0 at the shoulder, 0.5 at the elbow, 1 at the wrist (beyond for the hand), negative into the
    shoulder; legT the same from the hip to the ankle. Measured in the bind pose along the rig's bones.
    -2 for vertices that don't ride on an arm (or a leg) at all."""
    W = fit.W
    n = len(Vb)
    armT = np.full(n, -2.0); legT = np.full(n, -2.0)
    def along(P, a, b, t0, t1):
        d = b - a; L2 = d @ d
        u = ((P - a) @ d) / L2
        return t0 + (t1 - t0) * u
    for side in (0, 1):
        sh, el, wr = W[5 + side][:3, 3], W[7 + side][:3, 3], W[9 + side][:3, 3]
        hip, kn, an = W[11 + side][:3, 3], W[13 + side][:3, 3], W[15 + side][:3, 3]
        ua = along(Vb, sh, el, 0.0, 0.5)
        fa = along(Vb, el, wr, 0.5, 1.0)
        # the upper arm's own measure up to the elbow, the forearm's after it
        t_arm = np.where(ua <= 0.5, ua, np.maximum(fa, 0.5))
        arm = SEGW[:, [5 + side, 7 + side, 9 + side]].sum(1) > 0.001
        armT = np.where(arm, t_arm, armT)
        tl = along(Vb, hip, kn, 0.0, 0.5)
        tk = along(Vb, kn, an, 0.5, 1.0)
        t_leg = np.where(tl <= 0.5, tl, np.maximum(tk, 0.5))
        leg = SEGW[:, [11 + side, 13 + side, 15 + side]].sum(1) > 0.001
        legT = np.where(leg, t_leg, legT)
    return armT, legT

FACE_AMAX = np.radians(104)
def face_uv(Vb, fit):
    """Projection round the head's vertical axis for the face texture (0..1), magnified toward the front.
    Outside the face (behind the ears, the scalp, the body) the coordinates are pinned to the texture's empty
    edges so triangles crossing out of the face never sweep through the features. Also returns which
    vertices are properly inside the projection."""
    eyes = (Vb[B.groups['helper-l-eye']].mean(0) + Vb[B.groups['helper-r-eye']].mean(0)) / 2
    hc = np.array([0, eyes[1] - 0.02, -0.01])
    d = Vb - hc
    ang = np.arctan2(d[:, 0], d[:, 2])                          # 0 straight ahead
    a = np.clip(np.abs(ang) / FACE_AMAX, 0, 1)
    u = 0.5 + 0.5 * np.sign(ang) * a ** 0.8
    y0, y1 = eyes[1] - 0.2, eyes[1] + 0.06
    v = (Vb[:, 1] - y0) / (y1 - y0)
    inside = (np.abs(ang) < FACE_AMAX) & (v > 0) & (v < 1) & (SEGW[:, 2] > 0.02)
    v = np.where(np.abs(ang) >= FACE_AMAX, 1.0, np.clip(v, 0, 1))
    u = np.clip(u, 0, 1)
    v = np.where(SEGW[:, 2] > 0.02, v, 0.0)
    return np.stack([u, v], 1), inside

# ---------- AO ----------
def bake_ao(Vb, F):
    ms = pymeshlab.MeshSet()
    ms.add_mesh(pymeshlab.Mesh(vertex_matrix=Vb, face_matrix=F))
    ms.compute_scalar_ambient_occlusion(rays=128)
    q = ms.current_mesh().vertex_scalar_array()
    return q

# ---------- build one gender ----------
def build(g):
    log('== building', g)
    Va = prep(curled(shape(g), RELAX), g)
    fit = Fit(g, Va)
    fit.report()
    Vb = fit.retarget(Va)
    def morph(Vk):
        return Fit(g, Vk).retarget(Vk) - Vb
    D = {}
    D['heavy'] = morph(prep(curled(shape(g, 'heavy'), RELAX), g))
    D['slim'] = morph(prep(curled(shape(g, 'slim'), RELAX), g))
    D['muscle'] = morph(prep(curled(shape(g, 'muscle'), RELAX), g))
    # faces: race head shapes relative to the mixed average, limited to the head and neck
    races = {r: morph(prep(curled(shape(g, r), RELAX), g)) for r in ('african', 'asian', 'caucasian')}
    headw = np.clip(SEGW[:, 2] * 1.2, 0, 1) ** 1.5
    D['faceA'] = (races['african'] - races['caucasian']) * headw[:, None]
    D['faceB'] = (races['asian'] - races['caucasian']) * headw[:, None]
    D['faceC'] = (fit.retarget(Va + detail_mix(7 if g == 'm' else 11)) - Vb) * headw[:, None]
    D['faceD'] = (fit.retarget(Va + detail_mix(23 if g == 'm' else 29)) - Vb) * headw[:, None]
    D['faceE'] = (fit.retarget(Va + detail_mix(41 if g == 'm' else 47)) - Vb) * headw[:, None]
    # age: about 64 at full weight (the face and the body both)
    D['old'] = morph(prep(curled(shape(g, 'old'), RELAX), g))
    # the fist: same pose with the fingers curled all the way (retargeted with the average fit: the joints don't move)
    D['fist'] = fit.retarget(prep(curled(shape(g), 1.0), g)) - Vb
    # facial expressions (MakeHuman expression units, averaged over its three head types)
    def unit(*names):
        T_ = sum(T('expression/units/%s/%s' % (r, n)) for r in ('african', 'asian', 'caucasian') for n in names) / 3
        return fit.retarget(Va + T_) - Vb
    D['blink'] = unit('eye-left-closure', 'eye-right-closure')
    D['smile'] = unit('mouth-corner-puller') + 0.35 * unit('mouth-elevation')
    D['mouth'] = unit('mouth-open')
    D['browsUp'] = unit('eyebrows-left-up', 'eyebrows-right-up') + 0.5 * unit('eyebrows-left-inner-up', 'eyebrows-right-inner-up')
    D['browsDown'] = unit('eyebrows-left-down', 'eyebrows-right-down')
    for k, d in D.items():
        log('  delta %-7s max %.4f mean %.5f' % (k, np.linalg.norm(d, axis=1).max(), np.linalg.norm(d[USED], axis=1).mean()))
    armT, legT = arm_leg_coords(Vb, fit)
    # under clothes the body's detail is softened and given a little ease: a smoothed, slightly inflated copy
    clothable = USED & (MAT == 0) & (SEGW[:, 2] < 0.2) & (SEGW[:, 9] + SEGW[:, 10] < 0.2) & (legT < 1.0)
    Vs = Vb.copy()
    for _ in range(30):
        Vn = LAVG @ Vs
        Vs[clothable] = Vs[clothable] * 0.5 + Vn[clothable] * 0.5
    Fb_t = quads_to_tris(Fb)
    Nb = np.zeros_like(Vb)
    fn = np.cross(Vb[Fb_t[:, 1]] - Vb[Fb_t[:, 0]], Vb[Fb_t[:, 2]] - Vb[Fb_t[:, 0]])
    for k in range(3):
        np.add.at(Nb, Fb_t[:, k], fn)
    Nb /= np.maximum(np.linalg.norm(Nb, axis=1, keepdims=True), 1e-12)
    ease = np.where(legT > -1.5, 0.008, np.where(armT > -1.5, 0.006, 0.009))
    Vs = Vs + Nb * ease[:, None]
    # never let the smoothed copy sink into the body
    depth = ((Vs - Vb) * Nb).sum(1)
    Vs += Nb * np.maximum(0, 0.003 - depth)[:, None]
    D['cloth'] = np.where(clothable[:, None], Vs - Vb, 0.0)
    # and the cloth surface's own normals, so clothes don't shade with the ribs, navel and collarbones under them
    Ns = np.zeros_like(Vs)
    fs = np.cross(Vs[Fb_t[:, 1]] - Vs[Fb_t[:, 0]], Vs[Fb_t[:, 2]] - Vs[Fb_t[:, 0]])
    for k in range(3):
        np.add.at(Ns, Fb_t[:, k], fs)
    Ns /= np.maximum(np.linalg.norm(Ns, axis=1, keepdims=True), 1e-12)
    D['clothN'] = np.where(clothable[:, None], Ns, Nb)
    log('  delta cloth   max %.4f mean %.5f' % (np.linalg.norm(D['cloth'], axis=1).max(), np.linalg.norm(D['cloth'][clothable], axis=1).mean()))
    fuv, finside = face_uv(Vb, fit)
    ao = bake_ao(Vb, F_ALL)
    return dict(fit=fit, V=Vb, D=D, armT=armT, legT=legT, fuv=fuv, finside=finside, ao=ao)

# ---------- level of detail ----------
def decimate(V, F, target, keep_mask=None, quality=None):
    """Quadric edge collapse keeping original vertex positions; returns (index of kept original vertices, faces)."""
    ms = pymeshlab.MeshSet()
    m = pymeshlab.Mesh(vertex_matrix=V, face_matrix=F, v_scalar_array=quality if quality is not None else np.ones(len(V)))
    ms.add_mesh(m)
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(target), qualitythr=0.4, preserveboundary=True, boundaryweight=2.0,
                                                preservenormal=True, preservetopology=True, optimalplacement=False, planarquadric=True,
                                                qualityweight=quality is not None, autoclean=True)
    out = ms.current_mesh()
    Vo, Fo = out.vertex_matrix(), out.face_matrix()
    # every kept vertex is an original one: find it
    tree = cKDTree(V)
    d, idx = tree.query(Vo)
    assert d.max() < 1e-6, d.max()
    return idx, Fo

def main():
    data = {}
    for g in ('m', 'f'):
        R = build(g)
        fit, Vb = R['fit'], R['V']
        # the whole mesh, remapped to used vertices
        used = np.where(USED)[0]
        remap = -np.ones(NV, np.int64); remap[used] = np.arange(len(used))
        F = remap[F_ALL]
        V = Vb[used]
        # detail weights for decimation: keep the face, hands and the eye/lash pieces dense
        head = SEGW[used, 2] > 0.5
        hand = SEGW[used, 9] + SEGW[used, 10] > 0.5
        face_front = head & (V[:, 2] > fit.W[2][2, 3] + 0.02)
        qual = np.ones(len(used))
        qual[hand] = 3; qual[face_front] = 6; qual[MAT[used] > 0] = 50
        lods = {}
        for lod, target in (('near', 11000), ('far', 1700)):
            Fl = F
            if lod == 'far':
                Fl = F[MAT[used][F].max(1) != 3]               # no lashes in the distance
            idx, Fo = decimate(V, Fl, target, quality=qual)
            lods[lod] = (used[idx], Fo)
            log('  %s: %d verts %d tris' % (lod, len(idx), len(Fo)))
        data[g] = dict(R=R, lods=lods)
    np.savez_compressed(os.path.join(OUT, 'people_body.npz'), **{
        '%s_%s_%s' % (g, lod, k): v for g in data for lod in data[g]['lods'] for k, v in zip(('vid', 'faces'), data[g]['lods'][lod])
    }, **{'%s_V' % g: data[g]['R']['V'] for g in data},
       **{'%s_D_%s' % (g, k): v for g in data for k, v in data[g]['R']['D'].items()},
       **{'%s_%s' % (g, k): data[g]['R'][k] for g in data for k in ('armT', 'legT', 'fuv', 'finside', 'ao')},
       **{'%s_bindW' % g: data[g]['R']['fit'].W for g in data},
       **{'%s_dims' % g: np.array([data[g]['R']['fit'].dims[k] for k in ('shX', 'shY', 'nY', 'hipX')]) for g in data},
       **{'%s_pose' % g: np.array([data[g]['R']['fit'].pose[k] for k in sorted(data[g]['R']['fit'].pose)]) for g in data},
       segw=SEGW, mat=MAT)
    json.dump({g: sorted(data[g]['R']['fit'].pose) for g in data}, open(os.path.join(OUT, 'pose_keys.json'), 'w'))
    log('saved')

if __name__ == '__main__':
    main()
