// ---------- a fingerprint of the old city (the first 14 columns), to compare between versions ----------
export async function fingerprint({ ev }) {
  const fp = await ev(() => {
    const cb = window.__cb, C = cb.City, P = 80;
    let h = 0, n = 0;
    for (const b of C.bldg) { if (b.x0 > 14 * P) continue; n++; h = (h * 31 + Math.round(b.x0 * 10) * 7 + Math.round(b.z1 * 10) * 13 + Math.round(b.h * 10)) % 1000000007; }
    const shops = cb.Shops.list.filter(s => (s.b ? s.b.x0 : 0) <= 14 * P).map(s => s.kind).join(',');
    let sh = 0; for (let i = 0; i < shops.length; i++) sh = (sh * 31 + shops.charCodeAt(i)) % 1000000007;
    // trees by group (kind and far), each group's positions sorted
    const groups = {};
    for (const t of C.trees) { if (t.x > 14 * P) continue; const k = t.kind + (t.far ? 'f' : ''); (groups[k] = groups[k] || []).push(Math.round(t.x) + ':' + Math.round(t.z)); }
    const tg = {};
    for (const k in groups) { const L = groups[k].sort(); let g = 0; for (const s of L) for (let i = 0; i < s.length; i++) g = (g * 31 + s.charCodeAt(i)) % 1000000007; tg[k] = L.length + '/' + g; }
    return { n, h, shopsHash: sh, nShops: cb.Shops.list.length, trees: tg, sample: (groups['2'] || []).slice(0, 4) };
  });
  console.log('FINGERPRINT', JSON.stringify(fp));
}
