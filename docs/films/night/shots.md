# The City Never Sleeps: shot list

Branch `t23-film-night`, with t23-films up to c2838bbb6. 24 frames a second, 16:9. The cut is 94.95 s (`tools/film/night/edit.ts`); the long cut reuses the same takes. Shots, marks and lenses are in `tools/film/night/shots.ts`, which wins wherever this page says otherwise.

## The story, in five lines

1. In 3B live the Boss, the Bill-Payer, the Freeloader and the Boss Lady. Two friends have come round for a night out: Gym Bro, and the Night Owl, who works nights, came too early and is asleep on the sofa: "Wake me at the club."
2. Nobody wakes him. Food on the Row, the rope, the drained pool, the photo. The photo has a gap exactly his size.
3. It goes wrong at the last train: Gym Bro's bag gets on and he does not. He finds the others on the map, takes a taxi, and walks into a friend's home, where the bag has his chair. The fifth cup stands full.
4. Four o'clock. No taxis. They walk home in the snow, and nobody has a key.
5. The door opens from the inside, and not by anybody who lives there. The Night Owl, wide awake, ready to go out: "Night time. Finally. My hours."

FOMO is the Night Owl's: the gap, the full cup, the phone that buzzed. The viewer has seen everything he missed. Nothing on screen says so.

## What is true in the game, checked in its own data

- The Night Owl and Gym Bro are friends, not roommates (`FLATMATES` in `packages/content/src/roommates.ts`). At Glasshouse, Gym Bro is the Tech Bro's guest, which is why his bag is at home there. On an ordinary night the game has the Night Owl awake at Studio 12A; a friend asleep on the flat's sofa is staged for the film.
- Number 14's street door is one fixed piece and cannot open (`check`). Shot 17 is the flat's own front door, from inside. The four are heard at the street door in shot 16, so shot 16 ends as somebody lets them up and 17 begins on the landing. What stands behind the flat's door is still being looked at.

- The Deep End opens 22:00, on Fairlight Square, about 90 m from Number 14. So the club comes before the train.
- The friend's home is Glasshouse, Fern Close, Larkhill (host: the Tech Bro, being built by `check`, in until 03:00). The last Copper Line train to Larkhill leaves Riverside Central, platform 1, at 00:30; its doors start to close at 00:28.68 (`tailwayPlatformShow`). Shot 10 is that train, on that platform, so the sign is true.
- A taxi to Glasshouse after midnight: 38 Coin from the Row, 15 minutes, 14 of them waiting, as the map says in the shot (43 from Riverside Central by `waysTo`). He arrives after the others, never before.
- At 04:00 the map answers "No taxis now. First taxi 05:00." and offers "The long walk home ... Your feet will write a complaint.", free. That is a joke the game already tells.
- **The map has no marker for friends.** It shows the player's own face, trains, trams and the Loop bus. The live marker in this film is Gym Bro's own face on his own trip. Friends' faces are not drawn, unless the game gets them first.
- **Riverside Central cannot be stood in from the map.** His trip starts from the Row, at the end nearest the station. The film cuts from the platform to the map and claims nothing in words.
- In winter the light runs ahead of the clock: gold from 15:30, last sun 17:14, full night about 18:45. "Dusk" is therefore 16:45 to 17:15, not 18:00 as in the old film.

## The short cut

Lines are existing takes; no new voice. Lens is the vertical field of view. "Must not" is what the check looks at.

| #   | Id              | s           | Clock, place                                            | Action, start to end                                                                                                                                                                                                           | Lens                                                                               | Sound and line                                                                                                            | Must not                                                                                                                              |
| --- | --------------- | ----------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | hook-photo      | 3.2         | 23:30, the Deep End, by the pool                        | Four raccoons already laughing, squeezed to the left. White flash. It becomes a photo print, and the push-in is on the empty right half                                                                                        | 35, still, then a slow push on the print                                           | Bass cuts dead on the flash. Boss F2-30 "Everybody say rent!"                                                             | Heads in one another; green faces; mouths wide in the frozen frame                                                                    |
| 2   | plan            | 8.0         | 17:05, the flat's living room                           | Boss counts the plan on his fingers, three listen in front of the door. Turn: the Night Owl on the sofa, one eye open, shut again. They look at each other and walk out quietly. The door clicks. His phone stays on the table | 40 wide; 30 on Boss; 30 on the Owl                                                 | Boss F2-42 "Plan. Home by one." (F2-01, trimmed); Owl F2-19 "Wake me at the club." Latch, then quiet                      | Sofa through the sleeper; tiptoe slide; a shut door walked through                                                                    |
| 3a  | row-out         | 3.2         | 17:10, Market Row                                       | The four come down the Row together in the last sun, all four faces to us                                                                                                                                                      | 38, low, going back before them                                                    | Street bed, a busy crowd, snow                                                                                            | The parked red car; a rider in front of them                                                                                          |
| 3b  | row-play        | 3.2         | 17:10, Market Row                                       | Real play: interface on, thumb on the stick, Gym Bro trots along the busy Row                                                                                                                                                  | The game's own camera                                                              | Street bed                                                                                                                | Empty pavement; a passer-by through him; a coach card on screen                                                                       |
| 4   | sample          | 6.7         | 19:00, Long Pull, the noodle bar in the Glasswharf mall | Freeloader holds a whole steaming bowl and eats while he asks. Bill-Payer looks at the bowl, at him, at nobody                                                                                                                 | 40 two-shot; 34 on Bill-Payer                                                      | F2-40, F2-41, then Bill-Payer F2-07 "Put it on my tab. Like everything."                                                  | Bowl through the paws; an empty room; a diner's face over theirs                                                                      |
| 5   | rope            | 6.6         | 22:10, the Deep End's door                              | A queue down the pavement. Boss walks past all of it to the rope. The door host looks at him, at the list, at him                                                                                                              | 40 track along the queue; 28 on faces                                              | Boss F2-20, Bill-Payer F2-21, Boss F2-22 "There is always a list." Muffled bass                                           | Rope through legs; backs of heads while speaking; host without a face                                                                 |
| 6   | drop            | 2.6         | 22:15, inside                                           | The door opens on the drained pool, full, beams turning. The bass lands on the cut                                                                                                                                             | 45, crane down from the steps                                                      | The music's one drop                                                                                                      | Dancers in one another; black corners                                                                                                 |
| 7   | dance-off       | 4.6         | 22:40, the pool floor                                   | A ring has opened. Gym Bro dances with total belief. Bill-Payer holds everybody's coats                                                                                                                                        | 35 low; 28 on his face                                                             | Gym Bro F2-26 "Dance-off. Winner never pays rent."                                                                        | Ring standing still; feet through tiles; green light on faces                                                                         |
| 8   | photo           | 6.6         | 23:30, by the pool                                      | Boss herds them. Without a word they leave a space at the end. Flash. Gym Bro is mid-kick in it. Boss lowers the phone                                                                                                         | 35; 28 on Boss; 28 on Gym Bro                                                      | F2-29 "Group photo! Everybody in!", F2-31 "Again. Without the dance.", F2-32 "That was without the dance."                | Pose clips meeting in the middle; phone floating                                                                                      |
| 9   | unread          | 2.6         | 23:31, the flat                                         | Same frame as the sofa in shot 2, now night. The phone lights the ceiling, buzzes, creeps towards the edge of the table. He turns over                                                                                         | 35, still                                                                          | Three buzzes in an otherwise silent room, fridge hum                                                                      | Phone with no light on anything; sleeper's arm through the cushion                                                                    |
| 10  | last-train      | 8.0         | 00:28, Riverside Central                                | They run. Bag first, then three. The doors shut on nobody, a clear metre in front of Gym Bro. Bill-Payer's face at the glass, inside. The train goes; he is left with his own reflection                                       | 40 platform; 30 inside, on her face; 40 wide for the empty platform                | Boss F2-14 "Doors are closing. In!"; Bill-Payer F2-16 "Your bag is in. You are not." Train away, then one far clock       | Anybody through the train's edge, a leaf or each other: the founder's first fault. Three board through three clear doorways, one each |
| 11  | map             | 5.8 of 14.5 | 00:30, on his phone                                     | Real play. The city map opens through its cloud onto the night city. Tap Glasshouse, Fern Close. The route draws. Taxi, Confirm. His face runs along the road across the city                                                  | Upright screen, filling the height, with the thumb; the blurred platform behind it | Taps only where the interface makes one; music returns under it                                                           | A thumb tapping nothing; a fare that does not leave the purse; a made-up friend's face                                                |
| 12  | bag-has-a-chair | 4.2         | 00:40, the friend's front door and room                 | The door opens from inside: Gym Bro, snow on his shoulders. What he sees: the others round the table, and his bag in an armchair with a drink in front of it                                                                   | 35 on him; 40 on the table                                                         | The bell, laughter that stops, then starts again                                                                          | Arm through the door; a knock that touches nothing                                                                                    |
| 13  | afters          | 4.8         | 02:30, the same home                                    | They are helpless with laughter over something we came in too late for. The lens goes past five cups, one full and cold, to the window and the city                                                                            | 35, one slow move                                                                  | Laughter, low music; it thins to nothing on the full cup                                                                  | Legs in the cushion; a table edge through a belly; a home that looks empty or blocky                                                  |
| 14  | no-taxis        | 2.6 of 9.5  | 04:03, the map                                          | "No taxis now. First taxi 05:00." The finger goes to "The long walk home"                                                                                                                                                      | The screen, close enough to read                                                   | One tap                                                                                                                   | Text under 14 px at the film's size                                                                                                   |
| 15  | long-walk       | 3.0         | 04:05, the Row asleep                                   | Four small raccoons in single file in fresh snow, one row of prints behind them. One window lit: 3B                                                                                                                            | 30, high and far, still                                                            | Snow hush, eight feet, no music                                                                                           | An empty city with no life at all: a fox-quiet cat, a bakery light, one early sweeper                                                 |
| 16  | the-key         | 9.6         | 04:20, Number 14's step                                 | Boss proud. Gym Bro, flat. Four pockets are patted. All look at Freeloader. Freeloader is pleased to help                                                                                                                      | 40 four-shot; 28 on each speaker                                                   | F2-33 "Home by one. As planned.", F2-34 "It is four.", F2-36 "Right. Who has the key?", F2-37 "We had a plan. Not a key." | Knees through the step; the shrubs across a face; an angry mouth too wide                                                             |
| 17  | his-hours       | 6.9         | the same moment, the flat's own front door              | The Owl first, wide awake, scarf on. Then the four outside, who have been up all night. Then his line, to us. Their faces fall; the Freeloader's does not                                                                      | 42 on him; 48 on the four; 44 on him; 48 on the four                               | Lock, door. Owl F2-09 "Night time. Finally. My hours."; Freeloader F2-35 "Same time tomorrow?"                            | The door leaf through anybody; a blank wall where the landing should be                                                               |
| 18  | end             | 4.2         | the end card                                            | The photo on the fridge. A raccoon drawn on a note in marker has been stuck in the gap. Then ROOMATE                                                                                                                           | Still, then the family's end card                                                  | Key-turn click                                                                                                            | "Coming soon", a price, "free"                                                                                                        |

Total 94.95 s. Order of difficulty: 10, 17, 8, 12, 5, 2.

Clock titles, small, lower left, in the game's own type: "17:05 Number 14", "22:10 The Deep End", "00:28 Last train", "04:20". They are the joke's clockwork ("Home by one") and all are the hour the set really runs at.

## For the long cut (2:20 to 3:20), from the same sets

- Home by one is a lie (F2-02), Who is paying (F2-03), It is always me (F2-04), added to `plan`.
- "That is a whole coffee" (F2-06) and "You cannot beat a raccoon at night" (F2-27) are the Night Owl's, who is asleep all film: not used.
- `gate`: Make it four. I know a way. / That is the staff gate. (F2-12, F2-13), Riverside Central's hall, full.
- `plus-one`: F2-23 to F2-25 at the rope. `waters`: Five waters. And a receipt (F2-28), the fifth water being the one nobody drinks. It sets up the full cup.
- `seat`: Is this seat free? / It is taken. Leg day. The bag needs a rest. (F2-17, F2-18), at the friend's table instead of on the train.
- `run`: Train in four minutes. Run! (F2-10) across the square. `ride`: the game's own train ride with the arguing pair.
- `whole-map`: the whole city lit at night, one slow lean, before the walk home.
- `morning`: the four asleep on one sofa at noon; the Owl, dancing alone, shot from outside the window.

## Old film 2 against the current game

| Old set                           | Verdict                                                                                                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hero-corner, walk-home            | Stage and marks were laid before the raised pavement, the new snow, the lamp by the zebra and the lighter stops. Marks and lenses again. Hours again: 17.5 was dusk, now it is nearly night |
| market-row                        | The stall's place comes from the market's data, but counters moved to the shopfront line. Marks again                                                                                       |
| station-hall, train-door          | Faults the founder circled. The one-door line-up is replaced: one doorway each                                                                                                              |
| train-seat, play-train            | Seats changed height and the sitting is new. Long cut only                                                                                                                                  |
| club-street, club-inside          | Hall kept; faces were green or dark in the last pictures. Light on faces to be judged first                                                                                                 |
| city, dusk, club and late aerials | Not used: they stop the story. One high shot (15) does their work                                                                                                                           |
| noodle-bar, pizza-room, lift-ride | Not used in the short cut                                                                                                                                                                   |
| cards                             | Replaced by the shared end card from `crew`                                                                                                                                                 |

## Needs from others

- **check:** the Glasshouse's host and welcome, and its light at 00:40 and 02:30. The host is met just inside the door; nobody opens a house door seen from outside, so shot 12 is filmed from the room.
- **check:** a street door at Number 14 that opens from inside with somebody in it (17). I found its data and no movement for it. If it cannot be done: we hear the lock on the four faces, and cut to the flat's own front door from inside the hall, with the Night Owl beside it.
- **crew:** a phone screen of the real game, upright, laid in a 16:9 frame (11, 14); a photo print from a rendered frame (1, 18); 24 frames a second.
- Settled by the lead: no made-up messages. The phone on the table lights up and buzzes itself towards the edge.

## Shared with The World

Agreed with `world`: the empty chair and the chair under the mirror ball are theirs. Ours are the photo with a gap, the fifth cup left full, the rope, the queue, the dance-off and the group photo. No empty chair is framed in this film.

## First stills, 22 December, on 4d522a6d1 (scouting, 960x540)

| Set                        | Seen                                                                                                                                                | Score today |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Flat, 17:05 (2, 9)         | Warm, dense, real materials; the four and the Owl read at once. Three stand too close together; the open front door shows a building, not a landing | 7           |
| Deep End, wide (6)         | The drained pool, the beams and the crowd read well. Too many backs and pink hats; the rider at the bar is green from helmet to feet                | 6           |
| Deep End, photo (1, 8)     | Composition works with the gap on the right. Faces too dark behind their glasses; a cyan shape on the Boss's chest reads as a second mouth          | 4           |
| Deep End, pool floor (7)   | Lens stood behind the pool's wall: my mistake, to be shot again                                                                                     | none        |
| Glasshouse, 00:40 (12, 13) | Real furniture, not blocky. Dark and cold: no lamp, no fire; a faceted yellow blob by the hearth, grey balls over the table                         | 3           |

Second round, the same evening:

| Set                         | Seen                                                                                     | Score |
| --------------------------- | ---------------------------------------------------------------------------------------- | ----- |
| The step, close (16)        | "We had a plan. Not a key.": he sits, the two stand over him, warm window behind         | 8     |
| The step, wide              | Everybody busy; a bollard in front, the group too spread. Lens moved                     | 6     |
| The flat, wide (2)          | The Boss speaks to us, warm and dense; the Freeloader was hidden behind him. Moved       | 8     |
| The photo (1, 8)            | The arm held out round nobody reads at once. A laundry basket came with a clip; clip out | 7     |
| The rope, wide (5)          | Snow, ropes, lit shops, a real queue                                                     | 8     |
| Coffee stall on the Row (4) | Bare boxes and a grey wall. Given up for the noodle bar                                  | 3     |
| Glasshouse, 02:30 (13)      | Still dark, on a build without `check`'s fire, steam and light                           | 3     |

Not looked at yet: the noodle bar, the walkers past the Late Shelf, platform 1, the map, the long walk, the flat's front door.

## Held

- **4, the noodle bar.** The mall's rooms have their ceilings since e4d129182 but are still sparse. No final take before the lead says the mall is done.
- **17, the flat's front door.** The landing behind it comes from `check` in the next hash. No final take before that.
- **10, 11, 14, the train and the map.** Fixed in c2838bbb6, not seen drawn yet.

## Rules learnt on the stills

- **No line-ups** (the lead, 22 December). In every group no two stand at the same angle, height or distance, each one is doing something, and somebody touches somebody.
- **Whoever speaks is seen.** The kit turns him to look just beside the lens from 0.3 s before his line until it ends (`tools/film/night/kit.ts`).
- **Walkers keep one even pace** (`walks` in the kit), so their legs go by the ground they cover and no foot slides.
- **One face light for all three films**, asked of `crew`: it follows the source we see. Until then no more light is added shot by shot.

- **Faces at eye level.** `proud`, `smug` and `laughing` lean the body back 24 to 36 degrees in all (`EXPRESSION_POSTURE`), made for the game's camera above. From a low lens the face is gone. Here: `cheeky`, `giggle`, `crying-laughing`, `deadpan`, `sleepy`, or the lens goes up.
- **The player is a raccoon too.** On the street the game draws the player, by default the Boss: he is put down with `spot=` behind the lens, or there are two Bosses.
- **The pavement with its snow is at 0.17 m**; a staged raccoon stands there, not at 0.
- **Clips that make a body grow** (`look-around`, `phone`, `dance`, `wave`, `carry`, `push`, `jump`): the kit refuses them. `sneak` lifts the Bill-Payer off the floor and is not used.
- **The street behind a lens is not empty**: a red car is parked at x -24 to -30, bollards stand at z 19.3. Walkers on the pavement keep to z 18.2 to 18.9.
