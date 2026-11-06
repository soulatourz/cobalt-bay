// ============================================================
// The residents. Sixteen people of Cobalt Bay with names, faces and days of their own: the mechanic at Marlow
// Motors, the surf shop kid who plays ball after work, the night nurse walking home with his coffee, the café
// owner, the charter captain on the jetty, the tattoo artist, the realtor at her open houses, the bank manager,
// the racer, the architect on her lunch bench, the firefighter, the photographer, the detective, the foreman,
// the retiree on his porch and the lifeguard. Each keeps a timetable; wherever one of them should be, near you,
// they're there doing it, and when the hour comes they finish up and head off. Walk up and talk to them: the
// first time they say who they are, after that whatever is on their mind. The pause menu keeps a list of
// everyone you've met and where they usually are.
// ============================================================
const RES_NEAR = 115, RES_FAR = 155;

// who they are, how they look, what they say, and their day: [from, to, what] (hours; past midnight runs on
// past 24). Anything not on the timetable is time at home, out of sight.
const RESIDENTS = [
  {
    id: 'isaiah', name: 'Isaiah', full: 'Isaiah Grant', art: 'R1', role: 'Mechanic at Marlow Motors',
    look: { fem: false, skin: '#5f3f2c', hair: '#141110', hairStyle: 'buzz', beard: true, beardAmt: 1.0, shirt: '#16171a', arms: '#5f3f2c', topKind: 2, hemY: 1.0, belt: '#151515',
      pants: '#3a3d42', bottomKind: 1, straight: true, shoe: 'boot', shoes: '#1a1a1c', sole: '#1a1a1a', height: 1.06, build: 1.12, shape: [0.12, 0, 0.95], age: 0.12, mood: 0.12,
      tattoo: { arms: 15, neck: 1, style: 0 }, neckwear: 'chain', eyes: '#2a1a10' },
    stance: 'pockets',
    day: [[7.5, 8, 'in'], [8, 12.5, 'work'], [12.5, 13.25, 'lunch'], [13.25, 18, 'work'], [18, 18.5, 'out']],
    acts: {
      in: { post: 'garageSt', mode: 'walk', look: { carry: 'cup' }, where: 'On his way to Marlow Motors', lines: ['Coffee first, carburetors after.', 'Heading in. Dee likes the bays open by eight.'] },
      work: { post: 'garageBench', mode: 'work', where: 'At work in the yard at Marlow Motors', lines: ['Brake job, then a gearbox that sounds like a bag of spanners. Busy day.', 'If it has four wheels and a heartbeat, I can fix it.', 'Hear that? That\'s a happy engine. Took me all morning.', 'You need work done, bring it in. Don\'t tell Dee I said I\'d do it cheap.'] },
      lunch: { post: 'garageSeat', mode: 'sit', where: 'On his lunch break outside Marlow Motors', lines: ['Lunch. Ten minutes where nobody asks me about their alternator.', 'Sit down if you want. The bench is free.'] },
      out: { post: 'garageSt', mode: 'walk', where: 'Heading home from Marlow Motors', lines: ['Long day. Ask me tomorrow.', 'Done. My hands smell like gear oil until Thursday.'] },
    },
    intro: 'Isaiah. I keep the bays running at Marlow Motors. Dee does the talking, I do the wrenching.',
    hi: ['Hey.', 'You again. Car okay?', 'Good to see you.'],
    heat: 'Whatever you did, keep it away from the shop.',
  },
  {
    id: 'jalen', name: 'Jalen', full: 'Jalen Brooks', art: 'R2', role: 'Works at the surf shop; plays ball after',
    look: { fem: false, skin: '#7a5038', hair: '#141110', hairStyle: 'locs', beardAmt: 0.3, shirt: '#f2efe6', arms: '#7a5038', topKind: 2, pattern: 5, accent: '#2d6fb8', topEase: 1.25, hemY: 0.88,
      pants: '#1a1a1e', bottomKind: 1, straight: true, bottomEase: 1.35, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', height: 1.05, build: 0.98, shape: [0, 0.25, 0.45], age: 0.02, mood: 0.3,
      tattoo: { arms: 3, neck: 2, style: 3 }, neckwear: 'chain' },
    day: [[9.5, 10, 'in'], [10, 18, 'shop'], [18.5, 21.5, 'court']],
    acts: {
      in: { post: 'surfSt', mode: 'walk', where: 'On his way to the surf shop', lines: ['Late again. Boss is gonna love that.'] },
      shop: { post: 'surf', mode: 'shop', role: 'clerk', where: 'Working at the surf shop', lines: ['Swell\'s coming in Thursday. Don\'t tell anyone.', 'Looking for a board? The blue one is the best thing in here. Don\'t tell my boss.', 'Wax is two for one. I just decided that.'] },
      court: { post: 'court', mode: 'stand', friend: true, where: 'At the court in Calder Flats', lines: ['We run games here every night. You got a jump shot?', 'Next game\'s on us. Losers buy the drinks.', 'Isaiah says he used to have a jump shot. Nobody\'s ever seen it.'] },
    },
    intro: 'Jalen. I work the surf shop down by the beach. Boards, wax, sunscreen, bad advice.',
    hi: ['What\'s good?', 'Hey, hey.', 'My guy.'],
    heat: 'The sirens are for you? Keep walking, man.',
  },
  {
    id: 'darius', name: 'Darius', full: 'Darius Okafor', art: 'R3', role: 'Night nurse at the hospital',
    look: { fem: false, skin: '#4a3022', hair: '#141110', hairStyle: 'twists', beardAmt: 0.04, shirt: '#1d2c4a', arms: '#4a3022', topKind: 1, neck: 1.35, hemY: 0.9, pants: '#1d2c4a', bottomKind: 1, straight: true,
      shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', height: 1.0, build: 0.95, shape: [0, 0.35, 0.3], age: 0.06, mood: 0.2, tattoo: { arms: 1, style: 2 }, neckwear: 'stethoscope' },
    day: [[7, 7.75, 'home'], [18.6, 19, 'in'], [23, 23.35, 'break'], [27, 27.35, 'break']],
    acts: {
      home: { post: 'hospitalSt', mode: 'walk', look: { carry: 'cup' }, where: 'Walking home after his night shift', lines: ['Twelve hours. Two car wrecks and a guy who glued his hand to a skateboard. Bed.', 'The coffee isn\'t for waking up. It\'s for getting home.', 'Morning. Or night. Hard to tell after a shift.'] },
      in: { post: 'hospitalSt', mode: 'walk', where: 'On his way to the hospital', lines: ['Heading in. Wish me a boring night.'] },
      break: { post: 'hospitalDoor', mode: 'idle', look: { carry: 'cup' }, where: 'On a break outside the hospital', lines: ['Five minutes of fresh air, then back in.', 'Quiet night so far. Don\'t say that word out loud though.'] },
    },
    intro: 'Darius. Night nurse at the hospital, twelve-hour shifts. If you ever come in on a stretcher, be nice to me.',
    hi: ['Hey. Still in one piece?', 'Evening.', 'Stay out of my ER, okay?'],
    heat: 'You look like you\'re about to be my patient. Slow down.',
  },
  {
    id: 'aaliyah', name: 'Aaliyah', full: 'Aaliyah Johnson', art: 'R4', role: 'Owns the café in the Old Quarter',
    look: { fem: true, skin: '#8a5a3b', hair: '#1b1612', hairStyle: 'afro', lips: '#7a2620', makeup: 0.4, dress: true, skirt: 'midi', shirt: '#b5522a', topKind: 2, sleeve: -0.12, neck: 0.3, hemY: 0.9, pantLen: -1, skirtKind: 2,
      pants: '#b5522a', shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', height: 0.97, build: 1.06, shape: [0.35, 0, 0.1], age: 0.08, mood: 0.45, arms: '#8a5a3b', neckwear: 'gold' },
    stance: 'hips',
    day: [[6.1, 6.5, 'in'], [6.5, 15.5, 'cafe'], [15.5, 17.5, 'out']],
    acts: {
      in: { post: 'cafeSt', mode: 'walk', where: 'On her way to open the café', lines: ['Up since four. The croissants don\'t bake themselves.'] },
      cafe: { post: 'cafe', mode: 'shop', role: 'barista', where: 'Behind the counter at her café', lines: ['What can I get you? The cinnamon roll is today\'s reason to live.', 'We roast our own beans. Ask me about it and I will never stop.', 'Regulars get the good mugs. Keep coming and you\'ll get one.'] },
      out: { post: 'cafeOut', mode: 'idle', friend: true, where: 'Outside her café', lines: ['Finally off my feet. Well, almost.', 'Tomorrow\'s special is a lavender latte. Be brave.'] },
    },
    intro: 'Aaliyah. This is my place. Best coffee in the Old Quarter, and I\'ll fight anyone who says otherwise.',
    hi: ['Hey, you!', 'There\'s my regular.', 'Morning, sunshine.'],
    heat: 'Not in my café, okay? Take it somewhere else.',
  },
  {
    id: 'luis', name: 'Luis', full: 'Luis Ortega', art: 'R5', role: 'Runs fishing charters off the jetty',
    look: { fem: false, skin: '#d09a70', hair: '#4a4642', hairStyle: 'short', beardStyle: 'mustache', beardAmt: 0.95, shirt: '#1d2a48', arms: '#d09a70', collar: true, neck: 3.08, topKind: 1, hemY: 1.0, belt: '#3b2a1e',
      pants: '#b9ae96', bottomKind: 1, straight: true, shoe: 'dress', shoes: '#6a4528', sole: '#e8e0d0', height: 0.98, build: 1.1, shape: [0.55, 0, 0.3], age: 0.45, mood: 0.25 },
    stance: 'pockets',
    day: [[6, 16, 'jetty'], [16, 18.5, 'bench']],
    acts: {
      jetty: { post: 'jetty', mode: 'patrol', where: 'On the jetty by his boat', lines: ['Wind\'s from the west. Good day for yellowtail.', 'She\'s an old boat, but she\'s honest.', 'You want to go out sometime? Bring sandwiches. The fish don\'t care, but I do.'] },
      bench: { post: 'beachSeat', mode: 'sit', where: 'Watching the water from the promenade', lines: ['Long day on the water. My knees are older than my boat.', 'Sunset from here is the best show in the city. Free, too.'] },
    },
    intro: 'Luis Ortega. I run fishing charters off this jetty. Twenty-two years, never lost a passenger. Lost a few hats.',
    hi: ['Hola, amigo.', 'Good to see you.', 'Calm water today.'],
    heat: 'Police on the water too, you know. Just saying.',
  },
  {
    id: 'sofia', name: 'Sofia', full: 'Sofia Delgado', art: 'R6', role: 'Tattoo artist',
    look: { fem: true, skin: '#c8946a', hair: '#2a1e16', hairStyle: 'wavy', makeup: 0.62, lips: '#5a1f3a', shirt: '#141416', sleeve: -0.12, neck: 2.35, topKind: 2, hemY: 1.0, belt: '#151515',
      pants: '#7189a8', bottomKind: 0, straight: true, shoe: 'boot', shoes: '#141414', sole: '#1a1a1a', height: 0.97, build: 0.95, shape: [0, 0.3, 0.1], age: 0.03, mood: 0.1, arms: '#c8946a',
      tattoo: { arms: 15, style: 1 } },
    stance: 'hips',
    day: [[11.7, 12, 'in'], [12, 23.5, 'shop'], [23.5, 24, 'out']],
    acts: {
      in: { post: 'tattooSt', mode: 'walk', where: 'On her way to the studio', lines: ['Three appointments today. One of them wants a portrait of his cat.'] },
      shop: { post: 'tattoo', mode: 'shop', role: 'artist', where: 'Working at the tattoo studio', lines: ['Walk-ins are fine. Just know what you want, or let me decide.', 'Everybody wants a tiger. Be more interesting.', 'Holding still is the whole job, really.'] },
      out: { post: 'tattooSt', mode: 'walk', where: 'Heading home from the studio', lines: ['Done for the night. My hands are done before I am.'] },
    },
    intro: 'Sofia. I do fine-line work at the studio. Florals, script, little things that mean a lot.',
    hi: ['Hey.', 'Still thinking about that tattoo?', 'Look who it is.'],
    heat: 'Bring that trouble in here and I\'m tattooing a warning label on you.',
  },
  {
    id: 'camila', name: 'Camila', full: 'Camila Reyes', art: 'R7', role: 'Real estate agent in Northridge',
    look: { fem: true, skin: '#e6b48c', hair: '#4a3322', hairStyle: 'long', highlights: 0.6, makeup: 0.5, lips: '#a85a5a', jacket: true, jacketCol: '#efe8da', shirt: '#e8dccb', topKind: 3, neck: 2.3, hemY: 1.0,
      pants: '#e6e0d4', bottomKind: 1, straight: true, shoe: 'flat', shoes: '#d8b89a', sole: '#c8a888', height: 0.98, build: 0.95, shape: [0, 0.2, 0.1], age: 0.22, mood: 0.4, arms: '#efe8da', phone: true, neckwear: 'gold' },
    day: [[10, 13, 'open1'], [14, 17, 'open2']],
    acts: {
      open1: { post: 'openHouse1', mode: 'idle', call: true, where: 'At an open house in Northridge', lines: ['Open house until one. Four bedrooms, a pool, and a view you can hear.', 'The listing says "cozy". It means small. This one isn\'t cozy.', 'Feel free to look around. Shoes off by the door, please.'] },
      open2: { post: 'openHouse2', mode: 'idle', call: true, where: 'At an open house in Northridge', lines: ['Second showing of the day. The kitchen could make you a better person.', 'Interested buyers only. You look interested.'] },
    },
    intro: 'Camila Reyes, Reyes Homes. If you ever want a view of the whole bay from your bathtub, I\'m the one you call.',
    hi: ['Hi! Still looking?', 'There you are.', 'Hey, gorgeous day for a viewing.'],
    heat: 'Please don\'t park that anywhere near my listing.',
  },
  {
    id: 'harpreet', name: 'Harpreet', full: 'Harpreet Singh Gill', art: 'R8', role: 'Manager at the Harbor Exchange',
    look: { fem: false, skin: '#a8714a', hair: '#2a2420', hairStyle: 'buzz', hat: 'dastar', hatCol: '#6a1a2a', beard: true, beardAmt: 1.0, jacket: true, jacketCol: '#1d2433', shirt: '#f5f4f0', collar: true, neck: 3.08, topKind: 1,
      pattern: 9, accent: '#1d2433', hemY: 1.0, pants: '#1d2433', bottomKind: 1, straight: true, shoe: 'dress', shoes: '#5a3a22', sole: '#3a2a1e', height: 1.02, build: 1.08, shape: [0.35, 0, 0.35], age: 0.4, mood: 0.2, arms: '#1d2433' },
    stance: 'behind',
    day: [[8.5, 9, 'in'], [9, 9.4, 'open'], [12.5, 13.5, 'lunch'], [16.8, 17.3, 'close']],
    acts: {
      in: { post: 'bankSt', mode: 'walk', where: 'On his way to the Harbor Exchange', lines: ['Good morning. A walk before the numbers.'] },
      open: { post: 'bankDoor', mode: 'stand', where: 'Opening up the Harbor Exchange', lines: ['Good morning. Doors open at nine, sharp.', 'Every morning I count the vault twice. Old habit.'] },
      lunch: { post: 'parkSeatA', mode: 'sit', where: 'On his lunch break in Central Green', lines: ['My one hour without spreadsheets. The pigeons know my schedule.', 'My daughter says I should try the taco cart. Today, maybe.'] },
      close: { post: 'bankDoor', mode: 'stand', where: 'Closing up the Harbor Exchange', lines: ['Another day balanced to the cent. A small joy, but a real one.'] },
    },
    intro: 'Harpreet Singh Gill. I manage the Harbor Exchange branch. If you ever need an account, my door is open.',
    hi: ['Good day to you.', 'Hello again, friend.', 'Keeping well?'],
    heat: 'I would rather not see you near my branch today.',
  },
  {
    id: 'priya', name: 'Priya', full: 'Priya Raman', art: 'R9', role: 'Racer; works on her car at Marlow Motors',
    look: { fem: true, skin: '#a06a48', hair: '#141110', hairStyle: 'ponytail', makeup: 0.25, jacket: true, jacketCol: '#1f4fa8', jacketStripe: true, shirt: '#f5f4f0', topKind: 2, hemY: 0.95,
      pants: '#1a1a1e', bottomKind: 1, straight: false, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', height: 0.98, build: 1.0, shape: [0, 0.15, 0.5], age: 0.04, mood: 0.15, arms: '#1f4fa8', carry: 'helmet' },
    day: [[17, 21.5, 'garage'], [22, 26, 'meet']],
    acts: {
      garage: { post: 'garageCar', mode: 'idle', car: 'garageCarSpot', where: 'Working on her car at Marlow Motors', lines: ['Just took two tenths off the launch. Don\'t touch anything.', 'Suspension\'s too soft. Everything\'s always too soft.', 'You drive? Bring your car down sometime. I\'ll show you what it\'s doing wrong.'] },
      meet: { post: 'docksMeet', mode: 'idle', car: 'docksCar', crowd: true, where: 'At the street-racing meet at the docks', lines: ['Tonight\'s run is from the cranes to the lighthouse and back. You in?', 'Keep your voice down. The docks have ears.', 'Second place is the first loser. I\'m quoting myself.'] },
    },
    intro: 'Priya. I race. Dee lets me use a bay in the evenings if I keep her old carburetors alive.',
    hi: ['Hey, driver.', 'Want to lose to me again?', 'Looking fast.'],
    heat: 'You\'re hot. Don\'t lead them here, we\'re trying to have a quiet race.',
  },
  {
    id: 'grace', name: 'Grace', full: 'Grace Liu', art: 'R10', role: 'Architect, Downtown',
    look: { fem: true, skin: '#f0cfb0', hair: '#141110', hairStyle: 'bob', glasses: 'clear', lips: '#8a3a3a', makeup: 0.35, shirt: '#141416', long: true, arms: '#141416', neck: -1, topKind: 2, hemY: 1.0, belt: '#151515',
      pants: '#b8925a', bottomKind: 1, straight: true, bottomEase: 1.3, shoe: 'flat', shoes: '#141414', sole: '#1a1a1a', height: 0.92, build: 0.93, shape: [0, 0.4, 0.05], age: 0.3, mood: 0.1, carry: 'roll' },
    day: [[8.6, 9, 'in'], [12.2, 13.3, 'lunch'], [18, 18.4, 'out']],
    acts: {
      in: { post: 'officeSt', mode: 'walk', where: 'On her way to the office', lines: ['Late for a client. They\'re always early. It\'s a strategy.'] },
      lunch: { post: 'parkSeatB', mode: 'sit', where: 'On her lunch bench in Central Green', lines: ['Lunch is the only hour I get to look at buildings instead of drawing them.', 'That cornice across the street is off by a hand\'s width. It keeps me up at night.', 'Sit, if you like. Just don\'t lean on the drawings.'] },
      out: { post: 'officeSt', mode: 'walk', where: 'Heading home from the office', lines: ['Fourteen revisions. The client chose the first one.'] },
    },
    intro: 'Grace Liu. I\'m an architect. That glass tower on the avenue is mine. The good corner, anyway.',
    hi: ['Hello.', 'Ah, you again.', 'Good afternoon.'],
    heat: 'I don\'t know you, and I\'d like to keep it that way today.',
  },
  {
    id: 'daniel', name: 'Daniel', full: 'Daniel Cho', art: 'R11', role: 'Firefighter',
    look: { fem: false, skin: '#ecc4a0', hair: '#141110', hairStyle: 'short', beardAmt: 0.04, shirt: '#1d2a48', arms: '#ecc4a0', topKind: 2, pattern: 5, accent: '#c8302a', hemY: 1.0, belt: '#151515',
      pants: '#1d2433', bottomKind: 1, straight: true, shoe: 'boot', shoes: '#141414', sole: '#1a1a1a', height: 1.02, build: 1.08, shape: [0.05, 0, 0.9], age: 0.14, mood: 0.3 },
    day: [[6.5, 8, 'jog'], [15, 17, 'gym']],
    acts: {
      jog: { post: 'beachRun', mode: 'jog', look: { shirt: '#8a8d92', pattern: 0, pants: '#141416', bottomKind: 2, shorts: true, shoe: 'sneaker', shoes: '#2a2f3a', sole: '#f2f0ea', hemY: 0.9 }, where: 'Running on the beach', lines: ['Morning run. The stairs at the station are worse.', 'Five more miles. Or two. Let\'s see.'] },
      gym: { post: 'gym', mode: 'shop', role: 'stand', where: 'Working out at the gym', lines: ['Leg day. Every day is leg day when you carry hoses.', 'Spot me? Kidding. Mostly.'] },
    },
    intro: 'Daniel. I\'m with the fire department. If you smell smoke, call us. If you see a cat in a tree, call someone else.',
    hi: ['Hey, buddy.', 'Staying safe?', 'Hey.'],
    heat: 'I put out fires, I don\'t start them. Whatever this is, it\'s yours.',
  },
  {
    id: 'layla', name: 'Layla', full: 'Layla Haddad', art: 'R12', role: 'Photographer',
    look: { fem: true, skin: '#d9b08a', hat: 'hijab', hatCol: '#9aae8e', makeup: 0.55, lips: '#9a5a52', jacket: true, jacketCol: '#c8b08a', shirt: '#f5f4f0', topKind: 2, hemY: 0.95,
      pants: '#3a5578', bottomKind: 0, straight: true, bottomEase: 1.3, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', height: 0.96, build: 1.0, age: 0.03, mood: 0.45, arms: '#c8b08a', neckwear: 'camera' },
    day: [[9, 11.5, 'beach'], [16, 18.5, 'park']],
    acts: {
      beach: { post: 'beachPhoto', mode: 'patrol', photo: true, where: 'Taking photos on the beach', lines: ['The light\'s perfect right now. Ten more minutes and it\'s gone.', 'Hold on, don\'t move, the sun\'s right behind you... got it. Kidding. Unless?', 'I\'m shooting the city for a book. Every street, every hour.'] },
      park: { post: 'parkWalk', mode: 'walk', photo: true, where: 'Taking photos in Central Green', lines: ['Golden hour in the park. Everyone looks like they\'re in a movie.', 'You have an interesting face. That\'s a compliment.'] },
    },
    intro: 'Layla. I\'m a photographer. Mostly people, sometimes pelicans. The pelicans are better models.',
    hi: ['Hi! Smile.', 'Oh, hey!', 'There\'s my favourite subject.'],
    heat: 'Do you want to be in the news? Because that\'s how you get in the news.',
  },
  {
    id: 'nina', name: 'Nina', full: 'Nina Begay', art: 'R13', role: 'Detective at Police HQ',
    look: { fem: true, skin: '#a8714a', hair: '#141110', hairStyle: 'braid', makeup: 0.15, jacket: true, jacketCol: '#1d2433', shirt: '#8a8d92', topKind: 2, hemY: 1.0, belt: '#151515', badge: true,
      pants: '#1a1a1e', bottomKind: 1, straight: true, shoe: 'boot', shoes: '#141414', sole: '#1a1a1a', height: 0.99, build: 1.0, shape: [0, 0.15, 0.4], age: 0.18, mood: 0.02, arms: '#1d2433' },
    stance: 'hips',
    day: [[8.6, 9, 'in'], [9, 13, 'desk'], [13, 13.8, 'lunch'], [13.8, 18, 'desk'], [18, 18.4, 'out']],
    acts: {
      in: { post: 'hqSt', mode: 'walk', where: 'On her way in to Police HQ', lines: ['Coffee, then the case board. In that order.'] },
      desk: { post: 'hqDesk', mode: 'hq', where: 'At her desk in Police HQ', lines: ['Paperwork. Ninety percent of the job is paperwork.', 'If you\'re here to confess something, take a number.'] },
      lunch: { post: 'hqSt', mode: 'walk', look: { carry: 'cup' }, where: 'On her lunch break near Police HQ', lines: ['My lunch break. Ask me nothing about work.', 'You walk like someone who\'s been in a car chase recently. Just an observation.'] },
      out: { post: 'hqSt', mode: 'walk', where: 'Heading home from Police HQ', lines: ['Another day closer to my pension.'] },
    },
    intro: 'Detective Begay. Robbery-homicide. You can call me Nina, if you stay out of my case files.',
    hi: ['Hm. Hello.', 'Behaving yourself?', 'Afternoon.'],
    heat: 'Interesting time to say hello. Walk away while I\'m still on my break.',
  },
  {
    id: 'ryan', name: 'Ryan', full: 'Ryan O\'Connell', art: 'R14', role: 'Foreman at the Ironworks yard',
    look: { fem: false, skin: '#f0c0a0', hair: '#8a3a1e', hairStyle: 'short', beard: true, beardAmt: 1.0, eyes: '#6a7a88', shirt: '#8a8d92', arms: '#f0c0a0', topKind: 2, pattern: 8, accent: '#ff6a1a', hemY: 0.92,
      pants: '#26324a', bottomKind: 0, straight: true, shoe: 'boot', shoes: '#a8784a', sole: '#3a2a1e', height: 1.07, build: 1.16, shape: [0.6, 0, 0.6], age: 0.2, mood: 0.35, carry: 'hardhat', flush: 0.5 },
    day: [[7, 15.5, 'yard'], [16, 18, 'pub']],
    acts: {
      yard: { post: 'yard', mode: 'work', look: { carry: null, hat: 'hard', hatCol: '#f2f0ea' }, where: 'Running the Ironworks yard', lines: ['Hard hats past the yellow line. That means you too.', 'Forty tons on the trucks by four, or I\'m buying the lads lunch.', 'Watch the forklifts. They don\'t watch you.'] },
      pub: { post: 'pubOut', mode: 'idle', friend: true, where: 'Outside the pub after his shift', lines: ['Shift\'s done. First one\'s on me. Kidding. It\'s on you.', 'Twenty years in the yard and I\'ve still got all ten fingers. Lucky me.'] },
    },
    intro: 'Ryan O\'Connell, foreman at the yard. Steel comes in, steel goes out, nobody loses a finger. That\'s the job.',
    hi: ['Now then.', 'How\'s yourself?', 'Alright?'],
    heat: 'Whatever you\'ve done, you\'re not hiding in my yard.',
  },
  {
    id: 'bill', name: 'Bill', full: 'Bill Hendricks', art: 'R15', role: 'Retired teacher in Northridge',
    look: { fem: false, skin: '#f2d0b8', hair: '#e0dcd4', hairStyle: 'short', beardStyle: 'mustache', beardAmt: 0.85, glasses: 'clear', shirt: '#1d2a48', long: true, arms: '#1d2a48', collar: true, neck: 3.08, accent: '#a8c4d8', topKind: 2, hemY: 0.95, belt: '#3b2a1e',
      pants: '#b9ae96', bottomKind: 1, straight: true, shoe: 'sneaker', shoes: '#6a4a2a', sole: '#e8e0d0', height: 0.97, build: 1.02, shape: [0.35, 0, 0], age: 0.97, mood: 0.35 },
    day: [[7, 8.5, 'dog'], [9, 11, 'porch'], [16, 19, 'porch']],
    acts: {
      dog: { post: 'billBlock', mode: 'walk', dog: true, where: 'Walking his dog around the block', lines: ['This is Biscuit. He walks me, mostly.', 'Same route every morning for twenty years. The neighbourhood changes, Biscuit doesn\'t.', 'Watch out, he\'ll lick your shoes. He has no standards.'] },
      porch: { post: 'billPorch', mode: 'sit', where: 'On his front step in Northridge', lines: ['Sit a minute. Nobody sits anymore.', 'When I moved here all this was orange groves. Well, half of it.', 'My wife planted those roses. I just keep them alive and take the credit.'] },
    },
    intro: 'Bill Hendricks. Retired. Forty years teaching high-school history, so I\'ll know if you\'re lying.',
    hi: ['Well, hello there.', 'Morning, young one.', 'Ah. You.'],
    heat: 'In my day you ran from the police on foot. Builds character.',
  },
  {
    id: 'emily', name: 'Emily', full: 'Emily Carter', art: 'R16', role: 'Lifeguard at Sandline',
    look: { fem: true, skin: '#f4d2bc', freckles: 0.8, hair: '#a8844a', hairStyle: 'bun', eyes: '#4a6a8a', makeup: 0.1, jacket: true, jacketCol: '#c0282a', zipHood: true, shirt: '#f5f4f0', sleeve: -0.12, neck: 2.3, topKind: 2, hemY: 0.92,
      pants: '#7189a8', bottomKind: 0, shorts: true, pantLen: 0.3, looseShorts: false, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', height: 0.97, build: 0.98, shape: [0, 0.1, 0.35], age: 0.0, mood: 0.5, arms: '#c0282a', neckwear: 'whistle' },
    day: [[9, 18, 'tower']],
    acts: {
      tower: { post: 'tower', mode: 'patrol', where: 'On duty at the lifeguard tower', lines: ['Rip current by the jetty today. Swim between the flags.', 'Sunscreen. I\'m serious. Every two hours.', 'Best office in the city. The commute is sand.'] },
    },
    intro: 'Emily! Lifeguard, this tower\'s mine. Swim past the flags and I will blow this whistle at you, and I will enjoy it.',
    hi: ['Hey!', 'Hi! Water\'s great today.', 'Hey, you!'],
    heat: 'Sirens at the beach? Whatever you did, don\'t do it in the water.',
  },
];
const RES_BY_ID = Object.fromEntries(RESIDENTS.map(r => [r.id, r]));
// what anyone says when you push your luck
const RES_LATE = ['It\'s late. Go home.', 'Shouldn\'t you be asleep?'];

const Residents = {
  list: [], posts: {}, props: [], scanT: 0,
  init() {
    const S = Save.d.residents = Save.d.residents || {};
    S.met = S.met || {}; S.away = S.away || {};
    this.resolvePosts();
    this.build();
    for (const def of RESIDENTS) this.list.push({ def, p: null, key: null, act: null, said: [], hiT: -99, talkT: 0, friend: null, dog: null, car: null, cars: [], crowd: [] });
    // the portraits the subtitles show next to their lines
    for (const def of RESIDENTS) PORTRAITS[def.name] = def.art;
  },
  // ---------- where everything is ----------
  shopNamed(name, near, kind) {
    let best = null, bd = Infinity;
    for (const s of Shops.list) {
      if (s.name !== name || (kind && s.kind !== kind)) continue;
      const d = d2(s.out.x, s.out.z, near[0], near[1]);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  },
  // a park bench (Central Green), the n-th closest to the middle that's free
  parkBench(n) {
    const list = City.small.filter(s => s.kind === 'bench' && s.x > PARK.x0 && s.x < PARK.x1 && s.z > PARK.z0 && s.z < PARK.z1);
    list.sort((a, b) => d2(a.x, a.z, PARK.cx, PARK.cz) - d2(b.x, b.z, PARK.cx, PARK.cz));
    return list[Math.min(n, list.length - 1)] || null;
  },
  benchNear(x, z, r = 60) {
    let best = null, bd = r * r;
    for (const s of City.small) { if (s.kind !== 'bench') continue; const d = d2(s.x, s.z, x, z); if (d < bd) { bd = d; best = s; } }
    return best;
  },
  // a house's front step (a house with a front door, picked by the nearest to a point)
  house(x, z, wealth, skip) {
    let best = null, bd = Infinity;
    for (const h of City.houses) {
      if (h.doorU === undefined || !h.front || h === skip || (wealth !== undefined && h.wealth !== wealth)) continue;
      const dx = h.front > 0 ? h.x0 + h.doorU : h.x1 - h.doorU, dz = h.front > 0 ? h.z1 : h.z0;
      const d = d2(dx, dz, x, z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  },
  doorOf(h) { return { x: h.front > 0 ? h.x0 + h.doorU : h.x1 - h.doorU, z: h.front > 0 ? h.z1 : h.z0 }; },
  // the sidewalk loop point nearest a place
  street(x, z) { const b = blockAt(x, z); if (!b) return { kind: 'walk', x, z }; ringPos(b, ringProject(b, x, z), _rp); return { kind: 'walk', x: _rp.x, z: _rp.z, b }; },
  resolvePosts() {
    const R = this.posts, PL = City.places;
    // Marlow Motors: a workbench against the front wall by the bay doors, a bench on the other side, a spot in
    // the yard for Priya's car
    const g = PL.garage, wallZ = g.z - 9;
    R.garageBench = { kind: 'spot', x: g.x + 9, z: wallZ + 1.25, h: Math.PI, bench: { x0: g.x + 7.9, x1: g.x + 10.1, z0: wallZ + 0.02, z1: wallZ + 0.62 } };
    R.garageSeat = { kind: 'sit', x: g.x - 9, z: wallZ + 0.68, h: 0, seat: { x0: g.x - 10.1, x1: g.x - 7.9, z0: wallZ + 0.05, z1: wallZ + 0.5 } };
    R.garageCarSpot = { x: g.x + 17, z: g.z - 3.5, h: Math.PI / 2 };
    R.garageCar = { kind: 'spot', x: g.x + 17, z: g.z - 1.2, h: Math.PI };
    R.garageSt = this.street(g.x, g.z + 18);
    // the hospital: the plaza on its south side
    const hb = City.bldg.find(b => b.name === 'Hospital');
    R.hospitalDoor = hb ? { kind: 'spot', x: (hb.x0 + hb.x1) / 2 + 3, z: hb.z1 + 1.6, h: 0 } : { kind: 'spot', x: PL.hospital.x + 12, z: PL.hospital.z, h: Math.PI / 2 };
    R.hospitalSt = this.street(R.hospitalDoor.x, R.hospitalDoor.z + 6);
    // the shops: the surf shop nearest the beach, a café in the Old Quarter, a tattoo studio nearest Calder Flats,
    // the gym nearest the beach
    const sh = (key, name, near, kind) => { const s = this.shopNamed(name, near, kind); if (s) { R[key] = { kind: 'shop', shop: s, x: s.out.x, z: s.out.z }; R[key + 'St'] = this.street(s.out.x, s.out.z); } };
    sh('surf', 'SURF SHOP', [480, 930]);
    sh('cafe', 'CAFE', [6.5 * P, 3.4 * P]);
    sh('tattoo', 'TATTOO', [4 * P, 6.5 * P]);
    sh('gym', 'GYM', [6 * P, 9.5 * P]);
    sh('pub', 'PUB', [2.6 * P, 5.5 * P]);
    if (!R.pub) sh('pub', 'SPORTS BAR', [2.6 * P, 5.5 * P]);
    if (R.cafe) { const s = R.cafe.shop, W = s.W; R.cafeOut = { kind: 'spot', x: W.ax + W.tx * (s.dU0 - 1.6) + W.nx * 0.85, z: W.az + W.tz * (s.dU0 - 1.6) + W.nz * 0.85, h: Math.atan2(W.nx, W.nz) + 0.6 }; }
    if (R.pub) { const s = R.pub.shop, W = s.W; R.pubOut = { kind: 'spot', x: W.ax + W.tx * (s.dU0 - 1.4) + W.nx * 0.85, z: W.az + W.tz * (s.dU0 - 1.4) + W.nz * 0.85, h: Math.atan2(W.nx, W.nz) - 0.5 }; }
    // the court in Calder Flats: by the sideline
    const ct = City.courts[0];
    if (ct) R.court = { kind: 'spot', x: ct.x1 - 1.6, z: (ct.z0 + ct.z1) / 2 + 3, h: -Math.PI / 2 };
    // the jetty: pacing beside the moorings; the promenade bench nearest it
    R.jetty = { kind: 'patrol', pts: [[JX0 + 5.2, JETTY_END - 34], [JX0 + 5.2, JETTY_END - 20]], h: Math.PI / 2, y: 0 };
    const pb = this.benchNear(JX0 - 40, BEACH_Z0 - 8, 120);
    R.beachSeat = pb ? { kind: 'sit', bench: pb } : { kind: 'spot', x: JX0 - 40, z: BEACH_Z0 - 4, h: 0 };
    // the beach: the lifeguard tower (built below), a stretch of shore for a run, a spot for photos
    const tx = 430, tz = BEACH_Z0 + 11;
    R.towerAt = { x: tx, z: tz };
    R.tower = { kind: 'patrol', pts: [[tx - 1.8, tz + 2.6], [tx + 9, tz + 4], [tx - 12, tz + 3.6]], h: 0 };
    R.beachRun = { kind: 'patrol', pts: [[300, SHORE_Z - 3], [520, SHORE_Z - 3]], jog: true };
    R.beachPhoto = { kind: 'patrol', pts: [[468, BEACH_Z0 + 12], [476, BEACH_Z0 + 15], [462, BEACH_Z0 + 16]], h: Math.PI * 0.85 };
    // Central Green: two benches near the middle, the paths round the park
    const pa = this.parkBench(0), pb2 = this.parkBench(2);
    R.parkSeatA = pa ? { kind: 'sit', bench: pa } : { kind: 'walk', x: PARK.cx, z: PARK.z0 };
    R.parkSeatB = pb2 ? { kind: 'sit', bench: pb2 } : { kind: 'walk', x: PARK.cx, z: PARK.z1 };
    R.parkWalk = { kind: 'walk', x: PARK.x0 + 2, z: PARK.cz };
    // the bank (the lobby of Cobalt Tower), Grace's office tower on the avenue
    R.bankDoor = { kind: 'spot', x: PL.bank.x + 3, z: PL.bank.z + 9.6, h: Math.PI };
    R.bankSt = this.street(PL.bank.x - 20, PL.bank.z);
    R.officeSt = this.street(9.5 * P, 6.6 * P);
    // Police HQ: the first detective's desk (HQLife seats her there), the street out front
    R.hqDesk = { kind: 'hq', x: 256 - 0.81, z: 416.8 - 0.62, h: 0 };
    R.hqSt = this.street(PL.police.x + 12, PL.police.z);
    // the Ironworks yard: in front of the warehouse nearest the middle of the district
    const ware = City.bldg.filter(b => b.mat === 'ware' && !b.name && districtAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) === 'I');
    ware.sort((a, b) => d2((a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, 1.5 * P, 7.5 * P) - d2((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 1.5 * P, 7.5 * P));
    for (const w of ware) {
      const cx = (w.x0 + w.x1) / 2;
      for (const [z, h] of [[w.z1 + 3.5, Math.PI], [w.z0 - 3.5, 0]]) if (pointFree(cx + 4, z, 1.4)) { R.yard = { kind: 'spot', x: cx + 4, z, h }; break; }
      if (R.yard) break;
    }
    if (!R.yard) R.yard = this.street(1.5 * P, 7.5 * P);
    // the docks: an open lot between the container rows (the night meet), two other cars beside hers
    R.docksMeet = this.openSpot(12.6 * P, 9.3 * P, 'K') || { kind: 'spot', x: PL.lockup.x + 8, z: PL.lockup.z + 6, h: 0 };
    R.docksCar = { x: R.docksMeet.x + 2.6, z: R.docksMeet.z, h: 0 };
    // Northridge: Bill's house and its block, the two houses Camila is selling
    const bh = this.house(5.5 * P, 0.5 * P, 2), b1 = this.house(8.5 * P, 0.6 * P, 2, bh), b2 = this.house(11.5 * P, 1.4 * P, 2, b1);
    if (bh) { const d = this.doorOf(bh); R.billPorch = { kind: 'sit', x: d.x, z: d.z + bh.front * 0.75, h: bh.front > 0 ? 0 : Math.PI }; R.billBlock = this.street(d.x, d.z + bh.front * 8); R.billHouse = bh; }
    else { R.billPorch = this.street(5.5 * P, 0.5 * P); R.billBlock = R.billPorch; }
    for (const [key, hh] of [['openHouse1', b1], ['openHouse2', b2]]) {
      if (!hh) { R[key] = this.street(8.5 * P, 0.6 * P); continue; }
      const d = this.doorOf(hh), out = hh.front;
      // at the garden gate, facing the street, the sign on the lawn beside her
      R[key] = { kind: 'spot', x: d.x + 1.4, z: (out > 0 ? hh.z1 : hh.z0) + out * 4.2, h: out > 0 ? 0 : Math.PI, sign: { x: d.x - 2.2, z: (out > 0 ? hh.z1 : hh.z0) + out * 4.6, h: out > 0 ? 0 : Math.PI } };
    }
  },
  // an open patch of ground near a point (in the given district), clear for a few metres around
  openSpot(x, z, dist) {
    for (let r = 0; r < 60; r += 4) for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (dist && districtAt(px, pz) !== dist) continue;
      if (onRoad(px, pz) || !pointFree(px, pz, 4.5) || !pointFree(px + 3, pz, 3)) continue;
      return { kind: 'spot', x: px, z: pz, h: Math.PI / 2 };
    }
    return null;
  },
  // ---------- things they use: the workbench and the bench at Marlow Motors, the lifeguard tower, sale signs ----------
  build() {
    const R = this.posts, pb = new PBRBuilder(), art = [], metal = RM.metal, wood = RM.wood;
    const solid = (x0, x1, z0, z1, h) => { const b = { x0, x1, z0, z1, h, kind: 'bldg', isBox: true }; City.boxes.push(b); Grid.add(b, x0, z0, x1, z1); };
    {
      const b = R.garageBench.bench, y = CURB;
      pb.box(b.x0, b.x1, y + 0.86, y + 0.92, b.z0, b.z1, _c('#6a4a2e'), wood);
      for (const x of [b.x0 + 0.06, b.x1 - 0.1]) for (const z of [b.z0 + 0.04, b.z1 - 0.08]) pb.box(x, x + 0.05, y, y + 0.86, z, z + 0.05, _c('#2a2c30'), metal);
      pb.box(b.x0 + 0.05, b.x1 - 0.05, y + 0.25, y + 0.29, b.z0 + 0.05, b.z1 - 0.05, _c('#3a3c40'), metal);
      // a vise, a toolbox, a pegboard of tools on the wall
      pb.box(b.x0 + 0.2, b.x0 + 0.38, y + 0.92, y + 1.06, b.z1 - 0.3, b.z1 - 0.12, _c('#3a5a8a'), metal);
      pb.box(b.x1 - 0.7, b.x1 - 0.2, y + 0.92, y + 1.14, b.z0 + 0.1, b.z0 + 0.35, _c('#b8282a'), [0.4, 0.3]);
      pb.box(b.x0 + 0.1, b.x1 - 0.1, y + 1.15, y + 2.0, b.z0 - 0.01, b.z0 + 0.01, _c('#c8b890'), wood);
      for (let k = 0; k < 9; k++) { const x = b.x0 + 0.3 + k * 0.2; pb.box(x, x + 0.03, y + 1.4 + (k % 3) * 0.12, y + 1.75, b.z0 + 0.01, b.z0 + 0.04, _c(k % 2 ? '#9aa0a6' : '#2a2c30'), metal); }
      solid(b.x0, b.x1, b.z0, b.z1, y + 0.95);
      const s = R.garageSeat.seat;
      pb.box(s.x0, s.x1, y + 0.42, y + 0.47, s.z0, s.z1, _c('#8a6a44'), wood);
      for (const x of [s.x0 + 0.1, s.x1 - 0.16]) pb.box(x, x + 0.06, y, y + 0.42, s.z0 + 0.05, s.z1 - 0.05, _c('#2a2c30'), metal);
      solid(s.x0, s.x1, s.z0, s.z1 - 0.12, y + 0.47);
    }
    // the lifeguard tower: a hut on stilts with a ramp down to the sand, painted the way they are, a flag
    {
      const { x, z } = R.towerAt, y0 = groundHeight(x, z), dk = y0 + 2.1;
      const white = _c('#f2efe6'), blue = _c('#3a8ab8'), yel = _c('#f2c12e'), red = _c('#c8302a');
      for (const dx of [-1.25, 1.25]) for (const dz of [-1.0, 1.0]) pb.box(x + dx - 0.09, x + dx + 0.09, y0 - 0.4, dk, z + dz - 0.09, z + dz + 0.09, white, RM.paint);
      for (const dz of [-1.0, 1.0]) pb.box(x - 1.3, x + 1.3, y0 + 0.9, y0 + 1.0, z + dz - 0.05, z + dz + 0.05, white, RM.paint);
      pb.box(x - 1.6, x + 1.6, dk, dk + 0.12, z - 1.3, z + 1.6, white, RM.paint, true);
      // the hut, blue with a yellow band, open toward the sea, a slanted roof
      pb.box(x - 1.2, x + 1.2, dk + 0.12, dk + 2.0, z - 1.1, z - 1.0, blue, RM.paint);
      for (const sx of [-1, 1]) pb.box(x + sx * 1.2 - 0.05, x + sx * 1.2 + 0.05, dk + 0.12, dk + 2.0, z - 1.1, z + 0.6, blue, RM.paint);
      pb.box(x - 1.2, x + 1.2, dk + 0.12, dk + 0.95, z + 0.55, z + 0.62, blue, RM.paint);
      pb.box(x - 1.22, x + 1.22, dk + 1.0, dk + 1.2, z - 1.12, z + 0.64, yel, RM.paint);
      pb.quad([x - 1.5, dk + 2.25, z - 1.4], [x - 1.5, dk + 1.95, z + 0.95], [x + 1.5, dk + 1.95, z + 0.95], [x + 1.5, dk + 2.25, z - 1.4], white, RM.paint);
      pb.quad([x + 1.5, dk + 2.23, z - 1.4], [x + 1.5, dk + 1.93, z + 0.95], [x - 1.5, dk + 1.93, z + 0.95], [x - 1.5, dk + 2.23, z - 1.4], _c('#d8d4c8'), RM.paint);
      // railing round the deck, the ramp down to the sand behind
      for (const rx of [-1.55, 1.55]) pb.box(x + rx - 0.03, x + rx + 0.03, dk + 0.12, dk + 1.0, z + 0.62, z + 1.58, white, RM.paint);
      pb.box(x - 1.58, x + 1.58, dk + 0.94, dk + 1.0, z + 1.52, z + 1.58, white, RM.paint);
      for (let k = 0; k < 7; k++) { const px = x - 1.5 + k * 0.5; pb.box(px - 0.02, px + 0.02, dk + 0.12, dk + 0.95, z + 1.53, z + 1.57, white, RM.paint); }
      const rz0 = z - 1.3, rz1 = z - 6.2, ry1 = groundHeight(x, rz1);
      pb.quad([x - 0.6, dk + 0.12, rz0], [x + 0.6, dk + 0.12, rz0], [x + 0.6, ry1 + 0.05, rz1], [x - 0.6, ry1 + 0.05, rz1], white, RM.paint);
      pb.quad([x + 0.6, dk + 0.06, rz0], [x - 0.6, dk + 0.06, rz0], [x - 0.6, ry1, rz1], [x + 0.6, ry1, rz1], _c('#c8c4b8'), RM.paint);
      // a number on the front, a flag pole with a red-and-yellow flag
      art.push({ x: x, y: dk + 1.55, z: z + 0.63, h: 0 });
      pb.cyl(x + 1.4, z - 1.2, 0.035, 0.03, dk + 2.2, dk + 4.6, _c('#c8c8c4'), metal, 6);
      pb.quad([x + 1.42, dk + 4.5, z - 1.2], [x + 1.42, dk + 4.0, z - 1.2], [x + 2.25, dk + 4.0, z - 1.2], [x + 2.25, dk + 4.5, z - 1.2], red, RM.fabric);
      pb.quad([x + 2.25, dk + 4.5, z - 1.2], [x + 2.25, dk + 4.0, z - 1.2], [x + 1.42, dk + 4.0, z - 1.2], [x + 1.42, dk + 4.5, z - 1.2], yel, RM.fabric);
      for (const dx of [-1.25, 1.25]) for (const dz of [-1.0, 1.0]) { const c = { x: x + dx, z: z + dz, r: 0.16, h: dk, kind: 'solid', ref: null, isBox: false }; City.circles.push(c); Grid.add(c, c.x - 0.2, c.z - 0.2, c.x + 0.2, c.z + 0.2); }
    }
    // FOR SALE signs on the lawns of Camila's open houses
    for (const key of ['openHouse1', 'openHouse2']) {
      const S = R[key] && R[key].sign; if (!S) continue;
      const y0 = groundHeight(S.x, S.z);
      const c = Math.cos(S.h), s = Math.sin(S.h);
      for (const o of [-0.45, 0.45]) pb.box(S.x + c * o - 0.03, S.x + c * o + 0.03, y0, y0 + 1.25, S.z - s * o - 0.03, S.z - s * o + 0.03, _c('#f2efe6'), RM.paint);
      pb.obox(S.x, S.z, 1.0, 0.05, y0 + 0.62, y0 + 1.22, S.h, _c('#ffffff'), RM.paint);
      art.push({ x: S.x, y: y0 + 0.92, z: S.z, h: S.h, sale: true });
    }
    if (pb.p.length) { const m = new THREE.Mesh(pb.build(), pbrMaterial({ key: 'resProps' })); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    // the painted faces: the tower's number and the sale boards
    if (art.length) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
      const g2 = cv.getContext('2d');
      g2.fillStyle = '#3a8ab8'; g2.fillRect(0, 0, 256, 128); g2.fillStyle = '#f2efe6'; g2.font = '900 104px "Oswald", "Arial Black", Arial, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('4', 128, 70);
      g2.fillStyle = '#ffffff'; g2.fillRect(256, 0, 256, 128); g2.fillStyle = '#b8282a'; g2.fillRect(256, 0, 256, 40);
      g2.fillStyle = '#ffffff'; g2.font = '800 30px "Oswald", "Arial Black", Arial, sans-serif'; g2.fillText('FOR SALE', 384, 22);
      g2.fillStyle = '#1d2433'; g2.font = '700 30px "Oswald", "Arial Black", Arial, sans-serif'; g2.fillText('REYES HOMES', 384, 70); g2.font = '600 20px "Barlow", Arial, sans-serif'; g2.fillText('OPEN HOUSE TODAY', 384, 104);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const ap = new PBRBuilder();
      for (const A of art) {
        const c = Math.cos(A.h), s = Math.sin(A.h), w = A.sale ? 0.48 : 0.42, hh = A.sale ? 0.27 : 0.32, f = A.sale ? 0.03 : 0.02;
        const u0 = A.sale ? 0.5 : 0, u1 = A.sale ? 1 : 0.5;
        // facing out along the heading (forward = (sin h, cos h)); right = (cos h, -sin h)
        const fx = Math.sin(A.h) * f, fz = Math.cos(A.h) * f, rx = c, rz = -s;
        const P = (a, b) => [A.x + rx * a + fx, A.y + b, A.z + rz * a + fz];
        ap.quad(P(-w, -hh), P(w, -hh), P(w, hh), P(-w, hh), _c('#ffffff'), [0.6, 0], [u0, 0.5], [u1, 0.5], [u1, 1], [u0, 1]);
        if (A.sale) { const Q = (a, b) => [A.x - rx * a - fx, A.y + b, A.z - rz * a - fz]; ap.quad(Q(-w, -hh), Q(w, -hh), Q(w, hh), Q(-w, hh), _c('#ffffff'), [0.6, 0], [u0, 0.5], [u1, 0.5], [u1, 1], [u0, 1]); }
      }
      const m = new THREE.Mesh(ap.build(), Interiors.mk ? Interiors.mk('resArt', t) : new THREE.MeshStandardMaterial({ map: t }));
      scene.add(m);
    }
  },
  // ---------- the timetable ----------
  actOf(def, hr) {
    for (const [a, b, k] of def.day) if ((hr >= a && hr < b) || (hr + 24 >= a && hr + 24 < b)) return k;
    return null;
  },
  postOf(R, key) { const a = key && R.def.acts[key]; return a ? this.posts[a.post] || null : null; },
  away(R) { const t = Save.d.residents.away[R.def.id]; return t !== undefined && t > Save.d.stats.time; },
  // the shops and the station ask whether one of ours works there right now
  staffFor(shop, role) {
    for (const R of this.list) {
      if (R.p || this.away(R)) continue;
      const a = R.def.acts[R.key], P = a && this.posts[a.post];
      if (P && P.kind === 'shop' && P.shop === shop && a.role === role) return R;
    }
    return null;
  },
  hqDesk() {
    for (const R of this.list) { const a = R.def.acts[R.key]; if (a && a.mode === 'hq' && !R.p && !this.away(R)) return R; }
    return null;
  },
  lookFor(R, a) { return fillLook(Object.assign({}, R.def.look, (a && a.look) || {})); },
  // a resident's figure (the shops and the station call this too, for their own people)
  spawnPed(R, x, z, h, state, a, tag = 'life') {
    const p = Peds.spawnAt(x, z, { h, look: this.lookFor(R, a), state: state || 'idle', tag });
    p.timer = 1e9; p.resident = R; p.curious = true; p.life = true;
    p.anim.stance = a && a.stance !== undefined ? a.stance : R.def.stance !== undefined ? R.def.stance : null;
    p.speed = 1.25 * (1 - 0.18 * (p.look.age || 0));
    if (a && a.call) { p.phoneMode = 'call'; p.phoneT = 1e9; }
    R.p = p; R.spawnT = Game.time;
    return p;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!Game || this.off) return;
    this.scanT -= dt;
    if (this.scanT <= 0) { this.scanT = 0.5; this.scan(); }
    for (const R of this.list) if (R.p) this.tend(R, dt);
  },
  scan() {
    const hr = Time.hour, px = Player.x, pz = Player.z;
    for (const R of this.list) {
      const key = this.actOf(R.def, hr);
      if (key !== R.key) { const was = R.key; R.key = key; this.change(R, was); }
      let p = R.p;
      if (p && p.removed) { this.lost(R); p = null; }
      if (p && p.dead && !R.deadSeen) { R.deadSeen = true; Save.d.residents.away[R.def.id] = Save.d.stats.time + 1500; }
      if (p) {
        // far behind you: gone (they carry on with their day out of sight)
        if (d2(p.x, p.z, px, pz) > RES_FAR * RES_FAR && !p.shop && !p.hq) { this.dismiss(R); continue; }
        // done here and out of sight: gone
        if (R.leaving && !p.dead && !p.rag && this.unseen(p.x, p.z, 45) && (!p.shop || p.state !== 'goto')) { this.dismiss(R); continue; }
        continue;
      }
      if (!key || this.away(R)) continue;
      const a = R.def.acts[key], P = this.posts[a.post];
      if (!P) continue;
      if (P.kind === 'shop') { this.swapIn(R, a, P); continue; }
      if (P.kind === 'hq') { this.hqSeat(R, a, P); continue; }
      const x = P.kind === 'patrol' ? P.pts[0][0] : P.bench ? P.bench.x : P.x, z = P.kind === 'patrol' ? P.pts[0][1] : P.bench ? P.bench.z : P.z;
      if (d2(x, z, px, pz) > RES_NEAR * RES_NEAR || Humans.free.length < 8) continue;
      this.appear(R, a, P);
    }
    // the cars and the crowd at their places
    for (const R of this.list) this.scenery(R);
  },
  // out of the camera's view, or far enough off that a figure coming or going won't be noticed
  unseen(x, z, near) { return !Traffic.visible(x, z, 0.2) || Math.hypot(x - camera.position.x, z - camera.position.z) > near; },
  // the hour has come: whoever is out finishes up and moves on (to the next thing, if it's just along the
  // street; otherwise off along the sidewalk and out of sight)
  change(R, was) {
    const p = R.p;
    R.said = []; R.going = null;
    if (!p || p.removed || p.dead || p.rag) return;
    const a0 = was && R.def.acts[was], P0 = a0 && this.posts[a0.post];
    const a1 = R.key && R.def.acts[R.key], P1 = a1 && this.posts[a1.post];
    // a walk that becomes another walk round the same streets just carries on
    if (P0 && P1 && P0 === P1) return;
    this.endExtras(R);
    p.crouched = false; p.anim.gest = 0;
    if (p.state === 'sit') { p.state = 'idle'; p.timer = 1e9; }
    p.bench = null;
    if (p.shop) {
      // out of the shop: through the door and away along the sidewalk
      const s = p.shop, rec = Interiors.built.get(s.id);
      if (rec) { const i = rec.peds.indexOf(p); if (i >= 0) rec.peds.splice(i, 1); }
      p.shop = null; p.staff = null; p.tag = 'life'; p.state = 'goto'; p.target = { x: s.inn.x, z: s.inn.z, next: { x: s.out.x, z: s.out.z, then: 'walk' } };
      R.leaving = true;
      return;
    }
    // (from a desk inside the station: on out of the back, unseen)
    if (p.hq) { R.leaving = true; return; }
    // next door: walk over
    if (P1 && a1 && this.walkTo(R, p, a1, P1)) return;
    if (p.state !== 'walk') p.attachToRing();
    R.leaving = true;
  },
  // walk to the next post if it's close and along the same block's sidewalk
  walkTo(R, p, a, P) {
    if (P.kind === 'hq') return false;
    const t = this.place(P, a);
    if (!t) return false;
    let tx = t.x, tz = t.z, chain = null;
    if (P.kind === 'shop') { tx = P.shop.out.x; tz = P.shop.out.z; chain = { x: P.shop.inn.x, z: P.shop.inn.z, then: 'remove' }; }
    if (d2(p.x, p.z, tx, tz) > 65 * 65 || blockAt(p.x, p.z) !== blockAt(tx, tz)) return false;
    p.state = 'goto'; p.target = chain ? { x: tx, z: tz, next: chain } : { x: tx, z: tz, then: 'stand' };
    p.standH = t.h; R.going = { P }; R.leaving = !!chain;
    return true;
  },
  // their figure went (a shop's room was taken down, the station emptied, a mission cleared the street)
  lost(R) { this.endExtras(R); R.p = null; R.leaving = false; R.going = null; R.patrolI = 0; },
  dismiss(R) { const p = R.p; this.endExtras(R); if (p && !p.removed) p.remove(); R.p = null; R.leaving = false; R.going = null; },
  // where on a post to be, and how: a spot, a seat on a bench, the first point of a beat
  place(P, a) {
    if (P.kind === 'patrol') return { x: P.pts[0][0], z: P.pts[0][1], h: P.h || 0, state: 'stand' };
    if (P.kind === 'sit') {
      if (P.bench) {
        const s = P.bench;
        if (!s.alive || (s.sitters || 0) >= 2) return null;
        const lx = -0.45, lz = -0.06;
        return { x: s.x + Math.cos(s.rot) * lx + Math.sin(s.rot) * lz, z: s.z - Math.sin(s.rot) * lx + Math.cos(s.rot) * lz, h: s.rot, state: 'sit' };
      }
      return { x: P.x, z: P.z, h: P.h, state: 'sit' };
    }
    if (P.kind === 'shop') return { x: P.shop.out.x, z: P.shop.out.z, h: P.shop.face, state: 'idle' };
    return { x: P.x, z: P.z, h: P.h || 0, state: a.mode === 'stand' || a.mode === 'work' ? 'stand' : 'idle' };
  },
  // turn up at the post: right there if nobody's looking, otherwise not yet
  appear(R, a, P) {
    if (P.kind === 'walk') {
      const b = P.b || blockAt(P.x, P.z);
      if (!b) return;
      // somewhere along their block that's out of sight
      let s0 = ringProject(b, P.x, P.z), ok = false;
      for (let k = 0; k < 6 && !ok; k++) { const s = s0 + rand(-35, 35); ringPos(b, s, _rp); if (this.unseen(_rp.x, _rp.z, 55)) { s0 = s; ok = true; } }
      if (!ok) return;
      const p = this.spawnPed(R, _rp.x, _rp.z, _rp.h, 'walk', a);
      p.block = b; p.s = s0; p.state = 'walk'; p.dir = Math.random() < 0.5 ? 1 : -1;
      if (a.dog) this.addDog(R);
      if (a.photo) { p.look.phone = true; p.phoneMode = 'text'; p.phoneT = 1e9; }
      R.leaving = false;
      return;
    }
    const t = this.place(P, a);
    if (!t || !this.unseen(t.x, t.z, 55)) return;
    const p = this.spawnPed(R, t.x, t.z, t.h, t.state === 'sit' ? 'idle' : t.state, a);
    R.leaving = false;
    this.settle(R, p, a, P);
  },
  // at the post: sit down, start the job, the run, the call; a friend, the car
  settle(R, p, a, P) {
    if (!a) return;
    const t = this.place(P, a);
    if (!t) { p.state = 'idle'; p.timer = 1e9; return; }
    p.standH = t.h; p.wantH = t.h;
    if (t.state === 'sit') {
      p.x = t.x; p.z = t.z; p.state = 'sit';
      if (P.bench) { p.bench = { s: P.bench, x: t.x, z: t.z, h: t.h }; P.bench.sitters = (P.bench.sitters || 0) + 1; }
      else p.bench = { s: { alive: true, sitters: 1 }, x: t.x, z: t.z, h: t.h };
      p.anim.benchW = 1;
    } else if (t.state === 'idle') { p.state = 'idle'; p.timer = 1e9; }
    else p.state = 'stand';
    if (a.mode === 'jog') { p.anim.jog = 1; p.jogger = true; p.speed = 2.7; }
    if (a.photo) { p.look.phone = true; p.phoneMode = 'text'; p.phoneT = 1e9; }
    if (a.call) { p.phoneMode = 'call'; p.phoneT = 1e9; }
    R.patrolI = 0; R.patrolT = rand(6, 14);
    if (a.friend) this.addFriend(R, p);
    this.extras(R, a);
  },
  // at work in a shop whose room is up already (you're right there): they take over from whoever was on
  // when nobody's looking
  swapIn(R, a, P) {
    const rec = Interiors.built.get(P.shop.id);
    if (!rec || !rec.populated || !Shops.open(P.shop)) return;
    if (a.role === 'stand') {
      const sp = rec.fit.stands[0];
      if (!sp) return;
      const [x, z] = rec.toW(sp.x, sp.z);
      if (!this.unseen(x, z, 14) || Interiors.inside === P.shop) return;
      const p = this.spawnPed(R, x, z, sp.h + rec.th, 'idle', a, 'shop');
      p.shop = P.shop; p.speed = 0; rec.peds.push(p);
      return;
    }
    const old = rec.peds.find(q => !q.removed && !q.dead && !q.resident && q.staff === a.role);
    if (!old || !this.unseen(old.x, old.z, 14) || Interiors.inside === P.shop) return;
    const p = this.spawnPed(R, old.x, old.z, old.h, old.state === 'party' ? 'idle' : old.state, a, 'shop');
    p.staff = old.staff; p.shop = P.shop; p.speed = 0; p.wantH = old.h;
    if (old.bench) { p.bench = old.bench; old.bench = null; p.anim.benchW = 1; }
    rec.peds[rec.peds.indexOf(old)] = p; old.remove();
  },
  // at their desk in the station while you're there
  hqSeat(R, a, P) {
    if (!HQLife.pop || !this.unseen(P.x, P.z, 12)) return;
    for (const q of HQLife.staff) if (!q.removed && d2(q.x, q.z, P.x, P.z) < 0.25) return;
    const p = this.spawnPed(R, P.x, P.z, P.h, 'sit', a, 'hq');
    p.hq = true; p.bench = { s: { alive: true, sitters: 1 }, x: P.x, z: P.z, h: P.h }; p.anim.benchW = 1; p.post = { x: P.x, z: P.z, h: P.h, state: 'sit' };
    HQLife.staff.push(p);
  },
  // ---------- company: a friend to talk to, Bill's dog, Priya's car and the meet ----------
  addFriend(R, p) {
    const fx = p.x + Math.sin(p.h) * 1.1, fz = p.z + Math.cos(p.h) * 1.1;
    if (!pointFree(fx, fz, 0.35) || !Humans.free.length) return;
    const q = Peds.spawnAt(fx, fz, { h: p.h + Math.PI, look: { wealth: wealthAt(fx, fz), carry: null, phone: false }, state: 'stand', tag: 'life' });
    q.timer = 1e9; q.life = true; q.standH = p.h + Math.PI; q.anim.stance = pick(['pockets', null, 'folded']);
    p.standH = p.h; R.friend = q; R.chatT = rand(2, 5); R.spk = 0;
  },
  addDog(R) {
    const p = R.p, dog = new NpcDog(p.x + Math.sin(p.h) * 1.3, p.z + Math.cos(p.h) * 1.3, p.h);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    const leash = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x1d3c8a })); leash.frustumCulled = false; scene.add(leash);
    R.dog = { dog, leash }; p.dogWalker = true; p.speed = Math.min(p.speed, 0.95);
  },
  extras(R, a) {
    // a car waiting for its driver
    const cs = a.car && this.posts[a.car];
    if (cs && !R.car) {
      let busy = false;
      for (const o of Vehicles.list) if (!o.removed && d2(o.cx, o.cz, cs.x, cs.z) < 12) { busy = true; break; }
      if (!busy) { const v = Vehicles.spawn('sports', cs.x, cs.z, cs.h, { parked: true, color: '#1f4fa8' }); v.resCar = R.def.id; R.car = v; }
    }
    // the meet: two more cars and a few people round them
    if (a.crowd && !R.cars.length && cs) {
      const types = ['super', 'muscle'], cols = ['#e8b21e', '#121315'];
      for (let k = 0; k < 2; k++) {
        const x = cs.x + (k + 1) * 3.0, z = cs.z;
        let busy = false;
        for (const o of Vehicles.list) if (!o.removed && d2(o.cx, o.cz, x, z) < 9) { busy = true; break; }
        if (busy || !pointFree(x, z, 1.5)) continue;
        const v = Vehicles.spawn(types[k], x, z, cs.h, { parked: true, color: cols[k] }); v.resCar = R.def.id; R.cars.push(v);
      }
      for (let k = 0; k < 3 && Humans.free.length > 14; k++) {
        const x = cs.x + 1.5 + k * 2.4, z = cs.z - 2.6 - (k % 2) * 0.8;
        if (!pointFree(x, z, 0.4)) continue;
        const q = Peds.spawnAt(x, z, { h: Math.PI + rand(-0.5, 0.5), look: { wealth: 1, age: rand(0, 0.25), carry: null }, state: 'idle', tag: 'life' });
        q.timer = 1e9; q.life = true; q.anim.stance = pick(['pockets', null, 'folded']); q.anim.gest = 0.4;
        R.crowd.push(q);
      }
    }
  },
  endExtras(R) {
    if (R.friend) { const q = R.friend; R.friend = null; if (!q.removed && !q.dead) { q.tag = null; q.life = false; q.anim.talk = false; q.attachToRing(); } }
    if (R.dog) { const D = R.dog; R.dog = null; D.dog.remove(); scene.remove(D.leash); D.leash.geometry.dispose(); D.leash.material.dispose(); if (R.p) R.p.dogWalker = false; }
    for (const q of R.crowd) if (!q.removed && !q.dead) { q.tag = null; q.life = false; q.attachToRing(); }
    R.crowd = [];
    if (R.p) R.p.anim.talk = false;
  },
  // the cars stay while she's there and you're about; out of sight once both are gone
  scenery(R) {
    const keep = R.p && !R.p.removed && !R.leaving;
    const tidy = v => {
      if (!v || v.removed) return null;
      if (v.isPlayer || v.driver || v.dead) { v.resCar = null; return null; }
      if (!keep && CityLife.hidden(v.x, v.z, 40)) { v.remove(); return null; }
      return v;
    };
    R.car = tidy(R.car);
    R.cars = R.cars.map(tidy).filter(Boolean);
  },
  // ---------- what they're doing, frame by frame ----------
  tend(R, dt) {
    const p = R.p;
    if (p.removed) return;
    const a = R.def.acts[R.key];
    const P = a && this.posts[a.post];
    if (R.dog) this.walkDog(R, dt);
    if (p.dead || p.rag || p.state === 'flee' || p.state === 'fly' || p.state === 'down' || p.state === 'getup' || p.state === 'fight') { if (R.friend && (p.state === 'flee' || p.dead)) this.endExtras(R); return; }
    // talking to you: facing you, mouth going
    if (R.talkT > 0) {
      R.talkT -= dt;
      p.faceT = 0.3; p.anim.talk = R.talkT > 0.4;
      if (R.talkT <= 0) {
        p.anim.talk = false;
        // and on their way again
        const r = R.resume; R.resume = null;
        if (r && p.state === 'idle') { if (r.state === 'walk' && p.block) p.state = 'walk'; else if (r.state === 'goto' && r.target) { p.state = 'goto'; p.target = r.target; } }
      }
      return;
    }
    // on the way to their post: settle in on arrival
    if (R.going) {
      const G = R.going;
      if (p.state === 'stand' || p.state === 'idle') { R.going = null; if (G.P === this.posts[(a || {}).post]) this.settle(R, p, a, G.P); }
      return;
    }
    if (R.leaving || !a) return;
    // back to the post after a scare (or off home, if it's too far to walk back)
    if (P && P.kind !== 'walk' && P.kind !== 'shop' && P.kind !== 'hq' && p.state === 'walk') { if (!this.walkTo(R, p, a, P)) R.leaving = true; return; }
    // work: hands busy at the bench or the job
    if (a.mode === 'work' && p.state === 'stand') { p.anim.gest = Math.max(p.anim.gest, 0.55 + 0.25 * Math.sin(Game.time * 1.3 + p.id)); if (Math.random() < dt * 0.15) p.anim.nod = 1; }
    // pacing: a few steps along their beat, a look at the water, back again
    if (P && P.kind === 'patrol') {
      if (p.state === 'stand' || p.state === 'idle') {
        R.patrolT -= dt;
        if (P.h !== undefined && p.state === 'stand') p.standH = P.h;
        if (R.patrolT <= 0) {
          R.patrolI = (R.patrolI + 1) % P.pts.length; const [tx, tz] = P.pts[R.patrolI];
          p.state = 'goto'; p.target = { x: tx, z: tz, then: 'stand' }; R.patrolT = P.jog ? 0 : rand(8, 20);
        }
      }
    }
    // a friend to talk with
    if (R.friend) {
      const q = R.friend;
      if (q.removed || q.dead || q.rag || q.state === 'flee') { R.friend = null; p.anim.talk = false; }
      else {
        R.chatT -= dt;
        if (R.chatT <= 0) { R.spk = 1 - R.spk; R.chatT = rand(2.5, 6); if (Math.random() < 0.25) { p.anim.nod = 1; q.anim.nod = 1; } }
        p.anim.talk = R.spk === 0; q.anim.talk = R.spk === 1;
        p.anim.gest = Math.max(p.anim.gest, R.spk === 0 ? 0.5 : 0); q.anim.gest = Math.max(q.anim.gest, R.spk === 1 ? 0.5 : 0);
        q.standH = Math.atan2(p.x - q.x, p.z - q.z);
      }
    }
    // someone they know walking past: a wave, now and then a word
    if (Save.d.residents.met[R.def.id] && !Player.vehicle && Game.time - R.hiT > 150) {
      const d = d2(p.x, p.z, Player.x, Player.z);
      if (d < 5 * 5 && d > 1.4 * 1.4) {
        R.hiT = Game.time; p.waveT = 1.6;
        if (Math.random() < 0.5) HUD.say(R.def.name, pick(R.def.hi), 2.5);
      }
    }
  },
  walkDog(R, dt) {
    const D = R.dog, p = R.p;
    if (!p || p.removed || p.dead) { this.endExtras(R); return; }
    if (p.state === 'flee' || p.rag) { D.dog.update(dt, D.dog.x + Math.sin(D.dog.h) * 5, D.dog.z + Math.cos(D.dog.h) * 5, 4); D.leash.visible = false; return; }
    const fx = Math.sin(p.h), fz = Math.cos(p.h), rx = -Math.cos(p.h), rz = Math.sin(p.h);
    const moving = p.state === 'walk' || p.state === 'goto' || p.state === 'cross';
    D.dog.update(dt, p.x + fx * (moving ? 1.35 : 0.9) + rx * 0.45, p.z + fz * (moving ? 1.35 : 0.9) + rz * 0.45, moving ? p.speed : 0);
    const J = p.rig.pts, hi = J_WRR * 3, cl = D.dog.collar(), arr = D.leash.geometry.attributes.position.array;
    arr[0] = J[hi]; arr[1] = J[hi + 1]; arr[2] = J[hi + 2]; arr[3] = cl[0]; arr[4] = cl[1]; arr[5] = cl[2];
    D.leash.geometry.attributes.position.needsUpdate = true; D.leash.visible = true;
  },
  // ---------- talking ----------
  spot() {
    if (Player.vehicle || Player.state !== 'foot' || Player.raised) return null;
    let best = null, bd = 2.6 * 2.6;
    for (const R of this.list) {
      const p = R.p;
      if (!p || p.removed || p.dead || p.rag || ['flee', 'fly', 'down', 'getup', 'fight', 'leavecar'].includes(p.state)) continue;
      const d = d2(p.x, p.z, Player.x, Player.z);
      if (d < bd) { bd = d; best = R; }
    }
    return best;
  },
  prompt(key) { const R = this.spot(); return R ? `${key('E')} ${Save.d.residents.met[R.def.id] ? 'Talk to ' + R.def.name : 'Say hello'}` : null; },
  // served at a counter by one of them: they say something as they serve you
  onCounter(shop) {
    for (const R of this.list) if (R.p && !R.p.removed && !R.p.dead && R.p.shop === shop && R.p.staff) { Game.later(1.2, () => { if (R.p && !R.p.removed) this.talk(R); }); return; }
  },
  interact() {
    const R = this.spot();
    if (!R) return false;
    this.talk(R);
    return true;
  },
  talk(R) {
    const def = R.def, p = R.p, S = Save.d.residents, a = def.acts[R.key];
    let line;
    if (!S.met[def.id]) { line = def.intro; S.met[def.id] = 1; HUD.toast(`You met ${def.full}`); Save.write(); }
    else if (Police.heatLevel > 0) line = def.heat;
    else {
      S.met[def.id]++;
      const pool = ((a && a.lines) || []).concat(Time.night > 0.7 && Math.random() < 0.3 ? RES_LATE : []);
      const fresh = pool.filter(l => !R.said.includes(l));
      line = fresh.length ? pick(fresh) : pick(pool.length ? pool : def.hi);
      R.said.push(line); if (R.said.length > 4) R.said.shift();
    }
    HUD.subQueue.length = 0; HUD.subT = 0;
    HUD.say(def.name, line, Math.min(7, 2.5 + line.length / 22));
    R.talkT = Math.min(6.5, 2 + line.length / 24);
    // stop to talk if they were walking
    if (p.state === 'walk' || p.state === 'goto') { R.resume = { state: p.state, target: p.target }; p.state = 'idle'; p.timer = 1e9; }
    if (R.friend) R.friend.anim.talk = false;
  },
  // ---------- the pause menu: everyone you've met ----------
  whereNow(R) {
    const key = this.actOf(R.def, Time.hour);
    if (this.away(R)) return 'In the hospital, recovering';
    if (!key) return 'At home';
    return R.def.acts[key].where;
  },
  // where to look for them right now (a map point), or null if they're indoors out of reach
  findNow(R) {
    const key = this.actOf(R.def, Time.hour);
    const P = key && this.postOf(R, key);
    if (!P || this.away(R)) return null;
    if (R.p && !R.p.removed) return { x: R.p.x, z: R.p.z };
    if (P.kind === 'patrol') return { x: P.pts[0][0], z: P.pts[0][1] };
    if (P.bench) return { x: P.bench.x, z: P.bench.z };
    if (P.kind === 'hq') return { x: City.places.police.x, z: City.places.police.z };
    return { x: P.x, z: P.z };
  },
  usual(def) {
    const fmt = h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.round((h - hh) * 60); const ap = hh < 12 ? 'am' : 'pm', h12 = hh % 12 || 12; return mm ? `${h12}:${String(mm).padStart(2, '0')}${ap}` : `${h12}${ap}`; };
    // the longest stretch of the day is what they're known for
    let best = null;
    for (const [a, b, k] of def.day) if (!best || b - a > best[1] - best[0]) best = [a, b, k];
    return best ? `${def.acts[best[2]].where.replace(/^(At|On|In) /, m => m)}, ${fmt(best[0])}–${fmt(best[1])}` : '';
  },
  clear() { for (const R of this.list) if (R.p) this.dismiss(R); },
};
