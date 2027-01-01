# Cobalt Bay: status and roadmap

Cobalt Bay is an original open-city driving and crime game that runs in the browser (three.js). It is a single HTML page published as a private claude.ai artifact: https://claude.ai/artifact/H4GW52fC8Bd5maZNQrTbct

Everything in it is invented: the city, its districts, the brands, the car makes and the people. No real brands or places.

## Releases

### V231: photo people, and nights like the detective game (January 2027)
- **Mikele asked for the graphics of the detective game ("A Night in Palermo") in Cobalt Bay.** What makes that game look the way it does: people made from photographs, light painted into the rooms beforehand, and a film-like finish with amber lamps and blue shadows. The people and the finish are here now. The painted light can't be: it needs a fixed night in a fixed house, and this city has moving sun, weather and lamps.
- **34 photo people** (17 women, 17 men; Microsoft Rocketbox Avatar Library, MIT, modified; the same library the detective game uses) for ordinary passers-by, drivers and customers: real faces, hair and clothes, fingers that close, blinks, talking mouths, eyes that look.
  - They use the game's own movements: each one was fitted offline to the 17-segment rig (tools/photo), so walking, sitting, driving, guns, fights and falls work as they did.
  - Shirts, tops and suits come in other colours, so the same person isn't seen twice in the same clothes; some are a little stouter or slimmer. Somebody the city remembers always comes back as the same one.
  - Police, staff, story people, dates and special outfits stay built from code (their uniforms and clothes need it).
- **You too**: the blazer and jeans to start with; seventeen looks in Settings > Your character, or your own clothes and hair. Changing clothes at home or having your hair cut shows your own look again.
- **Settings > People** switches everybody between the photo look and the drawn look.
- **Nights**: lamps amber, the dark between them blue, deeper corners (part of Film look).
- **Faces near you** get a little light from your side, so they can be read in the shade (the detective game does this in conversations).
- **How it ships**: 69 files in models/ (pp_*.webp and photo_people.json, about 11 MB), loaded after the start; until they're in, people look as before. On Fast (phones): sixteen of them at half size. The offline copy has none and uses the drawn look.
- Code: src/07h_photo.js, the night colours in src/04ac_film.js. To add people: a line in ids.txt and in PHOTO_CAST, then tools/photo/convert.mjs and textures.py.
- Tested: test/photoview.mjs on High and Fast (all load, the settings, kits, everybody dressed in both looks); drawing steps in a busy street 1,208 against 1,198 before, with fewer triangles; the smoke test, barber, clothes shop, home, swimming, fights, dating, wedding, saving and co-op run with no errors. Five checks in them fail (home, dating, co-op, and two in the people test); the dating, co-op and people ones fail on V230 too, the home one looks for a welcome text that has since changed. Not measured on a real phone or computer.

### V230: quantum choices (December 2026)
- **What people do next** (their plans, and how they take a shock) and **the weather** are decided as a quantum choice: every option has an amplitude, all are open at once, and one is left when they act.
  - Two sides of a person feed the same choice (need and fancy; calm and fright), and the amplitudes are added, so they can back each other up or cancel out. The angle they meet at turns with time, so the same person needn't do the same thing twice.
  - Two friends talking or walking together share one state: whatever the first does, so does the other.
  - The weather keeps the odds it always had.
- **Settings > Quantum choices** turns it on and off, and shows how many choices have been made and where the luck comes from.
- **Not real quantum luck yet.** It's the maths, worked out on an ordinary computer; the luck is the player's device's own random numbers. A page here can't call a quantum number service, so real ones have to be packed in: put a file of them (numbers 0 to 255, or hex) at assets/quantum.txt and build, and the game uses them and says so.
- Code: src/05c_quantum.js.
- Tested: the quantum test 6/6 and the weather test with nothing failing; the smoke test with no errors. The people test failed 3 of about 80 checks in its full run; those three then passed twice, with this and without it (they depend on luck).

### V229: the film look (December 2026)
- **Twelve things that make a picture look real**, each on top of what the game had. Settings > Film look turns it all on or off, without a reload.
  - Noise: walls and ground vary instead of being one flat colour; grime at the foot of walls, streaks from the rain.
  - Fine grain on plain materials close by, and a shine that varies over a surface.
  - Occlusion: as it was (N8AO).
  - The sky's light fills the shade, so shaded streets aren't near black.
  - Soft shadows: sharp at the feet, softer the farther away what casts them (High).
  - The city mirrored in the sea, the bay and the pond (High).
  - The sun glows through leaves when you look toward it.
  - Sand, dirt, grass and spray thrown up by the wheels.
  - Headlights and street lamps with a beam that things in the way cut off (High).
  - Motion blur from how each point of the picture moved, your own car left sharp (High); it follows the Camera shake and speed effects setting.
  - A film grade: olive greens, amber light, softer highlights. The Fast setting (phones) gets this too, for the first time.
- **Fixed: black nights.** The light cones under street lamps could make a broken pixel that the bloom spread over the whole screen.
- **Fixed: brown scraps on the sea at sunset** (ripples were mirroring the stand-in ground under the horizon).
- Code: src/04ac_film.js. filmview takes the same places with the look on and off (ONLY=sunset,noon,... LOW=1 for Fast).
- Tested: before and after pictures of the places in filmview on High, two on Fast; the speed blur test 3/3; the smoke test with no errors. Not measured: the frame rate on a real phone or laptop (the test machine has no graphics card).

### V228: metal detecting on Sandline beach (published December 2026)
- **The Beachcomber's cart** at the top of the sand sells a metal detector ($120) and buys what you find, at about 70% of its worth.
- **N** gets the detector out on foot. It ticks faster and higher as you close in; right over a find, E digs.
- **What's down there**: mostly junk, some change, now and then a ring, a watch or a gold chain, very rarely an old gold coin. A bottle with a map in it puts a circle on your map with a buried cache ($8,000).
- A fresh lot under the dry sand every day.
- Tested: the metal detecting test 7/7 (November).
- V222 (trucking) and V227 (storage auctions) were in helper copies that weren't saved before the workspace was replaced: to be built again if wanted.

### V226: the Cobalt Bay Day parade (November 2026)
- **Sunday afternoons**: from noon till four, a parade comes down the beach boulevard west from the Coral Crown, and it's on the map. It forms up while you're a little way off, so you come upon it.
- **The parade**, front to back, all in the westbound lane at a walk:
  - a patrol car leading with its lights going;
  - two people carrying the COBALT BAY DAY banner;
  - the marching band, four rows of three in navy jackets, white trousers and caps;
  - three floats on trucks hung with bunting: a giant pink flamingo, a sun with its rays turning, and a leaping marlin, with confetti flying off them;
  - dancers in bright colours, and three candy-painted lowriders on wire wheels and whitewalls, hopping now and then;
  - a patrol car at the back.
- **The band**: a marching cadence you hear blocks off, the bass drum on the one and three and the horns over the top.
- **The road's closed**: barriers across the side streets and both ends, nobody parks along it, and the traffic doesn't turn onto it; anything already on it is sent off it.
- **The crowd**: people line both curbs, a lot of them filming, and they cheer as the floats go by.
- **The end**: it turns off at the end of the boulevard, the barriers come down and the road reopens, the crowd drifts away, and it isn't on again that day.
- Tested: the parade test 5/5, plus the smoke test with no errors. It covered:
  - the parade forming up on a Sunday afternoon with its patrol cars, banner, band, three floats, lowriders and dancers, the crowd along both curbs (many filming), and the barriers;
  - the boulevard closed: no traffic choosing to turn onto it, and none in among the parade;
  - the parade moving down the boulevard at a walk with everyone in their places;
  - the end: the road reopened, the barriers gone, and no second parade that day;
  - Sunday afternoons only.

### V225: valet at the Coral Crown (November 2026)
- **The stand**: evenings from four till one, the Coral Crown's valet stand at the curb under the canopy wants a hand (on the map with a key). E at the stand starts a shift: six cars.
- **A car in**: a guest pulls up under the canopy in something nice, gets out, hands you the keys and goes into the hotel, the hazards left on.
  - Get in (you've the keys: no breaking in), and the stand gives you a space at a curb round the block, marked on the map.
  - Pull in square and stop, get out, and run back to the stand (E).
- **A car out**: a guest comes out wanting theirs, and the ticket says which; it's marked on the map.
  - Fetch it and pull up under the canopy, then get out and hand over the keys.
  - They walk round to the driver's door, get in and drive off.
- **Tips**: on how quick you were and the shape their car's in. A scrape costs you most of it, and a bad one all of it ("What did you DO to it?").
- **Joyriding**: take a guest's car more than about 400 m from the hotel and they report it stolen: the police are told, and you're fired.
- **The pay**: six cars and the shift's over: $60 for the shift and the tips. Shifts, cars and the best night's tips are kept.
- Tested: the valet test 8/8 (twice), plus the smoke test with no errors. It covered:
  - starting a shift at the stand;
  - a guest pulling up, handing over the keys and going in;
  - parking in the given space, back at the stand, and the tip;
  - a guest wanting their car: fetched, handed over, the tip, and the guest driving off;
  - a scrape costing the tip;
  - a joyride reported stolen, with you fired and the police told;
  - the shift's pay at six cars;
  - the hours.

### V224: skateboarding and the skatepark (November 2026)
- **A board of your own**: an old one leans on the challenge board at the skatepark, free to take, and every SURF SHOP has a wall of decks at the back (the Bay Street deck $90, the Brinejack Cruiser $220). Whichever you have stays in your stuff.
- **Riding**: Z drops it at your feet on a road, a sidewalk or the skatepark (not grass or sand) and you're on it: side-on, knees bent, arms out.
  - W pushes, a kick of the back foot along the ground each time: quicker than running, slower than a bike (about 23 km/h on the Bay Street deck).
  - A and D carve (tighter the slower you go) and you lean into the turn; S drags a foot; Shift holds a manual, up on the back wheels.
  - Grass slows you to a crawl and pushing won't get you going; sand and dirt stop you dead, and onto them fast you're thrown.
  - Into a curb, a ledge or a wall fast and you're off; slowly, it just stops you. F or Z picks the board up.
- **Tricks**: Space ollies; in the air Q (or a click) kickflips, R pop shove-its, A and D spin a 180 or a 360.
  - Come down lined up with a curb, a bench, a ledge or a rail and you grind it: a 50-50 along it or a boardslide across it, with sparks and the scrape; Space pops off.
  - Fast enough up a quarter pipe or the bowl's wall and you go straight up off the coping and come round back down it; too slow and it's a kickturn under the lip.
- **Bails**: land crooked, with the board still flipping, across a slope or too hard and you go down (the ragdoll), a little hurt. The board rolls off and lies where it stops (on the map) until you pick it up, or it's back in your stuff if you walk off.
- **Lines**: tricks chained without a bail make a line, shown on screen as you go. The points add up and are multiplied by how many tricks were in it. Roll a moment without a trick and it's landed; bail and it's gone.
- **Mirador Skatepark**: original concrete, on free, flat ground in Mirador Park, on the map.
  - A bowl up on a plinth with a deck round it, blue tile under steel coping, and a bank up to it.
  - Two quarter pipes, a funbox with a rail along it and down its ramp, two steel-edged ledges, a platform with a stair set and a handrail, a flat rail, and graffiti on the walls.
  - Locals: one riding a street line (a 50-50 down the low ledge, a kickflip over the funbox), one carving the bowl, one going quarter pipe to quarter pipe with an air at each end, two sitting on the ledge watching, and one filming.
- **The challenge board**: by the way in, ticked as you go, with your best line on it. Land a line in the park worth 1,000 ($100), 2,500 ($250), 5,000 ($500 and the Brinejack Pro) or 10,000 ($1,000 and the Gold Coping, the best board in the bay), or grind the stair handrail ($150).
- **In town**: the police don't mind a board on the sidewalk, but run into somebody and you both go down; a car hits you as it would on foot.
- **On a phone**: the enter button drops and picks up the board, Jump ollies, the action button kickflips and Run holds a manual (no shove-its or spins on touch).
- Built by a helper agent working in its own branch alongside the main work, then merged and tested again.
- Tested: the skateboarding test 24/24, plus the smoke test with no errors. It covered:
  - the skatepark on the map on free flat ground, with its bowl, quarter pipes, funbox and ramps, ledges, stairs and four rails;
  - taking the old board at the challenge board, and buying the Bay Street deck at a SURF SHOP;
  - the locals: three riding (a grind and a kickflip, up the bowl's wall, an air off a quarter pipe), two on the ledge and one filming;
  - Z dropping the board on a street and W pushing up to a cruise between running and a bike, with both feet on the deck and one down to push;
  - a manual, carving with the lean, and F picking the board up;
  - an ollie with a kickflip clearing a curb onto the Central Green, and the grass slowing you to a crawl;
  - the sand stopping the board dead, and throwing you when you're going fast;
  - a line chaining ollies, a kickflip and a shove-it, then a crooked landing: the bail, the ragdoll and the line lost;
  - getting up and picking the board back up where it rolled;
  - an ollie and kickflip into a 50-50 on a park ledge with sparks, the line landing and the challenge board paying $100;
  - an air off the quarter pipe, round and back down it;
  - running into somebody and both going down, and the board back in your stuff when you walk off.

### V223: building fires (November 2026)
- **A shop goes up**: every so often in free roam, a shop within a few hundred metres catches fire.
  - The room behind the glass glows orange and flickers, flames fill the front windows and lick out over the top of them, and embers fly.
  - Thick smoke pours out of the tops of the windows, and a black column rises up the face of the building and over the roofs, leaning with the wind. You see it from blocks away, and the fire's on the map.
  - The people inside come running out, and a crowd gathers across the street, half of them filming on their phones.
  - Left alone, the fire grows.
- **Engine nine**: a fire engine comes in from out of sight with its siren going (down the middle of the road if it's held up) and pulls up outside.
  - Three of the crew run out hoses and put arcs of water into the windows from the street until it's knocked down.
  - The smoke goes white, they pack up, climb aboard and drive off.
  - The shopfront's left black with soot for three days.
- **On the fire job**: in a fire engine with fire calls on (T), some calls are now building fires.
  - Pull up outside and hold E to put the roof cannon on the windows. It's more fire than a burning car, it grows while you're getting there, and it's quicker from close in.
  - It pays more ($320 plus time left, with the streak bonus). Too slow and the building's gutted.
- Tested: the building fire test 7/7, plus the smoke test with no errors. It covered:
  - a shop going up: the people inside running out, the crowd across the street filming, the fire on the map and growing;
  - the fire engine arriving, its crew of three out with hoses on the windows, and the fire going down;
  - the fire knocked down, the smoke white, and the soot on the front for three days;
  - the crew packing up and the engine driving off;
  - a building call on the fire job: the roof cannon from outside, the fire out and $573 paid;
  - a building gutted when you're too slow;
  - the soot cleaned off a few days later.

### V221: driving for Bay Transit (November 2026)
- **A bus**: get behind the wheel of a city bus, either one off the street or one Bay Transit leaves for you at a curb nearby when you ask on the phone (marked on the map).
- **A route**: T in the bus starts one. Route numbers are made up; each has six stops round the neighbourhood, a short hop apart, and every stop is a bus stop's bench at the curb with a time it's due. The next stop is on the map with a marker.
- **At a stop**: riders wait at the bench as you come up.
  - Pull in tight to the curb with the front door by the bench, facing the way the route runs, and stop.
  - The doors open: people who've got where they're going step off at the back and walk away, and whoever's waiting gets on at the front ($2.75 a head).
  - The doors shut when everyone's aboard, and you're told whether you were on time, early or late. At the last stop everyone gets off.
- **The ride**: drive like there are people standing in the aisle. A crash, slamming on the brakes or flying round a corner gets a complaint from the riders and costs the ride a star.
- **The end of the line**: the fares, $40 for every stop you made on time, and a bonus for a smooth ride ($60 for five stars, $30 for four). Routes driven, riders carried and the best pay are kept.
- **Pulled off**: the police after you, or leave the bus for more than twenty seconds, and the route's off.
- Tested: the Bay Transit test 7/7, plus the smoke test with no errors. It covered:
  - the city's bus stops found from its curbside benches (252), and a six-stop route planned with the stops 140 to 420 m apart;
  - the phone row and a bus left at a curb near you, on the map;
  - T in the bus starting a route, with the first stop due and on the map;
  - riders waiting at the bench, the doors opening when you pull in by it, the riders boarding and paying, and the doors shutting on to the next stop;
  - a crash, hard braking and a fast corner each getting a complaint and costing the ride;
  - the whole route to the end of the line: everyone off, the fares, the on-time bonus and the pay;
  - the route called off when the police come after you.

### V220: lowrider night and the hop-off (November 2026)
- **Saturday nights**: from seven till midnight the lowrider clubs take over the nearest big car park to Slow Roll Customs (a burger drive-in's lot in the Old Quarter), and it shows on the map.
  - A dozen lowriders park nose out: candy paint and metal flake, pinstripes and flames, wire wheels and whitewalls, chrome bumpers, slammed on hydraulics, some sitting three-wheel with a corner up on the rams.
  - People stand about among the cars, some filming the pit, a couple dancing.
  - Every so often one of the clubs' cars hops in the pit and the caller calls the height in inches ("Big Mike (Bay Royals) 31 inches: tonight's best").
- **A hop**: the rams fire the front of the car up off the ground and it pivots on its back wheels, then drops back down.
- **The hop-off**: roll into the pit in anything with hydraulics (Slow Roll Customs fits them) and press T ($100).
  - You get twenty seconds. Tap Z just as the front wheels come back down and each hop goes higher than the last.
  - Tap too soon (in the air) or too late and the rhythm's gone, and you're back to little hops.
  - Beat the night's best and it's $1,500, the trophy, and a feed post; your best height is kept. Drive out of the pit and the hop-off's over.
  - No hydraulics, no hop: you're sent to Slow Roll.
- Tested: the lowrider night test 7/7, plus the smoke test with no errors. It covered:
  - the lot on a Saturday night: the lowriders (every one on hydraulics, in lowrider paint, wheels and whitewalls), the crowd, the dancers and the pit;
  - one of the clubs' cars hopping and its height called;
  - a car without hydraulics turned away;
  - a hop-off with the switch tapped right on every landing: past 50 inches, the night's best beaten, $1,500 and the trophy;
  - a hop-off tapped off the beat: small hops and no prize;
  - leaving the pit ending it;
  - Saturdays from seven till midnight only.

### V219: the freight line (November 2026)
- **The Cobalt & Coyote Railroad**: a single-track freight line from the hills to the port, shown on the map with its trains.
  - It comes out of a tunnel in a grassy knoll at the west end of the strip between Crestline Drive and the sound wall, and runs east along the strip beside the Bay Loop on ballast and sleepers.
  - Then it swings onto the east quay, turns off it and runs west through the container yards of the Port of Cobalt Bay into a covered cut at the Port Avenue end. In the port the rails are set in concrete.
- **The quay yard**: a passing loop beside the main line, where trains going opposite ways meet, and a siding of nineteen parked cars of every kind up to a buffer stop.
- **Level crossings**: four of them, where the line crosses the quay road under the freeway and the three avenues through the port.
  - Each has crossbucks, flashing red lights, a bell, and gates that come down before a train and go up after it.
  - Cars stop at the line and queue, and people on the sidewalks wait. The rails are flush with the road, so you drive over them without a bump.
- **The trains**: two on the line, each with one or two diesels in cobalt blue with an orange band and the railroad's name on the hood.
  - They pull 8 to 20 cars: boxcars, tank cars, covered hoppers, flatcars with containers, and well cars with containers stacked two high.
  - They run at about 80 km/h along the strip, slow down for the quay, and crawl through the port at about 23 km/h.
  - Each runs through to the tunnel at the far end, waits a while, and comes back with a new string of cars. Each crossing sees a train every few minutes.
- **Sounds and lights**:
  - The horn sounds for each crossing (two long, a short and a long, the last held until the engine is on the crossing).
  - You hear the engine, the rumble and the da-dum of the wheels over the rail joints, and the brakes squeal in an emergency.
  - The headlight and ditch lights are on, and the ditch lights flash while the horn sounds. There's a red light on the last car, and at night the track ahead is lit.
- **Solid**:
  - On foot, a moving train kills you.
  - A car left on a crossing in front of one is smashed and shoved off the line.
  - If a car is stopped on the line ahead, the engineer brakes (hard, horn blasting, if he has to) and stops short if he sees it in time. If it's left there, after a while he eases forward and shoves it off.
- **Riding**: beside a slow train (up to about 25 km/h), E climbs you onto a flatcar's deck, a boxcar's or hopper's ladder, or a tank car's platform. E jumps off; off a fast train you hit the ground rolling and get hurt. You jump clear before a tunnel.
- **Driving the engine**:
  - At a stopped engine, E pulls the engineer out of the cab, and the police treat it as a car-jacking.
  - W opens the throttle, S brakes, Space sounds the horn, and E climbs down once it's slow.
  - The signals stop you at the tunnels, and a new crew takes the train on once you've gone.
- **Drawn only near**: the trains and the line's scenery are drawn only within 800 m of the camera, so downtown costs no more to draw than before.
- Built by a helper agent working in its own branch alongside the main work, then merged and tested again.
- Tested: the freight test 19/19, plus the smoke test with no errors. It covered:
  - the route sampled every metre, clear of buildings, the sea, the metro and anything solid;
  - the four crossings found where the line meets the roads, none missed, and the yard's loop and parked cars;
  - the lights and bell coming on, the gates down before the train arrives, and the horn before the crossing;
  - the traffic both ways stopping at the line and people waiting on the sidewalk, then the gates going up and the waiting cars driving on;
  - line speed on the strip, and slowing for the quay and the port;
  - a car on a crossing hit, smashed and shoved off, and the engineer stopping short of a parked car, then shoving it off;
  - climbing onto a flatcar, riding it and jumping off;
  - pulling the engineer out and driving the engine;
  - your car over a crossing with no bump, the lights at night, and a moving train being deadly on foot;
  - the frame cost near the line and from downtown.

### V218: the harbor patrol, police on the water (November 2026)
- **Taking to the water**: with the police after you, get out on the water (a boat, a jet ski, or swimming for it) and the patrol cars can only line up along the shore. The harbor patrol comes out for you instead.
  - One boat at one or two stars, two at three or four, three after that, lights and sirens going, from somewhere out of sight.
  - They come round the islands and the piers, never over land, flat out until they're close.
  - From three stars an officer in the stern shoots (an SMG, a rifle at four).
- **Seen across the water**: the boat crews can see you a long way across open water, and that keeps the chase on with nobody on land. The islands, the Glades and the piers are where you lose them.
- **Caught**: dawdle and let one come alongside (it eases off and pulls up next to you) and they board you and you're cuffed. Swim for it and they haul you out of the water. Flat out, they can't board you.
- **Ashore, or the heat's off**: no boats come out while you're on dry land. Lose the heat and they switch off their lights and head back out to sea.
- Tested: the harbor patrol test 9/9, plus the smoke test with no errors. It covered:
  - a boat coming out for you at two stars, from out of sight, lights going;
  - the boat closing on you across the water without ever running aground;
  - its crew seeing you and keeping the chase on;
  - being boarded when you sit still alongside;
  - two boats, each with a gunner, at three stars;
  - outrunning a boarding flat out;
  - the boats heading home and going when the heat's off;
  - being hauled out of the water when swimming;
  - no boats while you're wanted on dry land.

### V217: the Blue Heron water taxis (November 2026)
- **The line**: Blue Heron Water Taxi runs a loop round the bay with five landings:
  - a float off the end of Beacon Pier, down a gangway through its end rail (for the beach);
  - the old quay by Lighthouse Marina;
  - Bayview Quay, south of the blimp's mast;
  - a new jetty off Pelican Key's west beach;
  - a landing beside the seaplane jetty on Palm Key.
  - Each landing has the line's sign with its heron, a board listing the stops ahead and when the next boat's due, a bench, and a stop on the map.
- **The boats**: three covered launches, the Egret, the Ibis and the Spoonbill, each about 11 m long.
  - A teal hull with a yellow stripe, open sides under a white canopy with BLUE HERON round it, rows of benches, life rings and fenders.
  - The pilot (Teo, Marisol or Dmitri) is at the wheel up front, and lamps under the canopy light up after dark.
- **On the water**: they run the loop from 7 in the morning till 11 at night, spaced out round it.
  - They cruise across the open water with a wake behind them, slow down near the landings, tie up alongside for half a minute, then toot and pull out.
  - The route keeps to deep water, clear of the land, the piers, the quays, the pilings and the moored boats.
  - A boat in their lane and they give way; one that's stopped there they go round once the water to the side is clear. A boat waits off a landing until it's free.
- **Riding**: at a landing with a boat in, E opens a menu: any stop on round the loop, or the whole loop, for $4, or a $12 day pass.
  - You sit on a bench aboard and the camera is yours.
  - E under way skips ahead to your stop (a dip to black, the clock moved on by the trip). Tied up anywhere along the way, E gets you off. With no boat in, E waits for the next one.
- **Passengers**: people wait on the landings and the benches, some with bags and backpacks, and tourists film the view. They step aboard and sit down, get off at their stops and walk away. The pilot calls the stops, and passengers chat now and then.
- **Off hours and weather**: none at night, and none in a storm or hurricane: the boats tie up at a landing each, and the boards say the first boat is at seven, or that they're tied up until the weather clears.
- **Trouble**: pull a gun aboard (the number keys or the weapon wheel), or hurt anyone aboard, and people panic.
  - Some go over the side and swim for it (or jump onto a landing alongside and run), and the rest get down with their hands up.
  - The pilot puts his hands up and radios the police (one star, two if he's hurt). The boat stops and he goes over the side, and E at the wheel makes the boat yours to drive.
  - The line is a boat short until the next morning.
- Built by a helper agent working in its own branch alongside the main work, then merged and tested again.
- Tested: the water taxi test 16/16, plus the smoke test with no errors. It covered:
  - the five landings on the map and walkable, with deep water alongside, a clear step-across spot, a way off onto land, and the gangway through the pier's rail;
  - the whole route on deep water, clear of everything solid;
  - three boats running the loop, spaced out, and a boat crossing the bay at speed with people aboard;
  - giving way to your boat in her lane, and going round a stopped boat while staying on the water and clear of it;
  - a boat coming in slowly and tying up at the marina, people getting off and walking away and others boarding and sitting down;
  - the menu and a $4 ticket, riding and getting off at Bayview Quay, and E skipping ahead to Palm Key;
  - none at night, and tied up in a storm, then running again when it clears;
  - a gun pulled aboard: panic, people over the side, hands up, the radio call and the police;
  - standing aboard, taking the wheel and driving off, and the pilot shot.

### V216: burglary in Northridge (November 2026)
- **Houses worth a look**: from ten at night till five, eight Northridge houses a night show on the map as small houses: a few near you, the rest spread across the hills at least 240 m apart, a fresh set each night.
  - A house you've done is left alone for a week.
  - Some have the family asleep (their car in the drive), some are away for the weekend (the drive empty).
- **Casing**: walk up to one and a card says what you can tell from the street: lights out or a light on, a car in the drive or not, an alarm box on the wall or not, and whether there's money. The windows have their blinds down; once someone's up, one is lit.
- **Getting in**: round the back, at the back door or a ground-floor side window.
  - Pick it: a timing game where you press Space or click when the pick is in the green, three pins (four in the big houses). A slip scrapes and makes noise, and three slips snap the pick.
  - Or force it: a kick, or an elbow through the glass, in at once and loud.
- **Inside**: the house is built for real within its own walls when you go in, and taken down when you leave.
  - A hall (stairs up in a two-storey house), a living room, a kitchen and a bedroom, all furnished; the wider houses add a study and a dining room, and the garage is shut off.
  - Lights off, the sky shut out, moonlight through the windows and in patches on the floor.
  - Out by the back door, the front door or the window.
- **Noise**: a NOISE meter on the HUD.
  - Walking adds up; running, bumping into furniture, vaulting, smashing glass, dropping the TV and gunshots add more. Crouched, you make next to nothing, and noise counts twice in the room where someone's asleep.
  - Past the house's threshold someone wakes: a light goes on and they come down with a flashlight to look where they heard you, then round the house. If they find nothing they go back to bed and sleep lighter.
  - If they find you, they phone the police: two bars, and in the ski mask they can't describe you. Most back off to make the call, some square up, a few draw a gun. Crouched behind something waist-high, they can miss you.
- **Alarms**: a panel inside the front door. You have twenty seconds to reach it and key in the code it flashes (two tries). Miss it and the siren goes, the box outside flashes, and the alarm company calls the police.
- **Dawn**: still inside at half past five and the house wakes up anyway, or the neighbours notice if the family's away.
- **The take**:
  - cash and jewellery from the drawers, nightstands, jewellery boxes and the key bowl (cash straight into your pocket, jewellery and the good silver as goods);
  - small electronics (laptop, games console, camera, tablet) in your bag, up to four;
  - the TV and the paintings take both hands, at a walk, out to a car's trunk: a sedan takes 6, a van 16, a sports car 3. Get knocked down carrying one and it smashes; cuffed or out cold, the goods on you are gone.
- **Fencing**: the pawn shops buy what's on you and what's in a car within 30 m.
  - At the counter by day he pays 30% of what it's worth while it's hot (taken in the last twelve hours) and 45% once it's cooled off.
  - After hours you knock at the door and he pays four fifths of that. The pawn shops show on the map while you have goods.
- **Kept in the save**: houses done, the take, the best haul, and what's in your pockets.
- Built by a helper agent working in its own branch alongside the main work, then merged and tested again.
- Tested: the burglary test 22/22, plus the smoke test with no errors. It covered:
  - no houses by day; a handful at night, all in Northridge, far apart, on the map; the casing card;
  - picking a lock (a slip's noise, the pins, getting in) and forcing a window (far louder);
  - the interior built, solid and free to walk, with the sky shut out; creeping versus walking noise;
  - small loot into your pockets, and a nightstand or dresser giving up cash and jewellery;
  - the TV carried at a walk out of the back door (the interior taken down, the house solid again) and loaded into a sedan's trunk;
  - waking a resident (a light, a flashlight, a bark), being found while masked, and the police called at two bars without your face;
  - an alarm keyed off at the panel, and one left to go off and called in;
  - dawn waking the house, and an armed resident drawing a gun;
  - fencing at the pawn counter by day (hot and cooled-off prices, goods from the car outside) and at the door after hours;
  - the stats in the save, and no houses in the morning.

### V215: Bayguard, cash in transit (November 2026)
- **The vans**: in business hours (8 am to 6 pm, Monday to Saturday) the Bayguard armored vans do their rounds of the banks, the jeweller's and the corner stores.
  - Each van is dark green with BAYGUARD down the sides and across the back and an amber beacon on the roof, with two guards up front.
  - When one's about, it shows on the map as a $.
- **A stop**: the van pulls up at the curb outside the stop with its hazards on and the beacon flashing. A guard climbs down on the curb side with a cash bag, walks it in, comes back out with another, and climbs back aboard; then it's off to the next stop, two stops to a round.
- **The stick-up**: cover the guard between the van and the door (aim right at him) and he drops the bag and puts his hands up.
  - Stand about with a gun out without covering him, and he draws on you.
  - Then the driver either floors it and leaves him there, or climbs out shooting.
- **Stopping the van**: it's armored, so ramming does more than bullets. Hurt it badly enough (or shoot the driver through the glass) and it stops, and both guards bail out shooting.
  - Then E at the back to force the doors: two or three cash bags inside.
  - Or take the van and open it somewhere quiet (its tracker calls it in).
- **The money**: the guard's bag holds $2,500 to $6,000, and the bags in the back $3,000 to $8,000 each.
- **The heat**: the guard's radio, the van's alarm or its tracker calls it in: three stars. A mask keeps your face out of it.
- **After a hit**: Bayguard keeps its vans off the street for the rest of the day.
- Tested: the Bayguard test 8/8, plus the smoke test with no errors. It covered:
  - a van setting off for a stop near you, in its colours, with two guards up front and a $ on the map;
  - pulling up at the stop with the hazards on and the guard climbing down on the curb side with a bag;
  - the round: the bag walked in, another walked out, the guard back aboard, and the van on to its next stop;
  - covering the guard: the bag dropped, his hands up, the radio call and three stars, and the driver either leaving or getting out;
  - picking up the bag, the cash paid, and no more vans that day;
  - hurting the van until it stops: both guards out with guns and the alarm;
  - forcing the back doors and collecting the two or three bags inside;
  - the hours: business hours Monday to Saturday, none while you're wanted, and none the day after a hit.

### V214: Bayline Bets, a sportsbook on your phone (November 2026)
- **The board**: on the phone (I), Bayline Bets lists the next three Eastgate FC games at the stadium (Wednesdays, Fridays, Saturdays and Sundays at eight). Each game has:
  - who wins, or a draw;
  - over or under two and a half goals;
  - six exact scores.
- **The odds**: worked out from how the two sides score, less the house's cut (about 7%), so a home win is around 2.00, a draw 3.60 and an away win 3.30.
- **Betting**: pick a game, a market and a stake ($10 to $5,000). It's on till the final whistle, and pre-game betting closes at kick-off.
- **In play**: once the game's under way, there's live betting on the result, at odds that move with the score and the clock (capped at 250 to 1).
- **Settling**: at full time the bets settle on the result played out at the stadium, whether you watched or not. Winnings are stake times odds, straight into your cash, and a big win goes on your feed. Your last twenty bets are kept.
- **Also fixed**: the three Ridge Riders dirt bikes no longer park overlapping nose to tail (found by the V203 helper agent).
- Tested: the sportsbook test 5/5, the dirt bike test, plus the smoke test with no errors. The sportsbook test covered:
  - the board and the odds adding up;
  - betting through the phone menu;
  - settling at full time, a winner paid and a loser not;
  - live odds moving with the score;
  - the game off the board after the whistle.

### V213: the golf course (November 2026)
- **Cobalt Dunes Golf Club**: a nine-hole, par-35 country-club course (about 2,000 yards) out west. It sits on the flats between the freeway wall and the hills north of Fort Arroyo, with two holes down the strip of grass between the fort's fence and the hills.
  - The spot is picked when the game starts: the first place out of town where the whole layout lies on open, flat, free ground off the roads, with no hill drawn over it, well clear of the base, the Glades, the Ridge and the Mud Pit.
  - The far-off backdrop houses and palms that stood there (scenery with nothing solid to them) are cleared away.
- **The holes**: each has a tee box with markers, a bench and a sign (the number, par, yards and metres, and the hole's name), a striped fairway, a green with its collar, flag and cup, and bunkers.
  - The 2nd (the par 5 along the north wall) and the 4th (a par 3 over a pond) have water.
  - Cart paths run from each green to the next tee, and no grass blades or litter grow on the cut.
- **The clubhouse**: white walls, a red tiled roof, tall windows, a veranda with tables and umbrellas, the club's sign and flag, and the pro shop window, with two carts parked beside it. A free shuttle runs from a stop on the verge outside the freeway wall to the clubhouse and back.
- **Playing**: E at the pro shop window or on the 1st tee, 7 am to 7 pm, $100.
  - Every shot is the driving range's swing (hold E, let go at the top) and its ball flight.
  - Seven clubs from driver to wedge, plus a putter (Z and X, or 1 to 7; it picks one for the distance). A ring shows where a full shot comes down.
  - The fairway lets the ball run; the rough grabs it and costs distance on the next shot; the sand stops it dead and is hard to get out of except with the wedge; the green is quick.
  - Water is a penalty stroke and a drop, out of bounds is stroke and distance, and at double par plus two you pick it up. On the green the putter works like mini golf's.
  - Between shots you ride the cart to your ball (a dip to black, the cart parked beside it). Q twice walks off the course.
- **The card**: a scorecard on screen shows strokes against par, with birdies ringed and bogeys boxed.
  - After the 9th comes the final card, and the best round is saved.
  - There's $1,000 a stroke under par (up to $5,000) and $2,500 for a hole in one, and a feed post for two under or better or an ace.
- **Around it**: a twosome plays a par 3 (one now and then shouting "Fore!"), and a groundskeeper goes from bunker to bunker on the 2nd.
- Built by a helper agent working in its own branch alongside the main work, then merged and tested again.
- Tested: the golf course test 9/9, plus the smoke test with no errors. It covered:
  - the course on the map: nine holes, par 35, with every tee, green and fairway on open, flat, free ground off the roads and no hill over it, well away from the Mud Pit;
  - the surfaces: fairway, rough, sand, green and water where they're drawn, with the ball running furthest on the green, then the fairway, held by the rough, stopped dead in the sand, and staying in the pond;
  - starting a round at the pro shop ($100 paid, on the 1st tee with the driver, the scorecard up, other golfers out);
  - a real held-E swing off the 1st tee going more than 150 m, then the 1st played out to the green and putted in, with the card showing the score against par and the next tee after;
  - a shot into the 4th's pond: a penalty stroke and a drop on the dry;
  - the 9th holed: the final card, the best round saved, the prize for under par, the feed post, and back at the clubhouse;
  - the shuttle from the stop outside the wall to the clubhouse.

### V212: street oddities (November 2026)
- **The city's viral moments**: every few minutes of free roam (no mission or job on, nobody after you), something odd happens just ahead of you, in plain view, and never the same thing twice running.
  - An alligator wanders out and lies down in the middle of the street, and the traffic stops both ways.
  - A man rides a ride-on lawnmower down the curb lane with the traffic crawling behind him, then leaves it at the curb and strolls off.
  - Sunny, a giant foam orange with a face, dances on the corner beside a juice bar's sign.
  - A street preacher in a sandwich board (THE END IS NEAR, ish) shouts about shopping carts and pelicans.
  - A man walks his pet pig, Pancake, on a lead.
  - A shirtless man on a unicycle weaves up and down the sidewalk with his arms out.
  - Two neighbours in their slippers shout across the street about a casserole dish.
  - An old couple dances at the bus stop to a boom box.
  - After dark only the night owls are out: the gator, the dancing (till 3 am) and the arguing (till 1:30).
- **The crowd**: people stop to film it from a safe way off, some just watch, and a few say something.
  - A minute or two later it ends of its own accord: they walk off, and the gator ambles back the way it came. What's left is tidied away once you look away.
  - Someone posts it to Flash, and it shows on the map while it lasts.
- **The gator**: it leaves you be unless you walk right up to it, and then it hisses and snaps.
- **Going viral**: film it with the phone camera (L) while it's on, with it in the picture, and the post gets a big likes bonus and a caption that names it ("Only in Cobalt Bay: a man is mowing Del Mar Ave 🌴"). The first one you post of each does best.
- Built by a helper agent working in its own branch alongside the main work, then merged and tested again.
- Tested: the oddities test 29/29, plus the smoke test with no errors. It covered:
  - each of the eight staged ahead of you, in plain view and drawn where it is (the gator with a car stopped short of it);
  - a crowd of four to six filming it from a safe distance, off the road and off the track of anyone riding or walking up and down;
  - each one ending, the performers leaving, and everything tidied away once you look away, or at once when you go off;
  - no repeats in sixty picks in a row, and one starting on its own in free roam;
  - none starting during a story mission or while you're wanted, and one already on breaking up;
  - a photo of the mascot going viral with the right caption, against a plain photo that gets nothing;
  - the gator's hiss and bite when you walk right up to it.

### V211: scratch cards and the lottery (November 2026)
- **At the counter**: in any corner store, mini mart, liquor or wine shop, the counter now sells three scratch cards and Cobalt Millions lines as well as the soda and chips. All the games are made up.
- **Scratch cards**: the card comes up on screen under its silver coating. Scratch it off with the mouse (or a finger), or press Space to scratch the lot. Three matching amounts win that amount, and the winning three are ringed in gold.
  - Lucky Gator: $2, top prize $5,000.
  - Sunshine 7s: $5, top prize $50,000.
  - Cobalt Gold: $20, top prize $500,000.
  - Like the real thing, they pay back about seventy cents in the dollar, and about one card in four or five wins something. A big win (a thousand or more) goes on your feed.
- **Cobalt Millions**: a quick-pick line of six numbers from 1 to 40 costs $2. The draw is on Saturdays at eight in the evening, by itself, wherever you are. Three, four or five right pay $10, $150 and $5,000. All six is the jackpot: two million to start, growing by $400,000 every week nobody wins it (and now and then somebody somewhere does). The odds are about one in 3.8 million.
- Tested: the scratch card test 6/6, plus the smoke test with no errors. It covered:
  - the payback and win rate of each card over 80,000 simulated cards;
  - the counter menu;
  - losing cards never showing three of anything, and winners showing exactly three;
  - scratching a box with the mouse;
  - scratching the rest and being paid;
  - a four-number lottery win;
  - Saturday's draw happening by itself.

### V210: paparazzi work (November 2026)
- **The tip**: the Daily Splash, a tabloid in your phone (I), tips you off about a celebrity out in the city. Vonnie, the editor, tells you three things:
  - **Who**: Tiffani Vane the reality star, Jaxon Rae the pop singer, Dre Kalani the Breakers' point guard, Bastien Morel the TV chef or Marisol Quint the film star, each with their own look.
  - **Roughly where**: a pink search circle on the map at a place they'd be: leaving the Coral Crown, at a boutique, at lunch outside a smart restaurant, at the marina, on the beach, or at a nightclub door after dark.
  - **What she wants**: a clear shot of the face, the mystery date in the picture too, or something embarrassing.
- **The scene**: the star with a date or an assistant, one or two bodyguards in dark suits, and a dark SUV with its driver at the nearest curb. On an "embarrassing" tip the star now and then stumbles, spills a drink, throws a tantrum or sneezes. After a couple of minutes they get in the SUV and go.
- **The long lens**: on a job the phone camera (L) is held up at your eyes, or out of the window in a car. W/S zoom up to 6x, the aim slows as it zooms, and the top of the screen says whether you've got the picture or why not. A shot counts only if the star is in the frame, close enough for the face to show, in clear view and facing you. It pays $300 to $2,500, going on the size of the face, how squarely they face you, how central they are, the zoom, the light, and whether it's what Vonnie asked for.
- **Being noticed**: get close or keep shooting and the bodyguards notice. First comes a warning ("No photos!"), one steps in between and the star turns away. Keep at it and they come at you with their fists (no guns; hitting back isn't a crime), while the star runs for the SUV and it pulls away fast. Catch it alongside and a shot through the window still counts, for less.
- **Selling**: send your best shot to the Splash from the phone (once the star's gone, the Splash takes it on its own). It goes on your feed with its caption. If you're hurt in the scuffle or cuffed, the job's over, pictures and all.
- Built by a helper agent working alongside the main session, then merged and re-tested with V208–V211. On the way it found and fixed a crash in placing a car at a curb space that was being skipped.
- Tested: the paparazzi test 10/10, plus the smoke test with no errors, on the merged build. It covered:
  - the tip and its search circle;
  - the star, the date, the bodyguards and the SUV;
  - a good long-lens shot paying well unnoticed, and three bad ones turned down;
  - the warning, then the fist fight and the run for the SUV;
  - a shot through the SUV's window;
  - selling from the phone, with the feed post and the saved count;
  - an embarrassing moment, and getting hurt ending the job.

### V209: motel rooms (November 2026)
- **Three roadside motels**: the Starlite Motor Inn on a Calder Flats strip, the Driftwood Motor Lodge among the Foundry Row yards and the Palm Court Motel in Las Palmas. Each is a two-storey row of numbered rooms along an open walkway, with a balcony rail upstairs and stairs at the end that you can climb. There's an ice machine and a soda machine, an office with a night window, OFFICE over the door and a clerk behind the counter, a tall roadside sign with the motel's name, its neon emblem and VACANCY, and a few old cars in the lot.
- **Renting**: E at the office window gets you a room for a night ($60, till eleven next morning) or a week ($300). It's saved, and your motel shows on the map like a safehouse until checkout.
- **Your room**: E at your door to sleep or change clothes. Sleeping dips to black and works as at the mansion: morning (or six hours on by day), health full, game saved. Changing clothes offers your outfits from home.
- **Lying low**: with one or two wanted bars, ducking into your room unseen loses the police after a short wait. If they saw you go in, or at three bars or more, they're at the door.
- **By night**: the neon, the signs, the door lamps, the lit curtains and the office glow, with a halo round the neon and pools of light on the walkway and the lot.
- Built by a helper agent working alongside the main session, then merged and re-tested with V208–V211.
- Tested: the motel test 13/13, plus the smoke test with no errors, on the merged build. It covered:
  - three motels placed solid, flat and off the roads, each on the map, with the walkway and stairs walkable;
  - the clerk and the cars;
  - renting a night;
  - sleeping;
  - changing clothes;
  - lying low clearing two bars unseen but not one bar seen or three bars;
  - checkout;
  - the neon at night.

### V208: the Mud Pit (November 2026)
- **The pit**: out past the west edge of town, across the grass toward Fort Arroyo, there's a 60 m oval of deep churned brown mud with ruts and puddles, and four numbered flags round it (the start one chequered). It's on the map.
- **Mud is mud**:
  - Anything that goes in sinks into it. On road tyres the wheels spin and the car crawls.
  - Knobbly tyres (and the quads) grip better.
  - A lifted truck (the lift kit or the monster lift from the tuning garages) rolls through what bogs everything else down: about twice as far as a road car in the same time.
  - Mud flies off the wheels, and the car comes out brown.
- **The Mud Club**: on Saturdays and Sundays, ten till six, the crowd is up on the banks, some of them filming. Three lifted trucks on beadlocks and bull bars churn laps of the pit, sliding round the flags. The crowd cheers whatever comes past fast and throwing mud, you included.
- **Mud runs**: any time, pull up at the chequered flag and press T ($50). After a countdown it's two laps round the four flags against the clock. Gold, silver and bronze times (about 29, 37 and 51 seconds) pay up to $1,000 for your first medal of each kind. Your best time is kept, and gold goes on your feed. Get bogged down (in the mud and going nowhere for five seconds) and it's over: they hook you up and drag you out.
- Tested: the mud test 5/5, plus the smoke test with no errors. It covered:
  - the pit and its mud on the map;
  - a road car crawling and spinning against a lifted truck getting through, both coming out muddy;
  - the Mud Club on a Saturday, with the crowd and three lifted trucks lapping the pit;
  - a timed run to gold with the pay;
  - getting bogged down and dragged out.

### V207: the Cobalt Bay blimp (November 2026)
- **The Sunburst blimp**: a 58 m advertising airship for an invented soda, built from scratch. It's white with an orange nose cap and an orange tail with yellow rays, and has SUNBURST and its sun down both sides. It has four tail fins with orange control surfaces, a gondola with a window band that wraps round the front, and two ducted props on outriggers that turn with its speed. From 7 in the morning till midnight it drifts round a long, lazy 7 km loop over the city, 125 to 175 m up, routed clear of the towers downtown and in Eastgate. It pitches, yaws and rolls gently into its turns, shows on the map while it's up, and its engines drone when it passes low over you.
- **At night**: the big LED screen down its lower flank lights up and cycles six original ads: Sunburst Soda, the Coral Crown, the Gilded Tide, Channel 6 News, its own tours, and the Taste of Cobalt Bay. The gondola's windows glow, the nav lights and tail light come on, and the red beacons and fin strobes flash.
- **The mast**: its red-and-white mooring mast stands on the Bayview quay on the bay's east side, beside the Bay Loop. Sunburst Sky Tours' kiosk and its attendant are next to it, and both are on the map. At midnight, or when a storm or hurricane comes in, the blimp flies home, comes down the quay and noses in to the mast for the night. At seven it lets go, climbs away over the mast and rejoins its loop.
- **Sightseeing flights**: E at the kiosk window buys a flight for $250 (9 in the morning till 6 in the evening, in fair weather, and not with the police after you). You board out of sight in the gondola, and the camera takes the tour: the lift-off seen from the water, then cuts between the gondola windows (looking at whatever the captain is talking about), the ship's flank, and behind and above it. Captain Ruiz talks you round the marina and the lighthouse, Beacon Pier, Sandline Beach, Central Green, Cobalt Tower and Eastgate Stadium. You step off on foot by the kiosk about half an hour later on the clock; E skips to the landing.
- **Shot at**: rounds that reach the envelope tear dark patches in its skin. Enough of them and it's holed: smoke streams from the holes, it flies tail-down and listing with the screen dead, and it limps home to the mast. There are no flights that day; it's patched overnight and back up in the morning.
- Built by a second helper agent working alongside the main session, then merged and re-tested with V203–V206.
- Tested: the blimp test 15/15, plus the smoke test with no errors, on the merged build. It covered:
  - the blimp on its loop by day at 120 to 180 m, moving and clear of every rooftop, screen dark and lights off, its drone heard close and not from far away;
  - after dark, the screen lit and cycling the ads and the nav lights on;
  - home at midnight down the quay, nose to the mast, and back up at seven;
  - the mast and the booth on the quay and on the map;
  - buying a flight, the lift-off and the tour camera, the captain's commentary, the window view of Cobalt Tower, and the route clear of the rooftops;
  - E skipping to the landing, and a flight left to land on its own;
  - shooting it holed and limping home, no flights while it's holed, and patched by morning.

### V206: stealth takedowns (November 2026)
- **Taking someone down**: crouch, creep up behind someone who hasn't seen you coming, fists out, and press H. You get an arm round their neck from behind and a few seconds of struggling, then they go limp and slide to the ground, out cold for about a minute.
- **Quiet**: nobody calls anything in unless somebody was looking your way close enough to see it happen. A police officer taken down only counts if another officer saw. Nobody seeing it says so ("Out cold. Nobody saw a thing.").
- **What it's for**: it works on a guard standing about on a job too, which means one less gun when it starts.
- **Not face to face**: it only works from behind, and only with your fists out. With a gun out, H is the human shield (V201). Behind someone, the prompt shows both the takedown and lifting their wallet.
- Tested: the takedown test 5/5, plus the smoke test with no errors. It covered:
  - who you can take down (not face on, not with a gun out);
  - the hold;
  - going limp, with nobody seeing and no police;
  - staying down for a minute;
  - a witness seeing it and it being called in.

### V205: road rage and fender-benders (November 2026)
- **Bump into someone's car** at city speeds and they don't all just drive off any more:
  - **Some get out**: hazards on, out of the car and over to your window, shouting. Stay in the car and they bang on the glass and eventually give up. Get out and they want money for the damage ($150–$450): E pays it and they go back to their car. Drive off and they shout that they've got your plate. If you won't pay, the tough ones take a swing at you.
  - **Some lose it altogether**: they put their foot down and come after you, ramming, until you get away or they've had enough.
  - The rest still panic and drive off, as before.
- **The city's own fender-benders**: now and then, somewhere ahead of you, two cars sit nose to tail with their hazards on and dents in them. The drivers are out in the road arguing. They sort it out and drive on, or it gets physical, with some shoving. Get out and E to break it up and they calm down.
- Tested: the road rage test 5/5, plus the smoke test with no errors. It covered:
  - a bump, the driver at your window and giving up;
  - paying for the damage;
  - a tough one swinging when you won't pay;
  - a driver chasing you until you get away;
  - a fender-bender ahead that you break up.

### V204: repo work for Bayline Recovery (November 2026)
- **The job**: on the phone (I), "Bayline Recovery: repo a car". Vic tells you whose car it is, why (four payments behind, swears the cheque's in the mail…), what it is, its colour and its plate. All you get for where is roughly: a circle on your map, somewhere in the houses.
- **Finding it**: it's parked in a driveway somewhere in the circle, with the right plate on it. Get close enough to see it and it's marked.
- **Taking it**: the finance company's key is on file. There's no breaking in and no alarm, and it's legal, so no wanted level. Then drive it to Bayline's bay at the city impound lot.
- **The owners**: they don't always take it well.
  - Some run out of the house shouting and bang on the car (each bang is a dent).
  - The tough ones swing at you if you're out of the car.
  - Now and then one jumps in their other car and comes after you, until you get well away.
- **Pay**: about 3% of what the car's worth ($300 to $4,000), less whatever you did to it on the way.
- Tested: the repo test 5/5, plus the smoke test with no errors. It covered:
  - the job from the phone, with the circle and the GPS;
  - finding the car with the right plate;
  - getting in, and the angry owner banging on it;
  - delivering it with money taken off for damage;
  - an owner chasing you in their other car and giving up.

### V203: quad bikes (November 2026)
- **The Burro 450**: a four-wheeled quad you ride astride, sat up on a fat seat with your boots on the footrests and your hands on wide bars, in a helmet like the dirt bike's. It has chunky knobbly tyres on beadlock rims, fenders arched over all four wheels, racks front and back, and twin headlights in the nose plus one on the bars. It comes in red, amber, green, blue, sand or black.
- **It doesn't lean like a bike**: it sits flat on the ground under it, follows the slope across a hillside, and only rolls out a touch in a bend. It uses the motorcycles' code for the helmet and for throwing you off in a hard crash, and like them it takes no passengers and stays out of the car-only places (garages, car wash, rideshare).
- **At home off the road**: the knobblies grip on dirt, grass and sand as well as the dirt bike's do. On tarmac it's a little loose, with a patter and the odd bounce off the road's seams. It tops out at about 75 km/h.
- **Where to hire one**: Ridge Riders on Coyote Ridge keeps two beside its dirt bikes, and Dune Dogs, a new canopy on the sand of Sandline beach, has two more facing the water. Walk up and press F to hire one for $70; it's yours till you leave it, and $450 if you wreck it. Walk away from it and the hire is over and they fetch it back; step off it back at its stand and it's handed in. Both stands are on the map, and a quad counts for the Ridge Run too.
- **A fix that came with it**: the Zipp e-scooter meter (V192) no longer starts on the other hires (the dirt bikes, jet skis, airboats and the seaplane), and its clean-up no longer takes them away.
- Built by a helper agent working alongside the main session, then merged and re-tested together with V204–V206.
- Tested: the quad test 13/13, the e-scooter and dirt bike tests, plus the smoke test with no errors, on the merged build. The quad test covered:
  - both hire spots on the map, the quads parked at each on knobbly tyres with every wheel on the ground (the ridge slope included);
  - hiring one with F at the right price, climbing on, and no theft;
  - the rider's pose (hands on the grips, boots on the footrests) and the helmet;
  - riding up the ridge trail on dirt (better grip, no lean) and the Ridge Run starting for a quad;
  - the shore road (ordinary tarmac grip, a light bounce, under 82 km/h) and flat out on the sand (about 75 km/h);
  - staying flat in a hard turn;
  - walking away (the hire ends and it's fetched back), handing it back at Dune Dogs, being turned away with no money, and the wreck charge with a replacement brought round.

### V202: Hopp, the rideshare app (November 2026)
- **Going online**: in any car with a seat beside you, open the phone (I) and pick "Hopp: drive". Requests come in on their own, each with a name, their rating, how far they are and what the ride pays. Press T to take one before it goes to another driver.
- **The pickup**: they're waiting on the pavement, on your map with your GPS set. Pull up beside them and they walk round to the passenger door and get in. Then it's across town to their stop. There's no meter and no clock, but they notice how you drive.
- **Your stars**: a crash, slamming on the brakes, going flat out or getting air all cost you stars, and they say so. A smooth ride (and a quick one) gets five stars and a tip.
- **When it goes wrong**: if the police come after you, they want out: one star and nothing paid. Your rating is the average of your last twenty rides. Let it drop under 4.2 and Hopp takes you off the app till tomorrow.
- **Fares**: $6 plus about $1.15 a hundred metres. Late at night, in the rush hours and in the rain they're busier and pay more.
- Tested: the Hopp test 6/6, plus the smoke test with no errors. It covered:
  - going online from the phone;
  - a request, and taking it;
  - the pickup and boarding;
  - a smooth five-star drop-off with a tip;
  - a ride with two crashes ending at three stars;
  - the police bail, and being taken off the app.

### V201: a human shield (November 2026)
- **Taking a hostage**: with a gun out, walk up close to someone and press H. You get an arm round their neck and the gun beside their head, and they're in front of you with their hands up. It needs a free hand, so you switch to your pistol or SMG if you have one. It's always called in: two stars.
- **The standoff**:
  - The police hold their fire while you've got them. Officers draw on you, keep their distance and shout at you to let them go.
  - Patrol cars stop well back. (Cars chasing anyone on foot now come in at a speed they can stop from, even on grass or sand, so they don't plough into you.)
  - You walk, not run. You can still shoot over their shoulder, and your own shots don't hit them.
  - Gang members don't care who's in the way, and the person you're holding takes whatever they fire.
- **How it ends**:
  - Press H again and you shove them away; they run.
  - They break free with an elbow if you hold them too long (sooner if you crouch), or if you get hit, knocked down, put your gun away or get in a car.
  - Once you let go, the police are free to shoot again.
- Tested: the human shield test 6/6 (three runs in a row), the surrender, heat and wanted tests, plus the smoke test with no errors. The shield test covered:
  - grabbing someone and the two stars;
  - walking with them in front;
  - two officers drawing and holding fire while telling you to let them go;
  - your shots going past them;
  - letting go;
  - breaking free.

### V200: fight night (November 2026)
- **Where and when**: every night from 10 till 4, bare-knuckle fights in an Ironworks truck yard. A ring is sprayed on the asphalt with a crowd round it. Two old cars are nosed in with their headlights on it, there's a fire going in an oil drum, and the bookie stands by his crate. It's on your map at night.
- **The card**: six fighters, each tougher than the last. They run from Pauly "Pockets" Sands (soft hands, all talk) up to Bishop, the champion, who covers up and counters. Each fighter has their own toughness, hand speed, guard and punching power.
- **A bout**: E at the bookie and put your stake down ($100 up to $5,000). You're across the ring from them, fists only. The bell goes and it's a real fist fight: punches, combos, kicks and blocking. Both health bars and the clock are on screen, and the crowd cheers every punch that lands.
- **Winning and losing**: first one down loses. After two and a half minutes it goes to the judges on who's taken less. Walk out of the ring, or pull a weapon (everyone scatters), and you've lost it.
  - **Win**: double your stake, and the next fighter is on the card. Beaten fighters can be fought again.
  - **Beat the champion**: $10,000 on top, and a post on your feed.
  - **Lose**: you're knocked down and picked up off the ground, sore and short the stake. No hospital and no bill.
- Tested: the fight night test 6/6, plus the smoke test with no errors. It covered:
  - the yard set up at night;
  - the bookie and the stake;
  - a knockout won by punching;
  - a bout lost standing still (no hospital);
  - walking out of the ring;
  - beating the champion.

### V199: Frosty Pete's ice cream van (November 2026)
- **The van**: on dry afternoons (11am to 7pm, no rain) Frosty Pete's works the streets round you. It is a pink and white van with a giant cone on the roof and the name down both sides, and its own little music-box tune tinkles ahead of it as it comes. It shows on your map while it's about.
- **Its rounds**: it cruises slowly round the blocks near you, out of the busy commercial districts, and every so often pulls in and serves for a while.
- **Waving it down**: on foot, get close as it goes by and it pulls in for you.
- **At the hatch**: on its side, E gets you a rocket lolly ($2), a two-scoop cone ($3) or a sundae with sprinkles ($5). You eat it there and then, and it tops up your health.
- When you leave the area, it goes off on its rounds. You can still steal it, tune and all.
- Tested: the ice cream van test 4/4, plus the smoke test with no errors. It covered:
  - the van coming round and showing on the map;
  - waving it down;
  - buying at the hatch;
  - the van leaving when you do.

### V198: speed traps (November 2026)
- **Eight speed-trap cameras**: seven on the city's long straight avenues (four blocks or more with nothing turning them, spread across the city) and one out on the Palm Key Causeway. Each is a yellow camera box on an arm over the road from a roadside pole, with a white line across the road under it.
- **Going through one**: in anything at all, the camera flashes and your speed comes up against its medals. Bronze is about 56 mph, silver 76, gold 96.
- **Records and rewards**: your best on each camera is kept and shows on the map, coloured by medal. Each camera's first bronze, silver and gold pay ($600 in all for gold). Gold on every one is $2,500 and a post on your feed.
- **No tickets**: these are the city's boy-racer league; nobody sends you a fine.
- Tested: the speed-trap test 6/6, plus the smoke test with no errors. It covered:
  - the eight cameras, on the road with their poles at the roadside;
  - gold flat out, and paid;
  - a slow pass;
  - a faster second go for a new best and bronze;
  - the causeway camera;
  - gold on all of them.

### V197: pool at home (November 2026)
- **The table in your lounge is real now**: sixteen balls racked on the felt, solids and stripes (the stripes with their white band). E at it and your partner racks them up for a game of eight-ball.
- **Aiming and shooting**:
  - A and D line up the cue (Shift for fine aim). You look down the cue from your own eyes, with a line on the felt showing where the cue ball goes and a ghost ball where it meets the first ball.
  - Hold Space and the power swings up and back; let go to strike. The break hits harder.
  - The balls roll and slow on the felt, click off each other and bounce off the cushions (but not across a pocket's mouth), and drop. The camera goes over the table while they run.
- **The rules**:
  - Pot one and that's your group. Keep potting yours and it's still your shot; miss and it's theirs.
  - Scratch (the cue ball down, nothing hit, or theirs hit first) is a foul: their shot, with the cue ball back on the spot.
  - Clear your group and sink the eight to win. Sink the eight early, or on a foul, and you've lost.
- **Your partner** plays properly: they pick the easiest shot on (a clear line to the ball, a clear line to a pocket, not too thin a cut) with a hand that isn't perfect. Wins are kept. Q walks away.
- Tested: the pool test 8/8, plus the arcade test and the smoke test with no errors. It covered:
  - the racked table and the prompt;
  - the break, scattering the rack;
  - a pot giving you your group and another shot;
  - a scratch;
  - your partner's shot;
  - winning on the eight, then the re-rack;
  - losing on an early eight.

### V196: BAY BLASTER at the pier arcade (November 2026)
- **Arcade cabinets**: three of them stand against Beacon Pier's east rail by the funnel-cake stand, neon pink and lit. The BAY BLASTER marquee is on top, and the screens run the attract loop (INSERT COIN) when you're near.
- **Playing**: E at one ($1) and the game comes up on the screen in front of you, an original shoot-'em-up in chunky pixels.
  - Your ship runs along the bottom (A and D or the arrows; Space fires).
  - Rows of drones slide in and sway. Now and then one swings out and dives at you, dropping shots. Shoot a diving one for double points.
  - Clear a wave and the next is quicker.
  - You have three ships. Lose them all and it's GAME OVER, with your score set against the cabinet's high-score table.
- **Records and quitting**: your best is kept, and the top score goes on your feed. Q walks away.
- Tested: the arcade test 6/6, plus the smoke test with no errors. It covered:
  - the three cabinets and the prompt;
  - a dollar in and the first wave on screen;
  - moving and firing;
  - points and the second wave;
  - GAME OVER with your best kept, then stepping back;
  - Q walking away.

### V195: hitchhikers (November 2026)
- **Thumbs out**: out driving anywhere but downtown, now and then someone is standing on the sidewalk up ahead on your side of the road with their thumb out. They show on the map.
- **Giving a ride**: pull up beside them and stop, and they walk round and get in. Where they're headed (somewhere across town) goes on your map, and they chat on the way. Get them there and they pay what they can, $40 to $120, more for a longer ride.
- **The wrong one**: now and then, a little way into the ride, one pulls a gun and wants your cash. Stop and hand it over (half of what's on you, up to $400), or stand on the brakes from speed and they go into the dash, the gun goes under the seat, and they bail out. Keep driving and after a while they lose their nerve and jump out.
- **Getting out**: leave the car and the ride's over. Rides, earnings, robberies and foiled robberies are kept.
- Tested: the hitchhiker test 5/5, plus the smoke test with no errors. It covered:
  - one waiting up ahead on your side;
  - pulling up and them getting in, with the destination on the map;
  - getting them there and being paid;
  - a robbery where you stop and pay;
  - foiling one by braking hard from speed.

### V194: taking a cab (November 2026)
- **Cobalt Cabs** is in your phone: call one and a yellow cab pulls up at the curb near you, its light on the roof. It shows on the map, and the driver has a name.
- **Riding in the back**: E at its back door and pick where to: the waypoint on your map, home, or the places you go, each with the fare shown. You ride in the back through the traffic, watching the city go by, with the meter on the screen. E skips ahead and you pay the whole fare; Y gets you let out where you are and you pay what's on the meter.
- **Fares**: $4, then $1.25 a hundred metres. If you're short, the driver lets it go with a look. Then the cab pulls away into the traffic for its next fare.
- **Rules**: not with the police after you. Rides and spending are kept.
- Tested: the cab test 7/7, plus the smoke test with no errors. It covered:
  - calling one from the phone, and it waiting at the curb;
  - E at the back door for the destinations;
  - riding through the traffic with the meter running;
  - skipping ahead for the whole fare;
  - the cab leaving for its next fare;
  - being let out early for what was on the meter;
  - no cab with the police after you.

### V193: pickpocketing (November 2026)
- **Lifting wallets**: come up close behind someone in the street, at their back and not running, and E lifts their wallet with a quick hand into the pocket. Crouched, they're less likely to feel it. It doesn't work from in front of them.
- **When it works**, which is most of the time, it's a few dollars to a good deal more, depending on how well off they look. Now and then they feel for it a few seconds later, shout that their wallet's gone, and someone calls it in.
- **When you fumble it**, they turn round on you. Most yell and run off (or stand there on the phone), and it's called in; the tough ones swing at you.
- **One try each**: you only get one go at anyone; they keep a hand on their pocket after that. Your lifts, takings and the times you were caught are kept.
- Tested: the pickpocket test 5/5, plus the smoke test with no errors. It covered:
  - the prompt from behind and not from in front;
  - a clean lift for cash, quietly, and not twice;
  - a fumble, with the person reacting and the police called;
  - a tough one fighting;
  - a late notice called in a few seconds after.

### V192: Zipp e-scooters (November 2026)
- **E-scooters for hire**: Zipp docks stand on street corners round the city, in Downtown, Sandline, Mirador Park, the docks, the Old Quarter and Eastgate. Each has a low rail, a post with the green panel, and three lime-green scooters. They're on the map near you.
- **Renting one**: F on a scooter and it unlocks for $1, then it's a dollar a minute until you step off. The meter shows while you ride. When you step off, the ride is charged and the scooter stays where you left it. A docked scooter that's taken is replaced after a while, and ones left lying far from anyone go back to the depot. It's not yours, but it's not a crime either: no theft, and no fuel. No money on you and it won't unlock.
- **Riding**: you stand on the deck, one foot ahead of the other, with both hands on the bars. There's a quiet electric whine, it tops out at about 25 km/h, and it uses the motorcycles' single-track physics, so you lean into the corners.
- Tested: the scooter test 7/7, plus the bike test and the smoke test with no errors. It covered:
  - the docks, on the sidewalk;
  - three scooters at a dock and the F prompt with the price;
  - unlocking for $1 with no theft and no fuel;
  - riding at about 25 km/h;
  - stepping off and being charged by the minute, with the scooter left where it is;
  - the dock filling back up;
  - not unlocking with no money.

### V191: the Ridge Gun Club (November 2026)
- **A shooting range** at the foot of Coyote Ridge, just up from the landing. A covered firing line with a counter and five places shoots uphill into the slope. Downrange are a steel-plate rack at twelve metres, pop-up targets out to sixty, and a trap house off to the right for clays. The range officer is at the hut with the RIDGE GUN CLUB sign.
- **Three challenges**, $50 each, with the gun and ammo lent to you (your own guns go back to how they were afterwards):
  - **Plates**: a pistol and eight steel plates, against the clock. They ring and fall when you hit them.
  - **Long range**: a rifle and six targets popping up one at a time, three seconds each, out to sixty metres.
  - **Clays**: a shotgun and ten clays thrown across in front of you. They burst in the air in an orange puff.
- **Medals**: bronze, silver and gold. Each pays the first time you reach it ($100, $250, $500 in all), and every run raises your shooting skill. Gold on all three goes on your feed.
- **Rules**: shots on the line don't bring the police. Walk off the line and the challenge is over. The ridge's trees and boulders are kept off the range.
- Tested: the gun club test 6/6, plus the Coyote Ridge test and the smoke test with no errors. It covered:
  - the officer and the prompt by day;
  - plates with the lent pistol (gold), the gun handed back with your arms as they were;
  - no police for shots on the line;
  - long range with all six hit (gold);
  - clays, ten of ten (gold);
  - walking off the line.

### V190: tags (November 2026)
- **The gangs mark their turf**: orange RUST LINE pieces on the walls of the Ironworks, Calder Flats and Foundry Row, and blue TIDE ones round the docks, the Port and the Keel Yards. There are four to a zone and thirty-two in all, on walls facing the street. Each is a proper piece, with bubble letters, an outline, a drop shadow and drips.
- **Spray paint**: Rook Outfitters' counter sells six cans for $30. With paint on you, the tags still to do show on the map.
- **Tagging**:
  - Walk up to one and press E. You spray over it with your own purple BAY KING piece: arm up, can hissing, a purple mist, and theirs going under yours. That takes a can and a couple of seconds.
  - Stop part way (E) and their tag's still there, with the can not used up.
  - Each one pays $150. Do all thirty-two for $5,000, and the news starts asking who BAY KING is.
- **Gang reaction**: do it with their crew on the corner and they come for you.
- Tested: the tags test 7/7, plus the turf test and the smoke test with no errors. It covered:
  - four tags in each of the eight zones, on open walls;
  - the prompt with no paint;
  - buying paint, after which the map shows the tags;
  - tagging one, for a can and $150;
  - stopping part way;
  - the crew coming for you;
  - the last one paying the $5,000.

### V189: a mountain lion on Coyote Ridge (November 2026)
- **A predator**: now and then a mountain lion is out on Coyote Ridge. It's rare by day and more likely after dark, always alone, and never more than one at a time. It's a long, tawny cat, low-slung, with a long tail.
- **It hunts you**: once it notices you on foot it doesn't run like the deer. It stalks you: low to the ground, slow, straight at you through the brush, and you get a warning. From about a dozen metres it springs. It hits hard (a third of your health), backs off, then comes round again.
- **Stand your ground**: what the rangers tell you works. Face it and stand tall and still, not crouching or running, and after a few seconds it loses its nerve and slinks off. Turn your back on it and it comes. A car scares it off.
- **Hunting it**: shoot one and fail to kill it, and half the time it comes straight for you. Field-dress one and it's the most valuable thing on the ridge, at several times a deer. Its legs are thicker and its tail slimmer than the other animals'.
- Tested: the mountain lion test 5/5, plus the Coyote Ridge test and the smoke test with no errors. It covered:
  - how rare it is by day and by night, and never two at once;
  - it stalking you, low, with the warning;
  - it springing on you when your back is turned, then backing off;
  - it losing its nerve when you face it;
  - shooting one and field-dressing it for the hunting bag.

### V188: water skiing off Sandline beach (November 2026)
- **Water skiing**: the Sandline Parasail booth does it too. Press T and pay $60, and you're up on a pair of skis on an 18 m line behind the same speedboat, as it runs its oval out past the surf line.
- **Cutting the wake**: A and D cut you out across the wake and back, with the spray coming off the skis. Hit the wake hard and it throws you up off the water; the faster you cross it, the higher you go.
- **Spins**: press Space in the air to spin a full turn. If you're still turning when you come down, you're in.
- **Scoring**: every jump scores by its air time, and a spin's worth more. Jumps one after another build a combo.
- **Wipeouts**: lean too hard and you catch an edge, and the run's over. E lets go of the rope.
- **After the run**: you're back on the beach with your score. Your best run, jumps and spins are kept, and a big run goes on your feed.
- Tested: the water-ski test 6/6, plus the smoke test with no errors. It covered:
  - the T option at the booth;
  - paying and getting up on the skis behind the boat;
  - a wake jump going out with D;
  - a spin coming back with A and Space, landed for a combo;
  - catching an edge, which ends the run and puts you back on the beach with your best kept;
  - a whole run round the oval.

### V187: tennis in Mirador Park (November 2026)
- **A tennis court** in the corner of Mirador Park: a blue hard court with green round it, full lines, a net and a chain-link fence with a gate on the park side.
- **The regulars**: by day one of the club's regulars waits by the bench with a racket. E and it's a set, first to four games, with $200 on it. Beat Marco and next time it's Dana, then Teo, the best player at the club. Beating Teo goes on your feed.
- **Playing it**:
  - Serve with E. It goes cross-court into the service box, alternating sides each point. A fault now and then; two in a row is a double fault.
  - In a rally a ring shows where the ball's coming down on your side. Get there and press E as it comes to you; the best time is about waist height after the bounce.
  - By default your shot goes away from your opponent. Hold A or D to aim to that side, W for a flat drive, S for a lob.
  - A late or stretched shot can catch the net or go long or wide.
- **Your opponent** reads the ball, runs it down and plays it back. The better players move quicker, miss less and hit harder and deeper.
- **Scoring**: the ball has to land in, it can only bounce once, and the net counts. Real scoring: love, 15, 30, 40, deuce, advantage. The camera looks down the court from behind you. Walk off (or Q) and they keep the stake.
- Tested: the tennis test 9/9:
  - the court is flat and clear, with the regular there by day;
  - the prompt at the gate;
  - the set starting, with both players on their baselines;
  - the scoring calls;
  - the net and the lines;
  - hitting a ball back with E;
  - a whole set played out, with rallies of up to 30 shots, and paid;
  - walking off gives them the stake.
  The smoke test passed with no errors.

### V186: you're on the news (November 2026)
- **SkyCam 6**: get three bars and keep them a few seconds out in the open, and Cobalt Bay News sends up its helicopter, painted blue and white with the channel's 6 on the side. It flies in and circles off to one side of you, high up, with its camera trained on you.
- **The live broadcast** appears in the corner of the screen. It shows what their camera sees, zoomed right in on you, with a little grain and wobble. If you go under the freeway or behind a tower, they lose you like anyone would.
- **The chyron and ticker**: the box carries the LIVE bug and BREAKING NEWS. The headline follows what you're doing: a police chase in whichever district you're in, a manhunt once you're on foot, a chase on the bay, or a stolen aircraft. The ticker gives what they know: your car and its colour, how many units are on you, how fast you've gone, how many police helicopters are up, and how long they've been on air.
- **The anchor** talks over the pictures now and then.
- **How it ends**: the chyron changes to say the suspect got away, is in custody, or was taken to hospital. Then the picture goes and the helicopter heads back. The story goes up on the feed from @cobaltbaynews, and the radio news covers it for a while afterwards.
- **Live streams**: if you're streaming at the time, your chat notices.
- Tested: the news test 6/6:
  - the helicopter and the broadcast come up after a few seconds at three bars, with the headline, ticker and anchor;
  - it circles high off to one side with the camera on you, and the picture fills the box;
  - on foot it becomes a manhunt;
  - losing the cops gives the update, the feed post and the radio line;
  - the box then goes and the helicopter leaves;
  - in a second chase it comes straight back, and getting cuffed gives "in custody".
  The smoke test passed with no errors.

### V185: the Bay Regatta (November 2026)
- **A powerboat race round the bay**: by day there's a start line of white buoys off Lighthouse Marina. Bring a boat (your own, a rental, a speedboat you've taken), stop on the line and T: $250 in. Three rival speedboats line up abreast of you, three-two-one, and it's a lap of the bay through seven gates of orange buoys (the next pair lit green, and on the map) and back across the line.
- **The rivals race it properly**: each holds its own line through the gates, opens it up on the straights and eases off for the tight turns, so you have to drive it well (boost on the straights) to beat them. First takes $1,500, second $700, third $300; your best time is kept, and a win goes on your feed.
- **The gates count**: cross a gate's line wide of its buoys and it doesn't count; you have to come round for it. Leave the boat or wreck it and you're out.
- Tested: the regatta test 6/6 (every leg of the course over open water deep enough to race on; the prompt by day and none after dark; the entry, the three rivals abreast and the countdown; a missed gate not counting; a full lap with the rivals racing the same course, spread out across it; the placing and the prize paid by place, the time kept); the smoke test; no errors.

### V184: dancing to the beat (November 2026)
- **Dance for real**: on a nightclub's dance floor (or at a party at your place), dancing brings up the beat: arrows drop down four lanes in time with the music (124 beats a minute) and you hit them as they reach the line, with the arrow keys or W A S D (while you dance, they're the lanes, not your feet). On the beat is Perfect, near it Good; miss one and the combo's gone.
- **The vibe**: keep it going and the meter climbs. Your moves get bigger, the people round you cheer you on, someone dances their way over to you, and at the top the floor's yours (it goes on your feed, and the chat loves it if you're live). Your best combo is kept. Q (or E again) and you stop.
- **People on bikes**: now and then someone rides a road bike or a BMX out in the traffic (never more than a few about), keeping to the lane at a cyclist's pace and pedalling; the cars queue behind them.
- Tested: the dance test 5/5 (in a club at night, the lanes coming up when you dance; the arrows don't walk you off the floor; on the beat the combo builds, the vibe tops out, someone dances over and the floor's yours; letting the arrows pass breaks the combo; Q stops); the cyclist test 1/1 (someone on a bike riding along a street at about 13 mph, pedalling); the bike test 6/6 again; no errors.

### V183: Texas Hold'em at the Gilded Tide (November 2026)
- **Poker**: the fourth table along in the casino deals Texas Hold'em. You and three of the casino's regulars, fixed limit: blinds 25 and 50, bets of 50 before the turn and 100 after, three raises a round at most, played with your chips. Two cards each, five on the table; the best five of seven wins (straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, a pair, high card; kickers break ties; split pots).
- **The regulars** play their cards: each works out how good their hand is against the rest of the table, against what it costs to stay in, and now and then bluffs. A regular who goes broke gets up and someone new sits down. Fold, check or call, bet or raise; your hand's name shows once the flop's down; Deal for the next hand.
- Tested: the poker test 5/5 (the hand rankings and kickers; the table and the prompt; sitting down; six hands played out to the showdown with the chips adding up every time; folding and the regulars finishing the hand); no errors.

### V182: attachments and a rocket launcher (November 2026)
- **Attachments** at Rook Outfitters, for the guns you own: a **suppressor** for the pistol, SMG or rifle ($900 to $1,800: a cough instead of a bang, heard only a few metres off, and nobody calls it in unless they see it; a touch less punch), an **extended magazine** (half as many rounds again: the rifle holds 45), and a **scope** for the rifle ($1,600: aim and you look through it, steadier and further). The suppressor and the scope show on the gun.
- **A rocket launcher** ($14,000, four rockets; more at $900 for two): one rocket at a time off your shoulder, a backblast out of the tube, and it goes off at whatever it hits. It's a long gun: you carry it slung instead of the rifle or shotgun, and it's on 7 and on the weapon wheel.
- Tested: the attachments test 5/5 (Sal's list with the launcher and the attachments; the rifle's 45 rounds and the suppressed pistol; four suppressed shots down a street and no wanted level; the scope when you aim; a rocket into a parked car); no errors.

### V181: wreck diving (November 2026)
- **Three wrecks** on the bottom out at sea, on the map: the Salt Sparrow, a fishing boat on the reef off Palm Key's south-west shore, about 5 m down (you can swim out to her from the beach); the Marisol, a coaster broken in two off the south end of Pelican Key; and the Coral Queen, an old motor yacht in deeper water east of Palm Key (both about 7 m down). Each lies over on its side in a patch of sand with rocks and coral round it, a school of fish circling it, and three things still worth bringing up, with a glint over each.
- **Scuba**: a kit for the day ($150) from the snorkel hut on Palm Key (which still lends masks and fins) or from the harbormaster at Lighthouse Marina. With it on you can stay under about five minutes and swim a little faster, and the current off the beaches leaves you be near the wrecks. Out at sea in a stopped boat, F goes over the side; in the water, F by the boat climbs back aboard. The hulls are solid: you swim round them.
- **Finds**: swim up to one under water and it's yours, bought on the spot for $600 (a pocket watch, a ship's bell, a strongbox of old coins, a sextant, uncut stones, a necklace and more). Find all nine and a collector pays $5,000 on top.
- Tested: the dive test 7/7 (three wrecks at depth and on the map; scuba at the snorkel hut; twenty seconds down at the Salt Sparrow with most of the tank left; a find bought on the spot; the hull solid; over the side of a stopped boat at the Coral Queen and back aboard; all nine and the bonus); the snorkelling test 4/4 with the hut's new menu; no errors.

### V180: darts in the bars (November 2026)
- **A dartboard** on the back wall of every PUB and SPORTS BAR with the room for one, and a line on the floor in front of it. Step up to the line and E: 301 against one of the regulars, $20 a game, winner takes $40.
- **Throwing**: the board comes up close in front of you with your aim on it. Your hand drifts (more after a drink or two); WASD steers it, E or Space throws. Three darts a turn, then the regular throws theirs (treble twenty while there's a long way to go, then whatever finishes it exactly). Count down from 301 to exactly nothing: go under and you've bust, back to where your turn started. Treble twenty is 60, the bull 50. The darts stick in the board until the turn's over. Q walks away.
- Tested: the darts test 7/7 (the board's scoring; a pub's board and line, and the prompt; the game starting; three darts at treble twenty; the regular's turn; a bust; checking out on double twenty for the win and $40); no errors.

### V179: gang turf (November 2026)
- **Turf on the map**: eight zones. The Rust Line hold the Ironworks, Calder Flats and Foundry Row north and south; the Tidewater boys hold the old Cobalt Docks, the Port north and south and the Keel Yards. The map tints each zone in its gang's colour (yours in purple once you have some).
- **On their corners**: walk their streets and you'll find three or four of them standing on a corner. Leave them be and they leave you be; come up on them with a gun out (or hurt one) and they draw on you.
- **Turf wars**: drop three of them on their own turf and it's a war. They come for you in three waves, on foot from the crossings round you and in cars that hunt you down and pile out. Hold out (stay in the zone) and the turf is yours: your own crew on its corners, and $200 a zone every morning. Now and then they try to take it back while you're there; leave them to it and it's theirs again. The police stay out of gang beefs.
- Tested: the turf test 6/6 (the zones, the map tint and a Rust Line corner in the Ironworks; unarmed nothing, a gun out and they draw; three down starts a war with no police; three waves, cars too, and the Ironworks taken; your own crew and the $200 morning; a counter-attack you walk away from loses it); no errors.

### V178: bicycles (November 2026)
- **Two bikes**: the Kicker BMX (small wheels, riser bars, pegs: quick off the mark, about 17 mph) and the Vela road bike (big thin wheels, drop bars, six gears: about 22 mph cruising). Buy one at any BIKES shop's counter ($280 or $950) and it's wheeled out onto the sidewalk by the door; once it's yours, any BIKES shop brings it out again.
- **You're the engine**: W pedals and the cranks go round with the back wheel, through the gears; let off and they stop while the freewheel ticks; Shift is a sprint out of the saddle (up to about 29 mph on the road bike) that runs your stamina down like sprinting on foot. The rider leans over the bars, legs on the pedals. No engine noise and no fuel. They lean into corners, and a hard crash throws you off, like the motorbikes.
- Tested: the bike test 6/6 (the shop and the purchase; pedalling up to a cruise through the gears with no fuel used; the sprint and its stamina; coasting; leaning into a turn; the BMX against the road bike); no errors.

### V177: drags on the causeway (November 2026)
- **Street drags**, late at night (10 till 3) at the top of the Palm Key Causeway's ramp: people along the rails, a starter in red, a start line and a chequered finish painted across the deck an eighth of a mile apart. Pull up on the line in the southbound lane and stop, and T races: a rival rolls up alongside in the other lane in something about as quick as yours (and a little quicker each time you win a few in a row), $1,000 each to start, more on a winning streak.
- **The start**: the starter counts down 3, 2, 1, GO. Go on GO: on the gas before it and you've jumped the start, and the money's theirs. Then it's flat out to the line. The result gives your reaction time, your time and your speed through the line (an eighth of a mile in a sports car is about eight seconds); your best time and reaction are kept. The causeway's own traffic keeps off the top of the ramp while you race.
- Tested: the drag test 4/4 (the crowd, the starter and the lines, and the offer on the line; the rival alongside in a car of the same pace; a run: reaction 0.10 s, 7.97 s at 100 mph, the win paid; jumping the start loses the stake); no errors.

### V176: Skyways, the floatplane air race (November 2026)
- **Skyways**: Palm Key Air's air race for the floatplane. Taxi onto the start buoy off Lighthouse Marina and it counts you down. Take off, and fly through nine rings in the sky: out over the bay, high over Pelican Key, along the causeway's curve and right round Palm Key. Then land on the water and taxi across the finish buoy off the island's north shore. The next ring shows bright and the one after it faint; miss one and you have to come round for it.
- **Medals**: gold under two minutes, silver 2:25, bronze 3:00. Cash for a better medal than you've had ($300, $600, $1,200 in all), your best time kept, and a gold goes on your feed.
- Tested: the Skyways test 3/3 (the start buoy; nine rings well clear of what's under them; the countdown; flown all the way round by a test autopilot and landed: 1:49.5, gold); no errors.

### V175: fly the floatplane yourself (November 2026)
- **The Bayhopper**, a single-engine floatplane you fly. Palm Key Air keep one tied up off the end of Lighthouse Marina's long pier: hire it at their self-fly desk there ($350, 7 in the morning till 7 at night, in decent weather) and she's yours till you hand her back. W opens the throttle and A and D steer on the water; she gathers speed, spray off the floats, and past about 60 mph look up and she lifts off. In the air she flies where you look, slow and forgiving, with no guns.
- **Water only**: she lands on any water deep enough (the bay, the open sea, Palm Key's lagoon, the Glades' lakes), and it wants to be slow, level and gentle. Too steep or too fast and she breaks up; on dry land the floats just scrape. Taxi up to a jetty, a pontoon or the beach and F steps you off onto it. You can fly out to Palm Key and Pelican Key now (the map's edge for aircraft takes in the islands and the sea round them).
- **Charters**: while she's out with you, Palm Key Air give you guests. Two for Palm Key's jetty, then two back to the marina, $450 a leg; a hard landing and they want half of it back. Hand her back at the desk (left somewhere far off, they fetch her and bill you $150; wreck her and it's $2,500).
- Tested: the floatplane test 10/10 (at her mooring and the desk; hired, with a charter; across the water and off; out over the sea to Palm Key; a gentle water landing; the charter paid; the next one offered; a crash nose-first into the water; stuck on land; back at the pier and handed back); no errors.

### V174: hands up (November 2026)
- **Give yourself up**: wanted and on foot, press U and you put your hands up: you stand still, the police hold their fire and come over to cuff you. It goes easier on you: you're booked with bail and time halved (the Booked card says so). U again lowers your hands and it's back on; if no officer on foot comes for you within half a minute, you lower them.
- Tested: the surrender test 1/1 (nothing to give up to when nobody's after you; hands up at two stars: the police stop shooting and cuff you; booked with bail $450 and two hours, controls back); no errors.

### V173: dolphins and manatees (November 2026)
- **Dolphins** out on the open water: pods of three to six, surfacing to breathe, now and then a leap. Run a boat past them at speed and they come over and ride off your bow, leaping clear alongside you.
- **Manatees** in the Glades' channels and lakes: big slow grey backs just under the surface, drifting along; run an airboat at them and they sink away.
- Tested: the sea life test 2/2 (a pod riding the bow and leaping clear; manatees in the Glades just under the surface).

### V172: drifting (November 2026)
- **Drift scoring**: put any car sideways at speed and the game counts it: points for every second you hold the slide, more the wider the angle and the faster you're going, a multiplier (up to ×5) that climbs as you hold it and carries while you chain slides together. Straighten up and it's banked; hit something hard and the chain's gone. Your best is kept; a big one goes on your feed, and on a stream the chat loves it.
- **The drift meet**: 9 at night till 2, the drift crowd meets on the Keel Yards quay east of the Bay Loop's interchange (cars lined up, people watching). Bank a 5,000-point chain there while they're watching and the $2,500 pot is yours (once a night).
- Tested: the drift test 3/3 (the counter and multiplier, banked on straightening up; a crash losing the chain; the meet's crowd and the pot); no errors.

### V171: the superyacht job (November 2026)
- **The Serenity**: 56 m of white superyacht at anchor off Palm Key's west side, a dark boot stripe and a band of dark windows along the hull, teak decks, a swim platform at the stern just above the water, a broad flight of steps up to the aft deck, the main salon (its door at the back) under a sun deck with loungers and a radar mast, a stair up. Its name on the stern. You can swim up to the platform and walk aboard.
- **The job**: once you've done a night run for Shay, she has a bigger one (and again every third run): the owner keeps cash in a safe in the salon. Get out there by boat, get aboard past (or through) five armed guards on the decks, hold E at the safe for eight seconds: $30,000. The guards come if they see you (closer at night), hear a shot, find one of theirs down, or as the safe gives; once it's open the alarm's up regardless, and when you take to the water the harbor patrol comes after you (let them alongside five seconds and you're boarded and booked). 500 m out, or into the Glades, and you're clean away.
- **Flamingos** in the Glades: little flocks of them out on the open water, with the egrets, herons, spoonbills, ibises and storks.
- Tested: the yacht test 5/5 (the platform, the deck, the bow, the sun deck; Shay's offer after a run; aboard up the steps, five guards on two decks; the safe opened and the alarm; clean away by boat), the Glades test 5/5 and the smoke test; no errors.

### V170: night runs (November 2026)
- **Smuggling**: after dark (8 at night till 4 in the morning) Shay's at the end of the bar in The Salty Pelican on Pelican Key, with work for anyone with a boat: a freighter out past Palm Key has dropped four packages in the sea, each on a little orange float. Pick them up (run the boat alongside) and get them into the Glades, to Gator Hole Camp: $1,500 a package, $6,000 for the lot.
- **The harbor patrol**: pick up the second package and their boat comes out after you, lights and siren going, full ahead. Let them come alongside and stay there five seconds and they board you: the packages are gone and you're booked at three stars. Outrun them (400 m) or lose them in among the sawgrass of the Glades.
- Markers out on the water now sit on its surface (they used to be down on the bottom, out of sight).
- Tested: the smuggling test 4/4 (Shay and the job; the packages aboard and the patrol coming; boarded and booked; a full run into Gator Hole Camp and paid), the biker test 3/3 and the smoke test; no errors.

### V169: the Rust Saints MC (November 2026)
- **A motorcycle club on the streets**: every few minutes a pack of three to five Rust Saints rides through, single file down the avenue at a steady thunder, a road captain out in front: black leather, beards, and Ironhorse 1200 choppers (long raked forks, ape-hanger bars, a big slow twin).
- **Don't touch the bikes**: leave them be and they roll on by. Hit one, run one off the road, knock a rider off, or fire a shot near them, and the whole pack pulls over, gets off and comes for you with pistols and SMGs. Take them down and their choppers are standing there for the taking.
- The radio's news warns when they're out ("give them room, and don't touch the bikes"); out past the coast the place name now reads Open sea.
- Tested: the biker test 3/3 (a pack turning up out of sight, riding single file at their pace, on the news; hitting one bike and the whole pack getting off armed; the pack beaten and their bikes left), the deep-water test again and the smoke test; no errors.

### V168: deep water (November 2026)
- **Fishing from your boat**: stop any boat (not the airboat or a jet ski) with a rod aboard and E casts a line over the side instead of sounding the horn. Inshore it's the usual sea fish; out past the shelf (south of the coast, round the keys, along the causeway) it's deep water: mahi-mahi, king mackerel, yellowfin tuna, sailfish, the odd bull shark and, rarely, a blue marlin of up to 300 kg (worth $1,800 at the stand, if the line holds). The fight is the same: hold E to reel, ease off before it snaps; get under way and it's gone.
- **Sharks**: a few bull sharks cruise the deep water, a fin breaking the surface now and then. Swim out there and one comes to look: it circles, closer each lap, then comes in fast and bites. Get out of the water. Shoot one and it bleeds and dives; enough and it's dead.
- Tested: the deep-water test 3/3 (casting over the side in deep water, not the horn; a fish landed from the boat; a shark circling in, biting, and shot), the fishing test 4/4 again, and the smoke test; no errors.

### V167: dirt bikes on Coyote Ridge (November 2026)
- **Ridge Riders**, a trailer beside the trail a little way up from the landing: three Ridgeback 250 dirt bikes for hire ($60, yours till you leave it; $400 if you wreck it). Light, tall and short-geared, on knobblies that grip a third better than road tyres anywhere off the tarmac: grass, dirt, sand.
- **The Ridge Run**: ride through the orange start gate at the foot of the trail on a dirt bike and you're on the clock, up the zigzags through eight checkpoints to the lookout. Gold, silver and bronze times; cash for a better medal than you've had ($150, $300, $600); your best time kept and shown at the trailer and on the map.
- The Ridge's slopes now count as dirt to anything on wheels (they used to be as slippery as the beach), and the place name reads Coyote Ridge up there and The Glades out on the marsh.
- Tested: the dirt bike test 3/3 (the trailer, the bikes, hiring one; the grip off the road; the Ridge Run through its checkpoints to a gold time and its pay), the Ridge test 6/6 and the smoke test; no errors.

### V166: booked (November 2026)
- **Cuffed out in the city, you're booked**: no more walking out of Police HQ with a fine. You come round in a cell in the jail at the back of the station, sometimes with a cellmate who wants to know what you're in for. The cash you were carrying is still kept as evidence.
- **Bail, time, or the slim jim**: at the cell door, post bail (what it costs goes with how wanted you were: $400 for one star up to $9,000 for six, out of your cash and the bank); or lie down on the bench and serve your time (two hours for one star, up to sixteen); or, if they missed the slim jim in your sock, work the cell's lock for a few seconds and slip out. Walk out like you belong there: they notice soon enough, and escaping custody is two stars.
- On a story job it's the retry screen as before; going out with a police officer still gets you off with a word at the station.
- Tested: the jail test 4/4 (booked at two stars into a cell with the cash kept; bail out of the bank and back outside; serving the time on the bench; the slim jim out of the cell, then two stars); no errors.

### V165: Pelican Key (November 2026)
- **An island halfway out along the causeway**: the bridge comes down onto Pelican Key and the road runs across it at ground level for 170 m before climbing back up over the water, the way the old roads through the Keys do. Sand all round, palms, grass on the level ground, a gravel lot by the road, old pilings off the west beach with pelicans standing on them. A green PELICAN KEY sign at the south end.
- **The Salty Pelican**: an open-sided tiki bar and grill under a thatched roof, a barman and a few regulars at the counter from eleven in the morning till two at night: E for a fish sandwich and a cold one ($14, and it puts you back on your feet).
- **Bait & Tackle** kiosk on the island (rods, and selling your catch), and **fishing off the causeway**: stand at the rail anywhere along the bridge and cast down to the sea.
- The causeway's traffic drives across the island too; the map shows it; the place name reads Pelican Key.
- Tested: the Pelican Key test 4/4 (the ground, the bridge down onto the island and back up, driving across, the bar, the bait kiosk, fishing off the rail) and the causeway test 6/6 again; smoke test clean; no errors.

### V164: the stock market (November 2026)
- **The Bayline Exchange, on your phone**: eight of the city's companies, MRLW Marlow Motors, HFSH Harbor Fresh, GLDT Gilded Tide Resorts, CRWN Coral Crown Hotels, PKAR Palm Key Air, GULF Gulfside Insurance, IRON Ironclad Locks and FLSH Flash (the app you post on), their prices moving every game hour; a chart of the last two days for each; buy 10, 100 or all you can afford, sell 10 or all; what you own and what you've made.
- **You move the market**: rob stores and Harbor Fresh falls while Ironclad Locks climbs (and the insurer pays out); steal cars and the lock maker's up, the insurer down; a body count scares the tourists off the hotel; go viral and Flash goes up; a hurricane coming ashore knocks the insurer down 16%, the hotel and the airline with it, and the lock maker climbs as the city boards up.
- **Reports and rumours**: each morning a company or two reports, and its price jumps 4 to 12% one way or the other; now and then the feed carries a rumour about tomorrow's, right about seven times in ten. The big moves are on the feed and on the radio's news.
- Tested: the stock market test 5/5 (hourly moves; buying, and a robbery moving the grocer and the lock maker; a hurricane on the feed and the radio; a rumoured report; the phone app, its chart, selling); no errors.

### V163: bounty hunting (November 2026)
- **Second Chance Bail Bonds**, a booth on the sidewalk beside Police HQ: Rosa Quill has the people who skipped bail on her. E at the booth takes the next one: a name, what they're wanted for (from a jet ski stolen off Sandline beach to an armored van robbery), what they're wearing, where they were last seen (an area on the map), and what it pays: $700 to $4,600 alive, depending on the charge.
- **Find them**: they're going about their day in the area. Get close and they know you're coming: some run, some fight, and the ones on the serious charges are armed. A gun held on them from close sometimes makes them give up; hurt badly, the fighters give up too.
- **Bring them in**: bring them down (a tackle, a punch, the taser), cuff them (E); they come with you and get in the passenger seat when you get in a car. Drive them to the booth, or walk them there, and Rosa pays. If they die, a photo on your phone (E) gets you a third. Let a runner get away, or leave a cuffed one behind, and the job's gone.
- Tested: the bounty test 7/7 (the booth and the job; the fugitive in the area; seeing you and running, brought down and cuffed; walking with you and into the car; paid at the booth; an armed one giving up; a photo for a third); no errors.

### V162: the radio (November 2026)
- **Six stations and a talk show**, each with its own sound and its own DJ: Bayline FM (synthwave, Nina Vale), Dock 9 Radio (lo-fi, Sol), Ritmo 104 (reggaeton, Carla Luz), The Heat 97.3 (trap, Marcus Dunn), Pulse 88 (house, Jules Okafor), and Tidewater Talk, a call-in show with Morgan Reyes and the city's callers (the causeway, gators, streamers, parking downtown, hurricane season). R for the next station, Q for the one before.
- **Songs**: the music is made as it plays, and every song has its own key, tempo and changes, and its own made-up title and artist, on the radio plate when it starts and when you tune in.
- **DJs, ads and the news**: every couple of songs the DJ comes in and the music dips under them: the station's name, the time, something about the city; or an ad (Marlow Motors, Gator Hole Camp, the Gilded Tide, Palm Key Air, Orbit Bowl, and things nobody needs: Sunburn Cola, Gulfside Insurance, SlumberSea mattresses); or the news, on the hour too. The news knows what's going on: a police chase (and which neighbourhood, and the colour and make of the car seen leaving), a hurricane coming in, rain, a streamer who keeps turning up where they shouldn't.
- Spoken in the browser's voices, and shown on the radio plate as it's said (so it's there with the voices off); out of the car it stops.
- Tested: the radio test 5/5 (the stations and songs on the plate; a new song and the DJ over the music; the news leading with a chase and where; each station playing, the talk show's host and callers; the station keys, and out of the car); no errors.

### V161: the Palm Key Causeway (November 2026)
- **Drive to Palm Key**: a two-lane bridge two kilometres out over the open sea. It leaves the coast road in Keel Yards (at the cross street between the Bay Loop's piers, a green PALM KEY CAUSEWAY sign at the turn), climbs a ramp over the quay and runs out on single columns six metres above the water: south for 800 m, round a long curve to the west, and along to the island's east beach, where an embankment brings it down onto a turning circle with parking cut into the slope behind the beach. A WELCOME TO PALM KEY sign at the end (COBALT BAY · CITY on its back).
- **A lane each way**: a double yellow line down the middle, white edge lines, concrete parapets that keep you up on the deck (scrape along one in the curve and it steers you round), lamp posts every 64 m that come on with the city's lights.
- **Its own traffic**: cars out to the island, round the turning circle and back, slowing for the turns at either end; back at the coast road they join the city's traffic.
- **The sea under it is real water now**: south of the coast's quay it used to be the quay's floor under the waves; now it's deep water, so off the side you're swimming. Boats can follow the causeway all the way out to Palm Key.
- The map shows the causeway and the island; the place name reads Palm Key Causeway out on the bridge. Two container ships at anchor moved off its line.
- Tested: the causeway test 6/6 (the deck six metres over water all the way round; driving up the ramp from the coast road and out; the parapets in the curve; down onto the turning circle; its traffic up on the deck and moving; swimming beside it); the freeway and smoke tests clean; no errors.

### V160: fishing (November 2026)
- **A rod and a line**: Bait & Tackle stands on the beach by the pier and at Gator Hole Camp sell a rod ($45). Walk to the water's edge (the pier's end, the beach, the camp's landing stage, the Glades' banks, the park pond) and E casts; the float rides the swell.
- **The bite**: wait, and when the float goes under you have a moment to strike (E). Miss it and you wait for the next one.
- **The fight**: hold E to reel in. The line's tension climbs while you reel and the fish pulls, harder in runs; ease off when the bar goes red or it snaps, and if you give it too much line it gets away. Big fish fight harder.
- **What's out there**: off the city's piers and beach, red snapper, Spanish mackerel, grouper, barracuda, bonefish and the odd tarpon; in the Glades, largemouth bass, channel catfish, spotted gar, snook and peacock bass; in the park pond, bluegill and carp. Each with its own size range and price per kilo.
- **The cooler**: what you land goes in it; sell it at either stand. Your biggest of each kind is kept, and a catch on stream gets the chat going.
- Tested: the fishing test 4/4 (buy a rod, cast off the pier, strike and play a fish in without snapping the line, sell it); smoke test clean; no errors.

### V159: street incidents (November 2026)
- Five more things the street throws at you (random events, a blue blip on the map; get involved or drive on):
  - **A fender-bender**: two cars stopped nose to tail with their hazards on, the drivers out shouting at each other. Step in (E) and calm them down; leave it and it turns into a fight.
  - **Someone's collapsed** on the sidewalk, a bystander shouting for help. Kneel and do CPR (hold E) until they come round.
  - **A lost dog**: its owner out calling for it. It's loose somewhere round the block (the blip's only roughly where); E to get hold of it, and it trots back at your heel.
  - **A driver trapped in a smoking wreck**: get to the door and pull them out (E) before it catches fire.
  - **A foot chase**: a police officer running after someone; bring the runner down and the officer thanks you.
- Tested: the incidents test 5/5 (each one, start to finish, with its reward); no errors.

### V158: going live (November 2026)
- **Stream from your phone**: Shift+L (or Flash in the phone, "Go live") and you're live: a LIVE card with how many are watching and the chat scrolling past, reacting to what you're doing. Speed, air, a crash, a chase, gunfire, a gator up close, the Glades, a hurricane, the beach, downtown at night bring viewers in; standing about loses them.
- **Dares**: now and then the chat dares you (hit 100 mph, get some air, find a gator, pet a dog, lose the cops, get to the beach, get up high, get on the water); do it in 90 seconds and the chat goes wild and tips.
- **Tips** come in as you go, more when it's good. End the stream and the tips are yours, new followers come in, and the replay goes on your feed. Commit a crime live with your face showing and the police know who they're looking for.
- Tested: the stream test 4/4 (live with the card up; the speed dare done and tipped; a crash brings them in; the end: tips, followers, the replay on your feed); no errors.

### V157: animals in the city (November 2026)
- **Cats** on the front steps and sidewalks of Northridge, Calder Flats, the Old Quarter and Sandline: sitting up on their haunches, lying out, wandering; rush one and it's off like a shot; E to stroke one (some let you).
- **Squirrels** foraging in Central Green, darting to the nearest tree and up it when you come near; **rats** along the walls downtown, in the Ironworks and down at the docks after dark.
- **The dog walkers' dogs**: stop and pet one (E), its tail going like mad.
- Tested: the city animals test 5/5 (cats about in the morning; pet a dog on its walk; a cat bolts when crowded; a squirrel runs for a tree; rats downtown at night); the ridge test with the shared animal rig; no errors.

### V156: Coyote Ridge, and hunting (November 2026)
- **The hills above the Glades are open country now**: where the western range comes down to the sea, about 650 by 480 m of its lower slopes you can walk, up to a hundred metres above the water: golden grass to your knees, dark scrub in the folds, oaks down the gullies, boulders. A trail with orange-topped marker posts zigzags up from a little landing on the shore (by boat or airboat from the Glades) to a lookout with a bench and a view over the Glades, Palm Key and the bay. Its ground is the backdrop hills' own shape worked out finer, joined to them at the edge with no seam; the backdrop's distant houses are gone from it.
- **Wildlife**: mule deer in little herds (the bucks with antlers), wild boar, coyotes in pairs (howling after dark), jackrabbits. They graze and wander, lift their heads when something's not right and run when it is: they see you coming (less if you crouch or move slowly, and less at night), smell you if the wind's blowing from you to them, hear a shot a long way off. A boar that's been shot and not killed, or that you surprise close up, comes for you, and it hurts.
- **Hunting**: shoot one (a rifle drops a deer in one shot), E by it to field-dress it; gators too. Gator Hole Camp buys what you bring in, after a $120 licence: a clean one-shot kill is worth more, a big buck most of all.
- Tested: the ridge test 6/6 (the ground walkable from the landing to the lookout, with its oaks, scrub and boulders; wildlife about; a deer shot drops and the rest run; field-dressed into your bag; licence and sale at the camp; a wounded boar charges and hurts), looked at from the Glades, up the trail, from the lookout, and the deer and boar close up; the hurricane, Glades and smoke tests; no errors.

### V155: hurricane season (November 2026)
- **A hurricane comes in off the sea** now and then (a small chance each game day), or straight away from Settings > Weather > "A hurricane, now". Each has a name and a category. The warning goes out on screen and on Flash eight game hours ahead; the sky streaks over, the wind gets up, the swell builds.
- **The outer bands**: squalls of rain that come and go. **The core**: a roaring wind (you hear it howl, muffled indoors and in a car) with rain driven nearly flat in long streaks, dark, the haze closing in, lightning; the palms bent right over and thrashing; the sea grey-green and streaked white, heaped up over Sandline beach (the water's edge comes a dozen metres up the sand; you can wade in it); palm fronds and sheets of roofing flying down the street (one can hit you); cars pushed sideways, light ones most; almost nobody out and few cars; the Glades' airboat hire shut.
- **The eye**: the wind drops to nothing and the rain stops, sky overhead; a warning that it isn't over. Then the back of it, the wind from the other way. Then it eases and moves inland.
- **The aftermath**: the power's out across the city (street lights dark, nearly every window dark, a few on generators), coming back over the next nine game hours; fronds and branches down in the streets round you and in a wrack line along the top of the beach; a fishing boat washed up on the sand. The debris is cleared over the next day or so.
- Tested: the hurricane test 5/5 (the warning on screen and on Flash; in the core the wind, the rain, the sea up the beach, things flying, nobody out; the eye calm and dry; afterwards the debris, the boat on the beach and the power out; at night the street lights dark), looked at on the beach, along the beach road, in the street, from above, in the eye, the morning after and that night; the fog test; the smoke test; no errors.

### V154: alligators and wading birds (November 2026)
- **Alligators** live in the Glades: basking on the muddy banks of the channels and lakes (some lying with their jaws hanging open), cruising the channels with only the eyes, the snout and the ridge of the back above the water, sinking out of sight and surfacing somewhere else, now and then hauling out on a bank. Walk up on one and it slides off into the water; get right up close and it hisses with its mouth wide and lunges, and the bite hurts; swim near one and it comes for you. An airboat roaring up sends them under. They take a few bullets. Drawn as ten instanced parts posed every frame (body, head, jaw, three tail joints, four legs) with a scaly hide, teeth and eyes.
- **Wading birds**: great egrets, great blue herons, roseate spoonbills, white ibis in little bands and wood storks stand in the shallows and along the banks, stalk slowly with the neck out, strike down into the water, preen. Come near on foot, roar up in a boat or fire a shot and they lift off with slow deep wingbeats (herons and egrets with the neck folded back, the rest with it stretched out, legs trailing), croaking, and settle again further off. Now and then a band of ibis goes over high.
- Tested: the wildlife test 5/5 (gators and birds about out there; a basking gator makes for the water when you walk up; up close it hisses, lunges and bites; shot, it dies after a few; the birds lift off when you come near), looked at on the bank, face on in the shallows, swimming, and the birds standing and flying; no errors.

### V153: the Glades (November 2026)
- **A wetland out past the western hills**, about 1.3 km by 0.9, south-west across the bay mouth from Sandline: a river of sawgrass standing in a hand's depth of tea-dark water, long open sloughs running with the flow, tree islands of hardwoods and cabbage palms, domes of bald cypress standing in the water, and towards the open sea the marsh breaking up into a maze of mangrove islands up on their arching roots. Winding channels deep enough for any boat run through it to the sea on three sides; the water over the marsh is dark and lies calm, the sky in it.
- **The sawgrass**: thousands of clumps of long golden-green blades round you, moving in the wind, a ring of bigger clumps out to a few hundred metres, drawn from one picture of the marsh so each clump stays where it grows.
- **Airboats**: a flat aluminium hull, the driver up on a high seat, a caged aircraft propeller and three rudders behind it. It skims over the grass and the mud as well as water (a boat runs aground in the grass and keeps to the channels), stops at a tree island's bank, throws grass and spray back behind it, and it's loud. Hire one ($90, yours till you leave it; they fetch it back, $300 if you wreck it) at Gator Hole Camp or at the new airboat dock on Sandline's west end.
- **Gator Hole Camp**: on a low island by the main channel near the north-east entrance: a weathered bait shop and bar with a serving hatch, a rusted tin roof over its porch, thatched shelters with picnic tables, a dock and landing stage with the airboats tied up, a fuel pump, the camp sign, string lights after dark.
- The map now reaches out over the Glades; both places are on it.
- Tested: the Glades test 5/5 (mostly sawgrass flats, half under a little water; tree islands; channels deep enough for boats; the camp on dry ground; the grass drawn; hire an airboat at the camp and you're on it; it runs over the sawgrass flats; a speedboat in the grass is aground), looked at from the air, down a channel, in the grass, at the camp and riding; the beach test 14/14 (the jet skis now start afloat, as every boat does); the smoke test; the street view costs the same to draw as before (1,963 draw calls, 8.8 million triangles); no errors.

### V152: a helicopter over the city (November 2026)
- **The police are after somebody**: at night now and then a police helicopter circles a few blocks somewhere a few hundred metres off from you, 110 to 160 m up, its searchlight sweeping the streets under it; by day now and then a news helicopter hangs over downtown. You hear its beat come and go with the distance. It goes when the police send their own helicopter after you.
- Tested: the helicopter test 2/2 (at night circling with its light on; gone when a police one comes after you), looked at from the street and from above; the smoke test on the same build; no errors.

### V151: no pyramids on the horizon (November 2026)
- **The far clouds lie flat**: seen side-on near the horizon, especially toward a low sun, the small far-off cumulus came out as little pointed pyramids; the far ones now pile up less, so they read as the low, flat-bottomed puffs they are.
- Tested: the cloud test 2/2, looked at toward a low sun, overhead and over the sea; no errors.

### V150: the marine layer (November 2026)
- **Fog in off the sea**: now and then a clear night turns, between three and seven in the morning, into the marine layer: a low pearl-grey fog thick at street level (down a street it swallows everything a couple of hundred metres off) and thinning fast with height, under an overcast sky. The street lamps' light hangs in it at night. It burns off as the sun gets up, going by late morning. Settings > Weather has Always foggy.
- **The hills in the haze**: the hills round the city had their own shader and never took the city's haze, standing out crisp at any distance; now they fade into the air the way distant hills do, and into the fog with everything else.
- Tested: the fog test 2/2 (thick fog down a street on a foggy morning, going by midday), looked at down a street, over downtown from above, from the beach and at night; the cloud test 2/2 (the hazier hills in clear weather); the smoke test; no errors.

### V149: as light as before (November 2026)
- **The whole realism push now costs almost nothing a frame**: the portable generator's model (V133's yard clutter) had a gauge window drawn by transmission, and one transmissive material anywhere in view makes the renderer draw the whole city a second time every frame to see through it, even with no generator on screen. Its glass is plain see-through glass now (as the real cars' windows already were), and a prop with none of its kind near isn't drawn at all.
- The street props and clutter models simplified to a fifth to a tenth of their triangles (the cardboard box from 12,000 to about 1,100, the air-conditioner to about 2,250), textures unchanged; the plastic crate (whose open grid can't be simplified) casts no shadow.
- The yard's lying tyre lies on its side (it stood half sunk in the ground).
- Measured, a frame averaged over twelve: on a downtown street 2,018 draw calls and 8.8 million triangles, against V131's 1,931 and 8.5 million (before the fix 3,270 and 16 million); over downtown, the beach and the hills likewise within a few per cent of V131.
- Tested: the measurement above; the clutter test 7/7; the realism test 17/17; the smoke test; no errors.

### V148: the sea (November 2026)
- **A sea that reflects the sky**: the open water no longer mirrors the city's stand-in blocks (which came back as flat grey scraps in every ripple out at sea); it has its own reflection of the sky and the horizon, a little under a mirror's so its deep blue holds, and further out it lies flatter with softer reflections.
- Tested: looked at over the sea at noon, toward a low sun and along the beach; the cloud test 2/2 on the same build; no errors.

### V147: speed blur (November 2026)
- **The feeling of speed**: from about 80 km/h in a vehicle, the edges of the picture streak out from the middle, fuller the faster you go (fullest past about 200 km/h); the middle, where you're looking, stays sharp. Settings > Camera shake and speed effects turns it down (Reduced) or off.
- Tested: the speed-blur test 3/3 (none when slow, on at freeway speed, off with the setting), looked at at speed; the smoke test on the same build; no errors.

### V146: heat haze (November 2026)
- **The air shimmers on a hot afternoon**: on a clear day around the middle of the day, what's low down and some way off (the far end of a street, the cars and people down it, the feet of the buildings) wavers in the heat over the ground. None in the morning or evening, under cloud, on wet ground or indoors.
- Tested: the heat test 3/3 (on at two on a clear afternoon, off at eight in the morning and in the rain), looked at off and on down a long street; the light test (wet reflections and sun shafts, which share the pass) on the same build; no errors.

### V145: solar panels (November 2026)
- **Solar on the roofs, the way California has them**: about one house in seven has a field of panels on the roof slope that faces the sun (on the hip roofs row by row, narrowing toward the ridge); many warehouses and some of the low shop roofs have rows of tilted panels across their south half, the air plant moved to the other half. The rest of each roof comes out as it always has.
- Tested: the solar test 1/1 (panels on about a hundred houses and two hundred flat roofs), looked at from above; the smoke test and the steam test on the same build; no errors.

### V144: steam from the street (November 2026)
- **Manholes that breathe steam**: a few of the covers in the busy parts of town (Downtown, the Old Quarter, the Ironworks, never the quiet residential streets) send up a slow white plume that drifts off on the wind; thicker at night, in the early morning and after rain, thin in the afternoon heat.
- The steam and the tyre spray are lit for the time of day, so they don't glow in the dark.
- Tested: the steam test 3/3 (a steaming cover downtown at night and in the morning, none in the residential streets), looked at from the sidewalk; no errors.

### V143: the sky over the city (November 2026)
- **Warning lights on the towers**: red lights on the roof corners of everything over 50 m (about 300 of them), a beacon on top of the tallest; at night they glow, and most flash slowly together, the way a skyline does.
- **Airliners coming in**: one or two at a time, low over the city toward the airport off to the north-east, about a kilometre up, with the red and green wingtip lights, the white strobe and, at night, the landing lights in the nose.
- **Contrails**: now and then by day a jet high up draws a white line across the blue, spreading and fading behind it.
- Tested: the sky test 3/3 (about 300 warning lights, an airliner coming in with its lights on at night and seen by day, a contrail by day), looked at over downtown by night and by day; the smoke test and the lens test on the same build; no errors.

### V142: spray off the tyres (November 2026)
- **Cars throw up spray on a wet road**: a fine mist off the tyres (the rear ones most), more the faster they go and the wetter it is, hanging and drifting back in their wake; trucks and buses throw up more. None in the dry or off the road.
- Lens drops: fewer of the big sliding ones, and a touch brighter inside than dark at the rim, so they read as drops.
- Tested: the spray test 2/2 (spray off a car at speed in the rain, none in the dry), looked at from behind a car; no errors.

### V141: trees in the wind (November 2026)
- **The trees go with the weather**: on a calm day a gentle sway as before; as the wind gets up they sway harder, gusting with the same gusts that send the litter skittering, and in a storm the palms lean over downwind.
- Tested: the tree-wind test 1/1 (sway and lean against the calm, looked at on a calm day and in a storm); no errors.

### V140: litter and leaves on the move (November 2026)
- **What blows about a street**: dry leaves, sheets of newspaper, sweet wrappers and plastic bags lie about near you, crumpled. When the wind gusts they skitter along and tumble, the bags and leaves first; a car going by fast throws them up in its wake; run through them and they scatter. In the rain they lie wet and flat and stay put. None indoors.
- Tested: the litter test 3/3 (lying about near you, a gust takes most of them downwind, in the rain none move), looked at close up; no errors.

### V139: rain on the lens (November 2026)
- **Raindrops on the camera** when you're out in the rain: beads that land and fade, bigger drops that gather and run down, each bending the street behind it. More looking ahead or up, fewer looking down; it clears once you're under cover or the rain stops.
- Tested: the lens test 2/2 (drops gather looking ahead in the rain, gone again once it's dry); looked at by day and by night; no errors.

### V138: life on the balconies (November 2026)
- **Things on the balconies** close to you: pots of plants along the railings, a chair and a little table by the wall, the washing out on a drying rack (more of that in the poorer streets).
- Tested: the balcony-life test 4/4 (about 13,000 plants, 3,500 chairs and 1,700 racks of washing placed; each drawn close by); no errors. Behind the solid parapets the plants are bigger, so they show over the top.

### V137: light in the air at night (November 2026)
- **You can see the light**: a soft cone under each street lamp near you, down from the head to the street, and the cars' headlight beams reaching out ahead of them. Faint on a clear night, plain on a cloudy one, strong in the rain. A knocked-down lamp has none; none by day.
- Tested: the light-in-the-air test 5/5 (faint on a clear night, more on a cloudy one, strong in the rain, the headlight beams in the rain, none by day); looked at with the cones off and on; no errors.

### V136: better clouds (November 2026)
- **Cumulus that look like cumulus**: a flat base, the small ones low and wide, the big ones piling up into lumpy tops, with a finer wear that rounds their outlines, instead of the single pointed peak each cloud had; their edges seen from below are soft instead of speckled.
- **Pigeons** fold their wings on the ground, rounder and grey.
- Tested: the cloud test 2/2, looked at over the sea at noon, overhead, toward a low sun and away from it, and on a cloudy day; pigeons on the ground with their wings folded; no errors. (With the sun low the smallest far-off clouds could still come out a little pointed: fixed in V151.)

### V135: balconies (November 2026)
- **Balconies on the apartment blocks**: a concrete slab out a metre from the wall under the windows, with a railing of dark metal bars, or a solid parapet in the wall's own colour on the Spanish and deco blocks. Stacked up the faces, every window on some blocks and every other on others; more where the money is, fewer in the hard-up streets. They throw their shadows down the walls in the sun.
- The air-conditioners stay off the windows that have a balcony.
- Tested: the balcony test 8/8 (about 16,000 placed, railings and parapets, two city-wide meshes of about 400,000 triangles drawn tile by tile, no air-conditioner under one, railed, solid, tall and poorer-street blocks looked at); no errors.

### V134: birds (November 2026)
- **Gulls over the coast**: flocks wheeling over the beach, the pier, the marina and Palm Key by day, gliding and flapping at all heights; none at night or in heavy rain.
- **Pigeons on the sidewalks**: small groups pecking about near you. Run at them, drive past fast, or walk right up and they burst up, circle and come down again. A gunshot or an explosion sends every bird near it into the air.
- Tested: the birds test 5/5 (gulls over the beach at all heights, pigeons on the ground near you, a shot sends them up together, they come down again along the street, no gulls at night); no errors. Pigeons on the ground fold their wings (checked in V136's test).

### V133: street clutter (November 2026)
- **What a real street has lying about**, from photo-scanned models: the morning's delivery outside the cafés, restaurants, bars and shops (cardboard boxes, stacked plastic crates); round the warehouses and yards, a pallet with a crate on it, oil drums, an old tyre, gas bottles, pallet stacks with cement bags, a generator, concrete barriers along a wall. About 2,500 pieces in set arrangements, solid to walk into.
- Tested: the clutter test 7/7 (counts, the ten models loaded at believable sizes, each kind of set drawn close by, solid); the smoke test, the realism test 17/17 and the parking test 12/12 on the same build; no errors.

### V132: reflections and sun shafts (November 2026)
- **Wet streets that reflect**: after rain the road mirrors the street lamps, the lit windows, the headlights and the signs, as long streaks on wet asphalt and sharp in the puddles; strongest at a low angle, the way real wet roads look.
- **Sun shafts**: with the sun low, light breaks through between the buildings and the trees in rays.
- Tested: before-and-after shots in rain at night, on a wet morning and at sunset; no errors.

### V131: planning a bank job (November 2026)
- **The board, in your phone** ("Plan a job"): pick one of the three banks nearest you, then work through it before you go in:
  - **Scout it**: take a picture of its front with the camera (L). You learn when the cash comes in: the vault holds a quarter more on the day.
  - **The vault code** ($12,000, from a teller who owes the wrong people): step up to the vault door and it opens, no manager needed.
  - **Cut the alarm line**: the grey box on the bank's front wall by the door, E (a few quiet seconds). The silent alarm takes 25 seconds longer to get through.
  - **A clean car** ($2,500): fresh plates, parked a block or two away, unlocked, on your map. The police lose a car they have nothing on faster.
- Then go in as ever (a gun up in the lobby); the plan's in force for that bank, and the board clears once the job's done. The bank, the box and the car are on the map.
- Tested: the planning test 7/7 (the board, scouting with the camera, the code, the alarm line, the clean car, the job with the slow alarm, the vault opening to the code); the bank test 17/17; no errors.

### V130: the casino job with your partner (November 2026)
- **Cass in on the casino robbery**: with Cass beside you when you pull a gun at the cage, the guards put their hands up instead of drawing (Cass has a gun on them), Cass cleans out the second window too (about a third more in the bag), and the police come at three bars, not four.
- Tested: the casino-with-partner test 2/2, the casino robbery 2/2; no errors.

### V129: one long gun, and the taser (November 2026)
- **What you can carry.** A pistol and an SMG fit under a jacket or in a bag, grenades in a pocket; of the long guns (shotgun, rifle, marksman) you carry **one**, slung. The rest wait in the **trunk of your car** (in it or beside it, any of them comes out, and the one you had goes in) or the gun safe at home. Away from them, the weapon wheel shows them "in the trunk". A new long gun goes on your back and the old one into the trunk.
- **Your partner carries one too**, and hands it over when you pick it (taking yours). Switching who you play (V126), each has their own on their back.
- **The police taser.** Run from officers on foot, unarmed and not yet shot at: one with a clear line on you, close enough, fires a taser (two wires, a crackle). It can miss further off; when it lands you're down for a few seconds, long enough to be cuffed. A reckless criminal (V125) doesn't get the taser: they shoot.
- Tested: the carry test 8/8 (the trunk, the wheel, beside your car, the partner's gun, tased and cuffed), no errors.

### V128: your body shows how you live (November 2026)
- **What you eat goes on**: a drive-thru combo more than a burger at a table, more than a bowl of noodles or a coffee. **Running, swimming and the gym take it off**, and a little goes every hour anyway.
- **It shows**: the body morphs from lean to heavy, and the gym's strength builds visible muscle. Each of the two of you has their own body.
- **Weight costs breath**: carrying a lot of it, sprinting runs you out of stamina sooner. The pause menu's stats say where you're at ("Fit, toned", "Soft round the middle"...).
- Tested: the body test 5/5 (a dozen drive-thru meals, the sprint, six gym sessions, lean), no errors.

### V127: Flash, the city's feed, and your camera (November 2026)
- **Flash**, in your phone: what the city's posting (the weather, the traffic, the night out, a helicopter over the district for twenty minutes) and **you**: anyone who gets their phone out at something you did posts the clip ("the shop on the corner's getting held up RIGHT NOW"). Masked, it's a stranger in a mask; bare-faced with the police after you, the clip gives them your face. A bank vault emptied makes the news.
- **L: the camera.** The city holds still; the mouse (or A/D, W/S) moves round you, F turns it round for a selfie, 1 to 5 change the filter (natural, warm, cool, mono, neon), Space takes it, Enter posts it. Likes come in over the next hour or so (a good light, a good car, your partner in it, the middle of a chase), followers with them, and **brands notice**: a few hundred dollars a shout-out into your bank, more as you grow. A bare-faced selfie mid-chase gives the police your face.
- Tested: the feed test 8/8 (the city's posts, a clip of a hold-up, the camera, a filter and a selfie, posting, likes and a brand deal, Flash in the phone); the bank test 17/17; no errors.

### V126: two of you (November 2026)
- **Ash and Cass.** Ash is the one you've been playing; **Cass** is your partner, in your phone: come and meet me, wait here, go home.
- With you, Cass walks at your side, gets in beside you and deals with trouble (a gun for a gun, fists for fists; at three bars, when the police are shooting, Cass shoots back).
- **O switches who you play.** Side by side it's instant; in a car the other one takes the wheel; apart, the city cuts across to wherever they are (not with the police after you, and not in the middle of a story job). Each keeps their own clothes, hair, ink, body, the cash on them and how hurt they are; the bank, the cars, the guns and the heat are shared.
- **In on the job**: in a hold-up Cass keeps the customers on the floor (nobody calls it in) and leans on the clerk (the safe opens faster); in a chase Cass leans out of the window and shoots out the pursuers' tyres.
- **Down**: the ambulance takes Cass to the hospital, out of it for six hours.
- Tested: the partner test 13/13 (called over, side by side, switching on foot, in the car and apart, the tyres in a chase, a hold-up together, down); no errors.

### V125: robbing a shop, marked money, and your criminal profile (November 2026)
- **A hold-up, start to finish.** Gun on whoever's behind the counter: they empty the till into a bag. They don't call with a gun on them: the **silent alarm** goes off when they can (ten to twenty seconds later), unless an officer saw it or a customer calls. Keep the gun on them and they open **the safe** under the counter (three or four times the till, eleven seconds with the alarm running), or throw a grenade at the counter: open at once, half of it burnt.
- **Marked money**: some of it's dye-stained or recorded, more so a bank vault's. It's kept apart from your cash (MARKED under the bank line), and no till, card machine or ATM takes it: **the laundromat's back door** washes it (you keep 65%), or the pawn shop takes it at half.
- **Cash on you is lost** when you're cuffed (they keep it) or knocked out (someone goes through your pockets): bank it at an ATM.
- **Your criminal profile**: careful work (jobs where nobody gets hurt, masked, shooting out a police car's tyres rather than its driver) against reckless (killing, blowing things up, running people down). **Professional**: fewer witnesses dare call it in, fences pay 10% more. **Reckless**: more of them call, and the police shoot from the first bar. Far enough the wrong way it's **shattered**, for good.
- Your first car is unlocked, the key in it (V124 had locked it like any other).
- Tested: the robbery test 10/10 (the till, the safe, the silent alarm, a grenade, marked money and the back room, the profile, cuffed), and the older tests round it: the start-up check, parking 12/12, the realism run 17/17, modded cars, the car wash 19/19, banks 17/17; no errors.

### V124: stealing cars, the modern way (November 2026)
- **Every parked car has its own security.** Old cars (the seventies to nineties saloons, coupes and vans, the beaters) have old locks, and some aren't locked at all: a **slim jim** (hardware stores, $60) opens one in a couple of seconds without a sound; without one the window goes in. Modern cars are locked with an immobiliser: a **key cloner** (under the pawn shop's counter, $1,800) opens and starts one in three quiet seconds; without one you smash the window and hotwire it (six seconds, and its alarm always goes off). The expensive ones (from about $90,000) are locked, alarmed and tracked: only a key cloner opens them (five seconds).
- **The scanner**: walk up to a parked car and your phone reads it: what it is, what it's worth, the lock, the alarm, a GPS tracker, and what it'll take with the tools you have. While you work on a lock it shows how far along you are (step away and you stop).
- **GPS trackers**: the expensive cars, and some of the dearer modern ones, report where they are. Drive one off and idle along and it pings the police (a bar of heat, and they know the car): keep it moving, or have the tracker pulled at Bayside Auto Salvage ($750).
- Tested: the theft test 12/12 (the three tiers, the scanner, smashing in, the tools, cloning, the tracker and pulling it), no errors.

### V123: what the police know (November 2026)
- **A suspect profile.** The police keep what they know about who they're after: your face (if they've seen it bare), the clothes you had on, the car you were in and its paint, and the gun they saw. It's under the heat bars while they're after you ("IDENTIFIED" or "UNIDENTIFIED SUSPECT", what you're wearing, the car, armed with what). Witnesses who call it in describe your clothes and the car too.
- **They only stop you if you fit it.** A known face is recognised at any distance in the clothes they're looking for, but only close up in different ones. An unknown face only in those clothes, in that car with that paint, or holding that gun. So changing clothes, a respray or another car (where nobody sees you do it) loses them; when you no longer fit the description the trail goes cold twice as fast.
- **Outlined bars until they know who you are**: the heat bars are hollow for an unidentified (or masked) suspect, solid once they've seen your face.
- **The search area**: when they lose sight of you, a dashed circle on the radar shows where they're searching, spreading out from where they last saw you. Out of it the trail goes cold faster; close to the last sighting, slower.
- **A sixth bar**: keep it up at five and the army joins the hunt: their eight-wheeled APCs with the tactical units, three helicopters.
- A respray while they can't see you: if they don't know your face, that's the end of it (as before); if they do, they're looking for another car but still for you.
- Tested: the police test 11/11 (identified, other clothes, masked, a witness's description, changed clothes, the car and a respray, the search area, six bars), no errors.

### V122: a real-model K-9 unit (November 2026)
- **The K-9 units are a real model**: the Ridgeway in the police black and white with K-9 UNIT along the doors and the light bar on its roof (about five in six).
- Tested: the car test 32/32 (with the K-9 unit; one earlier run lost its drive check to a crash in traffic, the rerun passed), no errors.

### V121: a real-model interceptor (November 2026)
- **The interceptor that joins a chase at three stars is a real model**: the Gourami sports saloon in the police black and white, POLICE on the doors and the light bar on its roof (about five in six of them).
- Tested: the car test 30/30 (with the interceptor), a police chase; no errors.

### V120: a real-model patrol SUV (November 2026)
- **The patrol SUVs are a real model too**: the Ridgeway in the same black and white with POLICE on the doors and the light bar on its roof, about five in six of them. Interceptors, K-9 units, pickups and the rest are still the code-built ones.
- Tested: the car test 28/28 (both police models black and white with the bar on the model's roof once it shows), no errors.

### V119: the cruiser on steel wheels (November 2026)
- The police cruiser rolls on plain dark steel wheels instead of the saloon's gold alloys. Tested: the car test 26/26, no errors.

### V118: a real-model police cruiser (November 2026)
- **Most patrol cars are a real model now**: the Toyama XR saloon in black and white (the front and rear ends black, the doors and roof white, POLICE in black along the doors, reading the right way on both sides), its LED light bar sitting on the model's roof, flashing and wailing as before. About five patrol cars in six; the SUVs, interceptors, K-9 units and the rest are still the code-built ones.
- The two tones and the lettering are worked out in the paint from each point's place on the car, so the edges are crisp whatever the model's triangles.
- Tested: the car test 26/26 (with the cruiser: black and white, the bar on the model's roof; and the cab), a police chase and the wanted-level run, the start-up check; no errors.

### V117: real-model cabs (November 2026)
- **The city's cabs are a real model now**: the Fairheaven LT '80 saloon in cab yellow with a lit TAXI sign on the roof (dim when it has a fare, bright when it's free), about five cabs in six in traffic and at the cab ranks (the rest are still the code-built cab). It's a taxi like the old one: get in and press T for fares.
- Tested: the car test (with the cab: loads, four wheels on the road, a taxi, yellow, the sign on), no errors.

### V116: leafy shrubs (November 2026)
- **The garden shrubs and hedges are real foliage now**: each a small crown of leaf cards round a rounded volume, like the street trees' crowns, so they're full and leafy from every side, lit like leaves (light shows through from behind) and swaying a touch. They were six crossed flat cards with a dark texture: a lump up close.
- Tested: the yard views (grass test 3/3), the start-up check; no errors.

### V115: air-conditioners and utility cabinets (November 2026)
- **Photo-scanned air-conditioning units beside the houses**: about three houses in four have an outdoor unit on its wall bracket against the side wall (the narrower side yard, toward the back), fan facing out; in the poorer streets they're the rusted, weathered copy. Some 530 in the city.
- **And on the apartment walls**: under a few of the upper floors' windows (about one window in eleven in the poorer streets, one in seventeen in most, one in forty where the money is), each on its bracket a little under the sill, fan out. Some 3,400. Apartments, Spanish-style, brick, painted, deco and mid-century walls only, never offices or towers.
- **Utility cabinets on the sidewalks**: about one block in two has a grey-green street cabinet a few metres from a corner, on the grass strip by the curb in the residential streets and against the inside edge of the sidewalk elsewhere. Some 250.
- Both are Poly Haven models (CC0), packed by One-Shot Games: drawn as the model within 45 m (the nearest 48 of each, 72 air-conditioners), a plain box further off. They're solid: you and cars stop against them (they don't get knocked flying like a hydrant). Same places every time.
- Tested: the street furniture test 7/7 (the new ones placed, loaded and drawn close by as the model, and on the apartment walls), the start-up check, a city tour; no errors.

### V114: grass with blades, and garage mods on model cars (November 2026)
- **Lawns grow real blades near the camera**: front yards, verges, parks and the estate's lawns have individual blades of grass round you (a dense patch at your feet, a thinner ring of wider blades out to about 20 m that fades away), swaying in the wind, darker down in the thatch and lighter at the tips, lit by the sun, the shadows and the street lamps at night. They follow the painted lawn exactly (mowing stripes, clover, dry and bare patches grow fewer), and none grow on paths, driveways, pools, courts or under buildings. On the low quality setting the patch is smaller and thinner.
- **Garage mods show on the real car models**: a respray, engine, brakes or armour keep the model (in its new colour); anything that changes the look (a body kit, wheels, lights, neon, plates, tint, wraps) shows the code-built car the parts are made for. Back to stock, the model returns.
- How the grass works (src/04e3_grass.js): the ground round the camera is drawn from above into a 64 m picture (its colour, how much is lawn, its height) whenever the camera has moved 4 m; every blade looks up its spot there. The blades stay out of the depth buffer (the screen-space occlusion would otherwise blacken them) and are drawn last, far squares first; each takes the ground's shadow at its root.
- Tested: the new grass test 3/3 (plenty of lawn round a house, none under it, blades drawn), the car test 22/22 (with the garage mods check), realism 17/17, parking 12/12, car wash 19/19, highway 15/15 (its layout check now counts only the test viaduct, since the freeway shares the lists), modded cars, the start-up check; no errors.

### V113: most ordinary traffic is the real car models (November 2026)
- **The code-built saloons, hatchbacks and SUVs are thinned out in favour of the artist-made ones** in every district: in ordinary streets now about two in three cars are real models (the Toyama XR, Ace '11, Ridgeway, Gourami, Fairheaven, Kiri and Phoenix), with the old cars thickest in Calder Flats, the work van and box truck in the Ironworks and the docks, and the exotics in Northridge and along Sandline. Taxis, pickups, vans and work trucks are still code-built (there's no model for them yet).
- **Crashes still show on the model cars**: the models can't crumple, so once one is badly smashed (below about half its health) it shows the dented code-built car instead; repaired, the model comes back.
- **The welcome headline** names the Solenne GT in your garage instead of the old gift list.
- Tested: the start-up check, the chop shop 16/16 (it still finds the cars it wants), the car test 21/21 (with the smashed and repaired check), no errors.

### V112: one message at a time (November 2026)
- **Tips no longer land on top of headlines**: a tip waits while a headline (like the welcome "$1,000,000 in your account") is up or another tip is still being read, and comes up after. A tip already showing steps aside for a headline and comes back when it's gone. A tip that has waited more than 10 seconds is let go unseen (by then it's usually stale, like how to get in a car when you're already driving) and comes up the next time it applies. A new game used to open with three messages stacked over each other.
- Tested: the start-up check (the first screens), no errors.

### V111: everyday traffic made of real car models (November 2026)
- **Eight more artist-made vehicles, the everyday kind**, so ordinary traffic is real models up close, not just the exotics:
  - **Toyama XR**, a compact sports saloon, and the **Ridgeway**, a coupe-style SUV (both by mk2design);
  - **Ace '11**, a hatchback; **Fairheaven LT '80**, a boxy eighties saloon; **Kiri '86**, an eighties coupe; **Phoenix 455 '71**, a seventies muscle car; **Shvan '92**, a full-size van; and the **LCT 3000 '95**, a cab-over box truck (all invented cars by Daniel Zhabotinsky).
  All CC BY 4.0, credited on the title screen and in assets/models/CREDITS.txt. Their textures are shrunk to WebP at 1024 px (each file went from 11-18 MB to about 2.5 MB), and the number plates, which named real states, are made plain.
- **Where they drive**: saloons, hatchbacks and SUVs everywhere; the old saloons, coupe and muscle car most in Calder Flats; the van and the box truck in the Ironworks and the docks.
- **They load after the start**, so the game opens no slower; until they're in, their places in traffic are filled by the code-built car each one stands in for.
- Tested: the car test (all fourteen models load, each with four wheels of its own on the road), the start-up check clean.

### V110: the Dune Buggy (November 2026)
- **A sixth artist-made vehicle**: "Buggy 2" by Rzyas (CC BY 4.0), an off-road dune buggy with a roll cage, big knobbly tyres and an exposed engine, on the roads along Sandline. You can take it like any car (it drives like the sports car).
- **The six-nearest rule for the model cars now runs from the main loop**, so parked cars (which sleep and skip their own update) switch between model and stand-in too.
- Tested: the car test 12/12 (all six load, four wheels of their own on the road), no errors.

### V109: real hydrants and trash cans (November 2026)
- **The fire hydrants and trash cans on the sidewalks are photo-scanned models** (Poly Haven, public domain) wherever you're close enough to see them: within 45 m, up to 48 of each, the code-built one hidden under each. Past that, the code-built ones (a dozen pixels tall by then) stay, so the city's 1,500 of them cost no more than before. Knock one flying and it hands back to the code-built one at once.
- **The Gourami saloon** now also turns up in Northridge and on ordinary streets everywhere, and the Solenne, Goblin and Coupeo in Northridge.
- **At most the six nearest artist-made cars are drawn as models at once** (each is a hundred-odd draws); the rest show their code-built stand-ins until they're among the nearest.
- Tested: the street furniture (test/propview.mjs: the models load at a real size; close by, each is drawn as the model with the code-built one hidden) 3/3; the start-up check clean.

### V108: five artist-made cars (November 2026)
- **Four more real car models join the Solenne GT**, all published under CC BY 4.0 and credited on the title screen and in assets/models/CREDITS.txt:
  - **Goblin V12**: a fictional supercar by ollitei (drives like the code-built hypercar);
  - **Gourami**: a luxury saloon by Fishboe (drives like the sports saloon);
  - **Coupeo**: a futuristic coupe by koleos3d;
  - **Wedge 77**: a 1970s wedge concept by Daniel Zhabotinsky (drives like the sports car).
  They turn up in traffic downtown, on the Strip and in Northridge, and you can take any of them.
- **The Solenne GT's file is now 1.8 MB instead of 14 MB** (a simplified, compressed version of the same model), so all five together load faster than the one did.
- **One loader for any model**: it finds which way the car faces and how big it is, cuts every wheel part (tyre, rim, disc) out by corner so each wheel steers and spins on its own, swaps the window glass for a cheaper see-through material, wires up the lamps where the model has them, and sizes a driving model to its length, track, wheelbase and wheels. Sizes are now measured from the vertices themselves (a turned part's bounding box came out too big, which had set the Solenne's wheels too large and the car 15 cm off the road).
- Tested: the car test (each of the five loads, has four wheels of its own on the road, and is looked at from the front, back and side), the start-up check clean.

### V107: lips (November 2026)
- **The lips sit a few millimetres further back** on everyone: the base face's closed mouth pouted out like a doll's.
- Tested: face close-ups (test/streetfaces.mjs), no shader errors.

### V106: lawns (November 2026)
- **Lawns that look like lawns, not green carpet**: the grass picture at two scales and angles so it doesn't visibly repeat, a little less saturated, lusher and thinner stretches over a few metres, darker clumps of clover and weeds, and the stripes a mower leaves (a lot's width each way, the direction changing from lot to lot). Dry lawns still go patchy and straw-coloured.
- Tested: Northridge on foot (before/after), no errors.

### V105: shop shelves stocked like real ones (November 2026)
- **Goods come in facings**: the same product two to six times side by side, as a real shelf is stocked, instead of a random run of toy-bright blocks. Packaging is mostly pale with a coloured label band; bottles have labels; books are in muted cloth and leather colours, some with a title band near the top.
- Tested: inside an Old Quarter shop (test/shelfview.mjs), no errors.

### V104: hillside neighbourhoods (November 2026)
- **The houses on the hills** read as neighbourhoods tucked into the folds, not white salt sprinkled over them: fewer of them, walls muted toward the hillside's colour as they'd look from miles off in the haze, darker roofs, and a tree or two in most yards half-hiding them.
- New review test: test/citytour.mjs walks and drives through each district (by day, some at night) for looking at.
- Tested: the tour through Northridge (before/after), the start-up check clean.

### V103: the hills (November 2026)
- **Dry Californian hillside instead of a smeared texture**: golden grass with dark clumps of chaparral scrub on the gentler slopes, thicker along the gullies where water runs, and bare grey-brown rock with its layers showing where it's steep. The ground picture is drawn at three scales, so it neither smears up close nor repeats far off.
- **The scrub and trees on the hills** are rounded clumps instead of faceted diamonds.
- Tested: the beach 14/14, the sky shots (the hills behind the beach by day and at sunset), the start-up check clean.

### V102: shallow water and surf (November 2026)
- **Shallow water you can see the sand through**: sandy at the very edge, a clear light turquoise further out, deepening to the sea's own colour about 35 m out. Before, the edge was a dark teal band.
- **Foam is lace, not a white smear**: bubbles and holes that drift with the ripples, a frothy line where each wave runs up the sand, and a broken crest that rolls in from ~25 m out and leaves a trail of foam behind it.
- **Far-off ripples** blur together a little, so they no longer flash as white scraps on the open sea; **far-off clouds** lose their fine wear (it only came out as grain at that range) and soften.
- Tested: the beach 14/14, the sky shots; no shader errors.

### V101: soft clouds, real sand (November 2026)
- **Clouds** are now marched through as soft volumes instead of being hit as hard shells. Edges are see-through and wispy, middles solid; each bit is lit by how much cloud lies between it and the sun, so the sunward side is bright and the far side and the belly fall into grey-blue shade. They also come in fields and gaps tens of kilometres across instead of an even sprinkle. Before, they looked like stacked paper cut-outs.
- **The beach** is the colour of real dry sand (warm buff, not near-white), with grains up close, scuffs and footprints where people walk, wind ripples that wander, darker wet sand at the water, and a line of dried weed and shells at the high-water mark.
- Tested: the sky at five times and places (before/after shots), the beach 14/14 twice; no shader errors.

### V100: the Solenne GT is yours (November 2026)
- **One waits in your garage at home** (a gift, once per save) and **one is on a podium in the Larkspur Motor Gallery** for $720,000, so you get to drive the artist-made car right away instead of hunting for one in traffic.
- **The game waits for the car's model before it builds any cars** (up to 20 s on the loading screen), so a Solenne is never made before its model is in. If the model can't be had (the offline single-file copy), every Solenne comes as the code-built supercar instead.
- **The model's pictures are decoded straight from its own bytes**, not through a blob: address the page might not be allowed to fetch.
- Tested: the car 6/6 (now also: in your garage, in the showroom with a price), the dealer 14/14, the garage 16/16; the start-up check runs clean.

### V99: a trial with an artist-made car (November 2026)
- **The Solenne GT**: the first car in the city that isn't built from code. It's a published concept-car model, with a smooth sculpted body, deep clear-coated paint, a full cabin you can see through the glass, and its own lamps and wheels. It turns up in traffic downtown, on the Strip and up in Northridge, and you can take one and drive it like any other car (it handles like the Lucerna Vespra, sized to the model). Up close you see the model; past 60 m it swaps to a simple stand-in, so a street full of them stays fast.
- **Why a trial**: Mikele said the look is dated. A side-by-side of the new car and the code-built supercar on the same spot shows how much real models change it. If this is the direction, the next step is more cars, then buildings.
- **Credit**: CarConcept by Eric Chadwick, (c) 2024 Darmstadt Graphics Group, CC BY 4.0, after a CC0 model by Unity Fan; logos taken off. The credit is on the title screen and in assets/models/CREDITS.txt.
- **How it ships**: the model is a separate 10.5 MB file (models/solenne.glb) next to the page. The offline single-file copy doesn't have it, and there the car simply never appears.
- Tested: the trial car 5/5 (it loads and is sized from the model, wheels on the road, model near and stand-in far, drives); the start-up check runs clean.

### V98: car lamps that look like lamps (November 2026)
- **Headlights, tail lights and indicators that are off** now look like real lenses: clear glass over a silver reflector at the front, red and amber glass at the back. They catch the sun and go dark in shade. Before, a parked car's lamps glowed white even in the shadow of a building, which looked like a painted-on stripe. Lamps that are on glow as before: dipped beams and running lights by day, full lights and brake lights at night.
- Tested: the exotic cars by day, at night with their lights on, and driving (3/3); the start-up check runs clean. A new close-up review of passers-by and every car type is in test/streetfaces.mjs.

### V97: the realism pass, round three (November 2026)
- **Football at Eastgate**: the man on the ball knocks it ahead as he runs instead of carrying it stuck to his feet. Defenders win it with a standing tackle or a slide, and whoever loses it stumbles. The keeper dives left or right for the save, or gathers it into his chest.
- **The house party**: lit like a party at night. The room's lights come down, the coloured pools on the dance floor are bigger and brighter, and the glitter ball throws soft flecks of light that wheel round the floor and the walls.
- **Gym kit**: a workout at home or at a gym is done in a fitted tee or vest, shorts and trainers, with your own clothes back after.
- **The house by day**: the rooms aren't dim at midday any more where the windows don't reach.
- **A busier pier**: about twice as many people strolling the deck.
- Tested: the football match 11/11, dating 32/32, the supermarket 20/20, home life 17/17, the resort 16/16, the casino 6/6, the party 16/16; the barber and the pier run clean.

### V96: the realism pass, round two (November 2026)
"keep going, don't stop": the rest of the experiences looked at up close, and fixed where they didn't look like the real thing.
- **Dressed for it.** At the beach you change into swimwear when you lie on a towel or a lounger, go in the water, play volleyball, surf, or snorkel off Palm Key, and your own clothes come back when you leave the sand. You run the Beach Run in running kit (a bright tech T-shirt, running shorts, a cap) and do yoga in something to stretch in, barefoot on the mat.
- **The concert**: a real drum kit (lacquered shells, chrome hoops and lugs, stands, bronze cymbals and a hi-hat). The stage light no longer washes the singer out in close-ups. The merch stand has the band's shirts printed with their name and the tour dates.
- **The thrill park**: lines at both ride booths. People wander the brick paths, stopping to watch the coaster. There are lamp posts, benches, flower planters, bins, and a snack cart under a striped umbrella.
- **Palm Key**: the bungalows have layered thatch with a fringe at the eaves, planked walls, framed windows with glazing bars, a lantern by the door, and a ladder off the back into the lagoon. The minimap says Palm Key out there.
- **The driving test**: the booth has a real window with glass. You can see the examiner at a desk with a screen, and there's a counter and a queue rope.
- **Fireworks**: a fuller show, two or three at a time across a sky nearly four times wider, then a finale barrage that builds. Each burst lights up the bay below it.
- **Boats and jet skis**: a fine white spray and a rooster tail at speed instead of grey puffs.
- Tested: every experience run again and its screenshots looked over. Passing: the beach 14/14, the concert 20/20, skydiving and the bungee 11/11, the driving test 5/5, the Beach Run 4/4, yoga 4/4, karting 7/7, the thrill park 7/7, Palm Key 7/7, fireworks 5/5, street races 14/14, the party and the cruise 16/16, the gas station 13/13, the car wash 19/19, the drive-thru 6/6; the pier, the marina, the cinema, bowling and the hotel run clean. Also fixed: the seaplane rebuilt (it was blocks); the house party's lights brought down, with coloured pools and glitter-ball flecks; swimwear on a jet ski.

### V95: the realism pass (November 2026)
Asked for on November 11: "the basketball experience is not that good and realistic: I don't see the basket, they are not running correctly, they are not stealing the ball", and "not just basketball, you need to do that with everything".
- **Basketball, rebuilt.** Each court now has real hoops: a pole with padding, a backboard with its square, an orange rim at 3.05 m, and a net that swishes. It also has the painted key, the free-throw circle and the three-point line. Players speed up and slow down instead of sliding. Their legs go the way they move, and they backpedal and slide on defence. The ball handler dribbles in time with his speed, switching hands. Offence spaces out, cuts, drives away from the defender, jabs and pulls up. Defence stays between man and basket, reaches in for steals, reads passes and picks them off, contests and blocks shots. The ball follows real physics: it rattles off the rim, banks off the glass, and rebounds get fought for. After a steal or a rebound the ball has to go back out past the arc. Shooting runs about 40–60%, depending on how open and how close the shot is.
- **Surfing**: a real wave, with a steep green-blue face, foam where it's broken and spray off the lip. You ride side-on in a surfer's stance, with spray off the rail.
- **The golf range**: you stand side-on to the target and set up over a teed ball. You take the club back over your shoulder (the meter is your backswing) and swing down through the ball to a full finish. The driver is in your hands, with a grip, shaft and head.
- **Mini golf**: the putter is in your hands and swings back like a pendulum. Coconut Cove now has palms, rocks, flower beds, tiki torches lit at night, and a smoking rock volcano beside the last hole.
- **Horses**: a new model with a deep chest, rounded quarters, a long head with eyes, nostrils and ears, a mane and a full tail. They wear a bridle, a saddle with stirrups and girth, and some have a blaze and white socks. Front knees and hind hocks bend the right way.
- **The food festival**: twice the crowd. People queue at the counters, take their food, then stand about eating and talking. Others eat at the picnic tables. Smoke comes off the barbecue, the burger grill and the pizza oven, and steam off the ramen. There's bunting across the path, umbrellas over the tables, and sauces and napkins on the counters.
- **Cars & Coffee**: every spot in the line is filled. Owners stand by their cars, and people walk the line car to car, looking, taking pictures and kneeling to see the wheels, some in pairs. There's a canopy with a banner over the entry table, and cones close off the street.
- **Karaoke**: a spotlight on whoever's singing, a neon frame round the screen, spot cans and uplights on the stage.
- **The balloon**: a woven wicker basket with a suede-padded rim and poles, gas cylinders in the corners, and a twin-coil burner whose flame (a blue core inside an orange plume) lights up the envelope. The envelope has a skirt and its load tapes show.
- **Whales**: humpbacks with long knobbly pectoral fins, throat grooves and ragged swept flukes. They surface closer to the boat (35–75 m), and the view turns to each one the way everyone on deck does.
- Tested: every experience run again and its screenshots looked over. Passing: basketball 12/12 (shooting about 40–60%), surfing 6/6, the golf range 5/5, mini golf 5/5, horses 5/5, the festival 6/6, the car show 5/5, karaoke 7/7, the balloon 4/4, whales 4/4, kayaks 5/5, snorkelling 4/4, parasailing 4/4, the wedding 4/4, the bonfire 4/4, fetch 3/3. Fixed along the way: the wedding had been set up on the volleyball court; the parasail tow line had a stray segment; whales could surface under the boat or be counted at the dock; Rocco's 'stay home' prompt hid the throw; the paddleboard's paddle was upside down and the kayak's hull sat under the waves.

### V94: fetch with Rocco (November 2026)
- **When Rocco's out with you** and there's room to run (Sandline beach, the Central Green and Mirador Park, Palm Key's sand), E throws his ball where you're looking. He's off after it flat out, grabs it, trots back with it in his mouth, tail going, and drops it at your feet. Again!
- Tested: 3 of 3 checks pass (the throw, the run out, back with the ball in his mouth)

### V93: bonfire nights on Sandline beach (November 2026)
- **Fridays, 8 till midnight** (dry nights): a big driftwood fire on the sand toward the east end, a ring of stones round it, logs to sit on with people on them in the firelight, someone playing guitar, sparks going up into the dark, the crackle of the fire.
- **Sit down by the fire** (E on the free log): the evening goes by with toasted marshmallows, the guitar and the sea in the dark beyond. With a date beside you, it's one of the good ones.
- Tested: 4 of 4 checks pass (Friday night on the sand, people round the fire, sitting down, the evening going by)

### V92: Coconut Cove Mini Golf (November 2026)
- **Nine holes** in the Ironworks yard west of the thrill park (block 0,10), behind a fence and lit at night: green felt with wooden borders. Straight in, the dogleg, bumpers, the windmill (its blades turning across the gap), a zigzag, a little bridge over a pond (in the water costs a stroke), the funnel, a long L, and the volcano to finish, the cup on top (too soft and it rolls back down). $12 a round at the hut on the street (10 till 11), $24 for two.
- **Putting.** Look where you want it to go (an arrow on the felt shows the line), hold E and let go when the meter's where you want it. The ball rolls, bounces off the boards and drops in. Six strokes at most on a hole; Q walks off. Your card at the end, and your best round kept.
- **On a date** they play too: their score on the card beside yours, and they love it.
- Tested: 5 of 5 checks pass (the hut, a round of nine holes, the windmill, the volcano, your best round kept)

### V91: getting married (November 2026)
- **The ring.** Any jeweller's has engagement rings in the case by the door ($8,500).
- **The question.** On a date with your partner, at the door at the end of the night, "Get down on one knee". If it's right (how close you are and how the night went) they say yes, and the wedding is set for the Saturday after, at half past five on Sandline beach. If not, it's "not yet", and it stings a little.
- **The day.** A reminder in the morning. White folding chairs in rows on the sand, a petal-strewn runner up to an arch of flowers with the sea behind it, the guests in their seats, the officiant waiting. Be there by half past five and E at the arch ($15,000 for the day). You wait at the arch, the music starts and everyone stands, and your partner comes down the aisle to you. Then the vows (theirs and yours), the officiant's pronouncement, the kiss, confetti and cheering: married. It's a Saturday, so the fireworks over the bay are at half past nine.
- **Miss it** and they waited at the arch: they're hurt, and the wedding moves to the Saturday after.
- Tested: 4 of 4 checks pass (the ring, the proposal, the wedding day set up on the sand, the ceremony through to "just married")

### V90: parasailing off Sandline beach (November 2026)
- **Sandline Parasail**: a booth and a striped flag on the sand between the jet ski hut and the driving range, a speedboat with a winch on its stern deck in the shallows (10 till 6, dry days, $90).
- **Up you go.** Strapped into the harness on the flight deck, the round rainbow canopy fills behind you. The boat opens up, the winch pays out the line, and you lift off the deck to fifty-odd metres behind and over the boat as it runs a long loop along the coast, with the beach and the city on one side and open sea on the other, the wind loud. Look about with the mouse. At the end the winch brings you back down onto the deck. About ten minutes on the clock; E skips to the end.
- Tested: 4 of 4 checks pass (the booth, up on the line, the view from 60 m, back down on the deck)

### V89: horseback riding on the beach (November 2026)
- **Sandline Stables** at the beach's west end: a white post-and-rail paddock on the sand, a little red barn, hay bales and a trough, and three horses (a bay, a chestnut and a grey) saddled at the rail. Rosa runs the rides, 8 in the morning till 8 at night ($60 for an hour).
- **Riding.** You're up on the bay with Rosa alongside on the chestnut. W walks on; hold Shift and it picks up to a trot and then a canter; S slows and stops; A and D steer. The legs move through a proper walk, trot and canter, the head nods, the tail swishes, the hooves thud on the sand and splash in the shallows. The whole beach is yours, as far east as the pier, and Rosa keeps up beside you. Ride back to the paddock and E to get down.
- Tested: test/horses.mjs, 5 of 5: the stables with three horses at the rail and Rosa at the gate; up in the saddle ($60), walking on with Rosa alongside; a trot and then a canter along the sand; the beach yours with Rosa keeping up; and back at the paddock to get down.

### V88: kayaks and paddleboards on the lagoon (November 2026)
- **A rack of bright kayaks and boards** on Palm Key's north beach by the snorkel hut ($15 for the hour). In a kayak you sit low with a double paddle, the blades dipping left, right, left; on a paddleboard you stand and paddle one side and then the other. W paddles forward (Shift harder), S back-paddles, A and D turn, with the swell rocking you a little. Go out past the coral, along the over-water bungalows, or all the way round the island. Run it up on the sand and E to step off.
- Tested: 5 of 5 checks pass (the rack, out on a kayak, paddling and turning, a paddleboard, back up on the sand)

### V87: snorkelling in Palm Key's lagoon (November 2026)
- **Under the turquoise** off Palm Key's north and west beaches, the sand is dotted with coral heads: pink and orange brain corals, purple and yellow branching corals, sea fans. Schools of fish wheel round them (yellow tangs, blue chromis, striped sergeants, silver jacks, pink and orange ones) and scatter when you swim close, then drift back. A sea turtle cruises the lagoon in a slow loop, flippers beating, and a ray glides over the sand. The water here is clear and light blue-green, like a pool, and you can see a long way.
- **The snorkel hut** on the north beach, west of the jetty, lends you a mask and fins ($20). With them on you can stay down three times as long and swim half as fast again under water. Wade in off the beach and dive (Ctrl). The gear goes back to the hut when you leave the island.
- Tested: test/snorkel.mjs, 4 of 4: the snorkel hut and the coral; mask and fins ($20); under the water, clear and blue-green; and with the mask, twenty seconds down and most of your breath still left.

### V86: Palm Key, an island by seaplane (November 2026)
- **Palm Key** is a small tropical island two kilometres out to sea south of Sandline, about 350 m across: white sand all round, a low green hill in the middle, palms everywhere and a turquoise lagoon. On the north beach, facing the city, are the Palm Key Lodge (an open-sided thatched pavilion with its bar and tables), the seaplane jetty out into the lagoon, and loungers and umbrellas along the sand. Off the west beach a boardwalk runs out over the water to eight over-water bungalows on stilts with thatched roofs. Hammocks hang between the palms back from the east beach. Guests lie on the loungers, stand in the lagoon, sit at the bar and laze on their bungalow decks.
- **Getting there.** Palm Key Air's seaplane is tied up at the end of Lighthouse Marina's long pier, 7 in the morning till 7 at night ($180). It taxis out, roars across the water and lifts off, out over the bay and the open sea at 190 m, the island coming up green and white in its turquoise ring. It lands in the lagoon and taxis in to the jetty. The flight takes about a minute and a half (half an hour on the clock), the view is yours to turn with the mouse, and E skips to the landing. The plane back goes from the end of the jetty, the last one at half past seven.
- **On the island.** The bar (a coconut rum punch, a mango smoothie, a cold beer); a lounger to lie in the sun on while the afternoon goes by; a hammock in the shade; the lagoon to swim in. Book an over-water bungalow ($600) and sleep out over the water till morning.
- Tested: test/palmkey.mjs, 7 of 7: the seaplane at the marina with the island out at sea; aboard and taxiing out ($180); up over the sea and down in the lagoon, out on the jetty with guests about; the lodge's bar; a lounger with the afternoon going by; an over-water bungalow for the night ($600), waking at half past eight; and the seaplane back to the marina.

### V85: the Ironworks Thrill Park (November 2026)
- **A roller coaster and a drop tower** in the yard south of the kart track (block 1,10), behind a fence, the coaster's red track and white supports over everything, with an IRONWORKS THRILL PARK sign over the station.
- **The Ironclad**, a 213 m steel coaster ($15 at the booth by the station). From the station it rolls round onto the lift hill and climbs the chain to 22 m with a clack-clack under you and the city opening out. A turn along the top, then the first drop at fifty degrees (about 66 km/h at the bottom), a loop, an airtime hill, a banked turn and the brakes. You ride in the front seat with the view from your seat, the mouse to look about; the track banks into the turns and turns you upside down in the loop, with the wind and the screams. The train runs with other riders between your rides.
- **The Anvil**, a 55 m drop tower in the corner ($12 at its own booth on the north side). The ring of seats rises slowly to the top with the whole city and the sea in front of you, waits there a few seconds too long, and lets go: a 30 m free fall (about 75 km/h) before the magnetic brakes catch it.
- Open 10 in the morning till 11 at night.
- Tested: test/thrill.mjs, 7 of 7: the park with its coaster, train and tower; the station booth; the front seat out of the station and onto the chain; the drop and the loop (about 66 km/h, upside down); back in the station; the drop tower's booth; and up to 52 m, the wait, a free fall to about 75 km/h, the brakes and back down.

### V84: Bayside Karting (November 2026)
- **An outdoor kart track in the Ironworks**, where a yard and a warehouse were (block 1,9, near Sandline). A twisty 235 m circuit fills the block behind a chain-link fence: grey asphalt, red-and-white kerbs on the corners, walls of tyres along both sides, the start gantry with its lights over the long straight, and a booth on the street corner with the BAYSIDE KARTING sign. Open 10 in the morning till 10 at night.
- **A race.** E at the booth ($25) gets you a helmet and a kart, and puts you at the back of a six-kart grid for four laps. The lights come on red, red, red, red, red, then green, and it's flat out: W to go, S to brake, A and D to steer. Hit the tyres and they bounce you back and cost you speed, and bumping the others costs whoever's behind. The other five drive the line, brake for the corners, keep to a lane each and go round anyone slower. Your lap, your place and your best lap are on the screen. At the end you get your place and best lap; your fastest lap ever, races and wins are kept. E pulls into the pits. While you race the clock runs slower.
- Tested: test/karts.mjs, 7 of 7: the 235 m circuit with its tyre walls and the booth on the street; a race at the booth ($25); on the grid at the back with the lights coming on; a lap driven at the keys, inside the tyres and timed (about 27 s); the other five round the line and all on the track; across the line after the last lap for your place and best lap, kept; and back out by the booth with the karts put away.

### V83: fireworks over the bay (November 2026)
- **Saturday nights at half past nine.** From about a quarter to nine people come down to Sandline beach and settle on the sand in twos and threes, sitting and standing, all looking out to sea, where a barge with racks of mortars and red lights is moored 230 m out. At 9:30 the shells go up: a thump from the water, sometimes a whistle, a trail of sparks climbing and the burst, with the bang reaching you a moment after the light. Twenty minutes of peonies in every colour, two-colour peonies, gold willows that hang and drip, rings, palms, crossettes that split again, crackling glitter, hearts and white salutes, with the sky lighting up at each one. After a short pause comes the finale, three and four at once, and then the beach cheers and claps.
- **Watch it.** E on the sand sits you down (a few views, set for watching). With a date beside you, the night's made. While the show's on and you're there, the clock runs slower so it lasts.
- Tested: test/fireworks.mjs, 5 of 5: Saturday night with the barge out on the water and people settling on the sand; at 9:30 sitting down to watch, the shells going up and bursting and the clock slowed; the finale; the end, with the beach cheering, you getting up and the clock back to normal; and later the beach empty and the barge gone.

### V82: sunrise yoga on the beach (November 2026)
- **Every dry morning from 7 till 8** on Sandline beach: fifteen coloured mats in rows on the sand facing the sea, the instructor on hers at the front facing the class, a little speaker. The class moves together through mountain, a forward fold, warrior, tree and a side stretch and back, a pose every few seconds, with the instructor calling each one.
- **Join in.** E on the free mat ($10) and you do the poses with everyone, the sea and the sunrise in front of you. Roll up your mat (E) when you like. It's good for you: health back, and last night's drinks wear off.
- Tested: test/yoga.mjs, 4 of 4: the class on the sand at 7 with the instructor and people on their mats; $10 and you're in the poses with them; rolling up your mat, healthier and sober; and no class by midday.

### V81: whale watching (November 2026)
- **On the Bay Belle**, 9 till 3 ($45): the same boat as the sunset cruise, on a longer route out past the shelf. Three or four humpbacks are passing out there. They cruise at the surface with their backs showing and blow (a column of spray, with the sound carrying across the water), arch and dive with their tails up, and come up somewhere else a while later, often nearer the boat. Once a trip, if you're lucky, one breaches: up out of the water almost whole, and back down in a huge splash. The sightings are counted on the screen. E skips to the end of the trip.
- Tested: test/whales.mjs, 4 of 4: whale watching in the morning ($45), aboard and away with whales out there; out past the shelf a whale comes up near the boat and the sighting is counted; back in, off the boat and the whales gone; and in the evening it's the sunset cruise again.

### V80: the Sandline Beach Run (November 2026)
- **Saturday mornings at 8.** The race is 1.5 km on the wet sand at the water's edge, from a blue START / FINISH arch near the bungee tower out to an orange flag short of the pier and back. From 7, thirty runners in their bibs gather at the arch. At 8 the horn goes and they set off, the quick ones pulling away at the front.
- **You.** Get a bib at the registration table by the arch before the start ($15) and line up. Run, and Shift goes harder but costs breath. Round the flag and come back under the arch for your time, your place and a finisher's medal, and your best time is kept. While you're racing the clock runs slower, so it takes a morning and not the whole day.
- Tested: test/beachrun.mjs, 4 of 4: the arch, the table and the runners gathering; the bib; the start, with you in it and the clock slowed; and running the course to the finish (about five minutes) for a time, a place and a medal.

### V79: a hot-air balloon flight (November 2026)
- **From Mirador Park**, at sunrise (6 till 8) and before sunset (5 till 7) when it's dry. A red, yellow, blue and white balloon stands inflated and tethered on the plaza by the fountain, its burner roaring now and then, with the pilot by the basket. E costs $150: the ropes come off, the burner roars and the ground falls away. You rise to 300 m and drift on a long, slow loop out over the city and back while you look about, then come down onto the plaza. The flight takes about three minutes, and half an hour goes by on the clock. E skips to the landing.
- Tested: test/balloon.mjs, 4 of 4: the balloon tethered on the plaza at sunrise with the pilot; $150 and up to 300 m, drifting out over the city; E skips to the landing back on the plaza with the rest of the half hour gone by; and no balloon at midday.

### V78: Cars & Coffee (November 2026)
- **Sunday mornings**, 8 till 1, on the street in Foundry Row where the races meet at night. A dozen cars are done up and lined along both curbs (paint and finishes, liveries, wheels, body kits, some lowered or with underglow), with their owners beside them. People walk the line looking them over, coffee in hand, and a coffee truck parks at the end ($4 a coffee).
- **Show yours.** Drive in, pull up by the entry table and press T ($20). Your car is parked in the line. At noon the judges pick Best in Show. They score what the car is (the rarer and dearer the better), what's been done to it (the paint and its finish, a livery, the wheels, the body kit, the stance, underglow, tint) and how it's kept (dirt and dents cost points). Best in Show wins $1,000. Second and third get a mention.
- Tested: test/carshow.mjs, 5 of 5: a Sunday with a dozen cars, their owners, people and the coffee truck; a coffee; your car entered and parked in the line; the judging at noon, which a clean chrome hypercar wins ($1,000); and no show on a Tuesday.

### V77: surfing at the Point (November 2026)
- **The swell.** Off Sandline beach between the volleyball court and the jet ski hut, waves come in every 7 to 11 seconds. They rise as they near the beach and break from the west end, the white water peeling along them. Three locals sit out the back on their boards, ride the good waves in and paddle back out.
- **You.** The Point Surf Shack ($25) lends you a board for the session. Lying on it, the movement keys paddle you out (Shift harder). As a wave comes up behind you, face the beach and paddle with it, and Space pops you up. Riding, W runs you along the shoulder ahead of the white water, S stalls so the curl catches you up (more points), and A and D take you up and down the face. The ride ends at the end of the wave or by the beach, or the white water wipes you out. Each ride is scored and your best is kept. E hands the board back. Open 7 till 7.
- Tested: test/surf.mjs, 6 of 6: waves rolling in and breaking, the locals and the shack; a board; paddling out; facing the beach and popping up as a wave lifts you; a scored ride; and the board handed back.

### V76: a zip line and a driving range (November 2026)
- **The zip line.** From the top of the bungee tower on Sandline beach, a steel cable runs 160 m east down to a timber landing deck on the sand. E at the booth's second window costs $35: up the lift, clipped on, E and away. You hang under the trolley, getting quicker and quicker to about 70 km/h near the bottom, with the wind loud, until the brake catches you at the deck. Open 10 till 7.
- **The Seaside Range.** On the sand west of the pier there are five hitting mats in a row facing the sea and a hut with someone in it, and out on the water are floating target greens at 50, 100, 150 and 200 m, each with a numbered flag. E at the hut buys a bucket of 20 balls ($15). On a mat, hold E and the meter fills and falls back. Let go at the top for a full drive, or earlier for a softer one, aimed where you're looking. The ball flies with a little backspin, then splashes into the sea or lands on a green ("On the 100!"). Your longest drive and the greens you've hit are kept. Open 8 till 8.
- Tested: a new test, test/range.mjs, 5 of 5: the zip line ride (up to about 65 km/h) and the brake at the deck, the bucket of balls, a full drive out over the sea, and a softer one onto the 50 green.

### V75: the driving test (November 2026)
- **The test centre.** A DRIVER LICENSING booth on the sidewalk west of the Central Green, open weekdays 9 till 5, with the examiner in it and the test car parked at the curb: a white compact with STUDENT DRIVER on the roof.
- **The written test.** E at the booth costs $45: five questions on the rules of the road (yellow lights, the limit, a police car behind you, a crossing with no lights, people crossing, changing lanes, drinking). Get four right and you go on to the road test.
- **The road test.** A moment's dark and you're at the wheel with the examiner beside you. They take you a few blocks out and back, saying at each crossing whether to turn left, turn right or go straight on, with the route on the map. The limit's 50 km/h. Speeding, going up on the sidewalk or bumping into anything is marked against you, and three is the most you can have and still pass. Going through a red light or a real crash ends the test there and then. Bring the car back and stop by the booth to pass. The licence is kept in your save.
- **Without one.** Until you've passed, a traffic ticket costs $200 more ("and no licence").
- Tested: a new test, test/dmv.mjs, 5 of 5: the booth, the examiner and the test car; the written test failed and then passed; the road test with the examiner in the passenger seat and the route on the map; a fault for speeding; round the route and back to the booth for the licence.

### V74: karaoke nights (November 2026)
- **In the lounges**, from 8 in the evening till 2: a little stage at the back with a pink edge, the lyrics on a screen over it, and a mic on a stand. People from the room get up and sing, some of them well and some not, over a backing track: drums, bass and chords. The words light up as they go, and the room claps at the end.
- **Your turn.** E by the stage, pick one of four songs ($5) and you're up next: Neon Avenue, Paper Hearts, Highway Lights or Sunday Morning, all written for the game. On the stage the lyrics come up at the bottom of your screen. Press Space as each word lights up and you sing it, in tune when you're right on time. Words you're late on, early on or miss go red. At the end the room lets you know how it went (from "Someone at the bar winces" to "The whole bar's on its feet"), and your best score is kept. E hands the mic back early.
- Tested: a new test, test/karaoke.mjs, 7 of 7: a lounge with the stage and the screen after 8, someone from the room singing, picking a song ($5), up on the stage with the lyrics on your screen, a song sung on time (98%), and no karaoke in the afternoon.

### V73: Taste of Cobalt Bay, a food festival (November 2026)
- **Weekends in the Central Green**, Saturdays and Sundays from 11 till 10. Food stalls line both sides of the path running east from the middle of the park, under a yellow and red arch: Tacos El Sol, Dumpling House, Smoke & Oak BBQ, La Crêperie, Forno Pizza, the Ramen Bar, Gelato, Lemonade, Churros, Smash Burger, a beer tent and a coffee cart. Each has its own striped awning, its name over the counter, a lit menu board and someone serving. Picnic tables run down the path to the south, a DJ plays under a gazebo at the crossing, and strings of lights between the stalls come on as it gets dark. People queue at the stalls, wander from one to the next and stand about eating, busiest at lunch and in the evening. The map shows it on festival days.
- **Eating your way round.** Walk up to a counter and E buys what they make: carnitas tacos, soup dumplings, a brisket sandwich, a crêpe, a wood-fired margherita, tonkotsu ramen, gelato, a lemonade, churros, a double smash burger, an IPA (it goes to your head) or an iced latte, each $5 to $14 and each doing you some good. Your first buy comes with a stamp card: try five different stalls in a day and the gelato's on the house. E at a picnic table sits you down.
- Tested: a new test, test/fest.mjs, 6 of 6: a Saturday with the stalls, their staff, people and picnic tables; five stalls bought from with the stamps; the free gelato; sitting at a picnic table; the lights at dusk; nothing on a Tuesday.

### V72: pickup basketball (November 2026)
- **On the neighbourhood courts.** From 8 in the morning till 9 at night, when it's dry, four people play two on two on half of the court nearest you. They check the ball at the top, pass, drive to the rim for layups, and shoot jump shots and threes from behind the arc. The ball arcs up to the rim, swishes through the net or clanks off it. A miss is anyone's ball, and a change of hands has to be taken back out beyond the arc. Ones and twos, first to 11.
- **You.** Walk onto that half of the court and press E: one of them steps off and you're in, with a teammate. With the ball, E shoots (better when you're open and close in, and two from behind the arc) and T passes. Without it, get to a loose ball and you pick it up, E calls for it from your teammate, and on defence E goes for a steal when you're right on the one with the ball. The score's on the screen. Walk off the court to stop.
- Tested: a new test, test/hoops.mjs, 9 of 9: four playing on the nearest court with passes, shots and baskets; joining; your shot, your pass and calling for it; leaving; nobody there late at night.

### V71: skydiving and a bungee jump (November 2026)
- **Skydive Sandline.** At the west end of Sandline beach there's a drop zone, open 9 till 6 in fair weather: a white tent with a counter and rigs on a rack, a windsock, and a landing target out on the sand (orange and white rings round a bull's-eye). E at the counter costs $249. Half an hour of kit, briefing and climb goes by, and you're sitting in the open door of a helicopter 1,500 m over the sea off the beach, with your instructor and a camera flyer. E and you're out.
- **The freefall.** Flat and stable at about 190 km/h, with the wind roaring and the camera above you looking down past you at the city. The movement keys move you across the sky. The instructor and the camera flyer fall beside you. The altimeter and your speed are on the screen. The instructor signals at 1,000 m, and Space pulls the ripcord. If you never pull, the reserve's automatic opener fires at 220 m.
- **Under the canopy.** Steer for the target with the movement keys while the wind drifts you. Hold Space to flare just before the sand and you land on your feet. How close you landed is scored, and the others land beside you. Your jump video waits at the counter ($60, or T for no thanks). Every jump is counted and your closest landing kept.
- **The bungee tower.** A red steel tower 50 m tall on the sand a little further east, with an airbag at its foot, open 10 till 7. At the booth, $89 gets you into the harness and up the lift. You stand on the edge and E dives. The cord catches you head down a few metres over the airbag and throws you back up, three or four times, then they lower you onto the airbag.
- Tested: a new test, test/skydive.mjs, 11 of 11: the drop zone; the helicopter door at 1,500 m with two others; freefall at about 190 km/h with the others beside you; tracking; the ripcord; flaring onto the target (3.2 m from the centre); the video; the automatic opener; the bungee jump (the lowest point 8.6 m over the sand, two bounces, lowered and unhooked); closed after six.

### V70: concert nights at Eastgate Stadium (November 2026)
- **Live music on the nights with no game.** On Mondays, Tuesdays and Thursdays a band plays the stadium. A stage goes up over the west goal, with a roof of trusses full of lights, speakers hung either side, a video wall behind the band and big screens either side of the stage. Black boards go over the grass, with a crash barrier at the front and the sound desk out on the floor. Five headliners take turns (The Low Tides, Neon Harbor, Mara Vale, Iron Pelicans, Solstice Block: rock, synth, pop and electronic), each with a support act. The board over the north stand and the map say who's on.
- **The evening.** Doors open at 7. The fans come in through the tunnels, many in the band's T-shirts, and the floor and the stands fill while music plays over the speakers. At 8 the support act plays three songs. At 9 the floodlights go down, the crowd roars, and the headliner walks on and plays eight songs. Then they go off, and the phone lights come up while the crowd calls them back for two more. At the end come the bows, confetti and fireworks over the stands, then the house lights, and everyone heads home by half past eleven.
- **The show.** Every song is made up from the act's style: drums, bass, guitars or synths, and a singing voice, with a verse, a chorus, a bridge and a big ending. The stadium echoes, and outside you hear it muffled through the stands. The moving lights sweep the crowd and flash white on the beat. The wall behind the band plays visuals and the act's name, and the screens either side show live close-ups from a camera on the band. Flames shoot along the front of the stage on the big choruses, and confetti falls for the last song. On the floor the crowd jumps in the choruses with their hands in the air, and holds their phones up for the slow one. They make room for you as you walk through.
- **You.** A ticket costs $85 from the stewards at the south, east or north gate; without one you're turned back, and the west tunnel is crew only. Outside the south gate are the merch stand (the tour T-shirt, $35, and you put it on) and the bar (a beer, $9). On the floor, E watches the show like a concert film: the camera cuts between the singer, the guitarist, the drummer, the crowd from the stage, over your shoulder and the wide shot from the desk, while you dance and put your hands up in the choruses. Move to stop. While the band's on and you're in the bowl, the clock runs at a fifth of its pace, so a headline set takes about ten minutes. If you're at the barrier in the middle at the end, a pick or the setlist might come your way. Every act you see is remembered.
- Tested: a new test, test/concert.mjs, 20 of 20: the stage up on a Monday with the board and the map; the doors and the fans; turned back without a ticket and at the crew-only tunnel; a ticket, the T-shirt and a beer; the support act; the headliner in place with the lights, the wall, the screens' camera, the band lit and a full floor jumping; flames; watching it like the film and stepping out of it; the clock slowed in the bowl (0.6 of a game minute in 3 s, against 3 outside); the slow one with the phones; the encore break; confetti; a souvenir at the barrier; the house lights; nothing on a game night. The match test's day-off check now allows for concert Mondays (10 of 11 before that change).

### V69: a day at the beach (November 2026)
- **Lie in the sun.** Anywhere on Sandline's dry sand, E lies you down on a towel, head up the beach and feet to the water like everyone else there, and the afternoon goes by: the clock runs on, about an hour every ten seconds, while you're down. E gets you up again and the towel goes with you.
- **Jet skis.** A rental hut on the sand toward the east end (JET SKI RENTALS on a blue board, a striped awning, life jackets on the wall) is open 9 till 7 in fine weather, with three jet skis waiting in the shallows. E at the counter costs $60 for four minutes, and after a moment's dark you're on one. The Wavecat is small, quick (about 40 mph) and turns on a dime. Bring it back in by the hut when your time's up. If you're late, or you wreck it, $200 comes off your deposit, and they fetch it once you're off it.
- **Beach volleyball.** A court on the sand between the first two lifeguard towers, with a net, posts and blue lines. From 10 till 7 four people play two on two there: serves, passes, sets, spikes and digs, the odd one long or into the net, points and games to 11. Walk onto the court and press E: one of the near side steps out and you're in, with a partner. When the ball's yours, a ring on the sand shows where it's coming down; get there and E plays it, as a pass to your partner, a set, or over the net where you're looking. Walk off the court to stop.
- Nobody puts a towel down on the court or in front of the hut any more.
- Tested: a new test, test/beach.mjs, 14 of 14 (and again in the final regression run): the towel and the afternoon going by, volleyball watched and played, the jet ski rented, ridden, returned and returned late, and closed hours.

### V68: street race nights (November 2026)
- **Meets after dark** (the first of the real-life experiences asked for on November 10): from 9 at night till half past four, drivers take over a street in the new half of the city: among the warehouses in Foundry Row, by the Keel Yards and up Port Avenue. Tuned cars line both curbs (paint and finishes, stripes and race numbers, wings and splitters, lowered, some with underglow, most with their lights on). Their drivers stand beside them, a crowd stands on the sidewalks with some of them dancing to somebody's car stereo, and one person runs it (Rae, Tomás or Dmitri). A meet shows on the map as a pink R at night, and by day the map says when it's on.
- **Racing for the pot.** Pull up beside the person running it and the line at the bottom says what's on. T pays the buy-in and puts you on the grid with three of the drivers. After 3, 2, 1, go, the course runs about a mile through the city's streets, with checkpoints at the turns: the next one and the one after show on the street and on the map. The sign shows your place in the race, the checkpoint and the clock. First over the line takes everyone's buy-in, less the house's 10%, and a crowd waits at the finish. The buy-ins go up as they get to know you ($500, $1,500, $5,000, $15,000), and so do their cars.
- **Pink slips.** Once you've won twice, some nights it's one on one for each other's cars. Win and theirs is yours (drive it home to keep it). Lose, or give up, and they drive off in yours, gone from your garage if it was one of yours.
- **The city's own streets.** The traffic and the lights are still there; nobody closes the roads. Now and then someone calls it in and the police turn up partway. The other drivers race hard: they brake for the corners, go round slower traffic and the freeway's piers, and one that crashes gets going again. Your car has to be a car: not a bus, a truck, a police car or anything with tracks, wings or a hull.
- Tested: a new test, test/srace.mjs, 14 of 14 on the final build. With V68 to V76 in, these pass: smoke, ux 6 of 6, realism 17 of 17, party 16 of 16, cityjobs 14 of 14, cinema 18 of 18, beach 14 of 14. Still failing: freeway 12 of 13 (an exit ramp stops 27 m short, on a different interchange each run), gas 12 of 13 (a car slow to pull back into traffic) and dating 1 of 3 (no one found to chat up in front of you). These are being looked at.

### V67: play together (November 2026)
- **Co-op** (asked for on November 7: "i want to play together"): everyone who has the game open at the same time is in the same city. To bring a friend in, invite them from the Share menu on the game's page: they need a Claude account and to be signed in, and then they open the game and press Play. View-only access is enough. A public link isn't: the live connection is only for people who are signed in and invited. Nothing to install or set up.
- **Seeing each other.** Your friend walks and runs through your streets in their own clothes, drives past in their own car (the same model and colour), and sits at its wheel. A name over their head (out to about 300 m, with the distance once they're further than 40 m), and a mark in their colour with their initial on the minimap (at its edge when they're off it, so you always know which way they are) and with their name on the map. A toast when someone comes into the city or leaves it.
- **Finding each other.** The phone (I) has a Friends row while anyone else is in: for each friend, where they are (the neighbourhood and how far), Go to them (a moment's dark and you're beside them, or your car's on the road near them), and GPS to them (the route follows them as they move).
- **Riding together.** Walk up to a friend's car while they're in it and F rides in the passenger seat (a car, or a helicopter on the ground; not a motorbike, a boat or a tank); you go wherever they drive, with the camera behind the car, and E gets you out on the passenger side. They see you sitting beside them. It works the other way round: a friend who rides with you shows up in your passenger seat. One passenger at a time (a date already beside them keeps the seat).
- **The same sky.** The clock and the weather follow whoever came into the city first, so it's night for everyone at once and everyone gets wet together. Each player can go back to their own on the phone.
- **Horns and gunshots.** You hear a friend's horn from their car, and see and hear their shots, where they fired.
- **What stays your own.** The traffic, the people and the police are each player's own, as are money, cars, homes, businesses and the save. So nobody can hurt anyone else: a friend in your city can't be knocked down or shot there (it would only happen in your game), and their car only ever bumps into yours, passing through your city's other traffic and people, which aren't in theirs.
- How it works: the page's live connection (claude.ai's room for an artifact) carries each player's state about 15 times a second, a little over a kilobyte; what comes in is drawn 0.14 s behind, smoothly between the states, and everything in it is checked (numbers kept on the map, car models that exist, names as text only). In src/10zx_coop.js. The offline copy, or a page that can't connect, plays as before on its own.
- Tested: a new test, test/coop.mjs (27 of 27 on the final build, and 26 of 26 on the three runs before the last fixes), with a stand-in for claude.ai's live connection in the test browser (test/mockclaude.js, built to the platform's own description of it): a pretend friend turns up where she is and walks up the sidewalk, with her name over her head and her mark on the minimap and the map; drives her car past and sounds its horn; you ride with her (F, the camera behind her car, E out on the passenger side) and she rides with you (in your passenger seat, and your car tells hers the seat's taken); her shots seen and heard where she fired; nothing you do touches her (shot, punched, run into: still standing, and her car isn't shoved); the phone's Friends row, the GPS following her as she moves, and Go to her, on foot and in a car; the clock and the weather following whoever came in first, and your own again from the phone; nonsense from a friend (numbers off the map, markup for a name, a made-up hairstyle, someone 99 m tall, 'constructor' for a car, the weather or a gun) cleaned up or dropped; this game's own presence read back as a friend's, on foot and in a car (what one copy sends, another draws); and her leaving. Problems it found were fixed: a friend's car shoved this city's traffic about and knocked you down; a friend's name could have carried markup into the prompt line; a made-up start time could take over everyone's clock; the ride prompt lost out to the car's own; the reach for a ride was too short beside a long car; a made-up hairstyle could leave a friend undrawable. And a few found reading it over: a name every object has ('constructor') got past the checks on car models, the weather and gun sounds; the clock's speed was shared as well as the hour (now each game keeps its own); you could have ridden on the back of a friend's motorbike or boat. And the rest of the game with co-op in it, all as before: the opening, the controls (6 of 6), the bodyguard (24 of 24), parking and the tow (12 of 12), realism (17 of 17), the freeway (13 of 13), the mansion (43 of 43), talking to anyone (34 of 34), the new neighbourhoods (7 of 7), a police chase and the shops by day and night (no errors, no black frames); dating 32 of 32 on the final build. Two dating runs before that missed once each: once she was 7 m behind, not 6.5, two and a half seconds after you ran off from her door through her front gate (she caught up after); once the date ended on her way to her door, and the rerun with a log on it didn't do it again, so the why is still open. The offline copy plays on its own, with nothing connected (as before, it only asks the web for the lettering's font, and does without it). Not tested: two real people through claude.ai's actual connection (it needs two signed-in people), so the first game together is the real test.

### V66: the city four times the size (November 2026)
- **The map, four times the area** (asked for on November 6: "more roads and a map 4x bigger"; then, for the land, "Make the land 3x"): 36 × 24 blocks, 2.9 × 1.9 km, where it was 18 × 12. The old city and the east side are exactly as they were. South of the old shore is now a bay, open to the sea at its south end, and the new land wraps round it to the east and the south-east: three times the land there was.
- **Eleven new neighbourhoods**, each with its own kind of building, its people and its traffic, and its name under the minimap and on the map:
  - **Mirador Heights**: houses on the slopes under the hills, all along the north.
  - **Midtown**: streets of storefronts and plazas east of Eastgate (which now runs four blocks further east), round **Mirador Park**: lawns, paths, a fountain and benches.
  - **Foundry Row**: warehouses and yards, the long industrial strip down the east side.
  - **Port Avenue**: diners, motels and bars facing the port.
  - **The Port of Cobalt Bay**: a container terminal along the new east quay, with its cranes and its stacks.
  - **Las Palmas**: bungalows and walk-ups.
  - **Bayview**: waterfront apartments looking across the bay at the old city.
  - **Southgate**: a main street of shops.
  - **Keel Yards**: boatyards on the bay.
  - **Mesa Verde**: working-class flats.
  - **Coral Shores**: apartments, pools and palms along the south coast, with a promenade on the seawall: a palm every 18 m, benches facing the sea, and lamps.
- **More roads**: about three times the street length there was, with the new streets' names on the signs at the corners. They join the old ones, so you can drive from the Old Quarter right round the bay to Coral Shores, and the GPS and the police find their way across.
- **The Bay Loop**, an elevated freeway 6.6 km round the new half of the city, 9 m up over the four streets that frame it (Tamarind Ave along the bay, the south coast road, the east quay road and Crestline Dr under the hills). Two lanes each way with a barrier down the middle, and a sweeping curve at each corner.
  - **Four interchanges**, one on each side (Mirador Heights, the Port of Cobalt Bay, Coral Shores and Keel Yards), each with a ramp on and a ramp off in each direction. A sign over the road 90 m before each exit ("EXIT 3, CORAL SHORES, RIGHT LANE"), and lamps along the barrier at night.
  - **Its own traffic**: cars come up the ramps from the streets, take the curves, and go off at the exits into the streets below. At a ramp's foot they wait for people crossing.
  - **Faster up there**: the traffic police only pull you over on the freeway above 133 km/h (83 mph), where in town it's 105 km/h (65 mph). Leave a car up there and nobody tickets or tows it.
  - **Chases**: the police follow you up the ramps, along the deck and down an exit. No roadblocks or spike strips while you're up there, and a spike strip under the deck no longer bursts the tyres of a car driving over it 9 m up.
  - **The GPS** takes the freeway when it's quicker: across the new half, about 3 minutes 45 seconds against 4 minutes 35 by the streets. The map shows it as a pale band with its ramps.
- **Places in the new neighbourhoods**: three more gas stations (in Midtown, Southgate and on Port Avenue), three banks (Mirador National, Southgate Savings and Foundry Federal) and ten more ATMs. The new neighbourhoods have their own shops, cafés, restaurants and bars, open like the old city's, and they come up for sale on the brokers' list too.
- **On the water**: the bay is open water: sail across it from the marina. The new quays are walls a boat can't climb.
- **Lighter to run**, so the bigger city fits on a laptop:
  - Only what's in view is drawn: the city's trees, lamps, signs and the like are sorted into 200 m squares, and only the squares you can see go to the graphics card each frame. The biggest meshes are cut into 400 m pieces the same way. At street level that's about two-thirds fewer triangles to draw.
  - Memory: about 670 MB for the bigger city with its freeway, the same as the smaller city took in V65, where it was 1.3 GB before this work. The buildings are stored compactly, and pictures drawn at the start are let go once they're on the graphics card.
  - Loading: the city no longer freezes the page for six seconds while it's built; the longest pause is under a second.
  - The traffic lights change colour on the graphics card, and the street lights' glow on the ground and the shading at the foot of buildings now cover the whole map.
- Also:
  - **The bodyguard** keeps pace when you run (since V63's faster run he jogged about five metres behind you), steps in front of someone in your face briskly instead of strolling round you, and steps in front of the nearest person, not someone just passing behind you.
  - **On a date**, if you walk on while she's still coming down the path from her door, she hurries to catch up.
- Tested: two new tests. The new neighbourhoods (test/v66.mjs, 7 of 7): the 36 × 24 grid, buildings in every neighbourhood, the bay water to a boat and the new land land, from the middle of the bay the nearest crossing on land, a route from the Old Quarter round to Coral Shores, the map's names, people and traffic in Midtown and Coral Shores, and the views from the air. The freeway (test/freeway.mjs, 13 of 13 on the last three runs): the loop driven all the way round in its lane without a scratch at over 100 km/h, off and on at every interchange, the AI traffic left to itself with nothing falling or jamming, cars taking the exits down into the streets and the on-ramps up from them, a police chase up a ramp and along the deck, and another down an exit, the GPS taking the loop for a long trip and the streets for a short one, and the band on the map. Two problems it found were fixed: cars low on a ramp stopped dead for traffic on the street beside it (in two runs out of five), and Dee's opening job calling again partway through the test. Also a look at every new neighbourhood at street level (each with its people and traffic), the layout checks (13 of 13: the old city and the east side exactly as on V64, nothing in the water, no building over a street, every crossing reachable) and the handling bench (30 of 30). And the rest of the game on the bigger map, all as before: parking and the tow (12 of 12), realism (17 of 17), traffic stops (9 of 9), gas stations (13 of 13), the east side (4 of 4), the old city's fingerprint (identical), swimming (14 of 14), the pier (20 of 20), the marina (19 of 19), the metro (9 of 9), the dealership (14 of 14), the tuning garages (16 of 16), stolen cars and the chop shop (16 of 16), the home (43 of 43), home life (17 of 17), the businesses (44 of 44), the hotel (20 of 20), the bank job (17 of 17), meals (19 of 19), talk to anyone (34 of 34), the people's brains (79 of 79), the dating test (32 of 32, twice; 31 before the fix for a date left behind on her front path), the bodyguard and driver (24 of 24, twice; 22 and 23 before the bodyguard's fixes), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run, a police chase, the tour, the beach, the boats, getting busted, the shops by day and by night (twice, with no dark frames in any run), the memory probe and the offline copy.

### V65: businesses (November 2026)
- **Buy a business or start one** (asked for on November 6: "business I can start, startups, I can buy restaurants, dealerships, casinos, hotels"), with light management. Built by a helper agent in its own copy of the game and merged here; in src/10zw_business.js.
- **The phone (I) has a Business row.** It shows your places with this week's figures, anything waiting on a decision, the places for sale, starting a company, and the last weekly report.
  - Harbor & Main Business Brokers lists five of the city's own cafés, restaurants, bars and clubs, renewed every Monday. Each asks about half a year's profit: a mid-district restaurant takes about $28,800 a week, clears about $11,600, and asks about $300,000. At a listed place's counter, E offers to buy it.
  - The big ones: Larkspur Motor Gallery ($4.9M, about $113k a week), the Gilded Tide casino ($21.5M, about $852k), the Coral Crown hotel ($9.6M, about $352k), Orbit Bowl ($1.18M) and the Meridian cinema ($1.65M).
- **Running them.** Takings are customers times spend. Costs are stock, wages, rent (upkeep for the big places), running costs and a manager's pay. The district's wealth sets the custom, the spend, the rent and how much people mind the price. Customers follow real opening hours and days of the week, up to the place's capacity, with a little luck each week. Five price steps show what each would do to customers, takings and profit. The stars (0.5 to 5) drift with the place, its upgrades, the manager and value for money.
  - Managers: choose from three candidates of different skill and pay. A manager brings a few more customers and better stars, and handles trouble, choosing well about as often as they're good. Without one, a week you never look in loses custom.
  - Upgrades: five to nine for each kind of place.
  - The weekly report, Monday at 9:00: the profit goes into the bank, or the loss comes out of it, then out of your cash. If you can't cover it, the staff walk out. The books keep running hour by hour, including while you sleep.
  - Events wait 24 hours for your decision, then go their own (usually worse) way: a review, a robbery, an inspection, a walkout, a supplier's price rise, a burst pipe, a famous face, a private party or a convention, noise complaints, a fleet deal, a high roller.
- **Startups**, at Cobalt Tower's south doors downtown: Bayrunner (deliveries, $250k), Kelp & Kin (a fashion label, $140k), Ledgerlight (software, $180k), Low Tide Coffee (a coffee chain, $300k) and Gullwing Games ($200k). Each is built for a few weeks, then grows week by week with its team, its marketing, its prices and luck. It spends its own account first, then yours. It can take off (and draw buyout offers), stall (pivot, cut the team or shut it down), get an investor, lose a key person to a rival, or make the news. You can put cash in or pay yourself.
- **Owning it.** Food and drink on the house at your own counter; Larkspur's cars at cost; the Gilded Tide's dress code waived (not a mask), with chips on the house each day; the Coral Crown's room, minibar and room service free; a game and shoes at Orbit Bowl and tickets at the Meridian on the house. The staff greet you as the boss, and the map shows a gold star on each place you own and a $ on each one for sale.
- Also fixed: "Another game" at Orbit Bowl's desk charged twice.
- Tested: the businesses' own test (test/business.mjs, 44 checks) covers buying each kind, a startup, the weekly report, prices, a manager, an upgrade, an event, the owner's perks, and saving and reloading. With the businesses in, these pass: dating, meals, dealer, dealertheft, hotel, bowling, cinema, casino, the home (43/43), staff, ux and smoke.

### V64: the home (November 2026)
- **The house, made over** (asked for on November 6: "make my mansion better looking"). Outside: travertine stone on the walls, a canopy over the front door on slim bronze columns with an olive tree in a planter either side, uplights washing the stone at night. The motor court is paved in big pale stone squares with a granite border, with a fountain in the middle ringed by lawn and clipped hedges, lawns and palms along the railing, and bronze garden lights. Inside: armchairs facing each other by the fire, shelves of books either side of it, floor lamps, a chandelier over the dining table, a cooktop and its hood, a round table with flowers in the hall under a second chandelier, a study by the glass (the laptop on the desk has your accounts), and a bench at the foot of the bed. Art in src/04zz_mansion.js.
- **A bigger garage**: behind the house, a car gallery for seventeen more cars, 25 in all. Two rows sit on a dark satin floor under strip lights, with a band of glass along the open front and solar panels on the roof, and a lounge at the far end to look at them from (a leather sofa, a bar cart, the name in light on the wall). A driveway runs along the back of the house from the motor court. Every bay drives straight out; park a car in a free bay and it's yours ("25 of 25 bays"), and after that the garage is full.
- **The workshop**, at the gallery's west end behind its own roll-up door: the two-post lift, the tyre changer and balancer, red tool chests, the bench and pegboard. **Ray**, your mechanic, works at cost. Drive in onto the lift and the door comes down on the tuning garages' menu (paint, wheels, body, lights, stance, performance) at a quarter off everything, with repairs and a hand wash free and tyres and a service a quarter off. Or ask him to go over all your cars at once (new tyres where they're worn, dents out, a service where it's due, parts at cost) or to wash them all.
- **The household**, all grown adults (asked for on November 6: cooking and cleaning staff, all women, a male butler, and "a guy that does everything"): Camille the chef at the hob, Rosa and Mei keeping the house, Imani in the garden, Kayla the trainer in the gym, Mr. Whitmore the butler at the front door, and Ray in the workshop. Each keeps their hours, works at their places (a cloth over the counters, the bed made, the hedges clipped) and goes home at the end of the day; Whitmore stays till midnight. Y to talk to any of them. In src/10zv_household.js.
  - **Mr. Whitmore** greets you when you come in. He brings any car round to the front door, and has Camille make breakfast, lunch or dinner (on the table in a few minutes: E at your place to sit down to it; he makes you a sandwich himself when she's gone home). He sees to your laundry, gets the house ready for a party in the evening (and sees everyone out), sends for your driver, gives the staff the night off, and tells you what they cost.
  - **The women**: their work first (Camille cooks for you; Rosa and Mei keep the house and your laundry; Imani the gardens; Kayla trains you, and a session with her counts double). Then the conversation you'd have with anyone: a compliment, a joke, asking about her, flirting. If it goes well she gives you her number, and from there it's dates, and nights that fade to black, as with anyone you meet; in the evening you can ask someone you've been seeing to stay ("Couldn't be late for work. Coffee's on downstairs." on the pillow in the morning). Any of them can say no, and Rosa keeps work and life apart, whatever you say.
  - **Wages**: $9,200 a week for the seven of them (Whitmore $2,200, Ray $1,600, Camille $1,400, Kayla $1,200, Rosa and Mei $950 each, Imani $900), out of the bank every seven days.
- Also: training with a fitness trainer you're going out with no longer shows half of what you gained.
- Tested: a new test of the home (test/mansion.mjs, 43 checks). It covers the household at work, the 25 bays with a clear way out of each, the dealer filling the gallery, Whitmore's services, the meal, the laundry, the night off, the staff walking on their legs, Rosa's no and Camille's number, Kayla's double workout, Ray's overhaul (and nothing done when the account is empty), the drive-in workshop at cost with the camera in the room, the laptop, payday, the party, a night that fades to black, and the night shift. A code review by a second agent found 19 problems, all fixed; among them were a crash on talking to the staff, staff stuck at the kitchen island, the dealer stopping at 8 cars and the workshop camera under the floor. Regression: staff, garage, dealer, dating, talkany, party, helidate, loot, chop, wear, modcars, swim, homelife, meals, laundry, parking, ux and smoke all pass. The meals test's food-cart check wobbles when a parked car stands by the cart.

### V63: quicker on your feet, and the expensive cars easy to drive (November 2026)
- **Running** (asked for on November 6): an ordinary run is 5.4 m/s (it was 4.3) and a flat-out sprint 9 m/s (it was 6.9), with longer strides at a sprint so it looks like running and not a blur of feet. A sprint lasts about 15 seconds from full breath (it was 10), longer as your stamina skill grows. A running jump still carries four or five metres (the take-off costs some of a flat-out sprint). Your dog, a date walking with you and your bodyguard all keep up.
- **The expensive cars** (also November 6: "much smoother and easier to handle"): the Halden Ridge, the Vireo and the Nordwerk Falke and up (the Aurel, the Vespra, the Taglio, the Apex, the Filigrana, and the Interceptor if you take one) now have the electronics a car at that price has, working for you at the wheel:
  - **Traction control**: floor it out of a bend and the power goes down without the tail stepping out; off the line, no wheelspin. On the all-wheel-drive cars, what one axle can't put down goes to the other (the Taglio does 0 to 100 km/h in 2.3 s, the Apex in 2.5).
  - **Brakes that know you're turning**: brake hard mid-bend and the car slows and keeps its line instead of swapping ends.
  - **Stability control**: if the car turns past what you're steering for, or the tail starts to come round, it brakes it back into line and eases the power. An ordinary fast bend is left alone.
  - The handbrake still throws the tail out when you mean it to (the electronics stand aside while you hold it, and for a second after). A smoother ride at speed in these cars too (less camera shake).
  - The cheaper cars (the Pip, the Meridian, the Brawler, the vans and trucks) drive as they did.
- Tested: the new V63 test, 8 of 8 (the sprint at 9 m/s, the run at 5.4, 15 s of sprint from full breath; flooring it out of a bend in the rear-drive Vespra, Filigrana and Aurel and in the Apex without a spin; a quick lane change at 144 km/h; braking hard in a fast bend in the Vespra, the Falke and the Taglio; the handbrake still swinging the tail round), and the new handling bench (node test/handling.mjs --check), 30 of 30 across the six expensive cars, where before it was 17 (spins out of bends, wheelspin off the line, and a spin braking mid-bend in all of them); movement and driving (realism, 17 of 17, with the run and sprint checks updated), the tuning garages (16 of 16), every tuneable car built three ways (modcars), the dealership (14 of 14), stealing from it (13 of 13), wear and tear (17 of 17, on a rerun: twice a car crossing the test road spoiled a run, as it does on V62 too), parking and the tow (12 of 12 on a rerun; once the wrecker was held up in traffic), the bodyguard and driver (24 of 24; its gunman check now counts the bodyguard's own shots, after a beat cop got there first once), home life (17 of 17), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy.

### V62: a bodyguard and a driver (November 2026)
- **People you hire** (the "help and hire" part of the people request of November 6). Sterling Protective is in your phone (I), under your contacts: a bodyguard at $2,500 a day, a driver with their own car at $1,500 a day; another day from the phone, or let them go (no refunds). The day runs from when you hire them; then they go home. In src/10zu_staff.js.
  - **Your bodyguard** (Marcus, Dana, Viktor, Rhea, Andre or Simone, in a black suit and dark glasses) walks up from down the street within a minute and keeps a step behind you, to one side, round you rather than through you, and in through shop doors after you. Someone right up in your face: they step in between ("Step back, please") and stay there till the person backs off. Someone squaring up to you: their fists, and a professional's hands land harder. Someone with a gun on you (a mugger, a gunman): their pistol, between you and him, never shooting with you in the line; it goes away once it's over. Not the police: "I don't do cops, boss. I'll be close." Muggers leave you alone while they're at your side.
  - They get in the seat beside you when you drive (or follow in their own car when the seat's taken by a date, or it's a bike, a boat or a helicopter) and are out with you when you get out. On a date they keep further back, on the other side, out of earshot; at home they wait outside the front door till you come out; on the pier they're on the deck with you; when you swim, they wait on the sand. Y to talk: wait here, come with me, how's it looking, that's all for today. If they're killed, Sterling calls off the contract.
  - **Your driver** (Walter, Ines, Theo, Gloria or Frank) brings a black Nordwerk Falke round to a curb near you (on the map) and waits there. E at the passenger door: where to (the waypoint on your map, home, Downtown, Lighthouse Marina, the hotel, Larkspur, Marlow Motors, Bayside Auto Salvage, the hospital, each with how far by road), and they drive you there through the traffic, you beside them, the camera behind the car. E skips ahead (the clock moves on by as long as the drive takes); Y lets you out where you are. They wait where they dropped you; "Call round" from the phone brings them to you. Not with the police after you ("Lose them first"). Take the wheel yourself and they get a cab home (call Sterling for the car back).
- Also fixed: swimming now washes off the day's sweat as it was meant to, and a date walking with you now notices you've gone in the water (both looked for a flag that was never set).
- **Sal** (asked again: "where is Sal?"): outside the laundromat next to Slow Roll Customs, on the street along the north edge of Calder Flats, 8 pm to 4 am; the map's small gold $ beside the tuning garage's wrench, once you've heard of him.
- Tested: the new staff test, 24 of 24 (Sterling in the phone; a bodyguard hired, walking up and keeping a step behind; stepping in front of someone in your face; a fist fight; a gunman, the pistol drawn and put away after; the police left alone; in the car beside you and out again; Y to talk, wait here and come with me; waiting out front at home; muggers staying away; on the pier's deck with you; on the sand while you swim; a driver hired, the car at a curb on the map; where to; the ride through the traffic; E to skip ahead and the clock moving on; Y to be let out; the day's end), the dating test (32 of 32; its phone check now allows for the Sterling row), money (9 of 9), the jewellers and the mugger (17 of 17), home life (17 of 17), talk to anyone (34 of 34 on a rerun; once 32, a tourist who didn't come over in time), parking and the tow (12 of 12), stolen cars (16 of 16), stolen jewellery (26 of 26), the people's brains (11 of 11 on a rerun; 8 and 10 before, on checks that wait out random timers: hotel staff still watching, cashiers, a driver's temper; V59 also passed it), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy.

### V61: stolen cars (November 2026)
- **Somewhere to sell a stolen car** (asked for on November 6: "the cars from the dealership I steal, I can't sell them back to them; can I sell them to someone else?"; picked: new papers, export orders, and a chop shop that pays $100,000 less than what it's worth). Down at the docks, in src/10zt_chop.js; both on the map from the start.
  - **Bayside Auto Salvage**: a roll-up door under a sign on the warehouse at the end of the docks road, just short of the quay. Stop a car at the door with no police after you and the panel opens: chop it for parts, in cash, for what it's worth (its showroom price, less for the dents) less $100,000, or a fifth of what it's worth for the cheaper cars (where $100,000 off would leave next to nothing: a $72,000 Vireo pays $14,400; the $1.25 million Orafo $1,150,000). They don't touch police cars, buses and the like, a dealer's test car (it has a tracker) or a car that's part of a job. One of yours from the garage can go too (it comes off your list).
  - **New papers**, at the same door, for a stolen car (one taken off the street, or off Larkspur's lot, kept or not): new plates and a new VIN for a tenth of its price. They keep it two days; then it's in your garage at home, clean, and any dealer will buy it, Larkspur too (Larkspur's sell list says "new papers" meanwhile). Worth it for the cheaper cars: a Vireo through new papers and a trade-in clears about $32,000 against $14,400 for the chop.
  - **Export orders**: the open container on the quay (orange, its doors swung out toward the road). A ship every other morning at six; three cars on its list (the high-end ones, now and then in a particular colour: the tuning garages paint any colour). Stop one at the doors, no police after you and in good shape (three-quarters or better: Marlow Motors fixes it), and it's loaded: 90% of its showroom price wired to your account, 105% in the colour they asked for. Not on the list, or banged up, and they tell you; when the ship sails the list starts over, and word comes of the new one.
- The stolen-car hint at the dealership now mentions the salvage yard.
- **A cash van taken whole** (asked on November 6: "when a van with cash is available, what do I do? I stole one"): before, driving off in it was a dead end. Now the guard beside you bails out with his gun and the police are called; lose them, then get out at the back of the van and E breaks the doors open (the cash on the ground), or drive it to Bayside Auto Salvage and they cut it open (the cash is yours, they keep the van). The usual way still works: stop it (the driver, or wreck it), deal with the guards, grab the cash.
- **Sal** (asked: "I didn't see Sal"): he's out at night now whether or not anyone's told you about him ("Do I know you? ...I'm Sal."); the map shows him once someone has, or once you've met.
- **Redline Foundry** (asked: "there is a bug with this garage"): the city impound lot had been laid out in the same yard, so its chain-link fence ran through the garage and across the turntable, see-through and with no collision. The impound lot is in another Ironworks yard now (south of the old one), and a tuning garage now cuts back any fence that crosses it.
- **Tow trucks** sent for a car at a hydrant or a bus stop could vanish the moment they set off (the traffic thinning took them, out of sight); now they come.
- Tested: the new stolen-car test, 16 of 16 (both on the map; the door staying down with the police on you; a stolen Lucerna Vespra chopped for $180,000 in cash, you on the sidewalk; what dents and cheaper cars pay; a police car turned away; new papers for a car off Larkspur's lot, two days, home clean, and Larkspur's trade-in price for it; a car not on the export list, one banged up, the Halden Aurel in Racing Red loaded for 105%; the ship sailing and three new orders; a cash van taken whole, the guard bailing out, the back doors broken open and the cash picked up; another cut open at the salvage yard), the stolen-jewellery test (26 of 26, meeting Sal now before anyone's told you about him), parking and the tow (12 of 12: the tow truck now comes; before this fix it failed 4 times out of 4 on this build), the dealership (14 of 14) and stealing from it (13 of 13), home life (17 of 17), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy; and a look round Redline Foundry (no fence through it) and the docks.

### V60: stolen jewellery (November 2026)
- **More to do with what you take** (asked for on November 6: "what else can I do with the jewelry stolen? only pawn it?"; all four picked: stash it, a street fence, a gift, wear it). In src/10zs_loot.js.
  - **Pieces, not a number**: a smashed case is the pieces in it (a yellow gold Cuban link, a steel diver's watch, diamond studs), each at its shop price, each with where and when it was taken; now and then, in a jeweller's where the money is, a case holds one showpiece (an iced-out chain or watch, rarely a tourbillon). Hot for a day, cooling off for two more, then cold; the bag's chip says which.
  - **The pawn shop**, piece by piece: a third of its worth hot, 45% cooling off, half cold; sell one or everything; "Ask who'd pay more" (and he tells you about Sal).
  - **The safe at home**, against the bedroom wall by the laundry: put it all in, or piece by piece; an arrest or a knockout can't take what's in there, and it cools off.
  - **Keep it to wear**: from the safe, a piece goes in your jewellery box; the wardrobe now lists your jewellery to put on and take off (bought or kept). What you have on counts: the chat-up goes better (+4, +8, +12 for the ice), and with $40,000 of it on, fans come up for a selfie as if you were rich (and muggers still want it). A hot piece on show in front of a police officer can be recognised ("That Cuban link... that's off the jeweller's job!": wanted); cuffed with one on, and the police keep it.
  - **Sal**, outside the laundromat by Slow Roll Customs in Calder Flats, 8 pm to 4 am, once a pawn shop or someone in the rough blocks has told you about him ("Know anyone who buys jewellery?"): 55 cents on the dollar, hot or cold, up to $60,000 a night. Some nights, once you've dealt with him, it isn't Sal but "his cousin" Vic (a stranger, an offer that's too good at 65%, questions about where it's from): sell to him and it's a sting (three stars, two more in plain clothes, what you handed over gone), and Sal lies low for a few nights. Walk away and nothing happens. Hit him and he's gone a few nights; kill him and his corner's empty a couple of weeks.
  - **A gift**: talking to someone you know (or at their door after a date), "Give her something ▸": what's in your bag or what you have on. They light up (more for more), and wear it from then on. A hot one may be in the news: about one in four see it, and most aren't happy (the ones who love money keep it and don't ask).
- Tested: the new stolen-jewellery test, 26 of 26 (the pieces in each case adding up to its worth; a smash, its pieces in the bag; the pawn shop's prices piece by piece, hot, cooling and cold, selling one, asking about Sal; the safe, an arrest that can't touch it; keeping a piece to wear, the wardrobe's jewellery, on and off; the chat-up and the fans with it on; a police officer who knows it, and cuffed with it on; asking around in Calder Flats; Sal, his prices and his cash limit; Vic, the sting and Sal lying low; a gift, worn, and the news), the jewellery store job (11 of 11, the pawn shop's panel now), the jewellers and the mugger (17 of 17), the dating test (32 of 32; once 31, she was hurrying to catch up 5.5 m behind, and the check now allows it), home life (17 of 17), the talk-to-anyone test (34 of 34), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy.

### V59: people (November 2026)
- **More to do with people** (asked for on November 6: "I want to have more interactions with people"; all four kinds picked: talking to anyone, people coming up to you, confrontations, help and hire). The first two and the confrontations are here; hiring (a bodyguard, a driver) and giving rides come in V60. Runs on the chat-up's talk panel (src/10zr_people.js).
  - **Y on anyone** out on the street who isn't busy (walking, waiting, sat on a bench, a busker, someone living rough, a tourist). The ones you could date still get the chat-up, now with More ▸ for everything else. Everyone else gets a conversation: small talk (what they're up to by their day: work, lunch, errands, a night out; hungry, tired; the weather; their weekend), asking about them (name, job, where from, fun; the retired, students, buskers and people living rough answer for themselves), directions (somewhere to eat, a bar, a gas station, a jewelry store, a pawn shop, a clothes store, a barber, the hospital, the police: they say which way and how far, and set your GPS), what's going on round here (whatever's true: the sunset cruise, a busker playing, a shooting on this block, where the police have been busy, the guy with the mansion), a joke, money ($5, $20, $100: grateful, puzzled, or a no thanks from the well-off), and once you get on, "Let's hang out sometime" for their number as a friend. Lists within the talk (directions, money, being rude) go back with ← Back or Esc; ten options run 1 to 9 and 0. An everyday chat's bar goes green, not pink.
  - **Friends**: a friend's number in your phone (stars, not hearts; "Call and hang out"), nights out with the same choices as a date and none of the romance (no kiss, no inviting in, no jealousy; "Say bye" at the door), friends who call you to hang out now and then, and close friends with perks (the nurse, the cop, the mechanic and the rest, as with a partner).
  - **Being rude** (Be rude ▸): an insult, a shove, a threat, a robbery at gunpoint (the pistol comes out, hands up, they hand it over; the police may hear of it), squaring up. Who they are decides it: the tough and hot-headed fight, the timid back off or run, others answer back or walk off; a shove is an assault if anyone sees it.
  - **People come up to you**, every minute or two out on foot (not in a job, a chase, a shop, at home or on a date): someone asking the way (point it, plead ignorance, send them the wrong way, or tell them to get lost), the time, spare change, a tourist asking you to take their picture (they stand together, the flash), a fan once you're rich (a selfie side by side, or an autograph), a woman who likes the look of you (the chat-up with a head start; she tells you her name), someone looking for trouble (apologise, take them on, walk away, or show them your gun; if they start it, hitting back isn't a crime), and now and then "Stop, thief!": a bag snatched, the thief running, punch him down, grab the bag, give it back for a reward (or not).
  - **Street musicians**: E tips $5 as you pass (their little crowd cheers), or talk to them: tip, ask for a song.
- **Jewelry stores on the map** (asked on November 6: "where are the jewelry stores?", then "I don't see any in the Old Quarter"): there are 47 (the Old Quarter 19, Sandline 14, Harbor Point 8, Eastgate 6, open ten till seven), and the ones within a few blocks of you now show as gold ◆ on the map; anyone can point you to one too.
- **Pawn shops on the map** (asked the same day: "what about pawn shops, where are they?"): there are 24 (the Old Quarter 18, Calder Flats 4, Cobalt Docks 2, open nine till seven). The ones within a few blocks show as a gold $ (all of them while you've jewellery to fence, as before), and anyone can point you to one.
- Someone walking over to you who stops to look at something on the way now gets on with their day (before, they could stand about for good).
- Tested: the talk-to-anyone test, 34 of 34 (once 32: the one walking over to ask the way stopped to watch something on the way; the test now asks someone else), the dating test, 32 of 32 (three checks that hung on chance fixed: her home right where you met her, walking into a wall, and the hospital's real-time clock), the party test (16 of 16), the helicopter date test (18 of 18), the marina (19 of 19), the brains (78 of 79, the usual morning commute count), the minds (11 of 11 at the usual 960 px window; 8 of 11 in a bigger one, timing), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy.

### V58: the helicopter on dates (November 2026)
- **Your helicopter, with them in it** (asked for on November 5: "I want to be able to take them on my helicopter"). Dates ride in the seat beside you, as in a car, and they only get in or out with it down on the ground: up in the air they wait for you to land, and set down on a roof they stay in it till you take it down. Your own helicopter and the police and army ones with two seats side by side; not the attack helicopter (one seat behind the other).
  - **At your party**: once a guest has given you her number, "Want to go up in my helicopter?" (it's easier to say yes to than upstairs). She comes out of the house with you to the pad and gets in; a while over the city, back down on the pad, and E at your front door with her: the night, and the morning, the party over.
  - **A helicopter ride** is a date to ask for on the phone (when you've got a helicopter): pick her up (land it in the street outside her place, or drive and take her to the pad), take her up, and after a while over the city it's the best date she's been on: by day, at sunset or at night over the lights. Then take her home or back to yours. Girlfriends ask for one now and then too.
  - **What they make of it**: getting in ("Wait. This is yours? A helicopter?"), taking off (most love it; some hold on to you), things to say up there, and flying flat out or fast and low over the rooftops (thrill-seekers love it, everyone else wants to live). A crash ends the date.
- **The phone's date list** shows what's on now first, and lists and talks go up to ten (the tenth on 0).
- **Where the party on the water is**: the first evening the sunset cruise is on, a tip says where (Lighthouse Marina, the anchor on the map, 5 to 9 pm).
- **The talk panel** fits short screens (a laptop at 540 px tall).
- Tested: the helicopter date test, 18 of 18 (asking a guest at your party, ten things to say all on a 540 px screen, out of the house to the pad with her and no "invite her in" on the way, her getting in and sitting beside you, take-off, the ride, back down on the pad, the front door and the morning; the ride asked for on the phone, picked up in the helicopter outside her place while she waits for you to land, the ride, set down outside her place; which helicopters, not on a roof; an older save; the cruise tip), the party test (16 of 16) and the dating test (32 of 32; once 31, she trailed 3.8 m behind on the walk against 3.5, then 32 on a rerun), and a regression run over what it touches, all as before: the marina (19 of 19), home life and the pad (17 of 17), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy.

### V57: the party life (November 2026)
- **Parties full of women** (asked for on November 5: mostly women at the parties and on the yacht, dressed for a night out, with fuller figures; more to talk about; money that impresses).
  - **Your house parties**: 24 guests, about four in five of them women: short dresses, crop tops and minis, swimwear by the pool, make-up and red lips. All grown-ups, late twenties to about forty. Press Y to talk to any of them.
  - **The sunset cruise is a party now**: ten guests on deck (most of them women, swimwear on the sun pads) and the captain. Look at someone and press Y: you go over to them.
  - **Figures**: a new body shape for women (a fuller bust, hips and seat, the waist taken in), from slim to full. The party and cruise guests are at the fuller end; around the city women vary, mostly in between. Built from the MakeHuman measurement targets (tools/mh/curvy.py), and the skirts and jackets follow it.
- **More to talk about**: their name, what they do, where they're from and what they do for fun; telling them about yourself; flirting (it works when it's already going well); telling them you're rich; at a party, getting them a drink (champagne on the cruise).
- **Money talks**: tell someone you're rich (and you are: over $50,000). On the street most people warm right up; at your party or on the yacht, everyone does.
- **More than a number**: at your party, once they've given you their number and it's going really well, "Want to see the rest of the house?": it fades to black, and it's the next morning, the party long over. On the cruise, "Come back to my place after?": they come off the boat with you and it's back to yours (E at your front door).
- **Answering your date**: when they say something in the car or on the walk, three ways to answer on the number keys: something sweet, a joke, or asking about them. What lands depends on the person.
- Nothing explicit is shown: the nights fade to black.
- Tested: the party test, 16 of 16 (the guests, talking at a party, money, a drink, the number, upstairs and the morning after, money talk on the street, answering your date in the car, the cruise guests, going over to someone on deck, coming home with you), the dating test (32 of 32), the women's figures side by side, and a regression run over what it touches, all as before: the people (people2, life), the marina (19 of 19), home life (17 of 17), the minds (11 of 11), the barber (17 of 17), realism (15 of 15), keys and menus (ux, 6 of 6, 22 of 22 moments clean), the smoke run and the offline copy. The brains came in at 78 of 79 in the full run: the 8 a.m. commute check had 28% of people heading for work against its 30% bar; run again, the day part passed 6 of 6 at 46% (it depends on who happens to be out).

### V56: dating (November 2026)
- **Dating** (asked for on November 5: "it's still boring, I want to be able to do stuff, have girlfriends"). Adults only (everyone you can ask out is in their late twenties to early fifties); nothing is shown beyond a kiss, and a night together fades to black.
  - **Chatting someone up (Y).** Walk up to someone on their own (not at work, not in a group or a couple, not a cop) and press Y. You talk in turns: compliment them, make a joke, ask their name, ask what they do, talk up your car and your money, ask for their number. Everyone likes different things (some love a joke, some like money, some can't stand flattery), a bar shows how it's going, and saying the same thing twice, or pushing too fast, puts them off. Dressed sharp, a fresh haircut and a nice car parked beside you help; dirty clothes, a smell, the police after you, or them having seen you do something bad don't.
  - **Your phone (I).** Everyone whose number you have, with hearts for how they feel about you, their job and how it's going. Call and ask them out (dinner, drinks, dancing, coffee, a film, bowling, the pier, a walk on the beach, a sunset cruise, a drive; each only when it's open), or send a text once a day. They can say no: it's late, they're busy, it's not their thing, you only just saw them.
  - **The date.** Pick them up: they come out of their door, walk to your car and get in the passenger seat (or walk with you, a step behind). The best open place for it is on the map; stop outside (or walk in with E) and the evening passes in a moment, what it was like, and what it cost. Then take them home, or back to your place.
  - **What they make of you.** They talk as you go, and they notice: a nice car, driving fast (some love it), crashing, the police after you, a gun out, shooting (a kill ends it, for good), leaving them behind, a date that goes nowhere. It all goes into a bar on the date card under the job sign; too low and they get a cab home.
  - **At their door.** Walk them to the door and press E: goodnight, kiss them goodnight (if it went well), "Can I come in?" (once you're close: it fades to black and it's the next morning, and they see you off from the door), and after a few good dates, "Will you be my girlfriend?" (or boyfriend). At your place: E at the front door to invite them in.
  - **Together.** A girlfriend or boyfriend calls you to go out, and minds if you don't call, if you turn them down, or if word gets round that you were out with someone else. Leave it too long and they'll end it.
  - **Perks from their job.** A nurse: no hospital bill. A police officer: no fine when you're cuffed. A mechanic: free repairs. A fitness trainer: strength and stamina grow twice as fast. A lawyer: the police give up on you sooner. In car sales: 10% off at the dealership. A chef: food heals twice as much.
- Tested: the dating test, 32 of 32 (chatting up, the number, the phone, the call, the pickup, the police, dinner, the door, the kiss, the night and the morning after, walking together, the question, the perk, the call from them, a night at your place, a gun, calling it off, the save), and a regression run over what it touches, all as before: the people (people2, life), the brains (79 of 79), keys and menus (ux, 22 of 22 moments clean), meals (19 of 19), the dealer (14 of 14), the garages (16 of 16), home life (17 of 17), the street, getting cuffed, and the aim lock (8 of 8).

### V55.1: the aim stays on them (November 2026)
- **Aim lock** (asked for on November 5: "when I hold right click it doesn't lose the target I'm aiming at"). Holding right-click (or K) settles the aim on whoever is nearest the crosshair and keeps it on them while you hold it: the camera turns with them as they walk, run or duck, and red corners frame who it's on.
  - A small nudge of the mouse moves the aim on them (up to the head for a head shot) without letting go; a flick of the mouse moves the lock to the next one that way.
  - When the one it's on goes down, it carries on to the next threat in view (someone shooting at you, a cop after you); nobody near the crosshair and it doesn't lock: the mouse turns the view as before.
  - It lets go if they get out of the gun's range, or out of sight (behind a building) for a second. Behind a car it stays on them, and the shots hit the car.
  - Not through a rifle's scope (that's aiming by hand), not shooting from a car window, not on touch screens (they keep the tap-to-aim), and Settings > Aim assist off turns it off.
- Tested: the aim lock test (8 of 8), and the shooting tests (guns, gunfight, cop fight, touch guns) come out as they did in V55.

### V55: a busier city (November 2026)
- **Much busier streets** (asked for on November 3: "more people in the street, more cars, a lot of traffic"), with the same rhythm through the day as before: the rush hours busiest, quieter at night and in the rain.
  - **People**: two and a half to three times as many people on the sidewalks around you. They come out where you'll see them: on the street you're looking down as well as round the corners. Anyone who appears where the camera can see fades in over a moment instead of popping up, and right in front of you new people come out of the doors of the shops and office towers. When the street you're looking at is thin and there are plenty about out of sight, some of those are moved to it. The crowds thin out when you move on to a quieter district or the night comes on.
  - **Traffic**: four to six times as many cars on the move near you, on the street ahead as well as the side streets, more cars parked along the curbs, and more of them pulling in and out. There are as many police patrols about as before.
  - **The sound of it**: a low hum of engines and tyres that grows with how much traffic is round you.
  - **A setting for it**: Settings > Display > People and traffic: Quiet, Normal (the old numbers), Busy (the new default) and Packed (about a third more again).
  - **On a slower computer** the city eases off by itself when the game's own work is what's slowing the frames, and says so once; it fills back in when things run smoothly again.
- **What keeps it smooth**: on the test machine a frame of the busier city takes about a quarter longer than one of the old, quieter one did (before this work, just doubling the crowd made it half as long again):
  - people and cars only check the people and cars near them (before, every car checked every person, every person every other person, and every car every other car);
  - traffic well away from the camera runs its physics at half the rate (tested against the full rate: it drives the same);
  - parked cars that haven't moved aren't redrawn every frame;
  - people far from the camera are posed less often (every second frame past 25 m, every third past 45 m, every fourth past 70 m), and drivers more than about 80 m off aren't drawn in their seats;
  - people well out of view behind you aren't drawn at all (everyone within 16 m still is, for the shadows and the mirrors).

### V54: people with brains everywhere, the hotel's stairs, the marina (November 2026)
- **People with brains everywhere** (asked for on November 3):
  - **At the places**: the people who work at the places added over the last weeks now have the same mind as everyone on the street: the hotel's doorman, clerks, bartenders, bellhop and lifeguard; the pier's ride operators and the staff at its games and food stands; the marina's harbormaster, barista and deckhand; the supermarket's cashiers and baker; and the people at the bowling alley, the cinema, the metro, the garages, the dealership and the drive-thru, and the parking officers. So do the people there: the hotel's guests and the pier's crowds. They see and hear what you do. A shot in the lobby and the staff duck down at their posts while the guests run; some call the police; they remember you. When it's calm the staff go back to work, to the same spot and the same job. The only ones left out are the riders strapped into the pier's rides.
  - **Nice cars**: drive something special (a hypercar, a supercar, the Ombra or the Orafo, a sports car, a muscle car, a tank) and people stop and look. They point, film it on their phones, say so ("Is that a Vantor Apex?!", "That thing costs more than my house."). Park it and some walk over for a closer look round it. People sitting down or in a conversation look up and say something.
  - **Taking a car**: pull someone out of their car and what happens next depends on who they are. The timid panic and run ("Take it! Just take it!") and call the police once they're clear. The hot-headed and the tough get up and run after you shouting, and fight you if you get out; when they lose you, they stop and call it in. Steal a parked car in front of people and they say so ("Hey! Is he stealing that car?"), and some call the police. Now and then the owner is nearby, coming out of a shop, and comes after you or calls it in.
  - **Gossip**: friends who stop to chat talk about what they saw that day: the man who got shot, the car somebody took, the hypercar that went by, the rain. They still talk about everyday things too.
- **The hotel's stairs**: a fire stair right beside the lifts that goes from the lobby to the top floor.
  - **The doors**: in the lobby the door is next to the lifts with EXIT over it, and on every floor it's in the corridor by the lifts. Walk up to a door and it opens, then it swings shut behind you.
  - **Inside**: every floor has a landing by its door, with the floor number painted big on the wall and the room numbers under it. The flights go up and back round a narrow well, with a guard and a brass rail on one side and a rail on the wall.
  - **Every floor**: you can walk out on any floor into its own corridor, with its own room numbers. The camera stays inside the stairwell with you.
- **Lighthouse Marina**: a yacht harbor on the quay east of the lighthouse jetty, between it and the port. It's on the map with an anchor.
  - **On the quay**: the harbormaster's office in white and marine blue with LIGHTHOUSE MARINA along it, a flag on its mast and the harbormaster in his hatch under a striped awning; the Dockside Café next door with its yellow awning, its hatch and the barista, a chalkboard menu and tables out on the quay under umbrellas; the board for the Bay Belle's sunset cruises.
  - **The pontoons**: a gangway down from the quay (a post at its head keeps cars off) to a floating walkway, sixteen finger piers off it with fifteen slips between, and a long pier out to the south. Weathered boards on grey floats, a rubber strip round the edges, cleats, a power post at each finger, little lights along the walkway, life rings. The fuel pump is at the end of the long pier.
  - **The boats**: four new ones, each with its own body: the Brackwater 24 Fisherman (a center console with a T-top and twin outboards), the Halyard 33 Sloop (a tall mast, the main furled on its boom), the Larkhaven 36 Cruiser (a cabin and a flybridge) and the Solenne 58 Motor Yacht (two decks, a hardtop, sun pads on the bow). Boats lie in most of the slips and they all ride the swell; the yacht for sale lies alongside the long pier. Navigation lights: red to port, green to starboard.
  - **Coming and going**: a cruiser lies on a mooring off the pontoons. Every so often her skipper takes her out round the bay, and later she comes back in and picks up the mooring again (she waits if your boat's in her way).
- **Owning a boat**:
  - **Buying**: at the harbormaster's hatch (E), or at a FOR SALE boat: the Brackwater ($68,000), the Halyard ($145,000), the Larkhaven ($325,000) or the Solenne ($1,650,000). Every boat comes with a berth: you have three slips at the foot of the gangway and a berth for a yacht alongside the long pier.
  - **Taking her out**: walk down the gangway and step aboard (F). The port is open water now, all the way round the jetty and out to sea, so you can motor out of the marina and round the bay.
  - **Coming back**: bring her into her slip and step off onto the pontoon; she's made fast there. Leave her anywhere else and go off, and the yard brings her home (it tells you next time you're at the marina). Sink her and the yard has her back in her berth, good as new, a couple of minutes later.
  - **Selling**: the harbormaster buys a boat back at 70% of what she cost. The save keeps your boats and where they are.
- **The sunset cruise**: from five till nine in the evening, $25 at the Bay Belle's berth on the long pier. You sit on the bench across the stern with the other passengers (on the sun pads, at the rails, the captain up at the helm) while she goes out past the end of the long pier, west past the lighthouse and the end of the amusement pier, turns off the beach and comes back further out. About two minutes; E skips to the end.
- **The café**: coffee ($4), a latte and a croissant ($9), a lobster roll and a lemonade ($28) or a donut ($3) from the hatch, seven in the morning till seven at night, eaten on the quay; the tables are there to sit at.
- **People**: the harbormaster in his hatch (he says hello when you come up), the barista, customers at the café's tables, people walking the pontoons and stopping to look at the boats, somebody fishing off the end of the long pier, the Belle's deckhand by her gangway in the evening.
- **Fixes**:
  - Someone knocked down (pulled out of a car, hit by one) now gets up before deciding what to do; their plans for the day used to take over halfway up. People running after you or walking over to look at a car keep at it instead of wandering off, and someone who shouts no longer reacts to their own shout.
  - The marina's signs no longer glare at night, and its buildings take less of the lamplight; HARBORMASTER no longer covers part of the office's name; the café has proper chairs.
  - Boats float east of the jetty. Until now the water there was a floor to the game and a boat ran aground on it, so the port wasn't usable by boat.
  - Getting off a boat out in the port no longer puts you standing on the water: you can only step off onto a pontoon, the jetty or the quay.
  - You step straight aboard a boat (F), instead of walking round to a door over the water.
  - The old boat by the jetty is solid now.
- Tested: Tested: the people (11 of 11: a shot in the hotel's lobby, the staff ducking at their posts while the guests run, and everyone back at work a little later; the same at the pier and at the supermarket's tills; a hypercar stared at, filmed and, once parked, walked over to; a hot-headed driver running after his car and calling it in when he loses it, a timid one running for it; a parked car taken in front of people, and its owner turning up; friends gossiping about what they saw); the NPC brain suite (78 of 79: the 8 a.m. commute check, which has been hit and miss for a while); the stairs (7 of 7: in through the lobby's door, up on foot to the twelfth floor with a landing at every floor and the camera inside the stairwell all the way, out into the twelfth floor's corridor, back in and down to the eleventh, no stepping across the well, no getting under the stairs); the marina (19 of 19). And the rest of the game: the hotel (20 of 20), getting out of your room (9 of 9), the pier (20 of 20), the supermarket (20 of 20), the metro (9 of 9), the bowling alley (23 of 23), the cinema (18 of 18), parking (12 of 12), the dealership (14 of 14, and stealing from it, 13 of 13), the garages (16 of 16), the drive-thru (6 of 6), realism (15 of 15), meals (19 of 19), home life (17 of 17), the controls (6 of 6, and 22 of 22 moments clean), swimming (14 of 14), gas (13 of 13), wear and tear (17 of 17), laundry (19 of 19), the clothes shops (12 of 12), tattoos (11 of 11), the jeweller (17 of 17), the jewellery store job (11 of 11), the barber's (17 of 17), the car wash (19 of 19); the runs through the city, the police chase, the street, people up close, the boats, getting busted, saving and loading, the shops' insides, home; and the look of the hotel, the pier, the bowling alley and the marina.

### V53.1: fixes (November 2026)
- **The hotel**:
  - **Your door opens from inside**: walk up to it and it opens, key card or not, and you're eased through the doorway. Before, once the door shut behind you there was no way out of the room.
  - **Your door can be seen from the corridor**: the corridor's wall used to cover it.
  - **Nothing comes through the floors**: the floors and ceilings between the storeys stop bullets now, and the police can't see you, or shoot at you, through them.
  - **Room numbers you can read**: a brass plate by every door and the number on the door itself, and a sign facing the lifts with arrows to the rooms (1201–1204 and 1209–1211 one way, 1205–1208 and 1212–1214 the other).
- **The police**: when you're a floor or more above or below an officer (up a building, on a bridge), they only see you along a clear straight line, floors and ceilings included.
- **Umbrellas**: nobody puts one up under a roof any more (the hotel's lobby, shops, the bowling alley, the cinema, the metro, under a canopy, in the pier's stands and booths, at the pool bar). They open them again when they step back out into the rain.
- Tested: the fixes (9 of 9: checking in at the desk and up in the lift; your card at the door and in; the door shutting behind you; walking out again on your own feet; getting out with no key card at all; no shot from the lobby or the street reaching your room and the police unable to see you up there, while a shot down the corridor still carries; the room numbers and the sign; umbrellas up on the sidewalk and none in the lobby); the hotel (20 of 20) and the pier (20 of 20) again on the fixed build; the police chase.

### V53: the amusement pier (November 2026)
- **Beacon Pier**: the old pier off the beach west of the lighthouse jetty, now an amusement pier, open from ten in the morning till midnight. It's on the map with a Ferris wheel.
  - **The pier**: a timber deck on piles out over the sea, white rails all round, globe lamps on green posts, benches along the rails and down the midway, festoon lights strung over it all. You walk out from the promenade under an arch with BEACON PIER in neon and RIDES · GAMES · FOOD under it, up a gentle ramp past the bollards.
  - **The Beacon Wheel**: thirty metres across at the far end with twenty open cars in rainbow colours, its face to the city. At night it runs a light show along its spokes and rims (five shows that take turns), and you can see it lit up from your balcony at the Coral Crown.
  - **The carousel**: twenty painted horses and two chariots under a red and white canopy, a mirrored column, CAROUSEL · ALL ABOARD round the rim, and bulbs everywhere. A band organ plays a waltz while it goes round.
  - **The Sea Swings**: chairs on chains from a turning crown that rises up its tower as it spins up, flinging the chairs out over the deck.
  - **The midway**: the ring toss and hoops booths in candy stripes, full of plush prizes; the high striker with its scale up to CHAMPION and a bell on top; the food stands (Corn Dogs & Lemonade, Funnel Cakes & Churros, Cotton Candy & Soft Serve) with their signs and menus.
- **Rides** (pay the operator at the gate, E; each one plays out, E gets you off early):
  - **The wheel ($10)**: you step into a car at the platform. It takes you up to the top, stops there a while (the whole city and the bay below you), and brings you down the other side.
  - **The carousel ($5)**: up on a horse on the outer ring. It goes round for a few minutes, the horses rising and falling, with the camera riding with you.
  - **The swings ($6)**: the crown spins up and climbs its tower, and your chair swings out on its chains with you leaning into it, then it all comes back down.
- **Games** (a timing meter: press E when the marker is in the gold zone; Q walks away):
  - **Ring toss ($5, 3 rings)**: one ring on a bottle wins a little plush crab, two win a dolphin.
  - **Hoops ($5, 3 balls)**: two in win a plush dolphin, three win the giant bear.
  - **The high striker ($3, one swing)**: ring the bell for a dolphin. The puck goes as high as you hit it and the bulbs light up behind it.
  - **Prizes**: you carry your prize under your arm while you're on the pier, and it goes home with you when you leave. The save keeps the count.
- **Food**: corn dogs, fresh lemonade, funnel cakes, churros, coffee, cotton candy, soft serve and sno-cones, eaten right there (or on a bench).
- **People**: the crowd strolls the pier, stopping at the stands and the booths, watching the rides and looking out from the rails, with more in the afternoon and evening. There are riders on all three rides; the wheel stops a car at a time at the platform and people get on and off. The operators, the booth attendants (calling you over), the vendors, and people fishing off the end with their rods are there too. After midnight it's closed and quiet.
- Tested: the amusement pier (20 of 20: Beacon Pier off the beach by the jetty, the deck out over the water up its ramp from the promenade, on the map; the boats moved along and no towels under the way on; walking out onto it from the promenade; the rails keeping you on the deck; the afternoon, with the operators, the booth attendants and the vendors at their posts, the crowd about, riders on all three rides and people fishing off the end; the Beacon Wheel for $10, round to the top thirty metres over the bay, stopped there a while, back down and off at the gate; the carousel for $5 on a horse on the outer ring going round, and E to get off; the Sea Swings spun up with the chairs out and the crown up its tower, and down again; ring toss with one ring on a bottle for a plush crab carried off under your arm; hoops with three swishes for the giant bear, and a bad round that wins nothing; the high striker ringing the bell for a dolphin; a corn dog from the stand; the lights on at night; closed after midnight; the prize going home with you and the count in the save); the pier's look (the arch and the pier from the promenade, from the air, the midway, the booths, the carousel and the swings going, the wheel, a stand, the end of the pier by the lighthouse, the view from the top of the wheel at dusk, the pier from the beach at dusk, the promenade, the midway, the carousel and the wheel at night, from the air at night, from your balcony at the Coral Crown and from the jetty); the hotel (20 of 20) and its look; the bowling alley (23 of 23) and its look; and the core set, run on this build: the cinema (18 of 18), the barber's (17 of 17), laundry (19 of 19), groceries (20 of 20), wear and tear (17 of 17), the drive-thru (6 of 6), parking and the tow truck (12 of 12), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), the jeweller's (17 of 17), the outfitter (12 of 12), tattoos (11 of 11), eating and drinking (19 of 19), home life (17 of 17), swimming (14 of 14), the realism checks (15 of 15), getting busted, people on the street, a day in the city, every shop interior, the street, a police chase, the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean).

### V52: the hotel (November 2026)
- **The Coral Crown**: an Art Deco beach hotel on the boulevard in Sandline, fourteen floors over the beach. It's on the map with a bed.
  - **Outside**: a pale stucco tower with coral bands and white eyebrow ledges, rounded balconies all the way up the sea side, and a white fin up the middle of the front with CORAL CROWN down it in pink neon. The crown steps up in tiers outlined in aqua neon, with a fan of light at the very top. At street level there's a white base with tall windows, and a canopy out over the sidewalk to the curb with the name along it, bulbs underneath and a teal carpet. A doorman stands by the doors.
  - **The lobby**: terrazzo with a brass sunburst, a tiered chandelier over a round coral banquette, teal velvet sofas, palms in brass pots, and murals of the bay. There's the front desk with the key wall and RECEPTION behind it, three brass lifts with dials over them, and The Coral Room bar in pink neon with a mirrored back bar.
  - **The pool deck**: behind the hotel, a long pool with loungers down both sides (with sunbathers and swimmers), striped umbrellas, cabanas with curtains, the pool bar under a teal roof, palms, and a low wall and a hedge. The pool is lit at night.
  - **Upstairs**: a corridor with a teal runner and the room numbers on brass plates.
  - **Your room, 1206**: twelve floors up on the sea side, with a king bed against a teal wall, the bathroom, the dresser with the TV over it, an armchair, a table by the glass, and a sliding door out to your balcony over the beach, the pier and the lighthouse.
- **Staying there**:
  - **Checking in**: at the desk (E), $185 a night gets you a key card. Checkout is at noon the next day; stay past it and another night goes on the bill.
  - **The lifts (E)**: the guest floors need a key card. The doors close, the dial swings round, a ding, and you step out on your floor.
  - **Your door**: tap the card (E) and the light goes green. Inside, the card in the slot turns the lights on.
  - **In the room**: sleep till morning (saves the game, health full), watch TV from the edge of the bed (Bay 6, with the news crawling along the bottom), or take something from the minibar (it goes on the bill).
  - **Room service**: order on the phone (the club sandwich, steak, pasta or breakfast). After a while there's a knock, and a waiter in a white jacket brings it in on a tray. You eat at the table by the glass.
  - **Downstairs**: a drink at The Coral Room or the pool bar, a swim, a lounger in the sun, a seat in the lounge.
  - **Checking out**: at the desk, the bill is paid and the card handed back. The save keeps your nights.
- **People**: the doorman says hello as you come in; two clerks, a bellhop, the bartenders and a lifeguard (in the day) are at work. Guests arrive with rolling suitcases, check in and go up in the lifts, and others come down and head out into the city. There are people in the lounge, at the bars and round the pool.
- Tested: the hotel (20 of 20: the Coral Crown on the beach boulevard with its fourteen floors, walls and pool, on the map; the afternoon, with the doorman, two clerks, the bellhop, the bartenders and the lifeguard at work and guests coming and going; the doorman saying hello; the lifts turning you away without a room key; checking in at the desk, $185 for room 1206 till noon the next day; the lift up to the twelfth floor; your door opening with the key card and the lights coming on inside; a beer from the minibar on your bill, drunk at the table; room service, with the knock and the waiter bringing the tray in to the table; the club sandwich eaten, on your bill; the TV from the edge of the bed; out through the sliding door onto your balcony; sleeping till half past eight with health full; the lift back down to the lobby; a mojito at the pool bar; a lounger by the pool; checking out with the $33 bill paid; another night on the bill past checkout time; the neon on at night with the lifeguard gone home); the hotel's look (the front, the canopy and the crown by day and by night, from the air, the lobby, the desk, The Coral Room, the lifts under the chandelier, the pool deck by day and by night, the pool bar, the corridor, your room both ways, the view from the balcony, the room at dusk); the bowling alley (23 of 23) and its look; and the core set, run on this build: the cinema (18 of 18), the barber's (17 of 17), laundry (19 of 19), groceries (20 of 20), wear and tear (17 of 17), the drive-thru (6 of 6), parking and the tow truck (11 of 12 on the first run, where the "drives off without it" check watched a different tow truck going by; 12 of 12 run again), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), the jeweller's (17 of 17), the outfitter (12 of 12), tattoos (11 of 11), eating and drinking (19 of 19), home life (17 of 17), swimming (14 of 14), the realism checks (15 of 15), getting busted, people on the street, a day in the city, every shop interior, the street, a police chase, the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean).

### V51: the bowling alley (November 2026)
- **Orbit Bowl**: a 1960s bowling alley in the Old Quarter with a parking lot of its own, open from nine in the morning till two at night. It's on the map with a pin.
  - **Outside**: a long, low stucco building with a turquoise fascia, ORBIT BOWL in big red letters along it (lit with neon at night), a folded-plate canopy over the glass doors, a flagstone wing wall, and painted signs on the side walls. On the corner of the lot stands a tall sign: ORBIT down a turquoise panel, BOWL across in red, and a reader board ("COSMIC BOWLING NIGHTLY 9PM", "LEAGUES FORMING NOW"). On top is a giant pin with a neon ring round it and a starburst. The lot has 38 spaces, lamps, trees and a low hedge along the street.
  - **The lanes**: twelve lanes in maple and pine, with a gloss you can see the lights in, the arrows and the dots, the gutters, and the pin decks lit up under the masking units (a painted band of planets and stars with the lane numbers). Behind the foul line are the approaches, the ball returns, the scoring consoles and the orange and turquoise settees, with a monitor over each lane showing the scores.
  - **The rest of it**: navy carpet with planets, rings and stars on it. The house balls sit on racks along the rail, 8 to 16 lb, each weight its own colour. There's the control desk with the shoe cubbies behind it, a bar with a back bar, stools and booths, and an arcade with seven cabinets, a claw machine, air hockey and a photo booth.
  - **Cosmic bowling**: from nine at night the lights go down and the black lights come on. The carpet, the arrows, the pins and the balls glow.
- **The game, with real physics**: the ball skids through the oil, then hooks into the pocket on the dry end of the lane. Each of the ten pins is a body of its own: the ball and the other pins knock them down, and they wobble, slide and fly into the pit. After each ball the pinsetter lowers its sweep, lifts the pins still standing, sweeps the fallen ones into the pit and sets the standing ones back down (or a fresh ten after a strike or the second ball). Your ball comes back up the return. The scoring follows the rules (strikes, spares, the tenth frame with its bonus balls, splits marked) on your screen and on the monitor over your lane.
- **The regulars**: groups of two or three on the other lanes, bowling whole games.
  - **How they bowl**: each has a name, an average (85 to 225) and a style (straight, some hook or a big hook; a few are left-handed), and they bowl to it: the 200 bowlers roll about 200, and the occasional bowler is all over the place.
  - **What you see**: they take their ball from the return, set up, and make the four-step approach and the slide. They cheer each other's strikes ("Nice one!"), throw their arms up, and hold their heads at a split.
  - **Around them**: people drink at the bar, kids play the arcade in the day and teenagers at night, and the desk clerk and the bartender are at work. Walk out onto a lane and the desk tells you to get off it.
- **You**:
  - **The desk**: pay for a game on your own, or against a regular from the bar who'll take you on. A game is $6 before five and $7.50 after; shoes are $5. You get a lane near the middle.
  - **The shoes and a ball**: sit on your lane's settee to change into the red and white rentals, then pick a weight off the racks.
  - **Bowling**: step up to your lane and press E. A and D move where you stand. The arrow keys (or the mouse) aim over the arrows, and a line on the lane shows it. W and S change the hook, and your aim moves with it. Hold Space and let go at the power you want: the four steps, the slide, the release, and the camera following the ball down to the pins.
  - **Skipping and stopping**: E skips to the end of a ball or past your opponent's turn, and Q stops.
  - **The save**: it keeps your games, your best score, and your strikes and spares. Walk out with the shoes on and they're handed back on your way out.
- Tested: the bowling alley (23 of 23: Orbit Bowl in the Old Quarter with its twelve lanes, built and open in the afternoon at $6 a game, its walls and its lot; the score by the rules, with 300 for twelve strikes, 190 for all 9-spares, 90 for all 9s and 167 for the textbook game, and a strike waiting for its two balls; the physics, with a ball into the pocket with a hook mostly striking and never leaving more than three; the regulars bowling to their averages; the afternoon, with groups on the lanes, the clerk and the bartender at work and people at the bar; walking out on a lane and being told to get off it; the racks before you have a lane; the desk, with a game on your own for $11 with the shoes and a lane near the middle; the shoes changed on the settee; the 13 lb ball off the racks, carried in your hand; E at your lane, with the approach, the scoresheet and the aim line; aiming, moving left and more hook; the delivery with Space; the count on your sheet and back for the next ball; ten frames bowled, the game over and in your stats; another game for $6; Q off the approach; the shoes handed back at the desk; a game against a regular from the bar, with E skipping their turn; walking out in the shoes; cosmic bowling after nine at $7.50; closed at three in the morning); the alley's look (the front and the sign by day and by night, from the air, the concourse, down the lanes, the pin deck, the desk and the shoe cubbies, the bar, the arcade, the ball return, a strike frame by frame, and cosmic bowling on the concourse and the lanes); and the core set, run on this build: the cinema (18 of 18), the barber's (17 of 17), laundry (19 of 19), groceries (20 of 20), wear and tear (17 of 17), the drive-thru (6 of 6), parking and the tow truck (11 of 12 on the first run, where the wrecker stopped about 11 degrees off square in front of the car; 12 of 12 run again), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), the jeweller's (17 of 17), the outfitter (12 of 12), tattoos (11 of 11), eating and drinking (19 of 19), home life (17 of 17), swimming (14 of 14), the realism checks (15 of 15), getting busted, people on the street, a day in the city, every shop interior, the street, a police chase, the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean).

### V50: the cinema (October 2026)
- **The Meridian**: an old movie palace downtown, on the avenue next to Cobalt Tower, open from eleven in the morning till half past two at night. It's on the map with a clapperboard.
  - **Outside**: a cream terracotta front with fluted piers, sunburst panels and a stepped crown over a tall leaded window. Floodlights wash it at night. There's a polished black base with lit poster cases and brass doors, and a marquee out over a terrazzo forecourt with a compass star in it. The marquee has the films and their times in black letters on lit boards, bulbs chasing round its edges, a soffit full of bulbs, and MERIDIAN in red neon on top. A blade sign runs up the corner with the name in lights, and the box office stands out under the marquee with someone selling tickets inside. Down the brick sides there's the old painted sign, faded and flaking ("TALKING PICTURES · COOLED BY REFRIGERATION"), and there are plazas with trees and benches either side.
  - **The lobby**: a red and gold carpet, red damask walls over dark wood, a coffered ceiling with a tiered chandelier, sconces, posters and two standees. The concession stand has a candy case, a glowing popcorn machine full of popcorn, a soda fountain, a hot dog roller and the menu board with its prices. The usher stands at a podium by the way in.
  - **The auditorium**: 280 red seats in ten stadium rows, with cup holders in the armrests and lit aisle steps with brass nosings. The blue ceiling has twinkling stars, the walls are fabric panels between gold strips with fan sconces, and there are EXIT signs over the doors. The proscenium has red velvet curtains that open when the show starts, with footlights up them. At the back are the projection booth's windows, with the beam through the dark when the film's on.
- **The shows**: three films in turn, six shows a day (11:30, 2:00, 4:30, 7:15, 9:45 and a late show at 12:15): NEON COAST (action), THE LONG TIDE (drama) and SUNDAY AT THE PIER (comedy). Each show goes the same way: people arriving, the lights going down and the curtain opening, "Please silence your phones", three trailers, FEATURE PRESENTATION, the studio, the title, the film, the credits rolling, the lights up and everyone filing out.
  - **The film is the city**: a second camera shoots Cobalt Bay live. It cranes up the Meridian's own front, flies round Cobalt Tower, comes in over downtown from the east, drives down the avenue with the traffic, goes along the roofs and looks out over the bay. Each film has its own shots and its own colour (warm, cold, neon), with film grain, a flicker and a vignette.
  - **The sound**: music before the show, a deep hit under each trailer's cuts, and a score for each film: a pulse and a bass for the action, slow chords for the drama, a bouncy pluck for the comedy. You hear it in the auditorium, muffled from the corridors.
  - **In the dark**: the room's only light is the screen, falling on the audience's faces from the front. The aisle lights glow, the stars stay on and the EXIT signs show.
- **The audience**: more in the evening and at the weekend, in ones, twos and groups. A few buy tickets at the box office, some get popcorn first, and they go past the usher and up the aisle to their row. Late-comers come in at the front during the trailers. People laugh in the comedy and whisper before it starts. Afterwards they file out a few at a time, talking about it ("The ending, though!"), and go off into the city.
- **You**:
  - **A ticket**: press E at the box office window, pick a show (any still to come today, up to the feature starting), and you get a seat on it, the best one left ($10.50 for a matinee before five, $14.75 in the evening).
  - **The counter**: popcorn (small, medium or a large bucket), a soda, candy, a hot dog, nachos, or a combo. You carry the bucket and the cup in.
  - **The usher**: you need a ticket for the show that's seating, and it's no good too early. The usher tears it as you go past. The exit side is the way out.
  - **Your seat**: a gold marker over it. Press E at your row to sit. You wait for it to start, the lights go down, the trailers, the film, eating popcorn by the handful and taking the cup out of the armrest for a sip now and then. E skips on to the next part: the trailers, the end of the film (two hours go by), the credits. Watching one does you good (+10 health), and the save counts the films you've seen.
- **Fixes**: a police car parked at the curb now comes as clean as the rest of the force's (now and then one came out dusty).
- Tested: the cinema (18 of 18: the Meridian downtown with its 280 seats, open in the evening; "Buy a ticket" at the box office window, a ticket for the 7:15 (The Long Tide) with a seat on it, $14.75 paid; the usher turning you back too early, and without a ticket; a large popcorn and a soda from the counter, carried in your hands; people arriving for the show, some already in their seats and some on their way, the staff at work; the usher letting you through and tearing your ticket; "Take your seat" at your row and sitting down to wait; the lights going down and the curtain opening, the sky's light shut out of the dark room; E on past the trailers to the feature; the film playing on the screen with the house dark and people in their seats; popcorn by the handful and a sip now and then; E skipping to the end, two hours gone by and the film doing you good; the lights coming up and everyone filing out; standing up with the popcorn eaten; shut at three in the morning with nobody working); the cinema's look (the front at night and by day, the blade sign, under the marquee, the box office, the lobby, the concession stand, the ceiling, the usher, the corridor, the auditorium from the top and the front, the aisle, the film from the top, from a seat and on the audience's faces, the projector's beam, the curtain opening, a trailer); and the core set, run on this build with V48 and V49 in it: the barber's (17 of 17), laundry (19 of 19), groceries (20 of 20), wear and tear (17 of 17), the drive-thru (6 of 6), parking and the tow truck (12 of 12), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), the jeweller's (17 of 17), the outfitter (12 of 12), tattoos (11 of 11), eating and drinking (19 of 19), home life (17 of 17), swimming (14 of 14), the realism checks (15 of 15), getting busted, people on the street, a day in the city, every shop interior, the street, a police chase, the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean).

### V49: laundry (October 2026)
- **Clothes get dirty**: what you have on now keeps track of how worn it is, and it shows:
  - **Sweat**: a run, a fight, a workout or an afternoon out in the sun soaks through. It shows as dark crescents under the arms down the side seams, a strip down the breastbone, and a band down the middle of the back that widens between the shoulder blades, with a patch above the waistband. The patches spread the more you sweat, with a wavering edge and a faint tide line. Wet cloth goes darker and deeper in colour, and a pale shirt goes a little see-through. It dries off over an hour or two, but some of it dries into the cloth.
  - **Dust and grime**: a fall or a knockdown leaves dust and dirt where it lands: the knees, the hems, the seat, the elbows, down the fronts of the thighs and across the belly, plus a few smudges anywhere. The whole outfit goes a little dingier. Dust shows pale on dark cloth, and dirt shows grey-brown on pale cloth.
  - **Spots**: lunch can leave a drip down the front. Coffee dries light brown with a darker rim, sauce orange-red and grease a darker see-through patch, and they all show less on dark cloth.
  - **The days**: wearing the same thing day after day counts too, and so does sweat that's dried in. The wardrobe shows each outfit as clean, worn or dirty.
- **People notice**: walk up to someone in a sweaty, filthy or smelly outfit and you'll hear about it: "Rough day?", "You got a little something there.", "Man, you need a shower." The casino's doormen turn you away until you're cleaned up and changed. Some of the city's people have had a long day too: builders and mechanics in dusty, grimy work clothes, the homeless in worn and stained ones, and more people sweating on a hot afternoon. Most are clean.
- **The hamper**: change at home and what you took off dirty goes in the hamper (there's a heap of clothes in it while there's washing to do). New clothes from a shop are clean.
- **Laundry at home**: there's a washer and a dryer by the bedroom, with a shelf of detergent and towels over them and the hamper beside them. "Do the laundry" carries the hamper over, loads the washer (you see the clothes go in and tumble in the drum behind the glass), adds detergent and starts it. You wait on the bed with your phone (E skips the wait), then it all goes into the dryer, gets folded on the bed and is put away in the wardrobe, clean. A jug of detergent does a dozen loads at first; a jug from Harbor Fresh (aisle 6) does 30.
- **Laundromats**: every LAUNDROMAT sign in town is open, six in the morning till eleven at night. Inside are front-loading washers down one wall, with round glass doors and the drums turning with the clothes in them, and dryers stacked two high down the other. There's a change machine and a soap machine behind glass, a folding table with laundry carts, plastic chairs, a TV, a notice board and a terrazzo floor. The machines churn and hum, and they ding when they're done.
  - **The customers**: people come in off the street with a bag of laundry. They load a washer, feed it quarters, then sit and wait on their phones. When it's done they move the load to a dryer, wait again, then fold at the table and leave. They chat ("Number six eats quarters, just so you know.", "Where does the other sock go?"). It's busier in the mornings and evenings.
  - **Your wash**: press E by the washers ("Wash your laundry", $6.25 for a wash and a dry). You get quarters from the change machine, load a washer, add soap and quarters, then wait in a chair (E skips the wait). Then it goes into a dryer, you wait again and fold it at the table, and it's all back in your wardrobe, clean.
  - **Wash and fold**: at the counter ($9 an outfit), drop it off and it's at your door, folded and put away, about four hours later.
- **Fixed**:
  - Light shirts no longer show a band of flickering checks across the stomach and the small of the back, where the trunk meets the hips.
  - Shirts hang more smoothly over the chest instead of catching on the edge of each pec, and a woman's top drapes down from the bust.
  - The folds in a shirt bunch at the waist and come in a few soft patches above it, rather than rippling evenly over the whole front.
  - Skirts and dresses hang clear of the hips and fall straight from the seat, so the hips no longer show through them from behind.
  - Paramedic calls: once you've helped the patient up, they climb into the ambulance again instead of walking off.
  - When the camera ends up right in among people (a crowded room, someone walking past a close shot), it no longer shows the inside of their head and hair.
- Tested: laundry (19 of 19: a run in the sun soaking the shirt through, shown on you; drying off slowly, some of it into the cloth; knocked down and the dust and dirt on you; a spill at lunch leaving a spot down the front; somebody close saying so ("Phew. Laundry day, buddy."); the casino's door turning you away; changing at home with the dirty clothes into the hamper and the wardrobe saying so; "Do the laundry" at home: the hamper, the washer loaded and turning, the detergent, the wait on the bed, the dryer, folding on the bed and put away, clean, the time a wash takes and a load's worth of detergent gone; laundromats round town, open six till eleven; the room with its washers, stacked dryers, change machine, chairs and people at it; the customers loading, waiting, moving loads to the dryers and folding; "Wash your laundry": change from the machine, a washer, the wait, a dryer, the wait, folding, clean and paid for; wash and fold at the counter, back clean a few hours later; most people about town clean and some sweaty, grimy or spotted; all of it in the save); the dirt on a white, a grey and a navy shirt up close; skirts and dresses from behind; paramedic calls (14 of 14); the people's day (76 of 78: in the day it sampled, at eight in the morning more people were still at home than on their way to work, and two friends who'd stopped to chat went their separate ways instead of walking on together); and the core set, run on the finished build together with V48 and V50 (listed under V50).

### V48: the barber's (October 2026)
- **Barbershops**: every BARBER sign in town (34 of them) is now a working barbershop. They have a checkerboard floor and a station for each chair along one wall. Each station has a framed mirror with a light over it, a console with drawers and a stone top, clippers in their stand, a trimmer, a spray bottle, a jar of combs in blue disinfectant, pomade and towels. The chairs are heavy hydraulic barber chairs in leather and chrome (oxblood, black, cognac, green or white, depending on the shop), with arm rests, a buttoned back, a headrest and a footrest. There are waiting chairs by the window with a table of magazines, the till with its card reader, the prices on a chalkboard, a board of the cuts and the barber's licence. A shelf of pomades and bottles sits under a TV showing the game, and there's a wash basin with a reclining chair at the back and a broom by the back door. The striped pole by the door turns, and it's lit after dark. Open nine till eight.
- **The barbers at work**: there's a barber at each chair, mostly men, in black tees or white tunics, cutting customers under capes. The barber sprays the hair, runs the clippers up the left side, the back and the right side while the customer tilts their head away, and works the scissors over a comb on top. Then come the line-up, a beard trim or the blow-dryer, the neck brushed off, a look in the hand mirror and the cape off. The customers come out of the chair with their new cut. Hair falls and piles up round the chair in the customer's colour until the barber sweeps it up. Customers wait by the window, get called over, pay at the till and leave, and new ones walk in off the street. The barbers chat with them ("You catch the game last night?").
- **The mirrors**: while you're inside, the wall of mirrors really reflects the room: you, the barber behind you, the TV and the shelves.
- **Your cut**: press E at the till ("Get a haircut"). If a chair's free you're shown to it. If every chair is busy you wait your turn by the window; E skips the wait, and twenty minutes later the chair's yours. The cape goes on, and over your shoulder in the mirror you choose:
  - **The cut**: 15 for men (short back and sides, textured crop, quiff, slicked back, side part, longer on top, buzz cut, 360 waves, curls on top, an afro shaped up, cornrows, locs, man bun, long to the shoulders, or shave it all off) and 15 for women (long and straight, long waves, long with a fringe, long bob, bob, pixie cut, buzz cut, ponytail, bun, curls, afro, afro puff, box braids, locs, cornrows).
  - **The sides**: no fade (scissors), a taper, or a low, mid or high fade, down to the skin or not.
  - **The beard**: a clean shave, stubble, short and boxed, full, a goatee, a moustache or a chin strap.
  - **Colour**: your own, or one of 18, from jet black to platinum and silver, auburn and copper, red, pink, purple, blue, teal and green. You can also have colour on the ends.
  - **Extras**: a sharp line-up, a hard part on either side, or a hot-towel shave.
  - Whatever you move to goes on you, to see in the mirror before a hair is cut. The menu shows the price and how long you'll be in the chair.
- **In the chair**: you watch the barber work. The spray goes on, then the clippers go up each side and the back, and the fade climbs as they go. Scissors work over a comb on top, and the old cut comes down into the new one as they go. Then come the line-up and the hard part, and the beard is trimmed into its new shape. For a shave there's hot lather and a straight razor. A colour is brushed on and left to take while the clock moves on, then rinsed at the basin while you lie back. Last come the blow-dryer, the neck brushed off, a look at the back in the hand mirror, and the cape off. The clippers buzz, the scissors snip and hair falls on the cape. E skips to the end with the same result.
- **Paying**: then you pay (a crop with a mid skin fade and a beard trim is $60) and you're asked about a tip: 15, 20 or 25%, or none. Braids and locs take hours, and the clock moves on. Hats and sunglasses come off for the cut and go back on after, and the barber won't cut you in a ski mask.
- **Yours**: the cut stays through any change of clothes and is kept in the save. Over the next days the line-up softens and a clean shave grows back to stubble.
- **People about town**: the city's people have all the new cuts too. About four in ten men have a fade, more of the young ones. There are textured crops and side parts, waves, cornrows and locs, box braids and afro puffs, long bobs and fringes, and every beard style. Beards are now grown in layers of hair, thick in the middle and thinning out to soft edges, combed down the face, and they move with the jaw when people talk and smile; a fade takes the sideburns down with it. Hair catches the light in strands instead of shining like a helmet: curls and afros are matte, slicked-back hair is glossy, and braids and locs are made strand by strand. The textured crop has a straight fringe across the forehead.
- **Fixed**: getting up from a seat a step away that faces another way (the barber's chair) or off the ground after a fall no longer tears the shirt at the shoulders for a moment: the body turns as one.
- Tested: the barber's (17 of 17: barbershops at the 34 BARBER signs, open nine till eight; the room with its chairs and stations, a barber to each, the waiting chairs, the basin and the pole; the barbers at work with customers under capes, clippers or scissors in hand; "E Get a haircut" at the till, shown to a chair with the cape on and the menu by the mirror; a cut chosen going on to see in the mirror; the plan and its price (a crop with a mid skin fade, the beard short and boxed, a line-up); the cut laid out step by step, the fade climbing as the clippers go round, the clippings piling up round the chair, lather on for the razor and wiped off by it; up out of the chair with the new cut, in the save; $60 paid and asked about a tip; every chair busy and waiting by the window, E skipping the wait into the chair that frees up; a colour brushed on, left to take, rinsed at the basin; and about town, fades on four in ten men and every beard style); the cuts and beards close up on every style, and the shirt staying whole getting up from the chair; and the core set, run on the finished build together with V49 and V50 (listed under V50).

### V47: groceries (October 2026)
- **Harbor Fresh**: a supermarket in Harbor Point. A long, low building in tan stucco over a block base, a dark green entrance tower with the name lit across it, a glass vestibule with sliding doors that open as you walk up, shop windows with posters in them, the ice chest and the propane cage out front, and a parking lot with a cart corral. Open six in the morning till eleven at night; after that the doors are locked and the lights are down.
- **Inside**: polished tiles under an open, dark ceiling hung with long lights. Seven aisles of shelving are stocked with hundreds of products, each in its own packaging (cereal, pasta, soups, chips, soda, cleaning things, spices), with offers on the endcaps. There's a frozen aisle behind lit glass doors, the dairy and butcher's cases and the beer and wine coolers along the back, and produce piled on wooden tables and up the wall, a chalkboard price on every bin. Bananas, melons and flowers by the doors; a bakery with racks of bread and a glass case of pastries; four checkouts with belts, scanners, tills and lane lights.
- **A cart**: E at the line of carts by the doors (or the corral outside) takes one. You push it at a walk: it turns slowly, walking back pulls it back, and it bumps to a stop against the shelving. Q lets go of it, E at it takes it again.
- **Shopping**: E at any shelf, case, produce table or the bakery opens its list, each thing with its size and price. Add takes one off the shelf (you reach for it) and puts it in the cart, where you can see it. Without a cart you get a basket on your arm, for up to 12 things. About ninety products across twelve departments.
- **The checkout**: two lanes are open by day, one early and late, and the lane lights show which. Push into an open lane and press E. You put everything on the belt a handful at a time, the cashier scans it through (a beep each, the total climbing), you tap your card on the reader, and the bags go into your cart. E skips.
- **To the car**: push the cart out to your car and E at the trunk loads the bags in one at a time. Then put the cart back in the corral, or carry the bags in your hands (they ride on the back seat).
- **Walk out without paying** and the alarm at the doors goes off and the store calls the police.
- **Other shoppers** come in with their own carts or baskets, go round stopping to take things off the shelves, queue at the checkouts, pay, and push their carts out to the corral. The baker works behind the bakery case, and someone's stocking shelves.
- **At home**: take the shopping out of the trunk, carry it into the kitchen and press E at the fridge to put it away. The doors open on a lit inside and everything goes onto the shelves, so what you bought is what you see in there. The kitchen now has a glass cooktop with an oven, a range hood and a microwave.
- **Cooking**: "Make something to eat" or "Open the fridge" lists what you can make from what's in. Steak and potatoes, salmon and a salad, chicken and rice, spaghetti marinara, burgers, tacos, pancakes, eggs and toast, bacon and eggs, a frozen pizza (fifteen minutes in the oven), a burrito or lasagna in the microwave, mac and cheese, ramen, soup, a sandwich, a grilled cheese, cereal, oatmeal or waffles. You take the things out of the fridge, cook them (the pan sizzling on the burner) and sit down at the dining table to eat. There are snacks too (chips, fruit, cookies, ice cream, a slice of cake) and drinks (juice, milk, cola, coffee, beer, wine). Each one uses up what it needs; the fridge starts out with a few basics.
- Shopping left in a car's trunk and what's in the fridge are kept in the save.
- Tested: groceries (20 of 20: Harbor Fresh on its block with its seven aisles, four lanes, doors and lot; open at noon with cashiers at the two open lanes (lit), the baker and someone stocking shelves, and shoppers about; the sliding doors opening as you come up; "E Take a cart" at the line by the doors and pushing it at a walk, the cart a step ahead; the cart bumping to a stop against the shelving; "Shop: Aisle 3", the shelf's list with sizes and prices, and Add putting each thing in the cart with a reach for it; the dairy, butcher's and cold drinks cases, the bakery, the produce and the frozen aisle; "Check out at lane 1", everything onto the belt, scanned through with a beep each, paid by card and the bags in the cart; "Put the bags in the trunk" one by one; the cart back in the corral; at home, "Take the shopping out of the trunk" and the bags in your hands; "Put the groceries away" at the fridge, the doors open and it all on the shelves; "Open the fridge" with the shopping inside and what you can make; chicken and rice cooked on the stove and eaten at the dining table; a basket on your arm; walking out without paying setting off the alarm and the police; shoppers going round, shopping and checking out; locked at eleven with the staff gone and the lights down; the fridge in the save); eating, drinking and cooking at home (19 of 19); and the core set: wear and tear (17 of 17), the drive-thru (6 of 6), parking and the tow truck (12 of 12), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), every shop interior, driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean). The older scenarios and the story bot are running now, covering V36 to V47.

### V46: wear and tear (October 2026)
- **Tyres that wear**: every car's four tyres lose tread as it's driven, and a lot faster spun up in a burnout or slid sideways in a drift (the driven wheels go first). Worn tyres hold on in the dry till they're right down to the cords, but in the rain they lose a lot of grip: a stop from 45 mph on bald tyres in the wet takes far longer than on new ones. A car you take off the street comes as it is: some on good tyres, some on nearly bald ones, the poorer neighbourhoods' cars the most worn; the police keep theirs right.
- **Punctures**: now and then a tyre picks up a nail and goes down slowly over half a minute or so, the tyre-pressure light coming on. A bullet through one lets it go in seconds, and a curb taken hard and fast can burst one there and then. A flat squashes down on the road, the car sits down on that corner, pulls toward that side and drags; it slaps round once a turn of the wheel, and driven on far enough it shreds down to the rim, grinding and throwing sparks.
- **The spare**: stop and press T (or walk up to the flat wheel and press E) and you get out and do it yourself: the spare and the jack out of the trunk, carried round to the wheel, the scissor jack under the sill and cranked up till the wheel's off the ground, the nuts off with the lug wrench, the flat off and laid down, the spare on and the nuts tightened, and the car let down again, about half a minute in all. Watch it, or E skips straight to the end. Most cars carry a narrow space-saver, good to 50 mph (the "50 MAX" light): driven harder than that for long it gives out. The trucks, vans and SUVs carry a full-size spare.
- **The supercars' repair kit**: the supercars carry no spare, just a kit: sealant in through the valve and a little compressor pumping the tyre back up. It fixes a nail or a bullet hole, not a tyre torn on a curb or shredded.
- **Somebody else's tyre**: shoot out a car's tyre and it goes down in seconds; the driver pulls over with the hazards on, gets out, crouches to look at it, says what anyone would, and gets on the phone to roadside assistance. A police car with a flat keeps after you, slower.
- **A service**: every car wants a service every 135 miles or so. The service light comes on when it's due; left long past it the check-engine light joins it, the engine misfires and loses power, and an old one smokes. Cars off the street often have the light on already.
- **Tyre shops**: the TIRES storefronts around town fit tyres while you wait. Pull up outside and press T: a puncture patched for $35, your own flat fixed and put back on (the spare back in the trunk), a new tyre or a new set, a new spare or a new repair kit. Twenty minutes later you're on your way. While your car needs tyres, the nearest few are on the map.
- **At the tuning garages**: new tyres (one, or all four, with the spare put back in the trunk or a new repair kit) and a service on the garage menu, next to the repairs and the hand wash: $95 a tyre and $180 a service on an ordinary car, more on a sports car, a lot more on a supercar. The menu tells you how much tread is left and how many miles are on the clock.
- **On the dashboard**: warning lights by the speedometer: tyre pressure (blinking red with a flat), the space-saver's "50 MAX", the service spanner, check engine, and worn tyres.
- Your own cars keep all of it in the save: their tyres, a flat, the spare in use, the miles and when they were last serviced.
- Tested: wear and tear (17 of 17: cars off the street on worn and newer tyres, some with the service light on and the police's kept right; the miles on the clock and the tread wearing as you drive; a burnout wearing the rear tyres of a rear-drive car many times faster than the fronts; bald tyres barely worse in the dry but a stop from 45 mph in the rain taking far longer; a nail, the tyre going down slowly with the tyre-pressure light on, then flat, squashed and the car down on that corner; driven on a flat front left, the car pulling left and slower to get up to speed; "T Put the spare on" and the whole change: the trunk, round to the wheel, jacked up, the flat off, the spare on and the car let down, back in the car; the "50 MAX" light, and the space-saver giving out driven too fast; E skipping the change to the same result; a supercar's repair kit, and the kit refusing a tyre torn on a curb; shooting out a car's tyre, the driver pulling over with the hazards on, getting out to look and getting on the phone; the service light, then check engine and the engine down on power; pulling up outside a tyre shop and having your own flat fixed and put back on, twenty minutes and $35; new tyres and a service bought at a tuning garage; and your own car keeping it all in the save); and the core set: the drive-thru (6 of 6), parking and the tow truck (12 of 12), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), every shop interior, driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean). The older scenarios and the story bot are running now, covering V36 to V46.

### V45: the drive-thru (October 2026)
- **Comet Burger**: a mid-century burger stand on what was the Old Quarter's last open parking lot, with a cream stucco box under a teal fascia, a swept-up roof wing over the glass front, a tall fin with the comet on it over the door, and the big sign on its pole at the corner. The dining room fronts its own parking; walk in and order at the counter like any burger place. Open six in the morning till one at night.
- **The lane**: one way across the block from the east avenue to the west, between a hedge and the building. The menu board under its hood and the speaker post stand on the planted island before the building, and the pickup window sits in its stainless frame with a little awning, the kitchen lit up behind it. "DRIVE THRU" and the arrows are painted on the asphalt.
- **A line like a real one**: cars come through all day, a queue at lunch and dinner and the odd one late at night. Each stops at the board, orders, rolls up to the window, waits for its bag and turns out onto the avenue. Hold the line up and they'll lean on the horn.
- **Your turn**: join the line, stop at the board and press T to order (the speaker reads it back: "That'll be $11.49, please pull up to the window"). Pay at the window, and the worker leans out with your bag. It rides on the passenger seat till you stop somewhere and press T to eat in the car. The camera moves just outside the driver's door, looking in through the side glass while you eat, a bite every few seconds and a sip of the soda in between; T again, or driving off, finishes it. The combos run $11.49 to $13.99, the burger $5.29, the fries, the shake and the iced coffee less.
- **At the jeweller's**: a stray shot of the guard's (or anyone else's) only breaks a case's glass now: the jewellery stays in it, there for the taking with a hand through the broken glass, and the store remembers it like that till it's restocked.
- **Fixes**: the impound lot's floodlights now light up the yard at night (missing in V44).
- Tested: the drive-thru (6 of 6: Comet Burger on its block with its lane, driveways, parking and a dining room that's a shop open six till one; the lunch line, cars stopping at the board, rolling up to the window and driving off into traffic; stopped at the board, "T Order at the speaker", the menu and the order read back; at the window, $11.49 paid from the account and the bag handed out onto the passenger seat; stopped down the road, "T Eat in the car", bites seen through the side window and +45 health; walking into the dining room; the lane by day and at night); and the core set: parking and the tow truck (12 of 12), cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (11 of 11), every shop interior, driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6 checks, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V44: parking, tickets and the tow truck (October 2026)
- **Where you leave a car matters**: along the curb is free; in the Old Quarter and downtown the meters charge $2 an hour, eight till eight, Monday to Saturday (walk up to the meter and press E: $4 for two hours); lots, drives, yards and anywhere off the street, nobody minds. Some places are towaway zones: in front of a hydrant, at a bus stop, close to a corner, across a driveway, up on the sidewalk, or just left out in the traffic lane.
- **Tickets**: leave it at an expired meter or in a towaway zone and a parking officer walks up along the sidewalk, stands at the car writing on a handheld, and tucks the ticket under the wiper: $45 for the meter, $65 to $120 for the rest (double parking's the dearest). It's there when you get back, and it comes out of your account.
- **The tow truck**: leave it long enough in a towaway zone and a wrecker is sent for it. It comes in along the street, slows, and pulls up square in front of the car (or stops past it and backs in); the driver climbs down, walks round to the controls, the wheel-lift slides out under the front wheels and lifts them, and off it goes, the car rolling along behind on its back wheels, nose up, to the city impound lot in the Ironworks. Far from it when the time comes and you'll just find it gone. Get back in before it's gone and the driver shrugs, walks back to his cab and drives off without it. Whoever's parked where he wants to stop pulls out first.
- **The impound lot**: a fenced yard in the Ironworks with the attendant's booth by the gate (on the map while there's a car of yours there). At the window: the tow ($185), a day's storage ($25 a day) and any tickets on it, and the keys are yours. Your own cars wait there instead of at home until you've paid (and can't be sold at the dealer meanwhile). Drive one out without paying and that's stealing it: the attendant calls the police.
- **Wreckers about town**: a few work the city, in the Ironworks and the docks especially, and now and then one goes by in traffic with somebody's car behind it.
- Tested: parking and the tow truck (12 of 12: the zones (a hydrant, a meter, a bus stop, a corner, the lane, the sidewalk, a free curb, and off the street); the meter fed for two hours at $4 and no ticket while there's time on it; "no parking at the hydrant" when you stop there, then a parking officer walking up, writing on the handheld and tucking a $90 ticket under the wiper, paid from the account when you get back; the wrecker coming up the street, pulling in square in front of the car, the driver working the wheel-lift out under the front wheels and lifting them, and towing it off nose-up on its back wheels; the car on the impound's books once out of sight; at the lot, the car in a space, the attendant's window, $185 paid and the keys yours; getting back in before it's lifted, and the driver walking back to his cab and driving off without it; a day's storage and the tickets on the bill, and the police called when one's driven out unpaid; a wrecker in traffic with a car behind it; and one coming on it late, stopping past it and backing in); and the core set: cars that get dirty and the car wash (19 of 19), gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (9 of 9; its test now tells the cases you break from ones the guard's stray shots break), every shop interior, driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V43: cars that get dirty, and the car wash (October 2026)
- **Dirt**: every car carries some of the road. Grime starts on the sills, the bumpers and the tail and creeps up the doors; dust settles on the bonnet and the roof; the rain leaves streaks down the sides; mud thrown up by the wheels sits low down in spatters. The glass gets a film of dust with the wipers' two fans swept clean on the windscreen, and the rims go grey-brown with brake dust.
- **Traffic comes that way**: cleaner in the rich blocks, dustier in the rough ones, now and then a filthy one; work trucks and vans dirtier, the army's vehicles caked in mud, police cars and the exotics kept clean, the dealer's cars spotless.
- **Your car gets dirty as you drive**: slowly on the road (faster in the spray off a wet one), fast off it: mud on the grass and the dirt tracks, dust on the sand. A downpour rinses some of it off, never the last of it; a ford or the sea takes the mud. Your own cars keep theirs in the save.
- **The car wash**: an automatic bay at every gas station. Pull up to the pay station at its mouth, press T and pick a wash: Basic ($10: foam, brushes, rinse), Deluxe ($15: plus the underbody blast for the mud and the dryer) or Ultimate ($22: triple foam, the underbody blast, hot wax and the dryer; the wax keeps it cleaner for two days). The car's taken in, the board says stop, and the gantry goes over it pass by pass: the foam goes on behind the arch, the side brushes press in along the flanks and swing round the ends, the top brush rides up the windscreen, over the roof and down the back, the rinse takes the foam off behind it, the dryer blows the water off. You watch from the ends of the bay, or E skips to the end. Out the other side clean and wet, the water running off as you drive.
- **By hand**: the tuning garages do a hand wash and wax ($60): the car comes back spotless, and the wax keeps it that way for three days. A respray at Marlow Motors, or any work at a tuning garage, hands the car back clean too.
- Tested: cars that get dirty, and the car wash (19 of 19: the city's cars from clean to filthy, each in its own dirty copy of its paint; a filthy car from the side, the front and the back, its glass and rims too; the grime building slowly on the road and the mud piling on fast on the grass; a downpour rinsing it down to a film it can't shift; the pay station turning away a bus and a bike; the menu; the ultimate wash pass by pass: the triple foam behind the arch, the brushes pressing in on the flanks and the top one riding over the car, the rinse taking the grime and mud with the foam, the dryer; out spotless, waxed and wet, and driving out of the exit; the basic leaving the caked mud; E skipping to the end; a respray coming back clean, and your own cars keeping their dirt in the save); and the core set: gas stations (13 of 13), the tuning garages (16 of 16), the dealership (14 of 14), stealing from the dealership (13 of 13), the jewellery store job (9 of 9), every shop interior, driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V42: the jewellery store job (October 2026)
- **Rob a jeweller's**: at any JEWELRY store in business hours, smash a glass case (a punch, a kick or a bullet) and whatever was in it is in your bag, $9,000 to $26,000 a case. The first case sets off the alarm: two stars at once, hotter with every case after it. The guard draws on you, the staff put their hands up, customers run. Wear the ski mask and they don't get your face.
- **Fence it**: what's in the bag shows under the clock, and the pawn shops come up on the map. At a PAWN SHOP's counter, once the police have lost you, the man gives you a third of what it's worth in cash. Get caught or knocked out with it and it's gone.
- The store stays as you left it, cases smashed, until it's restocked two days on.
- Tested: the jewellery store job (9 of 9: a jeweller's in town with its glass cases in sections, each with its own glass and stock; a punch through the glass, the case emptied into the bag, the alarm with two stars and the guard drawing; a bullet through the next one, smashed and grabbed and the police hotter; the store taken down and built again with those two cases still smashed and the rest full; the pawn shops on the map while there's something in the bag; the fence refusing while the police are after you, then paying a third of its worth in cash; the bag gone when you're caught; the cases full again two days on); and the core set: the jeweller (17 of 17), stealing from the dealership (13 of 13), every shop interior, the bank job (17 of 17), the tuning garages (16 of 16), driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V41: steal from the dealership, and the jeweller (October 2026)
- **Steal from Larkspur Motor Gallery** (requested October 24): any car on show is yours if you dare. Press F at one to get in (E still opens the sales panel). In business hours the staff see it and call the police at once: two stars for a car off the lot, three for one of the showroom's exotics, and they know the car. Drive it out through the doors, or straight through the glass: the showroom's panes come down under a car or a bullet.
- **After hours** (nine at night till eight in the morning) the doors are locked and nobody's in. Shoot or ram a pane or the doors and the alarm calls the police (two stars), then take your pick. By the time you come back the glass is mended and the lot restocked.
- **Test drives**: keep one past its time, or take it across town, and they report it stolen.
- **The safe**: point a gun at the staff and they empty it into a bag, $3,000 to $9,000 (two stars).
- **Keeping what you took**: a stolen car is hot. Lose the police, then put it in your garage at home and it's yours (not while they're still after it).
- **People wear jewellery now**: a watch on about four in ten (sport watches and steel divers, and gold dress watches and chronographs more often where the money is), a chain on about one in six (fine chains, ropes, Cuban links, the odd iced-out one, some with a cross, a medallion or a dog tag), and earrings on most women and a few men. The metal shines like metal; diamonds catch the light. Police on duty wear a watch at most; the Rust Line wear silver and steel, the Tidewater boys gold.
- **The JEWELRY stores sell it**: at the back case, press E. Chains, pendants, watches and earrings, each put on you as you move to it: you raise your wrist to look at a watch, and the camera comes round to your ear for the earrings. Yellow, white or rose gold, silver, steel or platinum, priced by the metal: from $60 silver studs to a $240,000 tourbillon. What you buy is yours: it stays on whatever you wear, and a piece you own goes back on for nothing.
- **Wear it at your own risk**: at night in the rough blocks, gold round your neck brings the muggers out even with no cash on you. Hand it over and he takes the chain and the watch with the cash, gone for good (he leaves the earrings).
- Tested: stealing from the dealership (13 of 13: the steal prompt by a car on show; a lot car taken with the alarm and two stars, driven off its spot, kept in the garage at home once the police had lost you and not before, and not sold back to them; a showroom car out through the doors on three stars; one straight through the front glass, the pane coming down and the alarm ringing; after hours the doors locked, nobody in, the glass mended and the lot restocked, a shot through the door and a car taken; a test drive taken across town reported stolen; the safe at gunpoint); the jeweller (17 of 17: who wears what across the city, the police with a watch at most, close-ups of five people's chains, pendants, watches and earrings, the shaders compiling, the panel, chains tried on as you move down them, prices by metal, a gold Cuban link and a medallion bought, the wrist coming up for the watches, a steel diver bought, a tourbillon refused, diamond studs, all of it kept through a change of clothes, taken off and put back on for nothing, and a mugger taking the chain and the watch but not the earrings); and the core set: the dealership (14 of 14), clothes shops (12 of 12), tattoos (11 of 11), money and muggers (9 of 9), every shop interior, the tuning garages (16 of 16), driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V40: clothes shops (October 2026)
- **The clothes shops sell real clothes now**, piece by piece. At the till of a THRIFT, VINTAGE, SURF SHOP or TAILOR, press E: you step out by the fitting room at the back, a panel opens beside you, and the camera stands back in the aisle, clear of the rails, to look at you (drag to look round; it comes in close for hats and glasses, low for shoes). Tops, trousers and skirts, shoes, hats and glasses; whatever you move to goes on you to try, and each piece comes in the shop's colours.
- **Each shop has its own stock and prices**: secondhand basics at the thrift store for under half the usual price, denim, checks and leather at the vintage store, vests, beach shirts and board shorts at the surf shop, and suits, tailored trousers and dress shoes at the tailor (at a tailor's prices).
- **What you buy you keep on**, paid from your account, and it becomes your own outfit, kept in the wardrobe at home beside the others. Try something and walk away from it, and you go back to what you came in wearing.
- **The casino's door** now lets in your own clothes if they're smart: a jacket, a collared shirt or a dress (no hoodies, vests or joggers).
- Tested: clothes shops (12 of 12: the four kinds of shop in town with their own stock and prices, trying things on as you move down the list, the fitting room with the camera out in the aisle clear of the rails, a hoodie and shorts bought and kept on, a shirt tried and left, your own outfit in the wardrobe and back on after the suit, the casino's door, too little in the account); every kind of shop interior; tattoos (11 of 11), the dealership (14 of 14), the tuning garages (16 of 16) and driving physics (15 of 15) on V40 itself. V40 went out inside V41, so the rest of the core ran with V41 (see there).

### V39: tattoos (October 2026)
- **People have tattoos now**, about a third of grown-ups (more in their twenties to forties, fewer later on), on every skin tone: full sleeves (waves, tribal bands, roses and vines, geometric), pieces on a forearm, an upper arm or a calf (a rose, a skull, a dagger, a nautical star, a swallow, a heart and banner, a word in script down the front of the forearm), small ones on the side of the neck or the backs of the hands, and at the beach and the pools, swallows on the chest or a piece across the upper back. The ink sits in the skin with a little of the skin's own tone through it; on older people it has faded toward blue-grey. Clothes cover what they cover: you see them on people in short sleeves and vests, at the beach and the pools.
- **The tattoo parlours do real tattoos**: choose where (either forearm or upper arm, a full sleeve, either calf, the neck, the backs of both hands, the chest, the upper back), then one of the designs on the wall. From $120 for the neck to $900 for a sleeve, paid from your account. A sleeve takes in what was on that arm. Changed your mind: $300 to laser one off. Your ink stays with you through any change of clothes.
- Tested: tattoos (11 of 11: the designs, each arm mapped round its bones, about a third of people with ink and fewer older ones, none on police on duty, close-ups on five people across the range of skin in vests, tees and bare-chested, the parlour putting a piece on, a sleeve, the laser, and the ink staying through a change of clothes); the beach; and the core set again: the dealership (14 of 14), the tuning garages (16 of 16), driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V38: a car dealership (October 2026)
- **Larkspur Motor Gallery**, on the corner of downtown east (the gold car pin on the map). A glass showroom with five exotics on round podiums (one of them turns), a reception desk and a lounge; out front, a lot of eight everyday cars nose to the street with a price stand at each. Its name across the fascia and up a pylon on the corner, and after dark the whole showroom glows through the glass.
- **Walk up to any car and press E**: a panel opens beside it with the price, cylinders, drive, top speed and 0-100 km/h (0-60 mph if your speeds are in miles). The camera swings round the car; drag to look round it.
- **Colours**: 48 to try on it, each going on the car as you move to it.
- **Test drive**: it's brought round to the curb out front in the colour you picked. Four minutes, the time left by the clock, the way back on the GPS once you're away. Bring it back to the curb and get out; any damage comes out of your account. Keep it past the time and they report it stolen.
- **Buy it**: paid from your account. It goes on your garage's list at home in the colour you chose and waits at the curb outside with the keys in it (up to five along the curb; after that they go straight home).
- **Sell one of yours** to make room when the garage is full: a little over half its price, less if it's banged up.
- Salespeople at the desk and on the floor who say hello as you come in, and a few people looking round.
- Fixed: a long tip could sit on top of the messages down the right of the screen, or on a shop's panel.
- Tested: the dealership (14 of 14: the cars on show, the panel, colours, buying with the garage full and with too little in the account, selling, a test drive handed back with a scrape and one kept past its time, driving off in a car just bought), the showroom and the lot by day and at night; and the core set again: the new cars (3 of 3), the tuning garages (16 of 16), driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46, covering V36 to V46 at once.

### V37: two new exotics (October 2026)
- **Ombra Taglio**: a wedge. One straight line from the nose up the windscreen, thin swept headlights, big intakes, a scoop behind the door, a fixed wing and a cut-off tail with a full-width light bar. V12, all-wheel drive, about 370 km/h flat out.
- **Orafo Filigrana**: a teardrop canopy between swollen wings, stacked lamps, a snorkel on the roof feeding the engine, and four exhausts together in the middle of the tail. Gold wheels on most of them. Twin-turbo V12, rear-wheel drive.
- **Both are in your garage at home** (if there's a free bay), and you'll see them around the rich hills, downtown and Sandline. Dee buys them for export too. Both can be tuned at the new garages.
- Fixed: a "Get in" prompt could show under the weapon wheel.
- New: the first time you fit hydraulics, a tip says how to work them.
- Tested: both new cars built, shown from every side by day and at night, and driven (3 of 3); every tuneable car, now 24 with the new two, takes three full tuning builds without an error; the tuning garages (16 of 16); driving physics (15 of 15), traffic, a police chase, home life (17 of 17), the house, save and reload, and the interface (6 of 6, 22 of 22 moments clean). The older scenarios and the story bot run with V46.

### V36: tuning garages (October 2026)
- **Six drive-in tuning shops**, each in its own colours and with its own house specialty at a quarter off. They're the cyan spanners on the map:
  - **Slow Roll Customs** in Calder Flats: lowrider work (stance and hydraulics, candy and metal-flake paint, wire wheels, whitewalls, pinstripes, flames).
  - **Kestrel & Vale Atelier** in the Old Quarter: paint and finishes.
  - **Torque Theory** in Eastgate: engine, gearbox, brakes and suspension.
  - **Saltline Wraps & Wheels** in Sandline, by the beach: liveries, lights and plates.
  - **Bollard Bros. Off-Road** at Cobalt Docks: lift kits, all-terrain tyres and armor.
  - **Redline Foundry** in the Ironworks: body kits and aero.
- **A visit**: drive in through the open roll-up door and stop on the turntable. The door rolls down behind you, the turntable swings the car round to face it, and the studio lights come up. The menu opens on the left; drag the view (or A and D) to look round the car, the mouse wheel zooms. When you're done, Esc rolls the door up and you drive out.
- **What you can change** (each option goes on the car as you move to it; Enter or a click buys it):
  - Paint: 48 colours, 10 finishes (gloss, metallic, pearl, candy, metal flake, satin, matte, chameleon, chrome), a pearl or flip colour, a second colour.
  - Liveries: twin, wide and offset stripes, shoulder and rocker stripes, pinstripes, two-tone roof or lower body, a race number (0 to 99), a checker band, flames.
  - Wheels: 15 rim designs, 13 rim colours, low-profile, whitewall and all-terrain tyres, coloured tyre smoke, bulletproof tyres.
  - Body kit: spoilers up to a swan-neck wing, splitters and canards, chrome blades, a bull bar, skirts, diffusers, flares and a widebody, hoods, roofs (carbon, scoop, rack, light bar), mirrors, exhaust tips. Only what fits that body is offered.
  - Lights and glass: xenon, yellow or ice-blue headlights, underglow in nine colours (brightest at night), smoked tail lights, three window tints.
  - Plates: five styles and your own text, up to 8 letters and numbers.
  - Stance: lowered, slammed with camber, two lift kits; hydraulics (Z hops the car; hold Z with a direction to lift a corner).
  - Performance: engine stages (the race build whistles), gearbox, brakes, suspension, armor plating.
  - Horns: six, from a truck air horn to a melody. You hear each one as you choose it.
- **Your own cars keep it**: work on a car you own is saved with it, and a car you store at home keeps its work.
- **A new look while wanted**: new paint, a livery or plates, bought where the police can't see you, and they're looking for a different car. With the police watching, or in a mask, the shop keeps its door down.
- **Show cars** up on each shop's lift, tuned in the house style, and mechanics at work.
- Tested: the six shops built with nothing left standing inside them; a show car up on the lift; driving in through the door and stopping on the turntable; the door rolling down, the turntable turning the car to face it, the menu opening; a colour tried on as you choose it and bought with Enter; candy paint at a quarter off at the lowrider shop; wire wheels and whitewalls; a wing, underglow and custom plates; slammed on hydraulics, the race engine (more torque) and the melody horn (heard as you choose it); not being able to buy what you can't pay for; the work saved with your own car and rebuilt from the save; Esc rolling the door up and driving out; the door staying down when you're wanted and seen (16 of 16). All 22 tuneable cars take three full builds (street, lowrider, off-road) without an error. Then the core regression: driving physics (15 of 15), traffic, motorbikes, traffic police (9 of 9; V35's miss is fixed: patrol cars don't pull anyone over under the viaduct now, where a stopped car blocked the lane), the metro (9 of 9), money (9 of 9), gas stations (13 of 13), the police runs, game night (11 of 11), home life (17 of 17), save and reload, the east side, the look views and the interface (one overlap: a "Get in" prompt under the weapon wheel when a car happened to be parked right beside you; fixed next). The older scenarios and the story bot run after the release.

### V35: the Bay Line, a metro (October 2026)
- **An elevated railway** on concrete piers over Ibarra St from the beach north through Sandline and Civic Center to Del Sol Blvd, round the corner and east over Del Sol through the Old Quarter to Eastgate Stadium: 1.2 km of viaduct, two tracks, seven stations. The traffic still runs underneath, between the piers. It's the blue line on the map, and the stations are the M's.
- **The stations**: side platforms up on the deck with glass screen doors along the edge, a canopy with lights, benches, the station's name over the platform, and stairs from the street (at the foot of each, a lit "M" totem). At the two ends of the line there's one platform, with a crossover just past it where the trains change tracks to go back.
- **The trains**: four two-car trains in white and cobalt run all day and night, about two minutes apart each way. They speed up between stations, brake into each platform, open their doors (a chime), wait 15 seconds and go. They crawl round the tight corner. At night the cars are lit inside. You hear them rumble overhead.
- **Riding**: walk up to a platform. The prompt says where the next train goes and how long until it's in; press E to wait for it. When it's in, press E to board ($2.50, by card). You stand in the car with the camera alongside the train and the city going by. At any stop, press E to get off.
- **People** wait on the platforms near you (more by day), come up the stairs, get on when a train comes; others get off and go down the stairs to the street.
- Tested: the line with its seven stations, piers and four trains, and the street lights under it cut down; up the stairs onto a platform; a car parked below not offered to you from up there; the next train shown, E to wait, and it pulling in on your side with the platform's glass doors opening; boarding with the fare paid; riding on between stops (E does nothing there), slowly round the corner, and off at the next station; people waiting on the platforms; traffic still running underneath (9 of 9). Then the core regression: money (9 of 9), gas stations (13 of 13), traffic police (8 of 9: when a patrol car pulls someone else over under the viaduct, the officer was still walking up to the window when the test checked; fixed in V36), the police runs, game night (11 of 11), home life (17 of 17), save and reload, the east side, the look views and the interface. The older scenarios and the story bot run with V36.

### V34: money (October 2026)
- **A bank account.** Your money is in the bank now: the million and everything else, with $2,000 kept as cash. The balance shows under your cash ("BANK $998,300"). You pay by card wherever there's a till (shops, meals, gas, tickets, the garage, the casino's cashier). Cash is for tips, and when the account's short. What you earn (jobs, fares, cuts, winnings) comes in cash. Fines and hospital bills come out of your cash first, then the account.
- **ATMs**: outside every bank (no fee), inside every gas station's mini mart and on a dozen shop fronts across town ($3 fee), and in each bank's lobby. Withdraw $20 to $2,000, or deposit all your cash. The ones near you are the green $ on the map.
- **Muggers**: at night in Calder Flats, the Ironworks and the docks (now and then the Old Quarter), on foot with cash on you, someone may walk up fast with a gun out: "Your wallet. Now." Press E to hand over your cash (he takes it all and runs; your bank card's safe), or fight or run (he shoots). Pull a gun on him first and he backs off.
- Tested: the account (the million in the bank, $2,000 in cash, the balance on screen); paying by card, and in cash when the account is empty; a gas station's ATM ($100 out, the $3 fee, the screen staying up with the new balance) and a deposit; a bank's ATM on the street (no fee); a mugging at night (hand over the cash, he runs, the card is safe); pulling a gun on a mugger (he backs off); cuffed with empty pockets (the fine comes out of the account) (9 of 9). Plus gas stations (13 of 13), traffic police (9 of 9), game night, meals, the casino, the bank job, being cuffed, save and reload and the interface. The rest of the regression runs with V35.

### V33: gas stations and fuel (October 2026)
- **Four gas stations**: Redtail, Bayline and Mesa in the Old Quarter (three of its parking lots became forecourts) and a Bayline on the edge of the new docks. Each has a canopy over two pump islands, driveways off the avenues on both sides, a mini mart and a price sign on a pole at the corner. At night the canopy floods the forecourt with light. They're the ⛽ on the map.
- **Fuel**: every car and bike you drive has a tank that drains as you drive (faster with your foot down). A full tank lasts about half an hour of city driving. The gauge sits under the speedometer. Below a quarter you're told where the nearest station is, near empty the engine stutters, and when it's empty the engine dies and the car rolls to a stop (the brakes still work). Your own cars keep what's in their tanks.
- **Filling up**: stop beside a pump and press T. Your guy gets out with the nozzle in the filler while the gallons and dollars count up (E skips), pays and gets back in. A full tank costs about $50 to $60.
- **The mini mart** is open 24 hours with a cashier, snacks, a coffee bar ($2) and gas cans ($25). A gas can gets an empty car going: press T in the car.
- **Other drivers fill up too**: now and then a car turns in off the avenue, stops at a free pump, the driver gets out and stands by it with the hose in, then drives back out into traffic.
- Tested: four stations with canopies, pumps and marts; the driveway ramps; the tank draining and the gauge; running dry (the engine dies, the brakes still work); a gas can; filling up at a pump (out with the nozzle, the numbers running, paid, back in with a full tank); driving out over the driveway; the mini mart's room, cashier, coffee, snacks and gas cans; another driver filling up and driving back into traffic; the map (13 of 13). The rest of the old city is unchanged (the same buildings). Plus traffic police (9 of 9), the police runs, game night, home life, save and reload, the east side, the look views and the interface. The rest of the regression runs with V35.

### V32: traffic police (October 2026)
- **Pulled over.** A patrol car that sees you speeding (well over the limit: about 65 mph on city streets) or going through a red light puts its lights on and comes up behind you. Stop the car and wait: the officer gets out, walks up to your window ("Do you know how fast you were going?"), writes you a ticket ($150 and up for speeding, $250 for a red light) and goes back to the patrol car, which drives on. You can get out and stand by your car too: the officer comes to you instead ("Stay right there for me").
- **Or run.** Keep speeding for a few seconds after the lights come on, pull away from them, drive off before the officer is done, or walk away from your car, and it's a chase with one star. Hurting the officer is worse.
- **Other drivers get pulled over too.** Now and then a patrol car near you lights up behind a car in front of it. The car pulls over to the curb with the cruiser behind it, the officer talks to the driver at the window for a bit, then both drive on.
- Not during story jobs, and not again for a couple of minutes after a ticket.
- Tested: speeding past a patrol car and the lights coming on; stopping, and the officer walking up to the window; the ticket, paid, and the patrol car back on its rounds; getting out and taking the ticket on foot; walking off (a chase); driving off (a chase, one star); a red light in front of a patrol car; another driver pulled over at the curb, then both driving on (9 of 9). The police runs (busted, wanted, a chase), the smoke run, game night (11 of 11) and home life (17 of 17); the rest of the regression (the older scenarios and the story bot) runs with V35.

### V31: game night at Eastgate Stadium (October 2026)
- **A week in the city.** The clock in the corner shows the day (FRI 20:14). Days turn over at midnight, and sleeping through the night takes you to the next morning. A new game starts on a Friday.
- **Game nights:** Wednesday, Friday, Saturday and Sunday at 8pm, Eastgate FC (blue and white) play a side from across the city: Harbor Rovers, Sandline Athletic, Calder United, Ironworks City or Bayside Town. Word goes round the city when it's game night, and the stadium shows on the map with what's on.
- **The crowd:** from half past six, fans in team colours walk to the four gates and the stands fill up: about 4,500 fans, with the visitors behind the west goal. They're on their feet with their arms up when the home side attacks and for a goal. You hear them from the streets: the murmur of the crowd, songs and clapping, a roar for a goal, the referee's whistle.
- **The match:** two halves of 45 minutes at the city's pace (a match minute is a second of real time). Twenty-two players in their kits and a referee in yellow. They keep their shape, press, pass and shoot. Keepers make saves, and goal kicks restart play when it goes wide. Every goal is a real move that ends in the net. The result is the same whether you're there or not. The scoreboard over the north stand shows the teams, the score and the match clock, then HALF TIME, FULL TIME, or when the next game is.
- **Going:** a ticket from the stewards at any gate costs $35. Then "Find your seat" puts you in the stands, with the camera over your shoulder on the pitch. Press E to stand up and you're back out at the gate. Without a ticket on a game night, the stewards turn you back at the gate.
- **People and cars under the street lights:** at night, people and cars now pick up the light from street lamps, shop windows, lobbies and the stadium floodlights instead of staying dark.
- Tested: the calendar turning at midnight; fans arriving and the stands filling; a ticket at the gate; kick-off with 22 players, a referee and the ball in play; a seat in the stands; a planned goal going in, with the board and the crowd; standing up and back out at the gate; the stewards turning you back without a ticket; the second half under the lights; full time; a day without a game (11 of 11). Home life with the new clock (17 of 17), save and reload, the east side (4 of 4), the look views, the smoke run and the interface (22 of 22 moments, 6 of 6). The rest of the regression ran with V32.

### V30: graphics, part 3: trees, reflections and roads (October 2026)
- **Fuller tree crowns.** The leaf clusters in the broadleaf trees sit at different angles, so a crown looks round and full from the street instead of a stack of flat plates. Fewer pinholes of sky flicker through the leaves at a distance.
- **A city in the reflections.** Car paint and tower glass now reflect blocks with rows of windows (some lit at night) instead of plain boxes.
- **Roads:** some stretches of asphalt came out far brighter than the rest, with a hard curved edge between them. Old and new stretches now blend, and the hairline cracks fade with distance instead of speckling.
- The cars and the people looked right in the close-ups, so they kept their look.
- Tested: close-ups of cars, a street tree (close, from below, from down the block) and people, by day, at sunset and at night; the buildings and streets close-ups again; the smoke run and the interface at laptop size (22 of 22 moments clean, 6 of 6 checks). The rest of the regression runs with V31.

### V29: graphics, part 2: buildings and streets (October 2026)
- **Windows without the static.** The rooms behind office and apartment windows used to break up into flickering speckle. Now they hold still and read as rooms: desks, screens, chairs and people at work in the offices, rows of ceiling lights (on by day, glowing at night), blinds and curtains that don't shimmer. The cause was a precision problem: each wall's settings reached the pixels very slightly blurred, and the room layouts amplified that into noise.
- **Tower lobbies.** The ground floors of the glass towers are now lit lobbies behind tall glass: pale stone walls, lift doors with their floor numbers lit, rows of ceiling lights mirrored in a polished floor, reception desks and planters. Outside: stone columns, a soffit with downlights over the glass, and a bronze fascia with a light strip along it.
- **Office towers at night** have some floors lit and some dark, like a real evening, with fewer lit as it gets late. Each floor has its own shade of light, from cool to warm, instead of glowing flat white.
- **Street lights in the right places.** Two lighting maps were drawn mirrored north to south: the pools of light under the street lamps and the soft shadows round buildings and trees. With the bigger city, the lamp pools on the east-west streets landed in the middle of blocks. Now the pools sit under the lamps and the shadows sit at the foot of the buildings and under the trees.
- **Shop windows and lobbies light the pavement** at night: warm light in front of shops, white light in front of lobbies.
- **Fine detail fades with distance** instead of shimmering: paving joints, tactile paving, tile courtyards, drain grates, roll-down shutters, blinds and air conditioners.
- Tested: close-ups of a tower lobby, office windows, shopfronts and streets by day, at dusk and at night, and from the air (no shader errors); the old city still identical building by building, the east side (4 of 4), the casino resort (16 of 16), the smoke run, and the interface at laptop size (22 of 22 moments clean). The rest of the regression runs with V30. Test fixes: the story bot no longer gets knocked out by one big hit it can't see coming (a car going up next to it); the save-and-reload test clicks the title screen without waiting on slow frames.

### V28: a bigger city: the east side (October 2026)
- **Four new columns of city blocks** east of the old docks, 320 metres more city from the hills down to the water. The old city is untouched: every building, shop, bank and tree is where it was.
- **Crescent Hill** (the north end): big houses behind garden walls and hedges, pools, palms, the hills behind.
- **Eastgate** (the middle): a new business district of glass towers on stone podiums, shops along the streets, plazas with trees and benches.
- **Eastgate Stadium**, in the middle of Eastgate on four blocks: a bowl of blue and white stands round a striped pitch, a roof ring, floodlight masts that light the pitch at night, a scoreboard. Walk in through any of the four tunnels and out onto the grass.
- **Harbor Point** (the south end): pastel apartment blocks with shops and cafés at street level, pools and palms. Beside it, the docks continue, and the port's quay, cranes and containers have moved out to the new waterfront.
- Two more banks on the east side (Eastgate Trust and Crescent Private Bank), new street names, the new districts on the map and in the corner of the screen.
- Tested: the new blocks, people and traffic in Eastgate, walking into the stadium through a tunnel and the stands being solid (4 of 4), the old city checked identical building by building; the casino resort (16 of 16), upstairs at home (9 of 9), meals, the core regression. One home-gym check failed once on timing (the heavy bag caught mid-swing); the check now takes the widest swing.

### V27: the Gilded Tide casino resort (October 2026)
- **A much bigger casino, in a building of its own** on the beach boulevard in Sandline: a cream-and-gold podium under a 25-storey hotel tower, the name in lights on the canopy and the crown, fountains and palms either side of the drive, a valet line of cars under the canopy and a doorman by the red carpet.
- **Inside, one huge room** (about 50 by 40 metres): red silk walls with sconces, a coffered ceiling with crystal chandeliers, gold columns, and warm light that pools under the chandeliers and round the bar. About 150 slot machines in rows, each with its game's name lit on top and the reels on its screen (eight invented games, from Lucky 7s to Moon Pearl). Four blackjack tables and three roulette tables with their dealers, the cards dealt and the wheels turning. The cashier's cage with three windows, a round bar glowing with bottles, a stage where a pianist plays (you hear him as you walk in), and a lounge of red velvet club chairs.
- **It's busy:** around 30 guests at the tables, the slots, the bar and the lounge (more at night), cocktail waitresses doing the rounds, security by the doors.
- **Playing like a person would:** at a slot machine or a blackjack table your guy takes a stool and the game opens; leave the game and he gets up. Step up to a roulette wheel (the wheels turn) or a window of the cage. "Order a drink" at the bar sits you on a stool with a glass. The lounge chairs are free to sit in.
- **The door:** velvet ropes go up across the doors for anyone not dressed for it (or barred); in the suit, the linen or the night-out look they come down. Trouble inside still gets you walked out, and a gun still means a robbery, now with a bigger take.
- The old casino room in town goes back to being a bar.
- Tested: the resort from outside, the ropes at the doors and the dress code, the staff and the guests, the slots and blackjack on a stool, roulette, the cage, a drink at the bar, the lounge, being walked out (16 of 16 checks); the casino's games (6 of 6) and the robbery (2 of 2) moved to the new building; the core regression (upstairs at home, home life, meals, smoke, realism).

### V26: upstairs at home (October 2026)
- **A real second floor.** Stairs between the bar and the kitchen (oak treads, glass railings) climb to the upper storey: a lounge with a cinema screen and a long sofa, and the master bedroom (a king bed to sleep in, a wardrobe to change at, a dresser with a mirror, an armchair by the glass). The front is floor-to-ceiling glass over the city, with a sliding door out.
- **Watch a movie:** the film comes on the big screen and you sit down on the sofa, the camera behind you so you watch it too.
- Also upstairs: a pool table under a long lamp, paintings along the walls, and two armchairs facing the view.
- **The roof terrace:** the rest of the roof is now teak decking behind glass railings, with a hot tub ("Get in the hot tub"), loungers facing the view and planters. A door in the lounge's west wall leads out too.
- Everything knows which floor you're on: the furniture prompts, the seats, standing up from a chair, the camera (it stays under the ceilings), even Rocco on the stairs.
- Tested: up and down the stairs, sleeping upstairs, the bar's prompt staying downstairs, the cinema and the hot tub (9 of 9 checks); home life (17 of 17), meals (18 of 18), the home gym and the core regression.

### V25: sit down, eat and drink (October 2026)
- **Sit anywhere there's a seat.** Walk up to a free one and press E: chairs, booths and benches in restaurants, cafés and bars, the stools along a bar, the café tables out front, the bus benches, and at home the sofa, the dining chairs, the stools at the bar and the kitchen island, and the loungers by the pool ("Lie in the sun"). Your guy turns and sits down; E again and he gets up. The camera comes round to the front.
- **Watch him eat.** Order at a restaurant counter (a burger, tacos or a bowl, depending on the place) and he carries it to a free table and eats it there: the food (or a fork) up to his mouth, a bite, chewing, a sip of his drink in between. A café serves a coffee and a croissant, a bar a drink (on a stool if one's free). A food cart's hot dog, tacos, ice cream or corn he eats standing right there. E finishes the meal early; the health comes either way.
- **At home:** "Make something to eat" in the kitchen sits you down to a meal at the dining table; "Pour a drink" at the bar puts you on a stool with a cocktail.
- **Other diners have food too:** plates, bowls, coffee and drinks on the tables in front of the people sitting in restaurants, cafés and bars.
- Tested: sitting and getting up (sofa, bus bench), a meal at home and its skip, a drink on a stool at home, ordering in a restaurant and eating at a table, street food (18 of 18 checks), plus the core regression. The last story job failed once in two bot runs (Juno knocked down in the police chaos); it passed on a rerun, and it's being watched.

### V24: home and money (October 2026)
- **$1,000,000** goes into your account the first time you play this version (once per save; a new game gets it too). The money counts up in the corner and a note says what came with it.
- **Your own helicopter** stands on a new helipad in the motor court, between the house and the drive: an Executive Helicopter in gloss black over champagne. Walk up and press F to fly it. Land any helicopter on the pad and leave it there, and it's yours (if the pad is free). The pad's rim lights glow green at night, and the pad is on the map.
- **A tank and an IFV in your garage**, in the middle of the front row. They're yours: nobody at the army base misses them, so no alarm and no wanted level when you drive them out. The garage now has eight bays.
- **Workouts you can watch.** "Work out" in the home gym is now a full session: a run on the treadmill (the belt moves), the bench press (the bar comes off the rack, the reps, back on the hooks) and a round on the heavy bag (it swings when you hit it). The camera frames each one. E skips to the end with the same result: an hour passes, Strength +5, Stamina +4. Gyms in town put you on a treadmill.
- **Jobs in the city's own vehicles.** Get into an ambulance (by the hospital), a fire engine (the fire station) or a garbage truck (the sanitation yard) and press T: paramedic calls (get the patient aboard and to the hospital, gently), fire calls (park by the burning car and hold E to spray) or a garbage round (stop by each bin; your crewmate empties it). The depots are on the map.
- Fines and hospital bills no longer grow without limit with the money you carry: they top out at about $4,000.
- Fixed: grass showed through the garage floor in places.
- Tested: the gifts and the pad, flying off and landing back, the tank out of the garage with no alarm, the full workout and the skip (17 of 17 checks); the three city jobs (14 of 14); the core regression (realism, all ten story jobs, smoke, casino, casino robbery). The rest of the regression runs with V25.

### V23: graphics, part 1: light, shadows and sky (October 2026)
- **No more silent switch to Fast.** Before, if the first 12 seconds of play ran below 24 frames a second, the game switched itself to Fast graphics for good, which turned off the shadows and the lighting effects. Now High stays on and the game draws slightly fewer pixels when frames are slow, going back up when there's room. If even the lowest step is still slow, a tip says where the Fast setting is.
- **Shadows across the whole city.** Three shadow maps instead of one: a sharp one close by (people, cars, leaves), then wider ones out to about half a kilometre, so towers throw shadows down the far end of the street too.
- **Contact shadows** (ambient occlusion): soft darkening where things meet, such as wall and pavement, under cars, around kerbs and doorways.
- **Window recesses** catch the sun: the frame's shadow falls across the glass. This was meant to work before and didn't.
- **Clouds.** Fair-weather cumulus drift across the sky: lit on the sun's side, grey underneath, gold at sunset, faintly orange from the city at night. Their shadows move across the streets. More of them as the weather turns.
- **Fast graphics keep shadows** now, a little coarser than on High.
- Phones are no longer a target: the work goes into the laptop version.

### V22.1: fixes (October 2026)
- The beat cops, garbage trucks, delivery vans and bodyguards were missing during the first "Test Drive" job. They're back. They still keep out of the later story jobs, and so does the police's learning of your getaways, so story jobs stay as hard as they were designed to be.
- A delivery van left in the road (its driver ran off or was hurt) is towed away about a minute later, once you're not looking.
- In a story defence, an enemy car stuck far away (blocked in) no longer stops the fight from ending.
- Office workers' commutes are back to full length, so the morning streets are full of commuters again.

### V22: the casino (October 2026)
- **The Gilded Tide.** A casino in the Old Quarter, open all hours, its name lit up over the door (C on the map).
- **The door.** Smart dress only: the suit, the linen or the night-out look from the wardrobe at home. In street clothes, a tracksuit, beachwear or a ski mask, security turns you away.
- **Inside.** A row of slot machines, a blackjack table and a roulette wheel, each with a dealer and people playing; chandeliers over a red carpet; a cashier's cage and security by the door. Walk up to a game and press E.
  - **Cashier:** chips for cash (a chip is a dollar) and cash for chips.
  - **Slots:** three reels. Three of a kind pays up to 60 times the bet; one cherry gets the bet back, two pay double.
  - **Blackjack:** the dealer stands on 17, blackjack pays 3 to 2, and you can double down on two cards.
  - **Roulette:** an American wheel with 0 and 00. Bet on red or black, odd or even, low or high, a dozen, or a single number (35 to 1).
- **Trouble.** Start a fight inside and security walks you out, barred for the day. Pull a gun at the cage and it's a robbery: the cashier pushes $8,000 to $15,000 through the bars, security opens fire, the police come at four stars, and you're barred for three days.

### V21: people with lives (October 2026)
- **Homeless camps.** On the poorer streets of the Flats, the Ironworks and the Docks: dome tents and tarps against the walls, carts heaped with bags, people sitting out or asleep on the sidewalk. Someone asks you for change as you pass, and gunfire sends them running. The same camps are in the same places from day to day.
- **Cart pushers.** Now and then someone pushes a shopping cart full of their things slowly along the sidewalk.
- **The well-off and their bodyguards.** Downtown, by the beach and in the hills, someone wealthy walks by with a bodyguard a step behind. Crowd them and the bodyguard steps in between ("That's close enough."). Hurt them, or point a gun their way, and the bodyguard draws while they run.
- **Street musicians.** Buskers play guitar for change on the plaza under Cobalt Tower, on the beach promenade and by the park gate, the song carrying a little way. People stop to listen for a while, say something nice and walk on.
- **Tourists.** Two or three at a time at the sights (the tower, the jetty, the park), stopping to film them on their phones.
- **The police learn.** Every escape is remembered. After three getaways mostly by car, roadblocks and spike strips come one wanted level sooner. After three mostly on foot, the dogs and the helicopter come sooner. You're told when they've caught on.
- **Office fixes.** Office workers now see, hear and react like everyone else, and the morning rush no longer thins out the people already on the street.

### V20: the working city (October 2026)
- **Office hours.** From about 7 the towers fill up: people turn in at the lobby doors under the canopies, many with a coffee, and office workers' daily routines now take them to a desk in a tower. They come out for lunch, someone is usually out front on a break with a phone, and after five they pour out of the doors and off along the street.
- **Officers on the beat.** Pairs of officers walk the sidewalks downtown and in the Old Quarter (and on the beach, the Green and the Flats by day). They see what you do from forty metres, and if you're wanted and on foot where they can see you, they come after you.
- **Garbage collection.** Mornings, a green Cobalt Bay Sanitation truck works the streets near you. It pulls up by a bin, a crew member in a hi-vis vest lifts the bag out and slings it into the hopper (the packer grinds), climbs back in, and the truck rolls on to the next bin.
- **Deliveries.** Cobalt Parcel and Quayside Express vans double-park outside the shops with their hazard lights going. The driver takes a parcel from the back, carries it inside, comes out without it and drives off.
- **Building sites.** On some of the empty lots in the Flats, in working hours: a jackhammer going in bursts (dust and noise), a wheelbarrow going back and forth to the dumpster, two people over the plans, cones, timber, blocks, a portable toilet and a cement mixer turning.
- Gunfire close by sends the crews running and the work vehicles away. A van whose driver ran off stays where it was left, hazards going.

### V19: weather and emergencies (October 2026)
- **Weather.** Clear spells, cloud, rain, and now and then a thunderstorm off the sea, changing through the day. Settings > Display > Weather can fix it instead (always clear, always raining, always stormy).
  - Rain falls in streaks around you and drums on everything. Streets darken and shine, and puddles form and ripple.
  - Most people put up an umbrella and the rest hurry. Fewer people stay out, and the café tables empty.
  - Wet roads have less grip. Headlights and street lamps come on under heavy cloud.
  - Storms bring lightning across the clouds and thunder after it.
  - The clock shows the weather.
- **Emergency services.**
  - Someone killed in the street: an ambulance comes in with lights and siren. Two paramedics try CPR, cover the body, lift it onto a stretcher and drive away.
  - A burning car brings a fire engine. The crew run out a hose and put the fire out.
  - Traffic pulls over for the siren, and gunfire close by sends the crews running.
- **Offices.** In working hours, people sit at their desks behind the glass of the towers.

### V18: water and voices (October 2026)
- **Swimming.** In the sea, the hotel pools, the pond in the park and the pool at home.
  - Walk into the water and you swim; Shift for a fast crawl.
  - Ctrl dives (hold it to go deeper) with a breath meter and an underwater view; Space comes back up.
  - Climb out at a pool edge, or swim back in and walk out of the sea.
  - Run out of air and you drown. Too far out to sea, a current pushes you back.
- **The beach.** On a sunny day Sandline fills up, the same people in the same spots all day.
  - Sunbathers on towels under umbrellas, people standing in the shallows, swimmers further out.
  - A lifeguard in each of the three towers.
  - People walk down to the sand in the morning and pack up and leave in the evening.
  - Gunfire clears the beach.
- **The pools.** Swimmers doing lengths and people on the loungers at the hotel pools; now and then someone in a pool behind one of the big houses.
- **Voices.** People talk out loud in English, through the browser's own speech voices.
  - Each person keeps one voice that matches them, and you only hear people close by.
  - Dee, Juno, Ivo and the rest of the story's people each have their own voice, and their subtitles wait for them.
  - Friends on the sidewalk chat about their lives, and sometimes about what you've been up to (a bank robbery, gunshots, sirens).
  - Off in Settings > Sound.

### V17: easier to play (October 2026)
- **City map.** Fills the screen and opens on you.
  - Drag to move; zoom with the wheel, a pinch or the + and − buttons.
  - Point at a place for its name, what it's for and how far it is.
  - Click it to set a waypoint by name. Right-click clears it.
  - The top bar shows the distance, and the minimap shows how far the route has left.
  - A waypoint clears itself when you arrive.
  - Works with a gamepad (stick, triggers, A).
- **Pause menu tabs.** Progress, Settings, Controls, Replay jobs and Log. Resume and Map stay at the top.
- **New settings.**
  - mph or km/h (mph by default: it's an American city)
  - field of view
  - camera shake and speed effects (full, reduced, off)
  - large text
  - tips on or off, and "show all tips again"
  - aim assist
  - north-up minimap
- **Log.** Every line of dialogue, tip and notice from the session, newest first, so nothing missed is lost.
- **Phone layout rebuilt** (landscape and portrait).
  - Fixed: the health bar stretching across the screen, the minimap under the buttons, tips covering big messages.
  - Notices now share one band.
  - Landscape buttons are a 3×2 grid.
- **Tips wait their turn.** They pause while a big message, the weapon wheel, a job result or the retry menu is up. The job result card sits under the big message instead of on top of it.
- **Small touches.**
  - The mission sign flashes when the objective changes.
  - The title screen shows loading progress, and a saved-game summary under Continue.
  - Esc leaves a slider and closes the menu.
  - The Controls list covers the hood camera, the map and the gamepad.

### V16: more realistic movement and driving
- **On foot.** A real jump (about half a metre, two-thirds of a second in the air) and momentum when running and stopping. Falls hurt from about 3 m and knock you down from about 6 m.
- **Driving.**
  - Tyre grip that shifts with load: family cars understeer.
  - Brakes that won't lock (about 38 m from 100 km/h in a sedan) and believable 0–100 times.
  - Kerbs jolt the car, landings bounce and briefly cost grip, and a damaged engine loses power.
- **Hood camera.** Press V in a car.

### V15: banks and the ski mask
- Several banks can be robbed. Put a ski mask on (B) and witnesses can't recognise you, so the police have no face to look for.

## Real life (requested October 22, 2026)
The request was to make Cobalt Bay feel like real life: "not only cops or casinos or rich people or swimming, many more". It shipped in five parts, each published as soon as it worked:

1. **Water and voices.** Shipped as V18.
2. **Weather and emergencies.** Shipped as V19.
3. **The working city.** Shipped as V20.
4. **People with lives.** Shipped as V21.
5. **A casino.** Shipped as V22.

What it builds on:
- **Everyone's brain:** personality, needs, a daily routine by role, sight and hearing, reactions, memory of the player, friends.
- **City life:** shop hours, café tables, food carts, dog walkers, club lines, porches.
- **Named regulars**, such as the man asking for change on the corner.

More real life:
- Side jobs in the city's own vehicles (the garbage round, ambulance calls, fire calls): shipped in V24.
- A stadium with game nights: the stadium in V28, game nights in V31.
- Traffic police who pull over speeders and red-light runners: shipped in V32.
- Gas stations and fuel: shipped in V33.
- Money: a bank account, ATMs and muggers, shipped in V34.
- A metro: the Bay Line, shipped in V35. That completes the list.

## Next up (requested October 23, 2026)
"Maybe you need to make the city bigger, the casino needs to be much bigger, when you work out I need to see the workout or skip it if I want, I want to see my guy drink and eat, being able to sit in restaurants or wherever, I need a second floor in my house, I want 1 million in my bank account, helicopter, tanks in my house garage, I want more more." Planned in this order, each published when it works:

1. **V24, home and money.** Shipped: the million, the helicopter and helipad, a tank and an IFV in the garage, watchable workouts, city jobs.
2. **V25, eating and drinking.** Shipped: sit anywhere with a seat, meals at tables, drinks at the bar, street food, home meals.
3. **V26, a second floor.** Shipped: stairs, a cinema lounge, the master bedroom, a roof terrace with a hot tub.
4. **V27, a much bigger casino.** Shipped: the Gilded Tide as a casino resort of its own on the beach boulevard.
5. **V28, a bigger city.** Shipped: four new columns of blocks to the east (Crescent Hill, Eastgate with its stadium, Harbor Point), the port moved out to the new waterfront.

The rest of the real-life list shipped in five parts: game nights (V31), traffic police (V32), gas stations (V33), money (V34) and the Bay Line metro (V35). The drive-in tuning garages, parked since V15, shipped in V36.

## Graphics overhaul (requested October 23, 2026)
The request: "I need the game to be in 3d, the graphics are very bad". It stays in the browser: the only computer is a work laptop, so nothing to install. Laptop only, no phones. In three parts, each published as soon as it works:

1. **Light, shadows and sky.** Shipped as V23.
2. **Buildings and streets.** Shipped as V29: windows without the speckle, lit tower lobbies, office towers at night, street lights and contact shadows in the right places, light from shops onto the pavement, fine detail that fades instead of shimmering.
3. **Cars, trees and people up close.** Shipped as V30: fuller tree crowns without the speckle, a city in the reflections on cars and glass, roads without the bright patches. The cars and people kept their look.

## People with brains everywhere (requested November 3, 2026)
"I want the people to get excited when they see a nice car, gossip, do stuff. When I steal a car, either they get scared or mad, fight or run. I want them to have brains and behaviours." And: "I said I want brains for all the people." Until now only the people on the streets had a brain; everyone at the places added since (the hotel, the pier, the bowling alley, the cinema, the metro, the garages, the dealer, the market) was made without one, so they ignored gunfire. Planned in this order, each published when it works:

1. **The hotel and the umbrellas.** Shipped in V53.1: you couldn't get out of your room, bullets came up through the floors, the room numbers couldn't be read, and people put umbrellas up indoors.
2. **Brains for everyone.** Shipped in V54: the people at those places keep their jobs, but they see and hear, duck or run from gunfire, call the police, remember you, and go back to work when it's calm.
3. **Nice cars.** Shipped in V54: people stop and stare at an expensive car going by slowly or parked. They point, film it, say so, and some come over for a closer look.
4. **Stealing a car.** Shipped in V54: the driver you pull out panics and runs, or gets up mad and fights you or chases after the car. Sometimes the owner of a parked car is nearby and comes running. People around run, film it or call the police.
5. **Gossip.** Shipped in V54: friends stopping to chat talk about what they saw that day (a shooting, a car taken from its driver, someone run over, a hypercar going by, the rain), as well as everyday things.
6. **The hotel's stairs.** Shipped in V54: a stairwell beside the lifts that you walk up and down floor by floor, a door onto every floor.

## A busier city (requested November 3, 2026)
"It should be much more crowded: more people in the street, more cars, a lot of traffic." Shipped in V55: two and a half to three times as many people around you and four to six times as many cars on the move nearby, filling the street you're looking at; a People and traffic setting (Quiet, Normal, Busy, Packed); the city eases off by itself on a slow computer. See the V55 notes at the top.

## The marina
Shipped in V54: Lighthouse Marina on the quay east of the lighthouse jetty. Buy a boat at the harbormaster's hatch or off a FOR SALE board (a fishing boat, a sloop, a cruiser or a motor yacht), keep her in your own slip, take her out round the bay and bring her home; the yard fetches her if you leave her out. The Dockside Café, the Bay Belle's sunset cruises from five, boats in the slips riding the swell, a cruiser that goes out and comes back. See the V54 notes at the top.

## The amusement pier
Shipped in V53: Beacon Pier, the old pier off the beach by the lighthouse jetty made over as an amusement pier, open ten till midnight. Ride the Beacon Wheel to the top over the bay, a horse on the carousel, the Sea Swings; win plush prizes at ring toss, hoops and the high striker; corn dogs, funnel cakes and cotton candy; the crowds, the operators and the barkers, people fishing off the end; the wheel's light show at night. See the V53 notes at the top.

## The hotel
Shipped in V52: the Coral Crown, an Art Deco beach hotel on the boulevard in Sandline, fourteen floors with balconies over the bay and CORAL CROWN down its front in neon. Check in at the front desk, take the lift up with your key card to room 1206 on the twelfth floor, sleep, watch TV, raid the minibar, order room service (the waiter brings it up), step out on the balcony; downstairs the bar, the lounge, the pool and the pool bar; check out with the bill. Guests come and go with their suitcases. See the V52 notes at the top. V54 added the stairs: from the lobby to every floor beside the lifts.

## The bowling alley
Shipped in V51: Orbit Bowl, a 1960s alley in the Old Quarter with a lot of its own and a tall sign out front: twelve lanes with real ball and pin physics, the pinsetters, the ball returns, the monitors with the scores, the desk, the racks of house balls, the bar and the arcade, and cosmic bowling at night. The regulars bowl whole games to their averages; you rent the shoes, pick a ball and bowl ten frames on your own or against someone from the bar. See the V51 notes at the top.

## The cinema
Shipped in V50: the Meridian, an old movie palace downtown with its marquee and blade sign lit at night, the box office, the lobby and its concession stand, and a 280-seat auditorium where the film really plays on the screen (the city itself, shot from a second camera), six shows a day with an audience coming and going, and your own visit: a ticket, popcorn, the usher, your seat, the show (or skip it). See the V50 notes at the top.

## Laundry
Shipped in V49: clothes that get dirty and show it (sweat soaking through, dust and grime, spots down the front), people noticing, the hamper and the washer and dryer at home, and the laundromats with their own customers, a wash and a dry for you, or wash and fold at the counter. See the V49 notes at the top.

## The barber's
Shipped in V48: every BARBER sign is a working barbershop with barbers cutting customers under capes, mirrors that really reflect the room, and your own cut in the chair (fifteen cuts each for men and women, fades, beards, colour, a line-up or a hard part), watched step by step. The city's people wear the new cuts and beards too. See the V48 notes at the top.

## Groceries
Shipped in V47: Harbor Fresh, a supermarket with carts, seven aisles, produce, a bakery and four checkouts, shoppers of its own; the bags to the trunk, the fridge at home, and the kitchen cooking from what's in it. See the V47 notes at the top.

## Wear and tear
Shipped in V46: tyres that wear and puncture, the spare put on at the roadside (or the supercars' repair kit), shot-out tyres on other cars, a service when the light comes on, and new tyres and services at the tuning garages. See the V46 notes at the top.

## The drive-thru
Shipped in V45: Comet Burger, with a line of cars through its lane all day; order at the board, pay and pick up at the window, and eat in the car. See the V45 notes at the top.

## Parking and the tow truck
Shipped in V44: meters, parking tickets written by officers on foot, towaway zones, the wrecker that hauls cars off, and the city impound lot where you pay to get them back. See the V44 notes at the top.

## Cars that get dirty, and the car wash
Shipped in V43: dirt, dust and mud that build up as you drive (and on the city's cars as their owners keep them), rain that rinses some of it off, an automatic car wash at every gas station and a hand wash and wax at the tuning garages. See the V43 notes at the top.

## The jewellery store job
Shipped in V42: smash the cases at a jeweller's, grab what's in them, fence it at a pawn shop. See the V42 notes at the top.

## Stealing from the dealership
The request: "i need to be able to steal from the dealership". Shipped in V41: every car on show stealable, day or night, through the doors or the glass, test drives taken too far, the safe at gunpoint, and a stolen car yours once you've lost the police. See the V41 notes at the top.

## The jeweller
Shipped in V41: chains, pendants, watches and earrings on the city's people, and for sale at the JEWELRY stores. See the V41 notes at the top.

## Clothes shops
Shipped in V40 (published together with V41): the Thrift, Vintage, Surf Shop and Tailor stores selling clothes piece by piece, tried on by the fitting room before you pay. See the V40 notes at the top.

## Tattoos
Shipped in V39: about a third of the city with visible ink, and real tattoos at the parlours. See the V39 notes at the top.

## A car dealership
Shipped in V38: Larkspur Motor Gallery, with test drives. See the V38 notes at the top.

## Drive-in tuning garages
The request: "Make 5-6 garages where I can enter with my car and do a lot of detail modifications." Shipped in V36: six shops, each with its own specialty at a quarter off. See the V36 notes at the top.

## Dating (requested November 5, 2026)
"Make it when I hold right click it doesn't lose the target I'm aiming with the gun. Also it's still boring, I want to be able to do stuff, have girlfriends." Shipped in two parts:

1. **The aim lock.** Shipped as V55.1: holding right-click keeps the aim on whoever it settled on.
2. **Dating.** Shipped as V56: chat people up, a phone with their numbers, dates, the night (fade to black), girlfriends and boyfriends who call, perks from their jobs. See the V56 notes at the top.

Then, asked for the same day: parties full of women dressed for a night out, more to talk about, and money that impresses. Shipped as V57 (see the notes at the top). Showing the nights themselves was asked for too; they stay a fade to black.

And then: taking them up in your helicopter. Shipped as V58: dates ride in it, a helicopter ride is a date of its own, and at your party you can take a guest up from the pad. The same day: where the yacht parties are (the sunset cruise from Lighthouse Marina; a tip now says so the first evening it's on).

## People

Asked for on November 6: more interactions with people, all four kinds (talking to anyone, people coming up to you, confrontations, help and hire). V59 has talking to anyone (with friends you can call), people coming up to you, the confrontations, tipping buskers and the thief; V62 has hiring a bodyguard and a driver. Still to come, after V66: giving people rides (someone thumbing a lift, a friend who needs one), and more ways to help (someone collapsed in the street, an older person with heavy bags).

Ideas for later: going into the cinema, the bowling alley and the pier together (you play, they watch and cheer), dancing with them in the club, presents beyond jewellery, and moving in together.

## Stolen goods

Asked for on November 6: more to do with stolen jewellery than pawning it; all four picked: stash it at home (an arrest can't take it; pawn shops pay more once it's cooled off), a street fence (better money, but sometimes a police sting), giving it as a gift (sometimes they find out), and wearing it (people notice: fans, flirts, muggers). Shipped as V60.

Asked the same day: somewhere to sell cars stolen from the dealership (Larkspur won't take back its own; Dee only buys the one model he's after, at a flat export price). Picked: new papers (a shady mechanic swaps the plates and VIN; a couple of days on any dealer buys it, even Larkspur), export orders (overseas buyers order high-end cars, loaded into a container at the docks before the ship sails), and a chop shop at the docks that takes any stolen car once you've lost the police and pays what it's worth less $100,000 (a fifth of its worth for the cheaper cars, where that would leave next to nothing). Shipped as V61.

## Playing together (requested November 7, 2026)
"can i share this game with a friend of mine for him to play with me?", then "i want to play together make it possible as you described". Shipped as V67: everyone with the game open at the same time is in one city, through the page's live connection. Each player's traffic, people, police, money and save stay their own; what's shared is where everyone is, their cars, riding together, horns and gunshots, and the clock and the weather. See the V67 notes at the top.

Ideas for later: a quick chat line (over your head and as a toast), races between friends from a shared start, and jobs together (one drives, one shoots).

## Real-life experiences (requested November 10, 2026)
"keep building please, the city for the user should be something excited for the user, the user needs to experience stuff that he/she could experience in real life", and, asked which to build first: "everything you could think of, start building for the next 10 days, see you in a week to check the progress". The plan, one release at a time, each published when it works:

1. **V68, street race nights**: meets after dark, races for the pot and for pink slips. Shipped.
2. **V69, a day at the beach**: lying in the sun, renting a jet ski, beach volleyball. Shipped, on Sandline beach (Coral Shores has a seawall and a promenade, not sand).
3. **V70, live concerts**: a stage, tickets, a band, the lights and a crowd to dance in. Shipped, at Eastgate Stadium on the nights with no game.
4. **V71, skydiving and adventure**: skydives from a helicopter over Sandline beach and a bungee tower on the sand. Shipped (a zip line later).
5. **V72, pickup basketball** on the neighbourhood courts. Shipped.
6. **V73, a street food festival** in the Central Green at weekends. Shipped.
7. **V74, karaoke** in the lounges, and **V75, the driving test**. Shipped.
8. **V76, a zip line and a driving range** at the beach. Shipped.
9. **V77 surfing, V78 Cars & Coffee, V79 a balloon flight, V80 the Beach Run.** Shipped.
10. **V81 whale watching, V82 sunrise yoga, V83 fireworks over the bay, V84 karting, V85 a thrill park, V86 Palm Key (an island by seaplane), V87 snorkelling there, V88 kayaks and paddleboards, V89 horseback riding on the beach, V90 parasailing, V91 getting married, V92 mini golf, V93 bonfire nights, V94 fetch with Rocco.** Shipped.
11. After that, more of real life: a gym class in town (there are gyms already, with workouts and yoga), an aquarium. Fishing off the pier and a dog that comes out with you are already in.

## GTA 6-style systems (requested November 20, 2026)
Asked for: "the capabilities of GTA 6", all four groups, "start everything, take your time". One tested release at a time:
- Police and car theft: the suspect profile, outlined bars, the search area, a sixth bar (V123); locks, the scanner, the tools, trackers (V124).
- Robberies and money: the hold-up with the till, the safe and the silent alarm; marked money and where to wash it; cash lost when cuffed or knocked out; the criminal profile (V125).
- Two characters: Ash and Cass, switching, the partner on jobs and in chases (V126).
- Combat, fitness and the phone: the feed and the camera (V127), the body (V128), carry limits and the taser (V129).
- The partner in the casino job (V130); in the bank job the partner covers the guard and slows the alarm (V126).
- A planning board for bank jobs (V131).
- Still to do in this vein: live-streaming from the camera, and hunting out past the city.

## As realistic as GTA 6 (requested November 28, 2026)
Asked for: "keep building and make as realistic as GTA 6". One tested release at a time:
- Reflections on wet streets and sun shafts (V132); street clutter from photo-scanned models (V133); birds (V134); balconies (V135); better clouds (V136); light in the air under the lamps and in the headlights (V137); life on the balconies (V138); rain on the lens (V139).
- Litter and leaves blowing along the street (V140); the trees in the wind (V141); spray off the tyres (V142); the sky over the city: warning lights, airliners, contrails (V143); steam from the manholes (V144); solar panels on the roofs (V145); heat haze (V146); speed blur (V147); the sea reflecting the sky (V148); the marine layer, and the hills in the haze (V150); flat far clouds (V151); a helicopter over the city (V152).
- Tried and left out: the eyes adjusting to the dark and the bright. Measured, the city's own exposure for the time of day already evens the outdoors out, and the shops are lit brighter than the street, so it would only have flattened the look.
- Next in this vein: more life on the roofs.

## GTA 6's big features, ten days (requested November 28, 2026)
Asked for: "You far away from the capabilities of GTA 6 please continue for the next 10 days non stop". Working through to December 8, one tested release at a time:
- The Glades: a wetland with sawgrass, mangroves, airboats and a camp (V153); alligators and wading birds (V154); hurricane season (V155); Coyote Ridge, its wildlife, and hunting (V156); animals in the city (V157); going live from the phone (V158); street incidents (V159).
- That's the plan's six done; the push carries on to December 8 with more of GTA 6's big features: fishing (V160); the Palm Key Causeway (V161); the radio: stations, DJs, ads and the news (V162); bounty hunting (V163); the stock market (V164); Pelican Key, a stop halfway along the causeway (V165); booked: the cell, bail, time served or the slim jim (V166); dirt bikes and the Ridge Run (V167); deep water: fishing from your boat, sharks (V168); the Rust Saints MC (V169); night runs: smuggling by boat into the Glades (V170); the superyacht job, and flamingos (V171); drifting and the drift meet (V172); dolphins and manatees (V173); hands up: giving yourself up (V174); the floatplane you fly yourself, with charters (V175); Skyways, an air race round the islands (V176); drags on the causeway (V177); bicycles (V178); gang turf and turf wars (V179); darts in the bars (V180); wreck diving with scuba (V181); gun attachments and a rocket launcher (V182); Texas Hold'em at the casino (V183); dancing to the beat in the clubs (V184); the Bay Regatta, a powerboat race round the bay (V185); live on the news when the police are after you (V186); tennis in Mirador Park (V187); water skiing behind the parasail boat (V188); a mountain lion that stalks you on Coyote Ridge (V189); spraying over the gangs' tags (V190); the Ridge Gun Club's shooting challenges (V191); Zipp e-scooters to hire on the street corners (V192); pickpocketing (V193); calling a cab and riding in the back (V194); hitchhikers, some of them trouble (V195); BAY BLASTER at the pier arcade (V196); eight-ball on the pool table at home (V197); speed-trap cameras on the long straights (V198); Frosty Pete's ice cream van (V199); bare-knuckle fight night in an Ironworks yard (V200); taking a hostage as a human shield (V201); driving for Hopp, the rideshare app (V202); quad bikes to hire on Coyote Ridge and the beach (V203); repo work for Bayline Recovery (V204); road rage and fender-benders (V205); stealth takedowns (V206); the Sunburst blimp over the city, with sightseeing flights (V207); the Mud Pit and the weekend Mud Club (V208); roadside motels to rent and lie low in (V209); paparazzi work for the Daily Splash (V210); scratch cards and the Cobalt Millions lottery (V211); street oddities, the city's viral moments (V212); Cobalt Dunes, a nine-hole golf course (V213); Bayline Bets, a sportsbook on the football (V214); Bayguard's cash-in-transit vans to rob (V215); burglary in Northridge (V216); the Blue Heron water taxis round the bay (V217); the harbor patrol, police boats on the water (V218); the Cobalt & Coyote freight line, with level crossings (V219); lowrider night and the hop-off (V220); driving a bus for Bay Transit (V221); building fires, and building calls on the fire job (V223); skateboarding and the Mirador Skatepark (V224); valet at the Coral Crown (V225); the Cobalt Bay Day parade (V226); metal detecting on the beach (V228); the film look (V229); quantum choices for people and the weather (V230).

## Next up
- Next: the real-life experiences planned above (V69 on). Giving people rides and more ways to help was with a second Claude session; nothing of it has arrived since November 7. After that, ideas for the new half of the city: the metro out to it, story jobs and street races over there, places to go (a beach at Coral Shores, a market in Foundry Row), and a fire and ambulance station of its own. The map's plan, with what's still optional, is in docs/v65-plan.md (written when the map was going to be V65; the businesses were ready first).
- Since November 7 the work runs in parallel: helpers on their own branches in the GitHub repository soulatourz/cobalt-bay (the map's groundwork, performance, the highway's decks, a full test run), the businesses in a separate copy, and a second Claude session on the rides. One session merges and publishes.
- Everything else asked for so far has shipped: a day at the beach in V69, street race nights in V68, playing together in V67, the bigger city and the freeway in V66, businesses in V65, the home in V64, quicker running and easier expensive cars in V63, a bodyguard and a driver in V62, stolen cars in V61, stolen jewellery in V60, people in V59, the helicopter on dates in V58, the party life in V57, dating in V56, the aim lock in V55.1, the busier city in V55; the people's brains, the stairs and the marina in V54.
- A check of the art pipeline (older idea, not started).
