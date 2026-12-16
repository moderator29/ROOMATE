# The pitch films: creative notes (16 December 2026)

Read this together with `FILM-QUALITY-BAR.md`. That page is the floor; this one is the ambition. The founder wants the films to be epic, lovely and interesting, and to make the whole idea of ROOMATE make sense in three minutes each.

## 0. The rule that comes first: bugs found while filming are fixed in the game

While you film, you are also the game's toughest tester. When you find an in-game bug (clipping, floating, a wrong animation, an empty spot, a broken prompt, a typo, a light that pops, a door that does nothing, anyone walking through someone):

1. Fix it in the game itself, at the source. Never only in the film: no hiding it with a crop or a cut.
2. Add a test that would have caught it, where one can be written.
3. Recapture every shot of that place after the fix.
4. Log it in your hand-back under "Bugs found and fixed while filming", with the commit.

If a fix is too big for you (a new system, or another lane's large feature), write it in `docs/TODO.md` and choose a different angle or moment that is honestly clean. Never fake it.

## 0b. The founder's latest calls (16 December, late)

- **Lengths:**
  - Film 1, "Meet the Roommates", runs **about 5 minutes** (4:40 to 5:20). This overrides the 2:20 to 3:20 in `THREE-FILMS.md` for Film 1 only.
  - Films 2 and 3 run **about 3 minutes** (2:45 to 3:20).
- **Hold the viewer.** Every scene must make the viewer need the next one:
  - end each sequence on a hook, a cliffhanger or a question ("...and then the landlord knocked");
  - change place, mood or pace every 20 to 30 seconds;
  - never let two calm shots sit back to back without a gag coming.
- **More chaos, more places.** Film 1 at 5 minutes gets more chaos beats and more areas, not slower shots. Add places such as:
  - the stairwell and the neighbours;
  - the laundry;
  - the roof or balcony;
  - the corner shop;
  - the street outside Number 14;
  - a roommate's bedroom mess;
  - the bathroom queue;
  - the landlord's visit.
- **A world where everyone is doing their own thing, like real life:**
  - Townsfolk and raccoons should hold conversations with each other: two or three standing face to face, turning to each other, gesturing, nodding and laughing, with short speech bubbles or murmurs.
  - Background characters are never idle statues. They walk dogs, carry shopping, sweep, sit on benches, check their phones, wait for the tram, argue over a parking spot.
  - If the game does not do conversations yet, **build it in the game**, as a crowd behaviour with a test. It then lives in the real game, not only in the film.
- **Motion everywhere:** more animation in the game and in the films:
  - idle fidgets, tail flicks, ears twitching;
  - steam, falling flakes, flags, trees in the wind;
  - doors that swing, curtains, the cat.
    Add any that are missing to the game.
- **Weather: rain mixed with snow (sleet).** The founder wants rain and snow falling together in the city and outside the flat windows, with wet pavements that reflect lights, puddles with ripples, and umbrellas on some townsfolk. If the game has no mixed precipitation yet, build it in the game's weather system (content tuning, a test, and the sound of rain on windows mixed with the soft hush of snow), then film it.
- **Sound:** every sound clean and high quality. No clipped, thin, looping-obviously or mismatched sounds; replace any weak one with a better licensed one (CC0 or CC-BY, logged in `ASSETS.csv` and `CREDITS.md`).
- **Edges:** sharp and clean. Check aliasing on thin lines (railings, cables, window frames) and fix it with the game's anti-aliasing or the render size. No shimmering edges.
- **Sell the project.** These films are the best sales tool ROOMATE has. Every scene should make an investor think: "people will play this every day."
- **Be creative in every little thing.** Each agent should surprise the founder: a clever transition, a hidden background gag, a running joke, a lovely detail in a corner of the frame. Add at least ten small creative touches per film that nobody asked for, and list them in the hand-back.

## 1. What the three films say together

ROOMATE in one line: **you share a flat with raccoon roommates, and life together is never smooth.**

- **Film 1 (home):** who they are, and why you will love them.
- **Film 2 (city):** the world they live in is alive, and it is yours to roam.
- **Film 3 (travel):** the world is big, and chaos comes along on holiday.

Each film stands alone. Watched in order, they grow outward: a room, a city, the world. Use the same visual signatures in all three so they read as one family:

- **The motto card:** the same type and timing, and the same soft gold underline drawn in.
- **The location title:** the same lower-left card, with a small gold rule above it.
- **The ROOMATE end card:** the logo settles, the motto sits under it, and one raccoon peeks in from the edge as a last gag.
- **One recurring sound:** a soft key-turn "click" on every title card, the sound of coming home.

## 2. The vibe

- **Warm and cosy, then chaos.** Lead with beauty: warm lamp light, snow outside, steam from a mug, a slow push-in. Then a raccoon ruins it. That contrast is the brand: slow is smooth, and these raccoons are never smooth.
- **Comedy from character, not slapstick noise.** Every gag comes from who that raccoon is: the Boss is in charge, the Bill-Payer counts every coin, the Freeloader takes, the Gym Bro flexes, the Night Owl is awake at 3am. Use `docs/founder/COMEDY-LIBRARY.md`.
- **Real, lived-in places.** Every frame has life in it: steam, a cat, a ticking clock, a neighbour's window lit, snow drifting past a lamp, people working.
- **Never mean.** The chaos is affectionate. Every film ends warm: a hug, a shared meal, a sunset, the sofa.

## 3. Craft that makes it feel expensive

- **Match cuts between places:**
  - a mug in the flat becomes a coffee cup at the mall;
  - the spin of the washing machine becomes a plane's engine;
  - a door closing becomes a train door opening.
- **Speed ramps** at a gag's peak: slow the key frame, then snap back to speed. Keep it subtle, at most three times per film.
- **Reaction cut-ins:** after every gag, cut to a roommate's face reacting for half a second. This is where the laughs land.
- **Parallax aerials:** the camera drifts while the depth moves (rooftops in front, the skyline behind), then eases down into the place.
- **Light motivation:** move from light to light. A lamp, a fridge glow, a phone screen, neon, sunset.
- **Breathing room:** one or two still, beautiful two-second shots per film (snow on the window, a sleeping cat). The calm makes the chaos funnier.
- **Rhythm:** cut the gags on the beat of the music, and let the beauty shots float off the beat.
- **Text on screen is tiny and rare:** location titles, name cards and captions. No walls of words.
- **Thumb overlay:** the visible thumb taps exactly when the game reacts. Never a thumb that taps nothing.

## 4. Sound ideas

- **One theme across all three films**, a light acoustic or lo-fi groove with a playful bass, re-scored for each mood:
  - Film 1 is cosy;
  - Film 2 is night-city, with more synth;
  - Film 3 is sunny, with more percussion.
    Only use licensed or self-made music (CC0, or made with our tools), logged in `ASSETS.csv`.
- **A music stop as a gag:** the music cuts out at the exact moment a raccoon is caught, then comes back.
- **Little sounds sell the world:** the fridge hum, the kettle, a phone buzz, coins, a tram bell, airport chimes, seagulls, the club bass muffled through a wall, snow crunch underfoot.
- **The voice lines are short and in character.** Leave a beat of silence before each punchline.

## 5. Film 1, "Meet the Roommates": ideas

- **Hook:** black screen, a fridge door creaks open, the fridge light hits a raccoon's face mid-bite, freeze, then the motto.
- **The line-up, like footballers walking out before a match:**
  - the tunnel, a spotlight, crowd noise, a stat card per raccoon;
  - the stats are funny: "Rent paid on time: 12%", "Snacks stolen: classified", "Gym visits: daily (mirror only)";
  - each raccoon does a signature move on its mark;
  - the last one trips walking out.
- **Character select:** the real select screen, the thumb swiping through, landing on one with a satisfying click.
- **The morning:**
  - a split screen of three raccoons waking at once;
  - the bathroom-queue time-lapse with the clock spinning;
  - toast stolen off a plate in passing;
  - the group chat bubbles popping on the phone.
- **The 3am thief** is the centrepiece:
  - the blue night light, the fridge glow, a creaking floorboard, the freeze;
  - the game's real five-answer sheet, tapped by the thumb;
  - then the funniest ending.
- **The bike to the mall:** a tracking shot alongside, the snow, the city behind. At the mall a real purchase, and the purse counts down for real. A friend's reaction when the card is declined, but only if the game really does it.
- **The evening:** the bills row on the sofa (calculator face, then the Freeloader hiding), then a group hug, then the cat steals the warm spot.
- **End card gag:** the Freeloader peeks in from the edge holding the fridge's last yogurt.

## 6. Film 2, "The City Never Sleeps": ideas

- **Hook:** a snowball hits the lens, and a raccoon laughs off screen.
- **The opening aerial at blue dusk:** windows light up one by one as the camera passes (the lit-flat system), then ease down to the hero corner.
- **The street as a living stage:**
  - people walking dogs, the taxi rank, a busker if one exists, shops serving at their doors;
  - one raccoon tries to look cool and slips on ice, with a reaction cut-in from a passer-by.
- **The market hall:** stalls, scales, a tasting, haggling with the stallholder.
- **The station and the train:**
  - the departure board flipping;
  - the doors closing on a tail;
  - a seat-hog spreading across three seats;
  - the city sliding past the window at night.
- **The club:**
  - the queue and the bouncer's look;
  - inside, bass and colour;
  - a dance-off between two raccoons, then a group selfie flash that freezes into a photo.
- **The walk home:** snow, quiet, their breath in the cold, the music softening. They arrive at Number 14 and one forgot the key.
- **End card gag:** a phone buzzes. "Rent due tomorrow." Four raccoon faces fall.

## 7. Film 3, "Take Off": ideas

- **Hook:** a suitcase that will not shut, a raccoon sitting on it, and the zip bursting.
- **The car:**
  - inside shots of the driver's eyes in the mirror and the GPS;
  - someone squeezed in the back;
  - a tail caught in the door.
- **The airport:**
  - an aerial with planes taking off, and ground and dispatch radio chatter;
  - staff at check-in;
  - the security X-ray screen revealing a hidden snack shaped like a sandwich;
  - a raccoon asleep across three gate seats.
- **Boarding and the cabin (the new cabin ride):**
  - the seat number on the pass;
  - the overhead bin that does not close;
  - the window-blind war (up, down, up);
  - take-off through the window as the city drops away;
  - the crew moving down the aisle.
- **Gull Point:**
  - sunlight after all that snow, a big colour shift that says "holiday";
  - the tram bell, the Salty Gull kiosk, the beach;
  - a seagull stealing chips.
- **Home:** sunburnt raccoons back in the snow, steam rising off them.
- **End card gag:** the suitcase from the hook bursts open again on the doorstep.

## 8. Investor clarity

Without saying "feature", each film must make three things obvious:

1. **It is a real, playable game in the browser, on a phone held sideways.** Show the HUD and the thumb.
2. **It is social.** Several raccoons, chat, shared money, shared chaos.
3. **It is a big world with places to go and things to spend on.** The shops, the train, flights, the purse.

## 9. What "done" looks like

- A viewer laughs within 5 seconds.
- A viewer could describe the game after one film.
- No frame looks unfinished, empty, old or broken.
- The founder watches it twice.
