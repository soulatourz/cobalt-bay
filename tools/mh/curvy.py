# The 'curvy' body morph (V57): a fuller bust, hips and seat with the waist taken in, for the women's body, from the
# MakeHuman (CC0) breast, buttocks, hip and torso measurement targets. Added to the existing people_body.npz (as
# f_D_curvy, and a zero m_D_curvy) and to each women's garment in garments.npz (sampled from the body surface, the
# way garments.py gives garments the other body morphs), without rebuilding anything else. Then pack.py.
#   python3 curvy.py preview out.png     renders the women's body at 0, 0.5 and 1
#   python3 curvy.py write               adds the morph to the .npz files
import os, sys
import numpy as np
from build_people import prep, curled, RELAX, OUT, log, FQ
from body import shape, Fit, lbs
from mhlib import T
from rig import fk, new_pose

TARGETS = (
    ('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness', 1.0),
    ('buttocks/buttocks-volume-incr', 1.0),
    ('torso/measure-hips-circ-incr', 0.55),
    ('torso/measure-waist-circ-decr', 0.45),
)


def curvy_delta(g='f'):
    Va = prep(curled(shape(g), RELAX), g)
    fit = Fit(g, Va)
    Vb = fit.retarget(Va)
    raw = shape(g) + sum(T(n) * w for n, w in TARGETS)
    Vk = prep(curled(raw, RELAX), g)
    D = Fit(g, Vk).retarget(Vk) - Vb
    return Vb, D, fit


def preview(path):
    from render import render, quads_to_tris, sheet
    from build_people import F_ALL
    Vb, D, fit = curvy_delta('f')
    p = new_pose()
    p.update(aFl0=0.02, aAb0=0.09, eFl0=-0.16, aFl1=0.02, aAb1=0.09, eFl1=-0.16, lAb0=0.03, kFl0=0.04, lAb1=0.03, kFl1=0.04)
    Wn = fk(p, fit.dims)
    imgs = []
    col = np.ones((len(Vb), 3)) * 0.8
    for w in (0.0, 0.5, 1.0):
        Vs = lbs(Vb + D * w, Wn, fit.W)
        imgs.append(render(Vs, F_ALL, col, size=(260, 560), center=[0, 0.95, 0], scale=290))
        imgs.append(render(Vs, F_ALL, col, size=(260, 560), yaw=np.pi / 2, center=[0, 0.95, 0], scale=290))
    sheet(imgs, 6).save(path)
    print('max delta %.4f m' % np.linalg.norm(D, axis=1).max())


def write():
    Zp = os.path.join(OUT, 'people_body.npz')
    Z = dict(np.load(Zp))
    Vb, D, fit = curvy_delta('f')
    err = np.abs(Vb - Z['f_V']).max()
    log('base check: %.6f' % err)
    assert err < 1e-6, 'the women\'s base mesh differs from the saved one'
    Z['f_D_curvy'] = D
    Z['m_D_curvy'] = np.zeros_like(Z['m_D_heavy'])
    np.savez_compressed(Zp, **Z)
    log('body: f_D_curvy max %.4f' % np.linalg.norm(D, axis=1).max())
    # garments: the women's ones that follow the body's shape (not the hair, hats, glasses: their 'heavy' is zero)
    import garments as GM
    surf = GM.Surface('f')
    Gp = os.path.join(OUT, 'garments.npz')
    G = dict(np.load(Gp, allow_pickle=True))
    n = 0
    for name in G['names']:
        name = str(name)
        if '_f_' not in name and not name.endswith('_f'):
            continue
        hk = name + '_d_heavy'
        if hk not in G or np.abs(G[hk]).max() < 1e-7:
            continue
        (d,), dist = surf.sample(G[name + '_V'], [D])
        G[name + '_d_curvy'] = d
        n += 1
        log('  %-18s curvy max %.4f' % (name, np.linalg.norm(d, axis=1).max()))
    np.savez_compressed(Gp, **G)
    log('garments: %d given the morph' % n)


if __name__ == '__main__':
    if sys.argv[1] == 'preview':
        preview(sys.argv[2])
    elif sys.argv[1] == 'write':
        write()
