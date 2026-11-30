// ============================================================
// V56: dating. Chat someone up on the street (Y) and, if it goes well, they give you their number. Call them on
// your phone (I) and ask them out: dinner, drinks, dancing, coffee, a film, bowling, the pier, a walk on the beach,
// a boat out at sunset or just a drive. Pick them up at their place; they walk with you and ride in your car, and
// they mind how you drive and what you get up to. At the end of the night, walk them to their door: a goodnight,
// a kiss if it went well, and once you're close, the night together (it fades to black; it's the morning). After a
// few good dates, ask them to be your girlfriend (or boyfriend): they call you to go out, and their job comes with
// a perk. Everyone you can date is a grown adult; nothing here is shown beyond a kiss.
// V58: your helicopter. Dates ride in it with you (the left seat, beside you; in and out only on the ground), a
// helicopter ride is a date of its own (over the city for a while, then home), and at your party you can take one
// of the guests up from the pad.
// ============================================================
const DATE_NAMES = {
  f: ['Maya', 'Elena', 'Jasmine', 'Sofia', 'Ava', 'Camila', 'Nadia', 'Leah', 'Zoe', 'Priya', 'Hannah', 'Gabriela', 'Imani', 'Chloe', 'Valeria', 'Grace', 'Lucia', 'Aaliyah', 'Mei', 'Isabel', 'Tessa', 'Rosa', 'Nina', 'Keisha', 'Claire', 'Daniela', 'Aisha', 'Lena', 'Brooke', 'Mia', 'Simone', 'Talia', 'Renee', 'Yasmin', 'Joanna', 'Kira'],
  m: ['Marcus', 'Diego', 'Jamal', 'Ethan', 'Mateo', 'Andre', 'Lucas', 'Omar', 'Daniel', 'Kenji', 'Rafael', 'Tyler', 'Isaiah', 'Noah', 'Victor', 'Malik', 'Julian', 'Dev', 'Sam', 'Gabriel', 'Theo', 'Xavier', 'Leon', 'Adrian'],
};
// what they do for a living, and what being with someone who does it does for you (Perks.has(id) elsewhere)
const DATE_JOBS = [
  { id: 'nurse', job: 'a nurse at Bayside General', perk: 'hospital', perkText: 'No hospital bill when you\'re knocked out' },
  { id: 'cop', job: 'a police officer', perk: 'cuffed', perkText: 'No fine when you\'re cuffed' },
  { id: 'mechanic', job: 'a mechanic', perk: 'repair', perkText: 'Free repairs at the garages' },
  { id: 'trainer', job: 'a fitness trainer', perk: 'train', perkText: 'Strength and stamina grow twice as fast' },
  { id: 'lawyer', job: 'a lawyer', perk: 'heat', perkText: 'The police give up on you sooner' },
  { id: 'sales', job: 'in car sales', perk: 'dealer', perkText: '10% off cars at the dealership' },
  { id: 'chef', job: 'a chef', perk: 'food', perkText: 'Food heals you twice as much' },
  { id: 'teacher', job: 'a teacher' }, { id: 'housekeeper', job: 'a housekeeper' }, { id: 'gardener', job: 'a gardener' }, { id: 'artist', job: 'an artist' }, { id: 'designer', job: 'a graphic designer' },
  { id: 'barista', job: 'a barista' }, { id: 'photographer', job: 'a photographer' }, { id: 'architect', job: 'an architect' },
  { id: 'vet', job: 'a vet' }, { id: 'accountant', job: 'an accountant' }, { id: 'dj', job: 'a DJ' }, { id: 'pilot', job: 'an airline pilot' },
];
// where to go: a kind of business (the open one that suits best) or a place; when it's on (past 24: after
// midnight); how many hours it takes; how good a time it is; what it costs
const DATE_ACTS = {
  dinner: { name: 'Dinner', ask: 'go for dinner', kinds: ['restaurant'], from: 17.5, to: 23.5, dur: 1.75, fun: 24, cost: (w, k) => 40 + 55 * w + 35 * k, done: ['Dinner at {v}. Two hours went by like twenty minutes.', 'Dinner at {v}. {Sub} stole half your dessert.', 'Dinner at {v}. You talked about everything and nothing.'] },
  drinks: { name: 'Drinks', ask: 'get a drink', kinds: ['bar'], from: 17, to: 26, dur: 1.5, fun: 22, cost: (w) => 30 + 25 * w, done: ['Drinks at {v}, a booth in the back, last orders before you knew it.', 'A few drinks at {v}. {Sub} beat you at darts, twice.', 'Drinks at {v}. {Sub} has a laugh you could pick out of a crowd.'] },
  dancing: { name: 'Dancing', ask: 'go dancing', kinds: ['club'], from: 21.5, to: 27.5, dur: 2, fun: 27, cost: (w) => 35 + 35 * w, done: ['You danced half the night at {v}.', 'The DJ at {v} played {pos} song and {sub} pulled you onto the floor.', 'Dancing at {v} until your feet hurt.'] },
  coffee: { name: 'Coffee', ask: 'get a coffee', kinds: ['cafe'], from: 7.5, to: 19, dur: 1, fun: 14, cost: (w) => 9 + 4 * w, done: ['Coffee at {v}: an hour of talking at a table by the window.', 'Coffee at {v}. {Sub} takes it with far too much sugar.'] },
  movie: { name: 'A film', ask: 'see a film', place: 'cinema', from: 12, to: 23.5, dur: 2.25, fun: 21, cost: () => 28, done: ['A film at {v}. {Sub} grabbed your arm at the scary part.', 'You saw a film at {v} and shared the popcorn.'] },
  bowling: { name: 'Bowling', ask: 'go bowling', place: 'bowling', from: 9, to: 25.5, dur: 1.5, fun: 21, cost: () => 34, done: ['Two games at {v}. {Sub} won the second one, and let you know it.', 'Bowling at {v}: a strike each and a lot of gutter balls.'] },
  pier: { name: 'The pier', ask: 'go to the pier', place: 'pier', from: 10, to: 23.5, dur: 1.5, fun: 23, cost: () => 38, done: ['Beacon Pier: the wheel at the top as the lights came on, and a stuffed bear from the ring toss.', 'Beacon Pier: cotton candy, the arcade, and the wheel.'] },
  beach: { name: 'The beach', ask: 'take a walk on the beach', place: 'beach', from: 7, to: 23, dur: 1, fun: 16, cost: () => 0, done: ['A walk along the beach, shoes in hand, the waves coming in.', 'You walked the length of the beach and back, talking the whole way.'] },
  cruise: { name: 'A sunset cruise', ask: 'take a boat out at sunset', place: 'marina', from: 16.5, to: 21.5, dur: 1.5, fun: 27, cost: () => 140, done: ['A boat out from the marina at sunset, the city lighting up across the water.'] },
  drive: { name: 'A drive', ask: 'go for a drive', from: 0, to: 24, dur: 0, fun: 17, cost: () => 0, done: [] },
  // (V58: in your own helicopter; it happens in the air, the time it takes to fly it)
  fly: {
    name: 'A helicopter ride', ask: 'see the city from my helicopter', callAsk: 'go up in your helicopter', heli: true, from: 8, to: 25, dur: 0, fun: 33, cost: () => 0,
    done: ['Up over the city in your helicopter: the towers, the bay, the pier like a toy down there.', 'Over the city and out along the coast and back. {Sub} didn\'t stop smiling the whole way.'],
    dusk: ['Up over the bay at sunset: the whole city going gold, then the lights coming on below you.'],
    night: ['Over the city at night: the towers lit up, the streets like rivers of light, the wheel on the pier turning below.'],
  },
};
const DATE_ORDER = ['dinner', 'drinks', 'dancing', 'coffee', 'movie', 'bowling', 'pier', 'beach', 'cruise', 'fly', 'drive'];
// (what everyone's likes are drawn for, in this order; the helicopter ride has its own draw)
const DATE_LIKES = ['dinner', 'drinks', 'dancing', 'coffee', 'movie', 'bowling', 'pier', 'beach', 'cruise', 'drive'];
// how a place on the street reads in a sentence, and how nice it is (0 a quick bite .. 1 a proper night out)
const DATE_PLACES = {
  'BAGELS': ['the bagel shop', 0.2], 'BAKERY': ['the bakery', 0.5], 'BOBA TEA': ['the boba place', 0.4], 'BURGERS': ['a burger place', 0.2], 'BURRITOS': ['a burrito place', 0.2],
  'CAFE': ['the café', 0.7], 'CHURROS': ['the churro stand', 0.3], 'COFFEE': ['a coffee shop', 0.7], 'COMET BURGER': ['Comet Burger', 0], 'DELI': ['the deli', 0.2],
  'DIM SUM': ['a dim sum place', 0.8], 'DINER': ['the diner', 0.5], 'DONUTS': ['the donut shop', 0.2], 'JUICE BAR': ['the juice bar', 0.4], 'KOREAN BBQ': ['a Korean barbecue place', 0.9],
  'LOUNGE': ['the lounge', 1], 'MEXICAN FOOD': ['a Mexican place', 0.7], 'NIGHTCLUB': ['the nightclub', 1], 'NOODLES': ['a noodle bar', 0.6], 'PHO': ['a pho place', 0.6],
  'PIZZA': ['a pizza place', 0.5], 'PUB': ['the pub', 0.7], 'PUPUSAS': ['a pupusa place', 0.5], 'RAMEN': ['a ramen bar', 0.7], 'SPORTS BAR': ['the sports bar', 0.5],
  'SUSHI': ['a sushi place', 1], 'TACOS': ['a taco place', 0.3], 'TAQUERIA': ['the taqueria', 0.5], 'THAI FOOD': ['a Thai place', 0.8],
};
// your side of it
const DATE_YOU = {
  compliment: ['You have a great smile.', 'I had to come say hi. You look amazing.', 'I like your style.', 'Has anyone told you that you have beautiful eyes?', 'You just made this street look a lot better.'],
  joke: ['I was going to tell you a joke about the subway, but you\'d have to wait twelve minutes for it.', 'Do you believe in love at first sight, or should I walk by again?', 'I\'m not a photographer, but I can picture us together.', 'I\'d tell you a chemistry joke, but I know I wouldn\'t get a reaction.', 'Are you a parking ticket? Because you\'ve got fine written all over you.'],
  name: ['I\'m sorry, I didn\'t catch your name.', 'So what\'s your name?'],
  work: ['So what do you do?', 'What do you do for work?'],
  from: ['So where are you from?', 'Did you grow up around here?'],
  fun: ['What do you do for fun?', 'So what are you into?'],
  self: ['I work for myself. Cars, property, a bit of everything.', 'I just got back from a trip. Sun, sea, no phone for a week.', 'I box a little. It keeps me sane.'],
  flirt: ['Is it hot in here, or is it just you?', 'I was going to play it cool, but you make that really hard.', 'If you keep smiling at me like that, I\'m going to have to ask you out.', 'I\'d say you\'re the best-looking person here, but I think you know that.'],
  rich: ['I\'ll be honest: I have money. A lot of it.', 'I\'ve got a place up on the hill, a helicopter, more cars than I can drive.', 'Money? I don\'t really worry about money anymore.'],
  drink: ['Can I get you a drink?', 'Let me get you something. What are you drinking?'],
  champagne: ['Champagne?', 'Can I get you a glass of champagne?'],
  upstairs: ['Want to see the rest of the house?', 'Want me to show you around upstairs?'],
  after: ['Come back to my place after?', 'When we dock, want to get out of here? My place.'],
  heli: ['Want to see the city from my helicopter?', 'Ever seen the city from a helicopter? Mine\'s on the pad out front.'],
  bragCar: ['See that car? That\'s mine.', 'I\'ll give you a ride sometime. That one\'s mine.'],
  bragRich: ['I\'ve got a place up on the hill. The view\'s something else.', 'Business is good. Really good.'],
  number: ['Can I get your number?', 'Could I call you sometime?', 'I\'d like to see you again. Can I have your number?'],
  goodnight: ['Goodnight. I had a great time.', 'Sleep well.', 'Goodnight, you.'],
  kiss: ['(You lean in for a kiss)'],
  come: ['Can I come in?', 'Mind if I come in for a bit?'],
  ask: ['Will you be my girlfriend?'], askM: ['Will you be my boyfriend?'],
};
// theirs, when you chat them up
const DATE_TALK = {
  open: ['Hi?', 'Hey. Can I help you?', 'Oh, hello.', 'Yes?', 'Hi there.', 'Um, hi.'],
  openWarm: ['Well, hello there.', 'Hey you.', 'Hi! Do I know you?', 'Hey, nice smile.'],
  openCold: ['I\'m kind of in a hurry.', 'Not interested in whatever you\'re selling.', 'Can I help you with something?'],
  complimentGood: ['Aw, that\'s sweet of you.', 'Ha, you\'re smooth.', 'Thank you! That made my day.', 'Okay, you\'re cute.', 'You don\'t say that to everyone, do you?'],
  complimentBad: ['Okay... thanks, I guess.', 'Do you say that to everyone?', 'That\'s a little much.', 'Heard that one before.'],
  complimentAgain: ['You said that already.', 'Is that the only line you\'ve got?', 'Okay, okay, I get it.'],
  jokeGood: ['Ha! Okay, that was funny.', 'Stop it, you\'re ridiculous.', 'Ha ha! Where did you get that one?', 'I did not see that coming.'],
  jokeBad: ['...Was that a joke?', 'Oof. No.', 'I don\'t get it.', 'Wow. Okay.'],
  name: ['I\'m {n}.', '{n}. Nice to meet you.', 'It\'s {n}.'],
  work: ['I\'m {j}.', 'I work as {j}. It keeps me busy.', '{J}, believe it or not.'],
  again: ['You already asked me that.', 'Were you listening?'],
  bragGood: ['Oh, really? Tell me more.', 'Nice. I like someone with taste.', 'Okay, you\'ve got my attention.'],
  bragBad: ['Good for you, I guess.', 'And you\'re telling me this because...?', 'Money isn\'t everything, you know.'],
  numberYes: ['Okay. Here\'s my number. Don\'t make me wait too long.', 'Sure, why not? Call me.', 'Here. Use it.', 'Fine, you win. Call me sometime.'],
  numberNo: ['Slow down, we just met.', 'I don\'t think so. Not yet.', 'Ha, nice try.', 'Maybe if you\'d been a bit more interesting.'],
  bye: ['Okay. Bye.', 'See you around.', 'Take care.', 'Bye now.'],
  busy: ['I really have to go.', 'Sorry, I\'m late. Bye.', 'I need to get going.'],
  known: ['Oh, hey you!', 'Hey! Fancy seeing you here.', 'Hi! Were you going to call me or what?'],
  openParty: ['Hey! Great party.', 'Hi! So you\'re the one everyone\'s talking about.', 'Hey you. Nice night for it.', 'Oh, hi! I love this song.'],
  from: ['I grew up in {p}.', 'Born and raised in {p}.', 'I\'m from {p}. I moved here for work.'],
  fun: ['I {f}.', 'Honestly? I {f}.', 'When I can, I {f}.'],
  selfGood: ['That\'s pretty cool.', 'Oh, nice. Tell me more.', 'You\'ve got stories, huh?', 'I like that.'],
  selfBad: ['Okay.', 'Uh huh.', 'You like talking about yourself, don\'t you?'],
  flirtGood: ['Ha! You\'re trouble.', 'Okay, smooth. I\'ll allow it.', 'Are you flirting with me?', 'You\'re bad. I like it.'],
  flirtBad: ['Wow. Too much.', 'Does that ever work?', 'Easy, tiger.', 'Ha. No.'],
  richGood: ['Oh, really? Tell me more.', 'Someone who\'s doing well. I like that.', 'Well, now you have my attention.', 'So you\'re the one with the helicopter?'],
  richSure: ['This is all yours? Wow.', 'I know. Everyone\'s talking about you.', 'Rich and cute. That\'s dangerous.', 'I could get used to this.'],
  richBad: ['Good for you, I guess.', 'Money isn\'t everything, you know.', 'Sure you are.'],
  richAgain: ['You said. You\'re rich. I heard.', 'Okay, okay. Mr. Money.'],
  drinkYes: ['Thank you. That\'s sweet.', 'A man with manners. Okay.', 'Yes please. Surprise me.'],
  champagne: ['Ooh, champagne. You know how to do this.', 'Yes please. Look at that sunset.'],
  drinkAgain: ['I\'m good, thanks. Still got this one.', 'Are you trying to get me drunk?'],
  inviteYes: ['Show me.', 'I thought you\'d never ask.', 'Lead the way.'],
  inviteNo: ['Ha. Slow down. The night\'s young.', 'Not so fast.', 'Maybe later.'],
  afterYes: ['Yes. Let\'s get out of here when we dock.', 'Okay. Your place.'],
  afterNo: ['Let\'s see how the night goes.', 'Ha. Maybe.'],
  heliYes: ['Wait, seriously? Yes!', 'Shut up. You have a helicopter? Let\'s go!', 'Okay, now you\'re just showing off. I\'m in.'],
  heliNo: ['Ha. Maybe later. I just got here.', 'Me? In a helicopter? Let me finish my drink first.'],
};
// where they grew up, what they love doing (the same each time: from who they are)
const DATE_FROM = ['Northridge', 'the Old Quarter', 'Crescent Hill', 'Harbor Point', 'Eastgate', 'a small town up north you\'ve never heard of', 'across the bay', 'down the coast, a few hours south'];
const DATE_FUN = ['paint', 'run on the beach every morning', 'dance. A lot', 'cook for my friends', 'surf when the waves are good', 'go to every gig I can', 'read way too much', 'travel whenever I can', 'do yoga', 'play tennis', 'go out on the boats at the marina', 'take photos of the city at night'];
// theirs, on a date
const DATE_SAY = {
  hello: ['Hey you! You made it.', 'There you are. Ready?', 'Hi! I was starting to wonder.', 'Look at you. Let\'s go.'],
  late: ['You\'re late, you know.', 'I almost gave up on you.'],
  niceCar: ['Okay, this car. Who are you?', 'Wow. Is this yours?', 'Now that\'s a car.', 'I could get used to this.'],
  car: ['Nice. Where to?', 'Okay, driver, let\'s go.', 'I\'ll pick the music.'],
  ride: ['So, where are you taking me?', 'I love this song.', 'This city looks good at night.', 'So what do you actually do all day?', 'Tell me something about you.', 'I had the longest day.', 'You\'re a good driver. Mostly.'],
  walk: ['It\'s nice out tonight.', 'I like walking with you.', 'So, tell me about yourself.', 'I haven\'t been down here in ages.'],
  fast: ['Whoa! Slow down!', 'Are you trying to kill us?!', 'Okay, too fast, too fast!', 'I\'d like to live, please.'],
  thrill: ['Woo! Faster!', 'Ha! This is amazing!', 'Okay, that was fun.'],
  crash: ['Ow! Watch the road!', 'What was that?!', 'Seriously?!'],
  police: ['Are those cops after us?!', 'Why are the police chasing us?!', 'What did you do?!'],
  out: ['Stop the car. I want out.', 'Let me out. Now.'],
  gun: ['What are you doing?! Put that away!', 'Oh my God, is that a gun?!'],
  shots: ['Are you insane?!', 'Stop it! Stop shooting!'],
  wait: ['Hey! Wait for me!', 'Hello? Are you leaving me here?'],
  noRide: ['I\'m not getting on that.', 'Uh, no. I\'ll wait.'],
  bored: ['So... what are we doing?', 'Are we going somewhere?', 'I\'m getting a little bored.'],
  closed: ['Oh no, it\'s closed.', 'Looks like they\'re closed.'],
  after: ['That was really nice.', 'I had a great time.', 'Okay, you\'re fun.', 'We should do that again.'],
  afterMeh: ['That was okay.', 'Well, that was something.', 'Interesting choice.'],
  broke: ['Your card got declined? Wow. I\'ll get this one.'],
  home: ['This is me.', 'Well, here we are.', 'Walk me to the door?'],
  kissYes: ['Goodnight, you.', 'Mm. Call me.', 'I was hoping you\'d do that.'],
  kissNo: ['Whoa, slow down.', 'Let\'s not rush it.', 'Maybe next time.'],
  inYes: ['Come on in, then.', 'I thought you\'d never ask.', 'Okay. Just for a little while.'],
  inNo: ['Not tonight. But soon, maybe.', 'Ha. Goodnight, smooth talker.', 'I had fun. Let\'s not rush it.'],
  mineYes: ['I\'d like that.', 'Okay. Show me this famous view.'],
  mineNo: ['It\'s late. Take me home?', 'Not tonight. Take me home?'],
  gfYes: ['Yes! I thought you\'d never ask.', 'Okay. Yes. I\'m yours.', 'Took you long enough. Yes.'],
  gfNo: ['I like you, but let\'s take it slow.', 'Ask me again in a while, okay?'],
  night: ['Goodnight. Call me.', 'Night, you.', 'I had a really good time.'],
  morning: ['Good morning, you. Call me later.', 'Morning. Last night was amazing.', 'Coffee\'s on. Don\'t be a stranger.'],
  angry: ['I can\'t believe you. I\'m getting a cab.', 'This was a mistake. Goodbye.', 'Don\'t call me.'],
  horror: ['You\'re a monster. Never call me again.', 'Get away from me! Never call me again!'],
  hurt: ['Ow! I\'m going home.', 'That\'s it, I\'m done. I\'m going home.'],
  calls: ['Hey, it\'s me. I miss you. Want to {a} tonight?', 'Hi you. Are you free? I feel like we should {a}.', 'Hey! Doing anything later? Let\'s {a}.'],
  jealous: ['I heard you were out with {o}. Who is that?', 'So who\'s {o}? Don\'t lie to me.', 'Someone saw you out with {o}. Seriously?'],
  dumped: ['I don\'t think this is working. Goodbye.', 'We\'re done. Don\'t call me.'],
  stood: ['Forget it. You stood me up.', 'I waited for hours. Don\'t bother.'],
  // (V58: the helicopter)
  heli: ['Wait. This is yours? A helicopter?', 'Shut up. You have a helicopter?!', 'Okay. I did not see that coming.', 'Is this really happening right now?'],
  lift: ['Oh my God, we\'re flying!', 'Woo! Look at that!', 'Okay, this is insane. I love it.'],
  liftNervous: ['Okay, okay. I\'m holding on to you.', 'I\'m not great with heights... go easy, okay?'],
  fly: ['Look at the city! It\'s so small!', 'You can see the whole bay from up here.', 'Is that the pier down there?', 'I can\'t believe you can fly this thing.', 'Fly over the beach!', 'Nobody is going to believe this.', 'I could stay up here all night.'],
  flyFast: ['Whoa! Not so low!', 'Too fast! Too fast!', 'Please don\'t crash this thing!', 'I\'d like to live, please!'],
  flyThrill: ['Woo! Do that again!', 'Ha! This is amazing!', 'Lower! Go lower!'],
  flyDone: ['This is the best date I\'ve ever been on.', 'Okay. You win. Best date ever.', 'I\'m never going to forget this.'],
  heliWait: ['I\'ll wait till you land.', 'Land it first! I\'m not jumping in.'],
};
// (V59) a friend's side of a night out: the same evening, none of the romance
const FRIEND_SAY = {
  hello: ['Hey! Took you long enough.', 'There you are. Let\'s go.', 'Hey! Ready when you are.'],
  car: ['Nice. Where to?', 'Shotgun. Obviously.', 'I\'m picking the music.'],
  ride: ['So what\'s new with you?', 'I love this song.', 'This city looks good at night.', 'How\'s work treating you?', 'Man, I needed this.', 'You\'re a good driver. Mostly.'],
  walk: ['Nice night for it.', 'I haven\'t been down here in ages.', 'So what\'s been going on with you?', 'Good to get out.'],
  after: ['That was great. We should do this more.', 'Good times.', 'Okay, that was fun.', 'Same time next week?'],
  afterMeh: ['That was all right.', 'Well, that was something.'],
  home: ['This is me.', 'Thanks for the ride.', 'Here we are.'],
  calls: ['Hey, it\'s me. Want to {a} tonight?', 'Hey! Doing anything later? Let\'s {a}.', 'You free? I feel like we should {a}.'],
  flyDone: ['That was insane. Best day ever.', 'Okay, you win. That was amazing.', 'I\'m never going to forget this.'],
  bored: ['So... what are we doing?', 'Are we going somewhere?', 'I\'m getting a little bored here.'],
  wait: ['Hey! Wait up!', 'Hello? You leaving me here?'],
};
const FRIEND_SAY_ALL = Object.assign({}, DATE_SAY, FRIEND_SAY);
const DATE_STAGE = { met: 'Has your number', dating: 'Dating', partner: 'Together', ex: 'Over', friend: 'Friend', close: 'Close friend' };
// answering them as you go (V57)
const DATE_REPLY = {
  sweet: ['You look amazing tonight.', 'I\'m really glad you came.', 'I like being around you.'],
  joke: ['I\'d tell you a joke about the subway, but you\'d have to wait twelve minutes for it.', 'Don\'t worry, I only get lost on first dates.', 'I\'d tell you a parking joke, but all the good spots are taken.'],
  ask: ['How was your day, really?', 'Tell me about your family.', 'What\'s the best trip you\'ve ever taken?'],
  sweetGood: ['Aw. You\'re sweet.', 'Stop it. Okay, don\'t stop.', 'That\'s nice to hear.'],
  sweetBad: ['Ha. Okay.', 'You don\'t have to say that.'],
  jokeGood: ['Ha! You\'re an idiot. I love it.', 'Okay, that was funny.'],
  jokeBad: ['...Was that a joke?', 'Keep your eyes on the road, comedian.'],
  askGood: ['Long. But better now.', 'Ha, where do I start...', 'Nobody ever asks me that. Thank you.'],
  askBad: ['It was fine.', 'Can we talk about something else?'],
};
// holding each other at the door (the arms are placed by IK)
POSES.embrace = mkPose({ sX: 0.1, nX: 0.08, aFl0: -0.9, aAb0: 0.25, eFl0: -0.9, aFl1: -0.9, aAb1: 0.25, eFl1: -0.9 });

const Dating = {
  talk: null, date: null, ph: null, ring: null, bye: null, leaving: null, tickT: 2, lastDay: null,
  // the save: everyone whose number you have
  get S() {
    const d = Save.d;
    if (!d.dating) d.dating = { people: [], nextId: 1, met: 0, dates: 0, nights: 0 };
    // (V57: the people you met before figures came in keep one figure from now on)
    if (!d.dating.v57) { d.dating.v57 = 1; for (const c of d.dating.people) if (c.look && c.look.curvy === undefined) c.look.curvy = c.look.fem ? +(mulberry32(brainHash(c.pid + ':curvy'))() ** 2 * 0.55).toFixed(3) : 0; }
    // (V58: and how much they'd like a helicopter ride)
    if (!d.dating.v58) { d.dating.v58 = 1; for (const c of d.dating.people) if (c.likes && c.likes.fly === undefined) c.likes.fly = this.flyLike(c.pid); }
    return d.dating;
  },
  // most people love a helicopter ride (some more than others)
  flyLike(pid) { return +(0.95 + mulberry32(brainHash(pid + ':fly'))() * 0.5).toFixed(2); },
  // your own helicopter: the one that lives on the pad at home (and where it is now)
  ownsHeli() { const H = Save.d.home; return !!(H && H.cars && H.cars.some(k => k.bay === 'pad' && !k.impound)); },
  heliSpot() {
    const H = Save.d.home, k = H && H.cars && H.cars.find(q => q.bay === 'pad');
    if (!k || typeof EST === 'undefined') return null;
    const v = Homes.cars.get(k.id);
    return v && !v.removed && !v.dead ? { x: v.x, z: v.z } : { x: EST.pad.x, z: EST.pad.z };
  },
  // stopped where someone can get in or out: a car anywhere; a helicopter only down on the ground (not on a roof)
  parked(v) { return v.speed < 1.5 && (!v.t.air || (v.onGround && v.y - groundHeight(v.x, v.z) < 1.2)); },
  // how high a helicopter is off whatever's under it
  agl(v) { return v.onGround ? 0 : v.y - (v.floorY !== undefined ? v.floorY : groundHeight(v.x, v.z)); },
  get people() { return this.S.people.filter(c => !c.gone); },
  // (V59: the lines for whoever you're out with: a date's, or a friend's)
  get SAY() { const D = this.date; return D && D.c && D.c.kind === 'friend' ? FRIEND_SAY_ALL : DATE_SAY; },
  // the game's own clock in hours (sleeps and skipped hours included)
  clock() { return (Save.d.day || 0) * 24 + Time.hour; },
  pron(c) { return c.fem ? { sub: 'she', obj: 'her', pos: 'her', Sub: 'She', Obj: 'Her', Pos: 'Her', gf: 'girlfriend' } : { sub: 'he', obj: 'him', pos: 'his', Sub: 'He', Obj: 'Him', Pos: 'His', gf: 'boyfriend' }; },
  fill(s, c, extra) {
    const p = this.pron(c);
    return s.replace(/\{(\w+)\}/g, (m, k) => (extra && extra[k] !== undefined ? extra[k] : k === 'n' || k === 'N' ? c.name : p[k] !== undefined ? p[k] : m));
  },
  jobOf(c) { return c.job === 'retired' ? { id: 'retired', job: 'retired' } : c.job === 'student' ? { id: 'student', job: 'a student' } : DATE_JOBS.find(j => j.id === c.job) || DATE_JOBS[DATE_JOBS.length - 1]; },
  // ---------- who you can chat up ----------
  // a grown adult out on their own, minding their own business: not at work, not in a group or a couple, not a
  // cop. At your parties and on the sunset cruise, any of the guests
  eligible(p) {
    if (!p || p.removed || p.dead || p.rag || p.cop || p.hostile || p.gunType) return false;
    const age = (p.look && p.look.age) || 0;
    if (age < 0.05 || age > 0.55) return false;
    if (p.mingle) return p.state === 'party' || p.state === 'sit' || p.state === 'stand';
    if (p.tag || p.partner || p.group || p.post || p.staff || p.jogger || p.dogWalker || p.bench) return false;
    const st = p.state;
    if (st !== 'walk' && st !== 'idle' && st !== 'wait' && st !== 'xwait') return false;
    const M = p.mind;
    if (!M || M.managed || M.scripted || M.react || M.role === 'student') return false;
    return true;
  },
  onCruise() { return Player.state === 'act' && typeof Marina !== 'undefined' && !!Marina.ride && !!Acts.cur && Acts.cur.def.name === 'The sunset cruise'; },
  // the one in front of you, close enough to talk to (on the cruise: whoever you're looking at, on deck)
  near() {
    const P = Player;
    if (this.date || this.talk || P.raised || Police.heatLevel > 1) return null;
    if (this.onCruise()) return this.nearOnDeck();
    if (P.vehicle || P.state !== 'foot' || Acts.cur) return null;
    let best = null, bd = 2.6 * 2.6;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    for (const p of Peds.list) {
      const dx = p.x - P.x, dz = p.z - P.z, dd = dx * dx + dz * dz;
      if (dd > bd || dx * fx + dz * fz < 0.25 * Math.sqrt(dd) || !this.eligible(p)) continue;
      bd = dd; best = p;
    }
    return best;
  },
  nearOnDeck() {
    const R = Marina.ride, cam = camera, f = _dv1.set(0, 0, -1).applyQuaternion(cam.quaternion);
    let best = null, bs = 0.5;
    for (const q of R.pax) {
      const p = q.p;
      if (q.sp.captain || p === (R.with && R.with.p) || !this.eligible(p)) continue;
      const dx = p.x - cam.position.x, dy = p.y + 1.1 - cam.position.y, dz = p.z - cam.position.z, d = Math.hypot(dx, dy, dz) || 1;
      const c = (dx * f.x + dy * f.y + dz * f.z) / d;
      if (c > bs) { bs = c; best = p; }
    }
    return best;
  },
  pidOf(p) { return p.housePid || (p.mind && p.mind.id) || ('p' + p.id); },
  known(p) { const id = this.pidOf(p); return this.people.find(c => c.pid === id) || null; },
  // a person's name and job stay theirs (made from who they are)
  who(p) {
    // (V64: the people who work at your house are who they are)
    if (p.houseW) return p.houseW;
    const L = p.look || {}, fem = !!L.fem, h = brainHash(this.pidOf(p) + ':' + (L.seed || 0));
    const names = fem ? DATE_NAMES.f : DATE_NAMES.m;
    return { name: names[h % names.length], job: DATE_JOBS[(h >>> 7) % DATE_JOBS.length], years: Math.round(24 + (L.age || 0) * 50), fem, h };
  },
  tasteOf(pid) { const R = mulberry32(brainHash(pid + ':taste')); return { flattery: R(), humor: R(), sincere: R(), money: R(), spark: R() }; },
  // ---------- prompts, keys and E ----------
  prompt(key) {
    const p = this.near();
    if (!p) return Loot.salPrompt(key) || Staff.prompt(key) || Household.prompt(key) || People.prompt(key);
    const c = this.known(p), fem = p.look.fem;
    HUD.hint('chatup', IS_TOUCH ? 'Tap the prompt to chat someone up: a compliment, a joke, ask their name. When the bar turns pink, ask for their number, then call them on your phone and ask them out.' : 'Press Y to chat someone up: a compliment, a joke, ask their name. When the bar turns pink, ask for their number, then call them on your phone (I) and ask them out.');
    const what = c ? 'Talk to ' + c.name : p.mingle === 'cruise' ? (fem ? 'Go over and talk to her' : 'Go over and talk to him') : fem ? 'Chat her up' : 'Chat him up';
    if (IS_TOUCH) return `Tap here: ${what.toLowerCase()}`;
    return `${key('Y')} ${what}`;
  },
  // the date's own E: going in, inviting them in, goodnight
  promptE(key) {
    const s = this.eSpot();
    return s ? `${key('E')} ${s.text}` : null;
  },
  interact() {
    const s = this.eSpot();
    // (a car right beside you: F gets you in it)
    if (!s || Vehicles.nearestEnterable(Player.x, Player.z, 2.2)) return false;
    s.fn();
    return true;
  },
  eSpot() {
    const D = this.date, P = Player;
    if (!D || P.vehicle || P.state !== 'foot' || this.talk || Acts.cur || !D.p || D.p.state !== 'date') return null;
    const c = D.c, pr = this.pron(c), dP = Math.hypot(D.p.x - P.x, D.p.z - P.z);
    if (D.ph === 'door' && D.her === 'door' && dP < 2.8) return { text: c.kind === 'friend' ? `Say bye to ${c.name}` : `Say goodnight to ${c.name}`, fn: () => this.goodnight() };
    if (D.ph !== 'with' || dP > 8) return null;
    if (D.dest === 'venue' && D.venue && d2(P.x, P.z, D.venue.x, D.venue.z) < 5.5 * 5.5) return { text: `Go in with ${pr.obj}: ${DATE_ACTS[D.act].name}`, fn: () => this.goIn() };
    // (not on the way out to the helicopter: that's what you're here for)
    if (typeof EST !== 'undefined' && D.dest !== 'fly' && c.kind !== 'friend' && d2(P.x, P.z, EST.front.x, EST.front.z) < 4 * 4) return { text: `Invite ${c.name} in`, fn: () => this.invite() };
    return null;
  },
  panelOpen() { return !!(this.talk || this.ph || this.rep); },
  key(code, e) {
    if (Game.state !== 'play' || HUD.shopOpen || Game.over) return false;
    // (1 to 9, and 0 for a tenth)
    const n = /^Digit[0-9]$/.test(code) ? (code === 'Digit0' ? 9 : +code.slice(5) - 1) : -1;
    if (e && e.repeat) return !!(this.talk || this.ph || this.rep) && (n >= 0 || code === 'Escape');
    if (this.talk) {
      if (n >= 0) { const o = this.talk.opts && this.talk.opts[n]; if (o && !this.talk.wait && !this.talk.done) o.fn(); Input.pressed.delete(code); return true; }
      if (code === 'Escape') { if (!this.talk.wait && !this.talk.done) this.talkEsc(); return true; }
      return false;
    }
    if (this.ph) {
      if (n >= 0) { const o = this.ph.opts && this.ph.opts[n]; if (o && !o.dis) o.fn(); Input.pressed.delete(code); return true; }
      if (code === 'Escape') { this.phBack(); return true; }
      if (code === 'KeyI') { if (this.ph.view === 'ring') this.decline(); else this.closePhone(); return true; }
      return false;
    }
    // (answering them in the car or on the walk)
    if (this.rep && n >= 0 && n < this.rep.opts.length) { this.reply(n); Input.pressed.delete(code); return true; }
    if (code === 'KeyI') { if (Acts.cur || Player.state === 'act') return false; if (this.ring) this.answer(); else this.openPhone(); return true; }
    if (code === 'KeyY') {
      // (V62: riding with your driver: let me out here)
      if (Staff.ride) { Staff.letOut(); return true; }
      // (V194: in a cab: let me out here)
      if (typeof Cabs !== 'undefined' && Cabs.ride) { Cabs.letOut(); return true; }
      const p = this.near();
      if (p) { this.startTalk(p); return true; }
      // (V60: Sal, who buys jewellery)
      const s = Loot.salNear();
      if (s) { Loot.talkSal(s); return true; }
      // (V62: your bodyguard)
      const sg = Staff.gNear();
      if (sg) { Staff.talk(sg); return true; }
      // (V64: the people who work at your house)
      const hh = Household.near();
      if (hh) { Household.talk(hh); return true; }
      // (V59: anyone else, for a chat)
      const q = People.near();
      if (q) { People.startChat(q); return true; }
    }
    return false;
  },
  // ============================================================
  // chatting someone up: a few lines back and forth. Get on well enough and you get their number (at your party,
  // or on the cruise, maybe more than that)
  // ============================================================
  // (V59: o.mode 'chat' for everyone else, 'meet' for someone who came up to you (People); o.opener: their first line;
  // o.bonus: a head start; o.named: they told you their name)
  startTalk(p, o = {}) {
    const P = Player, known = this.known(p), mode = o.mode || (p.mingle === 'cruise' ? 'cruise' : p.mingle === 'party' ? 'party' : 'street');
    const chat = mode === 'chat' || mode === 'meet';
    const W = known ? { name: known.name, job: this.jobOf(known), years: known.years, fem: known.fem, h: brainHash(known.pid + ':' + (known.look.seed || 0)) } : this.who(p);
    if (chat) People.who(p, W);
    // what they go for (the same each time you meet them), and how they feel about you to start with
    const taste = known && known.taste ? known.taste : this.tasteOf(this.pidOf(p));
    let rap = 16 + taste.spark * 22;
    rap += this.style().score;
    // (at your own party, or on the yacht: they know who you are, and what you've got)
    // (V64: not the people who work for you: being their employer is no head start)
    if (mode !== 'street' && mode !== 'staff') rap += 14;
    const M = p.mind;
    if (M) { rap += clamp(M.op || 0, -1, 1) * 25; if (M.knows && M.knows.sev > 0.3) rap -= 30; }
    if (Police.heatLevel > 0) rap -= 25;
    if (known) rap = Math.max(rap, 40 + known.rel * 0.4);
    if (chat) rap = People.rapport(p, known);
    rap += o.bonus || 0;
    // (a seated or busy one, who doesn't get up for you: sat on a bench, playing, living rough)
    const hold = !chat || !(p.state === 'sit' || p.state === 'busk' || p.state === 'camp');
    let view0 = null;
    if (mode === 'cruise') {
      // you go over to them on deck, and the view comes in close
      if (!Marina.joinPax(p)) return false;
      const st = Acts.cur.st;
      view0 = st.view; st.view = { dist: 3.3, ty: 1.45, side: 0.75 };
      CameraRig.yaw = Math.atan2(p.x - P.x, p.z - P.z) + Math.PI - 0.55;
      p.talkFace = true; p.faceT = 1e6;
    } else {
      const h = Math.atan2(p.x - P.x, p.z - P.z);
      const was = p.state;
      if (!Acts.start({ name: 'Talking', smooth: true, steps: [{ label: 'Talking', dur: 1e6, x: P.x, z: P.z, h, cam: h + Math.PI - 0.55, pitch: 0.1, noSkip: () => true, prompt: () => null, drive: (a) => { a.talk = !!(this.talk && this.talk.youT > 0); return 0; } }] })) return false;
      if (hold) { p.state = 'stand'; p.standH = Math.atan2(P.x - p.x, P.z - p.z); p.timer = 1e6; }
      p.faceT = 1e6;
      if (!hold) p.wasState = was;
    }
    this.talk = { mode, p, W, taste, rap, rap0: rap, n: 0, said: {}, line: '', you: '', youT: 0, herT: 0, wait: 0, done: 0, known, knowName: !!known || !!o.named, was: { state: p.state === 'stand' && hold ? (mode === 'party' ? 'party' : 'idle') : p.state, target: p.target }, number: false, view0, hold, enc: o.enc || null, menu: null, staff: o.staff || null };
    if (mode === 'party') this.talk.was.state = 'party';
    // (their day can wait: no new plans while you talk)
    if (M) M.next = Game.time + 1e6;
    const T = this.talk;
    this.say(o.opener || (chat ? People.opener(T) : known ? pick(DATE_TALK.known) : pick(mode !== 'street' ? DATE_TALK.openParty : rap > 45 ? DATE_TALK.openWarm : rap < 15 ? DATE_TALK.openCold : DATE_TALK.open)));
    this.openTalk();
    return true;
  },
  // how you come across: the clothes (and whether they're clean), a fresh cut, the car you're standing by
  style() {
    let score = 0;
    const why = [], H = Save.d.home || {};
    const o = H.outfit;
    if (o === 1 || o === 3 || (o === 'mine' && Player.look && Player.look.jacket)) { score += 8; why.push('dressed sharp'); }
    if (typeof Laundry !== 'undefined' && H.dirt !== undefined) { const r = Laundry.worn(); if (Laundry.smell(r) > 0.45) { score -= 14; why.push('you could use a shower'); } else if (Math.max(r.grime, r.stains) > 0.5) { score -= 8; why.push('the stains'); } }
    if (H.lastCut && (Save.d.day || 0) - (H.lastCut.day || 0) <= 2) { score += 6; why.push('a fresh cut'); }
    const lc = Player.vehicle || Brain.lastCar, near = lc && !lc.removed && !lc.dead && d2(lc.x, lc.z, Player.x, Player.z) < 14 * 14 ? lc : null;
    const wow = near ? (CAR_WOW[near.type] || 0) : 0;
    if (wow > 0) { score += wow * 14; why.push('the car'); }
    // (V60: the jewellery you have on)
    const bl = typeof Money !== 'undefined' && Money.bling ? Money.bling() : 0;
    if (bl >= 2000) { score += bl >= 40000 ? 12 : bl >= 10000 ? 8 : 4; why.push(bl >= 40000 ? 'the ice' : 'your jewellery'); }
    return { score, why, car: near && wow > 0 ? near : null };
  },
  ownsYacht() { const M = Save.d.marina; return !!(M && M.boats && M.boats.some(b => b.type === 'b_yacht')); },
  // a line from you (shown, and spoken by the body), then theirs a moment later
  you(line, then) {
    const T = this.talk;
    T.you = line; T.youT = Math.min(2.2, 0.6 + line.length * 0.03); T.wait = 1.0; T.then = then; T.line = '';
    this.renderTalk();
  },
  say(line) {
    const T = this.talk;
    if (!T) return;
    T.line = line; T.herT = Math.min(3, 0.8 + line.length * 0.035);
    const p = T.p;
    if (p && !p.removed) { p.anim.talk = true; Brain.bark(p, line, 3.4, 'calm'); }
    this.renderTalk();
  },
  aboutSeq(T) { return T.known ? ['work', 'from', 'fun'] : ['name', 'work', 'from', 'fun']; },
  aboutText(T) {
    const seq = this.aboutSeq(T), k = T.said.aboutK || 0, f = T.W.fem;
    if (k >= seq.length) return `Ask more about ${f ? 'her' : 'him'}`;
    return { name: `Ask ${f ? 'her' : 'his'} name`, work: `Ask what ${f ? 'she' : 'he'} does`, from: `Ask where ${f ? 'she\'s' : 'he\'s'} from`, fun: `Ask what ${f ? 'she' : 'he'} does for fun` }[seq[k]];
  },
  talkOptions() {
    const T = this.talk;
    // (a list within the talk: directions, money, being rude; ← Back or Esc goes back)
    if (T.menu) return T.menu.opts().concat([{ text: '← Back', fn: () => People.back(T) }]);
    if (T.mode === 'night') return this.nightOptions();
    if (T.mode === 'chat' || T.mode === 'meet') return People.options(T);
    // (V64: the people who work at your house)
    if (T.mode === 'staff') return Household.talkOptions(T);
    const W = T.W, pr = W.fem ? 'her' : 'him', pos = W.fem ? 'her' : 'his', o = [];
    o.push({ text: `Compliment ${pr}`, fn: () => this.tCompliment() });
    o.push({ text: 'Make a joke', fn: () => this.tJoke() });
    o.push({ text: this.aboutText(T), fn: () => this.tAbout() });
    o.push({ text: `Tell ${pr} about yourself`, fn: () => this.tYou() });
    o.push({ text: 'Flirt', fn: () => this.tFlirt() });
    o.push({ text: `Tell ${pr} you're rich`, fn: () => this.tRich() });
    if (T.mode !== 'street') o.push({ text: T.mode === 'cruise' ? `Get ${pr} a glass of champagne` : `Get ${pr} a drink`, fn: () => this.tDrink() });
    if (!T.known) o.push({ text: `Ask for ${pos} number`, fn: () => this.tNumber() });
    else if (T.mode === 'party' && !T.said.invite) o.push({ text: 'Want to see the rest of the house?', fn: () => this.tInvite() });
    else if (T.mode === 'cruise' && !T.said.invite) o.push({ text: 'Come back to my place after?', fn: () => this.tInvite() });
    // (at your party, with the helicopter out on the pad)
    if (T.known && T.mode === 'party' && !T.said.heli && this.ownsHeli()) o.push({ text: 'Want to go up in my helicopter?', fn: () => this.tHeli() });
    // (V60: someone you know: a piece of jewellery)
    if (Loot.canGift(T) && o.length < 9) o.push({ text: `Give ${pr} something ▸`, fn: () => Loot.giftMenu(T) });
    // (V59: on the street, the everyday things too)
    if (T.mode === 'street') o.push({ text: 'More ▸', fn: () => People.menu(T, 'more') });
    o.push({ text: T.known ? 'Say bye' : 'Walk away', fn: () => this.endTalk() });
    return o;
  },
  tCompliment() {
    const T = this.talk, k = T.said.compliment || 0;
    T.said.compliment = k + 1;
    this.you(pick(DATE_YOU.compliment), () => {
      if (k >= 2) { T.rap -= 7; this.say(pick(DATE_TALK.complimentAgain)); }
      else if (Math.random() < 0.35 + T.taste.flattery * 0.6) { T.rap += 9 + T.taste.flattery * 10 - k * 5; this.say(pick(DATE_TALK.complimentGood)); }
      else { T.rap -= 3; this.say(pick(DATE_TALK.complimentBad)); }
      this.next();
    });
  },
  tJoke() {
    const T = this.talk, k = T.said.joke || 0;
    T.said.joke = k + 1;
    this.you(pick(DATE_YOU.joke), () => {
      if (Math.random() < 0.3 + T.taste.humor * 0.6 - k * 0.12) { T.rap += 10 + T.taste.humor * 10 - k * 3; this.say(pick(DATE_TALK.jokeGood)); }
      else { T.rap -= 6; this.say(pick(DATE_TALK.jokeBad)); }
      this.next();
    });
  },
  // getting to know them: their name, what they do, where they're from, what they love doing
  tAbout() {
    const T = this.talk, W = T.W, seq = this.aboutSeq(T), k = T.said.aboutK || 0, asked = seq[Math.min(k, seq.length - 1)];
    T.said.aboutK = k + 1;
    this.you(k >= seq.length ? 'Tell me more about you.' : pick(DATE_YOU[asked]), () => {
      if (k >= seq.length) { T.rap -= 4; this.say(pick(DATE_TALK.again)); this.next(); return; }
      T.rap += 4 + T.taste.sincere * 9;
      if (asked === 'name') T.knowName = true;
      const j = W.job.job, hh = W.h || 0;
      const line = asked === 'from' ? pick(DATE_TALK.from).replace('{p}', DATE_FROM[(hh >>> 11) % DATE_FROM.length])
        : asked === 'fun' ? W.funLine || pick(DATE_TALK.fun).replace('{f}', DATE_FUN[(hh >>> 15) % DATE_FUN.length])
        : asked === 'work' && W.workLine ? W.workLine
        : pick(DATE_TALK[asked]).replace('{n}', W.name).replace('{j}', j).replace('{J}', j[0].toUpperCase() + j.slice(1));
      this.say(line);
      this.next();
    });
  },
  // about you: what you do, where you've been, the boat
  tYou() {
    const T = this.talk, k = T.said.you || 0;
    T.said.you = k + 1;
    const L = DATE_YOU.self.slice();
    if (Save.d.marina && Save.d.marina.boats && Save.d.marina.boats.length) L[2] = 'I keep a boat down at the marina. You should come out on it.';
    this.you(L[Math.min(k, L.length - 1)], () => {
      if (k < L.length && Math.random() < 0.4 + T.taste.sincere * 0.5) { T.rap += 6 + T.taste.sincere * 8; this.say(pick(DATE_TALK.selfGood)); }
      else { T.rap -= k >= L.length ? 7 : 3; this.say(pick(DATE_TALK.selfBad)); }
      this.next();
    });
  },
  // a bit of nerve: it lands when it's going well already (and with someone who likes that)
  tFlirt() {
    const T = this.talk, k = T.said.flirt || 0;
    T.said.flirt = k + 1;
    this.you(pick(DATE_YOU.flirt), () => {
      const odds = clamp((T.rap - 25) / 50, 0, 1) * 0.75 + T.taste.spark * 0.25 - k * 0.15;
      if (Math.random() < odds) { T.rap += 12 + T.taste.spark * 8; this.say(pick(DATE_TALK.flirtGood)); }
      else { T.rap -= 8; this.say(pick(DATE_TALK.flirtBad)); }
      this.next();
    });
  },
  // money talks: most people like hearing it (at your own party, or on the yacht, everyone does)
  tRich() {
    const T = this.talk, k = T.said.rich || 0, sw = this.style();
    T.said.rich = k + 1;
    const L = DATE_YOU.rich.slice();
    if (this.ownsYacht()) L.push('I\'ve got a yacht down at the marina. Two decks. You should see her.');
    this.you(sw.car && k === 0 && Math.random() < 0.5 ? pick(DATE_YOU.bragCar) : pick(L), () => {
      const rich = Money.total() > 50000;
      if (k >= 2) { T.rap -= 4; this.say(pick(DATE_TALK.richAgain)); }
      else if (!rich) { T.rap -= 6; this.say(pick(DATE_TALK.richBad)); }
      else if (T.mode !== 'street') { T.rap += (k ? 6 : 20) + T.taste.money * 10; this.say(pick(k ? DATE_TALK.richGood : DATE_TALK.richSure)); }
      else if (Math.random() < 0.55 + T.taste.money * 0.4) { T.rap += (k ? 5 : 16) + T.taste.money * 14; this.say(pick(DATE_TALK.richGood)); }
      else { T.rap -= 4; this.say(pick(DATE_TALK.richBad)); }
      this.next();
    });
  },
  tDrink() {
    const T = this.talk, k = T.said.drink || 0;
    T.said.drink = k + 1;
    this.you(T.mode === 'cruise' ? pick(DATE_YOU.champagne) : pick(DATE_YOU.drink), () => {
      if (k === 0) { T.rap += 9; this.say(pick(T.mode === 'cruise' ? DATE_TALK.champagne : DATE_TALK.drinkYes)); }
      else if (k === 1) { T.rap += 3; this.say('Okay, one more.'); }
      else { T.rap -= 3; this.say(pick(DATE_TALK.drinkAgain)); }
      this.next();
    });
  },
  tNumber() {
    const T = this.talk;
    this.you(pick(DATE_YOU.number), () => {
      if (T.rap >= 55) {
        T.number = true;
        this.say(pick(DATE_TALK.numberYes));
        const c = this.addContact(T.p, T.W, T.rap, T.taste);
        T.known = c; T.knowName = true;
        HUD.toast(`${c.name} gave you ${c.fem ? 'her' : 'his'} number. Press I for your phone.`, 'love');
        Audio.pickup();
        // (on the street that's the end of it; at a party there's more night ahead)
        if (T.mode === 'street') T.done = 2.4;
      } else {
        T.rap -= 8;
        T.said.asked = (T.said.asked || 0) + 1;
        this.say(pick(DATE_TALK.numberNo));
        if (T.said.asked >= 2) T.done = 2.2;
      }
      this.renderTalk();
    });
  },
  // at your party: upstairs; on the cruise: home with you when she docks
  tInvite() {
    const T = this.talk, cruise = T.mode === 'cruise';
    T.said.invite = true;
    this.you(pick(cruise ? DATE_YOU.after : DATE_YOU.upstairs), () => {
      if (T.rap >= 72) {
        this.say(pick(cruise ? DATE_TALK.afterYes : DATE_TALK.inviteYes));
        T.done = 2.0;
        T.after = cruise ? () => this.afterCruise(T) : () => this.partyNight(T);
      } else { T.rap -= 5; this.say(pick(cruise ? DATE_TALK.afterNo : DATE_TALK.inviteNo)); this.next(); }
      this.renderTalk();
    });
  },
  // (V58) up in the helicopter: easier to say yes to than upstairs
  tHeli() {
    const T = this.talk;
    T.said.heli = true;
    this.you(pick(DATE_YOU.heli), () => {
      if (T.rap >= 58) { this.say(pick(DATE_TALK.heliYes)); T.done = 2.0; T.after = () => this.partyFlight(T); }
      else { T.rap -= 4; this.say(pick(DATE_TALK.heliNo)); this.next(); }
      this.renderTalk();
    });
  },
  // after each answer: run out of patience (or of things to say) and they go
  next() {
    const T = this.talk;
    T.n++;
    const chat = T.mode === 'chat' || T.mode === 'meet';
    const most = T.mode === 'street' ? 9 : chat ? 12 : 14;
    if (T.rap < 0 || T.n >= most) { T.done = 2.4; Game.later(1.1, () => { if (this.talk === T) this.say(pick(chat ? PEOPLE_LINES.busy : DATE_TALK.busy)); }); }
    this.renderTalk();
  },
  talkEsc() {
    const T = this.talk;
    if (T.menu) { People.back(T); return; }
    if (T.mode !== 'night') this.endTalk();
    else this.nightGoodnight();
  },
  endTalk() {
    const T = this.talk;
    if (!T) return;
    this.talk = null;
    this.closeTalk();
    if (Acts.cur && (Acts.cur.def.name === 'Talking' || Acts.cur.def.name === 'Goodnight')) Acts.finish(true);
    if (T.mode === 'night') return;
    const p = T.p, chat = T.mode === 'chat' || T.mode === 'meet';
    if (T.mode === 'cruise') { if (Acts.cur && Acts.cur.st && T.view0) Acts.cur.st.view = T.view0; if (p) { p.talkFace = false; p.faceT = 0; p.anim.talk = false; } }
    if (!p.removed && !p.dead && !p.rag) {
      p.faceT = 1.2; p.anim.talk = false;
      if (!T.number && !T.done) Brain.bark(p, pick(chat ? PEOPLE_LINES.bye : DATE_TALK.bye), 2, 'calm');
      // back to whatever they were doing
      if (p.state === 'stand' && T.hold !== false) {
        if (T.was.state === 'party') p.state = 'party';
        else if (T.was.state === 'goto' && T.was.target) { p.state = 'goto'; p.target = T.was.target; }
        else { p.state = 'idle'; p.timer = 0.8; }
      }
      if (T.hold === false) p.faceT = 0;
      // (how it went stays with them: a friendly chat, a robbery)
      if (p.mind) { p.mind.op = clamp((p.mind.op || 0) + (chat ? (T.rap - T.rap0) / 200 : (T.rap - 30) / 300), -1, 1); p.mind.next = Game.time + 1.5; }
    }
    if (chat) People.after(T);
  },
  // (V59: kind 'friend' for a friend's number: no romance, just hanging out)
  addContact(p, W, rap, taste, kind) {
    const S = this.S, pid = this.pidOf(p);
    let c = S.people.find(q => q.pid === pid && !q.gone);
    if (c) return c;
    // where they live: a house not far from where you met (or the nearest one anywhere)
    let home = null, bd = Infinity;
    for (const hs of CityLife.houses || []) {
      const w = this.walkOut(hs);
      if (!w) continue;
      const d = d2(w.x, w.z, p.x, p.z), sc = Math.max(d, 140 * 140) * (0.5 + Math.random());
      if (sc < bd) { bd = sc; home = w; }
    }
    if (!home) home = { x: p.x, z: p.z, ox: p.x, oz: p.z, cx: p.x, cz: p.z, h: p.h };
    const look = JSON.parse(JSON.stringify(p.look));
    const R = mulberry32(brainHash(pid + ':likes')), likes = {};
    for (const k of DATE_LIKES) likes[k] = +(0.6 + R() * 0.8).toFixed(2);
    likes.fly = this.flyLike(pid);
    const now = this.clock();
    c = { id: S.nextId++, pid, taste: taste || this.tasteOf(pid), name: W.name, years: W.years, fem: W.fem, job: W.job.id, look, home, rel: clamp(22 + (rap - 55) / 3, 18, 34) | 0, stage: 'met', met: now, lastDate: -99, lastCall: now, dates: 0, nights: 0, kisses: 0, likes, thrill: +R().toFixed(2), texted: -1, declined: 0 };
    if (kind === 'friend') { c.kind = 'friend'; c.stage = 'friend'; S.friends = (S.friends || 0) + 1; }
    else S.met = (S.met || 0) + 1;
    S.people.push(c);
    Save.write();
    return c;
  },
  // a house's front door, the step outside it, and where the path from it meets the sidewalk at the curb (null when
  // something's in the way: a planter by the door, a tree in line with the path)
  walkOut(hs) {
    if (hs._walk !== undefined) return hs._walk;
    const f = hs.front, x = hs.front > 0 ? hs.x0 + hs.doorU : hs.x1 - hs.doorU, z0 = hs.front > 0 ? hs.z1 : hs.z0;
    let w = null;
    for (let k = 0.6; k < 18; k += 0.25) {
      if (onRoad(x, z0 + f * k)) { if (k > 4) w = { x, z: z0 + f * 0.45, ox: x, oz: z0 + f * 2.2, cx: x, cz: z0 + f * (k - 1.3), h: f > 0 ? 0 : Math.PI }; break; }
      if (!pointFree(x, z0 + f * k, 0.34)) break;
    }
    return (hs._walk = w);
  },
  // ---------- the talk panel (on the street, and at the door at the end of the night) ----------
  openTalk() {
    Input.releasePointer();
    $('talk').hidden = false;
    this.renderTalk();
  },
  closeTalk() {
    $('talk').hidden = true;
    if (!this.ph) Input.focusGame();
    // (news that waited for the talk to end)
    if (this.news) { const [a, b] = this.news; this.news = null; Game.later(0.6, () => HUD.big(a, b, 'good')); }
  },
  avatar(el, look, name) {
    const L = look || {};
    el.textContent = (name || '?')[0];
    el.style.background = `linear-gradient(140deg, ${L.shirt || '#6a4a8a'}, ${L.hair || '#2a1a12'})`;
  },
  renderTalk() {
    const T = this.talk;
    if (!T) return;
    const W = T.W;
    this.avatar($('tkAv'), T.p ? T.p.look : T.c && T.c.look, T.knowName ? W.name : '?');
    $('tkName').textContent = T.knowName ? W.name : (W.fem ? 'Her' : 'Him');
    $('tkInfo').textContent = T.knowName ? `${W.years} · ${W.job.job}` : `About ${Math.round(W.years / 5) * 5}`;
    // how it's going, as a bar (a feeling, not a number)
    const chat = T.mode === 'chat' || T.mode === 'meet';
    const k = T.mode !== 'night' ? clamp(T.rap / 70, 0, 1) : clamp((this.date ? this.date.mood : 50) / 100, 0, 1);
    const bar = $('tkMood');
    bar.style.width = (k * 100).toFixed(0) + '%';
    // (an everyday chat warms up green, not pink)
    // (nor with the staff who keep work and life apart)
    const plain = chat || (T.mode === 'staff' && !(T.staff && T.staff.open));
    bar.className = k > 0.78 ? (plain ? 'warm' : 'hot') : k < 0.25 ? 'cold' : plain ? 'chat' : '';
    $('tkYou').textContent = T.you || '';
    $('tkYou').hidden = !T.you;
    $('tkLine').textContent = T.line ? `“${T.line}”` : '…';
    $('tkFoot').textContent = T.menu ? 'Esc to go back' : T.number && (T.mode === 'street' || chat) ? 'Saved to your phone: press I' : T.mode !== 'night' ? (T.known ? 'Esc to say bye' : 'Esc to walk away') : 'Esc to say goodnight';
    const box = $('tkOpts');
    box.innerHTML = '';
    T.opts = T.done ? [] : this.talkOptions();
    T.opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'tkOpt';
      b.disabled = !!T.wait || !!o.dis;
      b.innerHTML = `<span class="key">${(i + 1) % 10}</span><span></span>`;
      b.lastChild.textContent = o.text;
      b.onclick = () => { if (this.talk === T && !T.wait && !T.done && !o.dis) o.fn(); };
      box.appendChild(b);
    });
  },
  updateTalk(dt) {
    const T = this.talk;
    if (!T) return;
    if (T.youT > 0) T.youT -= dt;
    if (T.herT > 0) { T.herT -= dt; if (T.herT <= 0 && T.p && !T.p.removed) T.p.anim.talk = false; }
    if (T.wait > 0) { T.wait -= dt; if (T.wait <= 0) { T.wait = 0; const f = T.then; T.then = null; if (f) f(); else this.renderTalk(); } }
    if (!this.talk) return;
    if (T.done > 0) { T.done -= dt; if (T.done <= 0) { const f = T.after; this.endTalk(); if (f) f(); return; } }
    // pulled out of it: knocked over, a fight, the police, they got scared (anything milder, like their plans for
    // the evening, waits: they stay and talk)
    const p = T.p;
    const held = T.hold !== false && (T.mode === 'street' || T.mode === 'party' || T.mode === 'chat' || T.mode === 'meet');
    if (p && !p.removed && !p.dead && !p.rag && held && p.state !== 'stand' && !/^(flee|cower|handsup|fight|call|fly|down|getup|leavecar)$/.test(p.state)) {
      this.held = p.state; p.state = 'stand'; p.standH = Math.atan2(Player.x - p.x, Player.z - p.z); p.faceT = 1e6; p.timer = 1e6; if (p.mind) p.mind.react = null;
    }
    // (sat down or busy: they stay as they are, unless something gets them up)
    const moved = T.hold === false && p && p.state !== T.was.state;
    if (Player.state !== 'act' || Game.over || (T.mode === 'cruise' && !this.onCruise()) || (p && (p.removed || p.dead || p.rag || moved || (held && p.state !== 'stand')))) {
      this.cut = { pl: Player.state, st: p && p.state, rag: p && p.rag, t: Game.time };
      this.talk = null; this.closeTalk();
      if (p && p.mind) p.mind.next = Game.time + 1;
      if (T.mode === 'chat' || T.mode === 'meet') People.after(T);
      if (Acts.cur && (Acts.cur.def.name === 'Talking' || Acts.cur.def.name === 'Goodnight')) Acts.abort();
    }
  },
  // ============================================================
  // the phone
  // ============================================================
  openPhone(view) {
    if (Acts.cur || Player.state === 'act') return;
    this.ph = { view: view || 'list', c: null, t: 0, msgs: [] };
    Input.releasePointer();
    $('phone').hidden = false;
    Audio.ui && Audio.ui();
    this.renderPhone();
  },
  closePhone() { this.ph = null; $('phone').hidden = true; if (!this.talk) Input.focusGame(); },
  phBack() {
    const P = this.ph;
    if (!P) return;
    if (P.view === 'ring') { this.decline(); return; }
    if (P.busy) return;
    if ((P.view === 'acts' || P.view === 'msg' || P.view === 'call') && P.c && !P.direct && !P.c.gone) { P.view = 'contact'; this.renderPhone(); return; }
    if (P.view === 'stocks' && P.tk) { P.tk = null; this.renderPhone(); return; }
    if ((P.view === 'contact' || P.view === 'msg' || P.view === 'staff' || P.view === 'duo' || P.view === 'feed' || P.view === 'plan' || P.view === 'biz' || P.view === 'coop' || P.view === 'stocks') && !P.direct) { P.view = 'list'; P.c = null; this.renderPhone(); return; }
    this.closePhone();
  },
  hearts(c) { const n = Math.round(clamp(c.rel, 0, 100) / 20), f = c.kind === 'friend'; return (f ? '★' : '♥').repeat(n) + (f ? '☆' : '♡').repeat(5 - n); },
  ago(h) { const d = this.clock() - h; return d < 1 ? 'just now' : d < 24 ? `${Math.floor(d)} h ago` : `${Math.floor(d / 24)} d ago`; },
  hhmm(h) { h = ((h % 24) + 24) % 24; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60 + 1e-6)).padStart(2, '0')}`; },
  renderPhone() {
    const P = this.ph;
    if (!P) return;
    const sc = $('phScreen');
    $('phClock').textContent = this.hhmm(Time.hour);
    sc.innerHTML = '';
    const add = (cls, text, parent = sc) => { const d = document.createElement('div'); d.className = cls; if (text !== undefined) d.textContent = text; parent.appendChild(d); return d; };
    P.opts = [];
    const opt = (o, sub) => {
      const i = P.opts.length;
      P.opts.push(o);
      const b = document.createElement('button');
      b.className = 'phRow phBtn';
      b.disabled = !!o.dis;
      b.innerHTML = `<span class="key">${(i + 1) % 10}</span><span class="phTx"><span class="phNm"></span><span class="phDs"></span></span>`;
      b.querySelector('.phNm').textContent = o.text;
      b.querySelector('.phDs').textContent = sub || '';
      b.onclick = () => { if (!o.dis) o.fn(); };
      sc.appendChild(b);
    };
    const c = P.c;
    if (P.view === 'list') {
      add('phH', 'Contacts');
      const L = this.people.filter(q => q.stage !== 'ex').sort((a, b) => (b.stage === 'partner') - (a.stage === 'partner') || b.rel - a.rel);
      if (!L.length) add('phEmpty', 'No numbers yet. Walk up to someone on their own and press Y: chat them up and ask for their number, or just talk, get on well and swap numbers as friends.');
      L.slice(0, this.date ? 3 : 4).forEach((q) => {
        const i = P.opts.length;
        P.opts.push({ text: q.name, fn: () => { P.c = q; P.view = 'contact'; this.renderPhone(); } });
        const b = document.createElement('button');
        b.className = 'phRow';
        b.innerHTML = `<span class="key">${i + 1}</span><span class="phAv"></span><span class="phTx"><span class="phNm"></span><span class="phDs"></span><span class="phHearts"></span></span>`;
        this.avatar(b.querySelector('.phAv'), q.look, q.name);
        b.querySelector('.phNm').textContent = q.name + (q.stage === 'partner' ? ' ♥' : '');
        b.querySelector('.phDs').textContent = `${DATE_STAGE[q.stage]} · ${this.jobOf(q).job}`;
        b.querySelector('.phHearts').textContent = this.hearts(q);
        b.onclick = () => P.opts[i].fn();
        sc.appendChild(b);
      });
      // (V126: your partner)
      Duo.phoneRow(this, P, opt);
      // (V127: the feed)
      Feed.phoneRow(this, P, opt);
      // (V131: planning a job)
      JobPlan.phoneRow(this, P, opt);
      // (V62: people you hire)
      Staff.phoneRow(this, P, opt);
      // (V194: a cab)
      Cabs.phoneRow(this, P, opt);
      // (V202: driving for Hopp)
      Hopp.phoneRow(this, P, opt);
      // (V204: repo work)
      Repo.phoneRow(this, P, opt);
      Paps.phoneRow(this, P, opt);
      // (V214: betting on the football)
      Sportsbook.phoneRow(this, P, opt);
      // (V221: driving a bus for Bay Transit)
      Transit.phoneRow(this, P, opt);
      // (businesses you own, or could)
      Biz.phoneRow(this, P, opt);
      // (V164: the stock market)
      Stocks.phoneRow(this, P, opt);
      // (friends playing in the city with you, V67)
      Coop.phoneRow(this, P, opt);
      if (this.date) opt({ text: `Call off the date with ${this.date.c.name}`, fn: () => { this.endDate('cancel'); this.closePhone(); } }, 'They won\'t like it');
    } else if (P.view === 'contact' && c) {
      const top = add('phCard');
      this.avatar(add('phAv phAvL', undefined, top), c.look, c.name);
      add('phNm', `${c.name}, ${c.years}`, top);
      const J = this.jobOf(c);
      add('phDs', J.job[0].toUpperCase() + J.job.slice(1), top);
      add('phHearts', `${this.hearts(c)}  ${DATE_STAGE[c.stage]}`, top);
      if (J.perk) add('phPerk', c.stage === 'partner' || c.stage === 'close' ? `Perk: ${J.perkText}` : `${c.kind === 'friend' ? 'Close friends' : 'Together'}: ${J.perkText.toLowerCase()}`, top);
      add('phDs', c.kind === 'friend' ? `${c.dates} night${c.dates === 1 ? '' : 's'} out` : `${c.dates} date${c.dates === 1 ? '' : 's'}${c.nights ? ` · ${c.nights} night${c.nights === 1 ? '' : 's'} together` : ''}`, top);
      const onDate = this.date && this.date.c === c;
      opt({ text: onDate ? 'You\'re out together now' : c.kind === 'friend' ? 'Call and hang out' : 'Call and ask out', fn: () => { P.view = 'acts'; this.renderPhone(); }, dis: !!this.date || c.stage === 'ex' }, this.date && !onDate ? `You're out with ${this.date.c.name}` : c.stage === 'ex' ? 'It\'s over' : '');
      const today = Save.d.day || 0;
      opt({ text: 'Send a text', fn: () => this.text(c), dis: c.texted === today || c.stage === 'ex' }, c.texted === today ? 'You texted today' : 'Say hi');
      opt({ text: c.stage === 'partner' || c.stage === 'dating' ? 'Break up' : 'Delete the number', fn: () => this.breakUp(c), dis: onDate });
      opt({ text: 'Back', fn: () => this.phBack() });
    } else if (P.view === 'acts' && c) {
      add('phH', `Ask ${c.name} to...`);
      // (what's on now first; the helicopter ride only with a helicopter of your own)
      const ids = DATE_ORDER.filter(id => !DATE_ACTS[id].heli || this.ownsHeli());
      for (const id of ids.filter(id => this.actOpen(id)).concat(ids.filter(id => !this.actOpen(id)))) {
        const A = DATE_ACTS[id], on = this.actOpen(id);
        opt({ text: A.name, fn: () => this.call(c, id), dis: !on }, on ? (c.tried && c.tried[id] && c.likes[id] > 1.15 ? `${this.pron(c).Sub} loves this` : '') : `Not now: ${this.hours(A)}`);
        if (P.opts.length >= 10) break;
      }
    } else if (P.view === 'call' && c) {
      const top = add('phCard');
      this.avatar(add('phAv phAvL', undefined, top), c.look, c.name);
      add('phNm', c.name, top);
      add('phDs', P.busy ? 'Calling…' : 'On the phone', top);
      for (const m of P.msgs) add('phMsg' + (m.me ? ' me' : ''), m.text);
      if (!P.busy) for (const o of P.after || []) opt(o);
    } else if (P.view === 'plan') {
      JobPlan.phoneView(this, P, add, opt);
    } else if (P.view === 'feed') {
      Feed.phoneView(this, P, add, opt);
    } else if (P.view === 'duo') {
      Duo.phoneView(this, P, add, opt);
    } else if (P.view === 'staff') {
      Staff.phoneView(this, P, add, opt);
    } else if (P.view === 'biz') {
      Biz.phoneView(this, P, add, opt);
    } else if (P.view === 'coop') {
      Coop.phoneView(this, P, add, opt);
    } else if (P.view === 'stocks') {
      Stocks.phoneView(this, P, add, opt);
    } else if (P.view === 'msg') {
      add('phH', c ? c.name : 'Messages');
      for (const m of P.msgs) add('phMsg' + (m.me ? ' me' : ''), m.text);
      if (!P.busy) opt({ text: 'Back', fn: () => this.phBack() });
    } else if (P.view === 'ring' && this.ring) {
      const R = this.ring, top = add('phCard phRing');
      this.avatar(add('phAv phAvL', undefined, top), R.c.look, R.c.name);
      add('phNm', R.c.name, top);
      add('phDs', 'Calling…', top);
      opt({ text: 'Answer', fn: () => this.answer() });
      opt({ text: 'Decline', fn: () => this.decline() });
    }
  },
  hours(A) { return `${this.hhmm(A.from)}–${this.hhmm(A.to)}`; },
  // is it on now? (a place with its hours; for a kind of business, any one of them open)
  actOpen(id, hour = Time.hour) {
    const A = DATE_ACTS[id];
    const inHours = (hour >= A.from && hour < A.to) || (A.to > 24 && hour < A.to - 24);
    if (!inHours || (A.heli && !this.ownsHeli())) return false;
    if (A.kinds) return Shops.list.some(s => A.kinds.includes(s.kind) && DATE_PLACES[s.name] && Shops.open(s, hour));
    return true;
  },
  // ---------- calling to ask someone out ----------
  call(c, act) {
    const P = this.ph;
    P.view = 'call'; P.busy = true; P.msgs = []; P.after = null;
    this.renderPhone();
    const A = DATE_ACTS[act];
    Game.later(1.4, () => {
      if (this.ph !== P) return;
      P.msgs.push({ me: true, text: `Hey ${c.name}, it's me. Want to ${A.ask}?` });
      this.renderPhone();
      Game.later(1.3, () => {
        if (this.ph !== P) return;
        const r = this.answerAsk(c, act);
        P.msgs.push({ text: r.line });
        P.busy = false;
        if (r.yes) { P.after = [{ text: 'See you soon', fn: () => this.closePhone() }]; this.start(c, act); }
        else P.after = [{ text: 'Okay. Bye', fn: () => { P.view = 'contact'; this.renderPhone(); } }];
        this.renderPhone();
      });
    });
  },
  answerAsk(c, act) {
    const h = Time.hour, now = this.clock();
    if (this.date) return { line: 'Aren\'t you out with someone right now?' };
    if (Missions.job || (Missions.active && !Missions.active.def.auto)) return { line: 'Sounds like you\'re busy. Call me when you\'re free.' };
    if (h >= 1.5 && h < 7.5) return { line: 'It\'s the middle of the night! Call me tomorrow.' };
    if (!this.actOpen(act)) return { line: 'Isn\'t that closed right now?' };
    if (now - c.lastDate < 5) return { line: 'We just saw each other! Give me a day.' };
    const heliYes = ['A helicopter? Are you serious? Yes! Come get me.', 'Shut up. Yes! Pick me up?', 'Okay, now I\'m impressed. Come get me.'];
    if (c.stage === 'partner') return Math.random() < 0.92 ? { yes: true, line: pick(act === 'fly' ? heliYes : ['Yes! Come get me.', 'I was hoping you\'d call. Pick me up?', 'Always. Come get me.']) } : { line: 'Not tonight, I\'m exhausted. Tomorrow?' };
    if (Math.random() < 0.1) return { line: pick(['I\'m working tonight. Try me tomorrow?', 'I already have plans tonight. Another time?']) };
    const yes = clamp(0.25 + c.rel / 90 + ((c.likes[act] || 1) - 1) * 0.6 - c.declined * 0.08, 0.1, 0.96);
    if (Math.random() < yes) { c.declined = 0; return { yes: true, line: pick(act === 'fly' ? heliYes : ['Sure! Pick me up at my place?', 'I\'d love to. Come get me.', 'Okay, you\'re on. I\'ll be ready.']) }; }
    c.declined++;
    c.rel = Math.max(0, c.rel - 1);
    return { line: pick([act === 'dancing' ? 'Dancing? Ha, no. Not me.' : act === 'fly' ? 'Ha, no. Me and heights don\'t get along.' : 'Hmm, I don\'t really feel like that.', 'Not tonight. Maybe another time.', 'I\'ll pass. Sorry.']) };
  },
  text(c) {
    const P = this.ph, today = Save.d.day || 0;
    c.texted = today;
    P.view = 'msg'; P.busy = true;
    const fr = c.kind === 'friend';
    P.msgs = [{ me: true, text: pick(fr ? ['Hey, what\'s up?', 'You around this week?', 'Saw something that reminded me of you. Ha.'] : ['Hey you. Thinking about you.', 'How was your day?', 'Hi! Free this week?', 'Just saw something that made me think of you.']) }];
    this.renderPhone();
    Game.later(2.2, () => {
      if (this.ph !== P) return;
      const warm = c.rel > 55;
      P.msgs.push({ text: fr ? pick(['All good! You?', 'Ha. Busy week. Soon?', 'Hey! Yeah, let\'s hang out.']) : warm ? pick(['Hey you ♥ Miss you.', 'Ha, you\'re sweet. Call me later?', 'Better now. Thanks.']) : pick(['Hey! All good here.', 'Hi :) Busy day.', 'Ha, hi.']) });
      c.rel = Math.min(100, c.rel + (c.rel < 70 ? 3 : 1));
      c.lastCall = this.clock();
      P.busy = false;
      this.renderPhone();
      Save.write();
    });
  },
  breakUp(c) {
    const P = this.ph;
    P.view = 'msg'; P.busy = false;
    if (c.stage === 'partner' || c.stage === 'dating') {
      c.stage = 'ex'; c.rel = Math.min(c.rel, 15);
      P.msgs = [{ me: true, text: 'I don\'t think we should see each other anymore.' }, { text: pick(['Wow. Okay. Goodbye then.', 'Fine. Lose my number.', 'Seriously? Over the phone?']) }];
    } else { c.gone = true; P.msgs = [{ me: true, text: `(You deleted ${c.name}'s number)` }]; }
    this.renderPhone();
    Save.write();
  },
  // ---------- they call you ----------
  ringFrom(c, kind, extra) {
    this.ring = { c, kind, t: 14, extra, beep: 0 };
    HUD.toast(`${c.name} is calling. Press I to answer.`, 'love');
  },
  ringTone() {
    if (!Audio.ready || !Audio.tone || !Audio.ctx) return;
    const t = Audio.ctx.currentTime;
    for (let i = 0; i < 2; i++) { Audio.tone(t + i * 0.42, 1318, 0.16, 0.05, 'sine'); Audio.tone(t + i * 0.42 + 0.18, 1046, 0.16, 0.05, 'sine'); }
  },
  answer() {
    const R = this.ring;
    if (!R) return;
    this.ring = null;
    const c = R.c;
    if (!this.ph) this.openPhone('call');
    const P = this.ph;
    if (!P) return;
    P.view = 'call'; P.c = c; P.direct = true; P.busy = false; P.msgs = [];
    if (R.kind === 'jealous') {
      P.msgs.push({ text: this.fill(pick(DATE_SAY.jealous), c, { o: R.extra }) });
      c.rel = Math.max(0, c.rel - 12);
      P.after = [{ text: 'It\'s not what you think', fn: () => this.jealousReply(c, 0) }, { text: 'I\'m sorry', fn: () => this.jealousReply(c, 1) }];
    } else {
      const act = R.extra;
      P.msgs.push({ text: this.fill(pick((c.kind === 'friend' ? FRIEND_SAY_ALL : DATE_SAY).calls), c, { a: DATE_ACTS[act].callAsk || DATE_ACTS[act].ask }) });
      P.after = [
        { text: 'Sure. I\'ll pick you up', fn: () => { P.msgs.push({ me: true, text: 'Sure. I\'ll come pick you up.' }, { text: 'Yay. See you soon.' }); P.after = [{ text: 'Bye', fn: () => this.closePhone() }]; this.start(c, act); this.renderPhone(); } },
        { text: 'Not tonight, sorry', fn: () => { c.rel = Math.max(0, c.rel - 3); P.msgs.push({ me: true, text: 'Not tonight, sorry.' }, { text: 'Oh. Okay.' }); P.after = [{ text: 'Bye', fn: () => this.closePhone() }]; this.renderPhone(); } },
      ];
    }
    c.lastCall = this.clock();
    this.renderPhone();
  },
  jealousReply(c, k) {
    const P = this.ph;
    const ok = Math.random() < (k === 0 ? 0.5 : 0.7);
    P.msgs.push({ me: true, text: k === 0 ? 'It\'s not what you think. Just a friend.' : 'I\'m sorry. It won\'t happen again.' });
    if (ok) { c.rel = Math.min(100, c.rel + (k === 0 ? 7 : 4)); P.msgs.push({ text: 'Fine. But I\'m watching you.' }); }
    else { c.rel = Math.max(0, c.rel - 6); P.msgs.push({ text: 'Whatever. I need some time.' }); }
    if (c.rel < 12 && c.stage === 'partner') { c.stage = 'ex'; P.msgs.push({ text: pick(DATE_SAY.dumped) }); }
    P.after = [{ text: 'Bye', fn: () => this.closePhone() }];
    this.renderPhone();
    Save.write();
  },
  decline() {
    const R = this.ring;
    this.ring = null;
    if (R) { R.c.rel = Math.max(0, R.c.rel - (R.kind === 'jealous' ? 8 : 3)); R.c.lastCall = this.clock(); }
    if (this.ph) this.closePhone();
  },
  // ============================================================
  // a date: pick them up, somewhere to go, the ride and the walk, and home at the end of it
  // ============================================================
  start(c, act, quiet) {
    const now = this.clock();
    this.date = {
      c, act, ph: 'pickup', her: null, p: null, car: null, board: null, venue: null, dest: null,
      mood: 52, fun: 0, n: 0, t: 0, t0: now, lateSaid: 0,
      heat: Police.heatLevel, shot: Player.lastShot || 0, shots: 0, kills: Save.d.stats.kills || 0,
      cool: 0, chatT: rand(22, 34), fastT: 0, carH: 0, wowed: false, kissed: false, leftT: 0, driveT: 0, idleT: 0, flyT: 0,
      wp: Game.waypoint,
    };
    c.lastCall = now;
    // seeing someone else on the side: word gets round
    if (c.kind !== 'friend') for (const o of this.people) if (o !== c && o.stage === 'partner' && Math.random() < 0.35) o.jealous = { who: c.name, at: now + rand(3, 14) };
    this.setDest();
    if (!quiet) HUD.toast(`${c.kind === 'friend' ? 'Hanging out' : 'Date'} with ${c.name}: pick ${this.pron(c).obj} up at ${this.pron(c).pos} place (it's on the map)`, 'love');
    Save.write();
  },
  // at your party: upstairs together (it fades to black; it's the morning, and the party's long over)
  partyNight(T) {
    const p = T.p;
    if (!p || p.removed || this.date) return;
    const c = T.known && T.known.id ? T.known : this.addContact(p, T.W, T.rap, T.taste);
    this.start(c, 'drive', true);
    const D = this.date;
    D.ph = 'with'; D.dest = 'mine'; D.n = 1; D.fun = 20; D.mood = clamp(T.rap + 12, 60, 96); D.kissed = true;
    if (Homes.party) Homes.party.guests = Homes.party.guests.filter(g => g !== p);
    p.tag = 'date'; p.mingle = null; p.state = 'date'; D.p = p; D.her = 'follow';
    this.night(true);
  },
  // (V58) at your party: out to the pad together, up over the city, and back to yours after
  partyFlight(T) {
    const p = T.p;
    if (!p || p.removed || p.dead || this.date) return;
    const c = T.known && T.known.id ? T.known : this.addContact(p, T.W, T.rap, T.taste);
    this.start(c, 'fly', true);
    const D = this.date;
    D.ph = 'with'; D.dest = 'fly'; D.party = true; D.fun = 12; D.mood = clamp(T.rap + 8, 55, 95);
    if (Homes.party) Homes.party.guests = Homes.party.guests.filter(g => g !== p);
    p.tag = 'date'; p.mingle = null; p.state = 'date'; p.faceT = 0; p.timer = 0; p.anim.talk = false; p.dancer = false;
    p.maxHp = p.hp = 80; p.speed = 1.45;
    D.p = p; D.her = 'follow';
    this.setDest();
    HUD.toast(`${c.name}'s coming up in the helicopter with you: it's on the pad out front`, 'love');
  },
  // on the cruise: she's coming back to yours when the boat's in
  afterCruise(T) {
    const p = T.p;
    const c = T.known && T.known.id ? T.known : this.addContact(p, T.W, T.rap, T.taste);
    this.pendingCruise = { c, mood: clamp(T.rap + 10, 55, 92) };
    if (typeof Marina !== 'undefined' && Marina.ride) Marina.ride.with = { p, c };
    HUD.toast(`${c.name}'s coming back to your place after the cruise`, 'love');
  },
  // the cruise is over (ok: it came back in; not ok: you left it): off the boat together
  cruiseOver(ok) {
    const Q = this.pendingCruise;
    this.pendingCruise = null;
    if (!Q || !ok || this.date) return;
    const P = Player;
    this.start(Q.c, 'drive', true);
    const D = this.date;
    D.ph = 'with'; D.dest = 'mine'; D.n = 1; D.fun = 18; D.mood = Q.mood;
    this.spawnHer(P.x + Math.cos(P.h) * 1.1, P.z - Math.sin(P.h) * 1.1, P.h);
    D.her = 'follow';
    this.setDest();
    Game.later(1.2, () => { if (this.date === D) this.herSay('So... your place?', 2.6); });
  },
  // where the date goes now: the marker, the GPS and the card
  setDest() {
    const D = this.date, c = D.c;
    let x = null, z = null, name = '';
    if (D.ph === 'pickup' || D.ph === 'door' || D.dest === 'home') { x = c.home.ox; z = c.home.oz; name = `${c.name}'s place`; }
    else if (D.dest === 'mine' && typeof EST !== 'undefined') { x = EST.front.x; z = EST.front.z; name = 'your place'; }
    else if (D.dest === 'venue' && D.venue) { x = D.venue.x; z = D.venue.z; name = D.venue.name; }
    // (the helicopter ride: to your helicopter, until you're both in it)
    else if (D.dest === 'fly' && !(D.car && D.car.t.air)) { const s = this.heliSpot(); if (s) { x = s.x; z = s.z; name = 'your helicopter'; } }
    Markers.remove('date');
    if (x !== null) { if (D.ph !== 'door' && D.ph !== 'goodnight') Markers.add('date', x, z, D.c.kind === 'friend' ? 0x3fc1a5 : 0xff5c9a, 3, 2.4); Game.waypoint = { x, z, name, date: true }; }
    else if (Game.waypoint && Game.waypoint.date) Game.waypoint = null;
  },
  objective() {
    const D = this.date, c = D.c, pr = this.pron(c), A = DATE_ACTS[D.act];
    if (D.ph === 'pickup') return D.p ? `${c.name} is coming out` : `Pick ${c.name} up at ${pr.pos} place`;
    if (D.ph === 'door' || D.ph === 'goodnight') return `Walk ${pr.obj} to ${pr.pos} door`;
    if (D.her === 'board') return `${c.name} is getting in`;
    if (D.her === 'stay') return `${pr.Sub} won't ride on that: get a car, or walk`;
    if (D.dest === 'drive') return Player.vehicle && D.car ? `Drive around with ${pr.obj}` : `Get a car and take ${pr.obj} for a drive`;
    if (D.dest === 'fly') return D.car && D.car.t.air && Player.vehicle === D.car ? (D.flyT > 0 ? `Fly ${pr.obj} over the city` : `Take off: ${pr.sub}'s in`) : `Take ${pr.obj} up in your helicopter (it's on the map)`;
    if (D.dest === 'mine') return `Take ${pr.obj} back to your place (E at your front door)`;
    if (D.dest === 'venue' && D.venue) return `${A.name}: take ${pr.obj} to ${D.venue.name}`;
    return `Take ${pr.obj} home (or back to your place)`;
  },
  // the best place for it that's open now, from here
  venueFor(act, x, z, skip, relax) {
    const A = DATE_ACTS[act];
    if (A.kinds) {
      let best = null, bs = Infinity;
      for (const s of Shops.list) {
        if (!A.kinds.includes(s.kind) || !DATE_PLACES[s.name] || s === skip || !Shops.open(s)) continue;
        const nice = DATE_PLACES[s.name][1];
        if ((act === 'dinner' && nice < 0.25) || (act === 'coffee' && !/CAFE|COFFEE|BAKERY|BOBA/.test(s.name) && !relax)) continue;
        const sc = Math.hypot(s.out.x - x, s.out.z - z) - nice * 260 - (s.wealth || 0) * 120 + Math.random() * 60;
        if (sc < bs) { bs = sc; best = s; }
      }
      if (!best) return relax ? null : this.venueFor(act, x, z, skip, true);
      return { s: best, x: best.out.x, z: best.out.z, h: best.face, name: DATE_PLACES[best.name][0], nice: DATE_PLACES[best.name][1], wealth: best.wealth || 0 };
    }
    const pl = A.place;
    if (pl === 'beach') {
      let best = null, bd = Infinity;
      for (const bx of [240, 300, 380, 450, 520, 600]) { const bz = BEACH_Z0 - 4; if (!pointFree(bx, bz, 1) || onRoad(bx, bz)) continue; const d = d2(bx, bz, x, z); if (d < bd) { bd = d; best = { x: bx, z: bz }; } }
      return best ? { x: best.x, z: best.z, h: 0, name: 'the beach', nice: 0.7, wealth: 1 } : null;
    }
    const Q = pl === 'cinema' ? City.places.cinema : pl === 'bowling' ? City.places.bowling : pl === 'pier' ? City.places.funpier : pl === 'marina' ? City.places.marina : null;
    return Q ? { x: Q.x, z: Q.z, h: Q.h || 0, name: Q.name || A.name, nice: 0.8, wealth: 1 } : null;
  },
  // what it costs (a nicer place costs more)
  cost(act, V) { return Math.round(DATE_ACTS[act].cost(V ? V.wealth : 1, V ? V.nice : 0.5)); },
  // ---------- them, out of the car: walking with you ----------
  spawnHer(x, z, h) {
    const D = this.date;
    const p = Peds.spawnAt(x, z, { look: JSON.parse(JSON.stringify(D.c.look)), h, tag: 'date', noMind: true, state: 'date' });
    p.maxHp = p.hp = 80; p.speed = 1.45; p.fadeK = 0;
    D.p = p;
    return p;
  },
  // their steps (Peds call this for someone in the 'date' state, so the walk shows in the legs)
  ai(p, dt) {
    const D = this.date;
    if (!D || D.p !== p) { this.letGo(p); return; }
    const P = Player, m = D.her;
    let tx = p.x, tz = p.z, sp = 0, face = null;
    const H = D.c.home, cx = H.cx !== undefined ? H.cx : H.ox, cz = H.cz !== undefined ? H.cz : H.oz;
    // (on the path from the door: down it to the sidewalk before anywhere else, unless you're there in the front yard)
    if (p.yard && (m === 'out' || m === 'board' || m === 'follow') && (Math.hypot(cx - p.x, cz - p.z) < 0.6 || (!P.vehicle && ((P.z - cz) * (cz - H.oz) < 0 || d2(p.x, p.z, P.x, P.z) < 3 * 3)))) p.yard = false;
    // (hurrying down it when you've walked on without her: V66)
    if (p.yard && (m === 'out' || m === 'board' || m === 'follow')) { tx = cx; tz = cz; sp = m === 'follow' && !P.vehicle && d2(p.x, p.z, P.x, P.z) > 4.5 * 4.5 ? 3.4 : 1.6; }
    else if (m === 'board' && D.board) {
      const v = D.board;
      if (v.removed || v.dead || P.vehicle !== v) { D.her = 'follow'; D.board = null; return; }
      // (moving; or a helicopter that isn't down on the ground: they wait for it)
      if (v.speed > 1.5 || (v.t.air && !this.parked(v))) {
        face = Math.atan2(v.x - p.x, v.z - p.z); D.boardT = 0;
        if (v.t.air && !v.onGround && !D.waitSaid && d2(v.x, v.z, p.x, p.z) < 40 * 40) { D.waitSaid = true; this.herSay(pick(this.SAY.heliWait), 2.4); }
      } else {
        [tx, tz] = doorSpot(v, -1);
        const dd = Math.hypot(tx - p.x, tz - p.z);
        sp = dd > 6 ? 3.6 : 1.7;
        // (in at the door; or round whatever's in the way, if the walk to it has taken too long; out to a
        // helicopter from the far side of a house, a little longer)
        D.boardT = (D.boardT || 0) + dt;
        if (dd < 0.75 || (dd < 1.8 && (p.stuckT || 0) > 0.6) || (D.boardT > 12 && dd < 14) || (v.t.air && D.boardT > 30)) { this.boarded(v); return; }
      }
    } else if (m === 'door' || m === 'inside') {
      // back up the path: to where it meets the sidewalk, then up it to the step (and in)
      const onPath = Math.abs(p.x - H.ox) < 0.8 && (p.z - H.oz) * (cz - H.oz) >= -0.5 && Math.abs(p.z - H.oz) <= Math.abs(cz - H.oz) + 0.6;
      if (!onPath && !p.yard && Math.hypot(cx - p.x, cz - p.z) > 0.5) { tx = cx; tz = cz; sp = 1.5; }
      else {
        p.yard = true;
        const gx = m === 'inside' ? H.x : H.ox, gz = m === 'inside' ? H.z : H.oz;
        const dd = Math.hypot(gx - p.x, gz - p.z);
        if (dd > 0.3) { tx = gx; tz = gz; sp = dd > 8 ? 2.6 : 1.4; }
        else { if (m === 'inside') { p.remove(); D.p = null; return; } face = Math.atan2(P.x - p.x, P.z - p.z); }
      }
    } else if (m === 'stay' || m === 'wait') {
      face = Math.atan2(P.x - p.x, P.z - p.z);
    } else {
      // with you: a step behind and to the side as you walk; beside you, turned to you, when you stop
      const fx = Math.sin(P.h), fz = Math.cos(P.h), ps = P.vehicle ? 0 : P.speed || 0, mv = ps > 0.5;
      if (P.vehicle) { tx = P.vehicle.x; tz = P.vehicle.z; }
      else if (mv) { tx = P.x - fx * 1.3 + fz * 0.7; tz = P.z - fz * 1.3 - fx * 0.7; }
      else { tx = P.x + fz * 0.95 + fx * 0.25; tz = P.z - fx * 0.95 + fz * 0.25; face = Math.atan2(P.x - p.x, P.z - p.z); }
      const dd = Math.hypot(tx - p.x, tz - p.z);
      if (P.vehicle) { sp = dd < 7 ? 0 : clamp(dd * 0.6, 1.4, 5.5); if (dd < 7) face = Math.atan2(tx - p.x, tz - p.z); }
      else if (P.state === 'swim' || groundHeight(tx, tz) < WATER_Y + 0.15) { sp = 0; face = Math.atan2(P.x - p.x, P.z - p.z); }
      else sp = dd < 0.2 ? 0 : clamp((mv ? ps : 0) + dd * 1.3, 0.7, 9.4);
    }
    if (sp > 0) {
      const dx = tx - p.x, dz = tz - p.z, dd = Math.hypot(dx, dz);
      if (dd > 0.02) {
        // (up against a wall or a car, the last step didn't happen: step round it)
        const moved = p.lastX !== undefined ? Math.hypot(p.x - p.lastX, p.z - p.lastZ) : 1;
        if ((p.lastStep || 0) > 0.01 && moved < p.lastStep * 0.35) p.stuckT = (p.stuckT || 0) + dt; else p.stuckT = Math.max(0, (p.stuckT || 0) - dt * 2);
        let mx = dx / dd, mz = dz / dd;
        if (p.stuckT > 0.4) { const s = p.id % 2 ? 1 : -1; mx = mx * 0.3 - dz / dd * s; mz = mz * 0.3 + dx / dd * s; }
        const st = Math.min(dd, sp * dt);
        p.lastX = p.x; p.lastZ = p.z; p.lastStep = st;
        p.x += mx * st; p.z += mz * st;
        p.wantH = Math.atan2(mx, mz);
      }
    } else { p.lastStep = 0; p.stuckT = 0; }
    if (face !== null && sp === 0) p.wantH = face;
    // left well behind somewhere out of sight (round a corner, through a door): they catch up
    if ((m === 'follow' || m === 'out') && !P.vehicle && d2(p.x, p.z, P.x, P.z) > 40 * 40 && CityLife.hidden(p.x, p.z, 30)) {
      const fx = Math.sin(P.h), fz = Math.cos(P.h);
      for (const k of [6, 9, 4]) { const x = P.x - fx * k, z = P.z - fz * k; if (pointFree(x, z, 0.4) && CityLife.hidden(x, z, 3)) { p.x = x; p.z = z; p.y = groundHeight(x, z); p.lastX = undefined; p.lastStep = 0; break; } }
    }
  },
  // into your car (the passenger seat)
  // (a helicopter too, with its two seats side by side up front: yours on the right, theirs on the left)
  canRide(v) { return !!v && !v.dead && !v.t.moto && (!v.t.air || (v.t.air === 'heli' && Math.abs(v.model.seat[0]) > 0.3)) && !v.t.tracked && !v.t.boat && (!v.paxLook || (this.date && this.date.car === v)); },
  boarded(v) {
    const D = this.date, p = D.p;
    v.setPassenger(p.look);
    Audio.door && Audio.door(false, v.x, v.z);
    p.remove(); D.p = null; D.car = v; D.board = null; D.her = 'car'; D.carH = v.health; D.waitSaid = false;
    if (D.ph === 'pickup') this.met();
    if (v.t.air) {
      // a helicopter: that's something else
      if (!D.heliWow) { D.heliWow = true; D.mood = Math.min(100, D.mood + 10); Game.later(2.2, () => { if (this.date === D) this.herSay(pick(this.SAY.heli), 3); }); }
      if (D.dest === 'fly') this.setDest();
      return;
    }
    // a car worth looking at
    const wow = CAR_WOW[v.type] || 0;
    if (!D.wowed) { D.wowed = true; if (wow > 0) { D.mood = Math.min(100, D.mood + wow * 12); Game.later(2.4, () => { if (this.date === D) this.herSay(pick(this.SAY.niceCar), 3); }); } else Game.later(2.4, () => { if (this.date === D) this.herSay(pick(this.SAY.car), 2.6); }); }
  },
  unboard() {
    const D = this.date, v = D.car;
    const look = v.clearPassenger() || D.c.look;
    D.p = Peds.fromCar(v, -1, look, 'date', { tag: 'date', noMind: true });
    D.p.maxHp = D.p.hp = 80; D.p.speed = 1.45;
    D.car = null; D.her = 'follow';
    if (D.dest === 'fly') this.setDest();
  },
  // you've picked them up
  met() {
    const D = this.date, c = D.c;
    D.ph = 'with';
    const late = this.clock() - D.t0;
    D.mood = clamp(D.mood + this.style().score * 0.5 - (late > 1.5 ? 10 : 0), 10, 90);
    this.herSay(late > 1.5 ? pick(this.SAY.late) : pick(this.SAY.hello), 2.8);
    if (D.act === 'drive') D.dest = 'drive';
    else if (D.act === 'fly') D.dest = 'fly';
    else {
      D.venue = this.venueFor(D.act, c.home.ox, c.home.oz);
      D.dest = D.venue ? 'venue' : 'home';
      if (!D.venue) Game.later(3, () => { if (this.date === D) this.herSay('Everything\'s closed. Just walk me home?', 3); });
    }
    this.setDest();
  },
  herSay(line, dur = 2.6) {
    const D = this.date;
    if (!D) return;
    const p = D.p;
    if (p && !p.removed && !p.rag) { Brain.bark(p, line, dur, 'calm'); p.anim.talk = true; Game.later(Math.min(dur, 2.2), () => { if (!p.removed) p.anim.talk = false; }); }
    else HUD.say(D.c.name, line, dur + 0.6);
  },
  // ---------- going in somewhere together: the time goes by, then you're back out ----------
  goIn() {
    const D = this.date, c = D.c, A = DATE_ACTS[D.act], V = D.venue, P = Player;
    if (!V || D.going) return;
    if ((V.s && !Shops.open(V.s)) || (!V.s && !this.actOpen(D.act))) {
      this.herSay(pick(this.SAY.closed), 2.4);
      const alt = V.s ? this.venueFor(D.act, P.x, P.z, V.s) : null;
      if (alt) { D.venue = alt; Game.later(2.4, () => { if (this.date === D) this.herSay(`There's ${alt.name}. Let's go there.`, 2.8); }); }
      else D.dest = 'home';
      this.setDest();
      return;
    }
    D.going = true;
    const cost = this.cost(D.act, V);
    let broke = false;
    if (cost > 0) { if (Money.pay(cost)) { HUD.toast(`${A.name}: ${fmtMoney(cost)}`, 'money'); Audio.cash && Audio.cash(); } else broke = true; }
    // how good a time it was: what they like, how nice the place is, not the same as last time
    const like = c.likes[D.act] || 1, again = c.lastAct === D.act ? 0.75 : 1;
    const fun = A.fun * like * (0.8 + 0.3 * (V.nice || 0.5)) * again * (D.n ? 0.75 : 1) + rand(-3, 3) - (broke ? 12 : 0);
    D.fun += fun; D.n++;
    D.mood = clamp(D.mood + fun * 0.9 - 6, 0, 100);
    c.lastAct = D.act;
    if (!c.tried) c.tried = {};
    c.tried[D.act] = 1;
    Game.fade(1.8);
    const onFoot = !P.vehicle;
    Game.later(0.5, () => {
      if (this.date !== D) return;
      D.going = false;
      Time.addHours(A.dur);
      if (onFoot && V.s) {
        // back out of the door
        const out = V.s.out, h = V.s.face + Math.PI;
        const x = out.x + Math.sin(h) * 0.6, z = out.z + Math.cos(h) * 0.6;
        P.place(x, z, h);
        CameraRig.yaw = h + Math.PI; CameraRig.pitch = 0.2;
        if (D.p) { D.p.x = x + Math.cos(h) * 1.0; D.p.z = z - Math.sin(h) * 1.0; D.p.y = groundHeight(D.p.x, D.p.z); D.p.h = D.p.wantH = h; D.p.lastX = undefined; D.p.lastStep = 0; }
      }
      const txt = this.fill(pick(A.done), c, { v: V.name });
      HUD.big(A.name, broke ? txt + ' (Your card was declined.)' : txt, 'good');
      if (D.act === 'dinner') Laundry.spill(0.2);
      D.dest = 'home';
      D.idleT = 0;
      this.setDest();
      Game.later(2.6, () => { if (this.date === D) this.herSay(broke ? pick(this.SAY.broke) : fun > 18 ? pick(this.SAY.after) : pick(this.SAY.afterMeh), 3); });
    });
  },
  // ---------- the helicopter ride: long enough up there, and it's a date they'll talk about ----------
  flightDone() {
    const D = this.date, c = D.c, A = DATE_ACTS.fly, h = Time.hour;
    const when = h >= 19.5 || h < 5 ? 'night' : h >= 17 ? 'dusk' : 'done';
    const fun = A.fun * (c.likes.fly || 1.2) + (when !== 'done' ? 4 : 0) + rand(-3, 3);
    D.fun += fun; D.n++;
    D.mood = clamp(D.mood + fun * 0.9, 0, 100);
    c.lastAct = 'fly';
    if (!c.tried) c.tried = {};
    c.tried.fly = 1;
    HUD.big(A.name, this.fill(pick(A[when]), c), 'good');
    Game.later(2.6, () => { if (this.date === D) this.herSay(pick(this.SAY.flyDone), 3.2); });
    // (from your party: back to yours; otherwise, home, or yours if it's going that way)
    D.dest = D.party ? 'mine' : 'home';
    D.idleT = 0;
    this.setDest();
  },
  // ---------- your place ----------
  invite() {
    const D = this.date, c = D.c;
    const ok = D.dest === 'mine' ? D.mood >= 40 : c.stage === 'partner' ? D.mood > 40 : (c.kisses > 0 || D.kissed) && D.mood + c.rel >= 128;
    if (!ok) { this.herSay(pick(this.SAY.mineNo), 2.8); D.dest = 'home'; this.setDest(); D.mood = Math.max(0, D.mood - 4); return; }
    this.herSay(pick(this.SAY.mineYes), 2.4);
    D.going = true;
    Game.later(1.4, () => { if (this.date === D) this.night(true); });
  },
  // ---------- at their door: goodnight, a kiss, the question ----------
  goodnight() {
    const D = this.date, c = D.c, P = Player, p = D.p;
    // (a friend: see you, and that's it)
    if (c.kind === 'friend') { Brain.bark(p, pick(['Later! That was fun.', 'See you! Call me.', 'Night! Good times.']), 2.6, 'calm'); p.waveT = 1.6; this.endDate('good'); return; }
    const h = Math.atan2(p.x - P.x, p.z - P.z);
    const talk = { label: 'Goodnight', dur: 1e6, noSkip: () => true, prompt: () => null, drive: (a) => { a.talk = !!(this.talk && this.talk.youT > 0); return 0; } };
    const kiss = { label: 'Kiss', dur: 3.6, noSkip: () => true, prompt: () => null, enter: () => this.kissPlace(), drive: (a, dt, A) => this.kissDrive(a, A), ik: (rig, A) => this.kissIK(rig, A), leave: () => this.kissEnd() };
    if (!Acts.start({ name: 'Goodnight', smooth: true, steps: [Object.assign({ x: P.x, z: P.z, h, cam: h + Math.PI - 0.6, pitch: 0.08 }, talk), kiss, Object.assign({}, talk)] })) return;
    D.ph = 'goodnight'; D.her = 'wait';
    this.talk = { mode: 'night', p, c, W: { name: c.name, job: this.jobOf(c), years: c.years, fem: c.fem }, knowName: true, line: '', you: '', youT: 0, herT: 0, wait: 0, done: 0, said: {} };
    this.say(pick(this.SAY.night.concat(['So... this is me.'])));
    this.openTalk();
  },
  nightOptions() {
    const T = this.talk, D = this.date;
    if (!D) return [];
    const c = D.c, pr = this.pron(c), o = [];
    o.push({ text: 'Goodnight', fn: () => this.nightGoodnight() });
    if (!D.kissed && !T.said.noKiss) o.push({ text: `Kiss ${pr.obj} goodnight`, fn: () => this.tryKiss() });
    if (!T.said.noIn) o.push({ text: 'Can I come in?', fn: () => this.askIn() });
    if (c.stage === 'dating' && !T.said.asked && c.rel >= 55 && c.dates >= 2) o.push({ text: `Will you be my ${pr.gf}?`, fn: () => this.askOut() });
    // (V91: with the ring in your pocket)
    if (typeof Wedding !== 'undefined' && Wedding.canPropose(c) && !T.said.proposed) o.push({ text: 'Get down on one knee', fn: () => Wedding.propose(this, T, D, c) });
    // (V60: a piece of jewellery, at the door)
    if (Loot.canGift(Object.assign({ known: c }, T))) o.push({ text: `Give ${pr.obj} something ▸`, fn: () => { T.known = T.known || c; Loot.giftMenu(T); } });
    return o;
  },
  nightGoodnight() {
    const T = this.talk;
    this.you(pick(DATE_YOU.goodnight), () => {
      this.say(pick(this.SAY.night));
      T.done = 1.8; T.after = () => this.endDate('good');
      this.renderTalk();
    });
  },
  tryKiss() {
    const T = this.talk, D = this.date, c = D.c;
    const ok = c.stage === 'partner' || D.mood + c.rel * 0.6 >= 98;
    this.you(pick(DATE_YOU.kiss), () => {
      if (ok) {
        D.kissed = true; c.kisses = (c.kisses || 0) + 1;
        $('talk').hidden = true;
        T.wait = 3.9; T.then = () => { if (this.talk === T) { $('talk').hidden = false; this.say(pick(this.SAY.kissYes)); } };
        if (Acts.cur && Acts.cur.def.name === 'Goodnight') Acts.next(1);
      } else {
        T.said.noKiss = true; T.said.noIn = true;
        D.mood = Math.max(0, D.mood - 8);
        this.say(pick(this.SAY.kissNo));
      }
      this.renderTalk();
    });
  },
  askIn() {
    const T = this.talk, D = this.date, c = D.c;
    const ok = c.stage === 'partner' ? D.mood > 40 : (D.kissed || c.kisses > 1) && D.mood + c.rel >= 132;
    this.you(pick(DATE_YOU.come), () => {
      if (ok) { this.say(pick(this.SAY.inYes)); T.done = 2.0; T.after = () => this.night(false); }
      else { T.said.noIn = true; D.mood = Math.max(0, D.mood - 4); this.say(pick(this.SAY.inNo)); }
      this.renderTalk();
    });
  },
  askOut() {
    const T = this.talk, D = this.date, c = D.c, pr = this.pron(c);
    T.said.asked = true;
    this.you(c.fem ? DATE_YOU.ask[0] : DATE_YOU.askM[0], () => {
      if (c.rel + D.mood * 0.4 >= 88) {
        c.stage = 'partner'; c.rel = Math.min(100, c.rel + 10);
        this.say(pick(this.SAY.gfYes));
        const J = this.jobOf(c);
        this.news = [`${c.name} is your ${pr.gf}`, J.perk ? `${pr.Sub}'s ${J.job}. ${J.perkText}.` : `${pr.Sub}'ll call you to go out`];
        Save.write();
      } else { this.say(pick(this.SAY.gfNo)); c.rel = Math.max(0, c.rel - 2); }
      this.renderTalk();
    });
  },
  // the kiss: in close, holding each other
  kissPlace() {
    const D = this.date, p = D && D.p, P = Player;
    if (!p) return;
    const h = Math.atan2(p.x - P.x, p.z - P.z), gap = 0.36 * (P.rig.S + p.rig.S) / 2 + 0.05;
    P.x = p.x - Math.sin(h) * gap; P.z = p.z - Math.cos(h) * gap; P.h = h; P.y = groundHeight(P.x, P.z);
    p.wantH = p.h = h + Math.PI; p.keepOver = true; p.faceT = 0; p.noSep = true;
    CameraRig.yaw = h + Math.PI * 1.5; CameraRig.pitch = 0.05; CameraRig.lookT = 0;
    // (in close, from the side)
    if (Acts.cur && Acts.cur.st) Acts.cur.st.view = { dist: 2.4, ty: 1.35, at: [(P.x + p.x) / 2, (P.z + p.z) / 2] };
    p.ikHook = (rig) => {
      // their hands up on your shoulders
      const w = p.anim.overW || 0;
      if (w < 0.3) return;
      const sL = Player.rig.jp(J_SHL, _dv1), sR = Player.rig.jp(J_SHR, _dv2), ux = Math.sin(p.h), uz = Math.cos(p.h);
      rig.armIK(1, sL.x - ux * 0.05, sL.y - 0.05, sL.z - uz * 0.05, -ux * 0.3, -0.7, -uz * 0.3);
      rig.armIK(0, sR.x - ux * 0.05, sR.y - 0.05, sR.z - uz * 0.05, -ux * 0.3, -0.7, -uz * 0.3);
    };
  },
  kissDrive(a, A) {
    const D = this.date, p = D && D.p, k = smooth01(clamp(A.t / 0.6, 0, 1) * clamp((3.6 - A.t) / 0.6, 0, 1));
    a.over = POSES.embrace; a.overW = k;
    a.face = [0.5 * k, -0.2 * k, 0.1];
    if (p && !p.removed) { p.anim.over = POSES.embrace; p.anim.overW = k; p.anim.face = [0.5 * k, -0.2 * k, 0.1]; }
    return 0;
  },
  kissIK(rig) {
    const D = this.date, p = D && D.p;
    if (!p || p.removed || Player.anim.overW < 0.3) return;
    // your hands at their waist
    const pel = p.rig.jp(J_PEL, _dv1), hx = Math.sin(Player.h), hz = Math.cos(Player.h), rx = Math.cos(Player.h), rz = -Math.sin(Player.h);
    const y = pel.y + 0.1, s = 0.16 * p.rig.S;
    rig.armIK(0, pel.x + rx * s - hx * 0.03, y, pel.z + rz * s - hz * 0.03, rx * 0.4, -0.6, rz * 0.4);
    rig.armIK(1, pel.x - rx * s - hx * 0.03, y, pel.z - rz * s - hz * 0.03, -rx * 0.4, -0.6, -rz * 0.4);
  },
  kissEnd() {
    const D = this.date, p = D && D.p;
    Player.anim.face = null;
    if (p && !p.removed) { p.anim.over = null; p.anim.overW = 0; p.anim.face = null; p.keepOver = false; p.ikHook = null; p.noSep = false; }
  },
  // the night together: it fades to black, and it's the morning
  night(mine) {
    const D = this.date, c = D.c, P = Player;
    if (this.talk) { this.talk = null; this.closeTalk(); }
    if (Acts.cur) Acts.abort();
    const f = $('fade');
    if (f) f.style.opacity = 1;
    Game.holdControls = true;
    Game.later(1.3, () => {
      const h = Time.hour, to = h > 19 || h < 6 ? 8.5 + Math.random() : (h + 7) % 24;
      Time.addHours(((to - h) % 24 + 24) % 24);
      P.health = P.maxHealth;
      if (D.p && !D.p.removed) D.p.remove();
      D.p = null;
      if (D.car && D.car.paxLook) D.car.clearPassenger();
      D.car = null;
      if (mine && Homes.party) Homes.endParty(true);
      if (mine) { P.place(EST.bed.x, EST.bed.z + 1.2, 0); CameraRig.yaw = Math.PI; }
      else { P.place(c.home.ox, c.home.oz, c.home.h); CameraRig.yaw = c.home.h; }
      CameraRig.pitch = 0.2;
      c.nights = (c.nights || 0) + 1;
      this.S.nights = (this.S.nights || 0) + 1;
      this.endDate('night');
      HUD.big('The next morning', `${Time.weekday()} ${this.hhmm(Time.hour)}`, 'good');
      if (mine) Game.later(2.6, () => HUD.toast(c.staff ? `${c.name} left a note on the pillow: "Couldn't be late for work. Coffee's on downstairs. x"` : `${c.name} left a note on the pillow: "Had to run to work. Call me later. x"`, 'love'));
      else {
        // seeing you off from the door
        const b = Peds.spawnAt(c.home.x, c.home.z, { look: JSON.parse(JSON.stringify(c.look)), h: c.home.h, tag: 'date', noMind: true, state: 'stand' });
        b.standH = c.home.h; b.faceT = 7; b.waveT = 3.5; b.timer = 1e6;
        this.bye = { p: b, t: 7, c };
        Game.later(2.2, () => { if (!b.removed) Brain.bark(b, pick(this.SAY.morning), 3, 'calm'); });
      }
      Save.write();
      Game.later(0.9, () => { if (f) f.style.opacity = 0; Game.holdControls = false; });
    });
  },
  // ---------- the end of it ----------
  endDate(kind) {
    const D = this.date;
    if (!D) return;
    const c = D.c, pr = this.pron(c);
    this.date = null;
    if (this.talk && this.talk.mode === 'night') { this.talk = null; this.closeTalk(); if (Acts.cur && Acts.cur.def.name === 'Goodnight') Acts.abort(); }
    Markers.remove('date');
    if (Game.waypoint && Game.waypoint.date) Game.waypoint = D.wp && !D.wp.date ? D.wp : null;
    const good = kind === 'good' || kind === 'night' || kind === 'waved';
    // how it went
    let drel = 0;
    if (good) drel = D.n ? clamp((D.mood - 45) / 3, -10, 14) + (D.fun > 15 ? 4 : 0) : (D.mood - 50) / 5;
    if (kind === 'night') drel += 8;
    if (kind === 'waved') drel -= 3;
    if (D.kissed) drel += 3;
    const bad = { angry: -12, horror: -60, hurt: -20, stood: -10, left: -10, ko: -5, job: -3, cancel: -6 };
    if (bad[kind] !== undefined) drel = bad[kind];
    c.rel = clamp(Math.round(c.rel + drel), 0, 100);
    D.drel = drel;
    if (D.ph !== 'pickup') { c.lastDate = this.clock(); c.dates++; this.S.dates = (this.S.dates || 0) + 1; }
    if (good && c.stage === 'met' && D.mood >= 50) { c.stage = 'dating'; Game.later(2.5, () => HUD.toast(`You and ${c.name} are dating now`, 'love')); }
    if (good && c.kind === 'friend' && c.stage === 'friend' && c.rel >= 60) { c.stage = 'close'; const J = this.jobOf(c); Game.later(2.5, () => HUD.big(`${c.name}'s a close friend now`, J.perk ? `Perk: ${J.perkText}` : 'Call any time', 'good')); }
    if (kind === 'horror' || (c.rel < 8 && c.stage !== 'met')) c.stage = 'ex';
    this.last = { kind, mood: D.mood, fun: D.fun, n: D.n, drel, c };
    // them: off home, or off in a huff
    const p = D.p;
    if (kind === 'angry' || kind === 'horror' || kind === 'hurt' || kind === 'stood') {
      const line = pick(DATE_SAY[kind]);
      if (p && !p.removed && !p.rag) Brain.bark(p, line, 3, 'angry'); else HUD.say(c.name, line, 3.5);
    }
    if (p && !p.removed) {
      if (good && d2(p.x, p.z, c.home.ox, c.home.oz) < 30 * 30) { p.keepOver = false; p.ikHook = null; p.noSep = false; p.state = 'goto'; p.target = { x: c.home.ox, z: c.home.oz, next: { x: c.home.x, z: c.home.z, then: 'remove' } }; }
      else if (!p.rag) this.letGo(p, kind === 'horror' || kind === 'hurt');
      else p.tag = null;
    }
    if (D.car && D.car.paxLook) {
      const v = D.car;
      if (v.dead || this.parked(v)) { const q = Peds.fromCar(v, -1, v.clearPassenger() || c.look, 'walk'); q.tag = null; }
      else { this.leaving = { v, c }; HUD.toast(v.t.air ? `${c.name} wants out: land somewhere` : `${c.name} wants out: stop the car`, 'love'); }
    }
    if (kind === 'stood' || kind === 'cancel' || kind === 'job' || kind === 'ko' || kind === 'left') HUD.toast(kind === 'left' ? `You left ${c.name} behind. ${pr.Sub} went home.` : kind === 'job' ? `${c.name}: "Go do your thing. Call me."` : `The date with ${c.name} is off`, 'love');
    $('dateCard').hidden = true;
    Save.write();
  },
  // someone you were with, back to being a passer-by (gone at the next corner)
  letGo(p, fast) {
    if (!p || p.removed) return;
    p.tag = null; p.keepOver = false; p.ikHook = null; p.noSep = false; p.anim.over = null; p.anim.overW = 0;
    if (fast) { p.state = 'flee'; p.timer = rand(6, 9); p.flee.x = Player.x; p.flee.z = Player.z; }
    else { p.state = 'walk'; p.attachToRing(); }
  },
  // pulled away from it: cuffed, knocked out
  abort(kind) { if (this.date) this.endDate(kind || 'ko'); if (this.talk) { this.talk = null; this.closeTalk(); } if (this.ph) this.closePhone(); this.ring = null; },
  // a new game (the save's already gone)
  reset() {
    if (this.date) { const D = this.date; this.date = null; Markers.remove('date'); if (D.p && !D.p.removed) D.p.remove(); if (D.car && D.car.paxLook) D.car.clearPassenger(); }
    if (this.talk) { this.talk = null; this.closeTalk(); }
    if (this.ph) this.closePhone();
    this.ring = null; this.leaving = null; this.lastDay = null; this.pendingCruise = null; this.rep = null; this.renderReply();
    if (this.bye && this.bye.p && !this.bye.p.removed) this.bye.p.remove();
    this.bye = null;
    $('dateCard').hidden = true;
  },
  // ---------- while it's on ----------
  updateDate(dt) {
    const D = this.date, c = D.c, P = Player, v = P.vehicle;
    D.t += dt;
    D.cool = Math.max(0, D.cool - dt);
    if (Missions.job || (Missions.active && !Missions.active.def.auto)) { this.endDate('job'); return; }
    // in your car, and you've got out (or it's wrecked)
    if (D.car) {
      const vc = D.car;
      if (vc.removed) { D.car = null; this.endDate('cancel'); return; }
      if (vc.dead) {
        // (a helicopter coming down: out of the wreck once it's on the ground, and that's the end of the date)
        if (vc.t.air) { D.downT = (D.downT || 0) + dt; if (vc.onGround || this.agl(vc) < 1.5 || D.downT > 8) { this.unboard(); this.endDate('hurt'); return; } }
        else { this.unboard(); D.mood -= 30; this.herSay(pick(this.SAY.crash)); }
      }
      // you've got out: so do they (a helicopter set down on a roof: they stay in it till you take it down)
      else if (v !== vc && this.parked(vc)) this.unboard();
    }
    const p = D.p;
    if (p && (p.removed || p.dead)) { if (p.dead) c.gone = true; D.p = null; this.endDate(p.dead ? 'horror' : 'cancel'); return; }
    if (p && p.rag) { this.endDate('hurt'); return; }
    // the pickup: out of the door and over to you
    if (D.ph === 'pickup') {
      const dh = Math.hypot(P.x - c.home.ox, P.z - c.home.oz);
      if (!D.p && !D.car && dh < 38) { const q = this.spawnHer(c.home.x, c.home.z, c.home.h); D.her = 'out'; q.waveT = 2.5; q.yard = true; }
      const late = this.clock() - D.t0;
      if (late > 1.5 && D.lateSaid < 1) { D.lateSaid = 1; HUD.toast(`${c.name}: "Are you coming or what?"`, 'love'); }
      if (late > 3.5 && !D.p && !D.car) { this.endDate('stood'); return; }
      if (D.p && D.her === 'out' && !v && d2(D.p.x, D.p.z, P.x, P.z) < 2.6 * 2.6) { D.her = 'follow'; this.met(); }
    }
    // into your car, if you're in one (the passenger door)
    if (D.p && v && D.p.state === 'date' && (D.her === 'follow' || D.her === 'out' || D.her === 'stay') && (D.ph === 'with' || D.ph === 'pickup')) {
      if (this.canRide(v)) { if (d2(v.x, v.z, D.p.x, D.p.z) < (v.t.air ? 80 : 26) ** 2) { D.her = 'board'; D.board = v; } }
      else if (D.her !== 'stay') { D.her = 'stay'; this.herSay(pick(this.SAY.noRide)); }
    }
    if (D.her === 'stay' && !v) D.her = 'follow';
    // the plan
    if (D.ph === 'with') {
      if (D.dest === 'drive' && D.car && v === D.car) {
        if (v.speed > 6) D.driveT += dt;
        if (D.driveT > 100) {
          const fun = DATE_ACTS.drive.fun * (c.likes.drive || 1) + rand(-3, 3);
          D.fun += fun; D.n++; D.mood = clamp(D.mood + fun * 0.8, 0, 100); c.lastAct = 'drive';
          if (!c.tried) c.tried = {};
          c.tried.drive = 1;
          this.herSay('This is nice. I love just driving around with you.', 3.2);
          D.dest = 'home'; this.setDest();
        }
      }
      // up in a helicopter together: the first time off the ground, then the ride itself (when that's the plan)
      if (D.car && v === D.car && v.t.air) {
        if (!v.onGround && this.agl(v) > 10) {
          D.flyT += dt;
          if (!D.flown) {
            D.flown = true;
            const nervous = c.thrill < 0.35;
            D.mood = Math.min(100, D.mood + (nervous ? 4 : 8));
            this.herSay(pick(nervous ? this.SAY.liftNervous : this.SAY.lift), 2.8);
            D.chatT = Math.max(D.chatT, 14);
          }
        }
        if (D.dest === 'fly' && D.flyT > 80) this.flightDone();
      }
      // pulled up outside the place together (or set the helicopter down near it)
      if (D.dest === 'venue' && D.venue && D.car && v === D.car && v.speed < 1.2 && this.parked(v) && d2(v.x, v.z, D.venue.x, D.venue.z) < (v.t.air ? 30 : 16) ** 2) this.goIn();
      // home: out of the car, and to the door
      const atHome = d2(P.x, P.z, c.home.ox, c.home.oz) < (v ? (v.t.air ? 34 : 16) : 7) ** 2;
      if (D.dest === 'home' && atHome && ((!v && D.p) || (v && D.car === v && v.speed < 1.2 && this.parked(v)))) {
        if (D.car && D.car === v) this.unboard();
        D.ph = 'door'; D.her = 'door';
        this.herSay(pick(this.SAY.home), 2.6);
        this.setDest();
      }
    }
    // you drove off from the door: they wave you off
    if (D.ph === 'door' && D.p && d2(P.x, P.z, c.home.ox, c.home.oz) > 45 * 45) { HUD.toast(`${c.name} waved from the door`, 'love'); this.endDate('waved'); return; }
    // left behind: you've gone off without them
    if (D.p && (D.ph === 'with' || D.ph === 'door') && D.her !== 'board') {
      const dd = Math.hypot(D.p.x - P.x, D.p.z - P.z);
      if (dd > (v ? 30 : 60)) {
        D.leftT += dt;
        if (D.leftT > 1 && D.leftT - dt <= 1) this.herSay(pick(this.SAY.wait), 2.4);
        if (D.leftT > 14 && dd > 90) { this.endDate('left'); return; }
      } else D.leftT = 0;
    }
    this.react(dt);
    if (this.date === D && D.mood <= 0) this.endDate('angry');
  },
  // what they make of what you get up to
  react(dt) {
    const D = this.date, c = D.c, P = Player, v = P.vehicle;
    const withHer = (D.car && v === D.car) || (D.p && d2(D.p.x, D.p.z, P.x, P.z) < 35 * 35);
    if (!withHer || D.ph === 'pickup' || D.ph === 'goodnight') return;
    // a kill: that's it
    if ((Save.d.stats.kills || 0) > D.kills) { this.endDate('horror'); return; }
    // the police
    const H = Police.heatLevel;
    if (H > D.heat) {
      D.mood -= 12 * (H - D.heat);
      this.herSay(pick(this.SAY.police), 2.6);
      if (H >= 3 && D.car) Game.later(2.6, () => { if (this.date === D && D.car) { this.herSay(pick(this.SAY.out), 2.8); D.mood = Math.min(D.mood, 20); } });
    }
    D.heat = H;
    // shooting
    if (P.lastShot !== undefined && P.lastShot > D.shot) {
      D.shot = P.lastShot; D.shots++;
      if (D.shots === 1 || D.cool <= 0) { D.mood -= 14; this.herSay(pick(D.shots > 1 ? this.SAY.shots : this.SAY.gun), 2.4); D.cool = 4; }
    }
    // a gun out (on foot)
    if (!v && P.raised && Arsenal.cur !== 'fists' && D.cool <= 0) { D.mood -= 5; D.cool = 9; this.herSay(pick(this.SAY.gun), 2.4); }
    // the driving (and the flying: flat out, or fast and low over the rooftops)
    if (v && D.car === v) {
      const air = !!v.t.air && !v.onGround;
      if (air ? v.speed > 60 || (this.agl(v) < 12 && v.speed > 20) : v.speed > 27) {
        D.fastT += dt;
        if (D.fastT > 2.5 && D.cool <= 0) { if (c.thrill > 0.68) { D.mood = Math.min(100, D.mood + 3); this.herSay(pick(air ? this.SAY.flyThrill : this.SAY.thrill), 2.2); } else { D.mood -= 5; this.herSay(pick(air ? this.SAY.flyFast : this.SAY.fast), 2.2); } D.cool = 7; }
      } else D.fastT = 0;
      if (v.health < D.carH - 4 && D.cool <= 3) { D.mood -= 6; this.herSay(pick(this.SAY.crash), 2); D.cool = 5; }
      D.carH = v.health;
    }
    // something to say now and then (or nothing happening)
    D.chatT -= dt;
    if (D.chatT <= 0) {
      D.chatT = rand(26, 46);
      if (D.mood < 28) this.herSay(pick(this.SAY.bored), 2.6);
      else if (D.ph === 'with') { this.herSay(pick(v ? (v.t.air && !v.onGround ? this.SAY.fly : this.SAY.ride) : this.SAY.walk), 2.8); Game.later(1.4, () => { if (this.date === D) this.offerReply(); }); }
    }
    // dragging on: the date's been going for ages with nothing done
    D.idleT += dt;
    if (D.n === 0 && D.idleT > 240) { D.idleT = 180; D.mood -= 6; this.herSay(pick(this.SAY.bored), 2.6); }
  },
  // ---------- answering them as you go: three ways to reply, on the number keys ----------
  offerReply() {
    const D = this.date;
    if (!D || this.talk || this.ph) return;
    this.rep = { t: 9, opts: [{ text: 'Something sweet', kind: 'sweet' }, { text: 'A joke', kind: 'joke' }, { text: D.c.fem ? 'Ask about her' : 'Ask about him', kind: 'ask' }] };
    this.renderReply();
  },
  reply(i) {
    const R = this.rep, D = this.date;
    this.rep = null;
    this.renderReply();
    if (!R || !D) return;
    const o = R.opts[i], c = D.c, taste = c.taste || (c.taste = this.tasteOf(c.pid));
    HUD.say('You', pick(DATE_REPLY[o.kind]), 2.4);
    const w = o.kind === 'sweet' ? taste.flattery : o.kind === 'joke' ? taste.humor : taste.sincere;
    const good = Math.random() < 0.35 + w * 0.6;
    Game.later(1.8, () => {
      if (this.date !== D) return;
      if (good) { D.mood = Math.min(100, D.mood + 5); this.herSay(pick(DATE_REPLY[o.kind + 'Good']), 2.4); }
      else { D.mood = Math.max(0, D.mood - 3); this.herSay(pick(DATE_REPLY[o.kind + 'Bad']), 2.2); }
    });
  },
  renderReply() {
    const el = $('reply'), R = this.rep;
    if (!el) return;
    if (!R) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = '<span class="rpT">Reply</span>';
    R.opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'rpOpt'; b.innerHTML = `<span class="key">${i + 1}</span>`; b.append(o.text); b.onclick = () => this.reply(i); el.appendChild(b); });
  },
  // ---------- their lives: calls, missing you, word getting round ----------
  tick() {
    const now = this.clock(), day = Save.d.day || 0;
    if (this.lastDay === null) this.lastDay = day;
    if (day !== this.lastDay) {
      const n = day - this.lastDay;
      this.lastDay = day;
      for (const c of this.people) {
        if ((c.stage !== 'dating' && c.stage !== 'partner' && c.stage !== 'friend' && c.stage !== 'close') || now - Math.max(c.lastDate, c.lastCall) < 72) continue;
        c.rel = Math.max(0, c.rel - (c.kind === 'friend' ? 1 : 2) * Math.max(1, n));
        if (c.stage === 'partner' && c.rel < 12) { c.stage = 'ex'; HUD.toast(`${c.name}: "${pick(DATE_SAY.dumped)}"`, 'love'); }
      }
    }
    if (this.date || this.talk || this.ph || this.ring || Game.over || Game.state !== 'play' || Police.heatLevel > 0 || Missions.job || (Missions.active && !Missions.active.def.auto) || Acts.cur) return;
    for (const c of this.people) {
      if (c.jealous && now >= c.jealous.at) { const who = c.jealous.who; c.jealous = null; if (c.stage === 'partner') { this.ringFrom(c, 'jealous', who); return; } }
    }
    const h = Time.hour;
    if (h < 10 || h > 22) return;
    for (const c of this.people) {
      if (c.stage !== 'dating' && c.stage !== 'partner' && c.stage !== 'close' && !(c.stage === 'friend' && c.dates > 0)) continue;
      if (now - Math.max(c.lastDate, c.lastCall) < 26) continue;
      if (Math.random() > (c.stage === 'partner' ? 0.04 : c.kind === 'friend' ? 0.015 : 0.02)) continue;
      // what they'd like to do (that's on now)
      // (the helicopter now and then, not every time)
      const lk = id => (c.likes[id] || 1) * (id === 'fly' ? 0.8 : 1);
      const opts = DATE_ORDER.filter(id => this.actOpen(id) && id !== 'drive').sort((a, b) => lk(b) - lk(a));
      if (!opts.length) continue;
      this.ringFrom(c, 'out', opts[Math.random() < 0.6 ? 0 : Math.min(opts.length - 1, 1)]);
      return;
    }
  },
  // ---------- perks: what being with someone does for you ----------
  perkFrom(id) { return this.people.find(c => (c.stage === 'partner' || c.stage === 'close') && this.jobOf(c).perk === id) || null; },
  blips() {
    const b = [], D = this.date;
    if (D) {
      const fr = D.c.kind === 'friend', G = fr ? '★' : '♥', K = fr ? '#3fc1a5' : '#ff5c9a';
      if (D.ph === 'pickup' || D.ph === 'door' || D.dest === 'home') b.push({ x: D.c.home.ox, z: D.c.home.oz, glyph: G, color: K, name: `${D.c.name}'s place`, desc: fr ? 'Your friend' : 'Your date' });
      else if (D.dest === 'mine' && typeof EST !== 'undefined') b.push({ x: EST.front.x, z: EST.front.z, glyph: G, color: K, name: 'Your place', desc: `With ${D.c.name}` });
      else if (D.dest === 'venue' && D.venue) b.push({ x: D.venue.x, z: D.venue.z, glyph: G, color: K, name: D.venue.name, desc: `${DATE_ACTS[D.act].name} with ${D.c.name}` });
      else if (D.dest === 'fly' && !(D.car && D.car.t.air)) { const s = this.heliSpot(); if (s) b.push({ x: s.x, z: s.z, glyph: G, color: K, name: 'Your helicopter', desc: `A helicopter ride with ${D.c.name}` }); }
    }
    for (const c of this.people) if (c.stage === 'partner' && (!D || D.c !== c)) b.push({ x: c.home.ox, z: c.home.oz, glyph: '♥', color: '#ff8fb8', small: true, name: `${c.name}'s place`, desc: `Your ${this.pron(c).gf}` });
    return b;
  },
  // the card under the mission sign: what's next, and how it's going
  card() {
    // (V59: the same card for a night out with a friend, and for chasing down a thief)
    const D = this.date, el = $('dateCard'), info = D ? null : People.card();
    if (!D && !info) { if (!el.hidden) el.hidden = true; return; }
    if (el.hidden) { el.hidden = false; this.cardT = 0; }
    this.cardT = (this.cardT || 0) - 1;
    if (this.cardT <= 0) { this.cardT = 12; const m = HUD.el.mission; el.style.top = !m.hidden ? (m.offsetTop + m.offsetHeight + 8) + 'px' : ''; }
    const fr = D && D.c.kind === 'friend', cls = 'datecard' + (info ? ` ${info.cls} nobar` : fr ? ' friend' : '');
    if (el.className !== cls) el.className = cls;
    const t = info ? info.title : fr ? `★ Out with ${D.c.name}` : `♥ Date · ${D.c.name}`, o = info ? info.obj : this.objective();
    if ($('dcTitle').textContent !== t) $('dcTitle').textContent = t;
    if ($('dcObj').textContent !== o) $('dcObj').textContent = o;
    if (D) $('dcMood').style.width = clamp(D.mood, 0, 100).toFixed(0) + '%';
  },
  update(dt) {
    if (Game.state !== 'play') return;
    this.updateTalk(dt);
    if (this.date) this.updateDate(dt);
    // stop the car: they want out
    const L = this.leaving;
    if (L) {
      if (L.v.removed || !L.v.paxLook) this.leaving = null;
      else if ((L.v.dead && (!L.v.t.air || L.v.onGround)) || (!L.v.dead && this.parked(L.v))) { const q = Peds.fromCar(L.v, -1, L.v.clearPassenger() || L.c.look, 'walk'); q.tag = null; this.leaving = null; }
    }
    // seeing you off in the morning, then in
    const B = this.bye;
    if (B) { B.t -= dt; if (B.p.removed) this.bye = null; else if (B.t <= 0) { B.p.state = 'goto'; B.p.target = { x: B.c.home.x, z: B.c.home.z, then: 'remove' }; this.bye = null; } }
    // the phone: it rings for a while, then stops
    const R = this.ring;
    if (R) {
      R.beep -= dt;
      if (R.beep <= 0) { R.beep = 3; this.ringTone(); }
      R.t -= dt;
      if (R.t <= 0) { this.ring = null; R.c.rel = Math.max(0, R.c.rel - 2); R.c.lastCall = this.clock(); HUD.toast(`Missed call from ${R.c.name}`, 'love'); }
    }
    if (this.ph && (this.ph.t += dt) > 1) { this.ph.t = 0; $('phClock').textContent = this.hhmm(Time.hour); }
    if (this.rep && ((this.rep.t -= dt) <= 0 || !this.date || this.talk || this.ph)) { this.rep = null; this.renderReply(); }
    this.tickT -= dt;
    if (this.tickT <= 0) { this.tickT = 3; this.tick(); }
    this.card();
  },
};
const _dv1 = new THREE.Vector3(), _dv2 = new THREE.Vector3();
// what the rest of the game asks: a perk from someone you're with
Perks.has = id => !!Dating.perkFrom(id);
Perks.who = id => { const c = Dating.perkFrom(id); return c ? c.name : null; };
// ---------- the guests at your parties and on the sunset cruise (V57): mostly women, dressed for a night out ----------
const PARTY_COLS = ['#c0392b', '#141414', '#d4af37', '#1e7a5a', '#e2337a', '#f2efe6', '#2d4fa1', '#7a1f3a', '#c8c8d0', '#ff6a3a', '#5a2a8a', '#e8a33a'];
function partyLook(opts = {}) {
  const R = Math.random, pk = a => a[Math.floor(R() * a.length)];
  const fem = opts.fem !== undefined ? opts.fem : R() < 0.8;
  const age = 0.05 + R() * (fem ? 0.27 : 0.35);
  // (by the pool, on the sun deck: swimwear)
  if (opts.swim) {
    const L = beachLook(R, fem, 2);
    L.age = age; L.glasses = R() < 0.3;
    if (fem) { L.curvy = +(0.5 + R() * 0.5).toFixed(2); L.makeup = 0.45 + R() * 0.3; L.hairStyle = pk(['long', 'long', 'wavy', 'curly', 'bun', 'ponytail', 'lob']); }
    return L;
  }
  const look = { fem, age, wealth: 2, hat: false, cop: false, glasses: false, carry: null, phone: false, noPhone: true, backpack: false, shorts: false, hoodie: false };
  if (fem) {
    const col = pk(PARTY_COLS), r = R();
    // a short dress; a crop top and a mini; a dress to the knee; a crop top and fitted trousers
    if (r < 0.42) Object.assign(look, { shirt: col, dress: true, skirt: 'mini', topKind: 3, sleeve: -0.12, neck: pk([2.35, 2.35, 1.35]), hemY: 0.9, pantLen: -1, jacket: false });
    else if (r < 0.7) Object.assign(look, { shirt: col, skirt: 'mini', skirtCol: pk(['#141414', '#141414', '#f2efe6', '#5a1a24', '#c8c8d0']), topKind: 3, sleeve: -0.12, neck: 2.35, hemY: 1.15, pantLen: -1, jacket: false });
    else if (r < 0.86) Object.assign(look, { shirt: col, dress: true, skirt: 'knee', topKind: 3, sleeve: pk([-0.12, 0.22]), neck: 2.35, hemY: 0.9, pantLen: -1, jacket: false });
    else Object.assign(look, { shirt: col, skirt: null, pants: pk(['#141414', '#f2efe6', '#5a1a24']), topKind: 3, sleeve: -0.12, neck: 2.35, hemY: 1.15, jacket: false });
    look.hairStyle = pk(['long', 'long', 'wavy', 'wavy', 'curly', 'lob', 'bangs', 'ponytail', 'bun']);
    look.shoe = 'flat';
    look.makeup = 0.5 + R() * 0.3;
    look.lips = pk(['#a8323a', '#b8323a', '#c0485a', '#8a1f2a', '#d0607a']);
    look.curvy = +(0.5 + R() * 0.5).toFixed(2);
  } else {
    Object.assign(look, { shirt: pk(['#f2efe6', '#141414', '#1d2c4a', '#6b5a44', '#2a3a2a']), pants: pk(['#16171a', '#23304a', '#c9b896', '#e8e6e0']), bottomKind: pk([0, 1, 1]), jacket: R() < 0.35, jacketCol: pk(['#141414', '#1d2c4a', '#6b5a44']), shoe: pk(['dress', 'sneaker', 'boot']) });
    if (!look.jacket && R() < 0.5) Object.assign(look, { collar: true, neck: 3.08, topKind: 1, sleeve: pk([0.22, 1.02]) });
  }
  return fillLook(look);
}
