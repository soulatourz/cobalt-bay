// ---------------- V15: drive-in garages and car mods ----------------
import { writeFileSync } from 'fs';
const S = '/tmp/claude-0/-home-claude/6b7ab0c6-0601-5458-a120-4d01c814ad70/scratchpad';

// dump the city's layout for planning (node test/play.mjs citydump)
export async function citydump({ ev }) {
  const d = await ev(() => {
    const cb = window.__cb, C = cb.City, r1 = v => Math.round(v * 10) / 10;
    return {
      blocks: C.blocks.map(b => ({ bi: b.bi, bj: b.bj, d: b.d, x0: r1(b.x0), x1: r1(b.x1), z0: r1(b.z0), z1: r1(b.z1) })),
      bldg: C.bldg.map((b, i) => ({ i, x0: r1(b.x0), x1: r1(b.x1), z0: r1(b.z0), z1: r1(b.z1), h: r1(b.h), mat: b.mat, store: !!b.store, name: b.name || null, wealth: b.wealth, tiers: b.tiers.length })),
      houses: C.houses.map(h => ({ x0: r1(h.x0), x1: r1(h.x1), z0: r1(h.z0), z1: r1(h.z1) })),
      places: Object.fromEntries(Object.entries(C.places).map(([k, p]) => [k, { x: r1(p.x), z: r1(p.z) }])),
      parking: C.parking.map(p => [r1(p.x), r1(p.z), p.kind, p.tag]),
      shops: cb.Shops.list.map(s => ({ id: s.id, kind: s.kind, name: s.name, bank: s.bankName || null, b: cb.City.bldg.indexOf(s.b), x: r1(s.door.x), z: r1(s.door.z), rect: [r1(s.rect.x0), r1(s.rect.x1), r1(s.rect.z0), r1(s.rect.z1)] })),
      lots: (C.lots || []).map(l => ({ x0: r1(l.x0), x1: r1(l.x1), z0: r1(l.z0), z1: r1(l.z1), kind: l.kind })),
      trees: C.trees.length, lamps: C.lamps.length, small: C.small.length, boxes: C.boxes.length,
    };
  });
  writeFileSync(S + '/city.json', JSON.stringify(d));
  console.log('dumped', d.bldg.length, 'buildings,', d.shops.length, 'shops to', S + '/city.json');
}

// everything that takes up ground: collision boxes and circles, containers, pools, junk, parking (for siting)
export async function citydump2({ ev }) {
  const d = await ev(() => {
    const cb = window.__cb, C = cb.City, r1 = v => Math.round(v * 10) / 10;
    return {
      boxes: C.boxes.map(b => [r1(b.x0), r1(b.x1), r1(b.z0), r1(b.z1), r1(b.h), b.kind, b.y0 !== undefined ? r1(b.y0) : null]),
      circles: C.circles.map(c => [r1(c.x), r1(c.z), r1(c.r), c.kind]),
      containers: C.containers.map(c => [r1(c.x), r1(c.z), r1(c.len)]),
      pools: C.pools.map(p => [r1(p.x0), r1(p.x1), r1(p.z0), r1(p.z1)]),
      junk: C.junk.map(j => [r1(j.x), r1(j.z), j.kind]),
      tanks: C.tanks.map(t => [r1(t.x), r1(t.z), t.r]),
      lamps: C.lamps.map(l => [r1(l.x), r1(l.z)]),
      lots: C.lots.map(l => [r1(l.x0), r1(l.x1), r1(l.z0), r1(l.z1)]),
      courts: C.courts.map(l => [r1(l.x0), r1(l.x1), r1(l.z0), r1(l.z1)]),
      fences: C.fences.map(f => [r1(f.ax), r1(f.az), r1(f.bx), r1(f.bz), f.kind]),
    };
  });
  writeFileSync(S + '/city2.json', JSON.stringify(d));
  console.log('dumped', d.boxes.length, 'boxes,', d.circles.length, 'circles');
}
