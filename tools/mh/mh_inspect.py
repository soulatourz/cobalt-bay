import json, numpy as np, sys
D = sys.argv[1]
V = []; VT = []; F = []; FT = []; groups = {}; cur = None
for line in open(D + '/3dobjs/base.obj'):
    if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('vt '): VT.append([float(x) for x in line.split()[1:3]])
    elif line.startswith('g '): cur = line.split()[1]
    elif line.startswith('f '):
        idx = [p.split('/') for p in line.split()[1:]]
        F.append([int(p[0]) - 1 for p in idx]); FT.append([int(p[1]) - 1 for p in idx])
        groups.setdefault(cur, 0); groups[cur] += 1
V = np.array(V); print('verts', V.shape, 'uv', len(VT), 'faces', len(F))
print('face sizes', set(len(f) for f in F))
print('face groups', {k: v for k, v in groups.items() if not k.startswith('joint')})
G = json.load(open(D + '/mesh_metadata/basemesh_vertex_groups.json'))
def idx(name): return np.array([i for a, b in G[name] for i in range(a, b + 1)])
B = V[idx('body')]
print('body bbox', B.min(0), B.max(0))
for j in ['ground', 'pelvis', 'spine-1', 'spine-2', 'spine-3', 'spine-4', 'neck', 'head', 'head-2', 'l-clavicle', 'l-shoulder', 'l-elbow', 'l-hand', 'l-hand-2', 'l-hand-3', 'l-finger-3-1', 'l-finger-3-4', 'l-upper-leg', 'l-knee', 'l-ankle', 'l-foot-1', 'l-foot-2', 'l-toe-1-1', 'l-eye', 'r-eye', 'jaw', 'mouth']:
    c = V[idx('joint-' + j)].mean(0)
    print('%-14s' % j, np.round(c, 3))
