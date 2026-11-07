# V65 plan: Cobalt Bay at 36 × 24 blocks (the map four times the size)

(Shipping as V66: the businesses were ready first and went out as V65. The branches keep their v65- names.)

Written November 6, 2026, from a read-only survey of the code. Phases and who has them are at the end. Decided by
the owner on November 7: **the land three times today's, with the bay** below the old city (36 × 24 blocks; the map
is 4×). The alternative, 45 columns for four times the land, was turned down.

## Recommendation

Grow the city **east and south-east only**: add columns 18–35 for all 24 rows; rows 12–23 exist only under the new
columns. The quarter south of today's city (columns 0–17, rows 12–23) stays water and becomes **the bay**.

**Nothing that exists today moves.** P stays 80 and the origin stays put, so the 344 global uses of `P`, every
hard-coded coordinate, every test teleport and every save stay valid without edits.

The one real conceptual change: today `H` means both "the grid's south edge" and "the shore", and `W` both "the
grid's east edge" and "the quay". These must be split into separate constants. After that: a land/road mask that
replaces the rectangle assumptions (in JS and in the ground shader); era-tagged, append-only generation with the
random-number loops pinned to their old bounds; culling of city-wide meshes beyond fog distance; and, for the
highway, vehicles that can drive on a raised deck.

**Size.** The grid becomes 2,880 × 1,920 m. Land is 648 cells, 3.0× today (216 old + 432 new); the map (land plus
the bay you can sail) is 4×. Streets grow from about 37 km to about 108 km, plus a 6.7 km freeway loop.

**Why not the other directions:**
- North: the hills, the estate terrace (EST at z −262…−126) and its drive. The city ground is flat (`groundBase`
  returns `CURB` or 0), so every block generator would need terrain-following ground.
- West: Fort Arroyo (BASE, x −420…−66) and the hills. Negative block indices break `blockGrid`, `uBlocks`, DMAP and
  about 25 call sites that assume (i, j) ≥ 0.
- Straight south: it buries the beach, pier, marina, port, Sandline's waterfront and the hotel and resort views,
  all keyed to `H + offset`; 03_collision.js:139/141/182 hard-codes the pier and marina bounds.
- Shifting the whole city: it invalidates hundreds of literal coordinates, every test teleport and the marina's
  saved boat positions (10zp_marina.js:98).

**How today's places fare:**

| Place | What happens |
|---|---|
| Estate (02b), Fort Arroyo (02g) | Unchanged. The north wall still extends to `W + 400`; the west wall must be pinned to `SEA_Z + 400` |
| Beach, pier, marina, jetty, lighthouse, cruise routes (`MARINA_ROUTE` x ≤ 1044, the cruiser outing x ≤ 1120) | Unchanged; all shore constants re-based on `SEA_Z` = 960 |
| Hotel (9,11), Gilded Tide resort (6,11) | Unchanged; the beach boulevard (j = 12) stays the bay-front road |
| Stadium (15–16, 5–6), metro (avenue 8 / street 5, ends at x 1348), Police HQ, drive-thru, market, cinema, bowling | Unchanged (sites keyed by block) |
| Garages and dealership (hard-coded, all x ≤ 1433), impound | Unchanged |
| Old east street x = 1440 | Becomes an inner avenue (as x = 1120 did in V28) and the freeway's west leg |
| Things tied to `W`: east-quay cranes, quay containers, east bollards, the `'quay'` stunt ramp, tapes 3 and 5, east-edge lamps, east wall | Move out to the new east quay (x ≈ 2887–2920), as V28 did |
| `CHOP.box` (10zt_chop.js:21, x 1452–1464, z 706, on the old quay strip) | Must be moved by hand, or it ends up inside new block (18, 8) |

## 1. Rules that keep the old city identical (from V28, tightened)

1. **Never add a behaviour letter.** New districts reuse N, O, D, G, I, S, K, L; names, generators and looks come
   from an overlay. DIST has no fallback, and a new letter touches about 15 hard-coded lists.
2. **Append-only, in this order:** old blocks, then V28 (`bj < 12, bi 14..17`), then V65. Shop ids follow
   `City.bldg` order, and robbed banks are saved by shop id. Tag every block with `era: 'old' | 28 | 65`. Don't
   reuse `east: true` (`decorateCity`'s filter treats any truthy `east` as V28).
3. **Pin every loop that draws from the shared stream R (seed 20261011)** to its old count and ranges. Catch:
   `building()` draws rooftop details from the shared `R()` even when given a per-block RR (02_city.js:188, 190),
   and `sideFurniture()` uses R, so V28's output depends on everything drawn before it: V65 is generated last.
4. **New content uses per-block streams** `mulberry32(bi*7919 + bj*104729 + 17)`.

## 2. Constants and hard-coded coordinates, file by file

Found with a scope-aware AST search (acorn, /opt/node-tools/node_modules/acorn) for every reference that resolves
to the module-level `W`/`H`/shore constants; re-run it after the change to catch strays.

**New constants (02_city.js:7–17):**
```js
const NX = 36, NZ = 24;
const OLD_NX = 14, OLD_NZ = 12, V28_NX = 18;
const W = NX * P, H = NZ * P;            // grid extent (2880 × 1920)
const SEA_Z = OLD_NZ * P;                 // the bay shore under the old city (the old H)
const BAY_X = V28_NX * P;                 // the bay-shore avenue, i = 18 (the old W)
const BAY_QX = BAY_X - HR - SW - 22;      // ≈1407: the bay's east quay edge
const QUAY_S2 = H + 40;                   // the south coast's quay edge
// BEACH_Z0/Z1, QUAY_S, JETTY_END, WALL_BEACH: H → SEA_Z (values unchanged). QUAY_E = W + 40 moves to 2920.
```

**02_city.js**
- L18, 20, 76, 122–123 (PARK / STAD / `nodeRemoved` / `onRoad`): a `SUPERS` list (park, stadium, the new Mirador
  Park), each with its rect, removed node and cells.
- L23–36 (DMAP): 36 × 24 with `~` for water (rows in §4).
- L56–64 (`districtName`): a V65 name overlay (rect list); bound the V28 branch to `x < BAY_X`.
- L65–72 (`districtAt`): never return `~`. Bay: if `z > SEA_Z + HR` and `x < BAY_X − HR`, return
  `x > JX0 ? 'K' : 'S'`; `z > H + HR` → `'S'` (port columns `'K'`); `x > W + HR` → `'K'`.
- L75–94 (`nodeValid`, `nearestNode`): valid = in range, not removed, at least one of its four blocks is land.
  Keep the 4-neighbour fallback for removed super-nodes; add a precomputed nearest-valid-node table for water
  nodes (police, events and GPS call `nearestNode` on points in the bay).
- L121–129 (`onRoad`): a segment mask shared with the shader.
- L212: old loop → `bj < OLD_NZ`. L517: west lamps `t < SEA_Z`.
- L518–522: keep the bound `t < 18*P + 30` (the shared R is consumed by `tree()` for `t < JX0−10`); `z = SEA_Z +
  HR + 0.8`; skip lamps at `t > BAY_X − HR` (consumes no R).
- L527: pines `rr(-56, SEA_Z - 20)` (shared stream: changing it moves old trees and breaks the fingerprint).
- L533: V28 north pines `R2() * (BAY_X − OLD_NX*P)`; V65 pines with their own stream. L536: beach palms `H` →
  `SEA_Z`. L541: east-quay cranes move with `W`, z limited to the port rows. L542: south-quay cranes `x < BAY_QX −
  10`, `z: SEA_Z + 24`.
- L548–551: quay containers use the shared R: keep `z < SEA_Z` (same count; they move to `W+24`); the new port's
  containers on their own stream.
- L566: bollards `z < QUAY_S2`; L567 `x < BAY_QX`, plus bollards along `BAY_QX` and `QUAY_S2`.
- L570: west wall `SEA_Z + 400`; L572 east wall `QUAY_S2 + 0.5`; L573 south-quay wall `JX1 … BAY_QX + 4` (keep `x0 =
  JX1`: 02u_marina.js:47 finds the wall by it); add the bay-east wall (x = BAY_QX, z QUAY_S…QUAY_S2) and the
  south-coast wall (z = QUAY_S2).
- L588, 589, 593, 594 (ramps): `H` → `SEA_Z`; the `'quay'` ramp (L590) may move with `W`.
- L615–616 (tapes): `[-45, H+24]` → `SEA_Z`; explicit new-quay coordinates for `[W+32, H+30]`; `[W+32, 2P]` may move.
- L627: the V28 loop exactly `bj < OLD_NZ, bi < V28_NX`; then a V65 loop over land cells (per-block stream, `era: 65`).
- L661 (`PALM_AVE_*`): only add lines ≥ 20 in X and ≥ 13 in Z (adding 18 changes V28's dressing).
- L678–745 (`dress`): filter by era, not `x > OLD_NX*P`; a V65 pass last.
- `oldBlock` (L242–444): lift out as `oldStyleBlock(dch, …, RR)` with explicit `building(o, RR)` / `tree(..., RR)`;
  the shared R for the old city (identical output), `HOOD.rnd` for V65 blocks of O, I, N and K style.

**Other layout files:** 02t_pier.js:138 `H` → `SEA_Z`; 02u_marina.js:40 `&& x < BAY_QX - 3` in `inMarinaWater`;
02j_stations.js:10 new `STATION_SITES`; 02c_shops.js:167–171 `Shops.near` gets a cell index. Unchanged: 02b, 02f,
02g, 02h, 02i (generators reused), 02k, 02l, 02m, 02n, 02o, 02p, 02q, 02r, 02s.

**03_collision.js:** the grid key (L6) handles the range; `floorAt` (L167–176) is a linear scan over `City.slabs`:
give it a cell index (needed for the freeway deck). L139/141/182 stay valid.

**04_render.js**
- L241 (AOMap): x0 −120, z0 −120, extent 3,100 × 2,140, 2048 × 1408 (≈1.5 m per texel); separate x and z scales
  (`uAORect.zw` allows it).
- L284–322 (ground shader): replace `lineX`/`lineZ` and the hard-coded park/stadium exceptions with a road-mask
  DataTexture (NX+1) × (NZ+1): R = segment south of the node valid, G = segment east valid, B = node valid. A line
  is present where its segment is valid, or within HR of a valid node (today's caps and cut-outs exactly). JS
  `onRoad` reads the same arrays.
- L391 (`inside`): land outline. L441–457: beach/promenade branch on `SEA_Z` (incl. `bz` at L457).
- L478–485: generalize "beyond the grid" (old port quay strip, bay east apron, south-coast apron, east apron);
  yellow edge lines at `BAY_QX` and `QUAY_S2`.
- Ground ids: none needed if districts reuse looks; if new looks are wanted, `t*20` tops out at 12: switch to `t*8`
  and fix the `ty > 11.5` bowling branch. `uDrv[16]` caps driveways at 16 (matters only if ramp feet become drives).
- L656–658 (`raisedAreas`): the new outline (west verge to `SEA_Z + HR`, port quay `[JX0, BAY_X−HR]`, east apron to
  `QUAY_S2`, bay apron, south-coast apron). L667–669: street-level rect `[BAY_QX, QUAY_E] × [QUAY_S, QUAY_S2]`.
  L727–729 (outer curbs): split the south curb at `BAY_X − HR`; add the bay-shore and south-coast curbs.

**04c_buildings.js:** L221–231 `neighbourHeight` is O(N²): cell index. L257–272: register chunk meshes for
distance culling. L782–786: quay-wall faces at `BAY_QX` and `QUAY_S2`, east face to `QUAY_S2`.

**04e_street.js:** L6–7 street names 37 + 25 (18 + 12 invented). L289–316 name atlas 32 → 64 cells, canvas 2048 ×
1024, `/8` → `/16` at L305. L12 LampMap 3072 × 2048 over 3,100 × 2,140 m. L31–42 redraw only a clipped patch on a
lamp break. L166–183 utility poles: spatial index. L421–438 `updateSignals` rewrites every lens every frame (§3).

**04f_backdrop.js:** L37 `H + 520` → `SEA_Z`; L60 terrain mesh x to `W + 1000`, fine 30 m band to `W + 400`; L98/126
keep `SEA_Z`; L170, 177, 183 `H` → `SEA_Z` (else the west sound wall runs into the bay); L192 three sprawl ranges
`[-5, OLD_NX+1)` with `bj < OLD_NZ`, `[OLD_NX+1, V28_NX+1)`, `[V28_NX+1, NX+1)`; L233 the ship at `[2300, H+900]`
lands on new land: explicit coordinates for all ships.

**Other runtime files**
- 05c_carphysics.js: L161 sand rule → `SEA_Z`; L165 land check.
- 06e_moto.js:207 (`Boat.water`): −99 when `x > BAY_QX && z < QUAY_S2`; open sea `z > QUAY_S2 + 3 || x > QUAY_E + 3`.
- 07b_people.js:12: the G block maps to the Central Green's four hard-coded cells; use `b.cells` for all supers.
- 08_traffic.js:399–425: parked-car spawning samples 40 random entries of all `City.parking` per 0.4 s: index by
  80 m cell.
- 10a_brain.js: L326 `goWork` scans all shops (use `Shops.near`); L352/357 clamp `goAway` targets to land.
- 10f_life.js: L174 parking scan (index); L208 moorings `H` → `SEA_Z`.
- 10i_banks.js:13, 19–20: ranges old / `[OLD_NX*P, BAY_X)` / ≥ `BAY_X`, V65 bank names appended.
- 10w_money.js:43–48: restrict the 12-ATM pick to `x < BAY_X`; a second pick (new seed) for V65.
- 10k_beach.js:129 `H` → `SEA_Z`. 10n_lives.js:26–27 camps iterate `blockGrid` (order changes with NX: accept or
  iterate `City.blocks`). 10zd_parking.js:41/49 land check. 10zu_staff.js:367 parking index.
- 11_hud.js: L4 map canvas `MAP_W` 3600, `MAP_H` 2560 at 1 px/m (≈37 MB; 0.75 px/m if tight); L60–77 land, verge
  and quay rects; L376 `MAPBOX` x1 `W + 180`, z1 `H + 280`; L547–550 `'THE BAY'` on `SEA_Z` (about (720, 1400)),
  new district labels.
- 14_main.js: L1058–1075 time each boot stage and yield so the main thread never blocks > ~1 s; L1157 expose `W`,
  `H`, `SEA_Z`, `BAY_X`, `landAt` to tests.
- Highway phase only: 06_vehicles.js:39/198/240 (vehicle ground height); 08_traffic.js:84–110 (height filter in
  `obstacleAhead`), 243–257 (skip the intersection wait on the deck), 332–372 (spawning on the deck);
  09_police.js:137 and `drivePursuit` (height-aware line of sight, combined routing); 10u_tstops.js:36–42 (speed
  limit); 02k_metro.js `under()` generalized for lamp lowering and parking removal under the deck.

## 3. Performance at 4×

Measured today (layout run under Node with stubs): 210 blocks; 475 buildings + 228 houses; 14,550 boxes / 7,084
circles; 1,854 lamps; 1,902 trees; 1,738 props; 1,649 parking spots; 2,132 shrubs; 2,047 shop units; 6,357 grid
cells / 32,842 refs. Layout: genCity 32 ms, decorateCity 168, Street.layout 97, Shops.layout 90, Garages 23,
buildCollision 6. At 3× land the linear items triple; the quadratic loops grow ~9× unless indexed:
`decorateCity.clear` (02_city.js:671–675), the `Street.layout` pole check, `neighbourHeight`, and the
`City.circles.findIndex` + `splice` removals in 02j, 02l and 02k.

**The main insight:** today almost all the city is within fog (fog far 1,300–1,700 m; camera far 9,000), so
drawing everything is cheap. At 2.9 × 1.9 km much of it is past the fog from anywhere: **never draw what's past the
fog**, and per-frame GPU cost stays near today's worst case.

1. City-wide instanced meshes (biggest GPU risk): trees (04d_flora.js:313), lamp poles and heads (04e:216), signal
   poles and lenses (04e:239, 258), small props (04e:397) all have `frustumCulled = false`. `Cull.chunk`
   (04ab_light.js:175+) already makes 200 m tile copies and forwards `setMatrixAt`/`setColorAt`, but only for
   shadows: use the tiles for the main view (visible inside the frustum and within fog far + 60 m; the whole mesh
   hidden from the main pass but kept for the far shadow map; per-tile update ranges). Same for the city-wide
   merged meshes (hoods fences 04h:170, name signs, poles and wires, café tables and carts 10f:256/292, ATMs,
   containers): split per region at build time.
2. Building chunks: merged per 240 m and frustum-culled; add distance culling over `World.buildingMeshes` every
   ~0.25 s; a far LOD beyond ~900 m only if measurements need it.
3. Signals: lens colour in the shader (per-instance phase/axis/lamp index + time uniform), or update only signals
   within ~400 m on phase changes.
4. Textures: LampMap 3072 × 2048, AOMap 2048 × 1408; lamp-break redraws a clipped ~40 m patch uploaded with
   `renderer.copyTextureToTexture`; minimap base canvas as above; street-name atlas 2048 × 1024.
5. Load time: spatial indices for the quadratic loops; yield in `buildBuildings` per chunk; target boot ≤ 1.5× V64.
6. Runtime indices: parking by cell (parked-car spawning, `CityLife.tryPark`, `Staff.callDriver`), shops by cell
   (`Shops.near`, `Brain.goWork`), `floorAt`/`deckAt`.
7. Unchanged by design: people and traffic are player-centred (`Peds.target`, `Traffic.target`, `Crowds`,
   `DynRes`, half-rate far physics, pose LOD); shadow cascades camera-centred (32/135/540 m); the collision grid
   works at any range (~100k refs); routing is a BFS over ~925 nodes.
8. Streaming (build chunks on approach, dispose far ones) is a contingency only.
9. Budgets: old downtown frame time and draw calls within +5% of V64; new districts within +15% of the old
   downtown at the same Crowds setting; add an aerial/long-view case. Use `perf` (scenarios.mjs:307) and
   `crowdperf`/`crowdprof` (crowd.mjs) at pinned spots. Swiftshader timings compare builds, not laptops.

## 4. Districts, roads and the highway

**DMAP (columns 0–17 unchanged in rows 0–11; no space in the real strings):**
```
r0  NNNNNNNNNNNNNNNNNN NNNNNNNNNNNNNNNNNN
r1  NNNNNNNNNNNNNNNNNN NNNNNNNNNNNNNNNNNN
r2  IINNNOOOONNNNNNNNN NNNNNNNNNNNNNNNNNN
r3  IIIOOOOOOOOOONDDDD DDDDOOOOOOIIIINNNN
r4  IIIOGGODDDOOOODDDD DDDDOOOOOOIIIIOKKK
r5  IIIOGGODDDDOOODDDD DDDDOOGGOOIIIIOKKK
r6  IIILLLDDDDDOOKDDDD DDDDOOGGOOIIIIOKKK
r7  IIILLLODDDOOKKDDDD DDDDOOOOOOIIIIOKKK
r8  IIILLLOOOOOKKKSSKK LLLLLLLLLLIIIIOKKK
r9  IILSSSSSSSOKKKSSKK LLLLLLLLLLIIIIOKKK
r10 IISSSSSSSSSKKKSSKK LLLLLLLLLLIIIIOKKK
r11 IISSSSSSSSSKKKSSKK LLLLLLLLLLIIIIOKKK
r12–r17 ~~~~~~~~~~~~~~~~~~ SSSOOOOOOOIIIIOKKK
r18–r20 ~~~~~~~~~~~~~~~~~~ KKKLLLLLLLIIIIOKKK
r21–r23 ~~~~~~~~~~~~~~~~~~ KKKSSSSSSSSSSSSKKK
```

| District | Letter | Cells (columns, rows) | Generator | Character |
|---|---|---|---|---|
| Mirador Heights | N | 18–35, 0–2 (+ 32–35, 3) | `genRichBlock` rows 0–1; N houses below | Hillside estates under the hills |
| Eastgate (extended) | D | 18–21, 3–7 | `genEastgateBlock` | Towers on podiums by the stadium |
| Midtown | O | 22–27, 3–7 | `oldStyleBlock('O')` | Storefront strips, plazas, lots |
| Mirador Park | G | 24–25, 5–6 (superblock) | new park generator | Lawns, paths, fountain, benches |
| Foundry Row | I | 28–31, 3–20 | `oldStyleBlock('I')` + brick lofts | Warehouses and yards, arts district |
| Port Avenue | O | 32, 4–20 | `oldStyleBlock('O')` | Diners, motels, bars along the port |
| Port of Cobalt Bay | K | 33–35, 4–23 | `genDockBlock` | Container terminal; cranes on the new east quay |
| Las Palmas | L | 18–27, 8–11 | `genLowBlock` | Bungalows, walk-ups, chain-link |
| Bayview | S | 18–20, 12–17 | `genHarborBlock` | Waterfront apartments looking across the bay |
| Southgate | O | 21–27, 12–17 | `oldStyleBlock('O')` | Main-street storefronts |
| Keel Yards | K | 18–20, 18–23 | dock variant | Boatyards on the bay |
| Mesa Verde | L | 21–27, 18–20 | `genLowBlock` | Working-class flats |
| Coral Shores | S | 21–32, 21–23 | `genHarborBlock` + promenade | Apartments, pools and palms on a seawall promenade |

Per district also: banks (3 names appended) and the second ATM pick; 2–3 gas stations; names in the street lists,
`districtName` and `mapLabels`. Shops, carts, terraces, signals and curb parking come automatically.

**Roads:** the grid gives ~2.9× the street length; coastal roads Coral Coast Dr (j = 24) and Port Rd (i = 36); the
bay-shore avenue (i = 18) keeps "Tamarind Ave"; palm avenues on new lines only; no diagonals (grid-only traffic graph).

**The highway, "the Bay Loop":** an elevated freeway round the new half: over avenue i = 18 from j = 0 to 24, over j
= 24 from i = 18 to 36, over i = 36 back to j = 0, over Crestline Dr (j = 0) from i = 36 to 18: 6.72 km. Corner
curves (r ≈ 40 m) over corner blocks kept low. Clear of the estate (x 190–350), the stadium (78 m), the metro (ends
x 1348); the deck overhangs the dealership's east edge by 2 m at 8 m above its 6.4 m showroom.
- Deck top 9.0 m, underside 8.0 m (signal arms ~7 m; lamps under it set `low` as the metro does); 18 m wide (2 lanes
  each way, shoulders, barriers); pier pairs in the parking lanes every ~27 m; no curb parking underneath.
- Interchanges: one per leg to start (west j = 4 and 9, south i = 24, east j = 13, north i = 25; 11 candidates).
  Ramps: 4.5 m slip viaducts ~140 m at ~6% inside a strip reserved at the edge of the adjacent block, meeting the
  cross street at a curb cut. Prototype one interchange first.
- Height-aware ("decks", new file 02v_highway.js): `deckAt(x, z, y)` like `floorAt`, cell-indexed, sloped ramp
  pieces; vehicles use `max(groundHeight, deckAt(..., y))` (06_vehicles.js:39, 198, 240) and can spawn with a y;
  deck surfaces become `City.slabs`; underside and barriers are boxes with `y0` (`resolveCircle` skips boxes above
  or below); height filters in `obstacleAhead`, `Peds.hitByCars`, police line of sight (`collidePairs` already
  checks `|dy| > 1.5`).
- Traffic graph: the street graph stays implicit (i, j); the freeway is an explicit graph:
  ```
  HWY.nodes  [{id, x, z, y}]                                  corners, merge and diverge points
  HWY.edges  [{id, a, b, kind:'main'|'on'|'off', lanes:[[{x,z,y,turn}]], len, speed}]
  HWY.onAt   Map('i,j,dir' → on-ramp edge)
  HWY.offTo  Map(edge → {node:[i,j], next:[i,j]})
  ```
  Freeway cars run `ai.mode = 'hwy'` on the lane polylines (pathFollow, speed control, obstacles), exit with p ≈
  0.25 and hand off at a ramp foot with `Traffic.makeTrafficAI(v, [node, next])`; street cars take an on-ramp from
  `onAt` with p ≈ 0.25. `routeAll`: Dijkstra over grid + highway edges (cost = length ÷ speed) for GPS, police and
  fixed routes; `gridRoute` stays for the rest. Fallback if decks prove too costly: an at-grade divided expressway
  on the coast aprons, T-joins only. If the Bay Line ever goes east along Del Sol Blvd, the west leg must fly over
  it (~14 m at j ≈ 5): decide before building.

## 5. Tests

**Must stay identical:** fingerprint.mjs, the gas.mjs:150 fingerprint and eastside.mjs:16 (old city, `x0 ≤ 14P`);
add a V28 fingerprint (14P < x0 ≤ 18P) recorded on V64; shore tests swim.mjs (swim, beachlife), pier.mjs,
marina.mjs, hotel.mjs, resort.mjs, scenarios `tour` (L80–90, incl. the jetty at (869, 1040)), `boat`, `jump`,
realism.mjs.

**Need updating:** crowd.mjs L30, 50, 80 (`blockSpot`), 106, 142, 167, 187 (pin to `era === 'old'` or coordinates);
aimlock.mjs:18, datedbg.mjs:32/63 (use the Central Green, PARK); eastside.mjs (retarget the `'new-quay'` shot at
(18·80+60, …)); gas.mjs:20/145, garage.mjs:21, cityjobs.mjs:7/9, metro.mjs:12 only if extended; datedbg.mjs
`chopdbg`/`chopdbg2` (L246–282) retarget to `CHOP.box`; lifetests.mjs:227 (`Camps.sites[0]`); bank.mjs:130/140 (keep
old banks first).

**New:** test/layoutcheck.mjs (Node only, < 1 s, no browser: concatenate src/*.js, strip imports, stub ~60 browser
globals with a recursive Proxy, run genCity → decorateCity → Garages/Dealer/Street/Shops/Money/Metro layout →
impoundLayout → Parking.layout → buildCollision → initBlockGrid; assert old and V28 hashes unchanged, nothing in the
water, no building over a road, every land node reachable, `nearestNode` always valid, per-district counts, layout
time); v65.mjs (every district has buildings, people and traffic; the bay mask; boats can't climb the new quays; GPS
round the bay; map labels); highway.mjs (drive the loop, on and off each ramp, AI cars don't fall, a chase on and
off the deck, GPS uses the freeway, nobody below "sees" you on the deck).

## 6. Phased build order

| Phase | Do | Verify | Main risk |
|---|---|---|---|
| 0. Baselines | On V64: both fingerprints, perf/crowdperf at pinned spots, `renderer.info`, boot stage times, city counts; layoutcheck; pin crowd/aimlock/datedbg | All green on V64 | none |
| 1. Refactor, still 18 × 12 | New constants, land and road masks, SUPERS, era tags, pinned loops, every shore `H` → `SEA_Z`, shader mask | Fingerprints and layoutcheck hashes identical; ground screenshots match | A subtle shader difference: pixel-compare |
| 2. Grid to 36 × 24, empty new land | DMAP with `~`, placeholder blocks, coasts, map, texture extents, backdrop, relocations | layoutcheck; drive the new grid; shore, chop and eastside tests | `nearestNode`/`nodeValid` at the bay |
| 3. Performance | View tiles and distance culling, regional merged meshes, signals, LampMap patches, indices, boot yields | Old city ≥ V64; long-view numbers; boot times | Shadow/view tile interplay in `Cull` |
| 4. North-east districts | Generators, the V65 dress pass, Mirador Park, banks, ATMs, stations, names | v65 test; fingerprints; perf | Shared-stream drift |
| 5. South-east districts | Bayview to Coral Shores, the promenade, port cranes | Same; boats along the coasts; beach views | Volume of content |
| 6. Highway | decks and vehicle ground on a test ramp; viaduct and collision; driving; freeway AI; ramps and hand-off; `routeAll`; map, signs, audio | highway test; perf with the deck in view | Height physics and AI; keep the at-grade fallback ready |
| 7. Optional | Metro extension, missions, races, places in the new districts, a south-east fire/ambulance station | — | — |

## Who has what (November 7)
Each helper works in its own git worktree (/home/claude/wt/<name>) on its own branch, and runs browser tests only
through the shared gate (/home/claude/bin/cbrun: two at a time on this two-core machine).
- Phases 0 and 1 (baselines, layoutcheck, the refactor with identical output): branch `v65-refactor`.
- Phase 3 groundwork on today's map (view culling, signals, LampMap patches, indices): branch `v65-perf`.
- Phase 6a–c (decks, vehicles on a deck, a test ramp, collision under it): branch `v65-decks`.
- Phase 2 onward, the merges and every release: the builder, once V64 has shipped.
