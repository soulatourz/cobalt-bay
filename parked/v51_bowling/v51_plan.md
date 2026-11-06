# V51 plan: the bowling alley (working notes, not shipped text)

Goal: a bowling alley you play in like a real one: rent shoes at the counter, get a lane, pick a ball off the rack,
bowl ten frames with the score up on the screen over the lane, against a friend or a stranger, with people bowling
on the other lanes, the bar and the arcade corner, the noise of the pins.

1. The building: a big low mid-century box on a lot of its own with parking in front (east side, an 'O' block like
   the market's), a tall googie sign out front with a giant pin and the name (original, e.g. "STARLITE LANES"),
   glass doors, neon.
2. Inside: twelve lanes side by side (maple with the arrows and dots, gutters, the foul line), the pin decks with the
   pinsetters' masking units over them (lit, painted), the ball returns between pairs of lanes, the settees and
   scoring consoles behind them with a screen over each pair, the concourse, the counter (shoe rental: shelves of
   shoes in pairs), the ball racks, the bar with stools, an arcade corner (a few cabinets, a claw machine), carpet
   with a cosmic pattern that glows under black light at night ("cosmic bowling" after nine: lights down, neon).
3. The game: real pin physics on the deck (ten pins, each a body on the lane that the ball and the other pins knock
   over, falling and sliding), the ball rolling with a hook (it skids, then hooks into the pocket), the pinsetter
   sweeping the deadwood and setting a new rack, the ball coming back up the return. Scoring by the rules: strikes,
   spares, the tenth frame.
4. You: at the counter ($5 shoes, $6 a game), the shoes changed on the settee, a ball from the rack (8 to 16 lb,
   colours), on the approach: aim (where you stand, where you aim along the arrows), the power and the spin, then
   the four-step approach and the release, the camera following the ball down. E skips the opponent's turns.
   Opponents: a friend you call, or someone from the bar who'll play you (their own skill).
5. NPCs: groups on the other lanes bowling whole games (the same physics, simplified when you're not watching),
   cheering strikes, high fives; people at the bar; kids at the arcade in the day.
6. Tests: test/bowling.mjs (the building, the lanes, a strike, a spare, a split, scoring, a full game against a
   stranger, the NPC lanes), then the core regression.
