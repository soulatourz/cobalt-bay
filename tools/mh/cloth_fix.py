# The cloth surface again (the 'cloth' and 'clothN' morphs in out/people_body.npz), without rebuilding the bodies:
# smoothed and eased as build_people.py does it, then relaxed while it's held off the skin, so a shirt drapes
# over the chest instead of tenting along the edge of each pec (held off vertex by vertex, the smoothed copy kept
# a sharp crease wherever the body poked through it). Then `python3 pack.py`.
import os, sys
import numpy as np
from build_people import LAVG, USED, MAT, OUT, log, Fb
from render import quads_to_tris
from scipy.spatial import cKDTree

ROUNDS = int(os.environ.get('ROUNDS', 200))
DRAPE_R, DRAPE_K, DRAPE_KX, DRAPE_MAX = 0.09, float(os.environ.get('DRAPE_K', 0.35)), 1.2, float(os.environ.get('DRAPE_MAX', 0.025))
SINK = float(os.environ.get('SINK', -0.004))
STANDOFF = 0.004      # the least the cloth stands off the skin (it was 3 mm, held only where it would have sunk)


def cloth(V, segw, armT, legT):
    clothable = USED & (MAT == 0) & (segw[:, 2] < 0.2) & (segw[:, 9] + segw[:, 10] < 0.2) & (legT < 1.0)
    Vs = V.copy()
    for _ in range(30):
        Vn = LAVG @ Vs
        Vs[clothable] = Vs[clothable] * 0.5 + Vn[clothable] * 0.5
    Ft = quads_to_tris(Fb)
    Nb = np.zeros_like(V)
    fn = np.cross(V[Ft[:, 1]] - V[Ft[:, 0]], V[Ft[:, 2]] - V[Ft[:, 0]])
    for k in range(3):
        np.add.at(Nb, Ft[:, k], fn)
    Nb /= np.maximum(np.linalg.norm(Nb, axis=1, keepdims=True), 1e-12)
    ease = np.where(legT > -1.5, 0.008, np.where(armT > -1.5, 0.006, 0.009))
    Vs = Vs + Nb * ease[:, None]
    # held off the skin, and relaxed again, many times over: it settles into a smooth drape that rests on whatever
    # stands out (the chest, the shoulder blades) and bridges the hollows between. (Relaxed along the skin's normal
    # only, so nothing slides along the body)
    # (over the trunk it may press a few millimetres into whatever stands out, the edge of a pec, a shoulder
    # blade, as a shirt does: elsewhere it stays off the skin)
    lo = np.where((armT < -1.5) & (legT < -1.5) & (V[:, 1] > 1.0) & (V[:, 1] < 1.42), SINK, STANDOFF)
    for _ in range(ROUNDS):
        depth = ((Vs - V) * Nb).sum(1)
        Vs[clothable] += (Nb * np.maximum(0, lo - depth)[:, None])[clothable]
        Ln = ((LAVG @ Vs - Vs) * Nb).sum(1)
        Vs[clothable] += (Nb * (0.5 * Ln)[:, None])[clothable]
    depth = ((Vs - V) * Nb).sum(1)
    Vs[clothable] += (Nb * np.maximum(0, STANDOFF * 0.75 - depth)[:, None])[clothable]
    # and it hangs: down the front from the chest (from the bust), down the back from the shoulder blades, it
    # doesn't follow the skin back in under whatever stands out above it; it falls away gently. (The trunk above
    # the waist only: what hangs below it, a jacket's skirts or a skirt, is built round the body as it was)
    trunk = clothable & (armT < -1.5) & (legT < -1.5) & (V[:, 1] > 1.0)
    for sgn in (1, -1):
        side = trunk & (Nb[:, 2] * sgn > -0.2) & (np.abs(Nb[:, 0]) < 0.8)
        idx = np.where(side)[0]
        P = Vs[idx]
        tree = cKDTree(P[:, :2])
        z = P[:, 2] * sgn
        want = z.copy()
        for i, nb in enumerate(tree.query_ball_point(P[:, :2], DRAPE_R)):
            nb = np.array(nb)
            dy = P[nb, 1] - P[i, 1]
            nb = nb[dy > 0]
            if len(nb):
                c = z[nb] - DRAPE_K * (P[nb, 1] - P[i, 1]) - DRAPE_KX * np.abs(P[nb, 0] - P[i, 0])
                want[i] = max(want[i], c.max())
        dz = np.zeros(len(V)); dz[idx] = np.minimum(want - z, DRAPE_MAX)
        # (spread a little, so it starts to fall away smoothly rather than from a crease)
        for _ in range(6):
            dz = np.maximum(dz, (LAVG @ dz) * 0.85) * side
        Vs[:, 2] += dz * sgn
        log('  drape %s: %d vertices moved, most %.4f' % ('front' if sgn > 0 else 'back', int((dz > 1e-4).sum()), dz.max()))
    D = np.where(clothable[:, None], Vs - V, 0.0)
    Ns = np.zeros_like(Vs)
    fs = np.cross(Vs[Ft[:, 1]] - Vs[Ft[:, 0]], Vs[Ft[:, 2]] - Vs[Ft[:, 0]])
    for k in range(3):
        np.add.at(Ns, Ft[:, k], fs)
    Ns /= np.maximum(np.linalg.norm(Ns, axis=1, keepdims=True), 1e-12)
    N = np.where(clothable[:, None], Ns, Nb)
    return D, N


if __name__ == '__main__':
    path = os.path.join(OUT, 'people_body.npz')
    Z = dict(np.load(path))
    for g in ('m', 'f'):
        old = Z['%s_D_cloth' % g]
        D, N = cloth(Z['%s_V' % g], Z['segw'], Z['%s_armT' % g], Z['%s_legT' % g])
        log('%s cloth: max %.4f mean %.5f (was max %.4f)' % (g, np.linalg.norm(D, axis=1).max(), np.linalg.norm(D, axis=1)[USED].mean(), np.linalg.norm(old, axis=1).max()))
        if '--write' in sys.argv:
            Z['%s_D_cloth' % g] = D; Z['%s_D_clothN' % g] = N
        else:
            np.save('/tmp/claude-0/cloth_%s.npy' % g, D)
    if '--write' in sys.argv:
        np.savez_compressed(path, **Z)
        log('wrote', path)
