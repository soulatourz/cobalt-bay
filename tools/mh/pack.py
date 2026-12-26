# Packs the people meshes into src/03c_people.js: a gzip'd binary (base64) with a small manifest, plus the
# face textures as WebP data URIs. Run after build_people.py, face_tex.py (and garments.py).
import os, io, json, gzip, base64
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
SRC = os.path.join(HERE, '..', '..', 'src', '03c_people.js')


class Blob:
    def __init__(self):
        self.buf = io.BytesIO()

    def put(self, arr):
        # 4-byte alignment so typed array views work
        pad = (-self.buf.tell()) % 4
        self.buf.write(b'\0' * pad)
        off = self.buf.tell()
        self.buf.write(np.ascontiguousarray(arr).tobytes())
        return off


def top4(w):
    """Top four segment weights per vertex as (uint8 index, uint8 weight summing to 255)."""
    idx = np.argsort(-w, axis=1)[:, :4]
    ww = np.take_along_axis(w, idx, 1)
    ww = ww / np.maximum(ww.sum(1, keepdims=True), 1e-9)
    q = np.round(ww * 255).astype(np.int64)
    q[:, 0] += 255 - q.sum(1)                 # exact sum
    idx = np.where(q > 0, idx, 0)
    return idx.astype(np.uint8), np.clip(q, 0, 255) / 255.0    # exact multiples of 1/255 for 'u8n'


def q16(a, scale):
    return np.clip(np.round(a / scale), -32767, 32767).astype(np.int16)


def add_mesh(blob, man, name, V, F, attrs):
    """V positions (n,3); F (m,3); attrs: dict name -> (array, kind) with kind 'u8', 'u8n', 'i16s' (scaled),
    'u16n' (0..1)."""
    n = len(V)
    lo, hi = V.min(0), V.max(0)
    span = np.maximum(hi - lo, 1e-6)
    pq = np.round((V - lo) / span * 65535).astype(np.uint16)
    m = dict(name=name, nv=int(n), ni=int(F.size), pos=dict(off=blob.put(pq), lo=lo.tolist(), span=span.tolist()))
    m['index'] = dict(off=blob.put(F.astype(np.uint16 if n < 65536 else np.uint32).ravel()), type='u16' if n < 65536 else 'u32')
    A = {}
    for k, (arr, kind) in attrs.items():
        arr = np.asarray(arr)
        size = 1 if arr.ndim == 1 else arr.shape[1]
        if kind == 'i16s':
            sc = float(np.abs(arr).max() / 32767 or 1e-9)
            A[k] = dict(off=blob.put(q16(arr, sc)), type='i16', size=size, scale=sc)
        elif kind == 'u16n':
            A[k] = dict(off=blob.put(np.round(np.clip(arr, 0, 1) * 65535).astype(np.uint16)), type='u16n', size=size)
        elif kind == 'u8':
            A[k] = dict(off=blob.put(arr.astype(np.uint8)), type='u8', size=size)
        elif kind == 'u8n':
            A[k] = dict(off=blob.put(np.round(np.clip(arr, 0, 1) * 255).astype(np.uint8)), type='u8n', size=size)
        else:
            raise ValueError(kind)
    m['attrs'] = A
    man['meshes'].append(m)


def add_morphs(blob, m, names, arrays):
    """A mesh's morph deltas in one block: [morph][vertex][xyz] int8, each morph with its own scale. Morphs that
    are all zero for this mesh aren't stored; 'slots' says where each stored one sits in the full list (the
    shader's row order), 'count' how long that list is."""
    if not names:
        return
    keep = [i for i, a in enumerate(arrays) if np.abs(a).max() > 1e-7]
    if not keep:
        return
    scales, chunks = [], []
    for i in keep:
        a = arrays[i]
        sc = float(np.abs(a).max() / 127) or 1e-9
        scales.append(sc)
        chunks.append(np.clip(np.round(a / sc), -127, 127).astype(np.int8))
    m['morph'] = dict(off=blob.put(np.stack(chunks)), names=[names[i] for i in keep], slots=keep, count=len(names), scales=scales, type='i8')


# the shaders in src/07_humanparts.js index these by position
BODY_MORPHS = ('heavy', 'slim', 'muscle', 'cloth', 'faceA', 'faceB', 'faceC', 'fist', 'blink', 'smile', 'mouth', 'browsUp', 'browsDown', 'clothN', 'old', 'faceD', 'faceE', 'curvy')
BODY_MORPHS_FAR = ('heavy', 'slim', 'muscle', 'cloth', 'clothN', 'old', 'curvy')
GARMENT_MORPHS = ('heavy', 'slim', 'muscle', 'faceA', 'faceB', 'faceC', 'old', 'faceD', 'faceE', 'smile', 'mouth', 'curvy')


def webp_uri(path, quality=88):
    im = Image.open(path)
    b = io.BytesIO()
    im.save(b, 'WEBP', lossless=True, quality=100, method=6, exact=True)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()


def main():
    Z = np.load(os.path.join(OUT, 'people_body.npz'))
    segw = Z['segw']; mat = Z['mat']
    blob = Blob()
    man = dict(meshes=[], bodies={})
    gp0 = os.path.join(OUT, 'garments.npz')
    G0 = np.load(gp0, allow_pickle=True) if os.path.exists(gp0) else None
    for g in ('m', 'f'):
        bind = Z[g + '_bindW']
        eyes = [Z[g + '_V'][mat == 1].mean(0).tolist(), Z[g + '_V'][mat == 2].mean(0).tolist()]
        man['bodies'][g] = dict(bind=[m.T.ravel().tolist() for m in bind], dims=Z[g + '_dims'].tolist(), eyes=eyes)
        for lod in ('near', 'far'):
            vid, F = Z['%s_%s_vid' % (g, lod)], Z['%s_%s_faces' % (g, lod)]
            V = Z[g + '_V'][vid]
            si, sw = top4(segw[vid])
            ao = Z[g + '_ao'][vid]
            ao = np.clip(ao / np.percentile(Z[g + '_ao'][mat[:len(segw)] == 0], 96), 0, 1)
            aux_t = np.stack([Z[g + '_armT'][vid], Z[g + '_legT'][vid]], 1)
            fuv = Z[g + '_fuv'][vid].copy()
            for e, (ei, c) in enumerate(((1, eyes[0]), (2, eyes[1]))):
                sel = mat[vid] == ei
                d = V[sel] - np.array(c)
                rad = np.linalg.norm(Z[g + '_V'][mat == ei] - np.array(c), axis=1).max()
                fuv[sel] = 0.5 + 0.5 * d[:, :2] / rad
            attrs = {
                'skinIndex': (si, 'u8'), 'skinWeight': (sw, 'u8n'),
                'region': (aux_t, 'i16s'), 'mat': (mat[vid], 'u8'), 'ao': (ao, 'u8n'),
                'fuv': (fuv, 'u16n'),
            }
            keys = BODY_MORPHS_FAR if lod == 'far' else BODY_MORPHS
            if G0 is not None and ('scalp_' + g) in G0.files:
                # the scalp's hairline distance rides along with the face projection (one attribute fewer)
                attrs['fuvs'] = (np.clip(G0['scalp_' + g][vid], -0.05, 0.05), 'i16s')
            add_mesh(blob, man, 'body_%s_%s' % (g, lod), V, F, attrs)
            add_morphs(blob, man['meshes'][-1], keys, [Z['%s_D_%s' % (g, k)][vid] for k in keys])
    # garments (optional, from garments.py)
    gp = os.path.join(OUT, 'garments.npz')
    if os.path.exists(gp):
        G = np.load(gp, allow_pickle=True)
        for name in G['names']:
            V, F, si, sw = G[name + '_V'], G[name + '_F'], G[name + '_si'], G[name + '_sw']
            attrs = {'skinIndex': (si, 'u8'), 'skinWeight': (sw.astype(np.float64) / 255.0, 'u8n')}
            for extra in ('uvw', 'tone'):
                k = name + '_' + extra
                if k in G.files:
                    attrs[extra] = (G[k], 'i16s')
            add_mesh(blob, man, name, V, F, attrs)
            # (the smile and the open mouth: only the beard has them)
            arrs = [G['%s_d_%s' % (name, k)] if ('%s_d_%s' % (name, k)) in G.files else np.zeros_like(V) for k in GARMENT_MORPHS]
            if any(np.abs(a).max() > 1e-6 for a in arrs):
                add_morphs(blob, man['meshes'][-1], GARMENT_MORPHS, arrs)
    raw = blob.buf.getvalue()
    gz = gzip.compress(raw, 9, mtime=0)
    tex = {('face_' + g): webp_uri(os.path.join(OUT, 'face_%s.png' % g)) for g in ('m', 'f')}
    js = ['// ============================================================',
          '// Generated by tools/mh/pack.py from the MakeHuman base mesh (CC0, makehumancommunity.org) and',
          '// Cobalt Bay\'s own garments: people meshes, skin weights and morphs. Do not edit by hand.',
          '// ============================================================',
          'const PEOPLE_MANIFEST = ' + json.dumps(man, separators=(',', ':')) + ';',
          "const PEOPLE_BLOB = '" + base64.b64encode(gz).decode() + "';",
          'const PEOPLE_TEX = ' + json.dumps(tex, separators=(',', ':')) + ';', '']
    open(SRC, 'w').write('\n'.join(js))
    print('raw %d bytes, gzip %d, js %d (textures %s)' % (len(raw), len(gz), sum(len(x) for x in js), {k: len(v) for k, v in tex.items()}))
    for m in man['meshes']:
        print('  %-18s %6d verts %6d tris' % (m['name'], m['nv'], m['ni'] // 3))


if __name__ == '__main__':
    main()
