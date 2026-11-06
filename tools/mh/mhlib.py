# Reading the MakeHuman (CC0) base mesh, its vertex groups, targets and rig weights.
# Only the data files are used (base.obj, *.target.gz, basemesh_vertex_groups.json, weights.*.json);
# everything here is written from scratch for Cobalt Bay.
import gzip, json, os
import numpy as np

RAW = os.environ.get('MHRAW', '/tmp/claude-0/-home-claude/6b7ab0c6-0601-5458-a120-4d01c814ad70/scratchpad/mh/raw')


class Base:
    """The base mesh: positions (dm, y up, face toward +z, left side at +x), uvs and quads by group."""
    def __init__(self, path=RAW + '/3dobjs/base.obj'):
        V, VT, F, FT, FG = [], [], [], [], []
        cur = None
        for line in open(path):
            if line.startswith('v '):
                V.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('vt '):
                VT.append([float(x) for x in line.split()[1:3]])
            elif line.startswith('g '):
                cur = line.split()[1]
            elif line.startswith('f '):
                idx = [p.split('/') for p in line.split()[1:]]
                F.append([int(p[0]) - 1 for p in idx])
                FT.append([int(p[1]) - 1 for p in idx])
                FG.append(cur)
        self.V = np.array(V, dtype=np.float64)
        self.VT = np.array(VT, dtype=np.float64)
        self.F = np.array(F, dtype=np.int64)
        self.FT = np.array(FT, dtype=np.int64)
        self.FG = np.array(FG)
        G = json.load(open(RAW + '/mesh_metadata/basemesh_vertex_groups.json'))
        self.groups = {k: np.array([i for a, b in v for i in range(a, b + 1)], dtype=np.int64) for k, v in G.items()}

    def faces(self, *groups):
        m = np.isin(self.FG, groups)
        return self.F[m], self.FT[m]

    def joint(self, V, name):
        return V[self.groups['joint-' + name]].mean(0)


def load_target(name, n=19158):
    """A target as a dense (n, 3) array of offsets (dm)."""
    path = RAW + '/targets/' + name + ('' if name.endswith('.gz') else '.target.gz')
    D = np.zeros((n, 3))
    for l in gzip.open(path, 'rt').read().split('\n'):
        if not l or l.startswith('#'):
            continue
        p = l.split()
        D[int(p[0])] = [float(p[1]), float(p[2]), float(p[3])]
    return D


_cache = {}
def T(name):
    if name not in _cache:
        _cache[name] = load_target(name)
    return _cache[name]


def macro_shape(base, gender, muscle=0.5, weight=0.5, races=(1 / 3, 1 / 3, 1 / 3), ideal=0.0, old=0.0):
    """MakeHuman-style macro mix for an adult. gender 0 female .. 1 male; muscle, weight 0..1; old 0 (25 years)
    .. 1 (90 years), as MakeHuman's age between 'young' and 'old'."""
    V = base.V.copy()
    gw = {'female': 1 - gender, 'male': gender}
    ages = [('young', 1 - old), ('old', old)] if old > 0 else [('young', 1.0)]
    for g, w in gw.items():
        if w <= 0:
            continue
        for age, aw in ages:
            if aw <= 0:
                continue
            for r, rw in zip(('african', 'asian', 'caucasian'), races):
                if rw > 0:
                    V += w * aw * rw * T('macrodetails/%s-%s-%s' % (r, g, age))
            # muscle and weight: piecewise between min/average/max
            def parts(x, lo, mid, hi):
                if x < 0.5:
                    return [(lo, 1 - x / 0.5), (mid, x / 0.5)]
                return [(mid, 1 - (x - 0.5) / 0.5), (hi, (x - 0.5) / 0.5)]
            for mn, mw in parts(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'):
                for wn, ww in parts(weight, 'minweight', 'averageweight', 'maxweight'):
                    k = w * aw * mw * ww
                    if k > 1e-6 and not (mn == 'averagemuscle' and wn == 'averageweight'):
                        V += k * T('macrodetails/universal-%s-%s-%s-%s' % (g, age, mn, wn))
            if ideal > 0:
                V += w * aw * ideal * T('macrodetails/proportions/%s-%s-averagemuscle-averageweight-idealproportions' % (g, age))
    return V


def load_weights(rig='game_engine'):
    W = json.load(open(RAW + '/rigs/standard/weights.%s.json' % rig))['weights']
    return {k: v for k, v in W.items() if v}
