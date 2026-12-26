# A small numpy z-buffer rasterizer for previewing meshes (flat triangles, Lambert + rim, orthographic).
import numpy as np
from PIL import Image


def look_matrix(yaw, pitch=0.0):
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    return Rx @ Ry


def render(V, F, colors=None, size=(400, 800), yaw=0.0, pitch=0.0, center=None, scale=None, bg=(32, 34, 40), light=(0.4, 0.7, 0.6)):
    """V (n,3), F (m,3) triangles; colors per vertex (n,3) in 0..1 or None. Returns a PIL image."""
    W, H = size
    R = look_matrix(yaw, pitch)
    P = (V - (V.mean(0) if center is None else np.asarray(center))) @ R.T
    if scale is None:
        ext = np.abs(P[:, :2]).max(0)
        scale = min(W / 2 / ext[0], H / 2 / ext[1]) * 0.92
    X = W / 2 + P[:, 0] * scale
    Y = H / 2 - P[:, 1] * scale
    Z = P[:, 2]
    tri = F
    a, b, c = tri[:, 0], tri[:, 1], tri[:, 2]
    # face normals in view space
    n = np.cross(P[b] - P[a], P[c] - P[a])
    ln = np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    n = n / ln
    L = np.array(light, dtype=float); L /= np.linalg.norm(L)
    shade = np.clip(n @ L, 0, 1) * 0.75 + 0.25 + 0.25 * np.clip(1 - np.abs(n[:, 2]), 0, 1) ** 3
    if colors is None:
        col = np.ones((len(tri), 3)) * 0.8
    else:
        col = (colors[a] + colors[b] + colors[c]) / 3
    col = np.clip(col * shade[:, None], 0, 1)
    zbuf = np.full((H, W), -1e9)
    img = np.zeros((H, W, 3))
    img[:] = np.array(bg) / 255
    # draw back to front would need sorting; z-buffer per triangle bbox instead
    xs = np.stack([X[a], X[b], X[c]], 1); ys = np.stack([Y[a], Y[b], Y[c]], 1); zs = np.stack([Z[a], Z[b], Z[c]], 1)
    x0 = np.clip(np.floor(xs.min(1)).astype(int), 0, W - 1); x1 = np.clip(np.ceil(xs.max(1)).astype(int), 0, W - 1)
    y0 = np.clip(np.floor(ys.min(1)).astype(int), 0, H - 1); y1 = np.clip(np.ceil(ys.max(1)).astype(int), 0, H - 1)
    for t in np.argsort(-zs.mean(1)):
        if x1[t] < x0[t] or y1[t] < y0[t]:
            continue
        gx, gy = np.meshgrid(np.arange(x0[t], x1[t] + 1) + 0.5, np.arange(y0[t], y1[t] + 1) + 0.5)
        (ax, bx, cx), (ay, by, cy) = xs[t], ys[t]
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9:
            continue
        w0 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d
        w1 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d
        w2 = 1 - w0 - w1
        m = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not m.any():
            continue
        z = w0 * zs[t, 0] + w1 * zs[t, 1] + w2 * zs[t, 2]
        sub = zbuf[y0[t]:y1[t] + 1, x0[t]:x1[t] + 1]
        m &= z > sub
        sub[m] = z[m]
        img[y0[t]:y1[t] + 1, x0[t]:x1[t] + 1][m] = col[t]
    return Image.fromarray((img * 255).astype(np.uint8))


def quads_to_tris(Fq):
    return np.concatenate([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]])


def sheet(images, cols):
    w, h = images[0].size
    rows = (len(images) + cols - 1) // cols
    S = Image.new('RGB', (w * cols, h * rows))
    for i, im in enumerate(images):
        S.paste(im, ((i % cols) * w, (i // cols) * h))
    return S
