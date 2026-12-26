export async function fpdiff({ ev }) {
  const L = await ev(() => window.__cb.City.trees.filter(t => t.x <= 1120 && !t.far && t.kind !== 2).map(t => Math.round(t.x) + ':' + Math.round(t.z) + ':' + t.kind).sort());
  console.log('TREES ' + JSON.stringify(L));
}
