# People pipeline

The game's people are built offline from the MakeHuman base mesh and targets (CC0, makehumancommunity.org;
see LICENSE.ASSETS.md in their repositories). Only the data files are used; all code here is Cobalt Bay's own.

Data (downloaded from github.com/makehumancommunity/mpfb2 and makehuman, into `$MHRAW`):
`3dobjs/base.obj`, `mesh_metadata/basemesh_vertex_groups.json`, `rigs/standard/weights.game_engine.json`,
`targets/**` (macrodetails young and old, proportions, breast, head/nose/chin/cheek/mouth/eyes/eyebrows/forehead,
torso, hip, expression units, ...), `textures/mpfb_*.jpg` (lip, eyelid and areola masks).

Steps:

1. `python3 build_people.py` – male and female bodies on the game rig's bind skeleton (`rig.py` mirrors
   `Rig.fk` in src/07a_body.js), segment skin weights, morphs (heavy, slim, muscle, five face shapes, age,
   fist, blink and expressions, the cloth surface and its normals), arm/leg coordinates for painted clothes,
   face projection, baked AO, near/far LODs.
2. `python3 face_tex.py` – face detail masks (brows drawn hair by hair, lips, beard or eye shadow).
3. `python3 garments.py` – hairstyles, shoes, jacket, skirts, caps, sunglasses, phone, backpack (a few
   minutes: ray casting), plus the scalp hairline map. `python3 garments.py hair glasses ...` rebuilds only
   those kinds (hair, glasses, phone, backpack, hat, jacket) into the existing file.
4. `python3 curvy.py write` (V57) – adds the women's 'curvy' morph (bust, hips, seat, waist; MakeHuman breast, buttocks and
   torso measurement targets) to `out/people_body.npz` and the women's garments in `out/garments.npz`, without
   rebuilding the rest. `python3 curvy.py preview out.png` renders it at 0, 0.5 and 1.
5. `python3 pack.py` – writes `src/03c_people.js` (gzip'd binary + manifest + face textures). The order of
   BODY_MORPHS / BODY_MORPHS_FAR / GARMENT_MORPHS is what the shaders index (cbMorph in src/07_humanparts.js).

`preview*.py` render quick checks with `render.py` (a tiny numpy rasterizer).
