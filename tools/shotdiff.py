#!/usr/bin/env python3
# Compares two folders of screenshots pixel for pixel: the same file names, the same pixels. Written for V65's
# refactor (test/groundshots.mjs before and after must match exactly); works on any two runs of a scenario.
#   python3 tools/shotdiff.py BEFORE_DIR AFTER_DIR [--out DIFF_DIR]
# Prints SAME or DIFF per picture (how many pixels differ, by how much at most, and where), and with --out writes
# each differing pair's difference, brightened, for a look. Exit code 1 if any picture differs or is missing.
import os
import sys

import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
if out:
    args.remove(out)
    os.makedirs(out, exist_ok=True)
if len(args) != 2:
    sys.exit(__doc__ or 'usage: shotdiff.py BEFORE_DIR AFTER_DIR [--out DIFF_DIR]')
a_dir, b_dir = args
pngs = lambda d: {n for n in os.listdir(d) if n.endswith('.png')}
A, B = pngs(a_dir), pngs(b_dir)
bad = 0
for name in sorted(A | B):
    if name not in A or name not in B:
        print(f'MISSING {name} (only in {a_dir if name in A else b_dir})')
        bad += 1
        continue
    a = np.asarray(Image.open(os.path.join(a_dir, name)).convert('RGB')).astype(np.int16)
    b = np.asarray(Image.open(os.path.join(b_dir, name)).convert('RGB')).astype(np.int16)
    if a.shape != b.shape:
        print(f'DIFF {name}: sizes {a.shape} and {b.shape}')
        bad += 1
        continue
    d = np.abs(a - b).max(axis=2)
    n = int((d > 0).sum())
    if not n:
        print(f'SAME {name}')
        continue
    bad += 1
    ys, xs = np.nonzero(d)
    print(f'DIFF {name}: {n} px ({100 * n / d.size:.3f}%), at most {int(d.max())}/255, in x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}')
    if out:
        Image.fromarray(np.clip(d * 8, 0, 255).astype(np.uint8)).save(os.path.join(out, name))
print(f'{len(A | B) - bad} of {len(A | B)} the same')
sys.exit(1 if bad else 0)
