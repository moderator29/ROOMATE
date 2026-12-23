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
