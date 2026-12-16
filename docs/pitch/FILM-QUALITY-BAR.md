# The pitch films: the quality bar (16 December 2026)

The founder's bar is **8.5 out of 10, with no bugs on screen**. These films are what investors see. His words are in `docs/refs/chat-prompts/2026-12-16-films-quality-bar.md` and `2026-12-15-films-define-everything.md`. Your film's own brief is in `THREE-FILMS.md`; this page applies to all three.

## 1. Story and pace

- **Hook in the first 3 seconds.** A raccoon gag before the motto card, so the viewer is already laughing when the motto lands.
- **The motto is the structure.** Calm, beautiful, slow moments ("slow is smooth") are broken by raccoon chaos. Every film uses this rhythm at least five times.
- **Three acts.** Setup in the first 40 s, escalation through the middle, a big payoff gag, then the end card.
- **Shots of 2 to 5 seconds**, and an aerial zoom-in of 6 to 7 seconds every 30 to 40 seconds.
- **Cut on action** (a door opening, a jump, a turn), and use match cuts between places.
- **One running gag** set up early and paid off at the end.
- **End on a gag, then the ROOMATE end card** with the motto.
- **Length 2:20 to 3:20.** No dead air, and no shot that only shows a floor or an empty room.

## 2. Camera

- **Every move eased in and out**, never snapped: dollies, cranes, slow orbits and push-ins on faces.
- **A motivated camera.** It follows the action or reveals a place; it never wanders.
- **Never inside a wall, a roof, a car or a raccoon.** Check every frame near geometry.
- **Rule of thirds, and a level horizon.**
- **Depth:** a foreground element in establishing shots, and a soft background behind close-ups where the renderer allows.
- **Inside the car:** a shot of the driver's face and eyes, and a shot through the windscreen.

## 3. Characters and faces

- **A face close-up on every punchline**, with the expression reading clearly: eyes, brows and mouth.
- **Feet on the floor**, never floating. Feet planted when standing.
- **No T-poses, no frozen idles in the foreground, and no sliding feet** when walking.
- **Lip flap in time with the voice line.**
- **Raccoons are barefoot**, with the approved looks. People and dogs fill the streets.

## 4. Places

- **Every place is full and working:** staff at work, people queuing, sitting and walking. Never an empty set or a building that is only a gate.
- **Only the current game.** Merge the integration branch right before you render. No older footage.
- **Polished stylised realism** (`docs/ART-DIRECTION.md`): never blocky, cartoon, toy or gritty. Warm light inside, a blue city glow at dusk.

## 5. Gameplay moments

- **Real play with the HUD** and a visible thumb on the joystick and the action buttons.
- **Show the systems:** texting friends on the phone, buying something (the purse moves for real), getting into a car or onto a bike, the map, the quest chip.
- **Never fake a money event.** If the game cannot do a gag, cut the gag.

## 6. Sound

- **A music bed** with one lift or beat drop at the film's big reveal.
- **Ambience per place:**
  - the street hum and the traffic;
  - the airport announcements and the ground radio;
  - the fridge hum and the clock at 3am;
  - the crowd and the bass in the club.
- **Foley:** doors, footsteps, the till, keys, the car door, the suitcase zip.
- **Voice-over:** the five raccoon voices. The music ducks under every line.
- **Mix:**
  - loudness about -14 LUFS integrated;
  - true peak no higher than -1 dBTP;
  - no clipping;
  - no silence longer than one second unless it is a deliberate beat.
- **Sync:** sound in sync with the picture to within one frame.

## 7. Titles and captions

- **Location titles and name lower thirds** in the game's own UI tokens: the type, the colours and the gold for the important line. Nothing sits over a face.
- **Burned-in captions** for every voice line, in the game's style, at the bottom third. Investors often watch muted.
- **Brands:** no real brands, logos, flags or game names, and no emblems on vehicles.

## 8. Technical delivery

- **Picture:** 1920x1080 if the render can hold it, otherwise 1280x720 at the very least; a constant 30 fps.
- **Encoding:** H.264 High, CRF 18 or better, yuv420p, `-movflags +faststart`; AAC at 192 kbps or better.
- **Joins:** no black frames, frozen frames or flicker at segment joins. Check every join.
- **Previews first:** render a 15 fps preview (`--every 2`) and review it before the full render.

## 9. The bug hunt (before you call it done)

1. Extract a still **every 2 seconds** and build contact sheets. Look at every frame yourself.
2. For each still, check:
   - floating or sinking feet;
   - clipping through walls, people or cars;
   - T-poses;
   - pink or black missing textures;
   - level-of-detail pops;
   - z-fighting;
   - shadow acne;
   - debug text, "undefined" or "NaN";
   - a stats overlay or the dev HUD;
   - the misspelling "roomate" (the game's name is ROOMATE, the word is roommate);
   - a brand;
   - a title over a face;
   - captions out of sync.
3. Check that the frames either side of every cut are clean.
4. Listen to the whole film once for sound: pops, clipping, silences, and lines cut off.
5. **Score it yourself** out of 10 on story, look, motion, faces, sound and polish. Fix the three weakest shots, then score again. Do not hand back below **8.5**. If you cannot reach it, say exactly what blocks it.

## 10. Research

- Before you plan the cut, research how good life-sim and cosy game trailers are edited: pacing, the hook, character reveals, the music lift, the end card. Use web search where you have it.
- Learn the technique, never copy: no other game's footage, characters, music, interface or name.

## 11. ElevenLabs

- **The founder approved voice renders for all three films** on 16 December.
- **Budget:** up to **3,000 characters per film**, including retakes of the key lines. About 12,627 of 40,000 were used before the films. The coordinator keeps the running total.
- **Never print the key.**
- **Report the exact characters you used** when you hand back.
