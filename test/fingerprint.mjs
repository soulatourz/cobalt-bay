// ---------- a fingerprint of the old city (the first 14 columns), to compare between versions ----------
// (and, since V65, of V28's east side: the buildings with 14P < x0 <= 18P, its shops and trees. Both must stay as
// they were on V64 however the map grows: test/layoutcheck.mjs takes the same hashes under Node, without the far
// palms the backdrop adds while drawing, group "3f")
export async function fingerprint({ ev }) {
  const fp = await ev(() => {
    const cb = window.__cb, C = cb.City, P = 80;
    const take = (lo, hi) => {
      let h = 0, n = 0;
      for (const b of C.bldg) { if (!(b.x0 > lo && b.x0 <= hi)) continue; n++; h = (h * 31 + Math.round(b.x0 * 10) * 7 + Math.round(b.z1 * 10) * 13 + Math.round(b.h * 10)) % 1000000007; }
      const shops = cb.Shops.list.filter(s => { const x = s.b ? s.b.x0 : 0; return x > lo && x <= hi; }).map(s => s.kind).join(',');
      let sh = 0; for (let i = 0; i < shops.length; i++) sh = (sh * 31 + shops.charCodeAt(i)) % 1000000007;
      // trees by group (kind and far), each group's positions sorted
      const groups = {};
      for (const t of C.trees) { if (!(t.x > lo && t.x <= hi)) continue; const k = t.kind + (t.far ? 'f' : ''); (groups[k] = groups[k] || []).push(Math.round(t.x) + ':' + Math.round(t.z)); }
      const tg = {};
      for (const k in groups) { const L = groups[k].sort(); let g = 0; for (const s of L) for (let i = 0; i < s.length; i++) g = (g * 31 + s.charCodeAt(i)) % 1000000007; tg[k] = L.length + '/' + g; }
      return { n, h, shopsHash: sh, nShops: cb.Shops.list.length, trees: tg, sample: (groups['2'] || []).slice(0, 4) };
    };
    return { old: take(-Infinity, 14 * P), v28: take(14 * P, 18 * P) };
  });
  console.log('FINGERPRINT', JSON.stringify(fp.old));
  console.log('FINGERPRINT28', JSON.stringify(fp.v28));
}
