# COMEDY: the identity of ROOMATE

The founder's comedy library of 14 December (`docs/refs/chat-prompts/2026-12-14-comedy-chaos-scenario-library.md`, 130 scenarios, word for word) is not a content list. It is the game's identity. This document turns it into a system that plays, owned by the three agents, built in waves.

The one-line test for every bit, every screen and every character: **would a player clip this and send it to a friend?**

---

## 1. What we understood, read deep

Read the 130 scenarios together and the same few shapes come back again and again. The founder is not asking for 130 jokes. He is asking for a **sitcom engine**: characters with strong wants, a flat that forces them together, and a camera that catches the moment the want collides with somebody else's.

What makes each of his scenarios funny is never the line alone. It is:

1. **A want the audience can see.** The raccoon wants the chicken. We watch him want it.
2. **The catch.** Somebody walks in. The timing is the joke.
3. **The face.** A freeze, a look, sauce all over his mouth while he hides the plate.
4. **The excuse.** Worse than silence. "Food poisoning doesn't respect office hours."
5. **The room reacts, each in character.** The Boss Lady calls a meeting. The Influencer films it.
6. **It sticks.** Tomorrow the fridge has a lock on it, and everyone calls him the 3am chef.

Step 6 is what separates a funny game from a joke book. The flat remembers.

He says it plainly: "not a collection of static dialogue cards" and "personalities obvious from their actions, not their descriptions". So the comedy is **staged in the 3D world first**, and the words come second, as bubbles over heads.

### How this sits with rules we already have

- **"Every scene has an opportunity for humour"** sits fine beside the 10 December rule that **comedy needs contrast**. An opportunity is not a forced joke, and he says so himself. The bit director keeps quiet stretches. A flat that is funny every ten seconds stops being funny.
- **Money is never faked in a joke.** That rule stands (`packages/content/src/humour.ts`). A bit may _cause_ a real economy event: the burnt pan costs a real pan, and the crypto raccoon spends real rent money through the real ledger. A bit may never _announce_ money that did not move. The "limited-edition banknote" (#26) works because the cashier refuses it: no money moves at all.
- **Crime is always caught, and never pays.** Shoplifting, the car (#25), the interrogation and the prison scenes stay in. They are slapstick, the raccoon always loses, and there is never a weapon, an injury or a real-world method. The police are polite. The lock-up is a comedy of routine (#90, #91).
- **Global game.** Football is global. Snow comes from the weather system. No country, slang, brand or meme that will date. Every excuse must survive translation, so a joke is built on the situation, not on wordplay.
- **No humour at anyone's expense for who they are.** Ladies' night, the boyfriend inspection and the gossip corner are about the _situation_ (a closed door, a nosy flatmate, a leak), never about what men or women are like.

---

## 2. The cast, and the ruling on the Boss Lady

The library leans on a **female Boss Lady** who "believes she runs the entire apartment". Flat 3B today is the Boss (him, gold chain, approved T-pose, preserved), the Bill-Payer and the Freeloader.

**Ruling (main coordinator, delegated):** the Boss Lady **moves in**, and the Boss stays. Two self-appointed heads of one flat is the best comedy engine in the whole library. Her line, "Excuse me. Who appointed you?", lands hardest when it is aimed at _him_, and "You appointed yourself!" is the flat's verdict on both of them. Flat 3B becomes four:

| Flatmate                | What they want                              | Their move when food goes missing                   |
| ----------------------- | ------------------------------------------- | --------------------------------------------------- |
| **The Boss Lady** (new) | Order, respect, the remote                  | Calls an emergency house meeting                    |
| **The Boss**            | To be the boss, without paying for it       | Claims he saw it coming, and appoints himself judge |
| **The Bill-Payer**      | The receipts to add up                      | Quietly buys a fridge lock. The sensible one.       |
| **The Freeloader**      | Everyone else's food, and the dog's freedom | Denies everything, mouth full                       |

The street cast join a bit when it happens near them: the Gym Bro demands compensation in protein, the Influencer films everything, the Crypto Degen calls the flat early investors, the Night Owl is up at 3am anyway. They already exist in `characters.ts`, and the library gives each one his scenarios (#46 to #54).

**Her look:** until a sheet is approved, she is built from our own raccoon body with the wardrobe system: reading glasses on a chain, a cardigan, a clipboard and a whistle. That makes her readable at phone size. A proper Meshy model follows a character sheet the founder approves. It is one model, inside the standing 500-credit raise, logged before spending.

**The dog belongs to the Freeloader** (B, "irresponsible"). It is the ruling of A-069: a real dog on four legs, not a dog-person. If no CC0 animated dog can be fetched without an account, World builds one in code, the way the vehicles are built: a chunky low-poly body with procedural walk, trot, sit, shake, beg, bark, steal, run-with-item and lick. A code-built dog moves better than a mis-rigged download.

---

## 3. The engine: the Bit

A **bit** is one comic scenario. It is data in `packages/content/src/comedy/` and runs on a pure, seeded engine in `packages/sim/src/comedy/`, decided on the server like everything else. It is the third member of the family:

- **Event** (`events.ts`): weather. It happens to the flat.
- **Confrontation** (`journey/confrontations.ts`): a person, face to face, about something you did.
- **Bit**: a staged scene with a want, a catch, a choice and a ripple. It may _end_ in a confrontation and it may _come from_ an event, but it is the only one of the three that is directed and staged in the world.

### 3.1 The shape of a bit

```
BitDef
  id, family (kitchen | dog | street | chores | clash | weather | social | work | trouble | sport | sick | travel | random)
  roles: culprit, owner/victim, witness?, authority?, bystanders?   ← cast by personality fit, never hard-wired
  when: hours, place kinds, weather, needs (hungry at 3am), items present (someone else's labelled food),
        relationship state, memory (he did it last week)
  beats: [ go-to, sneak, open, eat, freeze, hide-behind-back, look-at, say, emote, slip, fall, chase,
           shrug, point, argue, film, walk-out, … ]                  ← stage directions, not prose
  catch: who walks in, and when                                      ← the timing is the joke
  choices: the five-way template (below), shown to whoever is the player in the scene
  reactions: per personality, per choice                            ← §3.3
  ripple: needs, cash (real ledger only), eviction risk (landlord patience), relationship, flat memory
  callbacks: lines and props that come back on later days            ← §3.4
```

### 3.2 The five-way choice

The founder's own five replies to being caught at 3am are the template for every bit in which the player is the one caught:

1. **Own it.** Apologise and put it right. Safe, costs pride, mends the relationship.
2. **The excuse.** A ridiculous one, drawn from the bit's pool. It is rolled against the room. A good roll gets a laugh and a let-off. A bad one makes it worse and becomes a nickname.
3. **Blame someone.** Point at a flatmate. It lands, or it backfires and they find out by evening.
4. **Bolt.** Run with the food. A chase on the flat's real navmesh, and the dog joins in.
5. **Make amends.** Cook breakfast. It costs real food from the larder and buys a lot of goodwill.

Not every bit offers all five. The pattern is always **an honest way, a funny way, a sneaky way, a physical way and a generous way**. When the player is the _victim_ or the _witness_, the five turn round: **confront, film it, snitch, join in, let it go**.

### 3.3 Reactive casting: the same moment, a different room

The founder's section 3 is the heart of it. Each personality has a **reaction table**, keyed by what just happened (a theft, a mess, a noise, someone caught, someone lying) and how the culprit answered. That gives _people × moments_ without writing _people × bits_:

| Moment: food stolen | Boss Lady               | Boss                   | Bill-Payer         | Freeloader            | Gym Bro                      | Influencer |
| ------------------- | ----------------------- | ---------------------- | ------------------ | --------------------- | ---------------------------- | ---------- |
| reaction            | Emergency house meeting | Appoints himself judge | Buys a fridge lock | Denies it, mouth full | Demands protein compensation | Films it   |

The reaction is chosen from who is **actually in the room**, so four flatmates and a passer-by make a different scene every time. That is the replayability he asks for in section 4.

### 3.4 The flat remembers: callbacks and running gags

Every bit leaves a mark in **flat memory** (it extends `packages/sim/src/ai/memory.ts`):

- **Nicknames.** "The 3am Chef", "Smoky Flavour", "Captain Sharing". They show on the phone's group chat and in the humour engine's lines. They are earned, never assigned.
- **Physical scars on the flat.** A padlock on the fridge. A rota on the whiteboard in the Boss Lady's handwriting. Pink socks drying on the radiator. A "NO" sign on the thermostat. They stay for days and are the cheapest storytelling we have.
- **Escalation.** The second 3am raid is harder: the Bill-Payer has a camera on the fridge. The third time, the Boss Lady holds a trial in the living room.
- **Payoffs.** Socks missing on Monday turn up under _his_ bed on Thursday (#36). The remote is in the fridge (#118). Setups and payoffs across days is how a sitcom makes a week feel written.

### 3.5 Pacing: the bit director

- One director per flat. It is seeded, so two players watching the same flat see the same bit.
- At most a few bits a day, with real quiet between them. Never during a critical moment: rent due, the landlord at the door, a player in a menu.
- It prefers bits that **use what is already happening**. He _is_ awake at 3am and _is_ hungry, and _there is_ labelled food in the fridge. A bit is the flat's natural life tipped over the edge, never a cutscene dropped in.
- **Online play: real players are cast first.** If you and your friend share a flat and he eats your pizza, _you_ are the owner and _he_ is the culprit, and the five-way choice goes to him while the reaction choice goes to you. This is where the clips come from.

---

## 4. Presentation: comedy you can see

Everything stays landscape-first, with controls on the edges and the middle of the screen kept for the scene.

- **Bubbles over heads.** Short, in the game's own panel style, readable at 844x390, and never more than twelve words. A bubble belongs to the person, not the screen.
- **Emanata, our own drawn set.** Sweat drops, a stress cloud, a lightbulb, a question mark, an exclamation mark, stars after a fall and a smoke curl. They are cheap, readable at phone size, and they put feeling on a face that cannot move yet.
- **Faces.** Phase 1 is body and emanata: head tilt, ears flat or up, tail puffed, a freeze pose, a slump. Phase 2 is a face layer: swappable eye and mouth decals on the muzzle (wide, narrow, guilty side-eye, chewing, open-mouth shock), driven by the same mood the AI already keeps. The approved T-poses are untouched. This is a decal over the face, not a new head.
- **The catch cam.** At the catch, the camera punches in on the culprit's face for about a second. The world goes on, the sound drops to one comic sting, then the camera pulls back to show the room. It is the one cinematic move a bit gets, and it is what makes a clip.
- **The choice sheet** slides in from the right edge with the five answers, each a full-width button inside the thumb arc. Pick one and the sheet leaves at once, so the scene plays. No card sits in the middle.
- **Sound.** One sting family for comedy: the catch, the fall, the reveal and the sad trombone (our own, never a sample from a show). Controls stay silent, as ruled.
- **Clip it.** Every bit records its own event log, which the deterministic sim can replay. A **Clip it** chip appears on the edge for a few seconds after a bit. Tap it to re-stage the last bit from its log with the catch cam, record the canvas (MediaRecorder), and share or save it with the ROOMATE frame. Clips are small, need no server video, and are the growth loop he asks for: "players share clips of ridiculous moments".
- **The Flat Chat.** The phone's group chat lives on the bits: the Boss Lady posts the rota, the Influencer posts "the clip", and the Bill-Payer posts the fridge-lock receipt (a real purchase, real figure). Most of the week's comedy is told twice, once in the flat and once in the chat, which is how a real flat is.
- **Episode card.** At day end the recap gets a title from the day's biggest bit, "Day 14: The Milk Situation", and the nicknames earned that day. It is never named after a real show.

---

## 5. Waves: what gets built first

**Wave 1: the kitchen at 3am and the flat's own week.** It needs only the flat, the four flatmates and props we can build in code. It proves the engine end to end: data, director, staging, choice, reactions, memory and the clip.

| #     | Bit                                     | Comic device it proves                   |
| ----- | --------------------------------------- | ---------------------------------------- |
| 1+4   | The midnight kitchen thief (sauce face) | Caught red-handed, evidence on the face  |
| 3     | The last slice                          | Standoff, the fake phone call            |
| 5+130 | The midnight chef / the toast alarm     | Escalation into the whole flat waking    |
| 6     | The missing milk                        | Blame chain, then the payoff             |
| 34    | The invisible cleaner                   | Pretend work                             |
| 37    | The bathroom occupation                 | Queue, occupation                        |
| 38    | The fake chore completion               | Lie on the rota, caught by the rota      |
| 39    | The rubbish argument                    | Arguing longer than the job              |
| 42+44 | The Boss Lady's inspection and meeting  | Authority, "Who appointed you?"          |
| 57    | The thermostat war                      | Secret escalation across a day           |
| 70    | The gossip leak                         | Spread through the flat chat             |
| 117   | The wrong bedroom                       | Sleepy body comedy                       |
| 118   | The remote in the fridge                | Mystery with a payoff                    |
| 120   | The fake phone call                     | The dodge, caught by a dark screen       |
| 122   | The snorer                              | Everyone moves rooms                     |
| 127   | The mysterious smell                    | Investigation, reveal under the bed      |
| 129   | The delivery argument                   | Nobody pays: a real order, a real figure |

**Wave 2: the dog and the street.** The dog (B, #11 to #22) as soon as it walks. The street and shops (C, #23 to #33) use the shop counters, the security guard and the self-checkout. Winter (F, #55 to #62) is driven by the weather system.

**Wave 3: life outside.** Social and dating (G), school and work (H), nightlife and trouble (I), sport (J), the Mend (K) and travel (L), each in the place already built for it: the club, the lock-up, the pitch, the Mend, the airport.

**Wave 4: everything else,** plus player-made bits: pranks between real players, staged through the same engine.

---

## 6. Extending the library: twenty more, in the same spirit

These are new scenarios to sit beside the founder's, each written for something the game already has:

1. **The lift speech, part two.** The Caretaker finally fixes the lift (#128) and gets stuck in it himself. The flat talks him through it on the intercom, badly.
2. **The parcel thief.** A parcel sits in the hall. Three raccoons circle it all day. It was addressed to the dog.
3. **The labelled food war.** Every item in the fridge gets a name label. Then labels on the labels.
4. **The rent-day vanishing act.** The landlord knocks. Three raccoons hide in places too small for them, and the tail is always out.
5. **The Wi-Fi password.** The Tech Bro changes it to a riddle and charges a "tip" for the answer. The flat votes him out of the router.
6. **The candle-lit power cut, part two.** The power comes back mid-argument. Everyone was wearing face masks.
7. **The inheritance.** The Freeloader announces a rich uncle. He arrives, and he is also a freeloader.
8. **The moving-in day.** A new flatmate arrives. Everyone performs being a perfect household for exactly one hour.
9. **The house plant.** One plant, four owners, four watering schedules. It drowns. A funeral is held.
10. **The group photo.** Ten attempts. Someone blinks, the dog walks through, the Influencer retakes "one more".
11. **The meter reading.** The Meter Man arrives the morning after the thermostat war (#57). The flat's faces when he reads the number.
12. **The noise-cancelling lie.** One raccoon claims headphones, but he heard everything and quotes it back at dinner.
13. **The diet coach.** The Gym Bro takes over the fake dieter (#10) and the fridge gets a timetable.
14. **The lost key.** Locked out at night in slippers. Climbing in through the window, the Boss Lady is waiting with tea.
15. **The pet sitter.** The Freeloader "lends" the dog to a passer-by for a day and brings back the wrong dog.
16. **The dress-code door.** The Bill-Payer's spreadsheet night: everyone must bring a receipt to get in.
17. **The secret santa.** The Freeloader draws himself and buys himself a present on the flat's kitty. The kitty is real, so the money moves in the ledger and gets caught there.
18. **The ghost.** The Night Owl's late-night furniture moves (#51) convince the flat the place is haunted. A séance. He is under the table.
19. **The selfie-stick incident.** The Influencer films a "flat tour". Every room behind him is mid-disaster.
20. **The eviction rehearsal.** After a bad week the Boss Lady runs an eviction drill. Everyone packs. The landlord was only dropping off a parcel.

## 7. Suggestions beyond scenarios

- **Fridge labels and the fridge lock as real items:** buyable, placeable, and read by the bits. A lock changes which bits can fire.
- **A house-rules whiteboard in the flat** that the Boss Lady writes on after meetings, diegetic and drawn in the room.
- **An excuse meter:** how believable an excuse is depends on who hears it and your history with them, so the same excuse works on the Freeloader and dies on the Bill-Payer.
- **A trust stat per pair:** a lie that lands spends trust, and the truth after a lie earns some back. It turns the comedy into a relationship system.
- **House votes:** real players vote at the Boss Lady's meetings (fine, chore, eviction warning). Majority rules, and the result is real.
- **A blooper reel at the end of the week:** the five best bits, auto-cut from their logs, shareable as one clip.
- **Reaction emotes for players,** the same emanata set on a radial: facepalm, slow clap, shocked paw.
- **A comedy-timing pass on all existing systems:** every fail state (burnt food, broken item, missed rent) gets one visible beat, not just a number.

---

## 8. Who builds what

Three agents, from now. Each keeps the four-size screenshot rule and the beside-the-reference check.

- **Systems: the engine.** `packages/content/src/comedy/` (bit defs, roles, the five-way template, reaction tables, excuse pools, nicknames) and `packages/sim/src/comedy/` (casting, director, beat runner, choice resolution, ripple through the real needs, economy, patience and relationships, flat memory and callbacks, clip event log). Server protocol with zod and nothing priced on the wire. Wave 1's seventeen bits as data, each with a test that it can fire, be answered all five ways, and leave its mark.
- **World: the staging.** Comedy body language: sneak, freeze, hide behind the back, chew, slip, fall, get up "on purpose", chase, point, shrug, argue, walk in and walk straight out, film. The emanata in world space. The face decal layer. The Wave 1 props in code: sauce on the face, the milk carton, the pizza box and last slice, the smoke alarm, the remote in the fridge, the sock pile, the fridge lock, the whiteboard rota and the thermostat. The Boss Lady's look. The dog, real or code-built.
- **Screens: the presentation.** Bubbles, the catch cam, the five-way choice sheet from the right edge, the consequence chips, **Clip it** (replay from log, record, share), the Flat Chat posts, the nicknames on profiles and the episode card at day end.

Every bit is done when it plays in the running game at four sizes, is funny without its text (watch it muted), and the flat remembers it the next day.
