# SUGGESTIONS: everything I would do to ROOMATE, and in what order

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

Written 2026-12-07 by the suggestions lane. No production code was touched to
write it. It is a direction document, not a task list somebody has agreed to:
`docs/QUEUE.md` and `docs/TODO.md` stay the record of what is owed.

**What this is.** The founder asked for a pass over the whole platform — the
ideology, the stack, the flows, the characters, the flat, the street, and
above all the front end: _"the visuals the flows the vibes the looks the
upgrade"_. So this is 295 suggestions, 206 of them on the front end — the
look, the flows, the feel — and the rest on what sits under it.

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

| Size   | Means                                |
| ------ | ------------------------------------ |
| tiny   | under an hour                        |
| small  | half a day                           |
| medium | one to three days                    |
| large  | a week, one lane                     |
| huge   | multiple lanes, or a gate of its own |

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
   _large_ — `apps/client/src/app`, `screens/WelcomeScreen.tsx`, `screens/CreateCharacterScreen.tsx`

2. **Delete the eleven-dot carousel.** ★
   `WelcomeScreen` runs a slideshow with eleven progress dots before the game
   starts. Nobody reads a slideshow to get into a game, and the dots make it
   look longer than it is. Keep at most one card, in the world, pointing at a
   real object.
   _small_ — `apps/client/src/screens/WelcomeScreen.tsx`

3. **Move the account prompt to the end of day one.** ★
   "Save your progress? PLAY AS GUEST / ASK ME LATER" appears about twenty
   seconds in, before the player has anything worth saving. Ask at the Lights
   Out card on day one, when there is a day to lose, and the answer changes.
   _small_ — `screens/WelcomeScreen.tsx`

4. **The coach card must not cover the control it describes.**
   "Learn to move — drag the stick and walk into another room" is drawn over
   the joystick and over the raccoon. Anchor coach marks to a side of the
   screen the referenced element is not on, and shrink them to one line.
   _small_ — `apps/client/src/ui/CoachMark.tsx`, `screens/FlatCoach.tsx`

5. **Give the title screen a rendered night city, not a blurred flat with a
   purple wash.** ★
   The backdrop today is the flat photographed, blurred and tinted indigo —
   which is exactly the generic gradient CLAUDE.md §6 forbids, however it got
   there. Board 01 shows a real night skyline with lit windows. Render a
   shallow parallax city: three silhouette layers, a few lit windows that
   flicker on over twenty seconds, and the raccoon in front of it.
   _medium_ — `apps/client/src/ui/NightCity.tsx`, `screens/TitleScreen.tsx`

6. **The title raccoon has no floor.** ★
   He stands on a soft purple ellipse with no contact shadow and no ground
   plane, which is why he reads as a cut-out. Put him on a lit rooftop ledge
   or a doormat with a hard contact shadow under the feet.
   _small_ — `screens/TitleScreen.tsx`, `screens/RaccoonPreview.tsx`

7. **Hold the loading screen on a real frame, not a blur.**
   The boot screen blurs the flat behind the bar. A sharp, well-composed shot
   of the flat with a slow 3% push-in reads as a game; a blur reads as a
   placeholder. Keep the loading lines, they are good.
   _small_ — `screens/BootScreen.tsx`

8. **The loading bar must not sit at 99%.**
   It reached 99% and held there for several seconds in my run, which is the
   classic sign of a bar driven by asset count rather than by time. Drive it
   from actual bytes and frames, and if the last step is long, name it.
   _small_ — `screens/BootScreen.tsx`

9. **PLAY should say what it resumes.** ★
   A returning player gets the same PLAY as a new one. Make it CONTINUE with
   "Day 4, rent in two days" under it, and put NEW FLAT below. The first
   thing a returning player should feel is that the week kept going.
   _small_ — `screens/TitleScreen.tsx`, `state/`

10. **Unlock audio on the Play button and prove it.**
    CLAUDE.md §3 requires audio to unlock on first tap, and `audio/bus.ts`
    says it is wired to Play. There is no test and no sound to hear. Add an
    e2e that asserts the context is running after Play, and a two-second
    musical sting at the title so a player knows sound exists.
    _small_ — `audio/bus.ts`, `tests/e2e/`

11. **Let the player choose a raccoon from the roster, not from three.** ★
    `characters.ts` has four, three playable. The founder has just supplied
    fifteen. Even if only three have models, show the whole cast with the
    unmodelled ones as "soon" rather than hidden, so the player sees the world
    is bigger than the flat.
    _medium_ — `packages/content/src/characters.ts`, `screens/CreateCharacterScreen.tsx`

12. **The character tiles should be renders, not flat icons.**
    The three choice tiles are 2D vector faces while the preview above them is
    a 3D model, so the thing you tap is not the thing you get. Bake one
    turntable frame per character at build time and use it on the tile.
    _small_ — `screens/CreateCharacterScreen.tsx`, `tools/`

13. **START must never be disabled without a reason.** ★
    With no name typed, START is a dead grey slab with no explanation, which
    breaks CLAUDE.md §6. Pre-fill a random name from a list, or let START
    mean "surprise me" and name the raccoon for them.
    _tiny_ — `screens/CreateCharacterScreen.tsx`

14. **Put clothes in the creator.**
    The roster is entirely about outfits — scrubs, a courier jacket, a chef's
    coat, dungarees, a puffer. Creation offers height and girth sliders and
    nothing to wear. Three slots (top, head, feet) with four options each is a
    day's work and triples how personal the raccoon feels.
    _medium_ — `screens/CreateCharacterScreen.tsx`, `scene/WornItems.tsx`

15. **Keep one camera distance across the creator steps.**
    The preview raccoon changes size between Raccoon, Personality, Build and
    Name because each step lays out differently. Lock the stage height and let
    the panel below scroll under it.
    _tiny_ — `screens/CreateCharacterScreen.module.css`

16. **Name the creator in our own voice.**
    "SELECT", "NEXT", "START" are web words on a chunky game button.
    `NAMING.md` asks for the game's own voice: "That's him", "Go on", "Move
    in". Small change, large effect on tone.
    _tiny_ — `packages/content/src/copy.ts`

17. **Show the flat behind the creator.** ★
    The creator stage is an empty indigo void. Put the raccoon in the actual
    hall of Flat 3B with the camera close, so creation already happens in the
    place the player is about to live.
    _medium_ — `screens/CreateCharacterScreen.tsx`, `scene/studio/`

18. **Arrive with a door, not a fade.**
    The transition from the creator into the flat is a load. It should be:
    key in the door, door swings, camera follows you in, the flatmates look
    up. `world/place/PlaceTransition.tsx` already has the machinery.
    _medium_ — `world/place/PlaceTransition.tsx`, `game/FlatGame.tsx`

19. **One first line, said out loud by a flatmate.**
    The first thing that happens in the flat should be another raccoon
    speaking to you by name. `SpeechLayer.tsx` exists and is unused in the
    first minute. "You must be the new one. Kettle's broken."
    _small_ — `hud/SpeechLayer.tsx`, `packages/content/src/copy.ts`

20. **The opening quest title has a typo in it.**
    "Meet the Roomates" reads as a misspelling of flatmates even though
    ROOMATE is the brand. In body copy use the plural the brand doesn't own:
    "Meet the others", "Meet the flat".
    _tiny_ — `packages/content/src/copy.ts`

21. **Give the first ninety seconds a skip that actually skips.**
    "Skip the tour" is drawn on every welcome card and in the flat, but it
    only skips the carousel; the coach marks still arrive. One control, one
    meaning.
    _tiny_ — `screens/FlatCoach.tsx`, `screens/WelcomeScreen.tsx`

22. **Fade the HUD in after the world, not with it.**
    Everything appears at once, so the first frame is seven panels and a
    raccoon. Hold the HUD back 600 ms and stagger it in from the edges; the
    player's eye lands on the room first.
    _small_ — `hud/Hud.tsx`, `hud/hud.module.css`

23. **A first-run camera move.**
    Open on a wide shot of the whole flat for two seconds, then ease down to
    the play camera. It costs nothing, it establishes the space, and it is the
    cheapest "production value" in the game.
    _small_ — `scene/CameraRig.tsx`

24. **Measure the ninety seconds and keep measuring.**
    Add an e2e that times cold load to first player-controlled frame at phone
    size and fails over a budget. Right now nobody knows the number, and it is
    the number that decides whether anyone plays.
    _small_ — `tests/e2e/`, `playwright.config.ts`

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
    _small_ — `scene/Apartment.tsx`, `scene/lighting/`

26. **Props on cut walls are left floating.** ★
    At 1440x900 I count a picture frame hanging in space on the left cut
    edge, plant tops with no plant, a clock half off its wall and a bracket in
    mid-air at the top right. The wall dissolve does not take its children
    with it. Parent every wall-mounted prop to its wall segment.
    _medium_ — `scene/props/kinds/walls.ts`, `scene/Apartment.tsx`

27. **Nothing in the room touches the floor.** ★
    There are no contact shadows under the plant pots, the lamp base, the
    table legs or the sofa, so the whole room floats a centimetre. One cheap
    blob-shadow decal per floor-standing prop, sized from its footprint, is
    the single biggest "it looks real now" change available.
    _small_ — `scene/props/`, `scene/lighting/`

28. **The television is never on.** ★
    It is a flat pale-blue rectangle. A slowly changing emissive panel with
    three or four abstract "programmes", a faint flicker on the wall opposite,
    and a sound bed turns the living room from a set into a room somebody
    lives in.
    _small_ — `scene/props/kinds/living.ts`

29. **The window has no view.** ★
    Pure white. Put the city behind it: a two-layer parallax card of the
    district, lit windows at night, rain running down the glass when it rains.
    From inside, that one plane is most of what makes a flat feel like it is
    somewhere.
    _medium_ — `scene/props/kinds/walls.ts`, `scene/lighting/`

30. **The light never changes through the day.**
    `timeOfDay01` exists and the sim runs a clock. The flat is lit the same at
    07:00 and 22:00. Drive the key light's colour and angle, the ambient
    warmth, and a lamp-on threshold from the clock.
    _medium_ — `scene/lighting/`, `packages/sim`

31. **Lamps that are on should emit.**
    The standard lamp and the desk lamp are geometry with a shade. Give each a
    small emissive shade, a warm pool decal on the floor and a state that
    follows the hour or a switch the raccoon can flick.
    _small_ — `scene/props/kinds/living.ts`

32. **Frame the shot with foreground planting, as reference 04 does.**
    The reference puts big soft-focus leaves in the lower corners; it is why
    that frame reads as a photograph of a home rather than a floor plan. Two
    instanced leaf cards at the camera's near corners, dimmed and slightly
    blurred, cost almost nothing.
    _small_ — `scene/Apartment.tsx`, `scene/CameraRig.tsx`

33. **The sofa is one red block.** ★
    It is the largest object in the main room and has no cushions, no seam, no
    sag, no darker underside. Three extra boxes and a two-tone material turn
    it into furniture.
    _small_ — `scene/props/kinds/living.ts`

34. **Mess should accumulate and be cleanable.**
    The flat is tidy and stays tidy. Spawn mugs, a pizza box, a sock, a bin
    bag as chores go undone, each a real prop the raccoon can pick up. The
    room then tells you how the week has gone before you open any screen.
    _medium_ — `packages/sim`, `scene/props/kinds/clutter.ts`

35. **Each flatmate should own a visible corner.**
    Nothing in the flat says who lives there. Give each of the three a shelf,
    a poster, a mug and a pair of shoes in their own colour, and let a bought
    keepsake land in the owner's corner.
    _medium_ — `packages/content/src/apartment`, `scene/props/`

36. **Doors should be openable, and shut behind you.**
    The internal doors are flat leaves. `doorSwing.ts` exists for the fridge;
    use the same rig on every door, with a sound and a half-second swing, and
    leave them in the state the last raccoon left them.
    _medium_ — `apps/client/src/game/`, `scene/props/kinds/rooms.ts`

37. **The floor plank scale is too large.**
    At the play camera the boards read as about 40 cm wide, which makes the
    room look small and the raccoon look like a toy. Halve the plank width and
    add a very low-contrast seam variation.
    _tiny_ — `scene/props/kinds/rooms.ts`

38. **Add a ceiling light that casts the room's main shadow.**
    All lighting is ambient and even, which is why every prop looks like a
    sticker. One soft overhead key with a long soft shadow gives the room its
    volume back without breaking the reference's "soft even daylight".
    _small_ — `scene/lighting/`

39. **Give the kitchen a working worktop.**
    Cooking happens in a screen (`screens/larder`). The cooker, the pan, the
    chopping board, the steam and the smell lines should happen at the
    worktop, with the raccoon standing at it. FEEL §1 and §3 both point here.
    _large_ — `screens/larder/`, `scene/props/kinds/kitchen.ts`

40. **The bin should fill up.**
    A bin that is always empty is a prop. One that fills over three days,
    smells (a visible wobble line), affects Sanity and needs carrying to the
    landing is a chore loop made of one object.
    _small_ — `packages/sim`, `scene/props/kinds/kitchen.ts`

41. **Draw the stand-here mark as a mark, not a ring round the raccoon.**
    In my run the yellow arc was drawn as a large circle clipped by the
    screen, with the raccoon inside it and nothing to walk to. Make it a small
    flat disc with a chevron at the destination, and fade it the moment the
    walk starts.
    _small_ — `apps/client/src/game/StandSpot.tsx`

42. **Let the player sit anywhere a person would sit.**
    `restAt` seats the raccoon on the cushion, which was the right fix. Extend
    it: the armchair, the kitchen chairs, the window ledge, the step on the
    landing, the edge of the bath. Sitting is the cheapest way to make a space
    feel occupied.
    _medium_ — `packages/sim`, `packages/content/src/apartment`

43. **The raccoon sinks into the sofa.**
    Named in `TODO.md` and still open: only his back and ears clear the
    cushion. The seat height in the rest data is wrong by about 12 cm.
    _tiny_ — `packages/content/src/apartment`

44. **The wall frame still blinks.** ★
    The founder's oldest unanswered report. It is z-fighting between the frame
    and the wall: push the frame 2 mm off the wall along its normal, or draw
    it with `polygonOffset`. Twenty minutes.
    _tiny_ — `scene/props/kinds/walls.ts`

45. **Add a mirror by the door.**
    A mirror the raccoon stands at to change clothes gives the Wardrobe screen
    a place in the world, which is what FEEL §1 asks of every screen.
    _medium_ — `scene/props/kinds/rooms.ts`, `screens/WardrobeScreen.tsx`

46. **Balcony weather.**
    The balcony is the only outdoor surface in the flat. Rain on the rail, a
    washing line that is wet or dry, a chair that is too cold to sit in. Cheap,
    and it connects the flat to the day outside.
    _small_ — `scene/props/kinds/rooms.ts`, `packages/sim`

47. **Let the camera breathe when nothing is happening.**
    A very slow idle drift — two or three centimetres over ten seconds — stops
    the frame reading as a still image when the player stops moving.
    _tiny_ — `scene/CameraRig.tsx`

48. **Dust in the daylight.**
    A few hundred additive points in the sun shaft from the window, drifting.
    One draw call, and it is the oldest trick there is for making a static
    room feel alive.
    _small_ — `scene/lighting/`

49. **The radiator, the meter and the fuse box.**
    Three props that give the Meter Man somewhere to go, the bills somewhere
    to come from, and a winter mechanic somewhere to live. Model them before
    the systems need them.
    _small_ — `scene/props/kinds/rooms.ts`

50. **A second room worth being in.**
    Bedroom B is sealed. Until a fourth raccoon needs it, make it a box room:
    the drying rack, the suitcase, the things the flat does not want to look
    at. An empty sealed door is a worse answer than a cupboard.
    _medium_ — `packages/content/src/apartment`

---

## 3. The interface

The HUD, panels, sheets, type, colour, icons, spacing, motion, empty states,
loading states, error states, the thumb zone. This is where the founder's
word "generational" is won or lost, and it is where the build currently
looks most like a competent web app and least like a game.

51. **Decide what the interface is made of, once.** ★
    Today there are three visual languages on screen at the same time: navy
    pill chips at the top, olive-green cards in the middle, gold pill buttons
    at the bottom, plus a violet tooltip. Pick one — the concept boards say
    ink-outlined cards with a warm face and a gold accent — and let the other
    two go. Everything below this line gets easier once this is settled.
    _medium_ — `apps/client/src/styles/tokens.css`, `ui/`

52. **The day/night interface theme is costing more than it earns.** ★
    `theme.css` swaps the whole palette on the in-game hour, so the Jar is
    indigo at 22:00 and olive at 14:00. A player experiences it as the app
    changing identity between screens. Keep the brand chrome fixed and let the
    hour move one thing only — the header band, or the scrim behind a sheet.
    _medium_ — `apps/client/src/styles/theme.css`, `state/theme.ts`

53. **Cut the HUD to four things.** ★
    At phone size I counted: an avatar stack, a day/time pill, a coin pill, a
    grid button, a settings button, a pause button, a needs panel, a quest
    card, two gold action pills, an emote button, a sparkle button, a camera
    arrow and a joystick. Fourteen controls over a 390 px frame. Keep clock,
    coins, needs and the action; everything else moves into pause.
    _medium_ — `hud/Hud.tsx`, `hud/hud.module.css`

54. **The needs panel is the biggest thing on screen and the least urgent.** ★
    Three labelled bars with a heading occupy the top right quarter. Replace
    with three thin arcs or a single 44 px ring that only expands when a need
    crosses a threshold, with the full panel one tap away.
    _small_ — `hud/NeedsPanel.tsx`, `ui/NeedBar.tsx`

55. **One action affordance, not five.**
    "Out to the landing", "Check Post", a sparkle button, an emote button and
    a play triangle all sit in the bottom-right thumb zone with no hierarchy.
    One primary action button that names the nearest thing, one secondary ring
    that opens the rest.
    _medium_ — `hud/Hud.tsx`, `ui/RadialMenu.tsx`

56. **The doorway button says its name twice.**
    "Into Number 14" above "Number 14". Already found in our own proof shots
    and still open. The subtitle should carry what happens, not the noun again.
    _tiny_ — `hud/ActionPrompt.tsx`

57. **Give the HUD a layout contract per band and test it.** ★
    The HUD is positioned with absolute coordinates per element, which is why
    the coach card lands on the joystick and the quest card lands on the
    needs panel. Define four zones (status, context, world marks, controls),
    place everything in a zone, and add a Playwright test that fails on
    overlapping bounding boxes at all five sizes.
    _medium_ — `hud/hud.module.css`, `tests/e2e/hud-layout.spec.ts`

58. **At desktop width, replace the bottom tab bar with a side rail.**
    Seven navy tabs across the foot of a 1440 px screen is a phone layout
    stretched. The rail already exists in the shell; the in-world HUD should
    use it too, freeing the bottom for the world.
    _medium_ — `ui/TabBar.tsx`, `hud/FlatTabs.tsx`

59. **Every screen is a stack of outlined cards, and it reads as admin.** ★
    The Jar, Work, Map, Life, Shop, Den all share one shape: back arrow,
    title, coin, then rounded rectangles with a label strip. Give each screen
    one piece of art that belongs to it — the jar itself, a shift board, a
    hand-drawn plan, a shelf — above the fold.
    _large_ — `apps/client/src/screens/`

60. **The shop sells things you cannot see.** ★
    Thirty-four items as text rows with a price. In a game about stuff, every
    item should have its 3D model rendered as a small turntable or a baked
    sprite. This is the highest-value art task in the whole interface.
    _medium_ — `screens/ShopScreen.tsx`, `tools/`

61. **The district map draws a brown rectangle labelled "1 Market hall".**
    That is a placeholder shipped on a screen a player can reach, which FEEL
    §10 forbids. Either draw the real plan from the district data or do not
    draw the District level at all until it is real.
    _medium_ — `screens/MapScreen.tsx`, `screens/map/`

62. **Money should move, visibly, every time.** ★
    FEEL §8 asks for it and nothing does it yet. One shared component: the
    coin chip pulses, the number counts from old to new over 220 ms with an
    ease-out, coins fly from the chip toward the thing bought, and the
    receipt line slides into the Trail. `ui/useCountUp.ts` is already there.
    _medium_ — `ui/CoinChip.tsx`, `hud/CoinPill.tsx`, `ui/feedback.ts`

63. **Nothing on screen reacts to being pressed hard enough.**
    Buttons have states but the press has no travel. Add 2 px of downward
    translate, the inset shadow that is already in tokens, and a 90 ms
    release. A chunky game button must feel like a key.
    _tiny_ — `ui/Button.module.css`

64. **One gold, used for one thing.**
    Gold is currently the brand, the primary button, the coin, the action
    pill, the quest heading, the progress bar and the selected tab. When
    everything is the accent, nothing is. Reserve gold for money and the
    single primary action per screen.
    _small_ — `styles/tokens.css`, `ui/`

65. **Type: three sizes on a phone, not six.**
    The HUD mixes 14, 15, 18 and 24 px in one frame. The scale in
    `tokens.css` is good; the usage is not. Audit every component against it
    and delete the in-between values.
    _small_ — `styles/tokens.css`, `apps/client/src/**/*.module.css`

66. **The green-on-green cards do not have enough contrast.**
    On the pause sheet, olive cards sit on an olive sheet on an olive scrim
    with an olive border. Separate by lightness, not by hairline: lift the
    card two steps and darken the sheet one.
    _small_ — `screens/pause/pause.module.css`

67. **Sheets should come from the thing that opened them.**
    Every sheet rises from the bottom regardless of where it was triggered.
    Scale and fade from the origin element instead; it is a five-line change
    in `Sheet.tsx` and it makes the interface feel physical.
    _small_ — `ui/Sheet.tsx`

68. **Pause should actually pause.**
    It dims the world and the simulation keeps running under it, which makes
    the one screen a lost player goes to the one place they lose ground.
    Named in `IDEAS.md`, still open, and now also a fairness problem once
    other players are in the room.
    _small_ — `packages/sim`, `game/FlatGame.tsx`

69. **Pause should teach, not list.** ★
    FEEL §9 is explicit: pause is where a lost player understands the game.
    The way map lists twenty-two destinations with no explanation of what any
    of them is for. Add one line under each, and a "what now" card at the top
    that names the single next thing.
    _small_ — `screens/pause/WayMap.tsx`, `packages/content/src/copy.ts`

70. **A loading state for every wait that has a name.**
    `ui/LoadingState.tsx` and `Skeleton.tsx` exist and most screens do not use
    them: a screen that reads live data either pops or blanks. Name every
    wait and give it a skeleton of the right shape.
    _small_ — `ui/LoadingState.tsx`, `screens/`

71. **An empty state that offers the way out.**
    "Nothing to use. The shop is on the home screen" is text where a button
    should be. Every empty state gets an illustration, one line and the
    action that fills it.
    _small_ — `ui/EmptyState.tsx`

72. **A friendly failure and a retry on every network screen.**
    Friends, Ranks and the Together screen all read from the server. There is
    an `ErrorScreen` but no per-panel failure. One component: what broke, in
    plain words, and a retry that works.
    _small_ — `ui/`, `screens/FriendsScreen.tsx`, `screens/LeaderboardScreen.tsx`

73. **Toasts need a queue and a priority.**
    Listed in `IDEAS.md` and still unbuilt. With sound, money and multiplayer
    arriving, three toasts will collide within a week of real play.
    _small_ — `ui/Toast.tsx`

74. **The icon set is Lucide and the coin is not.**
    The coin glyph is a bespoke mark, which is right — but then it needs the
    same treatment everywhere: one size ramp, one stroke weight, one optical
    alignment to the number beside it. Today it sits high against the digits.
    _tiny_ — `ui/CoinChip.tsx`

75. **The joystick does not look like a control.**
    It is a translucent grey disc with a white dot and no ring, no notches,
    no travel feedback. Give it a moulded outer ring, a visible knuckle and a
    direction trail under the thumb.
    _small_ — `apps/client/src/input/`

76. **Nothing between the thumb and the world highlights what it will touch.** ★
    Walking up to an object changes a label in the corner. The object itself
    should take a rim light and a small floating tag. The interface should
    live in the world where it can.
    _medium_ — `scene/`, `hud/OffscreenMarkers.tsx`

77. **The yellow locator pin is bigger than the raccoon on the street.**
    In `docs/screens/lane2/street-390x844.jpg` the pin hides the character it
    is pointing at. Shrink it, move it to a shoulder offset, and fade it when
    the raccoon is already readable.
    _tiny_ — `scene/PlayerLocator.tsx`

78. **Numbers that change should animate; numbers that do not should not.**
    `useCountUp` exists and is barely used. Coins, rent, bond, stock: count.
    Clock: do not. Make it a rule written in the kit.
    _small_ — `ui/useCountUp.ts`

79. **Put the game's own art in the interface chrome.**
    Every panel is geometry. Give the sheet handle a woven texture, the card
    corner a taped-paper fold, the header a painted band. Four tiny textures
    at 64 px break the vector flatness that makes an interface read as made
    by a tool rather than a person.
    _small_ — `ui/Panel.module.css`, `apps/client/public/assets/`

80. **Nothing on a card tells you it can be tapped.**
    Rows, cards and tiles all look the same whether they lead somewhere or
    not. One chevron, one rule: if it opens something, it ends in a chevron.
    _tiny_ — `ui/MenuRow.tsx`, `ui/Panel.tsx`

81. **The gallery at `?kit` should be the contract, and a screenshot test.**
    There is a component gallery. Photograph it at the five sizes on every
    interface change and diff it, so drift is caught by a machine instead of
    by the founder's phone.
    _small_ — `ui/gallery/`, `tests/e2e/`

82. **A single "what is this screen" line per screen, in content.**
    Raised in `IDEAS.md` for the way map; it belongs on every screen. One
    twelve-word line under the title, written once in `copy.ts`.
    _small_ — `packages/content/src/copy.ts`

83. **The quest card is the loudest thing on screen and the least changing.**
    It occupies the upper-left third on a phone with three lines of static
    text. Collapse it to a single pill with the quest name, expanding on tap.
    _small_ — `hud/QuestCard.tsx`

84. **Status chips should group, not float.**
    Day, time, phase and coins are three separate pills with three separate
    shadows. One bar with internal dividers reads as a designed object; three
    pills read as three decisions.
    _small_ — `hud/ClockPill.tsx`, `hud/CoinPill.tsx`

85. **Motion needs a house style on entry as well as on exit.**
    Tokens define five durations and five curves; most things appear with
    opacity alone. Cards should arrive with 8 px of travel and a 0.98 scale,
    on `--ease-back`, staggered 40 ms.
    _small_ — `ui/`, `styles/tokens.css`

86. **Settings should be searchable and sectioned.**
    It is a 12 KB single scroll. Group into Sound, Picture, Controls,
    Readability, Account, and add the search box already proposed.
    _small_ — `screens/SettingsScreen.tsx`

87. **Make one screen perfect and copy it.** ★
    Rather than lifting twenty-two screens two points each, take the Jar,
    give it art, motion, sound, empty and error states, and make it the
    reference implementation every other screen is measured against.
    _medium_ — `screens/JarScreen.tsx`

88. **The pause sheet should not leave the HUD fully drawn behind it.**
    Fourteen controls dimmed to 40% is still fourteen controls. Blur and
    desaturate the world, and hide the HUD entirely while pause is open.
    _tiny_ — `screens/pause/pause.module.css`

89. **Decide what happens on rotate, on a phone.**
    Portrait is the main target and the manifest does not lock orientation
    (`DECISIONS.md`, 6 Dec). There is no landscape phone layout. Either build
    one or show a friendly "turn me back" card; silence is the worst answer.
    _small_ — `app/`, `styles/global.css`

90. **A real text-size setting, proven at the extremes.**
    `textSize` exists in the profile. Photograph every screen at the largest
    setting at 360x780 and fix what breaks; at present nothing proves it.
    _small_ — `styles/accessibility.css`, `tests/e2e/`

---

## 4. The street and the city

The founder has photographed this twice and we have photographed it once
more. `docs/screens/lane2/street-390x844.jpg` is the evidence: a beige wall
with two white bands, a grey road with no markings, a brown box with a
smaller box on it standing in for a car, no kerb, no door, no person, no
sound. The budget is unchanged — 40 draw calls in a street view, the living
layer costing 4 to 6 of them.

91. **A car needs a silhouette.** ★
    Bonnet, a cabin set back, a roofline that falls, four wheels that are
    visibly round, glass darker than the body, two lights. Eight boxes
    instead of two, one shared mesh, three colourways, instanced. This is
    half a day and it answers a complaint he has made twice.
    _small_ — `packages/world/src/`, `scene/props/kinds/`

92. **Cars need to be on the road, in lanes, at speed.**
    In `docs/screens/laneI/traffic-measured-390x844.jpg` they sit at odd
    angles across the pavement. Whatever the traffic model says, what is
    drawn is scattered furniture. Snap to lane centrelines and face the
    direction of travel.
    _medium_ — `packages/world/src/`, `world/transit/`

93. **Shopfronts at eye level.** ★
    Buildings are extruded blocks with white banding and nothing a person
    could walk into. A street reads as a street because of doors, awnings,
    signs, steps and railings in the lowest three metres. Build one ground
    floor kit — door, window, awning, sign board, step, shutter — and
    instance it along every frontage.
    _large_ — `packages/world/src/`, `packages/content/src/city/`

94. **Somebody must be on the street.** ★
    Not one living thing is in frame. Six to ten instanced walkers on looped
    spline paths, a dog, a cat on a wall, pigeons that scatter. FEEL §6 is
    explicit that this is the difference between a model and a place.
    _medium_ — `packages/world/src/`, `scene/`

95. **The pavement needs a kerb and a gutter.**
    Road and pavement are the same plane at the same height in two greys. One
    15 cm step and a darker gutter line, and the whole street gains depth for
    almost nothing.
    _tiny_ — `packages/world/src/`

96. **The road needs markings.**
    A centre line, a crossing, a drain, a manhole, a patch of repair. Five
    decals on one atlas, one draw call, and the road stops being a carpet.
    _small_ — `packages/world/src/`

97. **Street furniture.**
    Bins, bollards, a post box, a bench, a bus shelter with nothing scheduled,
    a lamppost that lights at dusk, scaffolding on one building. These are the
    objects that make a block feel specific.
    _medium_ — `packages/world/src/`

98. **The trees are green hexagons on sticks.**
    Three canopy shapes with two-tone shading and a slight lean, instanced
    with a per-instance rotation and scale, instead of one blob repeated.
    _small_ — `packages/world/src/`

99. **Nothing casts a shadow outdoors.** ★
    No building shadow on the road, no car shadow, no tree shadow. One
    directional light with a cascaded shadow on the near 30 metres, plus
    blob decals beyond it, and the street gains all of its volume.
    _medium_ — `scene/lighting/`

100.  **Time of day on the street.** ★
      Lamps on at dusk, windows lit at night, shutters down, the sky colour
      moving through the day. The clock already runs outside the flat; nothing
      outdoors reads it.
      _medium_ — `packages/world/src/`, `scene/lighting/`

101.  **Weather, starting with rain.**
      Rain is the cheapest weather and the most felt: a particle sheet, wet
      ground reflectance, puddles, raccoons walking faster, an umbrella in the
      shop. It also gives the flat's window something to do.
      _large_ — `packages/sim`, `scene/`, `packages/world/src/`

102.  **A horizon.**
      The street views end in fog or nothing. Put a low silhouette skyline card
      at distance with three parallax layers, so looking down a road shows a
      city rather than a void.
      _small_ — `packages/world/src/`

103.  **Shops should look shut when they are shut.**
      The hours system works — the keeper says when he opens. The building does
      not change. Shutter down, lights off, sign unlit, a chair stacked.
      _small_ — `packages/content/src/city/`, `world/venue/`

104.  **An interior for every shop the player can enter, or no door.**
      The grocer has an inside. The other five are counters on a pavement.
      Either reuse the grocer kit for all six or make the five explicitly
      counter-service, with a hatch rather than a door.
      _large_ — `packages/content/src/city/`

105.  **The keeper is two boxes and a blob.** ★
      Already in `TODO.md` as open. The rigged raccoon exists; instance it. One
      keeper is worth more than ten props because it is the thing the player
      looks at while transacting.
      _medium_ — `scene/CharacterRig.tsx`, `world/venue/`

106.  **The player renders as a plain capsule inside the grocer.**
      Open in `TODO.md`. A player who walks into a shop and becomes a brown
      pill will not trust anything else the game shows them.
      _small_ — `world/place/`, `scene/LocalPlayer.tsx`

107.  **Market stalls want one owner.**
      Two lanes draw furniture at the same spot, so the keeper stands at the
      end of the stall rather than behind it. One stall object that owns its
      canopy, table, crates and keeper position.
      _small_ — `packages/content/src/city/`

108.  **The city grid is too regular.**
      In the founder's `04-camera-too-far.png` the blocks are the same size in
      the same arrangement in every direction. Vary block size, insert a
      square, a park, a canal or a railway cut, and give two or three
      buildings a distinctive roof so the city has landmarks of its own
      invention.
      _large_ — `packages/world/src/`

109.  **Name the district on screen when you arrive.**
      A place that announces itself — a card that fades in with the name and
      one line — is how a world tells you it has parts. Our own invented names
      only, per `NAMING.md`.
      _small_ — `world/place/PlaceTransition.tsx`

110.  **Walking out of the building should be a shot.**
      Door opens, camera swings from indoor to outdoor framing over 800 ms,
      street noise rises. Today it is a cut.
      _small_ — `world/place/PlaceTransition.tsx`, `scene/CameraRig.tsx`

111.  **The lift is still a fade.** ★
      FEEL §5 writes down seven beats and the build has two and an overlay.
      The car as a place, doors on a timer, the indicator counting, the panel
      inside, the camera with the raccoon. The founder named the lift as the
      test case for the whole file.
      _large_ — `packages/content/src/building/`, `world/building/`

112.  **The lift panel should be a panel, not a list.**
      It is a vertical list of rows that reads like a settings menu. Make it a
      metal plate with round buttons that light, in two columns, with the
      floor indicator above it.
      _small_ — `world/building/`, `ui/`

113.  **Stairs the raccoon actually climbs.**
      The second half of FEEL §5. Also fixes the stairwell soffit that reads
      as a slab of debris at desktop width.
      _large_ — `world/building/`

114.  **Cabs: hail, arrive, get in, ride, pay, get out.**
      FEEL §8. Today it is a quote sheet and a teleport. At minimum: the car
      pulls up, the door opens, the raccoon walks in, and the fare leaves the
      Jar on screen as you arrive.
      _large_ — `world/transit/`, `screens/transit/`

115.  **A 20-coin fare for 76 metres is not credible.**
      That is what the Kerb quote sheet showed me. Either distances are too
      short or the fare is too high; the player will notice before we do.
      Price a ride against what a shift pays and what a walk costs in time.
      _small_ — `packages/content/src/economy.ts`

116.  **Walking somewhere should be possible and worth it.**
      If every journey is a paid ride, the city is a menu. Make walking free,
      slower, and occasionally rewarding: you pass a stall, you meet somebody,
      you find a thing on the pavement.
      _medium_ — `packages/sim`, `world/transit/`

117.  **Street sound, in three layers.**
      A distant traffic bed, a mid layer of footsteps and shutters, and near
      one-shots keyed to what is close. Nothing outdoors makes any sound today.
      _medium_ — `audio/`, `packages/content/src/`

118.  **A crossing that makes you wait.**
      A pedestrian crossing with a light the raccoon waits at is ten seconds of
      enforced observation of the street, which is how a player notices a
      street exists.
      _small_ — `packages/world/src/`

119.  **One alley, one rooftop, one underpass.**
      Three places that are not a street grid, so the city has texture and the
      night out, the delivery job and the quiet conversation have somewhere to
      happen.
      _large_ — `packages/content/src/city/`

120.  **Litter, posters and wear.**
      A clean city is a rendering. Add a decal set: a taped poster, a paint
      patch, a stain, a scuff at door height, a bike chained to a rail.
      _small_ — `packages/world/src/`

121.  **The six lives have no address.** ★
      The Mend, the Tin Lantern, the Watchhouse and the Night Class each carry
      a `placeKey` that nothing resolves. The rules are built and tested; they
      are a system with no world attached, which is the gap between a feature
      and a life.
      _large_ — `packages/content/src/city/places.ts`

122.  **Delivery should arrive at the door.**
      The Delivery Rider is in the roster. A moped that pulls up, a knock, a
      bag handed over at the flat door, is one loop that uses the street, the
      building and the flat at once.
      _medium_ — `packages/sim`, `world/`

123.  **The far distance needs a cheaper raccoon.**
      Before the street gets busy, add a two-level LOD for the character and a
      billboard beyond 25 metres. Otherwise the living layer costs the whole
      draw budget.
      _medium_ — `scene/CharacterRig.tsx`, `perf/`

124.  **At street distance the raccoon reads as a flat sticker.**
      Named in `TODO.md`. It is lighting and scale: there is no key light
      outdoors and no contact shadow, so he has no volume. Fix with 99 and a
      slight camera pitch-down.
      _small_ — `scene/lighting/`, `scene/CameraRig.tsx`

---

## 5. The characters

Fifteen named raccoons arrived in `docs/refs/characters/roster/` on three
sheets, plus eight single T-poses of service roles. They are the most
valuable thing the founder has sent since the apartment boards, because each
one implies a job, a routine, a place and a relationship. Three sheets:
services — the Night Nurse, the Landlord, the Delivery Rider and the Meter
Man (the sheet's fifth figure was withdrawn by the founder); city — the Student, the Influencer, the Musician, the
Tech Bro, the Banker; flatmates — the Bill-Payer, the Freeloader, the Crypto
Degen, the Night Owl, the Gym Bro. The T-poses add a shopkeeper, a cook, a
server, a caretaker, a meter reader and a rider.

**What I am matching.** Crisp grey and cream fur with a hard black mask,
clean silhouettes, one strong garment colour each, chunky paws, a banded tail
that reads at a distance. What is in the build is none of that.

125. **The playable raccoon does not look like the approved raccoons.** ★
     Side by side with any T-pose, the model in the game is a dark brown mass
     with shell-shaped fur clumps, almost no mask contrast, no clothing, and
     a gold chain standing in for character. Re-generate or re-shade the three
     playable models against the sheets: light face, dark mask, grey body,
     short even fur, and clothes. This is the highest-value art fix in the
     project.
     _large_ — `apps/client/public/assets/raccoon/`, `scene/studio/characterMaterial.ts`

126. **Clothing must be a layer, not baked into the model.** ★
     Fifteen characters times a wardrobe is not fifteen models. One body, one
     head, and garment meshes on sockets — `scene/WornItems.tsx` and
     `wearSockets.ts` already do this for worn items. Every roster character
     then becomes data: body tint, garment set, accessory.
     _large_ — `scene/WornItems.tsx`, `packages/content/src/characters.ts`

127. **Redraw every garment logo-free.** ★
     The reference sheets carry trainers with a brand-shaped swoosh, a smiley
     patch, and a jacket badge that reads as real text. CLAUDE.md §12 forbids
     anything with a logo and `NAMING.md` forbids lifted labels. Our versions
     keep the silhouette and the colour and carry our own marks.
     _small_ — art direction, `docs/refs/characters/README.md`

128. **The Meter Man's overall says METER MAN on it in English.**
     A readable English word on a garment is a localisation problem in a game
     that launches globally. Replace with a symbol — a dial glyph — on a
     badge. Same for any other lettering on clothing.
     _tiny_ — character art

129. **Answered, 2026-12-07: that character is withdrawn.**
     This asked whether a strongly country-specific costume could stay in base
     content under CLAUDE.md §5. The founder's answer was to remove the
     character rather than redraw her. The rule stands for the rest of the cast
     and for every outfit we invent from here: a garment that names a real
     place is his call, not ours, and we ask before we model it.
     _small_ — decided, no work

130. **Everybody wears sunglasses, which kills the eyes.** ★
     Eyes are how a cartoon character acts. On the sheets, only the Student
     has visible eyes and he is instantly the most readable. Make sunglasses
     an accessory a player chooses, not the default face, and give every
     character real eyes with a blink and a look-at.
     _medium_ — `scene/CharacterRig.tsx`, `packages/content/src/characters.ts`

131. **A look-at, so characters notice you.**
     Head and eye tracking toward the nearest raccoon within three metres,
     with a limit and a soft return. One of the cheapest things that makes a
     crowd feel like people rather than props.
     _small_ — `scene/CharacterRig.tsx`

132. **Blink, breathe, shift weight.**
     The idle is one clip. Three additive layers — a blink on a random timer,
     a chest rise, a weight shift every few seconds — stop the standing pose
     reading as paused.
     _medium_ — `scene/studio/idlePose.ts`

133. **A personal idle per character.** ★
     The Gym Bro rolls his shoulders, the Night Owl yawns, the Influencer
     checks a phone, the Landlord taps a foot, the Student adjusts glasses.
     One extra idle clip per character is the difference between a cast and a
     palette swap.
     _medium_ — `scene/studio/idlePose.ts`, `packages/content/src/characters.ts`

134. **A walk per body type.**
     The Gym Bro and the Student should not share a walk. Three gait
     variations — heavy, ordinary, light — selected by build, is cheap and
     reads at any distance.
     _medium_ — `scene/CharacterRig.tsx`

135. **The rig cannot lean, lie down, stretch or react.**
     Noted in `TODO.md` as owned by nobody. The verbs the game already needs:
     sit, lie, lean on a wall, reach to a shelf, carry with two arms, recoil,
     cheer, slump. Eight poses is a week and it unlocks half the FEEL file.
     _large_ — `scene/studio/`, `packages/sim`

136. **Give every character a line they always say.**
     One greeting, one refusal, one goodbye, written in their own voice, is
     what made the six shop keepers work. Extend to the whole cast.
     _small_ — `packages/content/src/`

137. **The Landlord is the game's antagonist and should be felt weekly.** ★
     He knocks on rent day, he is in the stairwell when you are late, he
     leaves a notice on the door. He should never be a screen. The character
     art already exists and is the strongest on the sheets.
     _large_ — `packages/sim`, `packages/content/src/`

138. **The Night Nurse belongs at the Mend, and at your door.**
     The illness system is built and tested with no place to happen. She is
     the face of it: she checks you in, she tells you what it will cost, and
     if a flatmate calls her she comes to the flat.
     _medium_ — `packages/sim/src/life`, `packages/content/src/city/places.ts`

139. **The Meter Man is a bill with a doorbell.**
     He arrives unannounced, reads the meter, and the next bill reflects what
     the flat actually used. It turns an invisible standing job into an
     event with a face.
     _medium_ — `packages/sim`, `packages/content/src/`

140. **The Delivery Rider makes the shop physical.**
     Order from the Larder, the moped arrives in four minutes of game time,
     you meet him at the door, you carry the bag to the kitchen. Groceries
     stop being a number going up.
     _medium_ — `packages/sim`, `world/`

141. **Somebody on the landing is the block's memory.**
     A neighbour who knows who came in late, who the Landlord is chasing and
     what the last tenant did is how a player learns the building has a history
     rather than a corridor, and it gives the landing a reason to be stopped in
     instead of walked through. The character who was to carry this was
     withdrawn, so the role is open: it wants somebody with a door of their own
     on your floor, and no country attached.
     _medium_ — `packages/content/src/building/`

142. **The Student, the Musician and the Influencer are the social layer.**
     They are the raccoons you meet out: at the Night Class, at the Tin
     Lantern, on the step. Give each a place they are reliably found and a
     thing they want, so going out has a point beyond a Spell.
     _large_ — `packages/sim/src/life`, `packages/content/src/city/`

143. **The Banker and the Tech Bro are the money layer.**
     One lends, one offers something that sounds too good. They give the Stash
     and the Trail a face and make a financial decision into a conversation.
     _medium_ — `packages/sim`, `screens/StashScreen.tsx`

144. **The Crypto Degen is a cautionary tale, not a feature.**
     He is a fine character and a dangerous mechanic. Nothing in ROOMATE may
     read as real speculation or as anything that costs real money. He should
     lose, visibly and funnily, and never be an earn path the player is
     nudged toward.
     _small_ — `docs/DECISIONS.md`, `packages/content/src/`

145. **The Gym Bro and the Night Owl are the two halves of the clock.**
     One is up at six, one is up at two. Use them to teach the day: whoever is
     awake when you are tells you what hour it is without a clock.
     _medium_ — `packages/sim`

146. **The Freeloader should actually take your food.**
     He is the flat's comedy engine and currently a tagline. Let him eat what
     you cooked, use your things, and leave the washing up — all visible, all
     reversible, all worth an argument.
     _medium_ — `packages/sim`

147. **Keepers, flatmates and the player should be one raccoon.**
     Raised in `IDEAS.md` and still true: three lanes drew three stand-ins
     while the real rig sat unused. One rig, instanced, everywhere.
     _medium_ — `scene/CharacterRig.tsx`

148. **Nameplates should carry mood, job and relationship.**
     Today a nameplate is a name. One small glyph for what they are doing, one
     for how they feel about you. A crowd becomes readable at a glance.
     _small_ — `hud/Nameplates.tsx`

149. **Speech bubbles over heads, for everyone.**
     `SpeechLayer.tsx` exists. Flatmates, keepers and passers-by should all
     use it, briefly, in the world — not in a sheet. Reference 05 shows the
     technique: a named speaker and a short line.
     _small_ — `hud/SpeechLayer.tsx`

150. **A reaction pose slot.**
     Proposed in `IDEAS.md` as a second pose slot and still unbuilt. Without
     it nobody can flinch, cheer, or look at a thing, and every emotional beat
     in the game lands on a text line instead of a body.
     _medium_ — `scene/studio/gesturePose.ts`

151. **Faces need three expressions, minimum.**
     Neutral, pleased, fed up. Even as a two-texture swap on the face material
     it transforms how a conversation reads.
     _medium_ — `scene/studio/characterMaterial.ts`

152. **Characters should carry what they are about.**
     The Rider has a bag, the Cook has a pan, the Caretaker has a bucket, the
     Student has a folder. `CarriedThing.tsx` already parents objects to the
     hand socket — use it for NPCs too, and the cast reads at a distance.
     _small_ — `scene/CarriedThing.tsx`

153. **Write a one-page bible per character and keep it in content.**
     Name, age-feel, job, where they are found, what they want, what they fear,
     three lines they say, what they look like. Fifteen pages, written once,
     and every lane stops inventing them separately.
     _medium_ — `docs/world/`, `packages/content/src/characters.ts`

154. **A relationship that is visible on the body.**
     A raccoon who likes you stands closer and turns toward you; one who does
     not keeps a metre and turns away. Proximity and facing are free and they
     say more than a bond number.
     _medium_ — `packages/sim`, `scene/Roommates.tsx`

---

## 6. Flows

The paths a player actually takes. FEEL's one rule governs all of them:
every step a person would take, the raccoon takes, and you can see it
happen. Most of these flows exist as screens and not as journeys.

155. **Write the day as a shape, and build to it.** ★
     Wake, see the state of the flat, deal with a need, leave, earn, come
     back, deal with each other, sleep. Today the day is a clock and a list of
     available screens. One page in content that names the beats of a day,
     and a check that each beat has a place and a sound.
     _medium_ — `docs/`, `packages/content/src/`

156. **Waking up should be a scene.**
     The day begins with the HUD already up. Instead: eyes open, the room
     fades in from dark, the hour appears, the first thing you hear is the
     flat. Thirty seconds of craft that sets the whole session.
     _small_ — `game/FlatGame.tsx`, `scene/CameraRig.tsx`

157. **Lights Out should be the best screen in the game.**
     It is the one screen every player sees every day. It should be a card
     with the raccoon on the bed, the day's numbers counting up, one line of
     what tomorrow holds, and a sound. Make it the thing people screenshot.
     _medium_ — `screens/`, `packages/content/src/`

158. **Rent day needs a build-up and a payoff.** ★
     A week-long countdown that only lives in a pause card is not pressure.
     Three days out the Landlord mentions it, one day out a notice appears on
     the door, on the day he knocks, and paying is a scene with coins leaving
     the Jar. The whole game is named after this stake.
     _large_ — `packages/sim`, `packages/content/src/`

159. **Tapping a far object should walk you there and then act.** ★
     FEEL §1 asks for one tap, not a tap and a refusal. `StandSpot` draws the
     mark; nothing routes to it from a tap on the object. This single change
     makes the whole world feel directly manipulable.
     _medium_ — `game/`, `input/`

160. **The ring on everyday verbs has to go.** ★
     He circled it himself. Sitting down still draws a DOING NOW ring. Classify
     every verb in `interactions.ts` as instant or real, show no ring under a
     second, and keep the ring for cooking, cleaning and shifts.
     _small_ — `packages/content/src/interactions.ts`, `hud/ProgressRing.tsx`

161. **Eating should be six visible steps.**
     Walk to the fridge, open it, look in, take the thing, carry it, eat it.
     `doorSwing.ts` and `ContainerContents.tsx` are built and have never been
     run in a browser. Run them, photograph them, finish them.
     _medium_ — `game/`, `scene/things/`

162. **Shopping should end with a bag in the hands.**
     Buying is a row and a confirmation. It should be: the thing leaves the
     shelf, goes in the bag, coins leave the jar on screen, you carry the bag
     home, and you put it away in the Chiller or the Shelf.
     _large_ — `world/venue/`, `screens/larder/`

163. **A basket, so a shop is one transaction.**
     In `IDEAS.md` and still right: six separate purchases with six
     confirmations is a form, not a shop.
     _medium_ — `world/venue/`, `screens/ShopScreen.tsx`

164. **Work should happen somewhere, with somebody.**
     A shift is a screen with a start button and a timer. At minimum the
     raccoon should stand at the place, the keeper should be there, and the
     beats inside the shift should be decisions you watch him make.
     _large_ — `screens/work/`, `packages/sim`

165. **A payslip you can argue with.**
     Every deduction shown, with a line you can tap to ask why. It is the
     place the economy explains itself, and it costs nothing to make funny.
     _small_ — `screens/work/`

166. **Falling ill should creep, not trigger.**
     The Spell system is good. What is missing is the warning in the world: a
     cough, a slower walk, a colder colour grade, a flatmate noticing before
     the screen does.
     _medium_ — `packages/sim/src/life`, `scene/`

167. **Being looked after should be a scene in the flat.**
     The strongest emotional beat the game has — a flatmate nursing you — is
     a card. Put them in the chair beside the bed.
     _medium_ — `packages/sim/src/life`, `scene/`

168. **A night out should cost you the next morning, visibly.**
     The rules do this. The morning does not look different. Grade the
     picture, slow the walk, make the kettle urgent.
     _medium_ — `packages/sim/src/life`, `scene/`

169. **Meeting somebody should have a shape.**
     Approach, notice, greet, talk, part. Right now there is a greet button
     with a three-metre range. Give the whole arc beats, and let a
     conversation leave something behind — a name you now know.
     _medium_ — `packages/sim`, `screens/together/`

170. **The week should have a shape too.** ★
     Seven days that feel identical is the failure mode of every life sim.
     Put one fixed event per day — market day, bin day, rent day, the Night
     Class, the Landlord's round — so a player learns the rhythm and can plan
     against it.
     _medium_ — `packages/content/src/`, `packages/sim`

171. **Leaving the flat should be a decision with a cost.**
     Today it is a button. Make it: who is in, what is unfinished, what the
     weather is, how long you will be. A doorway that asks one question is
     how a game teaches planning.
     _small_ — `hud/ActionPrompt.tsx`, `packages/sim`

172. **Coming home should acknowledge what changed.**
     Four lines on arrival: who is in, what got done, what did not, what is
     new. It is the flat telling you a story while you were out.
     _small_ — `game/FlatGame.tsx`, `packages/content/src/copy.ts`

173. **Every screen should be reachable from the world as well as the menu.**
     The Jar is in a pocket, the Larder is at the fridge, Work is at the
     board by the door, the Map is on the hall wall. FEEL §1 generalised:
     screens with a physical home feel like objects.
     _medium_ — `packages/content/src/apartment`, `screens/`

174. **An errand wherever you stand.**
     In `IDEAS.md` and worth repeating in flow terms: a small thing to do
     within ten metres, always. It is what stops a player standing still
     wondering what the game wants.
     _medium_ — `packages/sim`

175. **A "what now" that is never wrong.**
     The pause screen's next step is good. Surface it in the world as a
     single quiet line that updates: "The bin is full." "Rent in two days."
     Never more than one at a time.
     _small_ — `screens/pause/nextStep.ts`, `hud/`

176. **Undo the dead ends.**
     Several flows end on a screen with no forward action: an empty Bag, a
     shut shop, a shift that is not here. Every one of them should name the
     next thing and offer it.
     _small_ — `screens/`

177. **A save that is visible and trusted.**
     A life sim lives on the player's belief that the week persists. Show the
     save moment at Lights Out, name it, and make the failure case loud.
     _small_ — `state/`, `screens/SettingsScreen.tsx`

178. **Offline time should be accounted for, honestly.**
     Come back after a day and the flat should tell you what happened while
     you were gone, in a readable card, not silently catch up.
     _medium_ — `packages/sim`, `state/`

---

## 7. Multiplayer and other people

FEEL §12 is the founder's biggest idea: the raccoon beside you is somebody
else playing, you can deal with them directly, and money moves between
players. The server half is further along than the queue suggests —
`apps/server/src/rooms/social.ts` has reach checks, daily caps, mute and
report, a fixed gift table whose prices only the server knows, and a
25-line phrasebook so no free text ever crosses the wire. That phrasebook
is a genuinely good safety decision and should be defended, not replaced.
What is missing is everything a player can see.

179. **The Together screen is not reachable from anywhere.** ★
     It compiles, it is tested, and no route reaches it. The highest-value
     hour in this section is wiring it to the raccoon standing in front of
     you and photographing the result.
     _small_ — `screens/together/`, `app/`

180. **You cannot tell a player from a passer-by.** ★
     FEEL §12 asks for presence to be felt. A player gets a warm nameplate
     with a live dot and a soft rim light; an AI raccoon gets neither. One
     glance, one answer.
     _small_ — `hud/Nameplates.tsx`, `scene/Roommates.tsx`

181. **Send and Ask should reach the raccoon in front of you.** ★
     They are built, tested, and only reach flatmates. The server already
     resolves a gift to a nearby session. This is the mechanic he named.
     _medium_ — `screens/SendScreen.tsx`, `apps/server/src/rooms/social.ts`

182. **Giving must be a visible act in the world.**
     Not a form. The two raccoons face each other, one holds something out,
     the coins leave one jar and land in the other, both see it. A transfer
     that happens on a screen is a bank; a transfer that happens between two
     bodies is a friendship.
     _medium_ — `scene/`, `screens/together/`

183. **The phrasebook should be a wheel under the thumb, not a list.**
     Five groups, five lines each, opened with one thumb and chosen with the
     same gesture. A conversation on a phone has to be faster than typing or
     nobody has one.
     _medium_ — `ui/RadialMenu.tsx`, `screens/together/`

184. **Phrases should be said out loud, over the head.**
     In the world, for three seconds, with the speaker's name. A chat log is
     a different game. `SpeechLayer.tsx` already does the drawing.
     _small_ — `hud/SpeechLayer.tsx`

185. **Nobody reads the reports.** ★
     `social.ts` records them and there is no queue, no reviewer, no action.
     Before this ships to strangers, decide who reads them, what happens, and
     how a player is told. A report nobody reads is worse than no report
     button, because it promises protection.
     _medium_ — `apps/server/src/`, `docs/technical/SECURITY.md`

186. **Say the safety floor out loud, in the game.**
     One short screen: what can be said here, what cannot happen to you, what
     the buttons do. Players trust a game that explains its own limits, and
     the limits here are unusually strong.
     _small_ — `screens/`, `packages/content/src/copy.ts`

187. **A per-player daily receiving cap, not only a giving cap.**
     Caps on what you can give stop one player being drained. They do not
     stop many accounts funnelling into one. Cap what one player can receive
     per day too, and log the pattern.
     _small_ — `apps/server/src/rooms/social.ts`

188. **A new player cannot be a target on day one.**
     No giving or receiving before a small amount of play. It costs nothing
     and removes the obvious abuse of fresh accounts.
     _small_ — `apps/server/src/rooms/social.ts`

189. **Other raccoons must never teleport.**
     CLAUDE.md §13 asks for interpolation. Any remote raccoon's position
     should be buffered and smoothed with a short delay, and a disconnection
     should fade rather than vanish.
     _medium_ — `apps/client/src/net/`

190. **A reconnect that is explained.**
     If the room drops, say so quietly in the corner, show the attempt, and
     say when it is back. Silent desync is the worst multiplayer bug because
     it looks like a broken game.
     _small_ — `net/`

191. **The Roommates panel needs a live presence dot.**
     Proposed in `IDEAS.md` and still unbuilt; with real players it stops
     being nice and starts being necessary.
     _small_ — `hud/RoommatePanel.tsx`

192. **A flat you can invite somebody into.**
     Room codes exist and are minted by the server. What is missing is the
     social act: a code you can show a friend on one screen, large, with a
     "they are in" moment when they arrive.
     _small_ — `net/JoinGate.tsx`

193. **A visitor should be able to do something in your flat.**
     Today a guest can walk around. Let them help: do a chore, cook, leave a
     thing behind. Being useful in someone else's flat is the whole promise.
     _medium_ — `packages/sim`, `apps/server/src/rooms/HouseRoom.ts`

194. **A trace of visitors after they leave.**
     A note on the board, a mug they left, a line in the Trail. The flat
     should remember people.
     _small_ — `packages/sim`

195. **Show the other player's name the way they chose it.**
     Names are player-written; they are also the one free-text surface in the
     game. Filter at creation, keep a reserved list, and allow a rename.
     _small_ — `screens/CreateCharacterScreen.tsx`, `apps/server/src/`

196. **Emotes are a language; give them a proper set.**
     Eight, readable at distance, each with a pose and a sound: wave, nod,
     shrug, laugh, sulk, thumbs, applaud, point. Pointing in particular lets
     two players coordinate without words.
     _medium_ — `packages/content/src/emotes.ts`, `scene/studio/gesturePose.ts`

197. **Let two raccoons do a thing together.**
     Sit on the same sofa, cook one meal, carry one heavy thing, watch the
     same television. Co-presence without co-action is just two people in a
     room.
     _large_ — `packages/sim`, `apps/server/src/rooms/HouseRoom.ts`

198. **A friends list that is a real list of real people.**
     Proposed before and still owed. Who you have met, where, and when. A
     game about flatmates whose friends list is empty is telling on itself.
     _medium_ — `screens/FriendsScreen.tsx`, `apps/server/src/`

199. **A greeting should be a handshake, not a button.**
     Both raccoons should acknowledge: one offers, the other answers, and the
     "met" state only sets if both do. It takes the social system from
     broadcast to exchange.
     _medium_ — `packages/sim`, `scene/`

200. **Rank the week by something social.**
     Ranks today measure survival. Add one board that measures generosity —
     coins given, chores covered, flatmates nursed — and the game's values
     change for the better.
     _medium_ — `screens/LeaderboardScreen.tsx`, `packages/sim`

---

## 8. Sound and feedback

This section has no owner. `apps/client/src/audio` holds a real bus, 29
generated sounds, a feedback table that maps intent to sound and haptic,
footsteps by surface, and four room tones. There is no music, no street, no
shop, no weather, no door, no till, and no reaction in the world to most
things a player does. CLAUDE.md §13 asks that every interaction give
feedback. Most give none.

201. **Give the game music.** ★
     There is not one musical cue in the build. Three pieces is enough to
     change everything: a title theme, a warm daytime bed for the flat, and a
     night version of the same. Generated or CC0, logged in `ASSETS.csv`.
     _large_ — `tools/audio/`, `apps/client/src/audio/`

202. **One stinger for arriving home and one for leaving.** ★
     Two seconds each. They are what tells a player a chapter changed, and
     they are the cheapest production value in audio.
     _small_ — `audio/sounds.ts`

203. **An ambience per place, crossfaded on transition.**
     Flat, landing, street, shop, market, night. Room tone exists for the
     flat's rooms; everywhere else is silent.
     _medium_ — `audio/roomTone.ts`, `world/place/`

204. **Every door, drawer, fridge and cupboard makes two sounds.**
     Open and close. `fridgeOpen` and `fridgeClose` exist and nothing else
     does. A flat where handling objects is silent cannot feel physical.
     _small_ — `audio/sounds.ts`, `game/PropAnimator.tsx`

205. **A till sound, and coins leaving.** ★
     FEEL §8 asks that money be felt. Sound is half of feeling it: a till, a
     coin drop, a heavier sound for a large amount.
     _small_ — `audio/sounds.ts`, `ui/CoinChip.tsx`

206. **Footsteps should change outdoors.**
     Four surfaces exist indoors. Pavement, road, gravel, stairs, puddle.
     Stairs in particular: a climb you can hear is a climb you believe.
     _small_ — `audio/surface.ts`

207. **The raccoon should make small noises.**
     A breath on effort, a grunt sitting down, a yawn, a sigh when a need is
     low, a noise of approval when fed. Non-verbal, country-neutral, and it
     carries more personality than any line of text.
     _medium_ — `audio/`, `packages/content/src/`

208. **Sound tells you about needs before the bar does.**
     A stomach, a cough, a slower breath. The audio layer should be the first
     warning system, with the bar as confirmation.
     _small_ — `audio/`, `packages/sim`

209. **The hour should be audible.**
     A distant chime or a change in the bed at dawn, noon, dusk and midnight.
     `hour` is already a sound id and almost nothing uses it.
     _small_ — `audio/`, `packages/sim`

210. **A sound budget written down, and one mixer.**
     Named in `IDEAS.md` and still unwritten. Levels per channel, maximum
     concurrent voices, what ducks what. Without it the first busy street
     will be a wall of noise.
     _small_ — `docs/`, `audio/bus.ts`

211. **Music ducks for speech and for money.**
     The bus already ducks for effects. Make the rule explicit: anything the
     player must notice lowers the bed by 6 dB for its duration.
     _tiny_ — `audio/bus.ts`

212. **Haptics on the six moments that matter.**
     Buy, receive, refuse, complete, arrive, fail. `haptics.ts` exists;
     almost nothing calls it. On a phone, a buzz does what a sound does when
     the room is loud.
     _small_ — `ui/haptics.ts`

213. **Every refusal must answer.**
     A tap that does nothing is the worst feedback in a game. Every refusal
     gets a sound, a shake of the control, and one line of why.
     _small_ — `ui/feedback.ts`, `hud/ActionPrompt.tsx`

214. **A sound for a chore finishing that is worth hearing twice a minute.**
     Short, warm, rising, not a chime. The player will hear it thousands of
     times; it should be composed, not chosen.
     _small_ — `tools/audio/make-sounds.ts`

215. **Spatialise what is in the room.**
     The television, the kettle, the fridge hum, another raccoon's steps,
     panned and attenuated by distance. Howler supports it and the flat is
     small enough that it will read immediately.
     _medium_ — `audio/bus.ts`

216. **Weather audio before weather visuals.**
     Rain on the window is half the effect of rain and a fraction of the
     cost. Ship the sound first.
     _small_ — `audio/`

217. **The street crowd as a sound, not as models.**
     A murmur bed that rises with the number of nearby raccoons makes a
     street feel populated even before the walkers are built.
     _small_ — `audio/`

218. **A mute that a player can reach in one tap.**
     Many people play with sound off because turning it off is buried.
     A speaker glyph in the status bar, remembered.
     _tiny_ — `hud/`, `audio/bus.ts`

219. **Test that sound actually plays, in CI.**
     Count the calls, not the waveform: a Playwright test that asserts a
     tap, a buy and a chore each triggered a sound call. Audio regressions
     are otherwise invisible until somebody plays with headphones.
     _small_ — `tests/e2e/`

220. **Give feedback a shared "answer" component.**
     Sound, haptic, a flash on the element and a world mark should be one
     call, not four. `ui/feedback.ts` is the right place and is only
     half-used.
     _small_ — `ui/feedback.ts`

221. **Nothing should happen in the world without a mark above the head.**
     CLAUDE.md §13 lists four kinds of feedback; the overhead mark is the one
     with no implementation. A small icon that rises and fades on every
     completed action, for every raccoon, is how a busy flat stays legible.
     _small_ — `hud/SpeechLayer.tsx`, `scene/`

222. **A settings page that previews what it changes.**
     Each volume slider should play its own channel's sample as it moves.
     It is three lines and it is how people learn what the sliders do.
     _tiny_ — `screens/SettingsScreen.tsx`

---

## 9. Systems and economy

Money, chores, work, needs, progression, and the thing a life sim lives or
dies on: whether the fourth week feels different from the first.

223. **Chores out-earn work, and have since the economy was written.** ★
     `PURSE.choreWage` is 45 with a 60 day bonus — about 240 a day for
     wiping a surface, against 264 for a 90-minute shift. A player who works
     out the maths stops leaving the flat, and leaving the flat is the game.
     20 and 40 is the recommendation already on file.
     _tiny_ — `packages/content/src/economy.ts`

224. **Rent of 1,200 against a 250 start needs a visible plan.**
     The numbers are fine; what is missing is the game showing the player
     how a week adds up to them. A single plan card — this many shifts, or
     these chores and that many — turns anxiety into strategy.
     _small_ — `screens/pause/`, `packages/sim`

225. **Every number on screen should be traceable to a cause.**
     Tap any figure and see the three things that made it. It is the single
     best anti-frustration mechanism an economy can have.
     _medium_ — `screens/TrailScreen.tsx`, `packages/sim`

226. **Needs must interact, not run in parallel.** ★
     Hunger, Health and Sanity each tick down independently. The game gets
     interesting when they trade: being hungry drains Sanity faster, a low
     Sanity makes you cook worse, being ill halves what a shift pays.
     _medium_ — `packages/sim`, `packages/content/src/needs.ts`

227. **A Spell's modifiers never reach the flat's loop.**
     Open in `TODO.md`: `spellModifiers` returns exactly what `stepNeeds`
     takes, and nothing calls it, so being ill does not actually cost you
     anything while you are playing. One hook.
     _small_ — `apps/client/src/game/localGame.ts`

228. **Only the player can have a Spell.**
     The flatmates cannot fall ill, go out or be away. Half the drama of
     sharing a flat is somebody else's week going wrong.
     _medium_ — `packages/sim/src/life`

229. **Confirm or retire the nine unchecked Life audit findings.** ★
     A silently forgiven bill, a bond that grows quadratically, burden
     billing, and the player being offered to themselves. A commit claims to
     answer them and nobody has checked. An economy with an unverified
     forgiveness bug is an economy that can be farmed.
     _small_ — `packages/sim/src/life`

230. **Chores should be a rota with ownership.**
     Proposed before and worth the weight: whose turn it is, who skipped,
     what that does to the bond. It is the mechanic the game is named after.
     _medium_ — `packages/sim`

231. **Make work a progression, not a list.**
     The Roster already distinguishes standing work from odd jobs. Add a
     reason to stay: trust that unlocks better shifts, a keeper who knows
     you, a rate that rises.
     _medium_ — `packages/sim`, `packages/content/src/`

232. **A bought thing must do something.** ★
     In `IDEAS.md` and still open. If the shop is the main money sink and
     nothing bought changes the simulation, the economy has no bottom. Every
     catalogue line needs one effect, even a small one.
     _medium_ — `packages/content/src/catalogue/`, `packages/sim`

233. **Say what a thing does before it is bought.**
     Shop rows show a price and a joke. Show the effect. A purchase a player
     cannot evaluate is a gamble, and this game does not do gambles.
     _small_ — `screens/ShopScreen.tsx`

234. **Food should spoil, and that should hurt.**
     The Chiller keeps things three times as long as the Shelf, which is a
     rule with no teeth until spoiled food costs Health and coins. It also
     makes the weekly shop a decision.
     _small_ — `packages/sim`, `packages/content/src/larder`

235. **Bills, not just rent.**
     Power, water, the internet, the thing the Meter Man reads. Four small
     recurring costs make the week textured in a way one big cost cannot.
     _medium_ — `packages/sim`, `packages/content/src/economy.ts`

236. **Let a player fall behind and recover.**
     The interesting state in a rent game is being short. Late fees exist;
     what is missing is the ladder out — an advance, a favour, a harder
     shift, selling something.
     _medium_ — `packages/sim`

237. **Debt between players, with a memory.**
     The Jar has Ask. What it lacks is the social consequence: who owes whom,
     for how long, and what the flat thinks about it.
     _medium_ — `packages/sim`, `screens/AskScreen.tsx`

238. **Seasons, so the game has an end and a next.**
     A fixed-length lease — four weeks — with an ending card and a new flat
     to carry things into. Without a horizon, a life sim is an errand list.
     _large_ — `packages/sim`, `screens/`

239. **Mileposts should hand out something.**
     In `IDEAS.md`. A milestone that changes nothing is a receipt. Give each
     one a thing: a wearable, a recipe, a contact, a key.
     _small_ — `packages/sim`, `packages/content/src/`

240. **Randomness must be seeded and explainable.**
     The sim already forbids `Math.random`. Extend the discipline to the
     player-facing side: when something unlucky happens, the game should be
     able to say why.
     _small_ — `packages/sim`

241. **A difficulty that is set by the world, not a menu.**
     A cheaper flat in a worse district, a better flat you cannot afford. Let
     the player choose their pressure by choosing where they live.
     _large_ — `packages/sim`, `packages/content/src/city/`

242. **Pets, carefully.**
     `docs/gameplay/PETS_AND_VEHICLES.md` already scopes them. A pet is the
     strongest retention mechanic in this genre and the strongest argument
     for logging in tomorrow. Worth pricing properly before it is built.
     _large_ — `packages/sim`

243. **Make the leaderboard local before it is global.**
     Four raccoons in a flat is a better rivalry than ten thousand strangers,
     and it does not need an anti-cheat story on day one.
     _small_ — `screens/LeaderboardScreen.tsx`

244. **Nothing in the game may read as a purchase or a gamble.**
     `NAMING.md` forbids selling coins and the catalogue is honest. Keep a
     standing test that fails the build on any new screen that offers a
     random reward for a cost, before somebody builds one by accident.
     _small_ — `tools/guards/`

---

## 10. Accessibility, performance and platform

Phone first, then iPad, then desktop. Much of this is already done well —
the pixel ratio is capped at 2, rendering stops when the tab is hidden,
there is an adaptive quality pass, tokens carry measured contrast ratios,
and there is a manifest with maskable icons. These are the gaps.

245. **The manifest says `"orientation": "any"` and there is no landscape
     phone layout.** ★
     That is a decision (`DECISIONS.md`, 6 Dec) with no implementation behind
     it, so an installed game can be rotated into a layout nobody designed.
     Either build it or constrain it.
     _small_ — `apps/client/public/manifest.webmanifest`, `styles/global.css`

246. **Nothing proves the five sizes any more.**
     `TODO.md` admits today produced one phone shot of a sofa and two of the
     street. Make the five-size pass a single command any lane runs, and
     require its output in a pull request.
     _small_ — `tests/e2e/`, `package.json`

247. **Prove the safe areas on a notched device, not just in CSS.**
     The tokens resolve `env(safe-area-inset-*)` correctly. Nobody has
     photographed the HUD with a simulated notch and a home bar, which is
     where the bottom-right action pill is most at risk.
     _small_ — `tests/e2e/`

248. **Reduced motion is a setting with no audit.**
     `useReducedMotion` exists. Nothing proves that with it on, the camera
     eases stop, the count-ups jump, and the parallax holds still. Photograph
     it and test it.
     _small_ — `ui/useReducedMotion.ts`, `tests/e2e/`

249. **The first load is over budget.** ★
     CLAUDE.md §9 sets 8 MB. The built client is 16 MB of assets, of which
     800 KB is three.js, 352 KB is worn items and 288 KB the rig, plus three
     600 KB raccoons. Split the route chunks, compress the models with
     meshopt and KTX2 as the stack already mandates, and lazily load any
     character that is not the player's.
     _medium_ — `apps/client/vite.config.ts`, `tools/`

250. **Make the build budget fail the build.**
     Proposed in `IDEAS.md` and not built; the overage above is why. A size
     check in CI that fails over the number is half a day.
     _small_ — CI, `package.json`

251. **Nobody has measured frames per second on a real phone.**
     Every performance statement in the docs is an intention. Get one
     mid-range device, run the three heaviest scenes, and write the numbers
     down. Without that, §3's "30 frames minimum" is a wish.
     _small_ — `docs/technical/PERFORMANCE.md`

252. **Draw calls need a budget in CI, not in a note.**
     The street budget is 40 and the only evidence is a debug overlay in a
     screenshot. Publish the count from the scene and assert it.
     _medium_ — `perf/stats.ts`, `tests/e2e/`

253. **A debug overlay is visible in a proof shot.**
     `docs/screens/laneI/traffic-measured-390x844.jpg` carries a Traffic
     panel with draw calls and triangle counts. Gate every dev overlay behind
     the dev flag and add a test that fails if one renders in a production
     build.
     _small_ — `perf/DebugOverlay.tsx`, `tools/guards/`

254. **There is no offline story.**
     An installable game that shows a browser error with no connection is
     not installable in any meaningful sense. A service worker that caches
     the shell and says "no connection, but the flat is here" is a day.
     _medium_ — `apps/client/`

255. **Colour is carrying meaning on its own in three places.**
     Need bars, the open/shut shop state and the rank deltas distinguish by
     hue only. Add a shape or a glyph to each; the contrast work in
     `tokens.css` is excellent and this is the remaining gap.
     _small_ — `ui/NeedBar.tsx`, `screens/`

256. **Touch targets need a machine check.**
     44 px is a token and a habit. Make it a Playwright assertion over every
     interactive element at 360x780, where it will fail first.
     _small_ — `tests/e2e/`

257. **A keyboard path through every screen.**
     Desktop is a target from the demo onwards. Tab order, a visible focus
     ring (the token exists), and Escape closing every sheet.
     _medium_ — `ui/`, `screens/`

258. **Screen-reader labels on the world controls.**
     The joystick, the action pill and the emote button are unlabelled to
     assistive technology. They will never be fully usable that way, but they
     should at least be named.
     _small_ — `input/`, `hud/`

259. **A low-power mode the player can choose.**
     Adaptive quality drops it for them; some people want to choose. One
     toggle that halves the pixel ratio and switches off shadows, remembered.
     _small_ — `screens/SettingsScreen.tsx`, `perf/AdaptiveQuality.tsx`

260. **Handle the WebGL context being lost.**
     On a phone, backgrounding a heavy page loses the context and the canvas
     goes black for good. Listen for the event and rebuild, with a friendly
     card in between.
     _small_ — `scene/HouseScene.tsx`

261. **An error boundary around the canvas.**
     Proposed in `IDEAS.md` and still a real gap: one bad frame takes the
     whole app to a white screen.
     _small_ — `ui/ErrorBoundary.tsx`, `scene/HouseScene.tsx`

262. **Fonts should not block the first frame.**
     360 KB of fonts in the critical path on a phone. Subset them, preload
     one weight, and let the rest swap in.
     _small_ — `styles/fonts.css`, `apps/client/public/fonts`

---

## 11. Tooling, workflow and quality

Asked to be blunt, so: the process is producing a great deal of committed,
typechecked, tested code that nobody has looked at in a browser. That is the
central problem, and most of the items below are the same problem seen from
different angles.

263. **Code that has never been run is not done.** ★
     The fridge door and the container contents were committed green and, by
     our own admission in `TODO.md`, never opened in a browser or
     photographed. The Together screen is the same. Make "a screenshot of it
     working" the definition of done, not "typecheck passes".
     _small_ — `CLAUDE.md`, `docs/PROOF.md`

264. **Three lanes drew three stand-in raccoons while the real rig sat
     unused.** ★
     A keeper of two boxes, a capsule player in the grocer, a blob at the
     market. Nobody was wrong; nobody owned the character. Name an owner for
     each shared object — the raccoon, the car, the HUD layout, the palette —
     and make every other lane ask them.
     _small_ — `docs/QUEUE.md`

265. **Two lanes drew furniture at the same spot.**
     The market stall's canopy and its keeper come from different lanes,
     which is why the keeper stands beside the stall. Same cause as above,
     different symptom.
     _small_ — `docs/QUEUE.md`

266. **The documentation has outgrown the game.**
     26,600 lines across 90 files, including a 876-line country-pack schema
     and an admin panel spec, for a build with no sound and no street. The
     docs are good; the ratio is a warning. Freeze new specification until
     the thing it specifies has a screenshot.
     _small_ — `docs/`

267. **`IDEAS.md` has 198 entries and no triage.** ★
     Several of the best ones — a bought thing doing something, the toast
     queue, the error boundary, chore pay — have been sitting there for days
     while new ideas were added above them. Mark each one taken, dropped or
     waiting, and delete the dropped.
     _small_ — `docs/IDEAS.md`

268. **The re-audit is owed and has not been run.**
     CLAUDE.md §9 requires a fresh reviewer each prompt. `TODO.md` admits it
     was skipped. It is the one process step that catches what a lane cannot
     see about its own work.
     _small_ — process

269. **A proof shot should be read by somebody who did not take it.**
     Raised in `IDEAS.md`: the sofa shot proved its own fix and showed a rule
     being broken in the same frame, and the lane did not see it. Two
     minutes, every time.
     _tiny_ — process

270. **Screenshot diffing, so visual regressions are caught by a machine.**
     Every interface change should re-photograph the gallery and the five
     key screens and fail on a pixel delta over a threshold. Humans will not
     keep catching a blinking frame.
     _medium_ — `tests/e2e/`, CI

271. **One command that starts the game and takes the five shots.**
     Today every lane writes its own Playwright harness with its own seeded
     profile. One shared helper, one command, and a shots folder per branch.
     _small_ — `tests/e2e/helpers/`

272. **The dev server needed its cache cleared before it would serve.**
     My first three attempts got 504s from the dependency optimiser, with the
     page blank and no error in the terminal. Anyone new will hit that. Add
     the fix to the readme or clear the cache in the dev script.
     _tiny_ — `package.json`, `docs/README.md`

273. **A guard for placeholder art, as there is for names.**
     `naming.test.ts` and `neutrality.test.ts` are excellent and have caught
     real mistakes. Add a third: a grep for a grey-box material, a
     `placeholder` label, or a debug overlay in a production bundle.
     _small_ — `tools/guards/`

274. **Keep one list of what is actually broken.**
     The open faults are spread across `QUEUE.md`, `TODO.md` lane sections,
     `IDEAS.md` and lane reports. The wall frame has been open for a day
     because it lives in four places and is owned in none.
     _small_ — `docs/QUEUE.md`

275. **Decide what "done" means for a gate, in a sentence.**
     "Would a player live in this" is the right bar from FEEL §11. Write the
     three checks that bar implies — it runs, it is photographed, it makes a
     sound — and put them at the top of `PROOF.md`.
     _tiny_ — `docs/PROOF.md`

276. **Stop starting lanes that cannot finish.**
     Three lanes were stopped mid-sentence and their halves are now owed
     work. A half-built lift is worse than no lift, and FEEL says so. Fewer
     lanes, each finishing a section.
     _small_ — process

277. **Put the founder's own screenshots into the test suite.**
     Four of his shots name specific failures. Each should have a named test
     that fails while the failure is present and passes when it is fixed, so
     a regression is impossible.
     _medium_ — `tests/e2e/`

278. **Write down the visual target as numbers, not adjectives.**
     "Soft even daylight" is not reproducible. Sample reference 04: key
     intensity, ambient colour, wall value, floor value, camera pitch, field
     of view. Then any lane can check their scene against it.
     _small_ — `docs/VISUAL_TARGET.md`

---

## 12. The big swings

Ten to twenty ideas that would change what this game is. They are expensive
and worth arguing about. None of them is a decision; all of them are
arguments.

279. **The flat is a stage and the city is the set, so build the city as a
     performance.**
     Rather than simulating a district, author one vertical slice of street —
     four hundred metres, hand-dressed, with every shopfront, every sign and
     every corner placed by hand — and repeat it with variation. Generated
     cities read as generated. A hand-built street that recurs reads as a
     neighbourhood.
     _huge_ — `packages/world`, `packages/content/src/city`

280. **Make the building, not the city, the social hub.**
     Six floors, twelve flats, each with raccoons in it, a stairwell everyone
     passes through and a landing where things happen. A block is the right
     scale for a game about flatmates, it is achievable, and it makes every
     neighbour a character rather than a crowd.
     _huge_ — `packages/content/src/building`

281. **Let players rent to each other.**
     The Landlord is a character; being one is a game. A player with a flat
     and a spare room, another player paying rent into it, and the whole
     economy becomes player-to-player rather than player-to-system.
     _huge_ — `packages/sim`, `apps/server`

282. **One continuous world instead of screens.**
     The strongest version of FEEL is that there are no screens at all: the
     Jar is a jar on the shelf, Work is a board by the door, the Map is on
     the hall wall, the Shop is a shop. Every interface becomes a camera
     move. It is the most expensive idea here and the most differentiating.
     _huge_ — everything

283. **A real conversation system, still without free text.**
     The phrasebook plus a reply tree, with the other raccoon's personality
     deciding which replies they have. Conversations that branch, remember
     and change a relationship, with no moderation risk at all.
     _large_ — `packages/content/src/social`, `packages/sim`

284. **Give the flat a camera and let players make things with it.**
     A photo mode: free camera, depth of field, the raccoon posed, a frame
     and a wordmark. Players sharing pictures is the cheapest marketing a
     game of this kind has, and the flat is already photogenic.
     _medium_ — `scene/CameraRig.tsx`, `screens/`

285. **A weekly story beat, authored, for everyone at once.**
     Every seventh day, the same thing happens to every flat in the world —
     the power goes, the lift breaks, the block has a party. Shared events
     are what turn a single-player loop into a community.
     _large_ — `packages/sim`, `apps/server`

286. **Let the flat be customised and keep it.**
     Paint, furniture, posters, where things stand. "Put it down" is named in
     the lexicon and half built. A flat you arranged yourself is a flat you
     come back to.
     _large_ — `packages/sim`, `scene/props/`

287. **A character that is not a raccoon, earned.**
     The roster suggests a world where the species is the joke. One unlockable
     body type after the first full lease would be a progression goal with
     real pull.
     _large_ — `packages/content/src/characters.ts`

288. **Seasons of the year, not just seasons of play.**
     Cold that costs heating, dark that comes early, a week when everything is
     expensive. Weather and the calendar together are how a world convinces
     you it exists without you.
     _large_ — `packages/sim`, `scene/lighting/`

289. **A job that is a real minigame, done well, once.**
     Rather than six shallow shifts, build one — the night counter, the
     market crates — with real timing, real failure and a real rhythm. One
     deep loop beats six lists, and it is the thing people will describe to
     a friend.
     _large_ — `screens/work/`

290. **Voice, without words.**
     Invented non-verbal speech for every character: a pitch, a rhythm, a
     mood. It is country-neutral by construction, it makes every line feel
     performed, and it is a fraction of the cost of localised voice.
     _medium_ — `tools/audio/`, `audio/`

291. **A replay of your week, as a thirty-second film.**
     Record the camera and the positions cheaply, cut it on the day's events,
     and play it at the end of a lease. It is the most shareable thing a life
     sim can make.
     _large_ — `scene/`, `packages/sim`

292. **The flat keeps running when you are not there, and you can watch.**
     A read-only view of your flat from the title screen, flatmates moving
     about. It costs a server tick and it is the single strongest reason to
     open the app.
     _large_ — `apps/server`, `screens/TitleScreen.tsx`

293. **Let other players knock on your door.**
     Not a room code: a door, a knock, a decision. Being able to refuse is
     what makes letting somebody in mean anything.
     _large_ — `apps/server/src/rooms/`, `world/building/`

294. **A legacy: the next raccoon inherits.**
     The Den book is already in the lexicon. When a lease ends, what carries
     over — a keepsake, a contact, a debt — is what turns a four-week game
     into a long one.
     _large_ — `packages/sim`, `screens/den/`

295. **Country packs as the long game, but only after the base is alive.**
     The schema is written and it is ambitious and good. It should not be
     touched again until the base game has sound, a street and a week worth
     repeating. A world of flavour on a build with no music is the wrong
     order.
     _huge_ — `packages/world`, `docs/global/`

---

## The twenty I would do first, in order

The order is not importance. It is how much a player feels it, divided by
what it costs, with the things that unblock other things pulled forward.
Numbers in brackets are the entries above.

1. **The wall frame blink (44).** It is the oldest thing the founder has
   reported, it is twenty minutes of depth offset, and leaving it open is
   the clearest signal that reports go into a queue and die there.

2. **Take the ring off everyday verbs (160).** He circled it himself, it
   touches every single interaction in the game, and it is a classification
   rule in one content file rather than a rewrite.

3. **Halve the chore wage (223).** One number in `economy.ts` is currently
   teaching every player that the optimal strategy is never to leave the
   flat, which is the opposite of the game.

4. **Make the playable raccoon look like the approved raccoons (125).** He
   is in every frame of every screen in the first ninety seconds, and today
   he does not resemble any image the founder has signed off.

5. **Contact shadows under everything that stands on a floor (27).** Half a
   day, one decal per prop, and the entire world stops floating a centimetre
   above its own ground.

6. **Stop drawing sky above interior walls (25).** You are indoors on the
   third floor and you can see blue through the ceiling, in the flat, on
   every landing, at every screen size.

7. **Take wall props with the wall when it is cut (26).** A picture frame
   hanging in mid-air at the edge of the frame undoes the work of every other
   item on this list.

8. **One tap on a far object walks you there and acts (159).** It is the
   missing half of FEEL §1, the stand-here mark is already drawn, and it is
   what makes the world feel directly manipulable rather than menu-driven.

9. **Cut the HUD to four things and shrink the needs panel (53, 54).**
   Fourteen controls over a 390 px frame is the reason the flat looks busy
   and the raccoon looks small; nothing else about the phone layout can be
   judged until this is done.

10. **Settle on one interface language and stop the theme swapping identity
    (51, 52).** Every interface item below this one is cheaper once it is
    decided, and the day/night palette swap is why the Jar and the Work
    screen look like two different products.

11. **Give the game music (201).** Three cues — title, day, night — and the
    build stops sounding like a prototype, whatever it looks like.

12. **Make money felt: the till, the count-down, the coins leaving (62, 205).**
    FEEL §8 is one of his clearest asks and it is a single shared component
    plus two sounds.

13. **Give a car a bonnet, a cabin and round wheels (91).** It is half a day,
    it answers a complaint he has made twice with a photograph, and the
    street cannot be judged while a car is a box.

14. **One directional light and shadows outdoors (99).** The street is
    flat-lit, which is why the raccoon reads as a sticker on the pavement; it
    is the cheapest volume the city will ever get.

15. **Put six people and a dog on the street (94).** FEEL §6 says a street
    with nobody on it is a model, not a place, and instanced walkers fit the
    four-to-six draw call living budget.

16. **Wire up the Together screen and let Send reach the raccoon in front of
    you (179, 181).** Both halves are built and tested; what is missing is a
    route, and this is the mechanic he described at the greatest length.

17. **Make presence visible (180).** Sending money to somebody you cannot
    tell apart from scenery is a form; sending it to somebody you can see is
    a relationship.

18. **Rebuild the first ninety seconds (1, 2, 3).** It is the largest item on
    this list and it is at eighteen rather than first because the four
    changes above it make the destination worth arriving at quickly.

19. **Get the build back under its budget and make the budget fail CI
    (249, 250).** It is twice over, on a mobile-first game, and every item on
    this list adds to it.

20. **Make "photographed working" the definition of done (263).** It is a
    process change rather than a feature, and it is the one that stops this
    list being rewritten in a fortnight.

---

## What is in this document

| Section                                  | Entries      |
| ---------------------------------------- | ------------ |
| 1. The first ninety seconds              | 24 (1–24)    |
| 2. The flat                              | 26 (25–50)   |
| 3. The interface                         | 40 (51–90)   |
| 4. The street and the city               | 34 (91–124)  |
| 5. The characters                        | 30 (125–154) |
| 6. Flows                                 | 24 (155–178) |
| 7. Multiplayer and other people          | 22 (179–200) |
| 8. Sound and feedback                    | 22 (201–222) |
| 9. Systems and economy                   | 22 (223–244) |
| 10. Accessibility, performance, platform | 18 (245–262) |
| 11. Tooling, workflow and quality        | 16 (263–278) |
| 12. The big swings                       | 17 (279–295) |
| **Total**                                | **295**      |

Front-end entries — sections 1 to 6 and 8 — come to 206 of the 295.

Nothing here is a decision. When one of these is taken, it belongs in
`docs/QUEUE.md` with an owner, and the decision behind it belongs in
`docs/DECISIONS.md` on the day it is made.

---

# Batch 13 — sideways, and the first ninety seconds of it (296–321)

Written 2026-12-08, late, by the suggestions lane. No source file was
touched. The brief for this batch is three things the founder said tonight —
_"we going world wide real life sims not just those rubbish sims game
something very big"_, _"the starting screens to select characters etc bro
need to change upgrade"_, and _"make it that the game need to be played side
way"_ — read against all thirty-four images in `docs/refs/city/`.

Numbering continues from 295. Nothing above has been renumbered. Sizes use
the same table as the top of this file.

**What changed since the last batch.** `CLAUDE.md` §3 is now landscape-first
and `docs/DECISIONS.md` carries it dated. That makes the main target 844x390:
the same width as an iPad portrait and **less than half the height any screen
in this repository was designed against**. Entries 296 to 311 are what I
found by reading the layout code against that number rather than by looking
at a screenshot, because there are no landscape screenshots yet.

## Sideways: what it breaks

296. **The one breakpoint the shell switches on is width-only, so a landscape
     phone is served the iPad layout.** ★
     `ui/useMediaQuery.ts` defines `WIDE_QUERY = '(min-width: 768px)'` and
     calls it "phone below, room above". An 844x390 phone is 844 wide, so it
     matches, and so does every one of the **thirty-one CSS modules** that
     carry that same literal. The phone now gets side panels, two columns and
     desktop padding on 390 pixels of height. Both queries need a height
     term — `(min-width: 768px) and (min-height: 600px)` — and a third,
     `SHORT_QUERY = '(max-height: 460px)'`, for the layout we actually ship
     on.
     _medium_ — `apps/client/src/ui/useMediaQuery.ts` and 31 `*.module.css`

297. **Make the breakpoint rule a guard, or it will come back.** ★
     We already fail the build on a banned name and on a currency glyph.
     `min-width: 768px` with no height term beside it is the same class of
     mistake and there are thirty-one of them. A test that reads every
     `*.module.css`, finds bare width breakpoints and names the file is an
     afternoon, and it is the only way thirty-one fixes stay fixed.
     _small_ — `tools/guards/breakpoints.test.ts`

298. **The bottom sheet turns into a side panel on a landscape phone by
     accident, and takes 42% of the screen.** ★
     `ui/Sheet.module.css` keeps the bottom-sheet rule for phones and
     switches to `width: min(420px, 42vw)` above 768px — which a landscape
     phone matches, so we get the right _shape_ for entirely the wrong
     reason, at 354 of 844 pixels. It also pads `--safe-top` in that branch,
     and in landscape the notch is on a **side**. Give the short-screen case
     its own rule: a 300-pixel rail, full height, padded from `--safe-right`.
     _small_ — `apps/client/src/ui/Sheet.module.css`

299. **A sheet capped at `78vh` is 304 pixels of a 390-pixel screen.**
     That is the phone branch of the same file, and on the new target it
     leaves 86 pixels of game above it. Every sheet in the game inherits it:
     the larder, the pause ways, the lift panel, the venue counter. The cap
     should be in viewport _width_ terms or gone entirely once the rail in
     298 exists.
     _small_ — `apps/client/src/ui/Sheet.module.css`

300. **The bottom tab bar eats a seventh of the playfield and belongs on the
     left.** ★
     `ui/TabBar.module.css` sets `min-height: 56px` plus `--safe-bottom` on
     each tab, and its own comment says "below 768px only five fit, so the
     rest move behind a More tab". In landscape neither half of that holds:
     the height is the scarce axis and the width is abundant, so all seven
     fit — vertically, in a 72-pixel left rail, with no More tab at all.
     Suggestion 58 asked for this rail at desktop width. Landscape makes it
     the phone layout too.
     _medium_ — `apps/client/src/ui/TabBar.module.css`, `ui/Screen.module.css`

301. **The top bar spends 390-pixel height on padding meant for a notch that
     is now on the side.** `ui/TopBar.module.css` pads `--s-3 + --safe-top`
     above and `--s-4 + --safe-left` beside. Rotated, `--safe-top` is near
     zero and `--safe-left` is the real inset, so we pay for the wrong edge
     twice: once in wasted height at the top, once in content running under
     the notch at the side. The identity block's `max-width: 190px` is also
     sized against a 390-wide screen.
     _small_ — `apps/client/src/ui/TopBar.module.css`

302. **Write the stage rectangle into tokens and test that nothing enters
     it.** ★
     Suggestion 57 asked for a HUD layout contract per band. Landscape makes
     it stronger and simpler: declare `--stage-left`, `--stage-right`,
     `--stage-top` and `--stage-bottom` once, let the rails own the outside
     of them, and have a test walk the rendered HUD and fail if any element's
     box overlaps the stage. That is the mechanical form of the founder's own
     instruction that buttons live "in edges or areas", and it is the only
     way the middle of the screen stays the game's.
     _medium_ — `apps/client/src/styles/tokens.css`, `overlay/placements.ts`, `hud/`

303. **The manifest still says the game can be held any way up.**
     `apps/client/public/manifest.webmanifest` has `"orientation": "any"`.
     It should say `"landscape"`, so an installed home-screen ROOMATE opens
     sideways and never shows the rotate card at all. One word, and it is the
     difference between a web page and a game.
     _tiny_ — `apps/client/public/manifest.webmanifest`

304. **The rotate card is the first art most players will see — make it
     art.** ★
     `CLAUDE.md` §3 now asks for "a rotate card in its own art, animated and
     friendly". Draw it as the Freeloader lying sideways on the sofa, upright
     from the card's point of view and therefore wrong from the player's,
     with one line — _turn it, we both look better this way_ — and a soft
     wooden knock the instant the phone comes round. It also happens to be
     the perfect place to unlock audio on iOS.
     _small_ — new `apps/client/src/ui/RotateCard.tsx`, `audio/sounds.ts`

305. **Of 228 media queries in the client, exactly one reads height.**
     `(max-height: 560px)`, once. The type and spacing scales in
     `styles/tokens.css` have one axis and it is width. A landscape phone
     needs a compressed step of the _same_ scale — the display size down one
     notch, `--s-4` and `--s-5` down one notch, card padding halved — applied
     from one `(max-height: 460px)` block rather than renegotiated per
     screen. One scale, one spacing scale, two densities.
     _medium_ — `apps/client/src/styles/tokens.css`

## Sideways: what it makes possible

306. **844x390 is the dolls-house aspect ratio, and we have a dolls house.**
     ★
     References `04` and `16` are the two most important images the founder
     has sent, and both are far wider than tall: a block cut open with every
     floor visible at once. `world/building/BlockView.tsx` had to fit six
     floors into 390 pixels of portrait height and is a view you open rather
     than a place you are. In landscape the same model fits the frame it was
     drawn for. This is the first thing landscape gives us rather than takes.
     _medium_ — `apps/client/src/world/building/BlockView.tsx`

307. **Flatten the camera, do not just widen it.** ★
     `scene/cameraFraming.ts` lerps pitch between `portraitAspect` and
     `landscapeAspect` from `CAMERA` tuning and clamps past the end. At 2.16
     we sit on that clamp, so a landscape phone gets the widest pitch the
     table was ever asked for and no more. A wide short frame wants a _lower_
     camera than a tall one — more wall, more horizon, less floor — which is
     exactly the composition of references `18`, `22` and `34`. Extend the
     table rather than the lerp, and add an ultra-wide row.
     _medium_ — `apps/client/src/scene/cameraFraming.ts`, `packages/content/src/stage.ts`

308. **Rails make the one-slim-bar interface of references 20 and 24
     possible, and kill the four-panel stack.** ★
     Both of those images hold a crowd, an interior and a complete interface
     in restraint: a task stack down one side, a tip line, a slim strip of
     icon buttons. We have fourteen controls over the flat (TODO, tonight).
     Landscape is the excuse to rebuild `hud/Hud.tsx` as left rail — clock,
     purse, flatmates — right rail — verbs — and nothing else, with the quest
     card folded into the left rail as the top item.
     _medium_ — `apps/client/src/hud/Hud.tsx`, `hud/hud.module.css`

309. **The road reference is a landscape composition and only now can we
     shoot it.** ★
     `27-street-junction-traffic-crossings.jpg` reads as a road because you
     can see both pavements, three arms of the junction and traffic queued at
     uneven spacings all at once. In portrait our street camera can hold one
     pavement and one vehicle. Re-frame `world/StreetScene.tsx` for the wide
     short frame first: far pavement in the top third, road across the
     middle, near pavement and the raccoon in the bottom third.
     _medium_ — `apps/client/src/world/StreetScene.tsx`, `scene/cameraFraming.ts`

310. **The social fan from reference 31 needs the wide screen, and it is the
     best screen we do not have.** ★
     Two characters at a table, and a fan of named verbs arced around them —
     tell a joke, apologise, mock the outfit. Ours is a list in a panel
     (`screens/together/`, `packages/content/src/social/phrases.ts`). A fan
     needs horizontal room either side of a pair and 390 pixels of height is
     plenty for an arc. Six verbs, each with a consequence written in content,
     each with its own sound.
     _medium_ — new `apps/client/src/screens/together/SocialFan.tsx`, `content/social/phrases.ts`

311. **Character select becomes the two-up screen reference 25 is built
     around.** ★
     `25-build-mode-catalogue-swatches.jpg` is a catalogue on one side, the
     subject large in the middle, and a named parts list with swatches on the
     other. `screens/CreateCharacterScreen.tsx` is 448 lines of stacked
     portrait column with a height slider and a girth slider. In landscape:
     raccoon full-height left on a lit floor with a contact shadow, the cast
     scrolling in a column right, parts and swatches under it. One screen
     carries the pick, the look and the clothes.
     _large_ — `apps/client/src/screens/CreateCharacterScreen.tsx`, `screens/WardrobeScreen.tsx`

## The first ninety seconds, rebuilt sideways

312. **Boot to arrival should be one unbroken camera move: outside the block,
     through the door, into 3B.** ★
     We now have Number 14, a cutaway block, three landings and a flat, and
     the player meets them in the order flat, menu, maybe-landing. Invert it:
     the loading frame is the block from the street, the Play tap pushes the
     camera to the entrance, the door opens, and the cut is hidden inside the
     doorway. Three seconds, one tween, and the question "where am I" is
     answered by the picture rather than by a quest title.
     _medium_ — `apps/client/src/screens/BootScreen.tsx`, `world/building/`, `scene/CameraRig.tsx`

313. **Nineteen in the cast and a picker built for three: filter by kind, do
     not scroll.** ★
     Suggestion 11 asked for the roster. It landed as a roster and the
     problem moved: nineteen tiles is a scroll, and a scroll with no
     structure reads as a list of files. Give it four or five groups a player
     recognises — who pays, who dodges, who works nights — as a segmented row
     above the column, with the group named in our own voice. The groups also
     tell a new player what this game is about before they have played it.
     _small_ — `apps/client/src/screens/CreateCharacterScreen.tsx`, `packages/content/src/characters.ts`

314. **The loading screen should be the flat waking up, with sound, before
     any image resolves.** ★
     Nothing in `screens/BootScreen.tsx` makes a noise, and `audio/sounds.ts`
     already holds `toneRoom`, `toneKitchen` and `hour`. A kettle, a distant
     road, a neighbour's door: the bed fades in on the Play tap, under a
     sharp held frame, and carries through without a gap into the flat's own
     room tone. Audio arrives before geometry, which is the one thing a
     loading screen can genuinely be good at.
     _small_ — `apps/client/src/screens/BootScreen.tsx`, `audio/RoomTone.tsx`

315. **One continuous audio cue across boot, pick and arrive — the game must
     never go silent during its own introduction.** ★
     Today the opening is three screens with three mounts and no shared
     transport, so even once there is music (suggestion 201) it will stop and
     start twice before anyone has moved. Start one cue on the Play tap, hold
     it through the picker, and resolve it on the door closing in 3B. One
     cue, three screens, no cut: that is what makes ninety seconds feel
     authored.
     _medium_ — `apps/client/src/audio/bus.ts`, `app/Router.tsx`, `audio/sounds.ts`

316. **The first flatmate the player sees must be mid-action, not standing.**
     ★
     Reference `19`'s rule applied to second twenty of the game: whoever is
     in the flat when the camera arrives is at the sink, or carrying
     something, or asleep with the television on — never facing the door
     waiting. `scene/Roommates.tsx` and the sim already choose gestures from
     the house seed; what is missing is a guarantee that the _arrival_ slot
     is never an idle one. One rule, and it is the difference between a
     diorama and a flat with people in it.
     _small_ — `packages/sim/src/`, `apps/client/src/scene/Roommates.tsx`

317. **Arrival should name the flat out loud, once, in the world.**
     We have `world/place/PlaceTitle.tsx` for districts and
     `hud/RoomTitle.tsx` for rooms, and the one place with a name worth
     saying — Flat 3B, Number 14 — says it in a quest card. A single typeset
     line, our display face, held for two seconds over the first frame and
     gone, is how every memorable opening does it, and we have the component.
     _small_ — `apps/client/src/world/place/PlaceTitle.tsx`, `screens/FlatScreen.tsx`

## Life: nobody idles

318. **A verb must read from silhouette at street distance, or it is not a
     verb.** ★
     Reference `19` says nobody idles and the TODO carries "each townsperson
     has a verb" as unstarted. The trap is animating poses: at the distance
     `world/life/Crowd.tsx` draws walkers, a sweeping arm is three pixels and
     invisible. What reads is the **held object and the outline** — a broom,
     a carried box, a dog on a lead, a bag of shopping, an umbrella. Pick the
     vocabulary by what survives at 60 metres, then animate the ones that get
     close.
     _medium_ — `apps/client/src/world/life/Crowd.tsx`, `packages/content/src/city/crowd.ts`

319. **Two people talking is more life than four people walking, and
     cheaper.** ★
     References `18`, `22` and `23` are full of stationary pairs: facing each
     other, one gesturing, a bubble over a head. A pair costs two instances
     and no pathing, never walks into a wall, and gives the crowd somewhere
     to be rather than somewhere to go. Spend the crowd budget as roughly a
     third pairs, a third walkers, a third stood at a stall, chosen from the
     sim seed so two clients agree.
     _small_ — `apps/client/src/world/life/Crowd.tsx`, `content/city/crowd.ts`

320. **Props should record what just happened in the room.** ★
     References `01`, `03` and `34` all tell a story with objects: a mug
     left on the arm of the sofa, a towel over a chair, records half out of
     their sleeves, a guitar leaning. Our clutter is placed once and never
     moves. Let a handful of props carry a two-state flag the sim writes —
     mug full or drained, cushion plumped or dented, curtain open or shut —
     keyed to what the flatmates did overnight. It makes the flat feel
     inhabited while you were away, which is the cheapest version of
     suggestion 292.
     _medium_ — `apps/client/src/scene/props/kinds/clutter.ts`, `packages/sim/src/`

321. **The landing and the lift should sound like concrete.** ★
     `audio/reverb.ts` and `audio/roomTone.ts` exist and the tone set is
     per-room inside the flat — room, kitchen, bathroom, balcony. The three
     landings and the lift car are the hardest, most reflective spaces in the
     game and they borrow the flat's tone, so stepping out of your own front
     door sounds like staying in. One short impulse and a tail length per
     space, and the block gains a floor plan you can hear.
     _small_ — `apps/client/src/audio/reverb.ts`, `audio/sounds.ts`, `world/building/`

---

# Batch 14 — the city we have not drawn, and the screens that have to turn (322–346)

Written 2026-12-08, late. Same lane, same rules, no source file touched.
This batch works through the thirty-four city references for the ones nobody
has written an entry against yet — the terminal, the leisure place, the
signage, the lit windows, the vertical interior — and through the screens
that landscape leaves broken rather than merely cramped.

## The things that have to happen before any landscape work is judged

322. **The screenshot set still captures a game we no longer ship.** ★
     `playwright.config.ts` exports `SCREEN_SIZES` with the comment _"the
     five sizes from CLAUDE.md section 3, phone first"_ and lists 390x844,
     360x780, 820x1180, 1180x820 and 1440x900. `CLAUDE.md` §3 now names four
     playing sizes starting at **844x390**, which is not in that list at all.
     Around a dozen `*-shots.spec.ts` files capture every screen in the game
     at sizes that are no longer layout targets. Until this one line changes,
     nobody can see the problem they are being asked to fix.
     _tiny_ — `playwright.config.ts`, `tests/e2e/*-shots.spec.ts`

323. **A kit page at 844x390 is the cheapest audit of all thirty-one
     breakpoints.** ★
     Suggestion 81 wanted `?kit` to be the contract. Landscape gives it a
     second job: every component in every state, captured once at the short
     size, is one screenshot that shows which of the thirty-one `min-width:
768px` branches now fire on a phone. One image, thirty-one answers,
     before a single screen is re-laid out.
     _small_ — `apps/client/src/ui/gallery/`, `tests/e2e/shell-shots.spec.ts`

324. **A wide short frame draws more world, so the distance tuning is now
     wrong.** ★
     `world/lodTuning.ts` and the crowd and traffic budgets were set against
     a 390-wide portrait frustum. Turned sideways at the same camera, the
     visible horizontal span roughly doubles: more road, more shopfronts,
     more walkers in frame, for the same frame-rate floor on the same phone.
     Re-measure before adding density, or the street lane will tune against a
     budget it has already blown.
     _small_ — `apps/client/src/world/lodTuning.ts`, `packages/content/src/performance.ts`

## The map, and the places it should point at

325. **The map is the screen landscape helps for free: plan on the left,
     place card on the right.** ★
     `screens/MapScreen.tsx` is 646 lines built as a plan with a two-by-two
     level control stacked above it and the chooser below. Sideways the plan
     takes the left two thirds and the card — what the place is, who is
     there, the fare, one action — takes the right third and never covers the
     plan. That is reference `15`'s mechanic in a layout that finally has
     room for it, and it deletes the stacking rather than shrinking it.
     _medium_ — `apps/client/src/screens/MapScreen.tsx`, `screens/map/MapPlan.tsx`

326. **Three districts are permanently `listed`, which is a Coming Soon tile
     with better manners.** ★
     `packages/content/src/city/places.ts` carries Lampside, The Green and
     Saltmere at `status: 'listed'`. `docs/FEEL.md` §10 and
     `docs/refs/city/README.md` both say the same thing about the competitor
     screenshot: where they draw a locked tile, we draw nothing. Either one
     of the three opens with a single furnished place in it, or all three come
     off the map until they do.
     _small_ — `packages/content/src/city/places.ts`, `screens/map/MapPlan.tsx`

327. **A leisure place has to be furnished before it is worth a fare.** ★
     Reference `32` is a pool with loungers in rows, umbrellas, people in the
     water and people on the sand — a destination that earns its journey by
     being _full of things_. Our cab fare is 18 Coin flag fall plus 26 a
     kilometre (`content/city/travel.ts`), which is a real cost, and
     everywhere it can take you is a hall or a shop. One leisure place,
     properly dressed, is worth more than three more shops.
     _large_ — `packages/content/src/city/places.ts`, `apps/client/src/world/`

328. **A terminal reads as a terminal because of the queue rail, and ours is
     a screen rather than a place.** ★
     Reference `30` from straight above: a snaking rail, banks of seating,
     groups waiting, desks along one edge. `screens/transit/KerbScreen.tsx`
     is 473 lines of interface where the journey should be a place you stand
     in. Build the rail, the seating and the desk as geometry, put the fare
     interface on the desk, and the ride stops being a menu.
     _large_ — `apps/client/src/world/transit/`, `screens/transit/KerbScreen.tsx`

329. **A queue is the cheapest crowd behaviour in the game and we have never
     written one.** ★
     Walkers need pathing and can walk into walls. A queue is a line of
     positions, everyone facing the same way, each one shuffling forward when
     the head leaves — no navigation, no collision, perfectly deterministic
     from the sim clock. Put one at the terminal desk, one at the grocer's
     till and one at the market stall and three places gain a crowd for the
     cost of an array.
     _medium_ — `apps/client/src/world/life/Crowd.tsx`, `packages/sim/src/`

## The city we have not drawn

330. **Vertical space inside a building, and Number 14 already has the one
     place to put it.** ★
     Reference `33` is a balcony over a lobby: two floors in one shot, people
     at human scale on both. We have never drawn a room taller than one
     storey. The ground-floor entrance hall of Number 14 is the cheap
     version — a double-height hall with the first landing's rail visible
     above it and the stair climbing through the frame — and it is the first
     thing a player walks through on the way out.
     _medium_ — `apps/client/src/world/building/`, `packages/content/src/building/number-14.ts`

331. **Every building should say what it is from a distance, by shape, sign
     and colour.** ★
     References `02` and `07`: a town where each building announces itself
     before you can read anything. Make it a system rather than modelling —
     a sign plate on an arm, one of six silhouettes, an icon from our own
     set, a colour per venue kind — instanced, so a hundred signs are one
     draw call. It is the single cheapest thing that turns our block rows
     into a city with trades in it.
     _medium_ — `apps/client/src/world/InstancedParts.tsx`, `packages/content/src/city/venues.ts`

332. **Emissive signage is the cheapest night we will ever buy.** ★
     References `06` and `10` are mostly dark: what reads is lit signs,
     lanterns and glowing shopfronts, with warm pools on the ground. None of
     that needs a light source — an emissive material plus a cheap ground
     decal gets 80% of it at no shading cost, which matters on the phone
     budget. Build night out of the signs from 331 before touching the sun.
     _medium_ — `apps/client/src/world/districtMaterials.ts`, `world/OutdoorLight.tsx`

333. **Lit windows, on and off by the hour, are what makes the block a
     building with lives in it.** ★
     Reference `16` is a block whose homes disagree with each other;
     reference `06` is a street whose windows are the only light. Our facade
     windows are one material at all hours. Drive a per-window emissive flag
     off the sim clock and the neighbour routines we already compute, so 3C
     is lit at four in the morning and 3A is dark — the same answer the block
     view and the door-knock already give.
     _small_ — `apps/client/src/world/building/blockModel.ts`, `packages/content/src/building/neighbours.ts`

334. **A minimap in the bottom-left corner, now that the corner is a rail.**
     Reference `23` puts three cheap things on screen — a minimap, speech
     bubbles, a clock — and gets a city that feels inhabited. We have the
     clock and the plan data (`map/mapSource.ts`); a 96-pixel plan of the
     district with the player as a dot and pins for the open places costs
     almost nothing and answers "where am I" without leaving the world. It
     only became possible when the controls moved to the edges.
     _medium_ — new `apps/client/src/hud/MiniPlan.tsx`, `map/mapSource.ts`

335. **Make the street-camera question cheap to answer instead of waiting on
     it.** ★
     The over-the-shoulder camera in references `21` and `22` has been an
     open question since this afternoon and it is the right call to leave to
     the founder (`CLAUDE.md` §2.4). What a lane _can_ do without deciding
     anything is ship both: a toggle in dev settings, `cameraLadder.ts`
     already holds the rungs, and two screenshots of the same street at
     844x390. He answers in a minute instead of in the abstract.
     _small_ — `apps/client/src/scene/cameraLadder.ts`, `screens/SettingsScreen.tsx`

## The first ninety seconds, continued

336. **The title screen sideways: the block behind, the raccoon to one side,
     the buttons in a column on the other.** ★
     Suggestions 5 and 6 asked for a real night city and a floor under the
     title raccoon. Landscape changes the composition rather than the
     content: a wide short frame is a _street-level_ frame, so put Number 14
     itself behind him, lit windows from 333, and stack PLAY, the cast and
     settings in a right-hand column at thumb height instead of centred under
     the wordmark.
     _medium_ — `apps/client/src/screens/TitleScreen.tsx`, `ui/NightCity.tsx`

337. **The cast renders are portrait crops and the picker is now a landscape
     column.** `tests/e2e/cast-shots.spec.ts` and `cast-models.spec.ts`
     generate the tiles the picker uses. A column of tiles on the right of a
     844x390 screen wants a tall narrow crop at a consistent camera, lit the
     same way, with the contact shadow in frame — regenerate the set with the
     final framing before anyone hand-tunes nineteen tiles.
     _small_ — `tests/e2e/cast-shots.spec.ts`, `apps/client/src/screens/RaccoonPreview.tsx`

338. **Ask for the name after the first chore, not before the first step.**
     Suggestion 3 moved the account prompt to the end of day one; the name is
     the same mistake one screen earlier. A player who has washed one plate
     has an opinion about who they are; a player who has seen a loading bar
     does not. Let the game run on the cast member's own name until the first
     quest completes, then offer the rename in the world, at the mirror.
     _small_ — `apps/client/src/screens/CreateCharacterScreen.tsx`, `packages/content/src/quests.ts`

## Life: the city is not all raccoons

339. **Townsfolk, cheaply: three heads by six outfits by two body kinds is
     thirty-six people.** ★
     `docs/DECISIONS.md` settled the rule on 8 December — same rig, same
     proportions, same shader, a different head — and nobody has built it
     because it sounds like a character pipeline. It is not: three head
     meshes on the existing neck socket, the wearables catalogue we are
     already extending, and a `kind` field in `content/city/crowd.ts`. Thirty
     six distinguishable neighbours out of nine assets.
     _medium_ — `packages/content/src/city/crowd.ts`, `apps/client/src/scene/CharacterRig.tsx`

340. **The dog is the highest-value non-raccoon in the city.** ★
     A dog on a lead gives you two characters for one behaviour, it reads
     instantly at street distance from silhouette alone, it justifies a
     stationary pair standing about, and it is the one thing in reference
     `19` that nobody mistakes for scenery. Four-legged variant of our own
     rig, per `DECISIONS`, one walk clip, one sit.
     _medium_ — `apps/client/src/scene/CharacterRig.tsx`, `content/city/crowd.ts`

341. **The crowd should thin and thicken with the clock.** A street with the
     same twelve people at four in the morning and at six in the evening is a
     model with a loop on it. The sim clock already drives the sun, the
     neighbour routines and the shop hours; one curve from it into the crowd
     count — busy at the evening turn, empty in the small hours, a trickle at
     dawn — makes the hour something you can read off the pavement.
     _small_ — `apps/client/src/world/life/CityLife.tsx`, `packages/content/src/city/crowd.ts`

## Sound

342. **Give each of the cast a two-note motif, and play it when they
     speak.** ★
     Nineteen characters, two notes each, one instrument: the Landlord gets
     two low ones, the Freeloader two that slide. It plays under their speech
     bubble and under their nameplate when they arrive, and after a week a
     player knows who walked in without looking up. It is the cheapest
     identity work available and `audio/sounds.ts` already has the mixer to
     hang it on.
     _medium_ — `apps/client/src/audio/sounds.ts`, `packages/content/src/characters.ts`

343. **When a side rail opens, low-pass the world instead of scrimming it.**
     ★
     A bottom sheet covered the world, so a dark scrim made sense. A side
     rail does not: the world is still there, still lit, still moving, and
     the only thing that should change is attention. Roll the world bus off
     above 900 Hz and bring it back on close — the same gesture a camera
     focus pull makes, in audio, costing one filter node on the existing bus.
     _small_ — `apps/client/src/audio/bus.ts`, `ui/Sheet.tsx`

344. **Lights Out should be the one place in the game that uses silence.**
     Suggestion 157 says it should be the best screen in the game. The way to
     make a quiet screen feel earned is to take the bed away rather than
     change it: room tone out over two seconds, one single note on the day's
     verdict, then nothing until the player taps. Every other screen in
     ROOMATE will be noisier for it.
     _small_ — `apps/client/src/screens/den/LightsOut.tsx`, `audio/bus.ts`

## Screens that are the same screen

345. **Pause is a full-screen sheet on a 390-pixel screen, and it should be
     two columns.** `screens/pause/PauseCards.tsx` is 257 lines of stacked
     cards behind a sheet capped at `78vh` — which, sideways, is the whole
     screen with the game invisible behind it. Suggestions 68, 69 and 88 all
     want pause to teach and to leave the world visible. Two columns on the
     right half, world still running on the left, is all three at once.
     _medium_ — `apps/client/src/screens/pause/`, `ui/Sheet.module.css`

346. **Inventory, Stash and Larder are three screens of the same grid,
     totalling 1,130 lines.** `InventoryScreen.tsx` (488),
     `StashScreen.tsx` (267) and `larder/LarderScreen.tsx` (375) are a
     titled grid of items with a detail panel. `screens/parts/itemGrid.module
.css` exists and is the start of the shared part. Doing the landscape
     re-layout three times is how three screens end up looking like three
     products; do it once in `parts/` and the wardrobe grid from reference
     `25` inherits it free.
     _medium_ — `apps/client/src/screens/parts/`, `InventoryScreen.tsx`, `StashScreen.tsx`, `larder/`

---

# Batch 15 — the four things the gap actually is (347–361)

Written 2026-12-08, late, after `docs/STUDY.md` landed. Fifteen entries
rather than twenty-five, because the brief changed: _"you are in level two to
me while I want level 10"_, and the scorecard in that file says the distance
is **density, light, clutter and verbs**. So this batch is aimed at the four
weakest rows — city density, interiors, crowds and services, play and
surprise — and every entry carries the numbers, the file and the draw-call
cost, because an entry that says "add more props" is worth nothing.

**Two of my own entries from batch 14 were wrong.** Reading the sim and the
tuning properly rather than the screens turned up machinery I said we did not
have. Entry 347 corrects them. I would rather this document carry a
correction than carry two suggestions somebody spends a week discovering are
already built.

347. **Correction to 329 and 341: the queue and the hour curve are built. The
     gap is where they are allowed to happen.** ★
     `packages/content/src/city/crowd.ts` holds `CROWD.queue` — `maxLength:
5`, `spacingMetres: 0.9`, `serveMinutes: 7`, `joinMetres: 9` — and
     `CROWD_DENSITY_BY_HOUR`, a 24-entry curve running 0.03 at four in the
     morning to 0.9 at midday, and `packages/sim/src/ai/crowd/` reads both.
     So the crowd already thins with the clock and already queues. What it
     queues _at_ is the problem: `packages/world/src/district/crowdGround.ts`
     builds stations from doors, benches and stall counters only. Give the
     grocer's till, the market hall's door and the terminal desk a station
     kind and the whole of references `30` and `35` comes out of code that
     already passes its tests.
     _small_ — `packages/world/src/district/crowdGround.ts`, `content/city/crowd.ts`

## City density: the weakest row

348. **Our street furniture is set per 100 metres, and the numbers are about a
     third of reference 27.** ★
     `packages/content/src/city/market-row.ts` line 208 is the whole density
     of the city: `{ trees: 8, lamps: 7, benches: 4, bins: 4, cars: 5,
planters: 5 }` per 100 m of pavement. Measure `27` against that. Five
     cars per 100 m of kerb is one car every twenty metres on a kerb that
     holds sixteen; the reference has them nose to tail along most of one
     side with gaps where one has pulled out. Proposed: `cars: 11, trees: 10,
planters: 8, bins: 6, benches: 5`, and two new kinds — `bollards: 6`,
     `rails: 4` — for the kerb line that makes a pavement read as a pavement.
     **It costs no draw calls.** The kit's twenty-one parts share four
     batches (`box`, `glass`, `blob`, `glow`) in `districtMaterials.ts`, so
     doubling the dressing adds matrix entries to four existing
     `InstancedMesh`es. This is the single highest-value line in the
     repository and it is one line.
     _small_ — `packages/content/src/city/market-row.ts`, `packages/world/src/district/types.ts`

349. **Street furniture is deleted past the near tier, which is why the
     street gets emptier the further you look.** ★
     `packages/world/src/district/kit.ts`: `bench` returns `[]` unless `tier
=== 'near'`, and so do `bin` and `planter`. The mid-distance pavement —
     which in reference `27` is where most of the furniture visibly is, and
     which in landscape fills twice as much of the frame as it did in
     portrait — is bare by construction, not by budget. Give each of the
     three a mid-tier form that drops the detail and keeps the mass: a bench
     is one slab, a bin is one box, a planter is the box without the blob of
     planting. Same four batches, no new material.
     _small_ — `packages/world/src/district/kit.ts`

350. **The parked cars are the cheapest city in the game, and they are
     evenly spaced.** ★
     `apps/client/src/world/transit/parked.ts` places them along the kerb;
     reference `27`'s cars are queued and parked _at different spacings_,
     which is most of why it reads as a photograph of somewhere. Five changes
     to one file, none of them art: spacing jittered from the seed rather
     than constant, three body lengths instead of one, one bay left empty as
     if somebody has just left, one car angled two degrees out of true, and
     one stopped on a loading bay with its back doors open. The silhouette
     work in 91 still matters; this is what makes eleven cars look like a
     street rather than eleven cars.
     _small_ — `apps/client/src/world/transit/parked.ts`

351. **A junction should imply four destinations, and ours implies none.** ★
     `docs/STUDY.md` A2: a street that connects to something. Our grid ends
     at the district edge in a flat band. The fix is signage, not geometry —
     a plate on an arm at each arm of the junction, naming a place that
     actually exists in `places.ts`, with a distance in metres under it. It
     also answers entry 326: the two districts that currently sit on the map
     at `status: 'listed'` and open onto nothing become the two arms you can
     see and not yet reach, which is an honest promise rather than a locked
     tile.
     _medium_ — `packages/world/src/district/generate.ts`, `content/city/places.ts`

352. **Every piece of street furniture must be a verb, and all five verbs
     already have their machinery.** ★
     `docs/STUDY.md` A3 asks for things on a street you can use rather than
     walk past. We have the props instanced and the interaction system built,
     and they have never been introduced. Bench: sit — the seat anchors and
     `freeSeat` already carry two sitters. Bin: drop what you are carrying —
     `CarriedThing.tsx` and the inventory already model a held object. Stall:
     buy one item without a screen — the counter prompt exists in
     `world/venue/`. Crossing button: press, wait, cross — which is the only
     reason entry 118's crossing is worth building. Cash point: see your
     Coin, in the world, with the till sound. Five verbs, zero new systems,
     and the street stops being scenery.
     _medium_ — `apps/client/src/world/venue/useCounter.ts`, `game/anchors.ts`, `content/interactions.ts`

353. **`pedestrians: 40` is dead data, and the live number was measured for a
     portrait frame.** ★
     `DressingDensity.pedestrians` is set to 40 in `market-row.ts` and
     nothing reads it — the crowd comes from `CROWD.population`, which is
     300, under a comment saying the measurement came out at **340** because
     "the camera frames about twenty metres of pavement". Two things follow.
     Delete the dead field or wire it, so there is one answer to how many
     people are on the street. Then re-measure: 844x390 frames roughly twice
     that pavement, and the crowd is five instanced meshes whatever the count
     — so the honest number is probably over 500, and it is free.
     _small_ — `packages/content/src/city/market-row.ts`, `content/city/crowd.ts`

## Interiors: clutter has a height band and ours is empty

354. **Six of the 111 objects in Flat 3B sit above 1.6 metres, in rooms 2.6
     metres tall.** ★
     The `MOUNT` table at the top of `packages/content/src/apartment/flat-3b
.ts` is the evidence: `coffeeTable: 0.4`, `table: 0.75`, `worktop: 0.94`,
     `sill: 0.95`, `picture: 1.3`, `shelf: 1.68`, `high: 2.05`. Forty props
     carry an elevation and nearly all of them land in the 0.4–1.3 band, so
     reference `34`'s third band — above head height — is empty, which is
     exactly the "nothing is tall" in the scorecard. Twelve objects fix it,
     each one existing shape at a new elevation: a pendant over the table at
     1.95, a hanging plant in the window bay at 1.9, a shelf above the
     bedroom door at 2.1 with two boxes on it, a bike on a hall hook at 1.1
     _on the wall_, a clothes rail with three garments, a guitar leaning
     against the sofa arm, a towel over the bathroom door. `wallMounts.ts`
     already drops wall props when their wall is cut, so the cutaway case is
     solved.
     _medium_ — `packages/content/src/apartment/flat-3b.ts`, `scene/props/kinds/clutter.ts`

355. **All six rugs in the flat are rectangles, and reference 34's rug is a
     shape.** It sounds like nothing and it is the one prop in that image
     that says somebody chose it: a round rug half under the coffee table, a
     runner that turns the corner into the corridor. A circle and an L are
     two geometries in `scene/props/shapes.tsx` and they cost nothing,
     because a rug is a flat quad either way. Do it with 354 or not at all —
     height variation and one non-rectangular floor shape are the whole
     difference between furnished and dressed.
     _small_ — `apps/client/src/scene/props/shapes.tsx`, `content/apartment/flat-3b.ts`

356. **Indoors we have four lamp props and no light placement.** ★
     Reference `29` is warm strips, a lit screen, spill across a floor and
     deep shadow between — none of it lamp models. We already draw exactly
     the right thing outdoors: `world/life/Lamps.tsx` puts a pool decal under
     each lamp and fades it with the dusk. Bring that indoors: a warm ellipse
     under each of the four lamps, a cool rectangle in front of the
     television when it is on, a thin strip at the fridge door while it is
     open, and the kitchen's under-shelf run. Decals, not lights, so the
     shadow cost is zero and the phone budget does not move.
     _medium_ — `apps/client/src/world/life/Lamps.tsx`, `scene/lighting/`, `scene/props/kinds/kitchen.ts`

357. **Evidence, not props: four flags the sim already computes.** ★
     `docs/STUDY.md` B2 — the room says what happened without a line of text.
     Named, so somebody can start today: washing-up in the sink for an hour
     after a flatmate eats; a bag by the front door while that flatmate is
     out; the desk chair pulled out and askew while somebody is working at
     it; slippers by the bed rather than by the door once somebody has gone
     to sleep. Each is one prop with two placements, switched by state the
     simulation already holds, so there is no new machinery and no new art.
     This is the concrete form of entry 320, and it is the cheapest "the flat
     lived while you were away" we will ever ship.
     _medium_ — `packages/sim/src/`, `apps/client/src/scene/props/kinds/clutter.ts`

358. **Two storeys of air, in the one room where it is cheap.** ★
     References `33` and `36` are the case for vertical interior space and
     the scorecard says we have never drawn it. Number 14's ground-floor
     entrance hall is the place: 5.2 m — two of our 2.6 m storeys — with the
     first landing's rail reading as a balcony across one side, the stair
     climbing through frame, a hanging fitting in the void, two loose groups
     of chairs, and a rug that marks the waiting zone rather than filling the
     floor. Every player walks through it on the way out of the building, so
     it is the most-seen room we could add. The one real piece of work is the
     cutaway: `Cutaway.tsx` drops walls to a lip, and a double-height room
     needs it to drop the lower storey only.
     _medium_ — `apps/client/src/scene/lighting/Cutaway.tsx`, `content/building/number-14.ts`

## Crowds and services

359. **A service place has three kinds of person in it and we draw one.** ★
     `docs/STUDY.md` E3, and it is exactly what `world/venue/VenueCounters
.tsx` and `KeeperFace.tsx` do: a keeper behind a counter, alone, for
     ever. The three are the one being served, the one serving and the one
     waiting — plus a fourth that costs nothing, the one leaving with a bag.
     All of them are crowd members, so all of them come out of the five
     instanced meshes already on screen; the work is three station kinds in
     `crowdGround.ts` (counter-front, waiting-bank, door-out) and the queue
     tuning from 347 doing what it was written for.
     _medium_ — `apps/client/src/world/venue/VenueCounters.tsx`, `packages/world/src/district/crowdGround.ts`

## Play and surprise: the row that says "not started"

360. **Three secrets, named, so the row stops being empty.** ★
     _"A game with no secrets is a menu"_ (`docs/STUDY.md` F2). One: a gap
     behind the washer in the laundry that holds a thing the first time
     anyone looks, and nothing after. Two: a loose board in Bedroom B that
     gives up a handful of Coin once, with a creak and a puff of dust. Three:
     on the balcony between three and four in the morning, a cat on the
     opposite roof that is gone if you go back inside. Each is one prop, one
     flag and one line of copy, none of them pointed at by any interface,
     and between them they are the first thing in this game a player would
     tell somebody else about.
     _medium_ — `packages/content/src/apartment/flat-3b.ts`, `packages/sim/src/`, `content/copy.ts`

361. **Four pairs of objects that react to each other, with the sound as the
     payload.** ★
     `docs/STUDY.md` F1 asks for objects that react to each other rather than
     only to the player, and it is the nearest thing to emergence we can
     afford. The kettle boils and the window pane fogs at the sill. The
     washer hits its spin and the mug left on top of it rattles — the mug is
     already a prop and already placeable there. The television goes on and
     the light pool from 356 turns blue. The bin fills past three items and
     one fly loops above it. In each pair the thing a player actually notices
     is the **noise**, not the motion, so none of these ships without its
     sound; between them they are four entries in `audio/sounds.ts` and the
     start of the row that currently reads "not started".
     _medium_ — `apps/client/src/scene/props/kinds/`, `audio/sounds.ts`, `packages/sim/src/`

---

# Batch 16 — transport as a place, regulars, and the sound row (362–375)

Written 2026-12-08, late. Fourteen entries, still aimed at the scorecard in
`docs/STUDY.md`: transport ("a cost and a fade"), crowds and services, and
sound ("not started"). As with batch 15 these are read out of the transit
data, the crowd tuning and the audio package rather than off a screenshot,
so each one names the numbers it is arguing with.

## Transport: the data is built, the place is not

362. **The Loop has seven named stops and not one of them exists in the
     world.** ★
     `packages/content/src/transit/routes.ts` carries Late Corner, Crate
     Steps, Thread Corner, Hall Steps, Works End, Long Room Gate and Block
     Gate, each with a position and a timetable. On the pavement they are
     nothing. A stop is four parts the district kit already has — a `post`, a
     `sign` plate carrying the route name, an `awning` box for a shelter and
     a `bench` — so seven stops is about twenty-eight instances in the four
     batches that are already drawn, which is **zero new draw calls**. Add a
     waiting-bank station per stop (entry 347) and the hour curve puts people
     under the shelters at the hours the roles say they travel. The Loop goes
     from a menu entry to a thing you can see from your own doorstep.
     _medium_ — `apps/client/src/world/transit/`, `packages/world/src/district/generate.ts`

363. **You pay for a ride and then watch a panel.** ★
     `world/transit/KerbCar.tsx` already does the hard half well: the vehicle
     comes up the street as the wait counts down and stands at the kerb, from
     the same eleven-box fleet geometry as the street traffic. Then the fare
     is taken, `JarDrop.tsx` counts it out of the purse properly, and the
     journey itself is `PlaceTransition` — a hold with a word on it. The
     missing beat is the one the founder keeps pointing at: the door, the
     step in, the camera settling at a window seat, the instanced street
     sliding past at the route's own speed, and the stop name spoken as it
     arrives. The streaming plan in `DistrictView` and the timetable in
     `routes.ts` are both already there; what is missing is a thirty-second
     scene that uses them.
     _large_ — `apps/client/src/world/transit/`, `screens/transit/KerbScreen.tsx`

364. **A check-in hall is a row of desks each with its own queue, and that is
     a count, not a model.** ★
     Reference `35`, read as numbers: four desks along one edge, each with
     `CROWD.queue.maxLength` of 5 at `spacingMetres` 0.9 — twenty people
     waiting in four lines, which is the single densest crowd in the game and
     needs no pathing because a queue is an array. Behind them three seating
     banks of six, about a third occupied, with groups of two and three
     (`docs/STUDY.md` E1) rather than evenly spread. Planting between the
     desks, and the belt along the back as one long box. Everything here is
     existing kit, existing crowd meshes and existing queue tuning.
     _large_ — `apps/client/src/world/venue/`, `packages/world/src/district/crowdGround.ts`

365. **Nothing in ROOMATE can be missed, and the timetable is already
     written.** ★
     `routes.ts` holds stops and times, and the Loop runs on a headway. A
     vehicle that leaves without you — because you stopped to do a chore, or
     took the stairs — is the cheapest possible proof that the world is not
     waiting for the player, and it costs one comparison against the sim
     clock plus a line of copy and a disappointed sound. It also makes the
     Flag's higher fare mean something for the first time: you pay it because
     you missed the cheap one.
     _medium_ — `packages/sim/src/transit/`, `apps/client/src/screens/transit/KerbScreen.tsx`

366. **A district should be identifiable from one frame, and the parameters
     for that already exist.** ★
     `DistrictDef` carries `palette`, `dressing`, `mix` and `lots`
     (`packages/world/src/district/types.ts`), which is everything
     `docs/STUDY.md` A5 asks for — palette, density, signage height, how
     clean. Market Row is the only district that has ever had values. Give
     the two that currently sit on the map at `status: 'listed'` their own
     numbers — one denser, taller and grubbier; one lower, greener and
     emptier — and the fare from entry 327 buys a visibly different place
     rather than the same street with a different name. Generated, so the
     cost is tuning rather than modelling.
     _medium_ — `packages/content/src/city/places.ts`, `content/city/market-row.ts`

## People: regulars, contention, and binds

367. **Three hundred people and not one of them is somebody you recognise.**
     ★
     `CROWD.population` is 300 and `CITIZEN_ROLES` gives them six shapes of
     day, which is a genuinely good simulation of a population and a poor
     simulation of a neighbourhood. Pick **eight** of them off the seed as
     regulars: the same slot every day, a name, one line they say, the same
     route at the same hour, and a face from the head variants in entry 339.
     The woman who sweeps the step at seven. The man who is always at the
     stall at noon. After three days a player knows them, and knowing eight
     people is what turns a street into "my street" — for eight names in a
     content file.
     _medium_ — `packages/content/src/city/crowd.ts`, `packages/sim/src/ai/crowd/citizens.ts`

368. **Two roommates want the same chair and the game resolves it in
     silence.** ★
     `packages/sim/src/ai/reservations.ts` says it plainly in its own header:
     _"anything already claimed scores zero in `decide`, so the second
     raccoon picks something else rather than queueing in the doorway"_. That
     is correct simulation and it throws away the exact moment
     `docs/STUDY.md` B3 says players screenshot. Let the loser react before
     it re-decides: a look at the chair, a half-second pause, one line over
     the head, then off to the second choice. The contention is already
     computed — all that is missing is that it is ever visible.
     _small_ — `packages/sim/src/ai/reservations.ts`, `apps/client/src/hud/SpeechLayer.tsx`

369. **Needs that argue with each other need one line, not two bars.**
     `docs/STUDY.md` B4: hungry and broke, tired and the bed is taken. The
     simulation already produces both binds — the purse can be short of the
     cheapest meal, and the bed blacklist is real enough to have caused a
     bug. What a player sees is two meters that are both low, which reads as
     a status screen rather than a problem. One line in the HUD that names
     the bind — _nothing in the larder and nothing in the purse_ — is the
     difference between a simulation and a predicament, and it is a rule over
     state we already hold.
     _small_ — `apps/client/src/hud/NeedsPanel.tsx`, `packages/content/src/needs.ts`

370. **Readability at the landscape camera is a silhouette problem.** ★
     `docs/STUDY.md` C3 and reference `20`: many people at once, and you can
     still read what is happening. Our crowd is five instanced meshes sharing
     one body, so twenty people in frame are twenty identical masses at
     identical height. Two instance-level changes fix it without a new mesh:
     a height scale from three values rather than one, and one of three
     carried shapes — a box, a bag, a lead — on a socket. Both ride the
     instance matrix, so the cost is nothing and the frame goes from a
     pattern to a crowd.
     _small_ — `apps/client/src/world/life/Crowd.tsx`

## Sound: the row that reads "not started"

371. **The five street verbs need five sounds, and shipping them silent is
     how the row stays empty.** ★
     Entry 352 proposes sit, bin, buy, cross and check your Coin. Each one
     has an obvious, cheap, generated sound: a bench creak, a lid and a
     thump, a counter chime over the till we already have, a crossing beeper
     that stops when the light changes, and three button taps with a receipt
     flutter. `audio/sounds.ts` holds twenty-eight ids and the generator
     (`pnpm audio:sounds`) makes them all, so this is five table rows and one
     recipe each — and it is `CLAUDE.md` §13 for five of the game's most
     repeated interactions.
     _small_ — `apps/client/src/audio/sounds.ts`, `tools/audio/make-sounds.ts`

372. **The ride wants four sounds and no music.** ★
     For entry 363: a door, an idle that pitches with the speed, the stop
     called out, and the fare. The reason it wants no music is that a journey
     is the one place in a game where a player's attention is deliberately
     idle, and filling it with a tune is what makes a ride feel like a
     loading screen. Engine, street, stop, done.
     _small_ — `apps/client/src/audio/sounds.ts`, `world/transit/`

373. **The flat sounds like a room and never like an hour.** ★
     `audio/roomTone.ts` is good work — four beds blended by where the
     raccoon is standing, weights always summing to one, bleeding through a
     doorway a metre early. It has no time dimension at all, so three in the
     morning in the kitchen sounds exactly like three in the afternoon.
     Four hour beds, crossfaded by the same machinery: a radio through a wall
     and a kettle at breakfast; traffic hum in the afternoon; a television
     next door in the evening; the fridge and a pipe knocking at night.
     `dayGrade.ts` already turns the hour into a number for the picture, so
     the input exists.
     _medium_ — `apps/client/src/audio/roomTone.ts`, `audio/dayGrade.ts`

374. **You should hear somebody before you see them.** A crowd member
     crossing into the near tier at 34 metres is currently silent until they
     are in frame; a keeper notices you at `queue.joinMetres` of 9 and says
     nothing. One footstep pair on tier promotion, panned by angle, and one
     greeting line when the counter's radius is crossed, is how a street
     stops feeling like a diorama you are alone in — and both triggers are
     events the simulation already fires.
     _small_ — `apps/client/src/world/life/Crowd.tsx`, `world/venue/useCounter.ts`

## And one way to tell whether any of this worked

375. **One canonical frame, captured every night.** ★
     "Level two" and "level ten" cannot be argued about from memory. Pick a
     single frame — the junction at dusk, the crowd at the evening peak, the
     lit signs on — and capture it at 844x390 into `docs/screens/bench/` with
     the date in the filename, every night, as part of the shots run that
     already exists. In a fortnight it is a filmstrip, and the founder can
     see the distance travelled in one scroll instead of in a report. It is
     the cheapest honest answer to the question he actually asked.
     _small_ — `tests/e2e/street-shots.spec.ts`, `docs/screens/bench/`

---

# Batch 17 — the phone (376–389)

Written 2026-12-08, late, after `docs/VISION.md`. Fourteen entries on
**pillar 3.4** alone, because the coordinator is right that it is the
connective tissue and right that nothing exists. From here every entry ends
with the pillar it serves and which of the seven tests in `VISION.md` §4 it
moves, so an entry that moves none can be spotted and dropped.

**What I found before writing any of this, and it changes the shape of the
batch.** Player-to-player money by username is _already built and tested_ in
`packages/sim/src/economy/` — `reviewSend` takes a wallet, a username, an
amount, a note and a day and returns findings; `transfer` moves it between
two wallets the server holds and refuses a send to yourself; `safety.ts`
holds the caps; `TrailScreen.tsx` is a real ledger with day groups, totals
and search over `history.ts`; `apps/server/src/rooms/social.ts` resolves gift
prices from the server's own copy of `GIFTS` and says so in its header. None
of it is reachable from the game (entries 179 and 181). So the phone is not a
new system. **It is the surface that makes four built systems visible**, and
that is why it is cheap and why it is first.

376. **The phone is five thread types with five different rights of reply,
     which is what stops it being a feed.** ★
     Name them now, before anyone writes a component. **Flat** — a group
     thread with every flatmate in it, replies from the phrase wheel.
     **Friend** — one player, replies and money. **Landlord** — official,
     _no right of reply at all_, which is the whole characterisation of him.
     **Work** — an offer that can only be accepted or declined, never
     answered. **Block** — the neighbours on your landing, read-often,
     reply-rarely. A feed is one list of things that happened; threads with
     different rights are five relationships.
     _medium_ — new `apps/client/src/screens/phone/`, `packages/content/src/social/`
     _Pillar 3.4 — moves 4 (verbs), 5 (consequence), 7 (reads sideways)._

377. **What arrives unprompted, and the one rule that keeps it from being
     spam: never message a player about something they watched happen.** ★
     If you are standing in the flat when the rent clears, the phone stays
     silent — you saw it. The phone is for what happened **elsewhere, or
     while you were away**: the rent cleared while you slept, a friend paid
     you back, the shop wants someone Saturday, a flatmate found the sink
     like that, a neighbour heard you at two in the morning, a regular saw
     you at the market. One sender per beat, at most one unprompted message
     per sim hour, and a sender who has nothing new says nothing.
     _medium_ — `packages/sim/src/`, `packages/content/src/social/`
     _Pillar 3.4 — moves 5 (consequence), 6 (feedback)._

378. **A game event becomes a message only if it has an author; otherwise it
     is a toast.** ★
     This is the line that divides the two surfaces we will otherwise fight
     over for a month. _"Your rent cleared"_ with no sender is a system
     notice and belongs in `state/toasts.ts`, which already exists and
     already queues. _"Rent's in. Don't make me ask next week."_ from the
     Landlord, with his portrait, is a character beat and belongs in the
     phone. Rule: **toasts are for what you did, the phone is for what people
     did.** Every message has a face or it is not a message.
     _small_ — `apps/client/src/state/toasts.ts`, `screens/phone/`
     _Pillar 3.4 — moves 5 (consequence), 7 (reads sideways)._

379. **In landscape the phone is a side rail and the game keeps running
     behind it.** ★
     390 pixels of height will not take a phone-shaped screen, and it should
     not: a 64-pixel column of sender portraits with unread dots on the left
     edge, the open thread as a 320-pixel column beside it, and the world
     still lit, still moving and still walkable in the remaining 460. It uses
     the side-rail form from entry 298 rather than a sheet, so opening your
     phone is never the same as leaving the flat — which is exactly what
     happens when you look at your phone.
     _medium_ — `apps/client/src/screens/phone/`, `ui/Sheet.module.css`
     _Pillar 3.4 — moves 7 (reads sideways), 4 (verbs)._

380. **Unread has to read from the world in one glance, without a badge on a
     badge.** One mark, in the right-hand verb rail: the phone button lifts,
     the newest sender's portrait peeks out from behind it, and a count
     appears **only** when more than one person is waiting. A number beside
     every thread and a number on the tab and a number on the button is three
     numbers for one fact, and on a 390-pixel screen it is the difference
     between a game and an inbox.
     _small_ — `apps/client/src/hud/Hud.tsx`, `screens/phone/`
     _Pillar 3.4 — moves 7 (reads sideways), 6 (feedback)._

381. **Typing, and the pause before a reply, taken from the routine rather
     than from a random timer.** ★
     A flatmate standing in the kitchen replies in four seconds. One on a
     long shift replies when `CITIZEN_ROLES` and the roommate routines say
     they are free, which may be two sim hours. A regular who is asleep
     replies in the morning. The machinery is already there and deterministic
     — this is the cheapest possible proof that the people on the other end
     have lives of their own, and it is a lookup, not a simulation.
     _medium_ — `packages/sim/src/ai/`, `packages/content/src/roommates.ts`
     _Pillar 3.4 — moves 5 (consequence), 6 (feedback)._

382. **A reply is the social fan, not a text box.** ★
     Reference `31` is the pattern and `packages/content/src/social/phrases
.ts` is already the content: three to five named choices with
     consequences — agree, dodge, apologise, ask for more time, take the
     shift. No free text means no moderation surface, no translation problem
     and no keyboard over a 390-pixel screen, and it is more characterful
     than anything a player would have typed. It also makes the phone the
     same grammar as the in-world social fan from entry 310.
     _medium_ — `apps/client/src/screens/phone/`, `content/social/phrases.ts`
     _Pillar 3.4 and 3.9 — moves 4 (verbs), 5 (consequence), 7 (reads sideways)._

383. **Portraits are flat art, and this is the first thing that proves pillar
     3.9.** ★
     Nineteen cast members, eight regulars from entry 367, the Landlord and a
     handful of keepers is about thirty faces at 160 by 160 in one atlas —
     call it 200 KB, one texture, one draw call for every portrait in the
     game. The alternative is posing and lighting a 3D head per thread row on
     a phone. `VISION.md` §3.9 says 2D is cheaper, sharper and more
     characterful, and a message thread is the exact place that stops being
     an argument and becomes obvious.
     _medium_ — new `apps/client/public/assets/faces/`, `ui/Avatar.tsx`
     _Pillar 3.9 — moves 2 (light), 3 (height), 7 (reads sideways)._

384. **A receipt is a 2D object you keep, not a row in a table.** ★
     `TrailScreen.tsx` is a genuinely good ledger and a ledger is not a
     receipt. Draw one: a paper slip with a torn top edge, the handle, the
     note, the amount, the time, and the Coin left after — shown once when
     the send lands and then **kept in the thread**, so scrolling back
     through a friendship scrolls back through what you paid each other for.
     It is flat art, it is the same atlas discipline as 383, and it is the
     thing a player screenshots.
     _medium_ — new `apps/client/src/screens/phone/Receipt.tsx`, `screens/TrailScreen.tsx`
     _Pillars 3.3 and 3.9 — moves 5 (consequence), 6 (feedback), 7 (reads sideways)._

385. **The phone is where the other side of a transfer becomes visible, and
     the transfer is already built.** ★
     `VISION.md` §3.3 asks that every transaction have two sides you can see.
     `transfer` in `packages/sim/src/economy/wallet.ts` already debits one
     wallet and credits the other with a note and a counterparty, and nothing
     in the game ever shows the receiving end. _"paid you 40 for the pizza"_
     arriving in their thread, with their portrait, with the purse ticking up
     while you watch it, is the single highest-value thing the phone does —
     and it is a view over state the server already holds.
     _medium_ — `apps/client/src/screens/phone/`, `state/jar.ts`
     _Pillar 3.3 — moves 5 (consequence), 6 (feedback)._

386. **Send belongs inside the thread; the typed handle stays for strangers.**
     ★
     `screens/SendScreen.tsx` is 361 lines that begin by asking a player to
     type a handle belonging to somebody they are already looking at. In a
     thread the recipient is known, so the flow is amount, note, confirm —
     three fields down to two — with `SEND_GUARD` and the did-you-mean check
     untouched, because those exist for mistyped strangers and a thread has
     no mistyped strangers in it. Keep the full typed path on its own screen
     for somebody you have never messaged.
     _medium_ — `apps/client/src/screens/SendScreen.tsx`, `screens/phone/`
     _Pillar 3.3 — moves 4 (verbs), 7 (reads sideways)._

387. **Write the money rule into the phone's protocol before a line of it
     exists.** ★
     `VISION.md` §5: a price is resolved server-side and never travels on a
     client message. Concretely, for whoever builds this: a client may send
     `{ threadId, kind: 'send', amountMinor, note }` — an amount **of the
     sender's own money**, which the server re-reviews with `reviewSend`
     against its own copy of the wallet and its own clock — and for anything
     with a _price_, such as a shift offer's pay or a gift, it sends an **id
     only** and the server reads the number out of content, exactly as
     `rooms/social.ts` already does with `GIFTS`. Every message type gets a
     zod schema in `packages/shared`. Getting this written down now is
     cheaper than unpicking it later.
     _small_ — `packages/shared/src/`, `apps/server/src/rooms/social.ts`
     _Pillar 3.3 — moves 5 (consequence)._

388. **Coming back should be a conversation you scroll, never a "while you
     were away" card.** ★
     The messages that arrived while the player was gone belong in their own
     threads, at their own real timestamps, with the phone opening on the
     most recent — so returning to the game is reading what happened rather
     than being briefed on it. A digest card is the admin version of the same
     data and it throws away the one thing that made it feel like a life: who
     said it, and when.
     _medium_ — `apps/client/src/screens/phone/`, `state/dayRecap.ts`
     _Pillars 3.4 and 3.8 — moves 5 (consequence), 7 (reads sideways)._

389. **Doing nothing is pleasant only if the phone is pleasant, and the phone
     is what a player will open for no reason.** ★
     `VISION.md` §3.8 says a life sim where idling is boring has failed, and
     the sofa is where idling happens. So the phone earns an hour of polish
     the rest of the interface does not: a thread list that scrolls with
     weight and settles, portraits that blink on a slow random beat, the last
     line of an opened thread fading up rather than appearing, a soft paper
     sound on open and a lighter one on close. It is the most-opened surface
     in the product and it should feel like the nicest one.
     _medium_ — `apps/client/src/screens/phone/`, `audio/sounds.ts`
     _Pillars 3.8 and 3.10 — moves 6 (feedback), 7 (reads sideways)._

---

# Batch 18 — money with two sides (390–402)

Written 2026-12-08, late. Thirteen entries on **pillar 3.3**, same format.

**What is already there, so nobody rebuilds it.** `apps/client/src/state/jar
.ts` holds a ledger, a savings pot, goals and _requests_, and says in its own
header that it owns no arithmetic — every movement goes through
`packages/sim/src/economy`. `TrailScreen.tsx` groups, totals and searches it.
`reviewSend` and `transfer` do username transfers with caps and refusals.
`apps/server/src/rooms/social.ts` resolves every gift price from the server's
own copy of `GIFTS`. And `game/store.ts` carries a **second** balance:
`household.balance`, which is what rent comes out of.

That second balance is where this batch starts, because it is the thing a
player cannot currently understand at all.

390. **There are two balances in ROOMATE and the game has never told anyone
     which is which.** ★
     `household.balance` is the flat's money and rent comes out of it;
     `profile.coinsMinor` is yours and travels with you. A chore pays one, a
     shop takes the other, and nothing on screen distinguishes them, so the
     most important fact in the economy is invisible. Name them in the
     fiction and the confusion evaporates: the **house jar**, which lives on
     a kitchen shelf and pays the Landlord, and **your purse**, which is
     yours. Two lines of copy and one decision.
     _small_ — `packages/content/src/copy.ts`, `apps/client/src/game/store.ts`
     _Pillar 3.3 — moves 5 (consequence), 7 (reads sideways)._

391. **Make the house jar a prop on the kitchen shelf that visibly fills and
     empties.** ★
     Once it is named (390) it should be a thing in the room: a jar at
     `MOUNT.shelf`, with a fill level you can read across the kitchen, a verb
     to pay into it, and a glance that tells you the flat is short two days
     before rent day. That is one prop moving four of the seven tests at
     once, and it turns rent from a number on a card into an object in the
     room that somebody is not filling.
     _medium_ — `packages/content/src/apartment/flat-3b.ts`, `scene/props/kinds/kitchen.ts`
     _Pillars 3.3 and 3.1 — moves 3 (height), 4 (verbs), 5 (consequence), 6 (feedback)._

392. **A request is an ask with no face on it.** The `requests` array in
     `jar.ts` and the 221 lines of `AskScreen.tsx` are a working ask-for-money
     flow that reads like a form. In the phone it is a message from a person
     with a portrait and two replies — pay it, or not now — and refusing is
     remembered, because `state/household.ts` already derives a bond from how
     people have behaved. Same data, same server rules, a relationship
     instead of a field.
     _medium_ — `apps/client/src/screens/AskScreen.tsx`, `screens/phone/`, `state/household.ts`
     _Pillars 3.3 and 3.4 — moves 4 (verbs), 5 (consequence)._

393. **Nothing in ROOMATE can be owed, and a shared flat is mostly owing.** ★
     An IOU is a line in a thread that does not go away: _you owe 120 for the
     gas_. It shows on the Jar as an outstanding line without ever pushing a
     balance negative, it is settled by a normal transfer, and the amount is
     read from the server's copy of the bill by its id — never from a client
     message, per `VISION.md` §5. It is the cheapest social pressure in the
     game and it is what makes a flatmate's good or bad behaviour into
     something with a number on it.
     _medium_ — `packages/sim/src/economy/`, `packages/shared/src/`
     _Pillar 3.3 — moves 5 (consequence)._

394. **Earning by favour: do the chore somebody else owed, and they pay you
     for it.** ★
     `choresDone` is already tracked per roommate and `PURSE.choreWage`
     already pays for a chore. Give a chore an owner for the day, and doing
     somebody else's generates a request against _them_, which they settle
     out of their own purse when their routine next gives them a moment. It
     is the first money in the game that comes from another character rather
     than from the system, and it is the mechanic the game's own premise asks
     for.
     _medium_ — `packages/sim/src/`, `packages/content/src/economy.ts`
     _Pillars 3.3 and 3.6 — moves 5 (consequence)._

395. **You cannot sell anything you own.** ★
     `InventoryScreen.tsx` and `StashScreen.tsx` hold items and the market
     stalls have counters with keepers behind them
     (`world/venue/VenueCounters.tsx`). `VISION.md` §3.3 lists a sale as one
     of the four ways to earn and it is the only one missing. The server
     reads the buy-back price out of content by **item id** and the client
     sends the id alone — the same shape `rooms/social.ts` already uses for
     gifts — so it inherits the money rule for free.
     _medium_ — `apps/client/src/world/venue/useCounter.ts`, `packages/content/src/catalogue/`
     _Pillar 3.3 — moves 4 (verbs), 5 (consequence)._

396. **Prices should move with the place and the hour, and the pattern for it
     is already written.** ★
     `packages/content/src/transit/fares.ts` has `FareBand` — a label, a
     window of the day and a `factorBp` in basis points so the arithmetic
     stays whole-number, resolved server-side from the sim clock. Apply the
     identical shape to the grocer and the stalls: cheaper at closing,
     dearer at the corner shop after midnight. A player who learns to shop at
     the right hour has learned something about the city, and it costs one
     table and no new machinery.
     _medium_ — `packages/content/src/city/grocer.ts`, `content/city/market.ts`
     _Pillars 3.3 and 3.1 — moves 5 (consequence)._

397. **Rent has two sides too, and the Landlord is the other one.** When the
     house jar pays, the receipt from entry 384 lands in the Landlord's
     thread and his line changes with how it went — early, on the day, or
     late with the fee. `ECONOMY` already holds the amount, the seven-day
     cycle and the late fee, and `copy.ts` already has his three lines. This
     is the week's spine arriving somewhere a player will actually read it.
     _small_ — `packages/content/src/copy.ts`, `apps/client/src/screens/phone/`
     _Pillars 3.3 and 3.4 — moves 5 (consequence), 6 (feedback)._

398. **A balance should be readable without opening anything, and should tick
     when it changes.** `hud/CoinPill.tsx` and `ui/useCountUp.ts` are both
     built and `screens/transit/JarDrop.tsx` proves the count-down works. Put
     the purse in the top rail at all times, show the house jar's level
     _only_ while you are in the flat, and let both tick rather than jump.
     `docs/FEEL.md` §8 is one component away from being true everywhere
     instead of true in one screen.
     _small_ — `apps/client/src/hud/CoinPill.tsx`, `hud/Hud.tsx`
     _Pillar 3.3 — moves 6 (feedback), 7 (reads sideways)._

399. **"Nothing is bought with real money" should be a guard, not a
     promise.** ★
     We already fail the build on a banned game name and on a currency glyph.
     The same test file can fail on the vocabulary of a store — checkout, in
     app purchase, premium, subscription, bundle, gems — and on any amount
     formatted with a decimal point, since the Coin is an integer. It is
     twenty lines, it protects a rule `VISION.md` §5 says never bends, and it
     is the kind of thing that is easy now and impossible after a marketing
     page exists.
     _small_ — `tools/guards/naming.test.ts` or a sibling guard
     _Pillar 3.3 — moves nothing visual, protects the rule._

400. **Put a face on every ledger row.** `TrailScreen` rows are text, and
     once the portrait atlas from entry 383 exists each row can carry the
     counterparty's face at 32 pixels for no extra draw call. Reading your
     money stops being an audit and becomes reading your week: four rows with
     the same face is a friendship, and one with the Landlord's is rent.
     _small_ — `apps/client/src/screens/TrailScreen.tsx`, `ui/Avatar.tsx`
     _Pillars 3.3 and 3.9 — moves 7 (reads sideways)._

401. **A goal should end with an object in the room, not a full bar.** ★
     `jar.ts` already holds goals and a savings pot. Today a completed goal
     is a progress bar reaching the end. Make a goal name a _thing_ — a rug,
     a coat, a lamp — show its 2D art while you save for it, and when it
     completes have the thing actually arrive and be placeable in the flat.
     That is money turning into the room you live in, which is the entire
     argument of pillar 3.3, and `placeables.ts` already exists.
     _medium_ — `apps/client/src/state/jar.ts`, `packages/content/src/placeables.ts`
     _Pillars 3.3 and 3.9 — moves 3 (height), 5 (consequence)._

402. **The safety lines are good writing sitting in a settings page.**
     `copy.ts` already carries _"Check every letter of a handle. One is a
     trap."_ and _"Nobody here will ever ask for your handle to pay you."_ in
     `den.safety.*`, where a player will never read them. Said once, early,
     by a character in a thread — the Landlord being unpleasant about it, or
     a regular being kind — they are remembered, and they are the one piece
     of safety copy in the game that has to land.
     _small_ — `packages/content/src/copy.ts`, `apps/client/src/screens/phone/`
     _Pillars 3.3 and 3.4 — moves 5 (consequence)._

---

# Batch 19 — play, surprise, and the sound row (403–415)

Written 2026-12-08, late. Thirteen entries on the two rows of the scorecard
that read "not started": **pillar 3.8** (nothing as a valid choice),
**pillar 3.10** (it sounds like something), and `docs/STUDY.md` F.

**The finding this batch opens with.** `apps/client/src/hud/Hud.tsx` builds
the radial action menu, and three of its five actions are the same function:
`prank` calls `game.emote('alert')`, `chat` calls `game.emote('heart')` and
`invite` calls `game.emote('question')`. The game's own one-line pitch is
_"rent, chores, pranks and each other"_. The prank verb is a button that
plays a speech mark. `CLAUDE.md` §6 forbids filler on a screen a player can
see, and this is filler with an icon on it.

403. **Three of the five main actions are an emote with a different icon.** ★
     Cook and Chores do real work — `nearestWith(['cook','brew','eat','raid'])`
     and `nearestWith(['wash','tidy','fold','dry'])`. Prank, Chat and Invite
     are `game.emote(...)`. Two of them have real screens that exist and are
     unrouted (entries 179, 181), so Chat and Invite are a wiring job. Prank
     has nothing behind it at all. Either it gets the three pranks in 404 or
     it comes off the wheel until it does — a verb that lies is worse than
     four verbs.
     _small_ — `apps/client/src/hud/Hud.tsx`, `ui/gallery/Gallery.tsx`
     _Pillars 3.8 and 3.4 — moves 4 (verbs), 5 (consequence), 6 (feedback)._

404. **Three pranks, named, each one prop and one flag.** ★
     **Salt in the sugar**: the next flatmate who brews reacts, their mood
     drops for the morning, and they say so in the flat thread. **Slippers
     moved**: the owner spends ninety seconds hunting, visibly, because the
     AI's object claim fails and it re-decides — which is comedy the
     simulation generates for free. **The washer unplugged mid-cycle**: the
     laundry chore resets and somebody has to do it twice. All three ride
     systems that exist: two-state props (357), `reservations.ts`, the chore
     counts, and the phone.
     _medium_ — `packages/sim/src/`, `packages/content/src/apartment/flat-3b.ts`, `screens/phone/`
     _Pillars 3.8 and 3.6 — moves 4 (verbs), 5 (consequence)._

405. **A prank is only content if the victim finds out.** ★
     Write the rule before the first one ships: every prank produces three
     things — a reaction in the world, a message from the victim, and a move
     in the bond `state/household.ts` already derives — and costs no Coin,
     ever, so it never becomes a purchase. Without the reaction a prank is a
     no-op with a sound. With it, it is the thing a player sends to a friend,
     which is the bar `docs/VISION.md` sets in its second paragraph.
     _small_ — `docs/DECISIONS.md`, `packages/content/src/social/`
     _Pillars 3.8 and 3.7 — moves 5 (consequence), 6 (feedback)._

406. **Weather is fully simulated and completely invisible.** ★
     `packages/sim/src/ai/crowd/weather.ts` picks a day's weather from the
     seed, and `WEATHERS` in `content/city/crowd.ts` already scales the sky,
     the sun and _how many people come out_ — so a rainy day genuinely has a
     thinner street and a greyer light, and no player could tell you why.
     Four cheap pieces finish it: umbrellas as one of the carried shapes from
     entry 370, a rain bed on the ambience bus, a wet sheen on the road
     material (one roughness value), and puddles reusing the lamp pool decal
     from `world/life/Lamps.tsx`. The expensive half is done.
     _medium_ — `apps/client/src/world/districtMaterials.ts`, `world/life/`, `audio/sounds.ts`
     _Pillars 3.1 and 3.10 — moves 1 (density), 2 (light), 6 (feedback)._

407. **Indoors, the only weather that matters is rain on the balcony glass.**
     The flat has two windows and a balcony with a drying rack on it. On a
     wet day: rain on the pane, the rack moved inside, the washing taking
     longer to dry, and somebody saying something about it. One prop
     relocation and one line, off a flag the simulation already sets — and it
     is the kind of detail that makes an interior feel connected to a world
     rather than sealed from it.
     _small_ — `packages/content/src/apartment/flat-3b.ts`, `packages/sim/src/`
     _Pillars 3.1 and 3.8 — moves 5 (consequence), 6 (feedback)._

408. **Doing nothing needs something to be doing nothing _at_.** ★
     `VISION.md` §3.8, made concrete: sit on the sofa and the camera eases to
     a slower, closer framing over three seconds; the room tone comes
     forward; the HUD fades to the clock alone after ten seconds of no input;
     and the television is on. Four changes, none of them new systems — the
     camera ladder, the audio bus, the HUD flags and the TV prop all exist —
     and together they are the difference between a sandbox you stand in and
     a place you can sit in.
     _medium_ — `apps/client/src/scene/cameraLadder.ts`, `hud/HudFlags.tsx`, `audio/bus.ts`
     _Pillar 3.8 — moves 2 (light), 6 (feedback), 7 (reads sideways)._

409. **The television is the cheapest 2D surface in the game and it has never
     been switched on.** ★
     Entry 28 said it; pillar 3.9 says how. Six flat cards on one small
     atlas — a cookery show, a news desk, a shopping channel, static — eight
     seconds each, swapped on a timer, with the light pool from entry 356
     taking its colour from the current card so the room changes when the
     channel does. A verb to change it. Flat art, one texture, one quad, and
     the living room gains the only moving thing in it.
     _small_ — `apps/client/src/scene/props/kinds/living.ts`, `public/assets/`
     _Pillars 3.9 and 3.8 — moves 2 (light), 4 (verbs), 6 (feedback)._

410. **The balcony should be the place you go to do nothing, and be rewarded
     slightly for it.** It already exists, it already has its own room tone
     and its own warmth, and nothing is out there. A chair, the city louder
     than indoors, a view that changes with the hour and the weather, and a
     need that recovers slowly while you sit — slower than sleep, pleasanter
     than a menu. It is the one place in the flat that can show the city the
     player lives in, which is most of what `VISION.md` §2 promises.
     _medium_ — `packages/content/src/apartment/flat-3b.ts`, `scene/lighting/Backdrop.tsx`
     _Pillars 3.8 and 3.1 — moves 1 (density), 4 (verbs), 5 (consequence)._

411. **A secret needs a way to be told, or only one player ever has it.** The
     three secrets in entry 360 are deliberately unpointed-at, and that is
     right until they are found. After that a player wants to show somebody:
     a line that appears in the Den book once, and only once found, is
     enough — a record of what _you_ turned up, which is also the thing that
     makes a second player want to go looking. Nothing in any menu before the
     fact.
     _small_ — `packages/content/src/profile/den.ts`, `packages/sim/src/`
     _Pillars 3.8 and 3.6 — moves 5 (consequence)._

412. **Reaction pairs need one table and one system, or they will be
     scattered across six files.** ★
     Entry 361 proposes four pairs of objects that react to each other. The
     way that becomes forty rather than four is a tuning table in
     `packages/content` — trigger prop, trigger state, affected prop, effect,
     sound — read by a single rule in the sim, so adding a pair is a row and
     never a code path. It is the same discipline that made the prop registry
     and the fare bands work, applied to the one row of the scorecard with
     nothing in it.
     _medium_ — `packages/content/src/`, `packages/sim/src/`
     _Pillars 3.8 and 3.10 — moves 5 (consequence), 6 (feedback)._

413. **The street should be audibly louder at the evening peak than at four
     in the morning, and the number for it already exists.** ★
     `CROWD_DENSITY_BY_HOUR` runs 0.03 at four in the morning to 0.9 at
     midday and the ambience bus takes a gain. Multiply one by the other.
     That is the whole change, and pillar 3.10 names it specifically: _"a
     street at rush hour that is louder than at four in the morning"_. It
     also makes the night feel like night with the screen off, which is the
     cheapest atmosphere in the project.
     _small_ — `apps/client/src/audio/bus.ts`, `content/city/crowd.ts`
     _Pillar 3.10 — moves 6 (feedback)._

414. **Four emote marks is not a language.** `EMOTE_COPY` holds alert,
     question, heart and zzz, and they are currently doing the work of three
     separate verbs (403). A life sim needs about eight: yes, no, thanks,
     sorry, laugh, eyeroll, come here, money. Drawn as **2D cards** on the
     same atlas as the portraits rather than as poses — sharper on a phone,
     readable at street distance, and they double as the quick replies in the
     phone's threads, so one set of eight drawings serves three surfaces.
     _medium_ — `packages/content/src/emotes.ts`, `apps/client/src/hud/SpeechLayer.tsx`
     _Pillars 3.9 and 3.4 — moves 6 (feedback), 7 (reads sideways)._

415. **A sound page a human can run in thirty seconds.** Entry 219 asked for
     a CI check that sound plays; this is the other half and it is the one
     that actually gets the row filled. A dev route listing every id in
     `SOUNDS` with a play button, its channel and its volume, so the question
     "has this got a sound yet" is answered by ear in half a minute rather
     than by reading a table. The gallery at `?kit` already proves the
     pattern for components.
     _small_ — `apps/client/src/ui/gallery/`, `audio/sounds.ts`
     _Pillar 3.10 — moves 6 (feedback)._

---

# Batch 20 — buildings floor by floor (416–428)

Written 2026-12-08, late. Thirteen entries on **pillar 3.2**. I read the
layer below first, as instructed, and it changed the batch: the place model
is one of the strongest things in this codebase and the pillar's framing
undersells it.

416. **Correction to the pillar's own framing: street, door, landing and flat
     are already places, not loading steps.** ★
     `packages/world/src/portal.ts` states the rule in its header — _"the
     destination decides where you land, never the portal"_ — and refines it
     with counterparts, so you step out of the lift **at the lift doors**
     facing into the room, and only a place with no way back uses its own
     `arrival`. `placeStore.ts` makes a crossing two beats with the
     destination **already mounted behind the overlay**, not a fade to black.
     `PortalKind` is `door | stair | lift | street` and the building declares
     seven doors, seven lifts, five stairs and four streets. Three landings
     are real 16-by-6-metre interiors with their own walls, props and clutter.
     So the cheap half of pillar 3.2 is **built**. What is missing is
     vertical space, three of the six floors, and anything to look at during
     a crossing — not the place model. Every entry below assumes that.
     _Pillar 3.2 — the correction itself moves nothing; it saves a rebuild._

417. **The lift serves six levels and three of them are honestly shut, so a
     six-storey block has three floors.** ★
     `content/building/lift.ts`: levels 5, 3 and 0 carry a place; 4, 2 and 1
     are `place: null` with a stated reason, and the file says plainly they
     are not placeholders. That is the right call by `docs/FEEL.md` §10 and
     it is also the ceiling on the building. The cheapest honest growth is
     **one** floor that is not another residential landing — the first as a
     shared utility floor: bike store, meters, a laundry with two machines
     and somebody else's washing in one of them. A new _kind_ of shared
     place, so the building gains variety rather than a fourth corridor.
     _medium_ — `packages/content/src/building/lift.ts`, `building/number-14.ts`
     _Pillar 3.2 — moves 1 (density), 4 (verbs), 5 (consequence)._

418. **Every landing is the same core and the floors should disagree.** ★
     `number-14.ts` builds all three from one `landing()` function — stair
     west, lift north, 16 by 6 — and differentiates them only by what sits on
     the rest of the north wall. That is how a building works and it is also
     why the three read as one room three times. Four parameters on that same
     function fix it without new geometry: a light state (one dead bulb on the
     fifth, so it is dimmer and colder), a wear level (the ground floor
     scuffed, the fifth clean), a sound (the drying landing hums), and one
     object at an unusual height per floor. Reference `16`'s whole lesson is
     that a block reads as a building because its floors disagree.
     _small_ — `packages/content/src/building/number-14.ts`
     _Pillar 3.2 — moves 2 (light), 3 (height), 6 (feedback)._

419. **The stair is a portal everywhere, and should be a flight you climb
     exactly once.** The five `stair` portals each hold for an honest
     duration, which is correct for the fiftieth time you use them and wrong
     for the first. Make one flight — ground to first, at the entrance —
     actual walkable steps with the camera following up them, and leave every
     other stair a portal. One climbable flight in the whole game is enough
     to teach a player that the floors are stacked in space, and it is the
     cheapest possible version of `docs/VISION.md` §3.2.
     _medium_ — `apps/client/src/world/building/`, `packages/content/src/building/number-14.ts`
     _Pillar 3.2 — moves 3 (height), 5 (consequence), 7 (reads sideways)._

420. **The double-height lobby, with the numbers this time.** ★
     Deeper than entry 358, now that I have read the walls. The ground
     landing is 16 by 6 with `landing-north` and `landing-west` at full
     height and `landing-south` and `landing-east` low, cut to a lip for the
     fixed south-east camera — which is exactly the right arrangement for a
     double-height room. Raise the north and west walls alone to **5.2 m**
     (two of our 2.6 storeys), and add a mezzanine strip over the stair core
     from z 0 to 2.4, west of `CORE_X = 4.4`, with a rail along its edge.
     That is the balcony over a lobby of references `33` and `36` with no new
     wall kind. The one real piece of work is `scene/lighting/Cutaway.tsx`:
     it must cut the **lower storey only**, or the whole thing vanishes.
     _medium_ — `apps/client/src/scene/lighting/Cutaway.tsx`, `content/building/number-14.ts`
     _Pillar 3.2 — moves 1 (density), 2 (light), 3 (height), 7 (reads sideways)._

421. **The atrium belongs to the market, not to the flat.** ★
     `docs/refs/concepts/04-mall-cutaway-many-floors.jpg` is called the
     strongest tile in that folder and it is not a residential building: four
     floors, escalators crossing a void, shopfronts on every level, planting
     hung down the middle. The market hall is already a place with a `venue`
     and a widened lot. Two floors, one pair of escalators, an 8-by-8 void,
     three shopfronts on the upper level and planting hanging into the
     middle gives the entire idea at a quarter of the scale — and the crowd,
     the queue stations and the instanced kit all already work there.
     _large_ — `apps/client/src/world/`, `packages/content/src/city/market.ts`
     _Pillars 3.2 and 3.1 — moves 1 (density), 3 (height), 4 (verbs)._

422. **A shop with no inside, with the mechanism named.** Entry 104 said a
     shop needs an interior or no door; here is how cheaply it is true. A
     `SeedPlace` already carries `venue: { kind, ref }`, and `INTERIORS` plus
     `interiorAt` already turn a place into a walkable interior — the same
     machinery the three landings use. A shop is therefore an 8-by-6
     `InteriorDef`: a counter with the keeper behind it, three shelf runs,
     one queue station from entry 347, a door portal back to the pavement.
     Four of those and the market block has insides.
     _medium_ — `packages/content/src/city/venues.ts`, `content/apartment/types.ts`
     _Pillars 3.2 and 3.1 — moves 1 (density), 4 (verbs)._

423. **The block view should call the lift, not just describe the
     building.** ★
     `world/building/BlockView.tsx` is assembled from the lift's own plate,
     the landings' interiors and the neighbour data — so **every floor drawn
     in it already knows its place id**, and the lift car and its panel are
     both built. Tapping a floor the lift serves should send the car there
     and cross you. That turns the cutaway from a diagram into the
     building's navigation, which is also the honest answer to why it exists.
     _small_ — `apps/client/src/world/building/BlockView.tsx`, `building/LiftPanel.tsx`
     _Pillar 3.2 — moves 4 (verbs), 7 (reads sideways)._

424. **Flat 3B's real contents are massed into the block view and every
     other home is empty.** ★
     That asymmetry is the one thing stopping the cutaway from doing what
     reference `16` does. Three homes, three silhouettes, nine props of
     placement data: 3A with an upright piano against the party wall, 3C with
     a bath under the window because the Night Nurse keeps odd hours, 5C
     almost bare with one mattress and a lamp. No new art — existing prop
     kinds, massed the way 3B already is — and the block stops being one
     furnished flat in a diagram of empty boxes.
     _small_ — `packages/content/src/building/block.ts`, `building/neighbours.ts`
     _Pillars 3.2 and 3.6 — moves 1 (density), 3 (height), 5 (consequence)._

425. **The pigeonholes are the best unused prop in the game.** ★
     The ground floor already has a pinboard, a postbox, papers and somebody's
     bin bags. Put the player's post in them: a rent demand before rent day,
     a letter from a regular, a parcel when a shop order lands (entry 122).
     Each one a **2D item** you pick up and can read (pillar 3.9), which also
     gives the ground floor a reason to be a place you stop in rather than a
     room you cross. It is the cheapest recurring errand in the building and
     it uses the week the economy already has.
     _medium_ — `packages/content/src/building/number-14.ts`, `screens/phone/`, `state/things.ts`
     _Pillars 3.2 and 3.9 — moves 4 (verbs), 5 (consequence)._

426. **A landing should tell you who is in, and the answer is already
     computed.** `content/building/neighbours.ts` decides whether 3A, 3C and
     5C are in from the hour on the sim clock, and the block view and the
     door-knock already agree with each other about it. Spend it three ways
     on the landing itself: a warm line of light under the door when they are
     in, a muffled sound through it, and the mat bare of shoes when they are
     out. Three states off one existing boolean, and the corridor stops being
     a corridor of identical doors.
     _small_ — `apps/client/src/world/building/`, `content/building/neighbours.ts`
     _Pillars 3.2 and 3.6 — moves 2 (light), 6 (feedback)._

427. **The crossing overlay is the right idea with nothing to look at.** ★
     `world/place/PlaceTransition.tsx` is well judged — it holds for the
     portal's own honest time, says nothing at all for a door, and names the
     floor for a lift, which its header calls the only number worth reading
     on a wait. What it shows is a panel. `world/transit/KerbCar.tsx` already
     proves that a tiny canvas with eleven boxes in it is enough: put the
     **lift car** on screen for a lift crossing with the floors passing, the
     **flight** for a stair, and keep the wipe for a door. The wait is
     already honest; this makes it watched.
     _medium_ — `apps/client/src/world/place/PlaceTransition.tsx`, `world/building/`
     _Pillar 3.2 — moves 6 (feedback), 7 (reads sideways)._

428. **One building finished beats four districts started.** ★
     Taking 417 to 427 together, Number 14 becomes: six served floors
     including one that is not a landing, a double-height lobby with a
     balcony over it, one flight you climb, post in the pigeonholes,
     neighbours you can tell are in from the corridor, a cutaway that calls
     the lift, and every home in it furnished differently. That is a vertical
     slice which passes **all seven tests** and which a player walks through
     twice a day. It is also the answer to "level ten" that costs least,
     because the place model, the lift, the cutaway and the neighbour
     routines are all already written and tested.
     _huge, as a gate_ — `apps/client/src/world/building/`, `packages/content/src/building/`
     _Pillar 3.2 — moves all seven._

---

# Batch 21 — regulars the game remembers (429–441)

Written 2026-12-08, late. Thirteen entries on **pillar 3.6**. The coordinator
suspected more of this was built than it looks. It is considerably more.

429. **The biggest finding in this batch: a citizen is already a permanent
     identity, and nothing in the game admits it.** ★
     `packages/sim/src/ai/crowd/citizens.ts`, in its own header: _"A citizen
     is an identity, not a simulation: a role, a personality, a look and five
     places they have reason to be. All of it is a pure function of the
     district's seed and the citizen's index … a person walking in from the
     far tier is not created when they come near, **they were always this
     person**."_ The personality comes from the same `PERSONALITIES` table the
     player picks from. So pillar 3.6's central claim — the same face twice is
     the same person — is **already true in the simulation** and completely
     invisible, because no citizen has a name, a nameplate, or any record of
     ever having been met. Regulars are a surfacing job, not a systems job.
     Everything below is sized on that basis.
     _Pillar 3.6 — the finding moves nothing; it changes the price of the pillar._

430. **Sharpening my own 339 and 370: `CROWD_KINDS` already carries the whole
     townsfolk schema and exactly one row.** ★
     `content/city/crowd.ts` line 404: one entry, `raccoon`, with `weight`,
     `head`, `mask`, `tail`, `headScale` and `heightScale` already on it. A
     non-raccoon neighbour is therefore **a row** — `mask: false`, `tail:
false`, a different `head` and a `heightScale` of 0.94 — plus one head
     mesh. Which also means the silhouette variety I asked for in 370 comes
     free with the kinds rather than needing a separate instance scale: three
     rows give three heights. I had both of those at _medium_; the first two
     kinds are _small_.
     _small_ — `packages/content/src/city/crowd.ts`, `apps/client/src/world/life/Crowd.tsx`
     _Pillars 3.6 and 3.1 — moves 1 (density), 3 (height), 7 (reads sideways)._

431. **Give eight citizens a name and nothing else, and the street changes.**
     ★
     Deeper than entry 367 now that the identity is known to be permanent:
     the work is a `name` on the identity for eight chosen indices, a
     nameplate when one is inside greeting range, and the `greet.ts` verb
     that already exists. No scheduling, no new state, no save format change
     — the indices are stable because the seed is. Three days later a player
     knows eight people by sight, which is the whole pillar.
     _small_ — `packages/sim/src/ai/crowd/citizens.ts`, `packages/content/src/city/crowd.ts`
     _Pillar 3.6 — moves 4 (verbs), 5 (consequence)._

432. **Meeting somebody should be recorded, and the record's shape is already
     written and says so.** ★
     `packages/content/src/relationships.ts` has five bands — cold, wary,
     civil, warm, thick, _"everybody starts civil and earns the rest"_ — a
     `FolkKind` of `roommate | neighbour`, and a header stating that a new
     kind joins **by adding entries, not by rewriting this file**. So add
     `'regular'`. The bond is scored from counts, so a regular's counts are
     the obvious three: times greeted, times served at their counter, favours
     done either way.
     _small_ — `packages/content/src/relationships.ts`, `apps/client/src/state/household.ts`
     _Pillar 3.6 — moves 5 (consequence)._

433. **Forgiveness is already a property of the system and only roommates
     get it.** `packages/sim/src/ai/memory.ts` holds a bounded grievance list
     — at most `AI.grievancesPerPerson` about one person, nothing older than
     `AI.grievanceDecayDays` counts — and its header makes the good argument
     that this makes forgiveness systemic rather than a feature. A regular
     who watched you do something ought to hold it for a few days and then
     let it go, on exactly that machinery. One `aboutId` that is a citizen
     index rather than a roommate id.
     _small_ — `packages/sim/src/ai/memory.ts`
     _Pillars 3.6 and 3.7 — moves 5 (consequence)._

434. **A regular has to be findable, or they are only a coincidence.** ★
     Every citizen already has five stops across the day, so a regular's
     routine should be made deliberately _stable_ — the same corner at the
     same hour, every day, weather permitting. The sweeper at seven on the
     near corner. That is what turns a face into an appointment a player can
     plan around, and planning around somebody is the point at which a city
     becomes a neighbourhood. It is a flag on the identity, not a new
     scheduler.
     _small_ — `packages/sim/src/ai/crowd/routine.ts`, `content/city/crowd.ts`
     _Pillar 3.6 — moves 5 (consequence)._

435. **Visiting is the pillar's own word and the only door we can knock on
     belongs to a neighbour.** ★
     Two regulars should live at an address the district generator already
     placed, with the knock, the hour-dependent answer and the "are they in"
     logic built for Number 14's landings this evening
     (`content/building/neighbours.ts`). Reusing that on two doors in the
     district is the difference between people who appear and people who live
     somewhere, and it is the cheapest content in this batch because the
     entire interaction exists.
     _medium_ — `packages/content/src/building/neighbours.ts`, `apps/client/src/world/`
     _Pillars 3.6 and 3.2 — moves 4 (verbs), 5 (consequence)._

436. **The greeting is a verb, and the first one should open a thread.** ★
     `greet.ts` is deliberately a button press rather than a proximity check,
     and its header explains at length why — it measured a player getting to
     7 cm from a roommate without qualifying under the old rule. That makes
     the first greeting an unmistakable, player-chosen moment, which is
     exactly the right trigger for a thread appearing in the phone from entry
     376 with one line in it. One message, and pillars 3.4 and 3.6 are joined.
     _small_ — `packages/sim/src/ai/greet.ts`, `apps/client/src/screens/phone/`
     _Pillars 3.6 and 3.4 — moves 5 (consequence), 6 (feedback)._

437. **The keeper is the most-met character in the game and has no name.** ★
     `content/city/keepers.ts` and `world/venue/KeeperFace.tsx` draw one
     person behind a counter who will serve a player forty times a week and
     never once recognise them. Three things, in order of cheapness: a name
     on the nameplate, a greeting that changes after the fifth visit, and a
     line when you buy the same thing twice running. That is a relationship
     built out of a counter a player already uses, and it needs the visit
     count only.
     _small_ — `packages/content/src/city/keepers.ts`, `apps/client/src/world/venue/`
     _Pillars 3.6 and 3.4 — moves 5 (consequence), 6 (feedback)._

438. **The bond bands are good writing with one place to appear.** Each of
     the five carries _"what this band feels like from the other side"_ in
     twelve words, and they are shown on the Friends screen. They should also
     set the nameplate under a name, the header of a thread, and **how a line
     is phrased** — a `wary` regular is curt, a `thick` one is familiar. One
     lookup, three surfaces, and the writing starts doing the work it was
     written for.
     _small_ — `packages/content/src/relationships.ts`, `ui/Nameplate.tsx`, `screens/phone/`
     _Pillars 3.6 and 3.7 — moves 5 (consequence), 7 (reads sideways)._

439. **Every citizen has a personality and no player can see it.** ★
     The identity carries one of the four `PERSONALITIES`, and the crowd pace
     already multiplies by role. Spend it on the body rather than on a label:
     a hustler walks at the hurry pace and overtakes, a nightowl is out at the
     hours nobody else is, a messy one leaves something behind near a bin,
     a chill one stops to look at things. Four behaviours over an attribute
     the simulation already assigns, and it is `docs/STUDY.md` B5 — a
     character who is _doing_ a thing rather than standing on an animation.
     _medium_ — `packages/sim/src/ai/crowd/`, `content/personalities.ts`
     _Pillars 3.6 and 3.7 — moves 4 (verbs), 6 (feedback)._

440. **A regular who likes you should do something you did not ask for.** ★
     One effect per band, from a table: at `warm` the stall holder puts
     something aside for you; at `thick` they tell you a shift is going
     before it is posted, or pay back a little more than they owe. The
     consequence test in `docs/VISION.md` §4 asks that doing a thing change
     something that persists — this is the version a player _notices_,
     because it arrives without being requested, in the phone, from somebody
     whose face they know.
     _medium_ — `packages/content/src/relationships.ts`, `screens/phone/`
     _Pillars 3.6 and 3.3 — moves 5 (consequence)._

441. **Count the people who know you, and make it the number the profile is
     about.** The Den shows a handle, a version and days played. In a life
     sim the stat worth having is _nine people know you_, derived from the
     bond table that already exists, with the nine faces from the portrait
     atlas under it. It is also a better thing to rank a week by than coins
     (entry 200), and it is read-only arithmetic over state we hold.
     _small_ — `packages/content/src/profile/den.ts`, `apps/client/src/screens/den/`
     _Pillars 3.6 and 3.9 — moves 5 (consequence), 7 (reads sideways)._

---

# Batch 22 — mood changing what an action means (442–454)

Written 2026-12-08, late. Thirteen entries on **pillar 3.7**, the pillar with
the least written about it anywhere in the repo. Reading the layer below
turned up the same pattern as the last two batches, and more sharply.

442. **Mood is built, it already drives roommate behaviour, and the player
     does not have one.** ★
     `packages/sim/src/ai/agents.ts` gives every agent `mood: { valence }`,
     seeded from `def.baselineMood`, drifting back to that baseline each hour
     by `AI.moodDriftPerHour`, and knocked down by `AI.grievanceMoodCost`
     when somebody holds something against them. `ai/decide.ts` has
     `moodMultiplier(goal, valence)` with the comment _"a flat mood weights
     comfort up and duty down, and the other way about"_, and it is summed
     into every decision the flatmates make. The **player** has five needs
     and no valence at all. So pillar 3.7 is half-built, on the half of the
     cast nobody is playing.
     _Pillar 3.7 — the finding re-prices the pillar from "unstarted" to "one field"._

443. **Give the player the same single number the roommates already have.** ★
     One field — valence — with the same drift, and a baseline taken from the
     personality the player picked in creation, which already carries a
     per-need drift and so is the natural source. Every entry below this one
     depends on it and nothing else does. It is the smallest change in this
     batch and the one that unlocks the pillar.
     _small_ — `packages/sim/src/ai/types.ts`, `packages/sim/src/needs/needs.ts`, `content/personalities.ts`
     _Pillar 3.7 — moves 5 (consequence)._

444. **A shift does not read the player's condition at all, so the pillar's
     own example sentence is false in code.** ★
     `packages/sim/src/work/shifts.ts` qualifies a shift on papers and level
     and resolves pay from the job's own data, correctly and server-side.
     Nothing anywhere asks whether the raccoon slept. The fix must not touch
     the pay — a player who earns less for being tired is punished twice, and
     the rate is a server-resolved number by standing ruling. Change the
     **beats** instead: at the low band fewer answers are available, the
     easy answer is pre-selected, the shift takes the same time and feels
     longer, and the line afterwards is different. Same money, different
     experience, rule intact.
     _medium_ — `packages/sim/src/work/shifts.ts`, `packages/content/src/work/`
     _Pillar 3.7 — moves 5 (consequence), 7 (reads sideways)._

445. **The body should read the mood before any interface does.** ★
     `docs/DECISIONS.md` records that `GESTURE_POSES` bends a handful of
     bones off whatever clip is playing, and that `bodyTiltDeg` and
     `bodyPose` are already written every frame. Three postures off one
     number — shoulder drop, head angle, stride length — give a tired raccoon
     a silhouette you can read across the room with **no new animation
     data and no draw call**, and they are the same mechanism the idle
     gestures already use.
     _small_ — `apps/client/src/scene/studio/gesturePose.ts`, `scene/CharacterRig.tsx`
     _Pillar 3.7 — moves 3 (height), 6 (feedback), 7 (reads sideways)._

446. **Mood belongs in the line that lands afterwards, which pillar 3.7 names
     outright.** Every outcome line in `packages/content` — shift done, chore
     finished, meal eaten, fare paid — gets a variant per mood band. Three
     bands is enough, so it is three times the copy on the lines that matter
     and no new machinery, and the phone from entry 376 is where it lands. It
     is also the cheapest characterisation in the game: the same event
     narrated two ways is the difference between a log and a voice.
     _medium_ — `packages/content/src/copy.ts`, `content/work/`, `screens/phone/`
     _Pillars 3.7 and 3.4 — moves 5 (consequence)._

447. **Three mood bands, named, because a number is not a feeling.** The
     needs system already bands its meters — `complainBelow: 25`,
     `criticalBelow: 10` — and the bond has five named bands each with a line
     describing how it feels from the other side. Mood wants the same: three
     names a player can be told, each with one line, so every entry in this
     batch keys off a band rather than a float and the writing has somewhere
     to live.
     _small_ — `packages/content/src/needs.ts` or a sibling
     _Pillar 3.7 — moves 5 (consequence)._

448. **Sanity is quietly doing mood's job and the two should be told
     apart.** ★
     `NEEDS` has a fifth meter, sanity, decaying at 1.8 an hour on its own
     and dragged down 3 an hour for **every** need in the critical band. That
     is an excellent model of long-run neglect and a poor model of a mood: it
     cannot rise because a conversation went well. Keep sanity as the
     week-long meter and let valence be the hours-long one, with sanity as
     one input to it. Without that division the two will be merged by the
     first person who implements either, and the game will lose the ability
     to have a bad morning on a good week.
     _medium_ — `packages/content/src/needs.ts`, `packages/sim/src/needs/needs.ts`
     _Pillar 3.7 — moves 5 (consequence)._

449. **The one place mood must change an outcome rather than a line: a
     refusal in character.** ★
     At the lowest band some verbs should decline — you cannot face the
     shift, you will not talk to him right now — with a reason said in the
     character's own voice and the walk-away always available. Entry 213 and
     `docs/FEEL.md` already require that every refusal answers, so the shape
     exists; what makes this pillar 3.7 rather than a lockout is that the
     refusal **names the state** and tells you what would lift it. A game
     that lets you do everything regardless of condition has no mood, only a
     meter.
     _medium_ — `packages/sim/src/interact/`, `packages/content/src/copy.ts`
     _Pillar 3.7 — moves 4 (verbs), 5 (consequence)._

450. **Mood must hand back its causes, and the illness code already proves
     how.** ★
     `packages/sim/src/life/risk.ts` opens with the founder's rule — nothing
     may happen without warning and without a way to act — and so computes
     illness as a weighted sum of four things already on the player's screen,
     _returning every cause it counted so the screen can name them_. Mood
     should be built to the same contract: a valence plus the list of what
     moved it. Copy that file's shape rather than inventing one, and a player
     is never told how they feel without being told why.
     _small_ — `packages/sim/src/life/risk.ts` as the pattern
     _Pillar 3.7 — moves 5 (consequence)._

451. **A roommate's mood is simulated every hour and never shown.** The
     Roommates panel carries needs and standing; the valence that is actually
     driving their choices is invisible. Put it on the face — three
     expressions is enough, entry 151 — and phrase their lines through the
     bond band from entry 438. Then a player can tell whether now is a good
     moment to ask for rent money, which is a social skill a flat share
     should teach and a thing no interface currently supports.
     _small_ — `apps/client/src/hud/RoommatePanel.tsx`, `ui/Nameplate.tsx`
     _Pillars 3.7 and 3.6 — moves 6 (feedback), 7 (reads sideways)._

452. **`AI.grievanceMoodCost` is the best hook in the simulation and nothing
     watches it fire.** When a flatmate takes something personally their mood
     drops by a tuned amount, right now, deterministically. That instant is
     the single most showable thing in the whole relationship model: a look
     up, a line over the head, the face changing in the panel. One event
     already happening, three surfaces, no new state.
     _small_ — `packages/sim/src/ai/agents.ts`, `apps/client/src/hud/SpeechLayer.tsx`
     _Pillars 3.7 and 3.6 — moves 5 (consequence), 6 (feedback)._

453. **Doing something while you feel terrible should pay more in mood, not
     less.** ★
     If every verb is worse at the low band, the loop punishes the state and
     a player's best move is to wait it out — which is the opposite of a life
     sim. So give exactly one reward: an action taken at the lowest band
     lifts mood by, say, double. Getting yourself out of a bad morning
     becomes a real strategy with a real payoff, and it is one multiplier in
     a tuning file.
     _small_ — `packages/content/src/needs.ts`, `packages/sim/src/needs/needs.ts`
     _Pillar 3.7 — moves 5 (consequence)._

454. **Write the mood page before anyone implements it.** ★
     This pillar has one paragraph in `VISION.md` and nothing else, and it
     touches the sim, the rig, the copy, the work screen and the phone — five
     lanes, which is five different mood systems if nobody writes it down
     first. One page: the single number, the three bands, what moves it, what
     it is allowed to change (body, line, refusal, one multiplier), and what
     it must **never** change — pay, prices, fares, or anything else the
     server resolves. It is the cheapest entry in this batch and the one that
     saves the most work.
     _small_ — `docs/` and a dated entry in `docs/DECISIONS.md`
     _Pillar 3.7 — moves nothing directly; protects all seven._

---

# Batch 23 — travel as a journey, re-priced (455–466)

Written 2026-12-08, late. Twelve entries on **pillar 3.5**. My instinct was
right and batch 16 was wrong about the size of this: the transport stack is
one of the most finished things in the repository. **Three of the four entries
I wrote about it in batch 16 are re-priced downward here, two of them
substantially.** Those re-pricings are the first three entries, loudly, as
asked.

455. **Re-pricing my own 363: the ride is a four-phase state machine with a
     clock on it, not a fade.** ★
     `packages/sim/src/transit/ride.ts`, from its header: _"Four phases, and
     the player can see every one of them: waiting at the kerb while the
     vehicle comes, getting in, riding, arrived."_ `RideState` carries
     `phase`, `secondsLeft` — commented _"counted down and shown"_ — and
     `paidMinor`. The fare is taken once, on boarding, and _"`payRide` cannot
     charge anything else, because it has no other number to charge"_. Money
     moves only through `economy/wallet.ts`'s `debit`. `playbackSeconds`
     derives the watched length from the quote. I called this _large_ and said
     the journey was a panel. **It is a scene job and a tuning number.** The
     riding phase has no world to look at; everything underneath it is built
     and tested.
     _Re-prices 363 from large to medium. Pillar 3.5._

456. **The number that turns a journey into a blink is one line of tuning.** ★
     `packages/content/src/transit/fares.ts`: `RIDE_PLAYBACK = {
realSecondsPerSimMinute: 0.45, minRealSeconds: 1.4, skippable: true }`.
     A six-sim-minute cab ride is **2.7 real seconds**. Pillar 3.5 asks for a
     journey that is a thing that happens; this tuning forbids one on purpose.
     Raise it to around 1.2 real seconds a sim minute with a ceiling of about
     twelve seconds, and keep `skippable: true` so nobody impatient is held
     hostage. One line, and the ride has room to be watched — which is the
     precondition for 455's scene being worth building at all.
     _tiny_ — `packages/content/src/transit/fares.ts`
     _Pillar 3.5 — moves 5 (consequence), 6 (feedback)._

457. **Correcting my own 365: the timetable can already be missed, and the
     waiting is already real.** ★
     I wrote that nothing in ROOMATE can be missed. `transit/timetable.ts`
     has `waitMinutesAt(route, stopIndex, minute)` returning the minutes
     until the next one **or null when the route is not running**,
     `routeRunsAt(route, minute)` gating service hours, and `departuresFrom`
     listing them; `fare.ts` has `flagWaitSeconds(distanceM)` so even the cab
     makes you wait longer the further it has to come, and `flagRuns(minute)`
     can refuse you outright. The game already makes you wait and already
     shuts the service. What is missing is one **beat**: watching a vehicle
     pull away as you arrive. That is a KerbCar animation and a line.
     _Re-prices 365 from medium to small. Pillar 3.5 — moves 6 (feedback)._

458. **`travel/arrival.ts` is the most generous piece of engineering in the
     stack, and it is quietly hiding a content hole.** ★
     Its header: the market hall _"is a real building with a real doorstep and
     no interior yet, so travelling to it has to leave the player on the
     street outside its door rather than inside geometry that does not
     exist"_ — and it does that by walking out from the destination until it
     finds a place the game can draw, summing offsets, from the data, with no
     special case per building. That is excellent work. It also means **every
     unbuilt interior silently resolves to a pavement**, which is exactly why
     nobody has noticed that the shops have no insides (entry 422). Say it
     out loud as a rule: a pin leads somewhere furnished, or it is not a pin.
     _Pillar 3.5 — the finding; it re-aims 422 and 326 from "nice" to "the
     reason travel feels thin"._

459. **A ticket is the 2D object this pillar names, and `FareQuote` already
     holds every field it needs.** ★
     The quote carries the mode, the fare in minor units, the minutes, the
     distance and the band it was priced in. A ticket drawn flat — route
     name, the stop, the band's own label, the fare, the time — shown on
     boarding and then **kept in the phone thread** beside the receipt from
     entry 384. No new data, one drawing, and the journey leaves a trace you
     can scroll back to.
     _small_ — new `apps/client/src/screens/transit/Ticket.tsx`, `screens/phone/`
     _Pillars 3.5 and 3.9 — moves 5 (consequence), 7 (reads sideways)._

460. **The fare band has a player-facing label of three words and nobody ever
     reads it.** `FareBand` in `fares.ts` carries `label`, documented as
     _"player-facing, three words at most, shown beside the quote"_, and the
     factor is in basis points so the arithmetic stays whole. Put the label
     on the ticket, in the fare line, and in the driver's one spoken line. A
     fare that is dearer at a named hour teaches a player the city's clock,
     which is the cheapest world-building in the economy.
     _small_ — `packages/content/src/transit/fares.ts`, `screens/transit/KerbScreen.tsx`
     _Pillar 3.5 — moves 5 (consequence)._

461. **The wait is already a real number of minutes, so furnish it.** ★
     `waitMinutesAt` gives an honest wait and `KerbCar.tsx` already shows the
     vehicle coming up the street during it. The only remaining dishonesty is
     that you wait in a place with nothing in it. Take entry 362's seven
     stops and dress the one you use: the shelter, a bench you can actually
     sit on — `freeSeat` and the seat anchors carry two sitters — the
     timetable plate from 462, and two other people also waiting from the
     queue stations in 347. Twenty seconds of standing about becomes the most
     characterful part of the trip.
     _medium_ — `apps/client/src/world/transit/`, `packages/world/src/district/crowdGround.ts`
     _Pillars 3.5 and 3.1 — moves 1 (density), 4 (verbs), 7 (reads sideways)._

462. **`departuresFrom` is a timetable a player could read and nothing ever
     shows one.** ★
     The function exists, it is pure, it is tested, and `clockAt(minute)`
     already formats a sim minute as a clock. A plate at the stop listing the
     next three departures is therefore a flat panel over data we hold. It is
     the single clearest proof that the city runs on a schedule rather than
     on the player's convenience, and it is the sort of thing a player
     photographs because it looks like a real place.
     _small_ — `apps/client/src/world/transit/`, `packages/sim/src/transit/timetable.ts`
     _Pillars 3.5 and 3.9 — moves 1 (density), 4 (verbs), 7 (reads sideways)._

463. **The journey's two rules are well chosen and completely unstated.**
     `travel/journey.ts` fixes that cancelling before departure is free
     because there is no journey yet, and that cancelling after departure is
     impossible because _"a journey that could be unwound would make the fare
     and the clock optional"_. The player is told neither. One line on the
     confirm — that once it pulls away, the fare and the minutes are spent —
     turns a surprise into a commitment, which is what makes a fare feel like
     a decision.
     _small_ — `packages/content/src/transit/copy.ts`, `screens/transit/KerbScreen.tsx`
     _Pillar 3.5 — moves 5 (consequence)._

464. **The Flag and the Loop should not be the same box.** `world/transit/
fleet.ts` already draws vehicles from shared geometry with
     `LAMPS_PER_VEHICLE` and `WHEELS_PER_VEHICLE` constants, and
     `vehicleKind` already distinguishes the services in content. Spend it:
     the Loop is longer, has six wheels, a door in the middle and a route
     plate on the front; the Flag is short with a sign on the roof. Same
     instanced fleet, different box counts per kind, so a player can tell
     from fifty metres which service is coming.
     _small_ — `apps/client/src/world/transit/fleet.ts`, `content/transit/routes.ts`
     _Pillars 3.5 and 3.1 — moves 1 (density), 7 (reads sideways)._

465. **Make the third tier of travel explicit before building a terminal for
     it.** ★
     Pillar 3.5 ends at _"eventually a terminal you fly out of"_, and
     `TRAVEL_MODES` already carries `available` and `minDistanceM`, which is
     the shape of a tier. So declare three now, in data: **within a district**
     — the Loop and the Flag, hailed or waited for; **between districts** —
     a long-distance service with a ticket bought _in advance_ (459) and a
     departure that can genuinely be missed (457); **the terminal**, later.
     Declaring the tiers costs a content change and stops the terminal being
     designed before anyone knows what it is for.
     _small_ — `packages/content/src/city/travel.ts`
     _Pillar 3.5 — moves 5 (consequence)._

466. **`skippable: true` with the fare and the clock unchanged is a good
     decision nobody is told about.** The tuning comment says it plainly: a
     ride can always be skipped and the money and the minutes are spent
     either way. That is the right call — it respects a player's time without
     making the journey free — and it is invisible, so skipping feels like
     cheating and watching feels like being made to wait. Name it on the
     button: _skip ahead — the fare and the time still count_. One string,
     and a mechanic becomes a courtesy.
     _tiny_ — `packages/content/src/transit/copy.ts`
     _Pillar 3.5 — moves 7 (reads sideways)._

---

# Batch 24 — traffic, and the cap that is not a draw-call budget (467–478)

Written 2026-12-08, late. Twelve entries on **pillar 3.1**, traffic
specifically. The scorecard calls city density our weakest row. After reading
`sim/transit/traffic.ts`, `transit/lanes.ts`, `world/transit/fleet.ts`,
`parked.ts` and `content/transit/{traffic,vehicles}.ts`, the honest finding is
that **the traffic behaviour is one of the best-built things in this project
and it is capped at sixteen vehicles by a comment that is factually wrong.**
Four of my own earlier entries are re-priced or withdrawn below.

467. **`maxVehicles: 16` is labelled "a draw-call budget" and it is not a
     draw-call budget.** ★★
     `content/transit/traffic.ts`: `maxVehicles: 16, /** The most vehicles in
a district at the busiest hour. A draw-call budget. */`. Now
     `world/transit/fleet.ts`, which actually draws them: _"Every vehicle on
     screen, in five draw calls … Five `InstancedMesh`es — hull, cabin,
     glass, wheel, lamp — however many vehicles there are. **Adding a van
     costs eleven matrices, not a draw call.** The street's budget is 40 draw
     calls and the district already spends 21."_ The two files disagree, and
     the renderer is the one telling the truth. Sixteen vehicles across a
     district 236 by 150 metres with two lanes per street is why reference
     `27`'s queued traffic never forms. **Raising it to forty costs matrix
     writes and nothing else.** One number, in one file, and it is the single
     biggest density lever in the game — bigger than entry 348, because
     unlike dressing it also changes behaviour.
     _tiny_ — `packages/content/src/transit/traffic.ts`
     _Pillar 3.1 — moves 1 (density), 4 (verbs), 6 (feedback)._

468. **Withdrawing my own 464: the Loop and the Flag are already different
     vehicles.** ★
     `content/transit/vehicles.ts` declares six kinds — runabout, wagon,
     boxvan, hauler, **coach**, **flagcar** — each with its own body box, and
     `transit/routes.ts` pins the Loop to `vehicleKindId: 'coach'` with the
     label _"Loop coach"_. I wrote that entry three batches ago from the
     outside of the file. It is wrong: the services already read apart. The
     only gap left is a route plate or number on the front of the coach, which
     is one more instanced box.
     _Withdraws 464. Pillar 3.1 — moves 7 (reads sideways)._

469. **Re-pricing 91 and item 13 of the top twenty: the car silhouette was
     built, and built well.** ★
     `VEHICLE_SHAPE` is a spec: `rideHeight: 0.62` _"so wheels show"_,
     `setBack: 0.11` for the cabin, `cabinWidth: 0.84` at `cabinShade: 0.88`
     _"so the two never look welded"_, a glass band at `glassHeight: 0.52`
     standing `glassProudM: 0.04` off the cabin sides, lamp and wheel widths,
     and separate head and tail lamp colours. `parked.ts` says the kit _no
     longer draws parked cars at all_ and routes them through the same fleet,
     so there is **one silhouette for every vehicle in the game, parked or
     driving**. The brief for it was the founder's own `02-street-cars-wrong
.png`. The remaining honest gap: the wheels are boxes.
     _Re-prices 91 from open to largely done. Pillar 3.1._

470. **Re-pricing my own 350: two of the five changes are already done.**
     Six bodies are in the traffic mix, not one, and `parked.ts` picks which
     model stands where **deterministically from the record's own id**, so the
     "three body lengths" and "varied models" parts of that entry are
     satisfied. Still open, and still worth half a day: jitter the kerb
     spacing from the seed rather than spacing evenly, leave one bay empty as
     if somebody has just left, angle one two degrees out of true, and put
     one on a loading bay with its back doors open.
     _Re-prices 350 from small-and-five-changes to small-and-three. Pillar 3.1 — moves 1 (density)._

471. **The traffic behaviour already does what reference 27 shows; there are
     just not enough cars for it to happen.** ★
     `sim/transit/traffic.ts` holds: lanes as rings so spacing is one piece of
     arithmetic; `stopGapM: 1.6` nose to tail; braking from `slowGapM: 11`;
     `creepMps: 0.6` _"so a queue does not look like a car park"_;
     `walkerRadiusM: 1.9`, `walkerLookAheadM: 13` and
     `walkerHoldSeconds: 0.8`, because _"nothing in ROOMATE runs anybody
     over"_; junction right of way in three numbers; `streetSpeedKph: 26`.
     _"Traffic queued at different spacings rather than evenly"_ — the thing
     the founder has pointed at three times — is **emergent from this code
     already**. It cannot emerge from sixteen vehicles spread over every
     street in the district. Entry 467 is the whole fix.
     _Pillar 3.1 — the finding; it is why 467 is tiny and not large._

472. **Right of way is decided by lane length and the road never says so.** ★
     `transit/lanes.ts`: _"Priority — who goes first where two streets cross
     — is the lane's length, which makes the long through-streets the main
     roads without anybody having to mark them."_ That is clever and it is
     invisible, so a player cannot tell which arm has priority before
     stepping into it. Mark it with parts the kit already has: a dashed
     centre line on the through-street and a give-way bar across the mouth of
     the shorter arm, both `marking` instances in the existing `box` batch.
     Reference `27` reads as a junction largely because of exactly these two
     paint marks.
     _small_ — `packages/world/src/district/kit.ts`, `district/generate.ts`
     _Pillar 3.1 — moves 1 (density), 7 (reads sideways)._

473. **The junction logic is a signal system with no signal.** ★
     `junctionLookAheadM: 16`, `junctionGuardM: 13`, `junctionClearM: 7` —
     vehicles already watch a crossing, yield, and clear it. A signal head on
     a post, driven by the same priority, plus a push button and the walker
     hold that already exists, turns entry 118's "crossing that makes you
     wait" into a thing built out of rules that are written and tested. The
     post and the box are both existing kit parts; what is new is one
     emissive triple and a timer read off the sim clock.
     _medium_ — `apps/client/src/world/transit/`, `packages/sim/src/transit/traffic.ts`
     _Pillar 3.1 — moves 2 (light), 4 (verbs), 6 (feedback)._

474. **The traffic curve has two humps and nothing in the game ever mentions
     rush hour.** `TRAFFIC_BY_HOUR` peaks at 1.0 at eight and at eighteen,
     bottoms at 0.05 at three, and _"never quite nothing, because a delivery
     van at three in the morning is a city"_ — which is a lovely line of
     reasoning sitting under a cap that makes 1.0 mean sixteen. With 467
     raised, that curve becomes legible from the pavement; and because the
     fare band from entry 460 is already dearer at those same hours, the city
     gets **one coherent rush hour** across traffic, crowd density and price,
     out of three tables that already exist.
     _small_ — `packages/content/src/transit/traffic.ts`, `content/transit/fares.ts`
     _Pillars 3.1 and 3.3 — moves 1 (density), 5 (consequence)._

475. **`minStreetLengthM: 24` guarantees quiet streets, so put the life
     there.** _"Streets shorter than this carry no traffic: a yard is not a
     road."_ That is a correct rule and it is also a free gift: every short
     street in the district is permanently, deterministically quiet. So that
     is where the stall, the bench, the two people talking and the dog from
     entry 319 belong — a deliberately quiet street rather than an
     accidentally empty one, and a contrast that makes the busy road read as
     busy.
     _small_ — `packages/world/src/district/generate.ts`, `world/life/Crowd.tsx`
     _Pillar 3.1 — moves 1 (density), 4 (verbs)._

476. **A lane is a ring, so nothing on the road ever arrives anywhere.** ★
     The ring is the right engineering — it makes spacing one calculation and
     sixteen masses read as a city — and its cost is that no vehicle has a
     destination. One exception is enough to hide it: a delivery van that
     leaves the ring, stops outside the grocer, holds for forty seconds with
     its back doors open while somebody unloads, and rejoins. The stop
     behaviour is the gap rule it already obeys, the loading pose is entry
     470's open doors, and it pays for itself twice by making entry 122's
     delivery arrive from somewhere.
     _medium_ — `packages/sim/src/transit/traffic.ts`, `apps/client/src/world/transit/`
     _Pillars 3.1 and 3.3 — moves 4 (verbs), 5 (consequence)._

477. **Every vehicle has a head lamp colour, a tail lamp colour and a lamp
     instance, and none of them light up.** ★
     `VEHICLE_SHAPE.headLampColour` is `#f2e3b8` and `tailLampColour` is
     `#b4463a`; `fleet.ts` keeps `LAMPS_PER_VEHICLE` in its own instanced
     mesh. And `districtMaterials.ts` already has a `glow` batch which _"is
     not drawn at all while the lamps are off, and its opacity is the dusk's
     own strength, so a window does not snap on at 18:42"_. Put the vehicle
     lamps in that batch. Two lit dots per car at dusk, fading up with the
     same dusk value as the windows, is the cheapest night traffic that
     exists and it reuses a mechanism built and tuned for something else.
     _small_ — `apps/client/src/world/transit/fleet.ts`, `world/districtMaterials.ts`
     _Pillars 3.1 and 3.10 — moves 1 (density), 2 (light)._

478. **Write the draw-call budget down where a test can read it.** `fleet.ts`
     states that the street's budget is 40 and the district spends 21. That
     number is the reason 467 is safe, and it lives in a comment. Move it to
     `packages/content/src/performance.ts` beside the frame-rate ladder, and
     have a test count the district's batches and fail if the total exceeds
     it. Then every future density argument — dressing, crowd, traffic, signs
     — is settled by arithmetic instead of by nerve, which is what entry 467
     needs if anyone is to dare raise it.
     _small_ — `packages/content/src/performance.ts`, `tools/guards/`
     _Pillar 3.1 — moves nothing directly; makes 348, 353 and 467 safe to do._

---

# Batch 25 — the played day, audited line by line (479–491)

Written 2026-12-08, late. `docs/VISION.md` §2 walks one played day and ends
_"if a build cannot do that end to end, it is not finished."_ Nothing has
been checked against it, so this batch is the check: **one entry per line, in
the order they are written, with a plain verdict first.** Where our build
cannot do a line, it says so.

**The tally, before the detail. Of the eleven lines: three pass, five pass in
half, three cannot be done at all.** The three that cannot are the phone, the
room remembering last night, and waking up in a bed. Two of the three are
already specified in batches 17 and 15; the third is in this batch and is the
cheapest of all of them.

479. **Line 1 — "you wake up in your own bed in your own room in a flat on a
     floor of a building you can see from outside." Three clauses of four
     pass. The bed does not.** ★
     The flat is on a floor of a building you really can see from the street
     and from the cutaway, and that is three of the four. But
     `content/apartment/flat-3b.ts` ends with four `spawnPoints` at (1.4,
     2.7), (2, 3.4), (1.4, 1.9) and (2.4, 2.2) — a cluster in the hall, all
     within about a metre of each other, which `ai/greet.ts` has already had
     to work around. Nobody wakes anywhere. Give each cast member a bedroom
     and a side of a bed, spawn there, and open on the room rather than on
     the hall: it is a per-character spawn table, not a scene system, and it
     is the single cheapest line in §2 to go from failing to passing.
     _small_ — `packages/content/src/apartment/flat-3b.ts`, `content/characters.ts`
     _Pillars 3.2 and 3.8 — moves 5 (consequence), 7 (reads sideways)._

480. **Line 2 — "the kettle is where you left it, the washing up from last
     night is still in the sink." Cannot. The room has no memory at all.** ★
     `state/things.ts` persists carried items to localStorage with a zod
     schema and a migration from the old key — that part is solid. Prop
     _state_ is not modelled anywhere: a kettle has no filled flag, a sink
     has no washing up, and nothing in the room differs between a cold boot
     and a reload. Entries 320 and 357 specify the fix; this entry is the
     statement that it is one of the three lines of the acceptance test the
     build fails outright, which is why those two should move up.
     _medium_ — `apps/client/src/scene/props/kinds/clutter.ts`, `state/things.ts`
     _Pillar 3.1 — moves 5 (consequence)._

481. **Line 3 — "your phone has messages on it." Cannot. Nothing exists.**
     Three messages are named in §2: a flatmate about the rent, somebody met
     last week, an offer of a shift. All three are producible today — the
     rent cycle is in `ECONOMY`, the people met are in the bond table, and
     the shift offers are in `work/roster.ts`. Batch 17 specifies the
     surface. The note worth adding here is that §2 asks for the phone to
     have messages **before the player has done anything**, on the first
     morning — so the opening needs three seeded threads, not an empty inbox
     that fills later.
     _medium_ — `apps/client/src/screens/phone/`, `packages/content/src/social/`
     _Pillar 3.4 — moves 5 (consequence), 7 (reads sideways)._

482. **Line 4 — "out onto a street with traffic on it, people on both
     pavements, a shop with its lights on and a bin that is actually full."
     Passes in half, and the smallest clause is the one that fails
     cheapest.** ★
     Traffic exists and is capped at sixteen (entry 467). People exist and
     the crowd ground turns pavements into walkable rings, so both
     directions are available. A shop with its lights on is entry 103's
     problem — `status` is in the data and nothing shows it. And _a bin that
     is actually full_ is a **two-state prop**, named in §2 because it is the
     detail that proves a street is used rather than built. Entry 40 asked
     for a flat bin that fills; this asks for the street's bins, which are
     already instanced `bin` parts: one overflowing variant, chosen by the
     hour.
     _small_ — `packages/world/src/district/kit.ts`, `content/city/places.ts`
     _Pillar 3.1 — moves 1 (density), 5 (consequence)._

483. **Line 5 — "you buy something, money leaves your account and arrives in
     theirs, you can see both halves." Passes in half: the leaving is built,
     the arriving does not exist.** ★
     The purse is debited through `economy/wallet.ts` and the ledger records
     it with a counterparty. The keeper has no wallet, so there is no
     "theirs" for the money to arrive in. Two ways to make the line true, and
     the cheap one is enough: give each keeper a till total that visibly goes
     up as yours goes down, on the same count-up component `JarDrop.tsx`
     already proves. The expensive one — a real keeper wallet in the
     server's state — is only worth it if keepers ever spend.
     _medium_ — `apps/client/src/world/venue/CounterPanel.tsx`, `packages/sim/src/economy/`
     _Pillar 3.3 — moves 5 (consequence), 6 (feedback)._

484. **Line 6 — "you get a cab, or you take the Loop, or you walk because you
     are broke. The journey is a thing that happens, not a fade to black."
     Passes, for 2.7 seconds.** All three modes exist, the walk is free and
     always available as the floor under every refusal, and the ride is a
     four-phase state machine. The journey is not a fade to black — it is a
     blink, because `RIDE_PLAYBACK` is 0.45 real seconds a sim minute with a
     1.4-second floor (entry 456). This is the one line in §2 that is one
     **number** away from passing properly rather than one feature.
     _tiny_ — `packages/content/src/transit/fares.ts`
     _Pillar 3.5 — moves 5 (consequence)._

485. **Line 7 — "you work a shift and it is boring in a way that is funny."
     Passes, and it is the most completely built line in §2.** ★
     `packages/content/src/work/beats.ts` is five hundred lines holding six
     kinds of work — haul, sort, counter, repair, press, floor — at
     `BEATS_PER_SHIFT = 3`, with `work/shifts.ts` resolving pay server-side
     from the job's own data and `work/roster.ts` gating on papers. Somebody
     did this properly and it deserves saying. Its only gap is the one in
     entry 444: the shift never asks whether you slept. Worth protecting
     from any "simplify the work screen" instinct — this is the standard the
     rest of the game should be measured against.
     _Pillar 3.7 — the finding; it names our own best-built system._

486. **Line 8 — "you send a friend money by their username and they say
     thanks." Passes in half: the sending is built and tested, and nobody can
     say anything back.** `reviewSend`, `transfer`, the caps, the
     did-you-mean and the receipt all exist (batch 17's opening). The reply
     is impossible because there is no thread for it to arrive in, and
     because an NPC has no way to send anything. The cheapest true version:
     a flatmate or a regular you have sent to replies once, from a line in
     content, at a latency taken from their routine (entry 381).
     _small once the phone exists_ — `apps/client/src/screens/phone/`, `content/social/phrases.ts`
     _Pillars 3.3 and 3.4 — moves 5 (consequence), 6 (feedback)._

487. **Line 9 — "something happens that nobody wrote: two people wanting the
     same chair." Happens today, deterministically, and is invisible.**
     `ai/reservations.ts` resolves the contention correctly and silently, as
     entry 368 sets out. §2 naming this exact example is the strongest
     argument yet for 368: the emergence the vision document chose to
     illustrate itself with is **already in the build** and no player will
     ever see it. A glance, a pause and a line is the whole fix.
     _small_ — `packages/sim/src/ai/reservations.ts`, `apps/client/src/hud/SpeechLayer.tsx`
     _Pillars 3.6 and 3.7 — moves 5 (consequence), 6 (feedback)._

488. **Line 10 — "it gets dark. The windows of the building come on one at a
     time." Passes in half: it gets dark properly, and the windows come on
     together.** ★
     `districtMaterials.ts`'s `glow` batch is not drawn while the lamps are
     off and its opacity is _"the dusk's own strength, so a window does not
     snap on at 18:42"_ — which is already better than most games manage.
     What it cannot do is **stagger**: every window shares one opacity, so
     they fade up as a single sheet. Give each glow instance a per-instance
     offset of a few minutes from its own index, and "one at a time" becomes
     true for the cost of an attribute. With entry 333 it also becomes
     _meaningful_, because the window that lights at four in the morning is
     the Night Nurse's.
     _small_ — `apps/client/src/world/InstancedParts.tsx`, `world/districtMaterials.ts`
     _Pillars 3.1 and 3.2 — moves 2 (light), 5 (consequence)._

489. **Line 11 — "you go home and sleep, or you do not, and tomorrow is worse
     for it." Passes in half, by accident rather than by design.** ★
     Energy decays at 4 points a sim hour and sleeping fills it, so a player
     who stays up does start tomorrow tired — the arithmetic is honest.
     Nothing _says_ so, and nothing makes it a consequence you chose: Lights
     Out closes the day, pays experience and touches the streak, and never
     mentions the night you did not take. Make it explicit: a line on the
     Lights Out card naming what tomorrow inherits, the mood baseline from
     entry 443 starting lower, and the shift beats from 444 reading
     differently. The rule exists; the telling does not.
     _small_ — `apps/client/src/screens/den/LightsOut.tsx`, `packages/sim/src/profile/wrap.ts`
     _Pillars 3.7 and 3.8 — moves 5 (consequence)._

490. **The three cheapest conversions, if §2 is the acceptance test.** ★
     From the eleven above: **the bed** (479, a spawn table), **the ride
     length** (484, one tuning number), and **the window stagger** (488, one
     instance attribute). Three changes, none bigger than half a day, each
     one turning a line of the vision document from failing to passing. The
     three that cannot be done at all — the phone, the room's memory, and
     _saying_ that tomorrow is worse — are specified in batches 17, 15 and
     here, and between them they are the shape of the next gate.
     _Pillars across — moves 5 and 7 most._

491. **Make §2 an end-to-end test, one assertion per line.** ★
     Eleven lines, eleven assertions, one spec: spawn position is in a
     bedroom; a prop state survives a reload; the phone has three threads on
     the first morning; a bin has a full variant on the street; a counter
     shows both sides; the ride's playback exceeds five seconds; a shift
     completes three beats; a sent amount produces a reply; a contention
     produces a visible reaction; two window glows differ in opacity at dusk;
     the Lights Out card names what tomorrow inherits. Run it nightly beside
     entry 375's canonical frame. Then _"is this build finished"_ has an
     answer that is not an opinion, which is the whole reason §2 was written
     as a walk-through rather than a feature list.
     _medium_ — `tests/e2e/played-day.spec.ts`
     _Pillars across — moves nothing directly; makes all seven measurable._

---

# Batch 26 — measured, not read: three more caps that cost nothing (492–505)

Written 2026-12-08, late, after the coordinator caught me citing a path I had
not opened. Fourteen entries. **Every number below was produced by running
the real generator and counting, not by reading a comment** — the method is
in entry 493 so anyone can repeat it — and every file path below was opened
in the session that wrote this.

492. **My own citation error, stated plainly.** ★
     In my report on batch 24 I gave the renderer as `packages/world/src/
transit/fleet.ts`. **That file does not exist.** It is
     `apps/client/src/world/transit/fleet.ts`, and the entry in this document
     had it right while the report did not — which is worse, not better,
     because the report is what was acted on. The finding survived; it should
     not have had to. One other path in this document was wrong and is now
     fixed: entry 398's prose said `ui/CoinPill.tsx` and the file is
     `apps/client/src/hud/CoinPill.tsx`. Rule for every entry from here: a
     path is either opened in the session that writes it or it is not cited.
     _The correction. Costs nothing and protects every finding after it._

493. **The density harness: four lines of node that end every density
     argument.** ★
     `packages/world/dist` and `packages/content/dist` are built, so
     `generateDistrict(MARKET_ROW)` and `crowdGroundFor(layout)` can be run
     outside the browser. Doing it gives Market Row as it actually is:
     **9 streets, 118 buildings, 12 pavement rings of 165.6 m each for 1,987
     m of pavement, and 732 dressing records — 264 trees, 132 lamps, 72
     benches, 72 bins, 96 planters, 96 parked cars.** Every claim in this
     batch comes from that. Make it a script in `tools/` and the project
     stops arguing about density from screenshots.
     _small_ — `tools/`, `packages/world/src/district/generate.ts`
     _Pillar 3.1 — moves nothing; makes 348, 353, 467 and everything after them arithmetic._

494. **A `|| true` makes the street-furniture jitter work on one axis only,
     which is the even spacing the founder keeps circling.** ★★
     `packages/world/src/district/generate.ts`, in `dressBlocks`:
     `const onX = point.z === ring[0]?.z || true;` — the `|| true` makes the
     condition dead, so the ±0.6 m jitter is **always** applied to `x`.
     Measured on block-1-1's parked cars: along the north edge the x values
     are −1.42, −10.32, −17.89, −26.55, −34.75, −43.30, so gaps of 8.90,
     7.57, 8.66, 8.20, 8.55 — properly uneven. Down the west edge the z
     values are −4.68, 3.53, 11.74, 19.95: **exactly 8.21 m apart, every
     time**, while x wobbles sideways into and off the road. So half of every
     block's furniture and parked cars are mechanically even _and_ drifting
     across the pavement instead of along it. One expression, and it is the
     direct cause of the thing reference `27` is cited for.
     _tiny_ — `packages/world/src/district/generate.ts`
     _Re-prices 350 again: the jitter exists and is broken, not missing. Pillar 3.1 — moves 1 (density)._

495. **Measured: two thirds of the street furniture inside 110 metres is
     deliberately not drawn, and drawing it would cost no draw calls.** ★★
     At the player's doorstep, `planDistrict` with `DISTRICT_LOD` puts **4 of
     12 blocks at `near` and 8 at `mid`, and culls none**. In
     `packages/world/src/district/kit.ts`, `dressingParts` returns `[]` for
     `bench`, `bin` and `planter` unless `tier === 'near'`. So of the drawn
     blocks, **48 benches, 48 bins and 64 planters are omitted** — 160 pieces
     of furniture in blocks that are on screen. Trees and lamps have no such
     gate and draw at `mid`. And the omitted parts are `box` instances in the
     **same batch already being drawn** for those blocks' trunks and posts,
     so the cost is matrices. My entry 349 proposed giving them a cheaper
     mid-tier form; measured, the fix is **deleting three `tier === 'near'`
     checks**.
     _tiny_ — `packages/world/src/district/kit.ts`
     _Re-prices 349 from small to tiny. Pillar 3.1 — moves 1 (density), 3 (height)._

496. **The compositional consequence, which is why the street reads as a
     park.** Trees and lamps draw to `mid`; benches, bins and planters stop
     at `near`. So the near third of frame has furniture and the far two
     thirds is **trunks, crowns and lamp posts only** — 176 trees and 88
     lamps with nothing at human scale between them. That is precisely the
     difference between our street frame and reference `27`, and it is not a
     modelling gap or a count: it is where one condition in one switch
     statement puts the cut.
     _Pillar 3.1 — the finding behind 495; moves 1 (density)._

497. **`DISTRICT_LOD.cull` is larger than the district, so nothing is ever
     culled.** `apps/client/src/world/lodTuning.ts` sets `near: 45, mid: 110,
cull: 260, hysteresis: 12`, and Market Row is 236 by 150 metres. At the
     doorstep every one of the twelve cells is drawn. The streaming plan in
     `packages/world/src/district/streaming.ts` — the machinery written to
     protect the frame rate, with its carefully argued hysteresis — is
     therefore **never exercised in the only district we have**, so nobody
     will discover whether it works until a bigger district exists. Either
     bring `cull` inside the district deliberately and see the plan run, or
     write it down as untested.
     _small_ — `apps/client/src/world/lodTuning.ts`, `packages/world/src/district/streaming.ts`
     _Pillar 3.1 — moves nothing; retires a risk._

498. **The crowd's real cap is not the hour curve. It is the role stop
     table, and it empties the street for six hours a day.** ★★
     `packages/sim/src/ai/crowd/routine.ts`: `isOutdoorStop` is
     `kind !== 'home' && kind !== 'work'`, and `isOutdoors` requires an
     outdoor span **and** a per-citizen roll under `density × weather`. Now
     check the six roles in `packages/content/src/city/crowd.ts` hour by
     hour: at 03:00 every one of them is at a `home` stop. So is at 04:00,
     05:00 and 06:00. **From 00:30 until 06:30 not one citizen in Market Row
     has an outdoor stop** — the street is empty by construction, not by
     tuning. Meanwhile `CROWD_DENSITY_BY_HOUR[6]` is **0.4**, which reads
     like forty per cent of the district could be out. The two tables
     disagree and the role table wins silently.
     _Pillar 3.1 — the finding; it re-aims 341 and every night entry._

499. **The measured effective share, hour by hour, and what it means in
     frame.** ★
     Weighting the six roles by their own weights and multiplying by the
     density curve: the outdoor share peaks at **0.79 at 18:00** and averages
     **0.204 across the day**. At `CROWD.population = 300` that is 237 people
     out at the evening peak and **61 at a typical hour**, spread over the
     measured 1,987 m of pavement — one person every 8.4 m at peak and every
     32.5 m otherwise. A camera that frames about twenty metres of pavement
     therefore holds **2.4 people at the busiest moment of the day and 0.6
     the rest of it.** The comment above `population` says 340 was the number
     at which a frame holds "the handful of figures references 05 and 11
     hold"; the shipped value is 300, and neither reaches it, because the
     measurement behind the comment appears not to have included the role
     gate.
     _Pillar 3.1 — moves 1 (density)._

500. **Re-pricing the crowd population honestly, including the part that is
     not free.** ★
     The draw calls genuinely are flat: `apps/client/src/world/life/Crowd.tsx`
     draws body, heads, mask, tail and shadow as instanced meshes sized by
     `capacity`, so population costs matrices. **But it is not entirely
     free, and entry 353 was too glib.** The tiers in `CROWD` are `near` 34 m
     with a ten-mind budget, `middle` 88 m — _"everyone you can make out,
     walking their routine"_ — and beyond that a number in a flow count. The
     middle tier simulates and draws, so raising the total raises middle-tier
     work roughly in proportion to how much of the district sits inside 88 m.
     So: raise `population` to around 700, which puts three people in a 20 m
     frame at a typical hour, **and measure the middle-tier count**, exactly
     as the traffic cap was raised with a test that keeps it inside what the
     lanes hold.
     _small_ — `packages/content/src/city/crowd.ts`, `packages/sim/src/ai/crowd/crowd.ts`
     _Re-prices 353. Pillar 3.1 — moves 1 (density)._

501. **`tiers.nearBudget: 10` is already saturated at the evening peak, and
     it is a different dial from population.** At 237 people over 1,987 m,
     the pavement within the 34 m near radius holds roughly a dozen of them —
     so the ten-mind budget is the binding constraint near the player
     _already_, before any increase. Raising population therefore buys more
     walkers in the middle distance and **no more behaviour near the
     player**. Decide which is wanted: density in frame is `population`, and
     people who do things beside you is `nearBudget`. They are not the same
     request and today they are being asked for with one number.
     _small_ — `packages/content/src/city/crowd.ts`
     _Pillar 3.1 — moves 1 (density), 4 (verbs)._

502. **Forty-five per cent of the district's trees are courtyard trees that
     the tuning cannot reach.** Measured: 264 trees, of which **120 are
     `tree-yard` records** placed by `dressBlocks` on an inset ring with a
     hard-coded 9 m step — _"the middle of a block is a courtyard, not an
     empty slab"_, which is a good reason — and 144 come from
     `dressing.trees`. So anyone tuning `trees` is moving 55% of the trees
     and will be puzzled by the result. Put the courtyard's step and inset in
     `DressingDensity` beside the rest, where `CLAUDE.md` §8 says tuning
     numbers live.
     _tiny_ — `packages/world/src/district/generate.ts`, `district/types.ts`
     _Pillar 3.1 — moves nothing; makes 348 predictable._

503. **Re-pricing my own 348: lamps and trees are not the gap, and I asked
     for them to go the wrong way.** ★
     Measured, 132 lamps over 1,987 m of pavement is **one lamp every 15
     metres**, on both sides of every street — denser than most real streets
     manage, and 264 trees is one every 7.5 m. I proposed raising trees to 10
     per 100 m and leaving lamps at 7. That was wrong: whatever the right
     number is, **vertical clutter is not what our street is short of.** What
     it is short of is the furniture at human scale that entry 495 shows is
     being thrown away, and parked cars. The rest of 348 stands; the tree and
     lamp lines are withdrawn.
     _Withdraws part of 348. Pillar 3.1._

504. **The parked-car line of 348, with the real base under it.** `cars: 5`
     per 100 m of block perimeter yields **96 parked cars**, and
     `apps/client/src/world/transit/parked.ts` routes every one of them
     through the same five instanced meshes as the moving traffic — so the
     street is **already drawing 96 vehicles** in those five calls, plus the
     forty that now move. That is the empirical proof of the draw-call
     argument, measured rather than quoted. It also means raising `cars` to
     12 adds about 140 vehicles to a fleet that demonstrably carries 136, and
     96 cars at 8.2 m spacing on a 156 m block perimeter is a car and then a
     four-metre gap — which is a quiet side street, not the kerb in reference
     `27`.
     _tiny_ — `packages/content/src/city/market-row.ts`
     _Pillar 3.1 — moves 1 (density)._

505. **Night is one or two rows in the role table, and it is the strongest
     argument the night references have.** ★
     Entry 498 measured six hours a day with literally nobody outdoors, which
     is why we have no night and why reference `06`'s lit market has nothing
     to light. The six roles hold 46 stops between them and two fall between
     midnight and seven. Add two low-weight roles with outdoor stops in the
     small hours — somebody sweeping from four, somebody coming off a night
     shift at five, which the Night Nurse on the third landing already makes
     canon — and the hours the density curve already allows for stop being
     deserted. Two rows of data, and `CROWD_DENSITY_BY_HOUR` finally means
     what it says.
     _small_ — `packages/content/src/city/crowd.ts`
     _Pillars 3.1 and 3.6 — moves 1 (density), 2 (light), 5 (consequence)._
