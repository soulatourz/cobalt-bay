# The NPC brain (V14) and how named characters plug into it

`src/10a_brain.js` gives every ordinary pedestrian a small rule-based mind on top of the everyday-life
systems in `src/10f_life.js`. No machine learning: scores, thresholds and timers. This note is for whoever
merges the named-residents module (the "merge kit") and for anyone tuning the brain.

## What a mind is

`ped.mind` is created by `Brain.adopt(ped, opts)`. `new Ped()` calls it for every untagged pedestrian, for
`'life'` and `'shop'` peds, and for anyone spawned with `force: true`. Cops, gang members, mission people and
party guests get no mind.

| field | meaning |
|---|---|
| `id` | `'t<pedId>:<rand>'` for strangers, the regular id for regulars (see below) |
| `pers` | `{ brave, temper, curious, chatty }`, each 0..1, seeded from the id (the same id gives the same person) |
| `role` | `worker`, `student`, `retired`, `night`, `idle` (chooses the day in `BRAIN_DAY`) |
| `needs` | `{ hunger, energy, fun, social }`, 1 = fine. They drift down in game hours |
| `goal` | what they're doing: `cart`, `terrace`, `food`, `shop`, `bar`, `club`, `bench`, `sitpark`, `park`, `home`, `work`, `mingle`, `friend`, `wander`, `ask` |
| `react` | a reaction in progress: `watch`, `film`, `call`, `flee`, `cower`, `handsup` |
| `op`, `inc` | opinion of the player (-1..1) and the last 5 incidents `[kind, gameHour]` |
| `knows` | `{ sev, t }`: they saw (or were told about) something bad the player did |
| `managed` | truthy when something else runs their movement (CityLife's lines and posts, interiors, your module) |
| `reg` | the regular id, or null |
| `character` | the registered character definition, if any |

`Brain.describe(ped)` returns a compact summary for debugging and the bots.

## How it runs

- `Brain.update(dt)` runs every frame from `Game.frame`. Minds within 120 m of the player think every 2-5 s,
  staggered, at most 14 a frame. Further away they carry on with what they were doing.
- A think: needs drift, word gets passed on, then (unless managed) friends nearby, the current goal, or a new
  choice. `Brain.choose` scores every spot within 70 m from the index built by `Brain.buildSpots` by need,
  distance (`1 / (1 + (d/38)^2)`) and the hour's plan, against the timetable's own pull (work, home).
- Getting there: `Brain.goTo` walks the sidewalk rings and crosses at the corners toward the goal (`navPlan`,
  `navCorner`, `navStep`), then steps off to the spot. On arrival `Brain.arrived` hands them to CityLife
  (`joinLine`, `seatAt`, `joinClub`) or sends them in through a door. CityLife calls `Brain.released(p, why)`
  when it lets them go, which feeds the need (`'served'` at a cart).
- Perception: `Brain.sees(p, x, z)` is a 70-degree cone either side, 25 m by day falling to 12 m at night,
  blocked by buildings (`lineOfSight`). Hearing radii are in `HEAR_R` (gunshot 80, crash 40, shout 15).
- Stimuli: `Brain.hear(kind, x, z, info)` (from `13_audio.js`), `Brain.scare(...)` (from `Peds.scare`) and
  `Brain.witness(kind, x, z, mayCall, amt, minL)` (from `Police.crime`). Each perceiving mind runs
  `Brain.react`, which picks a reaction from fear (severity, distance, bravery, alertness) and personality.
- Police: a crime only raises heat when an officer sees it or a witness's call goes through
  (`Brain.startCall`, 8-14 s; `Police.report`). Knock the caller down or walk up to them with a weapon out and
  the call is cut off.
- Memory: `Brain.note(p, kind)` changes opinion by `BRAIN_OP[kind]` and logs the incident. Kinds: `hit`,
  `robbed`, `threatened`, `bumped`, `nearmiss`, `scared`, `helped`, `money`, `bought`, `greeted`.
- Block memory: `Save.d.brain.blocks['bi,bj'] = [danger, gameHour]`, raised by witnessed crimes (and a little
  on the blocks across the street), decaying as `exp(-age / 30 h)`. Strangers who turn up there start wary.

## Regulars

Regulars keep their identity when they despawn and come back: the same look (`Brain.regLook(id, base)`), the
same personality and the same memory (`Save.d.brain.regs[id] = { op, inc, knows }`).

| id | who |
|---|---|
| `st:<shopId>:<k>` | shop staff (interiors) |
| `cv:<cartIndex>` | food cart vendor |
| `bo:<shopId>` | club bouncer |
| `nb:<houseIndex>` | the neighbour on the porch |
| `nb:<houseIndex>:<k>` | neighbours heading out in the morning |
| `ph:<i>` | the person asking for change on a corner |
| `res:<name>` | reserved for the named residents |

There is never more than one of a regular at a time: `Brain.liveReg(id)` returns the one that's out, and the
spawners skip an id that's live. A vendor or bouncer who ran off comes back to the post once calm.

## Plugging in named characters (the merge kit)

Put the module in `src/` with a name that sorts after `10f_life.js` (for example `src/10g_residents.js`), so
`Brain`, `CityLife`, `Peds` and `Interiors` exist when it loads. Then:

1. **Register each character** once, at load:

   ```js
   Brain.registerCharacter({
     id: 'res:isaiah',                 // keep the res: prefix
     name: 'Isaiah',
     pers: { brave: 0.8, temper: 0.3, curious: 0.4, chatty: 0.6 },   // optional; seeded from the id otherwise
     plan(hr, mind) { return hr >= 8 && hr < 18 ? 'work' : null; },  // optional; null falls back to the role
     say(kind, ped, ctx) { return kind === 'greet' ? 'Hey. Car okay?' : null; },  // optional
     onIncident(kind, ped) { /* optional: react in your own way */ },
   });
   ```

   `plan` returns one of `home`, `commute`, `work`, `lunch`, `errands`, `evening`, `night`, `free`, `walk`.
   `say` kinds: `greet` (a regular who likes you sees you), `avoid` (one who doesn't), `hello` and `thanks`
   (you talk to them or give them money), `refuse` and `regular` (behind a counter). Return `null` to use the
   default line. `Brain.hooks.say(kind, ped, ctx)` does the same for everyone.

2. **Spawn them** with their id so the brain finds the definition and the saved memory:

   ```js
   const p = Peds.spawnAt(x, z, { h, look, reg: 'res:isaiah', tag: 'life', state: 'idle' });
   ```

   With `tag: 'life'` (or `managed: true`) the mind is **managed**: your module moves them; the brain still
   gives them sight, hearing, reactions, memory, greetings and barks. Without a tag the brain runs their day
   from `plan(hr)` like anyone else's.

   For an existing ped, `Brain.adopt(p, { reg: 'res:isaiah', character: def, managed: true })`.

3. **Reserve their posts** so the generic regular isn't put there:
   `Brain.reserve('staff', 'st:<shopId>:<k>', id)`, `Brain.reserve('cart', 'cv:<i>', id)`,
   `Brain.reserve('club', 'bo:<shopId>', id)`, `Brain.reserve('house', 'nb:<houseIndex>', id)`.

4. **Reactions**: a managed ped who flees, cowers or calls the police changes `state`; leave them alone while
   `ped.mind.react` is set and pick them up again afterwards. `ped.tough` (computed from `pers`) decides
   whether they fight back when hit.

5. **Talking**: `E` near a regular calls `Brain.interact()` (a hello, using `say('hello')`). If your module has
   its own conversations, check your prompt before the brain's in `14_main.js`.

6. **Test**: `ONLY=kit node test/play.mjs brain` checks registration, plans, lines, incidents, the save and
   reservations.

## Tuning

- Tables at the top of `10a_brain.js`: `HEAR_R`, `BRAIN_INC` (severity, opinion change for seeing it, chance
  to call, the crime), `BRAIN_OP`, `BRAIN_DAY`.
- `Brain.on = false` turns it all off (the V13 behaviour comes back: `Peds.scare` and `Police.crime`'s old
  report chance).
- `Brain.stats` counts thinks, goals started, reactions, calls, reports, cancelled calls, robberies, meetings,
  near misses, greetings and refusals. `Brain.trace = []` records who perceived each stimulus.
- Bots: `node test/play.mjs brain` (sections: `minds needs eat day regulars sight hear gunpoint witness stopcall
  nearmiss fight memory social kit perf`, pick with `ONLY=`).
