// ============================================================
// Jewellery: chains and pendants, watches, earrings. Worn by the city's people and sold at the jewellers
// (10za_outfitter.js). Painted onto the near bodies by the people shader (07_humanparts.js) from look slot 20:
// the metals are metal (they take the room and the sky in their shine), iced pieces glint.
// ============================================================
// metals: name, swatch, what a piece costs in it against yellow gold
const METALS = [['Yellow gold', '#e8b85e', 1], ['White gold', '#dfe2e6', 1.1], ['Rose gold', '#e3a68c', 1], ['Silver', '#c9ccd0', 0.22], ['Steel', '#9ea3a8', 0.12], ['Black', '#2a2b30', 0.12], ['Platinum', '#d0d3d7', 1.5]];
// look fields: chain (1 fine, 2 rope, 3 Cuban link, 4 iced Cuban) + chainMetal + pendant (1 cross, 2 medallion, 3 dog tag);
// watch (1 black sport, 2 diver, 3 chronograph, 4 dress watch, 5 iced, 6 tourbillon) + watchMetal + strap (0 bracelet,
// 1 black leather, 2 brown leather, 3 rubber); ears (1 studs, 2 diamond studs) + earMetal
const Jewels = {
  // a look into slot 20: x the chain (kind + 10 pendant + 100 metal + 1000 the pendant's metal), y the watch (kind + 10 metal + 100 strap), z the ears (kind + 10 metal)
  pack(L) {
    const c = L.chain | 0, w = L.watch | 0, e = L.ears | 0;
    const pm = L.pendantMetal !== undefined ? L.pendantMetal | 0 : L.chainMetal | 0;
    return [c ? c + 10 * (L.pendant | 0) + 100 * (L.chainMetal | 0) + 1000 * pm : 0, w ? w + 10 * (L.watchMetal | 0) + 100 * (L.strap | 0) : 0, e ? e + 10 * (L.earMetal | 0) : 0, 0];
  },
  // the pieces someone has on, as the jewellers' items (10za_outfitter.js): [{ id, metal, price }]
  worn(L) {
    const out = [], CH = [null, 'fineChain', 'ropeChain', 'cuban', 'icedCuban'], PE = [null, 'cross', 'medallion', 'dogTag'];
    const WA = [null, 'sportWatch', 'diver', 'chrono', 'dressWatch', 'icedWatch', 'tourbillon'], EA = [null, 'studs', 'diamondStuds'];
    const add = (id, m) => { const it = id && JEWEL_ITEMS[id]; if (!it) return; out.push({ id, metal: m, price: it.prices[Math.max(0, it.metals.indexOf(m))] }); };
    if (L.chain) add(CH[L.chain], L.chainMetal | 0);
    if (L.chain && L.pendant) add(PE[L.pendant], L.pendantMetal !== undefined ? L.pendantMetal | 0 : L.chainMetal | 0);
    if (L.watch) add(WA[L.watch], L.watchMetal | 0);
    if (L.ears) add(EA[L.ears], L.earMetal | 0);
    return out;
  },
  // what someone has on, in words (for the shop and the tests)
  describe(L) {
    const out = [];
    if (L.chain) out.push(`${METALS[L.chainMetal | 0][0].toLowerCase()} ${['', 'chain', 'rope chain', 'Cuban link', 'iced-out Cuban'][L.chain]}${L.pendant ? ' with a ' + ['', 'cross', 'medallion', 'dog tag'][L.pendant] : ''}`);
    if (L.watch) out.push(['', 'sport watch', 'diver', 'chronograph', 'dress watch', 'iced-out watch', 'tourbillon'][L.watch]);
    if (L.ears) out.push(L.ears === 2 ? 'diamond studs' : 'studs');
    return out.join(', ');
  },
};
// what a stranger wears: a watch on a good many (gold more often where the money is), a chain on some, earrings on
// most women and a few men; police on duty a watch at most
function pickJewels(R, l) {
  const wl = l.wealth !== undefined ? l.wealth : 1, age = l.age || 0;
  const out = { chain: 0, watch: 0, ears: 0 };
  if (R() < 0.3 + 0.12 * wl) {
    const r = R();
    if (wl === 2 && r < 0.45) { out.watch = R() < 0.5 ? 4 : 3; out.watchMetal = R() < 0.55 ? 0 : 4; out.strap = out.watch === 4 ? (R() < 0.6 ? 2 : 1) : 0; }
    else if (r < 0.5) { out.watch = 1; out.watchMetal = 5; out.strap = 3; }
    else if (r < 0.8) { out.watch = 2; out.watchMetal = 4; out.strap = R() < 0.7 ? 0 : 3; }
    else { out.watch = R() < 0.5 ? 3 : 4; out.watchMetal = R() < 0.3 ? 0 : 4; out.strap = R() < 0.5 ? 0 : 1 + Math.floor(R() * 2); }
  }
  if (l.cop) return out;
  if (R() < (l.fem ? 0.2 : 0.14) * (age > 0.6 ? 0.6 : 1)) {
    const r = R();
    out.chain = r < 0.6 ? 1 : r < 0.85 ? 2 : r < 0.97 ? 3 : 4;
    out.chainMetal = R() < 0.6 ? 0 : R() < 0.7 ? 3 : 1;
    out.pendant = R() < (l.fem ? 0.5 : 0.3) ? 1 + Math.floor(R() * 3) : 0;
    out.pendantMetal = out.chainMetal;
  }
  if (R() < (l.fem ? 0.6 : 0.09)) { out.ears = R() < (wl === 2 ? 0.4 : 0.15) ? 2 : 1; out.earMetal = R() < 0.6 ? 0 : 3; }
  return out;
}
// holding the left wrist up to look at the watch on it (the jewellers' close-up, 10za_outfitter.js)
POSES.checkWatch = mkPose({ sX: 0.06, nX: 0.32, nY: 0.22, aFl0: -0.8, aAb0: 0.22, aYw0: 0.6, eFl0: -1.85, tw0: -0.8 });
