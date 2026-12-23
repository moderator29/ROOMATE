# The World: "Nearly there"

Film agent `world`, branch `t23-film-world`, 22 December 2026. First cut: 26 shots, 90 seconds, 24 frames a second. The code is `tools/film4/shots/`: the lens, the cast and the chair of every shot are a function of its own seconds.

## The story

The flat is one chair short for dinner. The Freeloader is sent to fetch one: 130 metres, two minutes. He says "Nearly there." and we see the whole world, morning to midnight, with a red chair in it.

**The thread** is one red school chair (`loft/chair-school`, a real piece of the game, painted a red that can be found from the air). It is in every place. It crosses snow, ice, a train, a mall, an airport, a beach and a dance floor.

**The map is the second thread.** Four times we go back to the real city map: he picks a place, the way draws itself, he sets off, and the next shot is that place. The light on the map tells the hour.

**The running line** is a caption. The Boss: "Where is the chair?" The Freeloader: "Nearly there." Each time he is further away.

**What makes a viewer feel left out, and is never said:** every place is already full and busy when the chair arrives. Nobody waits for it. He had the best day of anyone, and all he was sent for was a chair.

**The end joke.** Midnight. Everybody is asleep, one plate is kept for him, and there is a gap at the table. He puts the chair down in the gap, and sits. His phone lights up. The Boss, from the bedroom: "Where is the chair?" He is sitting on it. "Nearly there."

Agreed with the other films: the empty chair at a full table belongs to Meet the Roommates, whose morning can have this red chair at its table. The rope, the queue, the dance-off and the group photo at the club belong to The City Never Sleeps.

## Every place in the game, scored

The lowest of the eight lines is the score. "New" is a still shot on this branch today. "Old" is an earlier picture, which must be shot again before the place is trusted.

| Place                                                               | Can a player go there                        | Seen       | Score                      | In the film                                                    |
| ------------------------------------------------------------------- | -------------------------------------------- | ---------- | -------------------------- | -------------------------------------------------------------- |
| The Green, winter: lake, tubs on skates, duck queue                 | Yes                                          | new        | 9                          | Yes, twice                                                     |
| The Damp Biscuit, the cafe at The Green                             | Yes                                          | old        | 8                          | Yes                                                            |
| The city map, day and night                                         | Yes                                          | old        | 9                          | Yes, four times                                                |
| Market Row, street and shops                                        | Yes                                          | old        | 7.5                        | Yes: first shot and last street                                |
| Fairlight Square at night                                           | Yes                                          | old        | 8                          | Long cut                                                       |
| Market hall and the six shops                                       | Yes                                          | not yet    | ?                          | The Long Room, if its still is good                            |
| Flat 3B, Number 14                                                  | Yes, home                                    | old        | 7.5                        | The ending                                                     |
| Loft 3B                                                             | **No, shut**                                 | old        | 9                          | **No**: a player cannot get in. The first to add when it opens |
| Glasshouse, Fern Close: the Tech Bro's                              | Yes; the hosts are in 107203d72 from `check` | old        | 5 outside, ? inside        | Yes, inside                                                    |
| Number 4, Fern Close: the Shopkeeper's                              | Yes, the same                                | old        | 5 outside, ? inside        | Yes, supper                                                    |
| Studio 12A, Tern House: the Night Owl's                             | Yes, the same                                | not yet    | ?                          | No: Meet the Roommates has it                                  |
| Riverside Central, hall and platforms                               | Yes                                          | old        | 8                          | Yes                                                            |
| The train                                                           | Yes                                          | not yet    | ?                          | Yes                                                            |
| Glasswharf mall, inside                                             | Yes                                          | old        | 8                          | Yes                                                            |
| Glasswharf plaza, outside                                           | Yes                                          | old        | 4                          | No: flat white ground, a pink block, bare posts                |
| Forkyard, the food court                                            | Yes                                          | not yet    | ?                          | Long cut                                                       |
| Riverside International, hall and gate                              | Yes                                          | old        | 7.5                        | Yes                                                            |
| The plane's cabin                                                   | Yes                                          | not yet    | ?                          | Yes                                                            |
| Gull Point: beach, promenade, tram, bar                             | Yes, by plane                                | old        | 8                          | Yes                                                            |
| Gull Point harbour and yachts                                       | Yes                                          | old        | 8 outside, 5 in the saloon | Long cut                                                       |
| The Deep End, the club                                              | Yes, from the square                         | not yet    | ?                          | Yes                                                            |
| Lampside street                                                     | **No, shut**                                 | old        | 8                          | No, unless the lead says so                                    |
| The Mend, the hospital                                              | Yes                                          | old        | 6                          | No: bare floor, flat light                                     |
| Sports centre: gym, pool, hall                                      | To be checked                                | old        | 5                          | No: its page calls itself a stand-in shell                     |
| The parachute jump                                                  | To be checked                                | old        | 4                          | No: the ground is a pattern                                    |
| Tower Quay                                                          | **No, shut**                                 | old        | ?                          | No                                                             |
| Silk Walk, Old Lanes, Waterfront, Hillcrest, Linden Gate, Ring Road | **No, not built**                            | on the map | none                       | Only as they stand on the map                                  |

## The shot list

"HUD" means the real interface is on screen, with a thumb. "Bodies" is what `check` should look at first.

| #   | Shot            | Seconds | Place, hour                        | What happens, start to end                                                                                                                                                                                      | Lens                                           | Sound                           | Caption or line                                           | Bodies                                                      |
| --- | --------------- | ------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | `ridge`         | 4       | Market Row, 11:02                  | A red chair glides along above a wall of ploughed snow, by itself. The lens rises: the Freeloader is under it, both paws free. The Shopkeeper and the Night Nurse stare                                         | Long, level, then up 1.4 m                     | Street, one squeak a step       | The Boss: "We are one chair short." Then: "Nearly there." | The chair on his head; feet on the pavement                 |
| 2   | `map-day` HUD   | 5       | City map, day, from The Long Room  | The clouds part. Thumb on Flat 3B: "Walk. 2 min. 130 m. Free." He looks at it. Back. Thumb on The Green                                                                                                         | The map's own flight                           | Paper, soft wind                | none: the map says it                                     | none                                                        |
| 3   | `map-ride` HUD  | 3       | City map                           | "Go here", "Confirm and go": the way draws itself, his face sets off in a taxi, the long way round                                                                                                              | The map's own flight                           | Tap, engine                     | none                                                      | none                                                        |
| 4   | `tub`           | 3       | The Green, 14:10                   | A bathtub with a sail skates across the whole frame. Behind it he walks out along the jetty with the chair                                                                                                      | Wide, low over the ice                         | Blades, wind                    | Title: The Green                                          | Feet on the boards                                          |
| 5   | `queue`         | 5       | The Green, 14:40                   | Along a queue of ducks for the one hole in the ice, to its end: him, on the chair, in the queue. A clean duck pushes in                                                                                         | Low slide back and up                          | Ducks, one at a time            | "Five more minutes. Or days." (F1-42)                     | Seat, feet, tail beside the back                            |
| 6   | `biscuit`       | 3       | The Damp Biscuit, 15:00            | Every stool is taken. He puts the chair at the counter. The tea arrives before he sits                                                                                                                          | Eye level, a push                              | Kettle, cups                    | none                                                      | Paws leaving the chair                                      |
| 7   | `map-train` HUD | 2       | City map                           | One tap: Riverside Central. The route runs along the line                                                                                                                                                       | Map                                            | Tap, train far off              | none                                                      | none                                                        |
| 8   | `platform`      | 3.5     | Riverside Central                  | Down a full platform with the chair, to the doors as they open                                                                                                                                                  | Tracking back before him                       | Hall, brakes                    | Title: Riverside Central                                  | Chair clear of the crowd; feet                              |
| 9   | `taken`         | 4       | The train                          | A full carriage, one empty chair in the aisle. The Banker asks. He shakes his head without looking up. The Banker sulks                                                                                         | Low aisle, a push                              | Rails, murmur                   | Caption: "Where is the chair?" "Nearly there."            | Seated legs; the Banker and the chair                       |
| 10  | `escalator`     | 4       | Glasswharf mall                    | The chair goes up on its own step. He stands behind it like a parent. Somebody coming down stares back                                                                                                          | From above, falling behind                     | Atrium, escalator hum           | Title: Glasswharf                                         | Chair feet on one tread; his feet                           |
| 11  | `long-room`     | 3       | The Long Room                      | He stops for breath among the furniture. A price ticket is already on his chair                                                                                                                                 | Eye level, push to the ticket                  | Shop bell                       | none                                                      | Paws                                                        |
| 12  | `map-dusk` HUD  | 3       | City map, dusk                     | He taps Hillcrest, which is not built. The map itself answers: "Nearly there." Then Airport Edge                                                                                                                | Map                                            | Tap, a jet                      | The Boss: "It is 130 metres."                             | none                                                        |
| 13  | `gate`          | 3       | The gate                           | Every gate seat is taken, somebody across three. He sits on his own chair at the end of the row, comfortable. A plane rolls past the glass                                                                      | Slow slide along the row                       | Hall, chime                     | Title: Riverside International                            | Seat; neighbours clear                                      |
| 14  | `belted`        | 3.5     | The cabin                          | The chair has the window seat and a seat belt. He has the middle. He leans over to look out past it                                                                                                             | From the row in front                          | Cabin, belt click               | "The armrest is mine." (F3-25)                            | Heads and seat backs; the chair in the seat                 |
| 15  | `sunset`        | 5       | Gull Point, 18:20                  | The chair at the edge of the sea, him on it, the sun going down. The phone buzzes. He turns to it, happy                                                                                                        | Low, a slow push                               | Waves only: the music drops out | Caption: "WHERE ARE YOU" "Nearly there."                  | Seat on sand; feet                                          |
| 16  | `lane`          | 2.5     | Fern Close, 19:30                  | The close from the air at dusk, windows lit, one red dot going up a path                                                                                                                                        | Aerial, coming down 9 m                        | Night birds, a dog far off      | Title: Fern Close                                         | none, small                                                 |
| 17  | `glasshouse`    | 2.5     | Glasshouse, 19:50                  | By the Tech Bro's fire, on the chair he brought, a mug in his paws. The Gym Bro flexes at the fire                                                                                                              | Eye level, a slow push                         | Fire, soft talk                 | The Boss: "Where are you?"                                | Seats, feet, the mug                                        |
| 18  | `supper`        | 3       | Number 4, 20:30                    | Supper at the Shopkeeper's: five guests on five brown chairs, him on the red one, mouth full                                                                                                                    | Along the table, a push                        | Cutlery, everybody at once      | "Nearly there."                                           | Seats, legs under the table, nobody through anybody         |
| 19  | `map-night` HUD | 3       | City map, night, from the Deep End | The whole city lit. Thumb on Flat 3B: 90 metres. He puts the phone away                                                                                                                                         | Map                                            | Music comes back                | none: the map says it                                     | none                                                        |
| 20  | `dance-floor`   | 5       | The Deep End, 23:10                | From the deck over a full floor, everybody dancing round one thing: the chair under the mirror ball. He is asleep on it                                                                                         | High, down to his face                         | The drop                        | none                                                      | Dancers clear of the chair                                  |
| 21  | `row-night`     | 4.5     | Market Row, 23:50                  | From the roofs, straight down: an empty white street and one red dot crossing it. Then the ridge from shot 1, the chair gliding the other way                                                                   | Aerial, then as shot 1                         | Snow hush, one squeak a step    | none                                                      | As 1                                                        |
| 22  | `hush`          | 4       | Flat 3B, 00:05                     | The door opens on the end of a very good evening: cups, a paper hat on the lamp, all of them asleep in a heap on the sofa. One plate is kept warm, and there is a gap at the table. He tiptoes the chair across | Wide and low, a slow slide                     | A clock, snoring                | none                                                      | Sleepers on the sofa, nobody through anybody; sneaking feet |
| 23  | `down`          | 2.5     | The same                           | The chair goes down in the gap, so carefully. It squeaks. An ear moves. Nobody wakes                                                                                                                            | Close on the chair's feet, then up to his face | One squeak                      | none                                                      | Paws leaving the seat; the ear                              |
| 24  | `sits`          | 3       | The same                           | He sits, and lets go of the whole day. His face lights blue: a message                                                                                                                                          | Low, across the table                          | Sigh, buzz                      | Caption: "Where is the chair?"                            | Sitting down; legs under the table                          |
| 25  | `nearly`        | 2.5     | The same                           | A look at the bedroom door. A look at the chair under him. He types. Asleep before it is sent                                                                                                                   | Close on the face                              | One tap                         | "Nearly there."                                           | Face, paws on the phone                                     |
| 26  | `end-card`      | 4       | End card                           | ROOMATE. The chair slides in from the side with nobody on it                                                                                                                                                    | Card                                           | Key-turn click                  | ROOMATE                                                   | none                                                        |

**Lengths:** 4 + 5 + 3 + 3 + 5 + 3 + 2 + 3.5 + 4 + 4 + 3 + 3 + 3 + 3.5 + 5 + 2.5 + 2.5 + 3 + 3 + 5 + 3 + 4 + 2.5 + 3 + 2.5 + 4 = 90 seconds. If a place has to go, it is 11 or 16.

**Opening three seconds:** a chair walking by itself.

## As it is cut now (23 December)

The running order in `tools/film4/edit.ts`, 22 pieces. It differs from the list above in this:

- The mall comes before the train. On the map there is no train to the mall, only a taxi; there is one to the airport (the Glide), so the third map shot is the airport, and the platform and the carriage follow from it.
- `map-dusk` is out. Its line from the Boss ("It is 130 metres.") lies over the airport map.
- `map-night` is opened inside the Deep End, 90 metres from home: he looks at it and goes back to the music.
- In the flat they fell asleep at the table round the gap, not on the sofa.
- "Where is the chair?" is asked once, at the very end. In the train it is "What is keeping you?".
- `long-room`, `harbour`, `nearly` and `down` are not in the cut.

What each shot still needs is judged only in motion, every sixth frame: whose face carries it, do feet and paws touch what they should, does it end on something.

## The 45-second film

Ten shots that stand alone, drawn before all others: `ridge` 4.5, `map-day` 5, `queue` 5, `platform` 3.5, `taken` 4, `escalator` 4, `sunset` 5, `supper` 3, `dance-floor` 5, `sits` 5. That is 44 seconds, and the end card. It has the errand, the lie, seven places, the friends who feed him, and the last line.

`map-dusk` is the first to add: the game itself says "Nearly there."

## Cuts that match

| From            | To              | What carries the eye                                                    |
| --------------- | --------------- | ----------------------------------------------------------------------- |
| 1 ridge         | 2 map           | The white of the snow becomes the map's cloud, which parts              |
| 4 tub           | 5 queue         | The tub leaves the frame to the left, the ducks begin at the left       |
| 8 platform      | 9 taken         | The doors shut across the frame                                         |
| 9 taken         | 10 escalator    | The chair stays at the same place and size; the world behind it changes |
| 18 supper       | 19 map          | The lit window behind him becomes the lit city                          |
| 16 belted       | 15 sunset       | 16 lane                                                                 | The last of the sun becomes the first lit window |
| 15 sunset       | 16 lane         | The last of the sun becomes the first lit window                        |
| 20 dance floor  | 21 row at night | The mirror ball's spots become snow                                     |
| 21 row at night | 1 ridge         | The first shot again, the other way, at night                           |

## The longer cut (2:20 to 3:20): what is added

Fairlight Square, where he is photographed as if the chair were a sculpture. The tram at Gull Point, the chair with a ticket. The food court, the chair with a tray. The check-in scale, the chair weighed and tagged. The security belt, the chair on the X-ray screen. The beach bar. The speedboat by day. The Market hall ("Is this a free sample?", F2-05). The lift at Tern House, the chair and nine others. The Loft, once it is open. The drive, the chair on the roof.

## Sound and voices

Nothing new is needed. Voices already in the library: F1-42 and F3-25. Everything else is read, in the captions. The music stops twice: at the sunset, and when he opens the flat's door.

## What is true, tried in the running game

- On the map, from The Long Room to Flat 3B: "Walk, best, 2 min, 130 m, free." From the Deep End to Flat 3B: 90 m, 1 min.
- The Green: "Taxi, 15 min, 14 min wait, 29". The way draws itself and his face travels along it.
- Hillcrest, not built yet, answers a tap with "Nearly there." The game had our line before the film did.
- Glasshouse can be picked, with a taxi. The hosts come from `check`: in the game they let him in and make him welcome, so the film does too.

## Rules from the lead

- The Boss's words are film captions, never drawn as messages in the game's phone. Only what the game really types is shown on the phone.
- The red chair is found by the eye in under half a second in every shot.
- Every shot has one other raccoon reacting to it.
- What a player cannot enter is left out.

## Decided by the lead

Lampside's street and Tower Quay stay out. If the Loft opens before the final takes, it goes in.
