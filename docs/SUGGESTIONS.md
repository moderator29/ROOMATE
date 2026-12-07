# SUGGESTIONS: everything I would do to ROOMATE, and in what order

Written 2026-12-07 by the suggestions lane. No production code was touched to
write it. It is a direction document, not a task list somebody has agreed to:
`docs/QUEUE.md` and `docs/TODO.md` stay the record of what is owed.

**What this is.** The founder asked for a pass over the whole platform — the
ideology, the stack, the flows, the characters, the flat, the street, and
above all the front end: *"the visuals the flows the vibes the looks the
upgrade"*. So this is 278 suggestions, weighted at roughly two to one toward
what a player sees and feels.

**How it was made.** Every document in `docs/` that governs the look and the
feel: `CLAUDE.md`, `FEEL.md`, `QUEUE.md`, `TODO.md` including the full
session read-back, `DECISIONS.md`, `IDEAS.md` (all 198 existing ideas, none
of which is repeated here), `BUILD_SPEC.md`, `world/NAMING.md`, `SOURCES.md`,
`NETWORK.md`. Every reference board in `docs/refs/`, the four approved
raccoons, the eleven new roster images, and the eight founder screenshots.
Then the code: `apps/client/src` screen by screen, `apps/server/src`,
`packages/sim`, `packages/world`, `packages/content`. Then I ran `pnpm dev`
and played it on a 390x844 phone viewport from a cold profile: title, tour,
account prompt, character creation, the flat, the pause screen, the shop, and
the same again at 1440x900. Most of what follows comes from that hour, not
from the reading.

**How to read an entry.** Each has a title, two or three sentences of what
and why, a size, and where it touches. Sizes are honest engineering guesses:

| Size | Means |
| --- | --- |
| tiny | under an hour |
| small | half a day |
| medium | one to three days |
| large | a week, one lane |
| huge | multiple lanes, or a gate of its own |

★ marks the ones I would do first. The last section ranks the top twenty and
says why that order.

**The rules this document obeys**, because they outrank taste: country-neutral
always, the money is the Coin with no symbol, nothing costs real money and
nothing is a loot box, no emoji in the interface, Lucide icons only, no
reference game is named anywhere, and no label is lifted from a reference
screen. Where I describe a technique another game uses, I describe the
technique and never the title.

---

## The five things I would say to the founder before the list

**One. The game looks like two different products.** The world is a warm
green low-poly flat that matches reference 04 closely and is genuinely
lovely. The shell screens are a dark indigo card stack that looks like a
well-built settings app. `apps/client/src/styles/theme.css` explains why —
the interface theme follows the in-game hour, indigo at night and olive by
day — and that is a clever idea nobody can see working, because a player
moving from the flat to the Jar reads it as two games. This is the single
biggest reason the front end does not feel generational yet.

**Two. The model on the title screen is not the raccoon on the sheets.** The
three approved T-poses and the fifteen new roster characters are crisp grey
and cream raccoons with a hard black mask, clean fur and real clothes. What
is in the build is a dark brown mass with shell-shaped fur, no mask contrast,
no clothing, and a gold chain. Every screen in the first ninety seconds shows
it at full size. Fixing the character read is worth more than any ten
interface tweaks.

**Three. There is no sound in the game.** `apps/client/src/audio` has a real
bus, 29 generated sounds, a feedback table, footsteps and room tone — and no
music track of any kind, no street, no shop, no door, no till, no weather, no
crowd. `QUEUE.md` lists this as having no owner. A life sim in silence feels
like a prototype no matter how it looks.

**Four. The street is the weakest thing in the product and the one he has
photographed twice.** A car is a brown box with a smaller box on it. A
building is an extruded block with two white bands. There is no kerb, no
shopfront at eye level, no pedestrian, no sky, no sound. The flat has had
fourteen lanes; the street has had one.

**Five. The first ninety seconds are backwards.** PLAY leads to an eleven-step
slideshow, then an account prompt, then a four-step character creator, then a
coach card that covers the joystick it is telling you to use. The player sees
their raccoon move about ninety seconds after deciding to play. Everything
else in this document matters less than that.

---

## 1. The first ninety seconds

Launch, loading, Play, choosing a character, arriving. The part every single
player sees, and currently the weakest-designed part of the game.

1. **Put the raccoon on screen inside ten seconds.** ★
   Today the order is tour, account, creator, coach, then control. Invert it:
   PLAY drops you into the flat as a default raccoon who is already standing
   in the hall, and the first thing you do is move. Everything else —
   name, look, account — is offered after the first minute of play, in the
   world, from a mirror and a letter on the mat.
   *large* — `apps/client/src/app`, `screens/WelcomeScreen.tsx`, `screens/CreateCharacterScreen.tsx`

2. **Delete the eleven-dot carousel.** ★
   `WelcomeScreen` runs a slideshow with eleven progress dots before the game
   starts. Nobody reads a slideshow to get into a game, and the dots make it
   look longer than it is. Keep at most one card, in the world, pointing at a
   real object.
   *small* — `apps/client/src/screens/WelcomeScreen.tsx`

3. **Move the account prompt to the end of day one.** ★
   "Save your progress? PLAY AS GUEST / ASK ME LATER" appears about twenty
   seconds in, before the player has anything worth saving. Ask at the Lights
   Out card on day one, when there is a day to lose, and the answer changes.
   *small* — `screens/WelcomeScreen.tsx`

4. **The coach card must not cover the control it describes.**
   "Learn to move — drag the stick and walk into another room" is drawn over
   the joystick and over the raccoon. Anchor coach marks to a side of the
   screen the referenced element is not on, and shrink them to one line.
   *small* — `apps/client/src/ui/CoachMark.tsx`, `screens/FlatCoach.tsx`

5. **Give the title screen a rendered night city, not a blurred flat with a
   purple wash.** ★
   The backdrop today is the flat photographed, blurred and tinted indigo —
   which is exactly the generic gradient CLAUDE.md §6 forbids, however it got
   there. Board 01 shows a real night skyline with lit windows. Render a
   shallow parallax city: three silhouette layers, a few lit windows that
   flicker on over twenty seconds, and the raccoon in front of it.
   *medium* — `apps/client/src/ui/NightCity.tsx`, `screens/TitleScreen.tsx`

6. **The title raccoon has no floor.** ★
   He stands on a soft purple ellipse with no contact shadow and no ground
   plane, which is why he reads as a cut-out. Put him on a lit rooftop ledge
   or a doormat with a hard contact shadow under the feet.
   *small* — `screens/TitleScreen.tsx`, `screens/RaccoonPreview.tsx`

7. **Hold the loading screen on a real frame, not a blur.**
   The boot screen blurs the flat behind the bar. A sharp, well-composed shot
   of the flat with a slow 3% push-in reads as a game; a blur reads as a
   placeholder. Keep the loading lines, they are good.
   *small* — `screens/BootScreen.tsx`

8. **The loading bar must not sit at 99%.**
   It reached 99% and held there for several seconds in my run, which is the
   classic sign of a bar driven by asset count rather than by time. Drive it
   from actual bytes and frames, and if the last step is long, name it.
   *small* — `screens/BootScreen.tsx`

9. **PLAY should say what it resumes.** ★
   A returning player gets the same PLAY as a new one. Make it CONTINUE with
   "Day 4, rent in two days" under it, and put NEW FLAT below. The first
   thing a returning player should feel is that the week kept going.
   *small* — `screens/TitleScreen.tsx`, `state/`

10. **Unlock audio on the Play button and prove it.**
    CLAUDE.md §3 requires audio to unlock on first tap, and `audio/bus.ts`
    says it is wired to Play. There is no test and no sound to hear. Add an
    e2e that asserts the context is running after Play, and a two-second
    musical sting at the title so a player knows sound exists.
    *small* — `audio/bus.ts`, `tests/e2e/`

11. **Let the player choose a raccoon from the roster, not from three.** ★
    `characters.ts` has four, three playable. The founder has just supplied
    fifteen. Even if only three have models, show the whole cast with the
    unmodelled ones as "soon" rather than hidden, so the player sees the world
    is bigger than the flat.
    *medium* — `packages/content/src/characters.ts`, `screens/CreateCharacterScreen.tsx`

12. **The character tiles should be renders, not flat icons.**
    The three choice tiles are 2D vector faces while the preview above them is
    a 3D model, so the thing you tap is not the thing you get. Bake one
    turntable frame per character at build time and use it on the tile.
    *small* — `screens/CreateCharacterScreen.tsx`, `tools/`

13. **START must never be disabled without a reason.** ★
    With no name typed, START is a dead grey slab with no explanation, which
    breaks CLAUDE.md §6. Pre-fill a random name from a list, or let START
    mean "surprise me" and name the raccoon for them.
    *tiny* — `screens/CreateCharacterScreen.tsx`

14. **Put clothes in the creator.**
    The roster is entirely about outfits — scrubs, a courier jacket, a chef's
    coat, dungarees, a puffer. Creation offers height and girth sliders and
    nothing to wear. Three slots (top, head, feet) with four options each is a
    day's work and triples how personal the raccoon feels.
    *medium* — `screens/CreateCharacterScreen.tsx`, `scene/WornItems.tsx`

15. **Keep one camera distance across the creator steps.**
    The preview raccoon changes size between Raccoon, Personality, Build and
    Name because each step lays out differently. Lock the stage height and let
    the panel below scroll under it.
    *tiny* — `screens/CreateCharacterScreen.module.css`

16. **Name the creator in our own voice.**
    "SELECT", "NEXT", "START" are web words on a chunky game button.
    `NAMING.md` asks for the game's own voice: "That's him", "Go on", "Move
    in". Small change, large effect on tone.
    *tiny* — `packages/content/src/copy.ts`

17. **Show the flat behind the creator.** ★
    The creator stage is an empty indigo void. Put the raccoon in the actual
    hall of Flat 3B with the camera close, so creation already happens in the
    place the player is about to live.
    *medium* — `screens/CreateCharacterScreen.tsx`, `scene/studio/`

18. **Arrive with a door, not a fade.**
    The transition from the creator into the flat is a load. It should be:
    key in the door, door swings, camera follows you in, the flatmates look
    up. `world/place/PlaceTransition.tsx` already has the machinery.
    *medium* — `world/place/PlaceTransition.tsx`, `game/FlatGame.tsx`

19. **One first line, said out loud by a flatmate.**
    The first thing that happens in the flat should be another raccoon
    speaking to you by name. `SpeechLayer.tsx` exists and is unused in the
    first minute. "You must be the new one. Kettle's broken."
    *small* — `hud/SpeechLayer.tsx`, `packages/content/src/copy.ts`

20. **The opening quest title has a typo in it.**
    "Meet the Roomates" reads as a misspelling of flatmates even though
    ROOMATE is the brand. In body copy use the plural the brand doesn't own:
    "Meet the others", "Meet the flat".
    *tiny* — `packages/content/src/copy.ts`

21. **Give the first ninety seconds a skip that actually skips.**
    "Skip the tour" is drawn on every welcome card and in the flat, but it
    only skips the carousel; the coach marks still arrive. One control, one
    meaning.
    *tiny* — `screens/FlatCoach.tsx`, `screens/WelcomeScreen.tsx`

22. **Fade the HUD in after the world, not with it.**
    Everything appears at once, so the first frame is seven panels and a
    raccoon. Hold the HUD back 600 ms and stagger it in from the edges; the
    player's eye lands on the room first.
    *small* — `hud/Hud.tsx`, `hud/hud.module.css`

23. **A first-run camera move.**
    Open on a wide shot of the whole flat for two seconds, then ease down to
    the play camera. It costs nothing, it establishes the space, and it is the
    cheapest "production value" in the game.
    *small* — `scene/CameraRig.tsx`

24. **Measure the ninety seconds and keep measuring.**
    Add an e2e that times cold load to first player-controlled frame at phone
    size and fails over a budget. Right now nobody knows the number, and it is
    the number that decides whether anyone plays.
    *small* — `tests/e2e/`, `playwright.config.ts`

---

## 2. The flat

Reference 04 is the target: pale plank floor, green vertical-batten wainscot
to about 45% height, cream above, chunky props, soft even daylight, near walls
cut low, big foreground planting framing the shot. The flat is the best-built
thing in the game and it is still missing the things that make a room feel
lived in.

25. **There is sky above the walls, indoors.** ★
    At every size, a band of backdrop blue sits directly above the top of the
    wall — in the flat, on the landings, everywhere. You are inside a building
    on the third floor and you can see sky through the ceiling. Replace the
    backdrop above wall height with a soft neutral falloff, or draw a ceiling
    plane that is cut with the near walls.
    *small* — `scene/Apartment.tsx`, `scene/lighting/`

26. **Props on cut walls are left floating.** ★
    At 1440x900 I count a picture frame hanging in space on the left cut
    edge, plant tops with no plant, a clock half off its wall and a bracket in
    mid-air at the top right. The wall dissolve does not take its children
    with it. Parent every wall-mounted prop to its wall segment.
    *medium* — `scene/props/kinds/walls.ts`, `scene/Apartment.tsx`

27. **Nothing in the room touches the floor.** ★
    There are no contact shadows under the plant pots, the lamp base, the
    table legs or the sofa, so the whole room floats a centimetre. One cheap
    blob-shadow decal per floor-standing prop, sized from its footprint, is
    the single biggest "it looks real now" change available.
    *small* — `scene/props/`, `scene/lighting/`

28. **The television is never on.** ★
    It is a flat pale-blue rectangle. A slowly changing emissive panel with
    three or four abstract "programmes", a faint flicker on the wall opposite,
    and a sound bed turns the living room from a set into a room somebody
    lives in.
    *small* — `scene/props/kinds/living.ts`

29. **The window has no view.** ★
    Pure white. Put the city behind it: a two-layer parallax card of the
    district, lit windows at night, rain running down the glass when it rains.
    From inside, that one plane is most of what makes a flat feel like it is
    somewhere.
    *medium* — `scene/props/kinds/walls.ts`, `scene/lighting/`

30. **The light never changes through the day.**
    `timeOfDay01` exists and the sim runs a clock. The flat is lit the same at
    07:00 and 22:00. Drive the key light's colour and angle, the ambient
    warmth, and a lamp-on threshold from the clock.
    *medium* — `scene/lighting/`, `packages/sim`

31. **Lamps that are on should emit.**
    The standard lamp and the desk lamp are geometry with a shade. Give each a
    small emissive shade, a warm pool decal on the floor and a state that
    follows the hour or a switch the raccoon can flick.
    *small* — `scene/props/kinds/living.ts`

32. **Frame the shot with foreground planting, as reference 04 does.**
    The reference puts big soft-focus leaves in the lower corners; it is why
    that frame reads as a photograph of a home rather than a floor plan. Two
    instanced leaf cards at the camera's near corners, dimmed and slightly
    blurred, cost almost nothing.
    *small* — `scene/Apartment.tsx`, `scene/CameraRig.tsx`

33. **The sofa is one red block.** ★
    It is the largest object in the main room and has no cushions, no seam, no
    sag, no darker underside. Three extra boxes and a two-tone material turn
    it into furniture.
    *small* — `scene/props/kinds/living.ts`

34. **Mess should accumulate and be cleanable.**
    The flat is tidy and stays tidy. Spawn mugs, a pizza box, a sock, a bin
    bag as chores go undone, each a real prop the raccoon can pick up. The
    room then tells you how the week has gone before you open any screen.
    *medium* — `packages/sim`, `scene/props/kinds/clutter.ts`

35. **Each flatmate should own a visible corner.**
    Nothing in the flat says who lives there. Give each of the three a shelf,
    a poster, a mug and a pair of shoes in their own colour, and let a bought
    keepsake land in the owner's corner.
    *medium* — `packages/content/src/apartment`, `scene/props/`

36. **Doors should be openable, and shut behind you.**
    The internal doors are flat leaves. `doorSwing.ts` exists for the fridge;
    use the same rig on every door, with a sound and a half-second swing, and
    leave them in the state the last raccoon left them.
    *medium* — `apps/client/src/game/`, `scene/props/kinds/rooms.ts`

37. **The floor plank scale is too large.**
    At the play camera the boards read as about 40 cm wide, which makes the
    room look small and the raccoon look like a toy. Halve the plank width and
    add a very low-contrast seam variation.
    *tiny* — `scene/props/kinds/rooms.ts`

38. **Add a ceiling light that casts the room's main shadow.**
    All lighting is ambient and even, which is why every prop looks like a
    sticker. One soft overhead key with a long soft shadow gives the room its
    volume back without breaking the reference's "soft even daylight".
    *small* — `scene/lighting/`

39. **Give the kitchen a working worktop.**
    Cooking happens in a screen (`screens/larder`). The cooker, the pan, the
    chopping board, the steam and the smell lines should happen at the
    worktop, with the raccoon standing at it. FEEL §1 and §3 both point here.
    *large* — `screens/larder/`, `scene/props/kinds/kitchen.ts`

40. **The bin should fill up.**
    A bin that is always empty is a prop. One that fills over three days,
    smells (a visible wobble line), affects Sanity and needs carrying to the
    landing is a chore loop made of one object.
    *small* — `packages/sim`, `scene/props/kinds/kitchen.ts`

41. **Draw the stand-here mark as a mark, not a ring round the raccoon.**
    In my run the yellow arc was drawn as a large circle clipped by the
    screen, with the raccoon inside it and nothing to walk to. Make it a small
    flat disc with a chevron at the destination, and fade it the moment the
    walk starts.
    *small* — `apps/client/src/game/StandSpot.tsx`

42. **Let the player sit anywhere a person would sit.**
    `restAt` seats the raccoon on the cushion, which was the right fix. Extend
    it: the armchair, the kitchen chairs, the window ledge, the step on the
    landing, the edge of the bath. Sitting is the cheapest way to make a space
    feel occupied.
    *medium* — `packages/sim`, `packages/content/src/apartment`

43. **The raccoon sinks into the sofa.**
    Named in `TODO.md` and still open: only his back and ears clear the
    cushion. The seat height in the rest data is wrong by about 12 cm.
    *tiny* — `packages/content/src/apartment`

44. **The wall frame still blinks.** ★
    The founder's oldest unanswered report. It is z-fighting between the frame
    and the wall: push the frame 2 mm off the wall along its normal, or draw
    it with `polygonOffset`. Twenty minutes.
    *tiny* — `scene/props/kinds/walls.ts`

45. **Add a mirror by the door.**
    A mirror the raccoon stands at to change clothes gives the Wardrobe screen
    a place in the world, which is what FEEL §1 asks of every screen.
    *medium* — `scene/props/kinds/rooms.ts`, `screens/WardrobeScreen.tsx`

46. **Balcony weather.**
    The balcony is the only outdoor surface in the flat. Rain on the rail, a
    washing line that is wet or dry, a chair that is too cold to sit in. Cheap,
    and it connects the flat to the day outside.
    *small* — `scene/props/kinds/rooms.ts`, `packages/sim`

47. **Let the camera breathe when nothing is happening.**
    A very slow idle drift — two or three centimetres over ten seconds — stops
    the frame reading as a still image when the player stops moving.
    *tiny* — `scene/CameraRig.tsx`

48. **Dust in the daylight.**
    A few hundred additive points in the sun shaft from the window, drifting.
    One draw call, and it is the oldest trick there is for making a static
    room feel alive.
    *small* — `scene/lighting/`

49. **The radiator, the meter and the fuse box.**
    Three props that give the Meter Man somewhere to go, the bills somewhere
    to come from, and a winter mechanic somewhere to live. Model them before
    the systems need them.
    *small* — `scene/props/kinds/rooms.ts`

50. **A second room worth being in.**
    Bedroom B is sealed. Until a fourth raccoon needs it, make it a box room:
    the drying rack, the suitcase, the things the flat does not want to look
    at. An empty sealed door is a worse answer than a cupboard.
    *medium* — `packages/content/src/apartment`
