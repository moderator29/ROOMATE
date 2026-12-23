# The films, second brief (23 December, 06:35 UTC). It REPLACES the lengths, the voice rule and the crew in FILMS.md

The founder saw the 90-second rough cuts and is angry, rightly. His words: "I told you to make them long. The World should be at least 5 mins showing all areas, many areas; Meet the Roommates about 3 mins; The City Never Sleeps about 3 mins. Why didn't you use ElevenLabs for the voice over? ... too short, you didn't add voice over, the lore, the fun, the way the old film was rich ... this is just the updated one of the platform and areas ... get to work with 3 agents, be fast, make it all cool, sounds, flow; go watch the old films."
The 90 seconds and "no new voices" were the lead's mistakes. Both are void.

## What each film is now

The OLD films are the model: their scripts, scenes, number of lines and jokes, filmed again on today's game. Do not invent a new small film; bring the old rich one back, better, and keep the best of the new shots inside it.

| Film                                                                                                                                                                                                                                                                                                                                      | Length       | Old model                                                                                                                                                                                    | Agent      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| The World                                                                                                                                                                                                                                                                                                                                 | 5:00 to 6:00 | film 4: WORLD_SHOTS (67 shots, 5:04, drone and human view, day into night, inside every place), worldTour.ts, tools/film4; the chair story "Nearly there" stays as the thread                | film-world |
| Meet the Roommates                                                                                                                                                                                                                                                                                                                        | 2:50 to 3:20 | film 1: motto, line-up like players before a match, character select, morning, 3am, landlord, neighbours, a friend's home, car, mall, bills, hug (VO-film1.md, meetRoommates.ts, film1takes) | film-home  |
| The City Never Sleeps                                                                                                                                                                                                                                                                                                                     | 2:50 to 3:20 | film 2: 36 lines, street, market, square, station, train, club, walk home (VO-film2.md, VO-film2-lines.md, tools/film2/edit.ts)                                                              | film-night |
| Read first: those files; docs/pitch/FILM-CREATIVE-NOTES.md; THREE-FILMS.md; docs/refs/chat-prompts/2026-12-15-films-define-everything.md, 2026-12-15-two-long-films.md and 2026-12-16-interiors-directive.md (follow-ups 4, 10, 12, 13, 17). The old video files are gone from every machine: scripts and edits are what is left of them. |
| The World goes INSIDE every place: restaurants, plane and take-off, airport, hospital, station and train, cars, homes, mall, club, market hall, beach, boats, tall buildings close by, day to night. "Every where every area." Only what works in today's game; name what is left out.                                                    |

## Voice, lore, fun: ElevenLabs, as before

- Our own raccoon voices (docs/pitch/VOICES.md, tools/voiceover/eleven.ts, model and settings as there). The proxy adds the key; never look for one.
- He authorised ElevenLabs in his message of 23 December. The plan has 24,900 characters left this month and cannot go over. Budget: 5,000 characters per film, retakes included. Never buy, extend or change the plan. Print the count before and after each run.
- Every film gets: the motto spoken at the start ("Slow is smooth. Smooth is fast. But living with these raccoons is never smooth."), a raccoon who TELLS it (voice over the pictures: the lore of the flat, the city, who is who, how it all began, dry and funny), and spoken jokes in the scenes. Home and Night: 32 or more spoken lines. World: 35 or more, telling and scenes; let different raccoons tell different parts of the city.
- Lore only from what the game holds (docs/founder/COMEDY-LIBRARY.md, the content files). No invented player numbers, no price, no other game.
- Reuse existing takes where the words fit; new lines where they do not. Check each take by speech to text (it costs no characters). Lips and captions follow the take.
- Script first, on one page, in 20 minutes; do not wait for approval: send it to the lead and go on.

## Sound

Music with a lift at the big moment, each place's own sound (planes, tannoy, train, sea, club bass, kitchen, snow underfoot), foley on what paws do, music ducking under every line. About -14 LUFS, peak under -1 dBTP. No silence over a second that is not a joke.

## Fast: two passes

1. **The whole film MOVING, no stills** ("non of it is images but videos"), at 960x540 and 24 frames a second, with all voices, music and sound: this goes to him first. Shots you already have on 5a733b1b0 go straight in.
2. Then the same shots at 1920x1080, one by one, best first. Finished 1080 takes are kept.
   A shot that fails twice is replaced by a simpler one, not tried a third time. Shots of 3 to 6 seconds; a long film is many good shots, not slow ones.

## Three agents, nobody else

film-crew, film-check and landing stand down. Each film agent uses crew's tools on t23-film-crew (still.ts, take.ts, join), builds and serves its own frozen build, and looks at its own bodies (every sixth frame: faces, paws, feet, heads, ends on something). Base: t23-films-asleep 5a733b1b0; do not change base again in this pass. A fault of the game: write it in docs/films/<film>/faults.md and film round it.
Machine: heavy.sh for builds and checks; the render lock with turns under 3 minutes, one waiting process each, pages kept open, several shots per turn. The voice, script, edit and mix need no lock: do them while you wait.

## Report to the lead

1. script and shot list with lengths, 2) voices made, 3) the moving film. Paths, honest scores, what is missing.

## Added 23 December: more places, and how to blend them (his message 8)

This section wins over the lengths and place lists above.

**All three films.** Show how big the game is, through the story: somebody is always going somewhere, and the cut is the journey (a door, a train window, a car, a tap on the city map, a thing passed from hand to hand). Never a list of buildings. Outside first, then through the door and inside, wherever an inside is built. Two or three seconds is enough for a place that is only passed; a joke gets the time it needs.

Places to draw from: The Green in winter (lake, rink, duck queue, the Damp Biscuit), Fern Close (Glasshouse, Number 4), Tern House and Tower Quay, Number 14, Loft 3B, Market Row and its shops, Fairlight Square, the Station Quarter and Riverside Central, the trains, Glasswharf mall and Forkyard, Lampside and Lantern Wharf, the Deep End and the Long Night, the hospital, the airport and cabin, the car and roads, the lake resort, the coast (tram, promenade, beach, harbour, yachts, cliffs), and the city map and lift. Look in packages/content/src/districts and homes, and shoot a still of any place before planning on it. Places a player can really walk into come first. A built place that is not open to players yet may be seen from the air or in passing, but no line or caption may say you can go there.

| Film                  | Length                   | At least                                                                                                                                                            |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The World             | 5:00 to 6:00             | 30 different places in 6 or more districts, 12 of them insides, 5 of those homes                                                                                    |
| Meet the Roommates    | 3:00 to 3:30             | 14 different places in 4 or more districts, 4 homes with clearly different looks. Each roommate is met in the part of the world that suits them, then all come home |
| The City Never Sleeps | 3:00 to 3:30, never over | 14 different places in 5 or more districts, all in one night. The friends go visiting from place to place                                                           |

**The World's opening** is the old film's idea, made better: high over the whole world, held long enough to feel its size, then one unbroken move down over the towers, along Market Row, to one window or one door, and in. The old flight is `HALL_DESCENT`, `ROW_EAST` and `SHOPFRONT` in packages/content/src/film/worldTour.ts. Pull out again to the whole world between chapters and drop into the next district, and end by pulling out from the lit window until the whole world is in the picture.

## Added 23 December, 06:45 UTC: longer, alive, generational, and finished by 12:10 UTC (his message 9)

This section wins over every length above.

**Lengths.** The World 5:40 to 6:00. Meet the Roommates 3:45 to 4:00. The City Never Sleeps about 3:30, up to 4:00 only if every second earns it.

**A living world.** Every outside shot has raccoons in it who are busy with their own lives: walking in twos, riding bicycles and scooters, driving cars, waiting for a tram, queueing, shovelling snow, carrying shopping, dancing, asleep on a bench. The game has them (world/life, world/transit, world/road, ridePose). At least five shots in each film have somebody riding or driving where it is easy to see. `alone: true` only where the story needs an empty street. In front of the lens, one small joke is always going on behind the main one.

**What makes people love it.** Every film needs:

- A first five seconds nobody scrolls past: a question, a fall, a face.
- One big laugh about every twenty seconds, and one joke that comes back three times and pays off at the end.
- One moment with no joke at all, near the end, where they are kind to each other. It is quiet, on faces, with the music down to one instrument. This is what wins hearts.
- One picture so lovely that people stop: snow, lit windows, the sea at sunset, the whole city at night.
- The feeling of missing out: friends already together, doors already open, a place at the table. Never said aloud, never an invented number.
- A last line people will repeat.
  Write scenes that only a raccoon can have: bins as fine dining, washing food that melts, paws in every pocket, the mask, the tail in a door, awake all night.

**The clock.** All three films finished at 1920x1080 by 12:10 UTC.

- By 08:30: the whole film moving at 960x540 with voices and sound, sent to the founder.
- From now on: a shot that passes as a draft goes straight to 1920x1080 while the next is prepared. The machine is never idle and never waits for the whole draft.
- 11:30: the last shot is drawn. 11:30 to 12:10: join, look at the whole film from start to end, listen, fix, send.
- A shot not passed by 10:30 is replaced by a simpler one or cut.
- Speed never excuses a fault in the picture: look at the final frames too, and draw again what is wrong.
