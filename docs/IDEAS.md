# Ideas

Suggestions from Claude Code. Small polish inside scope is done directly; anything bigger waits for approval here.

| Date       | Idea                            | What it adds                                                                                                                                                                                                                        | Size | Status  |
| ---------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- |
| 2026-12-05 | Mixamo animations as an upgrade | Meshy's library clips are built for human proportions. Hand-picked Mixamo clips retargeted to the raccoon skeleton would read far better on a stubby body, especially idle and run. Needs Stainless to download them (Adobe login). | M    | Waiting |

## 2026-12-08 — the founder's six further areas of life

Asked for on 8 December and **assessed, not scheduled**: his own instruction
was to protect the current scope and milestones. The full assessment is
`docs/LIFE-EVENTS.md`; these are the entries, so nothing is lost if that file
is not read.

- **A scene primitive.** The one thing all six share. An event that knows
  where it happens, who is in it, its beats in order, how long it lasts and
  what it leaves behind. Our events today are a title, a line, buttons and
  some numbers — they cannot say _where_ or _who_, so any of the six written
  on them becomes the text notification the founder ruled out. Designing it
  with no content attached would also improve the twenty-five events we
  already have. Medium, and it gates the other five. **Waiting.**
- **Health as a state of its own.** Sickness is not a low need: you can be
  fed, rested and clean and still be ill, and illness has to be able to stop
  you doing things, which no need does. Unlocks hospital, recovery, and one
  roommate caring for another — the first time one player's state gives
  another player something to do. Medium. **Waiting.**
- **Absence: a roommate who is not there.** Hospital, custody or prison means
  a character exists but is elsewhere for days, their chores undone and their
  share of the rent missing. Nothing in the code can express this, and it is
  where the founder's own example gets its weight: _"the resulting impact on
  the household."_ Medium. **Waiting.**
- **Named NPCs who arrive because something happened.** Crowd agents follow
  routines; nothing can send two officers from the station to Number 14 to
  take somebody away. Needed for his worked example to be watchable rather
  than narrated. Small once scenes exist. **Waiting.**
- **An invented civic system, written down before it is built.** Police,
  custody and prison are the most country-specific things on the list, and
  `CLAUDE.md` §5 forbids a country-specific setting — the neutrality guard
  fails the build over it. An invented civic body with invented procedure,
  the way the Coin is invented money. Small to write, and it has to exist
  before any police work starts. **Waiting.**
- **School as the pilot, if one of the six is ever opened.** The only one
  whose cost is almost entirely content rather than architecture, so it
  proves the scene primitive against something forgiving before that
  primitive is asked to carry an arrest. Medium. **Waiting.**

## 2026-12-05 — from the brand and batch review

- **Roommate chat bubbles over the head.** Short lines keyed off needs and events ("whose dish is this", "rent in two days"). Makes the flat feel inhabited even with one player online. Small: copy in `packages/content`, one billboard component.
- **A day-end card.** When the clock rolls past midnight: what you did, what the flat did to you, coins earned, a one-line verdict. Turns a sandbox into a loop with a heartbeat. Medium.
- **Camera framing shots for the share link.** A "postcard" button that poses the camera, hides the HUD and grabs a clean 1080×1920 of your raccoon in the flat. Free marketing, and it proves the art. Small.
- **Object ownership tint.** Your things glow faintly gold, the household's glow neutral, a roommate's glow violet. Teaches the shared-vs-personal rule the founder's blueprint asks for, with no interface at all. Small.
- **A landlord knock that interrupts everyone.** A timed event that pulls every player in the room into one dialogue with real choices (negotiate / hide / pay). The first genuinely multiplayer story beat, and it is the game's own premise. Medium.
- **Mixamo animations as an upgrade** over Meshy's library clips, if the stubby proportions keep reading poorly. Medium, and it needs a manual download.

## 2026-12-05 — from the shell build (Agent A1)

- **A kit page at `?kit`.** One dev-only route that renders every component in every state. Makes a
  visual regression shot of the whole design system one screenshot instead of fourteen, and new
  agents stop reinventing buttons. Small.
- **Sound on the shell, not just the flat.** A soft thud on a menu row, a coin chime on the plus, a
  low whoosh on a screen change, unlocked on the Play button for iOS. The shell is silent today and
  it is the first thing a player touches. Small.
- **Level-up and coin-gain overlays.** The count-up is in place; a brief gold burst over the chip
  when a reward lands would make earning feel like something. Small.
- **A first-run path that is not the title screen.** If no profile exists, boot straight into
  character creation with the wordmark above it, then Home. One less tap before a player owns a
  raccoon. Small, but it changes what the founder sees, so it waits for a yes.
- **Destination cards carry a preview thumbnail.** The world-map seed has an icon slot; a small
  rendered still of each place would sell the expansion far better than a lock glyph. Medium, and
  it needs art.

## Two founder decisions, raised 2026-12-05

Neither blocks Gate 1. Both change what you will see later, so they are yours.

**1. Ten researched countries at launch, not a hundred.**
A5 measured the real cost against three packs it actually wrote and sourced:
30 to 47 hours per country at the standard your brief sets, so 3,000 to 4,700
hours for a hundred. That is two to three years of one full-time researcher
before any art or engineering. The proposal is a catalogue: all hundred listed
on the map from day one, ten researched and open, ninety honestly marked, with
a visible ladder from listed to preview to open as research clears review. The
quality standard does not drop; the launch count does. The requirement that
actually matters, that no country is a template with a flag swapped, is still
met.

**2. Flags and landmarks, or a per-country motif.**
Your references 01, 03, 05 and 06 show floating islands with the Eiffel Tower
next to a pagoda. A5 argues that is the postcard view and sits against your own
anti-stereotype rule, and has designed instead a colour pair and an abstract
motif per country, with the world art pointed at reference 07's toy street: a
market shed, a terrace, a back lane with overhead cables. More distinctive in
low poly, cheaper, and it ages better. It is your call and the design is
written both ways.

**3. One spend to note.** The immigration gate is the only gate with a
non-founder approval: a legal read before release. A few thousand pounds, and
on A5's reading the best-value spend in the whole expansion. There is also a
cheaper fallback designed: one travel token, no office, no categories, no
refusal.

---

## A2 — World and art, 5 December 2026

Five suggestions from building the cutaway flat. Nothing here is built; each
line says what it adds and roughly how big it is.

**1. A camera that breathes with the action (medium, half a day).**
The in-game board shows the whole flat at once; the live camera frames about
six metres and follows the raccoon. Both are right at different moments. A
single `zoom` value that eases between "dollhouse" (whole flat, used on the
home screen, on entering a room and while a menu is open) and "close" (the
following camera, used while moving) would give us the board's composition
without losing the game camera. `HouseScene` already takes a `distance` prop,
so it is a state machine and an ease, not a rewrite.

**2. Rooms that light themselves (small, two hours).**
Each room could carry a `warmth` value in the apartment data, and the painted
light pools could fade up and down with the clock and with whether anyone is
in the room. A dark bedroom with one lit bedside lamp beside a bright kitchen
is most of what makes the founder's board feel warm, and it costs no lights:
the pools are already geometry.

**3. Furniture the player can move (large, several days).**
The flat is data and the art is built from that data, so dragging a sofa is
already a position change plus a collision rebuild. The blueprint promises
"furniture can be upgraded and repositioned". A grid-snapped drag in a build
mode would land one of the batch-two promises early and would not need new art.

**4. Seasonal and event dressing (small, a day).**
Bunting, pictures, the wall sign and the rug are all one object kind each. A
`dressing` set in content — "default", "party", "winter" — could swap colours
and swap in a few extra objects for an event. Cheap, and it makes a live game
look live.

**5. A prop sheet page in the dev routes (small, three hours).**
Every prop kind rendered on a turntable at a fixed scale, side by side, so a
new prop can be checked against the ones beside it before it goes in the room.
We found a geometry bug today only because the whole flat was on screen; a
sheet would have shown it in a second.

## From the gameplay and simulation pass (2026-12-05)

- **Roommate speech over their heads, not only yours.** The bubble queue already carries an `actorId` and the world-anchor layer can hang any DOM over any point. Once the net layer reports other raccoons, pointing a bubble at a roommate's head is an afternoon, and it is the single thing that will make the flat feel inhabited. Small.
- **A phase-change light lerp driven by `timeOfDay01`.** The sim clock already exports a 0-to-1 time of day; the scene still lights the flat at a fixed noon. Tinting the sun and hemisphere along that number makes a 36-minute day visible without any new asset. Small, and it is half of what "a day that moves" means to a player.
- **An activity log in the pause sheet.** Every event, chore, rent charge and quest already produces a written line; nothing keeps them. A scrolling "what happened in the flat" list costs an array and gives the player a reason to care about the week. Small.
- **Chores as a rota, not a free-for-all.** `CHORES` has ids and rewards but nobody is assigned. Assigning one chore per raccoon per day, with a visible rota on the fridge, turns cleaning from a button into a social contract — which is the game the founder described. Medium.
- **Interaction animations.** Every interaction already declares an `anim` hint (`sit`, `lie`, `scrub`, `reach`, `lean`, `eat`) and nothing reads it. Wiring the hints to even three extra clips would make the flat look busy rather than full of raccoons standing still. Medium, and it depends on new animation clips.
- **A "day in review" card at midnight.** Needs, coins earned, chores done, events survived, in the game's own voice. Cheap to build on what the sim already tracks, and it is the hook that makes someone play a second day. Small.

## From the A1 welcome journey pass (2026-12-05)

- **The coach mark should point at a real element, not a corner (small, half a day).** `CoachMark`
  anchors to five fixed regions, which works because the HUD layout is fixed. A `targetTestId` prop
  that measures the element and parks the card beside it would survive A3 moving a button, and it
  would let the tour highlight by dimming everything else.
- **Teach the radial wheel, not only the action button (small).** The flat's richest verb list sits
  behind the wheel and the tour never opens it. One extra step — "hold the wheel, pick a chore" —
  that clears when the player runs any wheel verb would double what a new player knows at minute
  three.
- **A first-session checklist on Home (small, a day).** Three boxes — met a roomate, did a chore,
  survived a day — ticked from the same persisted store as the tour. It gives a returning player a
  reason to open the app on day two, which rent alone does not until Friday.
- **Resume where the flat left off (medium).** The tour resumes; the flat does not. Persisting the
  sim clock and needs in the profile store, or better, letting the Colyseus room own them, means
  leaving and coming back costs nothing. The pause sheet already promises the flat keeps running.
- **Tour analytics once PostHog lands (small).** Which step people skip at, and how long the move
  step takes, is the cheapest signal we will ever get about whether the first minute works. The step
  ids are already stable, so it is one event per completion.

## From the A2 sky, cutaway and zoom pass (2026-12-05)

- **A skyline behind the balcony (medium).** The gradient is now air rather than a flat band, but
  there is nothing in it. Four or five flat-colour roof silhouettes at two depths, parallaxed a few
  pixels against the camera yaw, would set the flat in a city for about six draw calls. It is the
  cheapest remaining step towards the in-game board.
- **Per-room warmth (small).** The painted light pools now follow the hour globally. Giving each
  room its own warmth multiplier in the data — the kitchen cool, the living room warm, the bathroom
  clinical — would make the flat read as rooms rather than one lit box, with no new geometry.
- **An outline on the dissolved prop (small).** The dither cutaway is clear but silent. Painting a
  thin rim of the shadow colour around whatever is dissolving would tell the player what they are
  seeing through, which matters when it is a wall rather than a wardrobe.
- **Shadow the cutaway too (small, fiddly).** A dissolved wardrobe still casts its full shadow,
  because the shadow pass uses three's depth material. A custom depth material carrying the same
  dither would fix it; worth doing only if anyone notices.
- **A props sheet dev route (small).** `?props` laying every builder out on a grid with its name
  under it would make a visual regression obvious in one screenshot instead of eleven.

## From the A1 live-raccoon pass (2026-12-05)

- **One canvas, three views, instead of three canvases (medium).** Create mounts a WebGL context
  per pedestal. drei's `View` would put all three in one context tracked to three divs, which is
  the single biggest win available on a weak phone if the measurement on real hardware is tight.
- **A low-poly preview variant per raccoon (small, once a real device is measured).** glTF-Transform
  can decimate the three models to around 3k triangles for the shell. Only worth doing if a mid
  Android actually struggles; the files are already 340 KB each.
- **Build sliders in the flat, not only at creation (small).** The data and the store are in place;
  a wardrobe panel in the pause sheet would let a player change height and build mid-game, which is
  what the founder described when he said "you can update it".
- **A turntable record button on the character test (small).** A three second GIF of a raccoon
  turning, exported from the test screen, would be the thing to send investors rather than a
  screenshot of a still.

## From the A2 skyline and warmth pass (2026-12-05)

- **A moon and a few stars in the backdrop (small).** The shell's title screen has both and the
  flat's night sky has neither. Two more lines in the same shader, lit by the same `night` value
  the city's windows already use, and the two screens would finally be the same night.
- **Let the hour drive the window glass (small).** The flat's windows are the one surface that
  should show the city through them. A pane that took the backdrop's horizon colour, rather than a
  fixed blue, would go gold at six and navy at ten for nothing.
- **Give the cool rooms a cool shadow (small).** Contact shadows are one tint everywhere. Tying
  the shadow colour to the room's warmth, as the light pools now are, would finish the idea rather
  than leaving it half applied.
- **A second camera pitch for the balcony (medium).** It is the one room with a view and the fixed
  south-east camera looks straight over its railing into the sky. Worth a look once the zoom
  toggle lands.
- **Measure the draw calls in CI (medium).** The table in my reports is hand-run against a dev
  server. A Playwright check that fails the build when the room passes a ceiling would make it
  evidence rather than a note.

## From the A4 two-browser demo pass (2026-12-05)

- **A "someone is reconnecting" dot in the Roommates panel (small).** The server already keeps a
  dropped player's row alive for a minute with `connected: false`, and the chip now ignores them.
  A dimmed dot on their row with "back in a moment" would turn an invisible state into a bit of
  warmth, and it is one boolean that already crosses the wire.
- **Come back as the same raccoon after a reload (medium).** A refresh currently joins as a new
  session, so the old one lingers as a ghost for up to a minute. Keeping the reconnection token in
  `sessionStorage` and calling `client.reconnect` first would put the player back in their own
  body, which is what a dropped phone call should feel like.
- **A ping-coloured dot on each nameplate (small).** The HUD chip shows the local player's
  connection quality; the nameplates show nothing. One tinted dot per plate, from the same eased
  ping, would make a laggy roommate legible instead of mysterious.
- **An error boundary around the canvas (small, and a real gap).** A failed asset fetch while the
  scene is live takes the whole screen to white: there is nothing to catch it. One boundary with
  the existing friendly panel and a reload button would mean the worst case is a card, not a blank
  phone. A1 owns the shell, so this is a suggestion rather than a change.
- **A smoke test against the live URL on every deploy (medium).** The two-browser test runs against
  a local build today. Pointing the same spec at the production URL after each Vercel deploy, as a
  GitHub Action, would mean nobody has to wonder whether the link the founder has still works.

---

## 2026-12-05 — Benchmark read: the reference wallet and profile screens

The founder's side sent nine phone screenshots of a competing 3D life sim. The
brief back was: _"if this is their 10, this should be our 0.5."_ Taking that
literally, here is what I actually see in those screens, split into what we
already beat and what we do not. Each idea below says what it adds and roughly
how big it is. Nothing here is approved; the ones marked **ASK** change scope
and wait for a yes.

### Where we are already ahead

Their boot screen is a near-white page with a wordmark and "Loading your
game…". Their landing is a flat blue gradient with a cookie banner over the
fold and an empty middle. Their trait cards carry emoji. Their Personality
step ships an untextured grey capsule with a sphere for a head — a placeholder,
live, on a production screen. Our title, our character test and our flat are
past all of that. We should not spend effort re-winning this.

### Where they are genuinely ahead, and it matters

**1. Depth of the creator.** They have Head / Hair / Skin / Body / Style as a
left rail, a Face / Body toggle, face shape presets, and continuous sliders for
jaw width, cheeks, chin length, chin depth. We have three fixed raccoons plus
height and girth. Their creator takes five minutes and feels like a tool; ours
takes thirty seconds and feels like a quiz. The fix is not more sliders — it is
making the ones we have feel like craft. _In progress, this prompt (A1)._

**2. Visible liveness.** "106k active today", "87.6M visits", "401 homes",
"Elect a Governor". Before you sign up, you are told a world is running without
you. Our title says nothing. **Only ever show a number we can source** — a
faked count is a lie the founder would have to defend. _In progress, this
prompt (A1), gated on real state._

**3. Reroll and undo everywhere.** A dice control on every step and an undo in
the header. Cheap, and it is most of why their creator feels responsive.
_In progress, this prompt (A1)._

### New ideas from the read

**4. A wardrobe layer over fixed characters (medium).** The honest tension: the
founder approved three specific raccoons, so we cannot open a full
create-a-raccoon without throwing that away. The way to get creator depth
_without_ breaking the approved cast is to keep the three silhouettes and make
everything on top of them swappable — a hat, a jacket, a chain, a pair of
shades, a shirt colour ramp. Same three characters, visibly yours. This is the
single highest-value direction I can see and it is the one I would push for.
**ASK** — it changes what the founder sees.

**5. A character sheet instead of a character card (small).** When you finish
the creator you currently get dropped into the flat. Give the last step a
moment: the raccoon turns once on his stage, his name, his two traits and his
build land as a sheet, and _then_ the door opens. First impressions are made of
moments like this and it costs one screen.

**6. Depth-of-field and a held pose on the title (small).** The title raccoon
stands still. Give him an idle that occasionally does something — adjusts the
shades, scratches, looks at the camera — on a long random interval. The
difference between "a model is loaded" and "someone is in there" is about four
seconds of animation. _Partly covered by A2 this prompt._

**7. A thirty-second first session (medium).** Their flow is landing → signup →
account → sim → personality → in. Five screens before anything happens. Ours
should get a brand-new player **into the flat moving a raccoon inside thirty
seconds**, with the creator available but skippable behind a "I'll pick later"
that assigns one and lets them change it from the pause menu. The best demo is
the one where the founder is playing before they have finished reading a screen.
**ASK** — it reorders the approved flow.

**8. A shareable moment (medium).** Their landing leans on social proof they
collected over time; we have none and cannot fake it. What we _can_ do is make
the game produce something worth posting: a framed end-of-week card — your
raccoon, the rent you did or did not make, one funny line about how the week
went — rendered from the real save, saveable as an image. That is how the
social proof gets earned rather than claimed. **ASK**.

**9. Sound on the first tap (small).** iPhone audio unlocks on the Play button
(CLAUDE.md §3). That unlock is a free opportunity: the first sound a player ever
hears should be the game's signature, not a UI click. One warm chord under the
title as it unlocks.

**10. Kill every screen that can be reached but has nothing in it (small).**
Before the founder's hands are on this, walk all fourteen routes and make sure
none of them is an empty shell with a heading. An empty Friends list is fine if
it says something in the game's voice; a bare heading is the thing that makes a
product look unfinished, and it is exactly the mistake the competitor made with
their grey capsule.

## From A3, 2026-12-05 — now that the flat runs itself

- **Relationship screen.** Trust and warmth per roommate already exist in
  `packages/sim/src/ai/memory.ts` and nothing shows them. A row per raccoon
  with a warmth bar and the last thing they held against you. Small.
- **Let a roommate ask you for something.** The agents can want things; they
  cannot yet ask. "Can you get the bins? I did them twice." A request that
  expires, pays warmth, and costs warmth when ignored. Medium.
- **Grudge as a visible mark.** A small icon over a roommate who is holding a
  grievance, so the player can read the flat's mood without opening anything.
  Small.
- **Coarse ticking when nobody is watching.** The sim already integrates needs
  linearly, so a flat with no player could step once a sim minute and agree
  exactly with the fine path. Needed before a server holds many rooms. Medium.
- **Bedroom B is sealed.** Furniture has narrowed its doorway below the
  collision radius: no raccoon, player included, can get in. Worth a standing
  test that every room is reachable from a spawn point. Small, and it is a
  bug as much as an idea.

## From the stage pass (2026-12-05, A2)

- **A "hold to inspect" on the character test.** Press and hold and the
  turntable stops, the key light swings round and the camera eases in on the
  chain and the glasses. The parts the founder cares about are the parts a
  still frame shows worst. Small.
- **Bake the stage sweep per character.** The Bill-Payer's greys want a
  cooler centre of light than the Boss's browns; one colour triple per
  character in `STAGE_BACKDROP` would cost nothing and make each of the three
  look deliberately lit rather than lit the same. Small.
- **Give the pose system a second slot: a reaction.** The same bone-bending
  that makes three stances could lay an "annoyed", "pleased" or "asleep on
  his feet" over the walk and idle in the flat, from the needs the sim
  already tracks. Medium, and it is most of a personality system.
- **Screen-space occlusion for the cutaway, instead of a tube.** The kitchen
  counter still stands solid across the bottom of a phone screen because it
  is below the line from the camera to the player and a cone wide enough to
  catch it eats half the room. The right rule is "dissolve what is in front
  of the player in screen space", which needs the player's clip position in
  the prop shader: one more uniform, and it would retire `nearFlare`. Medium.
- **A still of the flat per time of day behind the title.** The baked
  backdrop is one evening render. Three (morning, evening, night) chosen by
  the device clock would make the first screen feel like a place that keeps
  its own hours, for about 100 KB. Small.

## From the component kit and the depth pass (5 December 2026)

1. **A sound on every press.** `Button` and `MenuRow` now have a real pressed
   state but make no noise. A short wooden click on press and a softer one on
   release would do more for how finished the game feels than any further
   visual work. Small: one hook, two samples, howler is already in the stack.
2. **Visual-regression over the component gallery.** The gallery at
   `apps/client/src/ui/gallery/` renders every component in every state. A
   Playwright run that diffs it would make an accidental change to a shared
   token fail loudly instead of being noticed three screens later. Small.
3. **Arrow keys across an `OptionTile` grid.** A roving-tabindex wrapper, so
   a picker is one tab stop and the arrows move within it, which is how a
   native radio group behaves. Medium, and it is the right way to do the
   character picker on a keyboard.
4. **A dismiss gesture on `Toast`.** Swipe it away rather than waiting.
   Small.
5. **Nearest-object-first is not always what you want.** The verb sheet now
   groups everything in reach, but if you are standing between the sink and
   the cooker the order is decided by centimetres. Worth trying: order by
   what the player's raccoon is facing, not by distance. Small, and it is
   the kind of thing nobody notices until it is right.

## 6 Dec 2026 — from the deploy pass

- **A deploy smoke test in CI.** The script written for this pass (serve `dist`
  on a static port, load all five viewports, fail on any console error) took
  ten minutes and caught the source-map leak. Run it on every push so a broken
  or bloated build never reaches the founder. Small.
- **A build-size budget that fails the build.** CLAUDE.md sets 8 MB for first
  load, but nothing enforces it. Fail `build:web` when `dist` grows past a
  number in `packages/content`. The 12 MB build sat there unnoticed. Small.
- **Draco or meshopt on the three raccoons.** They are 1.04 MB of the 3.7 MB
  deploy, uncompressed. glTF-Transform is already in the stack per §7, and
  this typically cuts them by 70%. Medium.
- **Split the `three` chunk.** 818 KB minified is the single biggest file and
  it blocks first paint. Loading the loaders and controls on demand would get
  the title screen up noticeably sooner on a phone. Medium.
- **A `/health` page on the client.** One route that prints the commit SHA and
  whether `server.json` resolved. Makes "is the founder on the new build, and
  is Railway wired?" a glance instead of a conversation. Small.

## 6 Dec 2026 — from the interface and game-feel pass

- **A sound for the fridge is not the same as a sound for a win.** The set is
  now eleven generated sounds and they all come from the same two oscillators.
  A short pass with a proper synthesis recipe per family — wooden for the
  flat, glassy for money, brassy for goals — would make the game sound like
  somebody designed it. Medium.
- **Reduce-motion and haptics belong on the Settings screen.** The plumbing
  is in (`setHapticsEnabled`, `data-motion="reduced"`); it needs two rows and
  a line of copy. Lane B's screen, ten minutes. Small.
- **A `useSpring` for numbers that matter.** `useCountUp` eases linearly to a
  target; a reward would land harder with a spring that overshoots and
  settles, matching `--ease-pop`. One hook, used by coins, XP and meters.
  Small.
- **Toast priority and a queue.** Three show at a time and the rest are
  dropped from view. A priority field in the store would let "Rent is due" cut
  ahead of "Saved", and a queue would show the overflow rather than lose it.
  Small, but it is Lane B's store.
- **A single `feedback` call on the sim's own events.** Right now the HUD
  wires sounds per component. A table mapping each `SimEvent` kind to a
  `FeedbackKind` would mean a new chore or a new prank gets its sound for
  free, and the whole game could be re-voiced from one file. Medium.

## 6 Dec 2026 — Lane B, second pass

- **Tap a receipt to see the thing that caused it.** The ledger now records
  every move of the jar with a time and a label. Carrying the `SimEvent` id
  alongside the amount would let a receipt open the event's own line — "The
  landlord knocked. 09:12. -1,200" — and turn the recap into a diary. Medium.
- **A season that ends.** The leaderboard holds seven days and calls it
  Season 1. Four leases, then a closing card with the best week, the worst
  day and a keepsake badge on the profile, gives the game a reason to come
  back next month. Medium.
- **Spend the lease report card.** The week card ends on "Next week" and
  nothing else. One choice there — pay rent early, stock the kitchen, throw a
  party — would make the week's earnings mean something before the next day
  starts. Medium, needs a sim rule.
- **Handedness properly, not just the stick.** The setting exists and the
  stick honours it; the HUD action cluster does not move. Doing the whole
  thumb zone as one mirrored layer — stick, actions, emotes, the quest card's
  side — would be a real accessibility feature rather than a toggle. Small
  once the HUD owner agrees the layout.
- **An offline day.** Everything the recap needs is already persisted. A
  short "while you were out" card on Home — what the roommates did, what the
  flat cost — would give the game a reason to be opened at breakfast. Medium.

## 6 Dec 2026 — from the greeting fix and the flat's opening minutes

- **Start the roommates where they live, not in the hall.** `createAgents`
  seats everyone on the apartment's spawn points, which all sit inside a metre
  of the front door, so at second zero the player is standing in a huddle of
  raccoons and can finish "Meet the Roommates" with two taps before walking
  anywhere. `RoommateDef` already carries `bedObjectId`, so each one could
  start at their own bed instead, and the opening quest would become what its
  title promises: a tour of the flat where you find two strangers in their
  rooms. I did not ship this because it changes the first ten seconds the
  founder sees and the spec does not settle it. **I recommend it.** Small
  change in `createAgents`, needs a look at whether an agent pathing out of a
  bedroom at t=0 ever wedges in the doorway. Small.
- **A "met" mark on the nameplate.** Now that greeting is a deliberate act,
  the plates are the obvious place to show who you have already said hello to:
  a small tick beside the name, or the name in jade once met. It would turn
  the opening quest into something you can read off the room instead of off
  the card. Lane C's plate, half an hour. Small.
- **Quest progress on a phone.** `hud/QuestCard.tsx` deliberately drops the
  progress bar below 768px — the comment is right that the flat is the game —
  but it means the main target device shows no sign that a greeting counted
  except the speech bubble. A "1/2" counter in the condition line costs no
  height and no furniture. Small.
- **Let the player start a conversation, not just a greeting.** The greet
  button is a one-shot: say hello once and the roommate is met for good. The
  same button could stay, becoming "Chat" afterwards, and pull from the speech
  tables the agents already use — a cheap way to make the flat feel inhabited
  rather than populated, and it reuses `packages/content`'s lines rather than
  needing new ones. Medium.
- **A reachability test in CI for every quest.** The opening quest shipped
  three times in one day in a state where it could not be completed, and every
  unit test passed each time. `packages/sim` can afford a test per quest that
  drives a scripted player through the real flat and asserts the quest reaches
  `done` — slow, deterministic, and it would have caught all three. Medium,
  and it is the single highest-value test this project could add.

## 6 Dec 2026 — Lane B, queue 3

- **Teach the third thing: needs.** The two control tips work because they
  clear on the deed. A third, fired the first time a need drops under a
  quarter — "Hungry. The fridge is in the kitchen." — would finish the job
  without a tutorial. Small.
- **A real friends list behind `/health`.** The server already knows which
  flats are open and how full they are. Listing them with a room code and a
  Join button turns "Who is about" from a count into the multiplayer front
  door. Medium, needs a server route per room.
- **Chore of the day.** The Destinations list now shows what the flat holds.
  Picking one each morning, worth double, would give a player a reason to
  open the app before the rent is due. Small, one sim rule.
- **Pause should pause.** The sheet stops the player, not the clock. Holding
  the sim while the menu is open, and saying so, would make leaving mid-day
  feel safe rather than costly. Medium, and it is Lane A's clock.
- **Grade lines by what actually happened.** The three lines per band read
  well, but a line that names the day's worst moment — the burnt dinner, the
  missed bin — would land harder. The ledger already records the events.
  Medium.

## 6 Dec 2026 — Lane C, second pass

- **A compass ring for the whole flat, not just the quest.** The off-screen
  arrows built for the opening quest could serve any "where is it" moment:
  the bin that needs taking out, the roommate who owes you money, the event
  that just fired in another room. One component, a list of world points
  with a colour and a reason, and a rule for how many may show at once.
  Medium; the arrow layer already exists.
- **Let a nameplate carry a mood, not only a job.** The plate says
  "Working"; it could also carry a small face or colour for how that is
  going — fed by the roommate's needs, which the sim already tracks. It is
  what turns three labels into three characters. Small.
- **Speak the room, not only the raccoon.** Footstep surfaces are in; the
  next step is a quiet room tone per room (kitchen hum, bathroom tile echo)
  that cross-fades as you walk through a doorway, and a short reverb send on
  the bathroom. Medium, and it would make the flat feel built rather than
  drawn.
- **A phone layout mode for the HUD, chosen once rather than patched.** Four
  separate media queries now move the needs panel, the cards, the action
  button and the quest card on narrow screens. One declared phone layout —
  what lives in the top strip, what lives in the thumb corners, what is
  dropped — would be easier to hold to and easier to review against the
  boards. Medium.
- **A screenshot test that fails on overlap.** Every HUD collision this pass
  (pause over needs, quest card over the player, stick over actions) was
  found by eye or by a one-off script. A Playwright test that walks a list
  of HUD boxes at the five sizes and fails when two that must not touch do
  would catch the next one before a human sees it. Small, and it pays for
  itself immediately.
- **Decide the first-load budget, then hold it.** CLAUDE.md asks for initial
  JS under 450 KB gzipped; the build ships 460 KB, and 335 KB of that is
  three.js plus the animation data for the rotating raccoon on the title
  screen. I measured a fix and reverted it, because the raccoon needs that
  code and deferring it bought nothing (the numbers are in `docs/TODO.md`).
  Two honest ways out, and this one is yours: **raise the line to 500 KB gz**
  and keep the raccoon — my recommendation, it is a game and the raccoon is
  the first thing that says so — or **bake the title raccoon to a still
  image** and get back under 450 KB with 335 KB to spare, at the cost of the
  one moving thing on the first screen. Either is small to do; the choice is
  what matters.

## 6 Dec 2026 — Lane C, third pass

- **Put the overlap test on every HUD change, not only the flat.** The same
  data-driven rules would cover the shop, the map and the settings sheet: a
  list of pairs per screen, one spec. Small, now that the first one exists.
- **A layout contract instead of media queries.** The HUD now has rules in
  CSS and matching numbers in the test (thumb corners, the stage). Those
  numbers should be tokens both sides read, so moving a corner moves the
  test with it. Small.
- **Name every wait in the game, not just the kit.** `LoadingState` exists;
  the places that still show a bare ring are outside this lane. A pass over
  them would make slow connections feel handled rather than broken. Small.
- **The day's turn deserves more than the pill.** The bell and the icon roll
  are in; the room's light changing with it — warmer at dusk, blue at night
  — is the other half, and it is the single biggest thing left for how the
  flat feels. Medium, and it is Lane A's lighting.

## 6 Dec 2026 — Lane B, queue 4

- **Make a bought thing do something.** A consumable should move a need:
  noodles fill hunger, coffee buys back energy, the biscuit tin is a slow
  snack. That needs a `use item` intent in `packages/sim` and a line in
  `localGame.ts` to apply it, so it is somebody else's lane — but it is the
  difference between a shop and a shop screen. Small in code, large in how
  the economy reads.
- **Keepsakes should appear in the flat.** The plant, the rug, the lamp and
  the speaker are props the room already knows how to draw. Owning one
  putting it in the room is the strongest reason to spend coins we could
  ship this week. Medium, and it is Lane A's scene.
- **Let the player pick the start hour on a new save.** Two in the afternoon
  is right for a demo; a player starting a real week might want the morning.
  One segmented control on the create screen, one field on the profile.
  Small.
- **A second e2e like the greeting one, for the day's end.** Finish a day,
  assert the recap appears with a grade and the jar's receipts add up. The
  opening-quest spec proved the pattern works; the recap is the other thing
  a founder will click. Small.
- **Say what an item does before it is bought.** Each tile shows a joke and a
  price; once items have effects, the effect belongs on the tile beside the
  price, in the same place every time. Small, and it should land with the
  effects themselves.
- **Attack the server on purpose, in a committed test.** The room-creation
  hole this session was found by sending eight requests at the matchmaker by
  hand, and the reservation registry that closes it is unit tested — but
  nothing in CI sends the attack itself. A small suite that boots the server
  on a spare port and tries the things an unfriendly client would (houses
  under invented codes, a code claimed twice, the create limit, a flood of
  messages, a message from a strange origin) would turn a one-off afternoon
  into a standing guarantee. Medium, and it is the difference between "we
  fixed it" and "it stays fixed".
- **A rate limit the matchmaker actually sees.** Express cannot gate
  `/matchmake`: Colyseus answers it first, measured. Either wrap the
  controller's invoke path or put the limit in front of the process. Worth
  deciding before launch, because it is the only unbounded route left and a
  four-letter code space is small enough to walk. Small once the approach is
  chosen.
- **Say the room code out loud, once.** The server mints it now, so the host
  learns their code from the server rather than from their own browser. That
  is the moment to make something of it: the code arriving as a little
  stamped-on-the-door animation, read aloud by the HUD, copyable in one tap.
  It is the one piece of text a player has to give to a friend, and right now
  it appears in the address bar. Small, and it is the first thing two people
  playing together will touch.

## 6 Dec 2026 — Lane B, queue 5

- **Keepsakes standing in the flat (scoped).** The plant, the rug, the lamp
  and the speaker should appear in the room once bought. The data and the
  state are small and mine: a `KEEPSAKE_SPOT` table in `packages/content`
  giving each keepsake item id a room, a position and a facing in Flat 3B,
  and `profile.owned` already says what is owned, so nothing new has to be
  persisted for a first pass. What I cannot write is the other half, in
  `scene/`: a component that reads the owned list and draws those props at
  those spots, using the prop meshes the room already has. Two further
  steps once that exists, in order: an interaction on the ones that deserve
  one (the lamp is a light, the speaker lifts social), and letting the
  player choose the spot instead of the table. Medium, and it is the
  strongest reason to spend coins we could ship this week.
- **A need the shop cannot reach.** Hygiene has no consumable. A bar of soap
  or a dry shampoo would complete the set and make the shower less of a
  chore gate. Tiny: one entry in `SHOP_ITEMS` with a `use`.
- **Show the effect before the coins are spent.** The shop tile says a joke
  and a price; now that items do something, it should say what, in the same
  place on every tile, the way the pocket rows do. Small.
- **A fast-forward for demos, not for players.** The e2e cannot watch a day
  turn because a day is 36 real minutes. A dev-only time scale on the loop
  (behind `import.meta.env.DEV`, off in any build a player sees) would let
  the suite test the rollover, the recap and the rent falling due for real.
  Small, and it would retire the biggest untested chain in the project.
- **One honest spelling sweep.** The 5 Dec decision makes the in-world word
  "roomate". Nine player-facing strings had drifted back to "roommate" and
  are fixed, but the internal identifiers (`roommatesMet`, `roommates-met`,
  `roommate-stack`) still use the ordinary spelling, as that decision
  allows. Worth one rename pass when the fleet is idle, so a new engineer
  does not re-learn which spelling goes where. Small but wide.

## From Lane C's fourth pass

- **One red, not two.** Reference 04 spends its whole saturation budget on a
  single small red plant pot; our flat spends it on a sofa that fills a third
  of the phone frame. Muting `PALETTE.fabric` toward a dusty terracotta and
  moving the loud red onto one small prop would make the room look designed
  rather than lit. Half a day, and it changes what the founder sees, so it is
  a proposal and not a change.
- **A ceiling, or a cut that reads as one.** Reference 05 closes the room with
  a greige ceiling plane and reference 03 shows neutral dark beyond the cut
  walls. Either would end the sky band. Small in `scene/`, large in how
  finished the flat looks.
- **Doors that change the sound, not just the tone.** The room tone already
  cross-fades; a closed bathroom door could also low-pass everything outside
  it, which is one more node on the send and makes a shut door mean something.
- **A tap you can leave running.** The bathroom bed has two drips a loop. If
  the sink interaction left the tap on, the drip could become a run, the
  reverb could open, and a roommate could shout about the water bill. Cheap
  audio, good comedy.
- **Film every flourish.** The hour turn only revealed its blank frame once it
  was photographed frame by frame at 85 ms. A small `docs/screens` convention
  of eight-frame strips for each animation would catch the next one.

## From Lane C's fifth pass

- **Health is coral, and so is an empty bar.** The HUD board gives Health a
  red fill, and a need in its critical band is now also red. The mark and the
  label colour keep them apart, but a different hue for Health — or a
  different treatment for critical, such as a hatched fill — would be
  cleaner. Small, and it touches the founder's board, so it is a proposal.
- **A need that is about to cost should say what fixes it.** The bar knows it
  is low; the flat knows where the fridge is. Tapping a low bar could put a
  marker over the thing that fixes it. Half a day, and it turns a warning
  into a verb.
- **The curtain could carry the day's first line.** It is up for about a
  third of a second with nothing on it. One line of the flat's own copy, the
  way the boot screen does it, would make the wait feel authored.
- **One sound budget, written down.** We now generate 28 sounds. A short
  table of what each is for and how loud it sits, beside the recipes, would
  stop the set drifting into noise as it grows.
- **Film every transition, not just flourishes.** The strips found the HUD
  painting on a void, which nobody had seen at speed. A committed Playwright
  job that strips the six main route changes on every push would catch the
  next one before a tester does.

## 6 Dec 2026 — Lane A, from the re-audit and the night's measurements

- **Three visual calls that are the founder's, not mine.** Each is a dated
  decision on one side and a reading of the references on the other, and each
  is the most visible thing in its part of the frame. (1) The steel-blue sky
  band and its city above the cut walls: references 03 to 06 show an enclosed
  room, a greige ceiling, or neutral dark beyond the walls — none shows sky —
  but the backdrop is a dated 5 Dec decision and the city matches the title
  screen. (2) The cap rail at 1.6 m on a 2.6 m wall, which is 62% of its
  height; `docs/VISUAL_TARGET.md` sources that number from reference 04 and a
  second reading puts the rail at 45 to 55%. I could not reproduce either
  figure from the image: every column I sampled runs through a plant or a
  chair. (3) The camera pitch, about 45 to 50 degrees, which matches
  references 03 and 05 and is steeper than 04. One number each, in
  `packages/content`; each is a ten-minute change and a different-looking
  game. Small as work, large as a decision.
- **The living room is not under-furnished; it is tightly framed.** It carries
  thirty objects — a table and four chairs, a sideboard, a shelf, three
  plants, bunting, a sign, clutter on every surface — and a review of the
  screenshots counted six, because the rest are outside the camera. Worth
  knowing before anyone adds props: the fix for "it looks half furnished"
  is the camera, not more furniture. Medium, and it belongs with the pitch
  decision above.
- **Make the e2e suite say which server it needs.** Tonight's full phone
  sweep reported eleven failures against a static build somebody had left
  serving on the port, because the dev-only query routes do not exist in a
  build and the multiplayer specs want a game server. Every one of those
  failures was the harness, not the game, and finding that out cost half an
  hour. Each spec should declare what it needs — `dev`, `server`, or neither
  — and skip with a one-line reason rather than fail. Small, and it pays for
  itself the first time it fires.
- **A seeded screenshot route for the flat.** Every visual check tonight
  needed the game driven to the flat first — a profile seeded into
  `localStorage`, a hash navigation, a wait on the canvas — which is most of
  the cost of a screenshot and all of the flakiness. A dev-only route that
  takes a seed, a time of day and a camera and renders the flat with no HUD
  would turn a visual regression check into one `goto`. Small to medium, and
  it would have made all three decisions above a side-by-side instead of a
  paragraph.
- **Attack the server in CI, not by hand.** The room-code hole was found by
  running the built server and firing invented codes at it, and the fix is
  guarded by unit tests on a pure registry — which is the right place for the
  rule, but nothing in CI would notice if the route stopped applying it. A
  committed spec that starts the real server and tries the attacks that
  worked (an invented code, a code claimed twice, a stale reservation, a
  create from a stranger's origin, the cap) would. Medium, and it needs the
  server in the e2e harness, which the item above also wants.

## From Lane C's sixth pass

- **The joystick should look like a control.** It is a 34% panel wash with a
  14% border over a pale wooden floor. A darker ring, or a thin gold arc that
  fills as the stick is pushed, would make it read as a thing you hold rather
  than a smudge. Tiny, and it is the first thing a player touches.
- **A side rail at desktop, not a bottom bar.** The tab bar is correct now,
  but at 1440x900 it still lies across the floor of the room. A vertical rail
  down the right edge would hand the room back and use the landscape width
  the way section 3 asks for. Half a day, and it changes the founder's board,
  so it is a proposal.
- **Publish every projected point, not just plates.** `overlay/placements.ts`
  now carries the numbers for one kind of anchor. If the projector published
  all of them, the de-clutter pass, the off-screen arrows and anything later
  that needs to know where a thing is on screen would share one source and
  the HUD would never touch the DOM for geometry again.
- **A frame budget in content, beside `RENDER_QUALITY`.** The ladder now
  lives in content. The next number that belongs beside it is the triangle
  and texture budget per raccoon, so the asset pipeline and the renderer are
  held to the same figure written in one place.
- **Film at the small phone first.** The 360x780 strip found the stranded
  pause button that the 390 strip did not. The smallest target is where a
  layering mistake shows first; it should lead the screenshot pass, not
  follow it.

## 2026-12-06 — Lane B, after the truth passes

- **A pseudo-locale, behind the dev query flags.** `t()` takes variables
  now, so `?locale=pseudo` could return every line padded and accented
  ("Ðáý 3 ⟩⟩"). One afternoon, and it shows every clipped pill and every
  sentence still typed into a screen without waiting for a translator.
- **A contrast palette worth the name.** High contrast currently moves the
  weakest text from 4.9:1 to 5.2:1. A second token set that takes body text
  past 7:1 and thickens the panel outlines would make the setting worth
  switching on. Half a day, and it touches `styles/`, so it is a proposal.
- **A save-health line in Settings, not only a toast.** The notice tells a
  player once that this browser will not keep tonight. Settings should also
  say it in a quiet row, since the toast is gone by the time they wonder
  why yesterday is missing. Two hours.
- **One staging helper for the card bands.** The recap stages four bands by
  hand with a timer per band, and the footer bug came from doing the same
  trick in CSS twice. A `useStagger(count)` hook plus one `.stagger` class
  would hold the pattern once for the recap, the week card and anything
  later. Two hours.
- **A seat-reservation test on the server, not only in the browser.** Four
  reservations fit and the fifth is refused — that is one `fetch` loop
  against the matchmaker and it takes a second, where the browser version
  takes four software-rendered pages and two minutes. Keep the browser test
  for the message the fifth player sees; measure the seats in Node.

## From Lane C's seventh pass — the thing in the pack that embarrasses me most

Open `contact-desktop-1440x900.png` and look at eight tiles in a row:
Leaderboard, Friends, Inventory, Stats, Settings, Profile, Events, Shop.
Every one is a phone-width column parked in the middle of a 1440px window
with a third of the screen empty on each side, and a tab bar stretched the
full width underneath it like a shelf nobody put anything on. It is the
single clearest sign in the pack that this was built on a phone and then
let out at other sizes, and section 3 asks for the opposite: use the extra
room, do not centre a phone in it.

It is not a hard fix and it does not need new screens. Three changes would
carry most of it:

- **Two columns past 1000px.** The list on the left, the detail or the
  empty state on the right. Friends, Leaderboard and Events are already
  shaped like that; they just never split.
- **A side rail instead of a bottom bar** on wide screens, which also fixes
  the in-flat bar still lying across the floor of the room.
- **A width for the reading column**, so Settings and Profile stop at a
  comfortable measure instead of a phone's 390px, and the cards grow into
  the space they are given.

Half a day each, no new art, and it is the difference between a demo that
looks like a phone game someone opened on a laptop and one that looks made
for the screen it is on.

## 2026-12-06 — from the wide-layout queue (Lane C)

- **The rail should carry the wordmark and the coin chip.** It is 216px of
  night with five items in it and a lot of nothing under them; the brand at
  the top and the purse at the bottom would make it a frame rather than a
  list. Small.
- **Settings and Profile keep their rail.** They are the only wide screens
  with no navigation, so the whole frame jumps 216px when you open them from
  Home. Same rail with nothing lit, or a "Back to Home" item above it. Small.
- **A first-run panel for the three empty screens.** Stats, Leaderboard and
  Inventory are honest but bare on a laptop at day zero: one card that shows
  what the first day will put there would fill the frame with the promise
  instead of the void. Small, copy only.

## 2026-12-06 — the transition seam, for Lane D to agree before either of us builds (Lane C)

This is the proposal the brief asked for: how a place is addressed and how
a transition is requested. Nothing below is built yet — it is written down
rather than coded because building either half against a guess is how two
lanes end up with two seams.

- **A place is a `PlaceDef`, addressed by an opaque `PlaceId`.** `PlaceDef`
  is the shape `ApartmentDef` already has: width, depth, cellSize, rooms,
  walls, objects, spawn points. The flat is `flat-3b` today, so the type is
  a rename, not a rewrite, and Lane D's graph can mint whatever ids it
  likes as long as they are strings.
- **A boundary is data, not code.** `{ id, from: PlaceId, objectId, to:
PlaceId, arriveAt: { x, z, facing } }`. The door in the flat and the
  flat's door on the landing are two boundaries, declared as a pair. A
  stair, a street corner and a lift are the same record with different
  ids — which is the generality the brief asks for.
- **A transition is requested by the ordinary interaction path.** The verb
  on the boundary object routes through the walk-up that now exists:
  approach, turn, the clip, and on completion the travel effect. No second
  input path, no special-cased door.
- **Two modes, and the mode is a property of the pair.** `contiguous`: both
  places are in one coordinate space, so walking through the doorway is the
  whole transition and nothing is repositioned — this is the honest one and
  the one the landing wants. `jump`: the places are separate spaces, so the
  world under the player is swapped and they are placed at `arriveAt`,
  still walking, camera still following. Streaming needs the second; a
  building's own floors can use the first.

Four things in the way, none of them in Lane C's files, all of them small:

1. **The front door blocks its own doorway.** `door-front` is `solid` and
   sits across half of the 1m opening in `wall-west`; the clear gap left is
   0.5m against a 0.6m body. Nobody can walk out of Flat 3B today. The door
   has to stop colliding while it is open, which means the obstacle set has
   to be rebuilt when it swings.
2. **The arena is 0-based.** `buildObstacles` fixes the arena at
   `0..width, 0..depth` and `buildNavGrid` samples from the origin, so a
   contiguous place _outside_ the flat's west wall sits at negative x and
   cannot be walked or pathed. Either those two learn an origin, or joined
   places are translated into one 0-based space.
3. **The scene draws one hardcoded flat.** `HouseScene` names `FLAT_3B` for
   its rooms, its lighting anchors and its camera; `warmth.ts` builds its
   table from the flat's rooms. A second place needs that to come from the
   current place instead. Lane A's files.
4. **`RoomId` is a closed union** of the flat's nine rooms, so a landing and
   a stairwell need two more ids before they can be authored at all.

- **The door's leaf moved on 2026-12-06.** Lane A gave it the hinge group
  with `{ node: NODE.frontDoor, pivot: [0, 0, -d / 2] }` — the thin axis is
  x and the handle is on +z, so the hinge is the −z edge, not the
  `[-w / 2, 0, d / 2]` first written here. The remaining half was in the
  apartment data: `Scenery` only keeps a part out of the merge when the
  object declares verbs, and `door-front` declared none. With
  `verbs: ['open', 'close']` and an `interactAt` in the hall it swings.
  Kept below for the record of what was wrong.

- **The door's leaf did not move.** `PropAnimator` has swung any prop with
  a `door` child group since A2, and the fridge and the washing machine use
  it. `walls.door` builds the front door as one static slab with no such
  group, so the one door in the game that a player will try to open is the
  one that cannot. One line in Lane A's `kinds/walls.ts` — the leaf and its
  handle given `{ node: 'door', pivot: [-w / 2, 0, d / 2] }` — and the
  swing works with no further change anywhere.

## Lane B — the shell screens, after the shop, wardrobe and map pass

Five, cheapest first. None is in flight; all need a yes.

1. **The shop takes orders you cannot afford yet.** A "put it by" list: tap
   a thing you cannot pay for, it is remembered, and the home screen says
   how many chores it is away. Turns a locked price into a reason to do the
   washing up. Half a day: one list in the profile, a line on two screens.

2. **A gift is the fastest way to move a bond.** Giving a roommate something
   out of your inventory is one action, and `relationships.ts` already has
   the band arithmetic to move. It makes the shop, the inventory and the
   friends screen one loop instead of three. A day, plus whatever the sim
   wants for the hand-over animation.

3. **The wardrobe wants an outfit you can name and go back to.** Three
   saved sets, swapped in one tap. Cheap now (the outfit is six strings in
   the profile), expensive to retrofit once there are forty wearables. Half
   a day.

4. **Ranks should be a week, not a number.** The recaps are already stored
   per day; a seven-bar strip under the score showing which days earned it
   turns a score into a story and shows the player what to change tomorrow.
   Half a day, no new data.

5. **A tier should pay out.** `RANK_TIERS` already names an `earns` line per
   tier and nothing reads it. Unlocking a shelf in the shop at each tier
   gives the ladder a point and gives the catalogue a shape. A day, and it
   needs a decision on which items sit behind which tier.

## 2026-12-06 — Lane D, the world

1. **Shopfront signage that says what a shop is, without a word.** Each
   generated shophouse already rolls a sign colour; give the sign a small
   emblem from a dozen shapes (loaf, cup, shirt, spanner) tinted by trade, so
   a player reads a street at a glance and remembers where the baker is. One
   instanced quad per sign, no text, no language, no download. Half a day.

2. **A district minimap drawn from the layout, not from an image.** The
   generator already knows every street, block and landmark; a canvas drawing
   of them is a few hundred lines and is always correct, where a drawn map
   goes stale the moment a seed changes. It also gives the map screen
   something real to show for the first time. One day.

3. **Traffic on a spline, and a cab that actually arrives.** Streets are
   already centre-lines. A vehicle that drives one, stops at a kerb and waits
   for a raccoon turns the cab fare from a menu choice into a thing that pulls
   up — and it is the same instanced mesh the parked cars already use. Two to
   three days, and it should wait until the market loop closes.

4. **Weather as a palette and a density, not a particle system.** Rain on a
   phone is expensive; a wet street is not. Darkening the road colour, cutting
   the pedestrian count, moving the crowd under the awnings and putting a
   sheen band on the pavement reads as rain for almost nothing, and it makes
   the park genuinely worse in bad weather, which the world areas document
   already asks for. One day.

5. **A "stand here and look" camera for arrival moments.** The first seconds
   in a new district are the payoff of travelling to it. A short, scripted
   framing on arrival — the street, the market hall, the crowd — costs a
   camera path and nothing else, and it is the cheapest way to make a
   destination feel like a destination. Half a day, and it needs Lane A's
   camera rig rather than mine.

## 2026-12-06 — from the wallet and profile pass (coordinator)

- **A receipt you can argue with.** Tap any line in the Trail and get the
  thing it bought, where it was bought, and a Buy another button. It turns the
  history from a list into a way back into the shops. Small: the owned line
  already records what was paid.
- **Shared standing jobs.** Rent is one bill split three ways; let a player
  put a standing job on the flat rather than on themselves, so the Trail shows
  "your third" and a roommate's missed share is visible to everybody. Medium,
  and it makes the flat a real household rather than three wallets.
- **The lookalike warning as a social moment.** When the guard catches a
  near-miss handle, offer "did you mean tinroof?" with the trusted player's
  look beside it. The check already knows who it thinks they meant. Small.
- **Mileposts as a shareable card.** Lights Out and a passed Milepost both
  already produce a small, honest summary; render either as one image a player
  can save. It is the cheapest marketing a life sim has. Medium.
- **Papers as the gate on the whole world.** The document model unlocks
  permissions that nothing checks yet: make the airport desk, the job board
  and the bank actually ask. It turns paperwork into the spine of progression
  instead of a list. Medium, and it needs Lane D's places.

## 2026-12-06 — from the money screens (Lane E)

- **Split a bill straight into three Asks.** `splitEven` and `splitByWeight`
  are built and tested and nothing on screen calls them. A "split it" sheet on
  the Ask screen — pick the flat, type the total, send one request each — turns
  the most common argument in a shared flat into three taps. Small: the rules
  exist, it is one sheet and a loop over `askFor`.
- **The Trail as the way back into the shops.** Every `spend` line knows what
  it bought. Put "buy another" on the line sheet when the note matches a
  catalogue item, and the history stops being a list and becomes a shortcut.
  Small.
- **A goal you can see in the flat.** A named goal with an `itemId` already
  points at a real object. Show its ghost in the room it would stand in, filling
  in as the Stash fills, and saving stops being a number. Medium, and it needs
  the placement work.
- **Standing jobs on the Jar.** `StandingOrder` is written, tested and
  invisible. A "what goes out on its own" panel under the balance — rent, the
  transit pass, anything repeating — with the next one due is the single
  clearest thing a money screen can tell a player. Small.
- **A guard that learns the flat.** `reviewSend` takes a blocked list the
  client always passes empty. Wire it to the friends list, and add the three
  roommates as known contacts on move-in so a first send to a roommate is not
  treated as a stranger. Small, and it makes the stranger warning mean
  something the first time it fires.

## 2026-12-06 — from the Den (Lane F)

- **One card at the end of a day, not two.** The flat's grade card and Lights
  Out both land when a day turns, and they say overlapping things. Lights Out
  is the name the lexicon gives that moment; folding the grade, the week's
  report card and the night's lines into it would make the end of a day feel
  like one beat instead of two. Medium, and it is the founder's call because
  it retires a screen he has already seen.
- **A semantic text token, so a true light interface is possible.** `--c-cream`
  is the page's text and the on-colour of every saturated fill. Split it into
  `--c-text` and `--c-on-fill` across the kit — a mechanical pass over about a
  hundred declarations — and the day theme can become a paper interface rather
  than a warm green one. Medium, and it pays for itself the first time
  anything else needs two themes.
- **Mileposts that hand out something.** Passing one is currently a tick. A
  small reward — coins, a wearable, a line from a roommate who noticed — turns
  the road into a reason to keep going. Small, once the purchase path lands.
- **A search box over the settings.** `searchDen` is written and tested in
  content and nothing calls it. One field above the tree, filtering rows as
  the player types, is the difference between twenty-six rows and a settings
  screen that answers a question. Small.
- **Greetings counted, so the card can say who you spoke to.** `wrapDay` has a
  "spoke to two of the others" line that can never fire, because the flat
  counts who was in the room and not who was greeted. Count a greeting in the
  game store and the line lights up. Small.

## 2026-12-06 — from the purchase path (Lane G)

- **A worded entry point on the Jar, so the Trail says what you bought.**
  Today the Jar notices the purse moved and writes one catch-up line; the
  item's name is right there in the purchase and is thrown away. A
  `spend(amountMinor, note, at)` and `earn(...)` on the Jar store, called by
  the things store, would make the Trail read "Desk lamp" instead. Small,
  and it is Lane E's file.
- **More than one of a thing.** The shop hides BUY once a keepsake is owned,
  so a flat can never have two lamps or a pair of chairs — which is most of
  what people want from furniture. Let a placeable be bought again, show the
  count on the shelf, and the plan already handles the rest. Small in code,
  founder-facing in effect.
- **Pick it up from inside the flat.** Putting a thing down is a plan screen;
  taking it back should be a long press on the thing itself in the 3D view,
  with the same refusals. It is the difference between a menu and a home.
  Medium.
- **A room that remembers where things look right.** The plan offers every
  legal square equally, so a lamp can stand in the middle of the floor. A
  small "against a wall" preference — shade the squares that back onto a
  wall more strongly — would make a first placement look deliberate without
  taking the choice away. Small.
- **Sell from the shop, not only the bag.** The resale price exists in the
  rules and only the bag offers it. A "they buy things too" shelf in the
  corner shop, listing what you own and what it would fetch, closes the loop
  where the player already is. Small.

## Lane J, 2026-12-06 — the map and travel

- **The journey should be watchable, not a bar.** A cab crossing Market Row
  is three real seconds of a progress meter today. The same three seconds
  spent on the street itself — the camera on the vehicle, the buildings going
  past — is the difference between a loading screen and a game. It needs the
  traffic lane's vehicles and a camera rail; medium, and the best single
  upgrade travel can get.
- **Hail from the kerb as well as from the map.** The map is the planning
  tool; standing on a pavement and putting a paw out is the game. Same fares,
  same `startJourney`, different entry point. Small once the traffic lane's
  kerbside hail exists, and it would make the cab feel like a thing in the
  world rather than a menu row.
- **Walking a journey instead of skipping it.** Today a chosen destination
  inside the district is spent as minutes and the player is put down there.
  Walking it — the auto-walk Lane C already built, following the pavement
  path the generator produces — would make short journeys a thing you do.
  Offer both: "Walk it" and "Skip the walk". Medium.
- **A destination worth paying for.** Every journey that exists is under
  90 metres, so the cab can only ever be a deliberate bad deal. One district
  genuinely across town — Lampside is already surveyed and addressed — would
  make the fare table mean what it says, and it is the smallest piece of
  world that turns travel into a decision. Medium, and it is a scope call.
- **Favourites on the map.** A player who goes to the market every day taps
  through three levels each time. A short "last four places" row at the top
  of the map, straight off the travel history, cuts it to one. Small.

## 2026-12-06 — from the living city (Lane L)

- **Lit windows at dusk.** The building kit already draws a `window` part with
  its own per-instance colour. Pick a seeded third of them and warm them as
  the lamps come on, and a night street stops being a dark street and becomes
  a street where people live. No new draw call, no new geometry: it is a
  colour on instances the renderer is already uploading. Small.
- **The crowd as ambient sound.** `CrowdSnapshot.flows` already says how many
  people are moving along each pavement ring, and `counts.near` says how many
  are within earshot. One looping market murmur whose volume follows those two
  numbers would make the street audibly busier at noon than at midnight for
  the cost of a single Howl. Small, and it needs the audio lane's mixer.
- **A person worth following.** Near-tier people have needs, a mood and
  relationships that nothing shows. Giving the three or four nearest a name
  from the same generator and letting a long press put their name and what
  they are doing over their head turns scenery into neighbours — and it is the
  first step towards knocking on their door. Medium.
- **Let the crowd react to the player.** Right now a raccoon walks through the
  crowd and nobody looks up. A near-tier person glancing at the player when
  they pass within two metres, and stepping aside rather than being walked
  through, is the cheapest possible "this place noticed me". Medium: it needs
  the near tier to read the player's position, which `stepCrowd` already
  takes.
- **Weather that costs something.** Rain currently changes colour and
  headcount. If it also slowed the player a little, or made a market stall
  pack up early, it would be a thing the game does rather than a thing the
  game shows. Small per effect, and every one of them is tuning.
- **Call the inventory the Bag.** Every other screen in the game has a
  raccoon's word for it — the Jar, the Trail, the Stash, the Den — and this
  one says "Inventory". "The Bag" is what a raccoon would call it and it is
  one copy key plus a lexicon row. Small, but it is the founder's word to
  choose, so it is here rather than done.

## From Lane N — the larder (2026-12-06)

- **A flatmate who eats your pot.** The kitchen is shared and the roommates
  already have schedules and hunger. Letting a hungry roommate take a portion
  out of the chiller — and say so afterwards — is the funniest material in
  this game and the rules are already there: it is one goal in
  `packages/sim/src/ai/decide.ts` that calls `eat`. The honest blocker is that
  the larder is one player's save today; a shared kitchen is the multiplayer
  lane's. Medium.
- **Write your name on it.** The counter to the above, and the better half of
  the joke: a portion marked as yours, which a roommate will still take if he
  is desperate enough, and which costs him the relationship when he does.
  Small once the first one exists.
- **Cooking at the cooker, in the flat.** The screen is ready and gated on the
  cooker being in reach; what it needs is a way in from the flat — a Cook verb
  on the cooker's action sheet opening the same sheet. One line in the flat's
  verb list and one in the HUD. Small, and it is the difference between a menu
  and a kitchen.
- **Leftovers on the counter.** A cooked pot is a line in the chiller and
  nothing in the world. Standing a pot prop on the counter while portions
  remain would make a well-fed week visible from the camera, and the placement
  model already does this for furniture. Medium, and it needs the kitchen
  props lane.
- **A weekly shop.** The list knows what every recipe is short of. One button
  that buys the whole list at the nearest market, priced from the venue and
  refused if the bag will not take it, turns six taps into one and gives the
  week a rhythm. Small, and it belongs with the shops lane because the venue
  rules are theirs.

## Work, after the first pass (Lane M, 6 Dec)

- **A shift should cost something.** Ninety sim minutes of hauling crates
  takes the clock and nothing else: the raccoon comes home as rested and as
  fed as he left. Energy and hunger per worked minute, read from the job's
  own length, would make a double shift a decision rather than a free second
  wage — and it is what makes food, the chiller and the larder matter. The
  needs live in the flat's loop, so it needs the gameplay lane. Medium.
- **Chore pay against shift pay.** `PURSE.choreWage` is 45 and the day bonus
  is 60, so four chores a day pays 240 — more than a worked shift, for never
  leaving the flat, and 1680 in a week against a rent of 1200. It predates
  work and it now outpaces it. Dropping the wage to 20 and the bonus to 40
  puts a full day of chores at 120, half a shift, which is the right shape:
  the flat's money keeps you fed, the job pays the rent. One line each in
  `economy.ts`, but it changes what the founder sees on the day recap, so it
  is here and not done. Small.
- **Work the player can see.** A shift is a screen today. The raccoon should
  walk to the site, the beats should happen over the shoulder of the real
  world with the clock running, and the payslip should land as he leaves. The
  rules already take a place and a time; what is missing is the staging.
  Large, and it wants the venue and world lanes.
- **A second raccoon on the same shift.** The beats are decisions, which means
  two players could take different ones and split the result. The simplest
  version — both present, both paid, a small bonus for turning up together —
  is one flag on the payslip and a reason to arrange to meet. Medium, and it
  needs the server to own the shift.
- **An errand wherever you stand.** Odd jobs are the floor under the economy
  and every one of them is tied to an address on the Row, so a broke raccoon
  standing anywhere else still has nothing to take. One errand with no place
  — carry a neighbour's bags, twenty Coins, ten minutes — would make the
  floor real everywhere it needs to be. Small: one entry and a place check
  that allows an empty address.
- **Work that remembers you.** Nothing records that a raccoon has worked the
  hall thirty times. A standing per site — a number that lifts the rate a
  little and unlocks the better shift instead of a bare level gate — would
  make a week of the same job feel like a career rather than a loop. Small in
  the data, and it would replace the level gate on the showroom.

## Coordinator round, 2026-12-07

- **A barrel guard in CI, not in a reviewer's head.** Three times this round a
  lane committed a file that imports something whose export line was still
  only in the working tree, and each time the first thing to notice was the
  production build. A tiny check — build the committed tree, not the working
  tree, and refuse the push if it fails — turns a founder-visible outage into
  a message to one lane. Small: it is a `git worktree` of the exact SHA, a
  clean install and `pnpm build`, which is what I now do by hand before every
  push. Worth making it a script so it is one command and never skipped.
- **The flat should notice an empty fridge before the raccoon faints.** The
  larder knows what is in the house and the needs curve knows hunger falls 132
  points a day, so the game can say "there is nothing in for tomorrow" on the
  day recap rather than letting a player discover it at 2am with the shops
  shut. Small: one derived line on a card that already exists, and it turns
  the shopping trip into something you plan instead of something you panic
  about.
- **A Spell should be able to ruin a chore, not just add a burden.** Lane Q's
  burden is a flat load the other roommates carry while somebody is ill or
  inside. The funnier and more alive version is a Spell that reaches into the
  chore board: the washing-up stays undone for three days because the raccoon
  who always does it is in the Watchhouse, and the flat's cleanliness grade
  carries the mark. Medium: the hook exists on both sides, it is the join that
  is missing.
- **One "why can't I?" line instead of a silent refusal.** Several systems now
  return `{ ok: false, reason }` — the shops, the send guard, the kitchen, the
  rides — and the interface mostly drops the reason on the floor. A single
  toast that always shows the reason the rules gave, in the rules' own words,
  would make every refusal in the game legible for the price of one component.
  Small, and it is the cheapest way to stop the game feeling broken when it is
  merely saying no.
- **Shop hours should be visible before the walk, not after it.** The founder
  hit a shut shop and got nothing. Beyond fixing the door, the map pin itself
  should carry "opens at" so a player never spends a sim hour walking to a
  closed door. Small: the data is already in `venue.hours` and the pin is
  already drawn.

---

## Lane Q — life beyond the flat (2026-12-07)

1. **Let the roommates have Spells too, not only the player.** The whole
   framework already takes a `who`, and `actionsFor` already offers a
   different list to whoever is looking. Today only the player falls ill.
   Turn it round once — the Freeloader goes down with something and the
   player is the one deciding whether to bring soup — and the flat share
   stops being a backdrop. _Medium: a second Spell slot in the store, and a
   roommate picker on the Life screen. No new rules._

2. **Walk to the Mend and the Tin Lantern.** Both carry a `placeKey` that
   nothing can reach yet, so today a Spell is entered from a screen. Give
   them addresses and the chapter becomes a journey: the walk there while
   ill, the queue, the walk home at three in the morning. _Medium, and it
   needs the city lane to declare two places first._

3. **Illness is catching.** One ill raccoon in a flat nobody has cleaned
   should raise everybody else's risk a little, and a roommate who sat with
   them should take a little more of it. It costs one term in
   `illnessRisk`, it makes looking after somebody a real decision rather
   than a free bond, and it is the most game-like thing on this list.
   _Small._

4. **Lights Out should name the Spell.** The day card sums up chores, coins
   and the flat, and says nothing about the two days a raccoon spent at the
   Mend — which was the only thing that happened. One line, read off the
   Spell's stage. _Small, but `state/lightsOut.ts` is Lane B's file._

5. **A night out should be a scene, not a screen.** Work already runs a
   shift as beats, one decision at a time, and a night out is the same
   shape: who you end up talking to, whether you stay for one more, who you
   lose on the way home. The data is already stages and actions; it wants
   the beats treatment and a room to stand in. _Large, and the best
   argument for building the Tin Lantern as a place._

---

## Lane I — vehicles and rides (2026-12-07)

1. **Put the traffic on the real street.** The fleet runs on its own harness
   page today and the street scene never sees it. One mount of `<Traffic />`
   inside `StreetScene.tsx` with the district's lanes, and the Row stops
   being a photograph of a city. _Small, but `StreetScene.tsx` is the city
   lane's file, so it needs brokering._

2. **Fold the Kerb into the travel store.** `packages/world/src/travel.ts`
   already moves a raccoon between places, and the Kerb already quotes,
   charges and lands one. Today they are two journeys that do not know about
   each other. Joining them makes a paid ride a real arrival — the map pin
   moves, the place loads — instead of a sheet that says "You are at Hall
   Steps". _Medium, and it crosses two lanes._

3. **A Loop pass.** A flat weekly price that makes every Loop ride free, so
   a player who travels a lot has a thing worth saving for and a reason to
   plan around the timetable rather than hail a Flag every time. The fare
   model already resolves the price server-side; a pass is one flag on the
   purse and one branch in `quoteLoop`. _Small, and it gives the economy its
   first subscription-shaped decision._

4. **Let a vehicle carry a raccoon you can see.** The fleet draws bodies,
   cabins and wheels and nothing inside them. A seated raccoon in the cabin
   of a passing coach, drawn at the same instance cost, would do more for
   the street feeling lived-in than another ten vehicles. _Medium: the
   character mesh is not instanced yet._

5. **Traffic sound that follows the hour.** The density curve already knows
   it is morning; a low distant hum that swells with `trafficDensityAt` and
   thins to single passes at three in the morning would make the clock
   audible from inside the flat. _Small, one howler loop and one gain
   follower, and no new art._

## Lane H, 2026-12-07 — the building

1. **The sky is visible over the landing walls.** The landings' walls are
   2.6 m and the backdrop shows above them, so standing indoors you see a
   band of blue at the top of a phone screen. A ceiling plane, or walls
   that run to the cut line on the far side, would close it. Small: one
   change in the landing data, one look at the five shots. (Visible in
   `docs/screens/laneH/landing-third-phone.png`.)

2. **The place you were standing in is forgotten on reload.** `placeStore`
   starts every session in the flat, so a player who reloads on the ground
   floor is put back upstairs. Persisting the place id the way the profile
   persists would fix it. Small, but it belongs to the lane that owns
   `world/place/`.

3. **A lift that is somewhere else when you call it.** The car has a floor
   it is parked on; calling it from another floor takes the honest number
   of seconds to arrive before the doors open. Free to model — the data is
   already there — and it is most of beat 2 of FEEL.md §5.

4. **Post for the pigeonholes.** The ground floor has them and they are
   empty. A letter in yours, visible from the landing, is how a rent demand
   or a neighbour's note could reach a player without a screen. Medium: it
   needs a mailbox in the sim.

5. **A landing you can hear.** Each portal kind already has its own sound;
   the landings themselves have none. A stairwell reverb, a lift motor
   under the floor, a door two flights down — three loops, mixed low — do
   more for "this is a building" than any mesh. Small.

## Lane K — the retail street (2026-12-07)

- **A basket, so a shop is one transaction.** Today each line is bought on its
  own. A basket on the counter panel with a running total, and one Buy, would
  make a weekly shop feel like a shop and give the keeper something to say
  about the total. Medium: a list in the counter panel and one call per line
  through the same purchase path.
- **Haggling that can fail.** Every keeper already refuses a haggle in his own
  words. A one-tap haggle with a seeded roll against the keeper's personality
  — a few coins off, or the price held and a line about it — would make the
  keepers people rather than price tags. Small, and it reuses the speech
  system.
- **A delivery van for the showroom.** The Long Room sells sofas a raccoon
  cannot carry: carryLimit 4 is doing the refusing, which is honest but dull.
  A paid delivery that puts the sofa in the flat next morning turns a refusal
  into a decision. Medium.
- **Shelf stock that runs out.** A venue line could carry a count that the day
  resets, so the cheapest tin at the market is gone by the afternoon and the
  corner shop's price stops being a joke. Small in the sim, large in feel.
- **A price memory in the interface.** The counter already compares three
  shops. Remembering the last price a player paid for a line, and marking a
  quote as dearer or cheaper than that, would teach the street's economy
  without a tutorial. Small.

## Lane P, after the sit and the sharp actions — 2026-12-07

- **A raccoon who is sitting should stay sitting.** Today a sit ends when its
  fifteen minutes are up and he stands straight back into the room. Holding
  the pose until the player moves, or until something calls him away, would
  make the sofa a place to be rather than an action to perform — and it is
  the difference between a flat somebody lives in and a flat somebody uses.
  Small: the action already knows its anchor, it is the end condition that
  changes.
- **A seat belongs to whoever is on it, in the interface too.** The verb
  sheet offers Sit Down on a sofa that already has two raccoons on it, and
  the refusal only comes after the walk. Showing a taken seat as taken —
  with who is on it — would turn a dead end into a fact about the flat.
  Small, and it reuses the reservation table that already knows.
- **The stand-here mark should lead, not only mark.** It shows the spot; a
  thin trail of two or three fading chevrons between the raccoon and the
  spot would show the way, which is the half of the founder's _"a direction
  stuffs on the floor"_ that is still missing. Medium: the route is already
  computed by `routeBetween`, so it is a draw, not a search.
- **Gestures should answer each other.** `notice` exists and nothing fires
  it. A raccoon looking up when another walks into the room, or when a plate
  goes down, is two lines of wiring and the single cheapest thing in this
  list for how alive the room reads.
- **A tired raccoon should sit before it sleeps.** The energy curve sends
  him from working to bed with nothing between. A slump on the sofa on the
  way through would read as a person rather than a state machine. Small, but
  it is the economy owner's number, not mine.

## From the coordinator, closing 2026-12-07

- **A lane should not be able to commit an importer ahead of its export.**
  Three lanes did it today and the production build was what noticed, twice.
  A pre-commit hook running `tsc --build` on the staged tree would have
  caught all three for the cost of a few seconds a commit. Small, and it is
  the cheapest insurance in this repo against the one failure that has
  actually broken the founder's live site.
- **Every proof shot should be looked at by somebody who did not take it.**
  The sit-on-the-sofa shot proved its own fix and, in the same frame,
  showed a ring on sitting that breaks a rule written that morning. The
  lane that took it did not see it; I did, because I was not looking for
  the thing it was proving. Making "a second pair of eyes on the shots"
  part of closing a row costs minutes and keeps finding things. Small.
- **Draw the stand-here mark only until the action starts.** Right now it
  stays under the raccoon while he is already sitting on the thing. The
  marker answers "where do I go"; once he has gone, it is clutter in the
  middle of the frame. Tiny, and it is the kind of thing that separates a
  finished interface from a working one.
- **A "what is this screen for" line on every screen reachable from pause.**
  He asked that pause be where a lost player understands the game. The way
  map tells him where he can go and not what he will find. One short line
  per destination, written once in content, would turn a menu into an
  explanation. Small, and it is content rather than code.
- **The keepers, the flatmates and the player should be one raccoon.** A
  keeper is two boxes and a blob, the player is a plain capsule inside the
  grocer, and the rigged raccoon exists and is good. Three lanes drew three
  stand-ins rather than instancing the one real thing. Medium, and it would
  make four screens better at once instead of one.

## Cast lane, 2026-12-07

- **Two animation tiers, not one.** A keeper behind a counter never runs,
  never lies down and never scrubs a sink, and every clip is 3 credits and
  more bytes on the wire. Four clips for the people you meet, ten for the
  people you can be, halves the cost of the roster and the download. Small:
  one list in `make-characters.ts` keyed on `playable`.
- **The city five are the next playable tier.** The Student, the Influencer,
  the Musician, the Tech Bro and the Banker are lifestyles, not services —
  each is a different opening hand in a game about rent. Making them playable
  is a data change once they are modelled, and it takes the picker from three
  raccoons to eleven. Medium, and it is the cheapest way to make the game
  feel like it has a cast.
- **A crowd of met-only raccoons on the street.** Nine of these characters
  exist only to be passed, which is the cheapest kind of life §6 asks for:
  one instanced rig, a dozen matrices, four draw calls. Medium.
- **Stance from `build`, in the world and not just the character screen.**
  `STAGE_POSES` already bends bones off the shared clip to give three
  raccoons three silhouettes. Driving the same thing from `build.girth` and
  `build.height` would give twenty characters twenty stances for no new clips
  and no credits. Small.
- **Closed, 2026-12-07: that character is withdrawn.** The founder removed
  her rather than rename her. The question of how far a costume may carry a
  real place under CLAUDE.md §5 stays open for the rest of the cast, and the
  answer so far is that we ask him rather than decide it ourselves.

## World lane, 2026-12-07

- **The coplanar guard should cover the city, not just the flat.**
  `apps/client/src/scene/props/coplanar.test.ts` found thirteen blinking
  surfaces in Flat 3B by asking where two visible faces share a plane. The
  district kit, the market stalls and the vehicle fleet are built the same
  way out of axis-aligned boxes and have never been checked. Small: the
  detector is written; it needs the kit's instances fed through it.
- **One contact shadow pass for the whole world.** The flat paints shade as
  a decal baked into the merge; the street now carries a faded disc per
  figure. Those are two answers to one question, and a vehicle, a stall, a
  tree and a lamp post on the street still float. Making `GroundShadow` the
  single answer — one instanced mesh, one matrix per thing that stands on
  the ground — would ground the whole district for one draw call. Medium.
- **The arrival spot outside Number 14 faces a blank wall.**
  `docs/screens/world/street-390x844.png` is a pace from the door with the
  face of the building filling the frame: no carriageway, no shopfront,
  nobody. A player's first second on the street should look down the Row,
  not at brickwork. Small: it is where the portal puts him and which way he
  is turned.
- **A shadow for the raccoon in the flat, not only on the street.** The
  room has a real shadow map, and he is usually standing on a rug or on the
  pale floor where it barely reads, so he floats in his own living room.
  The same disc would settle him. Small, and it makes him the subject of
  the frame indoors the way §7 asks for outdoors.
- **The lift wants its own place, not a transition.** §5's seven beats need
  a car you can stand inside — doors as an animated node, a floor
  indicator, a camera that comes in with you. Built as a _place_ like any
  other, with portals at each landing, it reuses everything the building
  already has instead of inventing a cutscene. Large, and worth doing in
  one piece: `FEEL.md` is explicit that a half-built lift is worse than
  none.

## 2026-12-08 — from the sofa lane

- **A clip audit, run as a test, over every action pose.** The sit was
  unusable as a held pose and nobody knew because nothing ever measured a
  clip, only looked at one. The same audit the sofa fix needed — load each
  GLB, play each clip, read the angle between hips and head frame by frame
  — would say in one table which of the ten generated clips are poses you
  can hold, which are actions with a beginning and an end, and which are
  neither. Medium, and it is the difference between finding the next one by
  screenshot and finding it by number.
- **`REST.sitHold` wants a sibling for every action clip.** The rig now
  loops a span of the sit. `scrub`, `eat`, `reach` and `stand-use` are the
  same shape of problem — a chore that lasts three sim hours plays a 3.3 s
  clip fifty times — and the same one line of tuning per clip would let each
  one hold the part that reads. Small per clip, once the audit above says
  which spans.
- **Say which cushion, and sit two raccoons on one sofa on purpose.** The
  anchors and `freeSeat` already carry two sitters; nothing in the flat ever
  puts a roommate beside you. A roommate who comes and sits on the other
  cushion when you do is the cheapest "other people are real" beat in the
  game, and the geometry is built. Small.
- **Getting up is not a beat yet.** Sitting down eases over
  `REST.settleSeconds` and standing up runs the same ease backwards, but the
  clip underneath cuts straight to the idle. The last half second of the sit
  clip is a raccoon standing up; played on the rise it would cost nothing
  and close the loop. Small.
- **A pose read-out in the debug overlay.** `bodyTiltDeg` and `bodyPose` are
  written every frame behind `?debug=1` and only a spec reads them. Showing
  them beside the frame rate would have made this bug a five-second look
  rather than an evening. Small.

## Flows lane, 8 December

- **A head-count the whole server can see.** The map counts the raccoons
  the client can see — the player and the flatmates. The server already
  answers `/health` with how many are in open flats; a `place` on the
  player state and one endpoint that adds those up per place would turn the
  count on a city plan into "forty-seven people are at the market right
  now", which is the single strongest argument that this world is lived in.
  Medium: a field, a zod-checked intent, an endpoint and a poll.
- **The fare, leaving the purse, where you can watch it.** The number is
  right and the moment is missing: the coin pill should count down as the
  till takes it, with the sound, rather than being a smaller number the
  next time you look. Small, and it is `docs/FEEL.md` section 8 in one
  component.
- **Trim the HUD to the thumb zone and let pause carry the rest.** The
  clock, the purse and the roommate stack are all readable in pause, which
  a player opens anyway. Leaving the stick, the actions and one line of
  what-you-are-doing over the flat would give the room back to the room.
  Medium, and it needs the founder's eye on what goes.
- **Levels by place, not by word.** Replace World / City / District /
  Building with the address itself — a row of the places you are inside,
  tapped to step out — so the control is the answer rather than a legend.
  Small, and it would give the map the top of its screen back.
- **A place card for a place you are not in yet.** Tapping a pin on a city
  plan opens what the place is, who is there, what it costs and one action,
  without leaving the map. Half of it exists as the chooser; the other half
  is the description and the head-count already being computed. Small.

## Suggestions lane, 8 December, late — sideways

- **A landscape screenshot set, before anything is re-laid out.** There are
  no 844x390 shots in `docs/screens/`, so every landscape judgement in
  `docs/SUGGESTIONS.md` 296–311 is read from the CSS rather than seen. One
  Playwright pass over the existing screens at the four playing sizes would
  turn that reading into evidence and probably find ten more. Small, and it
  is the first thing the front-end lane should do rather than the last.
- **A breakpoint guard beside the naming and neutrality guards.** Thirty-one
  CSS modules carry a bare `min-width: 768px`, which on the new main target
  serves a phone the tablet layout. A test that reads every module and fails
  a width breakpoint with no height term keeps those thirty-one fixes fixed.
  Small.
- **A short-screen density step in the token scale.** Of 228 media queries in
  the client, exactly one reads height. One `(max-height: 460px)` block in
  `styles/tokens.css` that steps the display size and the two largest spacing
  tokens down a notch would re-fit most screens without touching them
  individually. Medium, and it is cheaper than thirty screen rewrites.
- **The stage rectangle as a tested contract.** Declare the middle of the
  screen in tokens, let the rails own the outside, and fail a test if any HUD
  box overlaps it. It is the founder's "buttons in edges or areas" written as
  something a build can check. Medium.
- **A crowd budget split by posture, not by count.** A third stood in pairs,
  a third walking, a third at a stall. Pairs need no pathing, never walk into
  a wall, and read as more alive than walkers at the same instance cost.
  Small, and it is the cheapest item in references 18, 19, 22 and 23.

## Suggestions lane, 8 December, after the study brief

- **One line of tuning is the biggest visual change available to us.**
  `MARKET_ROW.dressing` sets the whole city's density per 100 m of pavement
  and the cars are at five where reference 27 is nearer eleven. The street
  kit's twenty-one parts share four instanced batches, so doubling the
  dressing costs matrix entries and not a single draw call. Before anyone
  models anything, change the six numbers and take a screenshot. Tiny.
- **A density screenshot ladder, so density arguments stop being opinions.**
  One spec that captures the same street frame at 1x, 1.5x and 2x the
  dressing numbers and at three crowd counts, with the frame rate printed on
  each. Nine images, one afternoon, and every future argument about "is this
  enough people" is settled by looking. Small.
- **An elevation audit as a test, not a taste call.** Six of the 111 objects
  in Flat 3B sit above 1.6 m in a 2.6 m room, which is the whole of the
  scorecard's "nothing is tall". A test that counts objects per height band
  per room and fails a room with an empty band would hold the standard for
  every interior we add after this one. Small.
- **Secrets want a register.** If play and surprise is to stop reading "not
  started", the three secrets need somewhere they are written down that is
  not an interface — a content file nothing renders a list from, so nobody is
  ever tempted to put them in a menu. Tiny, and it is the cheap guard
  against discovering them for the player.
- **Every reaction pair ships with its sound or it does not ship.** The
  kettle and the fogged pane, the spin and the rattling mug: in each one the
  noise is what a player notices. Making the sound a condition of merge is a
  process change rather than a feature, and it is how the sound row stops
  being last for the fourth week running. Tiny.

## Suggestions lane, 8 December, the transport and sound pass

- **Seven bus stops for twenty-eight instances.** The Loop's stops are named
  and timetabled in content and invisible in the world. A post, a plate, a
  shelter and a bench are all existing kit parts in existing batches, so the
  whole route becomes visible from the pavement for no new draw call. Small,
  and it is the clearest "the city connects to something" available.
- **A vehicle that leaves without you.** The timetable exists; nothing in
  the game can be missed. One comparison against the sim clock turns a
  schedule into a reason to hurry, and it is the first time the expensive
  fare will feel like a choice. Small.
- **Eight regulars out of three hundred citizens.** Same seed slot, same
  hour, a name and one line each. Knowing eight faces is what makes a street
  somebody's own, and it is eight rows in a content file on top of the crowd
  we already simulate. Medium.
- **Let the loser of a contention react.** The sim resolves two raccoons
  wanting one chair silently and correctly. A glance, a pause and a line
  before the second choice turns a scheduling detail into the moment a player
  screenshots. Small.
- **Hour beds for the room tone.** The flat sounds like a room and never like
  a time of day, and the blending machinery that would carry four hour beds
  is already written and tested. Medium, and it is most of what "sound: not
  started" actually means indoors.

## Flows lane, 8 December, the one-bar pass

- **A breadcrumb instead of four nouns.** The map's level control still says
  World / City / District / Building, which is a developer's word for an
  address. `The Mainland › Riverside › Number 14`, each step tappable, would
  navigate and say where you are in the same line, and would collapse a
  two-by-two grid into one. Small, once the six steps in `travel.spec.ts`
  that click those words are rewritten.
- **Coastline, not rectangles.** The world plan now draws land on water, but
  the land is still axis-aligned boxes. One hand-drawn path per city in
  content — ten points each — would make the world read as a place rather
  than a grid, and it costs nothing at runtime. Small.
- **The hub you wait in.** Reference `17` is travel as somewhere you stand:
  a shelter, a timetable board, a few people also waiting, and the vehicle
  arriving. We have the fare, the minutes and the arrival; what is missing is
  the two places a journey touches. Medium, and it needs the street lane.
- **A fare that leaves the purse on screen.** The balance drops correctly and
  the chip counts down, but the coins never travel. A coin arcing from the
  purse to the fare line on the travel sheet, landing as the number changes,
  is the one piece of `docs/FEEL.md` §8 travel still owes. Small.
- **One bar, everywhere.** The flat now has a single top bar; the Jar, Work
  and Shop screens still open with a panel each. Giving every screen the same
  bar — where you are, what you hold, what time it is — would make the app
  one product from the first second rather than from the second screen.
  Medium.

## Suggestions lane, 8 December, the phone

- **The phone is mostly a view over systems that already pass their tests.**
  `reviewSend`, `transfer`, the safety caps, the ledger with day groups and
  search, and a server that resolves gift prices from its own content are all
  built; none of it is reachable in the game. Framing pillar 3.4 as a surface
  rather than a system is what makes it affordable. Medium.
- **Toasts for what you did, the phone for what people did.** One line,
  decided once, and it settles every future argument about which surface a
  notice belongs on — and it gives the rule for free: a message needs an
  author with a face, or it is a toast. Tiny, and it should go in
  `docs/DECISIONS.md` the day somebody starts the phone.
- **One face atlas for the whole game.** About thirty portraits at 160 square
  in a single texture covers the cast, the regulars, the Landlord and the
  keepers, for one draw call and a couple of hundred kilobytes — and it is
  the first real use of pillar 3.9 rather than a 3D head posed per row.
  Medium, and it unlocks nameplates, the picker and the social fan too.
- **Reply latency from the routine, not from a timer.** A flatmate in the
  kitchen answers in seconds; one on a long shift answers when the roster
  frees them. It is a lookup against routines we already simulate, and it is
  the cheapest evidence that the other end of a thread has a life. Small.
- **A receipt as flat art you keep in the thread.** The ledger answers "what
  happened to my money"; a torn paper slip with the handle, the note and the
  amount answers "what did we do together", and it is the screenshot. Small
  once the atlas from above exists.

## Suggestions lane, 8 December, money with two sides

- **Name the two balances tonight.** `household.balance` pays the rent and
  `profile.coinsMinor` is the player's, and nothing on screen says which is
  which — the house jar and your purse, two lines of copy, and the most
  confusing thing in the economy becomes the clearest. Small, and it belongs
  in `docs/DECISIONS.md` the moment it is agreed.
- **The house jar as a prop you can read across the kitchen.** One object at
  shelf height with a fill level moves four of the seven tests in
  `docs/VISION.md` §4 at once, and it turns rent into something a flatmate is
  visibly not paying into. Medium.
- **A chore with an owner.** Doing somebody else's chore should bill them.
  The per-roommate chore counts and the wage both exist, so the first money
  that comes from another character rather than from the system is a field
  and a request. Medium.
- **The fare band pattern is reusable.** Basis-point factors over a window of
  the day, resolved server-side from the sim clock, is exactly what the
  grocer and the stalls want: cheaper at closing, dearer at midnight. One
  table, no new machinery, and it teaches a player the city's hours. Medium.
- **Guard the no-real-money rule.** A sibling of the naming guard that fails
  on store vocabulary and on any amount with a decimal point is twenty lines
  now and impossible once a marketing page exists. Small.

## Suggestions lane, 8 December, play and sound

- **Three of the five radial actions are `game.emote(...)`.** Prank, Chat and
  Invite all play a speech mark and do nothing; Chat and Invite have real
  screens that exist and are unrouted, and Prank has nothing behind it at
  all. The game's own pitch names pranks. Either wire the three or take Prank
  off the wheel until it works. Small, and it is a `CLAUDE.md` §6 breach on a
  screen every player touches.
- **Weather is simulated and invisible.** The seed already picks a day's
  weather and it already scales the sky, the sun and how many people come
  out — so a rainy day genuinely looks and behaves differently and no player
  could say why. Umbrellas on the crowd, a rain bed, one roughness value on
  the road and puddles from the existing lamp decal finish a system that is
  three-quarters built. Medium.
- **One multiplication gives the city a daily rhythm you can hear.** The
  per-hour crowd share runs 0.03 to 0.9 and the ambience bus takes a gain.
  Pillar 3.10 asks for exactly this by name. Small.
- **Eight emote cards, drawn flat, serving three surfaces.** The emote set is
  four marks; a life sim needs about eight, and drawn as 2D cards on the
  portrait atlas they work as world marks, as quick replies in the phone and
  as the social fan's icons. Medium, and it is pillar 3.9 paying for itself
  three times.
- **A sound page at a dev route.** Every id with a play button, its channel
  and its volume, so "has this got a sound yet" is a thirty-second answer by
  ear. The component gallery already proves the pattern. Small.

## Suggestions lane, 8 December, buildings floor by floor

- **The place model is already better than the pillar claims.** Portals let
  the destination decide the landing, counterparts put you at the lift doors
  facing into the room, and a crossing mounts the new place behind the
  overlay rather than fading to black. Pillar 3.2's cheap half is done; what
  is missing is vertical space and three of the six floors. Worth writing
  into `docs/DECISIONS.md` so nobody proposes rebuilding it.
- **Four parameters on one existing function make three landings disagree.**
  A light state, a wear level, a sound and one object at an odd height, all
  on the `landing()` helper that already builds the ground, third and fifth.
  Small, and it is reference 16's entire lesson for the price of a signature
  change.
- **The double-height lobby needs one change outside content.** Raising the
  ground landing's north and west walls to 5.2 m and adding a mezzanine over
  the stair core is data; the real work is making the cutaway drop the lower
  storey only. Worth scoping that one function before anything is modelled.
- **The block view already knows every floor's place id**, and the lift car
  and panel are built. Tapping a floor to call the lift turns a diagram into
  the building's navigation for almost nothing. Small.
- **Post in the pigeonholes as the building's recurring errand.** A rent
  demand, a letter, a parcel — each a 2D item you pick up and read, on the
  week the economy already runs. It gives the ground floor a reason to exist
  as a place rather than a room you cross. Medium.

## Suggestions lane, 8 December, regulars

- **A citizen is already a permanent identity.** `citizens.ts` makes a role,
  a personality, a look and five stops a pure function of the seed and the
  index, and says so: a person walking in from the far tier was always that
  person. Pillar 3.6's central claim is already true in the simulation and
  invisible in the game. Naming eight of them is the whole first step. Small.
- **`CROWD_KINDS` is one row with the full townsfolk schema on it.** Weight,
  head, mask, tail, head scale and height scale are all there; a non-raccoon
  neighbour is a row plus a head mesh, and three rows give the silhouette
  variety that otherwise needed its own instance scale. Small, and it
  re-prices the townsfolk work downward.
- **Add `'regular'` to `FolkKind`.** The relationships file scores a bond
  from counts and states in its header that a new kind joins by adding
  entries rather than rewriting it. Times greeted, times served, favours
  done. Small.
- **The keeper is the most-met character in the game and has no name.** A
  name, a greeting that changes after the fifth visit, and a line when you
  buy the same thing twice is a relationship built entirely out of a counter
  players already use. Small.
- **"Nine people know you" is the profile stat a life sim should have.**
  Derived from the bond table, shown with nine faces from the portrait atlas,
  and a better thing to rank a week by than coins. Small.

## Suggestions lane, 8 December, mood

- **Mood exists and the player does not have one.** Every AI agent carries a
  valence with a baseline, an hourly drift back to it, a cost when a grievance
  lands, and a multiplier that weights comfort against duty in every decision
  they make. Giving the player the same single field is the whole first step
  of pillar 3.7. Small.
- **A shift reads papers and level and never asks whether you slept.** The
  fix is the beats, not the pay: fewer answers at the low band, the easy one
  pre-selected, a different line afterwards. The rate stays server-resolved,
  so the rule holds and the experience changes. Medium.
- **Sanity and mood must be told apart before either is implemented.** Sanity
  is a week-long meter that cannot rise because a conversation went well;
  mood is an hours-long one. Merge them and the game loses the ability to
  have a bad morning on a good week. Medium, and it is a decision rather than
  a build.
- **Copy `risk.ts`'s contract for mood.** The illness code returns every
  cause it counted so the screen can name them, on the founder's rule that
  nothing happens without warning. Mood should hand back its causes the same
  way. Small, and it is a pattern already proven in this codebase.
- **One page on mood, before five lanes invent five mood systems.** The
  number, the three bands, what moves it, what it may change, and what it
  must never change. Cheapest item in the batch and the biggest saving.

## Suggestions lane, 8 December, travel re-priced

- **The transport stack is nearly finished and one tuning line hides it.**
  `RIDE_PLAYBACK.realSecondsPerSimMinute` is 0.45 with a 1.4-second floor, so
  a six-minute cab ride is 2.7 real seconds. The four-phase ride, the fare on
  boarding, the wait that scales with distance, the timetable with service
  hours and the journey's cancel rules are all built and tested. Raise the one
  number before building anything. Tiny.
- **`arrival.ts` is covering for every missing interior.** It walks out from
  the destination until it finds a place the game can draw, so the market
  hall lands you on its doorstep instead of inside geometry that does not
  exist — which is why nobody has noticed the shops have no insides. Worth
  stating as a rule: a pin leads somewhere furnished or it is not a pin.
- **A timetable plate at the stop, from `departuresFrom` and `clockAt`.**
  Both functions exist and are pure; the plate is a flat panel over real
  data, and it is the clearest evidence the city runs on a schedule rather
  than on the player's convenience. Small.
- **Tell the player the journey's rules at the moment of choosing.** Free to
  cancel before it pulls away, impossible after, and a skip that still spends
  the fare and the minutes — three good decisions, all invisible, all one
  string each. Small.
- **The Loop and the Flag should read apart from fifty metres.** Same
  instanced fleet, different box counts per kind: six wheels and a middle
  door for the Loop, a roof sign for the Flag. Small.

## Suggestions lane, 8 December, traffic

- **The traffic cap is mislabelled and it is the biggest density lever we
  have.** `maxVehicles: 16` is commented "a draw-call budget"; `fleet.ts`
  draws every vehicle in the game in five instanced meshes and says adding a
  van costs eleven matrices, not a draw call, with 21 of a 40-call budget
  spent. Raising sixteen to forty is a tiny change that also fixes behaviour,
  because the queueing, braking and creeping are all already written and
  simply never have enough cars to happen. Tiny.
- **Move the 40-call budget out of a comment and into `performance.ts`**, with
  a test that counts the district's batches. Every density argument after that
  is arithmetic rather than nerve — and it is what makes raising the traffic
  cap safe to do. Small.
- **Mark the right of way that already exists.** Priority is the lane's
  length, so the long streets are the main roads and nothing on the road says
  so. A dashed centre line and a give-way bar are both existing kit parts and
  they are most of why reference 27 reads as a junction. Small.
- **Vehicle lamps belong in the `glow` batch.** Head and tail lamp colours
  are in content, the lamp instances are already their own mesh, and the glow
  batch already fades up with the dusk so a window does not snap on at 18:42.
  Two lit dots per car at dusk for almost nothing. Small.
- **One van with a destination.** Every lane is a ring, so nothing ever
  arrives; a single delivery van that leaves the ring, stops outside the
  grocer with its doors open and rejoins hides that entirely, and it makes
  the shop delivery arrive from somewhere. Medium.

## Suggestions lane, 8 December, the played day audited

- **Three of the eleven lines of `docs/VISION.md` §2 pass, five pass in half,
  three cannot be done at all.** The three that cannot are the phone, the room
  remembering last night, and waking up in a bed. That tally is worth keeping
  current: it is the only honest answer to "is this finished".
- **The three cheapest conversions are a spawn table, a tuning number and an
  instance attribute.** A bed to wake in, a ride longer than 1.4 seconds, and
  a per-window stagger so the building lights "one at a time". None is bigger
  than half a day and each turns a line of the vision from failing to passing.
- **§2 wants to be an end-to-end spec.** Eleven lines, eleven assertions, run
  nightly beside the canonical frame. Spawn in a bedroom, a prop state that
  survives a reload, three threads on the first morning, a full bin, both
  sides of a counter, a ride over five seconds, three beats, a reply, a
  visible contention, two window glows at different opacities, and a Lights
  Out card that names what tomorrow inherits. Medium.
- **`work/beats.ts` is our best-built system and nobody says so.** Five
  hundred lines, six kinds of work, three beats a shift, pay resolved
  server-side from the job's data. It is the only line of §2 that passes
  completely, and it should be protected from any instinct to simplify it —
  it is the standard the rest of the game should be measured against.
- **The emergence §2 chose to illustrate itself with is already in the
  build.** Two raccoons wanting the same chair is resolved by
  `reservations.ts` every day, correctly and silently. A glance, a pause and a
  line is the entire difference between that and the screenshot the vision
  document is describing. Small.

## Suggestions lane, 8 December, measured rather than read

- **A density harness in `tools/`.** The world and content packages are
  built, so `generateDistrict(MARKET_ROW)` and `crowdGroundFor(layout)` run
  outside the browser and give Market Row as it is: 9 streets, 118 buildings,
  1,987 m of pavement, 732 dressing records. Every density argument after
  that is arithmetic instead of a screenshot. Small, and it would have caught
  three of the things below months ago.
- **`const onX = point.z === ring[0]?.z || true;`** in `dressBlocks` makes the
  placement jitter one-axis: measured, cars down a block's west edge sit
  exactly 8.21 m apart while wobbling sideways across the pavement, and only
  the north and south edges get uneven spacing. One expression, and it is the
  direct cause of the even spacing the founder keeps circling. Tiny.
- **Three `tier === 'near'` checks throw away 160 pieces of street
  furniture.** At the doorstep four blocks are near and eight are mid, none
  culled; benches, bins and planters stop at near while trees and lamps carry
  on, so the far two thirds of frame is posts and crowns with nothing at
  human scale. The omitted parts are box instances in a batch already being
  drawn. Tiny.
- **Nobody is outdoors between half past midnight and half past six.** Every
  one of the six citizen roles is at a `home` stop through those hours, so the
  street is empty by construction while the density curve claims 0.4 at six.
  Two low-weight night roles fix it, and they are what the night references
  need before any lighting work. Small.
- **Population and `nearBudget` are two different requests.** Density in
  frame is population; people doing things beside you is the ten-mind near
  budget, which is already saturated at the evening peak. Today both are
  asked for with one number. Small, and worth deciding before either moves.

## Suggestions lane, 8 December, the night it started building

Written after building five of them. Each of these was found by opening the
file next to the one I was changing, and each is measured here, not read.

- **`nearBudget` is the cap that decides whether a player ever sees a queue.**
  Measured on the real district at six in the evening: 173 people out, 25
  within twenty metres of the doorstep — and ten of them at most have a mind,
  because `CROWD.tiers.nearBudget` is 10. Queueing, sitting and talking are
  all near-tier decisions, so the other fifteen walk past the counter they
  are standing next to. Raising it to 18 is one number and it is the
  difference between a street of people and a street of walkers; it wants one
  measurement of the decision cost first, which is why it is a suggestion
  rather than tonight's sixth commit. Small.
- **`pedestrians: 40` in `market-row.ts` is read by nobody.** Grepped across
  `packages`, `apps` and `tools`: the field is declared in the district's
  dressing block and nothing anywhere reads it, while the crowd's real
  population lives in `CROWD.population` at 300. A dead tuning number beside
  a live one is how two lanes end up arguing about density with two different
  figures. Delete it or wire it. Tiny.
- **The town has nobody in it who is not bipedal.** `CROWD_KINDS` now holds
  four kinds and all four stand upright on the same capsule, because the rig
  is one. A dog or a cat on a street is a different silhouette entirely —
  four short legs and a horizontal body — and it is the cheapest thing in the
  directive's "people, animals and a diverse wider population" line that we
  have not got. It is one more instanced body and one more pose table, not a
  second rig. Medium.
- **A rain bed, now that the street has an ear.** The weather already decides
  density, pace, the sky, the fog and when the lamps come on, and the street
  now plays a bed at a gain. Rain is one more eight-second loop and one more
  gain taken from `WeatherDef.density`'s sibling — about forty kilobytes, and
  the first time the weather will be audible. Small.
- **A queue is the best evidence a shop is open, and the sim cannot see the
  hours.** Every venue has `hours` with an opening and a closing minute, and
  the crowd queues at its counter at four in the morning regardless. Passing
  the station's opening hours through `crowdGroundFor` — or filtering them in
  the routine — would mean the shutters and the crowd agree, which is one of
  the twenty checks in the directive by name. Small.

### Lane F, 2026-12-08: from the interface audit

Measured while writing `docs/UI-AUDIT.md`, and each one is a thing a player
would feel.

- **One feature, one name.** `inventory` is "Inventory" in the flat tabs and
  "Bag" on the pause map; `friends` is "Friends" and "The Flat";
  `leaderboard` is "Ranks" and "Leaderboard". Three features wearing six
  names across four navigation systems is most of why the product feels
  bigger than it is. The pause map's names are the better ones — they are
  written in the game's voice — so they should win everywhere. One content
  file, one afternoon. Small.
- **The grid button is a 44px icon standing in for seven screens.** Inside
  the flat on a phone, the whole tab bar collapses behind one unlabelled
  `LayoutGrid` button in the top strip. It is the only way into Shop,
  Inventory, Map, Friends, Ranks and Events while you are playing. It should
  be the phone key instead, with the same sheet behind it until the phone is
  real. Small, and it is the first half of the phone anyway.
- **The 70 raw `<button>` elements are where hierarchy goes to die.** 51
  files hand-roll their own hover, press, disabled and focus treatment while
  `Button` sits there with five variants and four sizes. That is exactly how
  one corner ended up with three gold pills of equal weight. A codemod plus
  a lint rule forbidding a bare `<button>` outside `ui/` would hold it shut.
  Medium.
- **Nothing can arrive while you are playing.** There is no notification
  layer at all: no unread mark, no toast from a system, no "the rent is
  due" that reaches you in the flat. The phone is pointless without one, and
  it is the cheapest way to make the economy audible. Medium.
- **The ways-out panel wants a third row: the city.** It now answers "where
  am I" and "where can I go from here", and both of its rows are a door
  away. A quiet third row to the map — _everywhere you can go, and the fare
  there_ — would make it the whole of navigation from one control, and the
  map screen already exists. Small.

## Suggestions lane, 8 December, after the body

From building the crowd's figure, and all of them measured here.

- **The crowd has one pose and it is standing.** The body now has legs, and
  nothing ever moves them: the walk is a bob and a sway on the whole
  instance, which was invisible on a capsule and is now a figure sliding
  with its feet together. Two instanced meshes for the legs, written with
  their own small rotation per person from the walk phase that already
  exists, would give a stride for one draw call and no animation data. It is
  the next thing the eye will catch. Medium.
- **The same body wants to be the roommates' body too.** Four flatmates are
  glTF raccoons at a different fidelity to everybody outdoors, which is the
  seam `docs/DECISIONS.md` warns about from the other side. Worth deciding
  which way the seam closes before either lane models anything new.
- **Vertex colours are a free second tone and nothing else uses them.** The
  body gets trousers darker than its coat for no material and no draw call.
  The district's cubes could have a darker underside, a vehicle a darker
  sill, a stall a darker counter — all of it inside the batch that is
  already drawn. It is the cheapest depth in the renderer. Small, per part.
- **A head is still a ball, and it is the half of the figure a player looks
  at.** A muzzle, a brow and ears are three more parts on the same merged
  geometry, and the crowd would stop reading as mannequins. One draw call,
  as before. Medium, and it wants the cast's own head beside it to match.
- **The proof crop should be a standing instrument, not a one-off.** One
  spec, one vantage, one hour, one figure cropped at eight times — it is
  what caught the capsule, and it would catch the next pill the moment it
  appears. Small: it is `laneS-shots.spec.ts` plus a fixed crop box.

### Lane F, 2026-12-08: from building the phone

- **Ranks is the one in-flat destination not on the phone.** Nine tiles cut
  the last group off the bottom at 390px, so the grid holds eight and Ranks
  stays on the pause map. If it is wanted on the phone, the honest fix is a
  group that scrolls with a visible edge rather than a ninth tile that looks
  like an accident. Small.
- **The thread should be able to answer.** Every message today is from the
  flat to the player. One reply — "On it", "Not tonight" — that the sim can
  read would turn a notice board into a conversation, and the roommates
  already have moods to change. Medium.
- **A message should be able to arrive with a sound and a corner card.** The
  unread mark is silent: you see it next time you look at the top strip. A
  single soft note and a small card that slides in from the phone's side
  would make the economy audible while you are mid-chore. Small.
- **The wallet app should show the week, not just the balance.** The Jar has
  the ledger; the phone could carry the shape of it — what came in, what
  went out, how many days of rent the balance covers. One sparkline-sized
  figure, no new data. Small.

### Lane S, 2026-12-08: from giving the crowd a body

All five measured on this machine. No frame rate is claimed; there is no
GPU here.

- **`nearBudget` is cheap enough to triple, and now there is a number.**
  Stepped headless at the busiest stall, 600 ticks a run: the whole crowd
  step costs 0.24 ms a tick with ten minds and 0.08 ms with none, so a
  near-tier mind is **15 to 22 microseconds a tick**. Queueing, sitting and
  talking are all near-tier decisions, and twenty-five people stand within
  twenty metres at the evening peak while ten of them think. Going to 24
  costs about 0.3 ms a tick, which is one per cent of a 30-per-second
  frame. Small: one number.
- **`population` 300 draws 48 figures; 600 draws 96, for 0.11 ms a tick.**
  Measured at the same vantage. A person is 375 triangles, so doubling the
  city costs about 18,000 triangles on a frame that currently carries
  370,000, and **no draw call at all**. Small: one number, and it is the
  cheapest density in the game.
- **Opening hours still do not reach the crowd.** Every venue carries
  `hours`; `CrowdStation` carries none, so the market queue forms at three
  in the morning in front of a counter whose keeper went home at four in
  the afternoon. The fix is a shut station being unpickable, not a new
  system. Medium, and it is the same class of fault as a ride nobody ever
  watched.
- **A dog is one more geometry and one more draw call.** `places.json`
  gives four of the twenty-eight regulars to dogs, so the four-legged kind
  is wanted rather than speculative — and `CROWD_KINDS` is already a table
  the renderer reads, so a dog is a row, a body geometry and a head, not a
  branch. The street has 27 draw calls against 40. Medium.
- **The player's own serving spot is inside the stall.** The crowd was
  standing in the counter until this cycle, which the afternoon crop
  showed as heads lying on the countertop; the crowd now steps a metre
  clear of it, but `stand` in `packages/content` is unchanged and that is
  where the _player_ is put to buy. Worth one look from whoever owns the
  stall prop. Small.

## Lane F, 8 December — after shot 12 and the job sheet

- **The phone key should carry more than one badge.** It shows unread
  messages. It could also show the one thing that is about to cost you
  money: rent due tomorrow, a Roster shift you are late for. One dot, one
  colour, the most urgent only. Half a day. It makes the phone the thing you
  check rather than the thing you remember to open.
- **A job you can plan for, not only take.** The job sheet says a shift
  opens at 06:00. It could offer "wake me for this", which is a quest line
  and a clock mark, not a new system. One day. It turns the board from a
  menu into a week.
- **The Work tile should say your standing.** The phone's Work app opens the
  board; the tile itself could carry "on the books" or "shift at 18:00" the
  way Messages carries unread. Two hours, all from facts that exist.
- **The top bar is the heaviest thing between the player and the room.** It
  is 17% of a 390px screen and it is the founder's own board, so it is not
  being changed on my judgement — but a version that thins to the three
  meters while you are walking and fills back in when you stop is worth a
  look. Half a day, and `docs/screens/landscape/SHOT-12.md` has the frame.
- **One contact sheet, every screen, one command.** The proof shots are
  scattered across fourteen lane folders with different naming and, until
  tonight, different sizes — the work screens had never been shot in
  landscape at all. A single spec that walks every route at the four playing
  sizes would have caught that months earlier. One day.

### Lane S, 2026-12-08, second pass: from the proportion audit

- **The crowd has legs and still nothing moves them.** The walk is a bob
  and a sway applied to one rigid mesh, so ninety-six people cross the
  road with their feet welded together. Splitting the legs and the arms
  into their own instanced meshes would let them swing on the phase the
  renderer already carries, for two more draw calls out of the thirteen
  spare. Medium, and it is the largest remaining gap between our crowd and
  anything that looks alive.
- **The six keepers can be seen but not heard.** Each has three greetings,
  three haggles and three farewells written in `keepers.ts`, in the game's
  own voice, and a keeper standing behind a counter says none of them. A
  line over the head when a player comes within a few metres would cost a
  billboard and no new content at all. Small.
- **Twenty-two regulars are waiting on buildings.** `places.json` names a
  clinic, a bank, a library, a gym, a salon, a watch house and a depot in
  Market Row alone, each with a named regular and hours. The crowd side is
  finished for them: a station with a venue behind it grows its keeper and
  its hours on its own. What is missing is the venues. Large, and it is
  the district's own roadmap rather than this lane's.
- **A person behind a counter is drawn to the waist.** A stall is a solid
  1.5 m box and the keeper stands behind it, so from the playing camera
  they are a head and shoulders on a countertop. Correct, and it still
  reads oddly; a counter with a gap under it, or a keeper raised on a
  step, would fix it. Small, and it belongs to whoever owns the prop.
- **`HEAD_FRACTION` should govern more than the crowd.** The number is
  measured off the approved cast and now holds the crowd to it; the same
  measurement would catch any future character drifting out of our own
  proportions. Small: one shared constant and one test per figure.

## Suggestions lane, 8 December — after the legs and the rain

Five, with what each adds and roughly how big it is.

- **Footfall on the street, from the stride phase that now exists.** The
  legs swing off a phase the sim already carries, which means the exact
  moment a sole lands is known for every person in shot. A soft step on the
  nearest few, panned and ducked by distance, would make the crowd audible
  rather than only visible — the thing that separates a street from a
  diorama. Medium: a gain and a pan on one short sample, driven from the
  near tier only, and a hard cap on voices so a hundred people are not a
  hundred sounds.
- **Puddles that only exist when it has rained.** The weather already
  decides the sky, the fog, the lamps and now the sound; the paving is the
  one thing that never gets wet. A handful of flat, instanced dark discs on
  the kerb line, faded in over the hours after rain, would cost one draw
  call and tie the whole weather system to the ground the player walks on.
  Small.
- **A keeper's line on the street, once a bubble can take its own point.**
  Blocked on another lane today (see `docs/TODO.md`), but worth naming as a
  design and not only as a blocker: a keeper should greet you as you pass
  the counter, not only once you have opened the panel. The cheapest
  version is one line per keeper per visit, on approach, suppressed while
  the panel is open. Small, once the anchor can be supplied.
- **The umbrella test.** If rain now has a sound and a tint, the crowd
  should answer it with a silhouette: one instanced disc above a share of
  the people drawn, only in rain, only in the near and middle tiers. It is
  the single most legible read of "it is raining" at playing distance, and
  it is one draw call. Small, and it needs the founder's eye on whether
  raccoons carry umbrellas at all.
- **A sound budget, written down like the draw-call budget.** There are
  thirty beds and samples now and nothing says how many may play at once,
  how loud the sum may get, or what a new one costs the first load. The
  draw-call budget of 40 has kept the renderer honest for days; audio has
  no equivalent and is growing. Small: a number in `docs/FEEL.md`, a test
  over the manifest's total bytes, and a cap in the bus.

## Suggestions lane, 8 December — after the face

- **The townsperson's face panel reads as a mask, not a face.** Seen in
  `docs/screens/laneS/head-shapes-1440x900.png` now that there is a crop
  worth looking at: the pale front panel is a flat slab across the whole
  lower face, and with a nose on it, it reads as something worn rather
  than as a muzzle. Tapering it, or replacing it with the raccoon's
  cylinder at a shorter length, would cost nothing and fix it. Small.
- **The dog's hanging ears hang sideways.** `earDrop` is placed at the
  same height as the raccoon's side ears and so reads as two tabs rather
  than as ears that fall. Dropping them below the skull's widest point
  and leaning them out is three numbers. Small.
- **A mouth line, for the kinds with a muzzle.** The face now has a brow,
  two eyes with highlights and a nose, and stops there. One dark slot
  under the nose would finish it and is twelve triangles. Small, but it
  wants the founder's eye first: a mouth is the one feature that starts
  implying expression, and the cast's own art does not draw one.

## Lane F, 8 December — after the forecourt

- **A vehicle you own should be felt in the flat, not only in the garage.**
  The moment lane W can stand a bought bicycle at the kerb, the HUD's way-out
  panel should name it: "Your bicycle, at the kerb". Half a day, and it is
  the difference between owning a record and owning a thing.
- **A rung you can save towards.** The forecourt says "Short by 1,400 Coin"
  and offers the Work screen. It could also offer to mark one as the thing
  you are saving for, and the Wallet could count down to it. One day, and it
  turns a price into a goal.
- **Sell one back.** `sellVehicle` exists in the sim and nothing calls it.
  Two hours of screen for a flow the economy already supports.

## Suggestions lane, 8 December — after the human head

- **The approved roster has no human in it, and the directive requires
  humans.** All eight T-poses, all three sheets and all four cast images
  in `docs/refs/characters` are raccoons, while `docs/DIRECTIVE.md` §10
  names "humans, animals and a diverse wider population". Our human head
  is therefore invented from our own body rules rather than matched to
  approved art, and that gap should be closed by the founder, not by us:
  one sheet of three or four human neighbours in the cast's own style
  would give this lane the same authority `HEAD_FRACTION` has. Small for
  him, and it unblocks every human we build after this.
- **Hair that varies.** Every human in the city now has the same haircut,
  because hair is one pair of shells on the shared head. Two or three
  hair shapes, chosen by the same roll that picks skin, would cost one
  draw call each — which the budget cannot spare today and might after
  the vehicle catalogue lands. Worth costing before it is wanted.
- **Clothes that say what somebody does.** The coats are ten flat colours.
  The keepers already have names and hours; an apron on a grocer and a
  high-visibility coat on a rider would be the same instanced body with a
  second colour band, and would make the street legible rather than
  merely populated. Medium, and it wants a draw-call decision first.
- **The street now reads as a city, and that changes what the crops should
  show.** `afternoon-844x390.png` is the first frame where the pavement is
  people with a raccoon walking through it rather than a crowd of copies.
  It is worth putting that frame in front of the founder beside the one
  from this morning: it is the clearest evidence we have that §1.1 of the
  directive has actually landed, and it costs nothing to show.

## Suggestions lane, 8 December — two things priced, not built

Asked for by the coordinator: cost them first, bring the number, do not
build. The headroom they are measured against is **32 draw calls by day
and 33 at night, of 40** (`docs/screens/laneS/cost-844x390.json`), and
the standing rule is that anything taking us past 36 goes to him first.

**The rule these numbers come from, measured three times, not assumed.**
Batching is by geometry _and_ material together, so one `InstancedMesh`
is one draw call however many people are in it. The townsfolk's head
mesh cost exactly one (23 to 24), the dog's head exactly one (27 to 28),
and the four limb meshes exactly four (28 to 32). And an _optional_ part
costs the same one call for the whole city rather than one per wearer:
the raccoon mask is a single mesh scaled to nothing for everybody who
does not wear it (`apps/client/src/world/life/Crowd.tsx`, the mask band
and its `scale.set(0, 0, 0)`).

### Hair that varies — **one draw call, and it buys more than a haircut**

Hair is merged into the human head geometry today, so it is free and it
is the same hair on every person in the city. Worse, and this is the
part worth knowing: its colour is a _shade of the one instance colour_,
so hair can only ever be a darker version of that person's skin. There
are no fair-haired people and no grey-haired people in this city, and
there cannot be while the hair lives in the head.

Moving hair into its own instanced mesh costs **+1 draw call: 33 by day,
34 at night**, and buys two things at once —

1. **Hair colour independent of skin**, for every human, because that
   mesh gets its own `setColorAt` per person. This is the bigger half,
   and it is the half that is invisible in a cost table.
2. A second silhouette costs **+1 more** (34/35), a third +1 again
   (35/36, which is the line).

So the answer to the question as asked: **one extra shape, not four** —
and the first one is worth taking even if we never add a second style,
because it unlocks hair colour. About 120 triangles a head, unchanged.

### Clothes that say what somebody does — **one draw call for all of them**

Same trick, and it prices better than it sounds. A single garment mesh —
a tabard, the simplest shape that reads as worn — is **+1 draw call for
the whole city**, scaled to nothing for anybody not working, and it
carries its own per-person colour. So a grocer's apron, a rider's
high-visibility coat and a depot worker's overall are **the same mesh in
three colours**, not three meshes. Roughly 40 triangles a wearer.

A second silhouette (a coat with sleeves, say) is +1 again.

**Together, hair and one garment layer: 34 by day, 35 at night, of 40**,
leaving five for the vehicle catalogue — inside the line, but it is the
coordinator's call, and the catalogue should probably state its own
number first, since fourteen kinds is the larger claim on the budget.

**The caveat worth saying out loud.** A mesh scaled to nothing still
costs an instance-matrix write per person per frame. That is CPU, not a
draw call, and the mask has been paying it for every citizen in the city
since the kinds were written, so the shape of that cost is already known
and is not what moves the frame.

---

## Lane S, 8 December — five, off the back of the garment and the props

Written after the work garment landed and after every prop on the pavement
was measured against the crowd. Each one says what it adds and roughly how
big it is. Nothing here is started.

### 1. The whole kit measured, not just the furniture — **medium**

`apps/client/src/world/streetProps.test.ts` measures the bench, the bin,
the planter and the street stall against the cast, and all four were
wrong, three of them badly. **Nothing has yet measured a building.** Door
heights, shopfront glass, kerb height, the awning over a shop, the sign
band, the railing, the step up to a door: every one of those is a number
somebody chose, and a door a raccoon cannot walk through is the same class
of fault as a bench nobody can sit on. The method is already written and
costs nothing to extend — the same ratio arithmetic against a 1.70 m
adult, read off the parts the kit actually builds. Adds: the first honest
answer to the founder's acceptance question about whether buildings and
characters are correctly proportioned.

### 2. The crowd carries what it just bought — **+1 draw call, small**

`docs/FEEL.md` §3 says a carried thing is in the hand, and it is built for
the player. On the street it is not: somebody reaches the front of a queue,
is served, and walks away with empty paws. One instanced mesh — a bag, the
simplest shape that reads as carried — parented to the walk and worn only
by people who have just been served, is **one draw call** by the same
arithmetic as the garment, and zero when nobody is carrying. It also makes
the queue mean something to a player watching it, which is the cheapest
"the world is alive" there is.

### 3. Compact the mask mesh too — **tiny, and it gives a call back**

Hair and the work garment are written compactly, so they cost nothing at an
hour when nobody wears one. The raccoon mask band is still written at every
person's own index and scaled to nothing for the rest, which means it costs
a draw call on a street with no raccoons on it and an instance-matrix write
per citizen per frame either way. Same change, a few lines, and the
measured budget gets the call back wherever the crowd is all townsfolk.

### 4. A leg that bends, so sitting reads as sitting — **medium**

The crowd's legs are rigid, which is why sitting has always been a cheat: a
lean and a settle. Now that a seat's height travels with the person, the
honest version is reachable — a second leg geometry with the shin split
from the thigh, swapped in for the seated, which is **+2 draw calls and
only while somebody is sitting** if it is written compactly like the
garment. It would also give the walk a knee, which is the single biggest
remaining tell that these are instanced boxes.

### 5. A guard against the bug that ate the hair — **small**

The hair work shipped, typechecked, tested green and rendered nothing,
because the mesh was added to the component and left out of the loop that
publishes instance counts. `CROWD_MESHES` and a `satisfies` check fix it
for the crowd. The same shape of bug can happen in any instanced renderer
we have — the fleet, the kit, the lamps. A tiny lint rule, or a shared
`publishCounts` helper every instanced renderer calls, would close the
class rather than the instance. Worth doing before the next lane adds a
mesh.

### 6. The raccoon in the crowd is not the raccoon you play — **small, but it is a decision**

Measured, not guessed. The playable raccoon's height is fixed by the model
contract at **1.10 m** (`CHARACTER_HEIGHT_M`,
`apps/client/src/scene/normaliseCharacter.ts:16`). The raccoon kind in the
crowd is the figure in `body.ts` at `heightScale: 1`
(`packages/content/src/city/crowd.ts:631`), which is `headY + headRadius` =
**1.19 m**. So every raccoon on the pavement stands 8% taller than the
raccoon the player is, and they are supposed to be the same animal — the
one comparison a player makes without being asked, because their own
character is in the frame beside them.

The fix is one number (`heightScale: 0.92` on the raccoon kind) and it
would ripple through every ratio the crowd is measured by, which is why it
is not done here: it changes what the founder sees and the spec does not
settle which of the two heights is right. **Either the crowd raccoon comes
down to 1.10 or the player's contract goes up to 1.19** — but they should
not be two different animals.

---

## Lane W, 8 December: five from wiring the drive up

### 1. The horn, and a car that is heard before it is seen — **small**

A car now moves under a player's thumb and makes no sound at all. The street
already has a sound layer and the fleet already knows every vehicle's speed.
An engine note pitched to speed, a door that shuts when you get in, and a
horn on a button would do more for "it feels like a real car" than any
geometry would. Half a day, no draw calls, and it is the one sense the drive
is currently missing.

### 2. Traffic that reacts to the player's car, not only to raccoons on foot — **medium**

`stepTraffic` gives way to `walkers`, and the driven car is written into that
list, so other vehicles already slow for it — but as if it were a pedestrian
in the road. A car waiting at a junction for the player, and a player who has
to wait for a gap, is the difference between a road and a track. The rule is
in `packages/sim/src/transit/traffic.ts` and it is a lane-occupancy test, not
a physics problem.

### 3. Park where you left it, for good — **small, needs lane F's nod**

Today a parked car survives the session and not a reload: `OwnedVehicle`
carries `keptAt: 'home-kerb'` and nothing finer. A `leftAt` pose on the
record, its zod schema, and a `parkVehicle` rule in the sim would make it
permanent. It touches the garage record lane F's forecourt reads, so it is a
contract note rather than a silent change.

### 4. A passenger seat, and a roommate who asks for a lift — **medium**

`seatSpot` already takes a side and a two-wheeler already has none. One more
seat is one more rest frame, no geometry at all, and it turns driving from a
solo verb into a social one: _"drop me at the market"_ is a quest, a fare and
a reason to own the bigger car.

### 5. A camera that frames the road, not only the car — **small**

The drive camera runs ahead of the car in proportion to its speed, which is
right. The next notch is a slight drop in pitch at speed, so a fast car sees
further down the Row and a parked one sees the pavement it is parked at. It
is two numbers in `DRIVE_VIEW` and a blend in the rig, and it is how a
driving camera reads as a driving camera rather than a follow camera.

## Lane F, 8 December — five off the back of the contextual panel

### 1. An action queue, the one idea the directive singles out — **medium**

`docs/DIRECTIVE.md` §2A names it: _"the single most transferable idea: an
action queue."_ The panel is now the one place verbs are chosen, so the
queue has somewhere to live for the first time. Tapping a second row while
one runs would add to a queue rather than be refused with "Busy right now",
the panel would draw it as two or three small rows under the ring, and any
of them could be dropped. It is one array in the sim's side of the seam and
one list in the panel; today a player who taps a second thing is simply
told no.

### 2. The panel on the street: counters, the lift, and the ways out — **medium**

Contract §6 steps 6 and 7. `CounterPrompt` and `LiftPanel` are lane W's own
controls with their own shapes, and a shop counter is the most obviously
contextual thing in the game. Once places arrive as targets with their
hours, "Order a drink — shuts at six, opens at eight" is a dimmed row with a
reason on it rather than a control that vanishes, which is what teaches a
player the city has a clock.

### 3. Two of a thing, named apart — **small**

The flat has two plants and two pairs of slippers and the panel collapsed
the duplicate rows, because two identical lines read as a bug. The better
answer is upstream: a target that says _which_ one — "the plant by the
window", "the one on the sill" — the way the ways out name where a door
leads. It is a line of data per object on lane W's side and nothing at all
on mine.

### 4. A reason you can act on, not only read — **small**

A refused row carries its sentence: "You are 40 Coin short", "Too tired for
that." The forecourt already does one better and offers _Find work and come
back_ under its refusal. The panel should do the same: a purse refusal
offers Work, a need refusal offers the thing that fixes the need. The
routes all exist; it is a map from refusal kind to destination, and it is
the founder's rule about dead controls taken one step further.

### 5. The wheel, honestly reconsidered — **small, needs a decision**

The radial wheel finds the nearest thing that cooks, cleans or rests. The
panel now lists those things by name, with their state and their reasons.
The wheel is a rung of the 390-pixel ladder spent on a worse version of the
panel's job, and the ladder is why the panel gets one row on a phone rather
than three. I am not touching it — it changes what the founder sees — but
it is the single biggest thing standing between the panel and the budget
the contract wanted.

---

## Lane W, 8 December: after measuring a seated raccoon

### 1. A `sit-chair` clip with the knees forward — **medium, needs the rig**

Measured off the rig in a browser: through the whole generated `sit` clip
the hips are held 0.227 m above the raccoon's own origin and the toes stay
**behind** the hips, not in front of them. That is a squat, not a sit. With
the seat geometry corrected he now sits on the chair with his legs hanging,
which reads right from the flat's camera and thin at the closest zoom:
there is no thigh and no knee in the silhouette. A second clip — hips level,
knees forward, shins down — would finish it, and `restClip.ts` already has
the machinery to hold a named span of a clip. Lane S has the same finding
from the other end ("these legs do not bend").

### 2. The sofa's back is taller than a seated raccoon — **small**

Seated correctly, his shoulders are at about 0.85 m. The sofa's backrest top
is 0.88 m and the flat's camera looks down over it, so a raccoon sitting on
the sofa is a pair of ears above a red wall. The honest fixes are to lower
the backrest to about 0.72 m, or to let the camera ease a few degrees round
when the player sits with their back to it. The fix that is **not** allowed
is floating him up again, which is the bug the founder photographed.

### 3. Seat anchors on the furniture that has none — **small**

Chairs and stools get an anchor derived from their footprint; everything
else with a `sit` verb gets nothing and falls back to the standing point in
front of it. The sofa's three are authored by hand in `flat-3b.ts` and are
the only authored ones in the flat. A bench, a bed edge, a balcony rail or a
step is a line of data each, and each one is somewhere a raccoon can be seen
to rest rather than hover.

### 4. A proof page for poses, beside the references — **small**

`docs/screens/sitting/` now holds eight frames nobody will ever find again.
One markdown page per pose, with the frame, the measured numbers under it
and the reference it is matched against, would make the next lane's "is this
right?" a thirty-second question. The measuring is already in `perfStats`
and the spec; only the page is missing.

### 5. Name a duplicate rather than drop it — **small, revisits lane F's idea 3**

Two plants in reach now collapse to one row, because the balcony alone has
four of them and no qualifier the data can produce would tell them apart.
If per-object names were authored — "the tall plant", "the one on the sill"
— the collapse could keep both rows honestly. That is a line of copy per
duplicated object in `flat-3b.ts`, and it should be a decision rather than a
default: a choice between two rows is only worth offering if the player can
tell what they are choosing between.

---

## Lane L, the living room against prop sheets 08, 09 and 10 — 8 December

### 1. Two prop kinds the sheets have and the flat does not — **medium**

Sheet 09 draws a speaker set and sheet 08 a chest of drawers; both would
land in a room we already own. They are not geometry work, they are data
work: a new `ObjectKind` is a line in `packages/content`'s union, a builder,
a registry entry and somewhere in `flat-3b.ts` to stand. Nothing on either
sheet needs a colour the palette does not already have, so both are free in
draw calls. I did not add them in this pass because placing furniture in
the flat is the content lanes' call, not a geometry lane's.

### 2. A material-group budget, enforced, not remembered — **small, now half done**

`apps/client/src/scene/props/materials.test.ts` counts what the flat's props
cost to draw — distinct surface/colour/opacity groups, which is exactly what
`mergeParts` batches on — and holds it at 48. The street has no equivalent,
and `docs/GRAPHICS.md`'s "24 by day, 26 at night" is a number somebody
measured by hand once. The same twenty-line test over the district kit would
stop the next lane spending a draw call by accident.

### 3. The screenshot specs should record the before, not just the after — **small**

Four `*-shots.spec.ts` files now write a `cost-*.json` beside their frames,
each with a ceiling hard-coded from a measurement taken in a different week.
If the number were written to the file as `{ before, after }` by a spec that
reads the previous JSON, a regression would be visible in the diff instead
of only in a failing assertion nobody can date.

### 4. Leaves sway; nothing else in the flat moves — **medium**

The `leaf` surface drives a sway shader, and the rebuilt plant now has nine
leaves and a crown on it, so the flat finally has a prop with life in it.
Curtains are on the same surface. The things that should move and do not:
the washing heaped over the basket, the pages of an open book, a mug's
steam. Each is an existing part moving to the `leaf` surface, which costs
one draw call per colour that is not already on it — so it is worth doing in
one pass rather than one prop at a time.

### 5. The sofa is still the flattest thing in the room — **small, blocked**

It is the largest object in the frame and the camera sees its back. The arms
now have a pad in the lighter red, which is as far as this lane could go
without touching the backrest, whose height is the founder's open decision.
When that decision lands, the back wants the same treatment the arms got: a
cushion line in the lighter red, so it reads as upholstery and not as a
painted wall.

## From lane P — the platform, 8 December

### 1. An offline screen in the game's own art — **small**

There is now a service worker, so an installed copy opens with no network
and gets as far as the boot screen before the server lookup fails. The
honest next step is a card that says the flat is unreachable and offers a
retry, in the same chrome as the rotate card. Perhaps a dozen lines, and it
is the difference between "the game is offline" and "the game is broken".

### 2. Offer the install, rather than waiting to be installed — **small**

Chrome fires `beforeinstallprompt` and we drop it. Caught and stashed, the
title screen could carry a quiet "Add to home screen" next to SETTINGS that
only appears where the browser says it is possible. It is the single
cheapest thing that turns a link into an app on someone's phone.

### 3. A screen that keeps the phone awake — **small**

`navigator.wakeLock` on entering the flat and released on leaving it. A
life sim has long stretches where nobody touches the glass, and a phone
that dims mid-chore is the most avoidable interruption on the list.

### 4. Measure the frame rate somewhere with a GPU — **medium**

Everything in `perf/` is written against a frame rate nothing in this
container can produce, so the quality ladder's drop step has never once
been seen to fire. A single smoke job on a runner with a real GPU, writing
`fps` and `dpr` from `__roomatePerf` to a file, would turn §3's performance
line from an intention into a measurement.

### 5. Teach the title screen to be short — **small**

The overflow lane P found is one symptom of a general thing: screens are
laid out as a centred column and a landscape phone is 390px tall. A
`useIsShort()` variant of the title layout — two columns, art beside the
buttons — would fix it properly rather than by shaving a row off.

## 8 Dec 2026 — Lane G, from the §13 game-feel audit

### 1. Slow him into a hard turn — **small**

`stepMovement` keeps full speed through a 180°, so reversing at a run draws
a wide arc before the body comes round. Scaling the target speed by how
closely the heading already matches the stick (a floor of about 0.4, so he
never stalls) tightens that into the turn a player expects. It is a feel
change, not a bug fix: it should be judged on a phone, beside the current
build, before it ships.

### 2. The camera looks a little ahead of a run — **small**

The follow is a pure deadzone today: the raccoon is always in the middle.
Pushing the look point a fraction of a second along his heading while he is
running gives the frame somewhere to go and is most of what makes a chase
camera read as a chase camera. Half a metre at run speed, eased, nothing at
a walk.

### 3. Sync the stride across walk and run — **medium**

Breaking into a run restarts the run clip at frame zero, so the stride jumps.
Normalised phase sync is the usual answer, but our walk clip is 4.17 s and
the run 0.70 s: unless each is a whole number of strides, matching fractions
matches nothing. The honest version is to measure the stride count of each
generated clip once, store it beside `walkClipSpeed` in `packages/content`,
and sync on strides rather than on fractions.

### 4. A step on the stairs, a scuff on a turn — **small**

Footsteps are one sample per surface per gait. A scuff on a hard turn and a
different sample for the first step out of a stand would do more for the
sense of weight than any further work on the clips themselves.

### 5. A frame-rate harness that does not need a GPU — **medium**

Every ease in the client is `1 - exp(-delta / time constant)`, which is only
frame-rate independent if nothing reads a raw delta. That is checkable
without a GPU: drive the client's frame loop from a fake clock in a test and
assert the same second of easing lands in the same place at 15, 30 and 60
frames a second. `drawnFollow.test.ts` does it for one function; the camera
rig and the rig's lean deserve the same.

---

## Lane M, the dirty flat — 8 December

### 1. A chore that clears the thing you are standing in front of — **medium**

The ten mess states are keyed to one number, so doing the washing up raises
cleanliness and, somewhere above 70, the dishes vanish from the sink. It
would read far better the other way round: `sink-wash-up` clears
`mess-dishes` itself, `bins-out` clears `mess-bin` and `mess-rubbish`, and
cleanliness is what decides when they come _back_. One field on the chore
definition and a small set of cleared ids in the household state.

### 2. A breakage system to switch the five faults on — **medium**

A cracked pane, a burst pipe, a snapped chair leg, a blown bulb and a tap
that will not stop are built and placed and wired to a set of fault ids
nothing fills. What is missing is the thing that breaks them: an event in
`packages/sim/src/events` that picks a fault on a bad roll, a repair
interaction that clears it, and a cost in the jar. The art is done; the rule
is a day's work.

### 3. Mess that appears where it was made — **small**

Every state stands at a fixed spot. The spill is always on the same square
metre of rug. One line of seeded choice per state — two or three candidate
spots in `MESS_STATES`, picked by the sim's own RNG at the start of a run —
would stop a second playthrough looking identical without costing a frame.

### 4. A chore gives the mess a shove before it goes — **small**

Mess appears and disappears between two frames. A half-second scale-down and
a puff of the existing dust motes when a state clears would make a chore
feel like it did something. `SceneLife` already has the motes.

### 5. Grubbiness on the floor itself — **medium**

Fifteen objects is a flat with mess _in_ it. The flat is not actually
dirtier: the boards, the tiles and the worktops are the same colour at 10
cleanliness as at 100. A single translucent grime decal per room, its
opacity driven by cleanliness, would do more than another five props — at
the cost of one draw call per surface it is painted on, which is why it is
not in this lane.

---

## Lane W — what a raccoon wears, 8 December

### 1. The wardrobe cannot show a single garment — **small, and blocking**

`WardrobeScreen.tsx` lists `wearablesForSlot(slot)` and then resolves each
one through `SHOP_ITEMS.find(...)`, dropping anything the corner shop does
not stock. Every garment lives in `packages/content/src/catalogue/`, not on
the shop's shelf, so the Body and Legs tabs are empty however much clothing
the player owns — the Pockets screen is the only way to put a coat on. The
fix is one line of resolution (`buyable(id)` already answers for both lists)
plus `wearablesForSlot` reading the catalogue too. **The screen is another
lane's file, so this was written down rather than made.**

### 2. The shop has no icon for a garment — **small**

`ShopItemDef['icon']` is a closed union and `screens/parts/itemIcons.tsx`
maps it with an exhaustive `Record`, so adding `shirt`, `trousers`, `hat`,
`scarf` or `vest` to the union fails the build inside a screen. Until those
five names exist, no garment can be sold over the corner-shop counter — only
through the catalogue. Lucide has `Shirt`, `Tally1`, `HardHat` and friends.
Owner: the screens lane.

### 3. The outfit is stored twice and can disagree — **small**

`profile.outfit` is persisted, and `outfitFrom(things)` derives the same
answer from the worn lines. The flat reads the second, the wardrobe's stage
reads the first, and only `putOn` writes both — so a save written any other
way shows a dressed raccoon in the flat and a bare one in the wardrobe. One
of them should be derived at read time.

### 4. Garments do not follow the arms or the legs — **medium**

A worn thing copies one joint. A sleeve therefore hangs from the shoulder
and stays there while the arm swings, and a trouser leg follows the hips
rather than the knee. It reads at the game camera and it does not read in a
close-up. Binding a garment to two or three joints — shoulder and elbow,
hip and knee — would cost one more matrix per limb and no draw calls.

### 5. Weather should choose the coat — **medium**

Fifteen garments exist and nothing in the game has an opinion about which
one. A raincoat in the rain, a puffer on a cold morning, a hi-vis on a work
shift: a small rule in `packages/sim` that suggests a garment the player
already owns, and a line of speech when they ignore it, would turn a
wardrobe into a reason to own two coats.

## Lane V, 8 December: the street's furniture and the fleet

### 1. Draw the ground and the streaming kit in one group — **small**

`DistrictView.tsx` builds two batch maps and renders both. Any batch used
in both — `chunk`, `blob`, `roof` today — is two `InstancedMesh`es and two
draw calls for one shape and one material. Grouping the ground's instances
into the streaming map before `groupBy` would hand back three of the forty
calls immediately, and the street is at 39 of 40 at night. It is a dozen
lines in one file and it is the cheapest call on the board.

### 2. The street lamp's head is a lump of dough — **small**

The lamp fitting is the district's twenty-faced blob left round, and close
to the camera it reads as a dumpling on a pole; the emissive pane under it
reads as a yellow card floating in the air. Both are in
`docs/screens/street/night-market-stalls-1180x820.png`, bottom left. A
squashed blob and a shade that meets the pane would fix it in the batches
that already exist.

### 3. People walk through parked cars — **medium**

`docs/screens/street/day-market-stalls-844x390.png` has a townsperson
standing inside the flank of a parked saloon. The crowd's walk does not
know the fleet is there. A parked vehicle is a rectangle the crowd could
avoid for the cost of one test per person per step.

### 4. A night fleet, for free — **small**

`PER_VEHICLE.lamp` is four and all four are lit by the sun. At night the
head lamps should carry the emissive the shop windows already use, which
is a colour change on instances the fleet is drawing anyway. Headlamps
coming on at dusk is the single cheapest piece of life the Row can buy.

### 5. Shoot the street against a frozen client — **small**

Five of nine attempts at these frames died because another lane saved a
file and the shared dev server reloaded the page mid-walk. `?at=` is
dev-only, so a production build cannot stand in. Making `?at=` survive a
build behind a flag, or giving the shot specs their own Vite server on
their own port, would make every lane's street proof repeatable.

## Lane 1 — world and gameplay, 9 December

### 1. Wire `respondTo` into the greeting the player already has — **small**

`greetablesInRange` finds who you can say hello to and the client answers
with `GREETING[id]`, one fixed line per character forever. Replacing that
one lookup with `respondTo` is a few lines on the server and it is the
whole difference between a flat where three raccoons say the same thing
every time and a flat where the Hustler gets shorter with you each time you
leave a plate out. Everything behind it is built and tested.

### 2. A favour path, so `addFondness` is ever called — **small**

`agents.ts` records a grievance when somebody leaves a mess. It has no
mirror for somebody clearing one. The same few lines, inverted, at the
point where a raccoon finishes a `tidy` on an object another raccoon made
dirty: that is the one write that turns fondness from a type into a
feeling.

### 3. The pair-anchor head turn wants a bone, not a facing — **small**

`pairAnchors` hands back a `headTurn` in radians, and nothing reads it. The
machinery is already there: `GESTURE_POSES` bends `mixamorig:Neck` and
`mixamorig:Head` off whatever clip is playing, at no draw-call cost. A
three-quarter body with the head turned to the partner is the difference
between the reference frames and two raccoons facing a wall.

### 4. A reason for the _player's_ own raccoon, on the pause screen — **medium**

`reasonFor` reads a goal, meters, grievances and company. The player's
raccoon has all four. A line on the pause or recap screen — "you spent
Tuesday avoiding the sink" — is the same function pointed the other way,
and it is the cheapest piece of writing in the game.

### 5. Watcher reactions want the `notice` gesture they already have — **small**

`noticeOf` in `gesture.ts` already turns a raccoon towards something that
happened near it, and `watcherRing` already picks who should be watching
and from where. Joining them is one call: the ring stands, and every
watcher's head comes up at the moment the performer starts. Lesson 2 of the
references is this pair of functions and nothing else.

## 2026-12-09 — Lane X (frontend and social experience)

### 1. The chip stack beside a pair, once there is anything to say — **medium**

Lesson 8 of the experience references, and the right shape: choices as a
short vertical stack of world-anchored pills beside the two characters,
never a sheet. It is **not built**, and deliberately: `greetTarget` in
`packages/sim/src/interact/targets.ts` gives a roommate exactly one action,
"Say hello", and only until you have met them. A stack of one chip that
then empties is a door onto nothing, which `docs/FEEL.md` §10 forbids. The
moment a second social verb exists, this is a day's work: the projector,
the anchor registry and the clearance rule are all already in place, and
`hud/ReactionLayer.tsx` is the pattern to copy.

### 2. Reactions should answer the sim's own events, not only speech — **small**

`hud/reactions.ts` raises a watcher's mark off a spoken line, because a line
is the only social event the store publishes. The sim lane has since landed
`watcherRing` and `reasonFor` in `packages/sim/src/ai/`. A performer event —
somebody starting an activity others can see — would let the ring that
_stands_ and the marks that _float_ be the same moment, which is lesson 2
and lesson 1 together rather than separately.

### 3. Every screen's own stylesheet should ask its panel, not the window — **medium**

`.panel` and the shell's `.inner` are container contexts now, and the
wardrobe uses them. Forty-odd `@media (min-width: 768px)` rules remain in
`apps/client/src/screens/**`, and every one of them fires on a phone held
sideways, which is 844 pixels wide. They are not all wrong — some of them
really do want the window — but each one is an unasked question. A sweep,
screen by screen with a frame at 844x390 beside it, would close the bug
class the coach mark and the wardrobe rail both came out of.

### 4. The wool jumper swallows the head in the wardrobe preview — **small**

Visible in `docs/screens/wardrobe/legs-tab-1440x900.png`: the body garment
reads as a barrel that covers the raccoon's chin and part of his muzzle at
preview scale. The shape is `scene/garmentShapes.ts`, which belongs to the
wearables lane, so it is logged rather than touched.

### 5. The slot chips scroll with no sign that they do — **small**

The wardrobe's seven slot chips overflow a narrow panel and scroll
sideways. Nothing says so: on a landscape phone the last chip is simply cut
by the panel edge, which reads as a bug rather than as a rail. A fade at the
cut edge, or the half-chip peeking that the tabs already almost do, is a
few lines and it is the same pattern every horizontal rail in the game will
want.

---

## Lane: Market Row as a place, 9 December

### 1. The night street has nobody on it — **medium**

Measured, not felt: stepping the crowd headless at half past nine with the
viewer at the market hall puts **sixteen** people inside thirty metres, of
whom fourteen are walking and two are sitting. No queue, no counter, no
pair. Every venue on the Row but the corner shop has shut, and the two
night roles are low weight on purpose (`CROWD.population` notes), so the
night is empty by construction. The references do show long gaps at
night — but they also show the one lit thing with people round it. One
venue that trades late, with its own keeper and its own reason, would
carry the whole hour. It is content, not engine: a venue row, hours, a
keeper and a stall.

### 2. Nobody sits where the camera can see them — **small**

Seventy-two bench stations stand on the Row, and sitting is a near-tier
decision with a budget of twenty-four minds, so the number of people
sitting in any one frame is bounded by how many benches are inside the
near radius — which on the market frontage is none. Benches are placed by
density round every block; the Row's own frontage has none authored. Two
benches and a planter placed deliberately on the market frontage would
put a sitter in the demo frame for no draw call at all.

### 3. The ground's instances could hand back three draw calls — **small**

`DistrictView` groups the static ground (`streetParts` + `streetFurniture`,
**4,086 instances**, measured) separately from the streamed parts
(**7,812**), so every batch present in both is drawn twice. Merging them
before `groupBy` returns three calls. It is not free: the merged lists are
rebuilt whenever a block changes tier, so the ground's 4,086 matrices and
colours would be re-uploaded during a walk rather than once at load — a
third more upload work at exactly the moment a player is moving. Worth
doing when something actually needs the headroom; the street measures 37
by day and 39 at night against 40, so nothing does yet.

### 4. A stall should sell what it is selling — **small**

The four counters are bare boards. Each stall already names its items, and
the flat's prop lane has code-geometry crates, tins and jars. A handful of
boxes on each counter, coloured from the stall's own palette, is one more
reason to walk up to it and costs matrices only — the `stall` part is
already a `chunk`. It is also lesson 3: a place is converted by its props.

### 5. The crossing has no reason to be crossed — **medium**

The Row has a zebra crossing with traffic that gives way, and nothing on
the far pavement a player wants. The far side is facades. One venue door
opposite the market — anything, a launderette with a keeper — would make
the crossing a journey instead of paint, and it is the cheapest way to
make the Row feel like two sides of a street rather than one frontage and
a backdrop.

---

## 9 Dec 2026 — the presence lane, after the camera experiment

Five, in the order I would take them.

### 1. The street should rest where the flat rests — **small**

`StreetScene.tsx` asks the rig for `zoom="wide"`, so Market Row rests at the
building stop, 17 m, and the raccoon is **9.1%** of a landscape phone there
— worse than the flat has ever been, and measured, not guessed
(`docs/screens/presence/before-11-standing-street-844x390.png`). The fix is
one number: `CAMERA.distanceLandscapeWide` 17 → 12, which still frames
16.4 m and so still shows the whole 12 by 9 m flat at the dollhouse stop,
and takes the street to 12.9%. Not taken in this lane because it re-frames
every shot the street lane is taking right now.

### 2. The raccoon is 1.1 m in a flat built for someone 1.75 m — **large, needs the founder**

Measured off `flat-3b.ts`: door 2.1 m, wardrobe 2.0, sink 0.95, counter
0.92, table 0.75, sofa cushion 0.66. A character those props were drawn for
is about 1.75 m tall. Ours is 1.1, so his hip is below the cushion he is
meant to sit on and the worktop is at his chin. That is half of why he
reads as small, and no camera fixes it. It is an art-direction decision
(GRAPHICS.md §0) and it is bigger than it looks: the arm of the experiment
that raised him to 1.5 m made him visibly taller than the townspeople,
because `CROWD_LOOKS.height` is a separate scale that would have to move
with him. Either raise them together or lower the furniture; do not do one.

### 3. A framing that keeps the roommates in it — **medium**

The resting camera came in by three metres, and the price is that fewer
characters are in one frame: `after-09-group-844x390.png` has only the
player where `before-` had two. The offscreen markers already point at the
others, so nothing is lost — but a social game wants its cast in shot. A
soft widen while two or more raccoons are within a few metres, eased on the
same clock as the chore push-in, would do it without a second camera.

### 4. Make the ten moments a kept spec, not a lane's tool — **small**

`tests/e2e/presence-shots.spec.ts` photographs the founder's ten moments
with the camera distance and draw calls beside each one, and it is the only
thing in the repository that can answer "is he big enough yet" with a
number. It belongs in whatever runs before a visual review, the way
`landscape-shots.spec.ts` does.

### 5. Two specs still photograph a game we stopped shipping — **small**

`cameraLadder.test.ts` works at 390/844 and lists its sizes portrait-first;
`palette.test.ts` carried a comment explaining the close framing in terms of
a tuning done at 390x844. Both predate the move to landscape on
2026-12-08. The comment is rewritten; the aspect constants are not, and
until they are, a test can pass on a screen nobody plays on.

## 90. A night at The Long Night (medium)

The venue is built and empty. Give it an evening: the stage lights come up
at nine, a handful of raccoons drift in from the square, the jukebox picks
a track, and the pool table has a queue. It needs the crowd system to know
about indoor venues, which it does not yet. This is the one thing that
turns the room from a set into a place.

## 91. Sit, play, and order (small)

Forty new prop kinds landed as scenery because `interactions.ts` was being
edited elsewhere. The bench, the banquette, the armchairs and the beanbags
want `sit`; the pool, foosball and darts tables want a `play` verb with a
short loop and a score; the bar wants `order`. Each is a few lines of
content against machinery that already exists.

## 92. The square as the meeting point (small)

The square is seventy metres west of the front door and nothing sends you
there. Make it the default rendezvous: the roommate who is out is "at
Fairlight Square", chores and jobs post there, and the bandstand runs
something on an hour. Costs one line of content per hook.

## 93. A market day on the square (medium)

The stalls kit already exists on the Row. Once a week, fill the square's
apron with it: six stalls, a crowd, and prices a little better than the
shop. Reuses the stall props and the crowd, adds a day-of-week rule.

## 94. The arch means an entrance (small)

The gateway arch reads well but stands on the pavement doing nothing.
Put it on the path the player walks in on and the square gains a threshold
— a small camera ease as you pass under it would sell the arrival.

## 95. A resting-framing rule for every scene, not just the two we have (small)

`CAMERA_READABILITY.minRestingFraction` now holds any scene that names a
zoom to a rung the raccoon is still the subject of. Three places still name
a framing without going through it: the dev `?zoom=` override, the camera
views in Settings, and anything a future interior passes. A single
`restAt={...}` prop on `CameraRig`, with the rule applied inside it, would
mean a new place cannot be built with the founder's complaint in it.

## 96. The flat is furnished for a 1.75 m tenant (medium, needs the founder)

Door 2.1 m, wardrobe 2.0, sink 0.95, counter 0.92, table 0.75, sofa cushion
0.66, bed 2 m long — against a 1.1 m raccoon. The camera work of 9 December
made him a fifth of the screen; it cannot make him the right size _against
the room_, and the room is the ruler the eye uses. Two routes, and they are
not equivalent: scale the flat's body-set heights by 1.1/1.75, which leaves
the street's human NPCs taller than the doors they walk through; or raise
the raccoon towards the world, which is a world-scale decision and re-opens
the camera distance. The second is the one that agrees with the street.

## 97. A scale ruler in the debug overlay (small)

A metre stick drawn at the raccoon's feet, and his height printed beside the
camera distance, behind `?debug=1`. Every argument about proportion in this
repository so far has been settled by somebody re-deriving the same
arithmetic by hand; this would settle it by looking.

## 98. The HUD's right-hand ladder as one file (small)

Four components measure from the bottom right with their own numbers, and a
comment in `hud.module.css` lists the rungs — 82, 140, 211, 214, 262, 318 —
that each of them has to keep by hand. One exported set of tokens, read by
all four, would make the next control on that edge a one-line change instead
of an audit.

## 99. A landscape layout test that runs on the HUD, not on a screenshot (small)

`doing-card.spec.ts` measures a card's box against the viewport and fails if
it leaves the screen. Three or four more of those — the quest card, the
block pill, the ways-out rail, the emote fan — would catch the whole class
of fault the founder has reported twice, at the four playing sizes, without
anybody having to look at a picture with a ruler.

## 100. The gift chip should give the thing in your paws (medium)

`PAIR_CHIPS` offers "Share food" and the refusal "Paws empty." when you are
carrying nothing, which is honest but thin: the flat already knows _what_
you are holding. Naming it on the chip — share the cold pizza, hand over the
mug — and having the answer mention it would turn four approaches into as
many small scenes as there are things in the flat, with no new systems.

## 101. A want on every roommate (medium)

The roster now says how each roommate feels about you. The other half of a
line-up is what they want: a line under the name, read off whichever need is
worst or whichever grievance is live, so the cast reads as three people with
something on their mind rather than three moods. It would also give the
chips somewhere to point.

## 102. Floor marks for the rooms, not only the raccoons (small)

Fifteen marks are drawn under whoever is busy. The same decals, laid under a
room's fixed jobs — the sink, the cooker, the desk — at a low opacity, would
tell a player where a chore lives before they have walked to it, which is the
wayfinding the flat currently does with a prompt that only appears in reach.

## 103. A quiet-hours look, not only a quiet-hours voice (small)

Speech already drops to a whisper between 23:00 and 06:00. The room does not
change with it. Dimming the flat's lamps, cooling the daylight and slowing
the idle gestures over the same hours would make the whisper read as the
hour rather than as a style, and it is three numbers in `content`.

## 104. One shot of every drawn mark in the gallery, as a guard (small)

The chip marks and the speech containers each have a gallery row and an
end-to-end test that asserts they are SVG with no text node. The reaction
marks, the floor marks and the cast marks have no such row. One gallery page
with every drawn mark on it, and one test walking it, would make the
"a mark is never a font character" rule impossible to break unnoticed.

## 2026-12-09 — from the account lane

- **Carry the local flat into the account on first sign-in.** A guest plays,
  then signs up, and today their purse and their things stay in the browser
  while a fresh 500 Coin wallet opens on the server. One screen — "bring
  your flat with you?" — and a single write into `save_states` makes signing
  up feel like a reward instead of a reset. Medium. **Waiting.**
- **The post should ring.** `notifications` already carries a weight of
  milestone, important, ordinary or system, and nothing in the game reads
  it. A small count on the Den's tab and one card on arrival for anything
  marked milestone would give the moment system its voice for a day's work.
  Small. **Waiting.**
- **Send Coin to a roommate, from the Den.** `send_coin` is built, audited
  and proven, and the only thing missing is a screen: pick a friend from
  `friendships`, type an amount, read the server's refusal if there is one.
  The existing Send screen already has the shape. Small. **Waiting.**
- **Sign in with a magic link as well as a password.** It removes the
  password field, the forgotten-password flow and most support, and it
  needs the same SMTP decision email confirmation needs. Small once the
  mailer is settled. **Waiting.**
- **An account row in Settings, not only in the Den.** Signing out is
  somewhere a player looks for in Settings first. The panel is one
  component and would simply appear in both. Small. **Waiting.**

## 2026-12-09 — from the chat and voice lane

- **A maintained word list, server-side, per language.** `chatFilter.ts` is
  a first floor of ~25 English stems. A maintained list (or a moderation
  API) behind the same `carriesBlocked` call would cover other languages
  and new spellings. Small to wire, needs a source chosen. **Waiting.**
- **A TURN relay for live voice.** Public STUN connects most players; a
  phone on a strict carrier network hears nobody live without TURN. A
  managed TURN service with short-lived credentials minted by the server.
  Small in code, needs an account. **Waiting.**
- **Push to talk as well as an open mic.** Hold the mic button to talk,
  release to stop, alongside the tap-to-toggle open mic. Fewer surprises
  for players new to live voice. Small. **Waiting.**
- **A talking clip for the raccoon.** Voice notes and live voice show a
  waveform and a ring, but the body stands still. A short head-bob and
  jaw/paw gesture clip in the rig, driven by `playing` and `speaking`,
  would make the raccoon itself speak. Medium (one animation). **Waiting.**
- **A moderation queue the reports land in.** Reports carry the last five
  lines and sit in room memory. A Supabase table and a tiny admin view
  would let a person read and act on them. Medium. **Waiting.**

## 2026-12-09 — from the people and play lane

- **A ward bed for the hospital.** A soft monitor beep and a far trolley
  as the Mend's own ambience, instead of the general venue bed. One CC0
  file and one content line. Small. **Waiting.**
- **Wave to someone near you.** The coin button already appears when a
  player is in reach; a wave beside it (an emote the other player sees
  aimed at them) is the cheapest social hello. Small. **Waiting.**
- **Keep the flat game's code off the title.** The title loads 3.9 MB,
  and about 1.6 MB of it (the flat game, worn items, the net layer) is
  code the title does not draw. Loading those behind the Play button
  would cut the first load by about 40 percent. Medium. **Waiting.**
- **Retire the `/net.html` harness.** Every multiplayer proof now drives the
  shipped game, so the harness only keeps an old HUD alive in the repo.
  Removing it (and its join gate) drops dead weight. Small. **Waiting.**

## 2026-12-09 — from the look and screens lane

- **Destinations you have visited first in Go.** The town list is
  alphabetical after home, the street and the square. Ordering by last
  visited (or pinning a favourite) makes the one-tap trip the one you
  wanted. Small. **Waiting.**
- **The trip played on the map, not just a bar.** While a Go journey runs,
  a small route line on a corner minimap would show where you are going.
  Medium. **Waiting.**
- **A collapsible top-left card.** Tapping the needs card could fold it to
  three dots, so a player who wants the whole room gets it. That cuts the
  HUD share on a phone to about 13%. Small. **Waiting.**
- **Draw the stick only under the thumb.** The pad is permanent today. If it
  appeared where the thumb lands, the bottom-left corner would go back to
  the room. Small, touches input. **Waiting.**
- **One key-size token across every overlay.** `--bar-key` now sizes the
  HUD bar; the counter, lift and drive clusters could use it too, so every
  corner control is the same key. Small. **Waiting.**

## 2026-12-10 — from the generalist builder lane

- **A camera cut that can see a shopfront.** The whole Mend front had to be
  built under three metres because the fixed 27-degree pitch at seven
  metres tops the frame out about two metres above the paving. Every
  signed building in town will hit the same ceiling. A named vantage could
  carry a pitch and a distance of its own (a step back and a few degrees
  up when you stand at a door), so fronts can be built at a human scale
  instead of crouched. Medium, touches the camera. **Waiting.**
- **`ownFront` as the general rule for landmarks.** The Mend now keeps the
  rolled trees, lamps, benches and parked cars off a measured box in front
  of its door. Every landmark with a hand-drawn front wants the same box,
  and the dice still fall the same way because the skip happens after the
  draws. Small, and it is already written — it only needs the other
  landmarks to declare their boxes. **Waiting.**
- **A front-dressing audit shot per landmark.** `mend-shots.spec.ts` proves
  one door. A loop over every `?at=` vantage, writing a frame and its
  draw-call count, would have caught the tree in the Mend's doorway the day
  it was rolled. Small. **Waiting.**
- **The notice should show what is owed, broken down.** `rentArrears` now
  returns missed days and fees separately, but the screen still shows one
  number. Two lines ("three days of rent, one late fee") make the late-fee
  rule legible instead of mysterious. Small. **Waiting.**
- **A content-only lint rule.** Finding 22 keeps coming back because
  nothing stops a tuning number being typed into a system file. An ESLint
  rule banning bare numeric literals outside a small allowlist in
  `packages/sim` and `apps/client/src/world` would hold the line. Medium.
  **Waiting.**

## 2026-12-10 — what to take from the founder's fifteen screens

Sent on 10 December and read as **flows and interface density, never art**
(`CLAUDE.md` §5 is unchanged, and the games are not named anywhere in this
repo). Across the fifteen, four habits keep repeating, and all four are
things we do not do yet:

1. **Every list of people is a grid of faces, not a column of names.** A
   face, a status dot, one line of what they are doing, and one key that
   acts — all inside a tile a thumb can hit.
2. **Status is a live reading, not a label.** Counts beside each group
   heading ("Online 4", "Away 2"), so the screen tells you how busy the
   world is before you read a single row.
3. **Setting something up is one panel of rows, then one big confirm.** The
   choices sit together, the commit key is the only loud thing on screen.
4. **A world you can go to is drawn, never described.** Pins on ground, a
   card on the pin, a rail of the places you care about.

### Our Friends screen against their presence lists

Today `FriendsScreen.tsx` is three stacked rows of flatmates with a bond
meter each, and a sheet behind each one. It reads as a settings page. Their
presence lists do four things ours does not:

- **Tabs across the top that change the population, not the sort:** Nearby /
  Flatmates / Recent / Everyone. Ours only ever shows the household, so a
  player who just met somebody on the street has nowhere to find them again.
  **This is the gap that matters most** — the whole "see who that is" chain
  below dead-ends without a Recent tab.
- **A tile, not a row.** Face, short name, status dot, one line ("At the
  laundromat", "Asleep"), and a single key on the right (add, message,
  invite). At 844x390 a 2-column grid of 44px-tall tiles fits six without
  scrolling; our rows fit three.
- **A count on every group heading.** "Nearby 3" tells you the street is
  worth walking down.
- **A join-by-code key living in the same screen as the list**, not behind a
  separate sheet. Ours is in the invite sheet; theirs sits beside the people,
  which is where a player looks for it.

Size: medium. It is a rebuild of one screen plus a Recent-players store.

### Our "Play together" flow against their session setup

Ours is a sheet: a button that opens your flat, a four-letter code, a share
key, and a join field. It works, and it is thin. Theirs is a **lobby**: a
crew roster with empty "Invite a friend" slots you can see before anybody
fills them, a settings panel of three or four rows beside it, and one big
confirm key.

What is worth taking, in order of value:

- **Empty slots drawn as slots.** Three outlined raccoon-shaped slots that
  say the flat holds four. A player understands the size of the thing
  instantly, and the invite key stops being abstract.
- **The code and the share key live under the roster**, so one panel answers
  both "who is in" and "how do I get someone in".
- **One loud confirm.** Today opening the flat and sharing the link are two
  equally weighted keys. One of them should be the only gold key on screen.
- **A microphone row in the setup, not a floating key.** Their lobby settles
  the mic before the session starts; ours asks mid-game with a key in the
  corner. Worth considering once the live-voice work lands.

Size: medium, and it does not change the protocol — it is the same open /
code / join underneath.

### Our Map against their drawn map

Honest reading first: **our map is already drawn.** `MapPlan.tsx` renders an
SVG in world units, pins and names on water, with a head count on busy
places. That is the right shape and it was built against the right
reference. What theirs has that ours does not:

- **A card that opens on the pin itself**, not a sheet over the map. Tap a
  place, a small card unfolds beside the pin with its name, who is there,
  what it costs to reach and one Go key. The map stays visible underneath,
  which is the whole point of having drawn it.
- **A rail along the bottom-left of the places you care about** — your flat,
  where you were last, where a flatmate is now — so travelling somewhere
  familiar is one tap and never needs the map read at all.
- **The commit key in the bottom-right corner**, away from the card, so the
  map's middle is never covered. (This is also `CLAUDE.md` §3: nothing over
  the middle.)
- **Density.** Theirs shows a dozen pins at once with pin art that differs
  per place type. Ours shows the level you are in. A silhouette per place
  kind (home, shop, work, transit) would let a player navigate on shape.

Size: the pin card and the rail are small-to-medium each; per-place pin art
is a content job, not a code one.

### What I would do first, if asked

The Recent-players tab on Friends. It is the smallest of the three and it
unblocks everything in the next section.

## 2026-12-10 — see who that is, find out, talk or bring them

The founder's chat brief, 10 December, with two screens of a stranger-chat
site. **Written as a flow, not built** — `apps/client/src/hud/chat/**` is
held by the live-voice work, and nothing below has been coded. What the
screens actually gave us, stripped of their art: one column of bubbles,
other person pale on the left, your own in a warm fill on the right,
rounded-square bubbles, a live count in the header, and a single pinned row
at the bottom holding leave / field / send. That is the shape; the colours,
wording and name are ours and theirs stays theirs.

One chain, four parts: **see who that is → find out about them → talk to
them or bring them with you.**

### Part 1 — a short name over every raccoon

The drawing is the easy half. The rule is the hard half.

- **Derived, never typed.** The short name is cut from the name the player
  already chose. A second free-text field is a second thing to moderate, and
  we would be moderating it on a 390-pixel plate where nobody can report it.
- **The cut.** First word of the full name; if it is longer than eight
  characters, cut to eight. Eight is what fits a plate at 844x390 without
  the plate growing wider than the raccoon.
- **Rude by accident is the real risk.** Cutting a clean word can produce a
  dirty one. So the derived string goes through the same filter the full
  name passed at creation, and if the cut is blocked the cut steps out one
  character at a time until it is clean. If nothing is clean, the plate
  falls back to the first two characters and the player is asked to pick
  another name at creation — the check belongs at creation, where it can be
  fixed, not in the world, where it cannot.
- **Collisions in view.** Two "Bandit"s on one street is confusing and a
  number beside a name looks like a database. The rule I would use: while
  both are drawn, both plates grow by one character of the full name until
  they differ. Truly identical full names: the nearer keeps the short name
  and the farther shows its raccoon's own colour as a dot on the plate. This
  is the one bit I would want the founder to look at before it is built.
- **Plates obey what we already fixed today.** Rounded square, never a
  capsule; hidden behind a place title and during a confrontation; faded
  with the near-camera fade so a plate never sits in the middle of the room.

### Part 2 — tap a raccoon, get a card

One card, two halves, and the split is the point: **facts about a character
are not facts about a person.**

- **The character half:** their raccoon drawn properly, their outfit, their
  level, days survived, the flat they live in. True of townsfolk too.
- **The person half:** short name, full name, player or townsperson, and
  whether you have met before and when.
- **A townsperson's card has no person half at all** and no message or
  invite key. That difference is what teaches a player, in one tap, that the
  raccoon beside them is somebody real — which is the whole brief in
  `docs/FEEL.md` §12.
- **Two keys across the bottom: Message and Invite.** Invite is the existing
  flat-code flow with the code already filled in.
- **Safety sits on the card, not in a menu three taps deep.** Mute, Block,
  Report: one tap each, in a quieter row under the two keys.

### Part 3 — the chat sheet

- **A side sheet, from the right.** `CLAUDE.md` §3 — a landscape phone is
  390 tall and a bottom sheet eats the horizon. About 320px wide at 844x390,
  so the room stays visible beside it and the player can still see who they
  are talking to.
- **One column of bubbles.** Theirs pale on the left, yours in the game's
  gold on the right, rounded squares, no tails, no avatars repeated on every
  bubble — the plate above their head is already the avatar.
- **Header: who, and one live reading.** Their short name, and the same
  "3 others here" count the online chip carries, so the sheet knows the
  world is populated.
- **One pinned row at the bottom: leave, field, send.** Leave closes the
  sheet (it does not block). Send is a rounded-square key, gold, and makes
  no sound of its own.
- **One open conversation at a time.** Opening a second replaces the first.

### Part 4 — safety, which is part of the design

Written now, not after. Today reports only live in room memory (audit
findings 11 and 12 sit here).

- **Block is instant and local first.** Their bubbles go, their plate goes,
  their card is unreachable, and the server is told. A player never waits on
  the network to stop seeing somebody.
- **Mute is softer:** their messages stop arriving, their plate stays, so a
  flatmate you are annoyed with is not erased from your flat.
- **Report is one tap, then one list of reasons**, then a short thank-you.
  No free-text — free-text reports need a human on the other end and we do
  not have one.
- **Guests cannot send messages.** Signing in is already the gate on sending
  Coin; the same gate belongs here, and it means every message has an
  account behind it.

### What the founder has to decide

1. **Does a chat sheet close after the player acts?** Every other panel
   does, by his own ruling. A chat that closes after each message is unusable.
   I would hold chat as the single exception. **Needs his yes.**
2. **The collision rule.** Growing both plates by a character, versus a
   colour dot, versus showing full names. **Needs his pick.**
3. **Can strangers message strangers at all, or only after a greeting?** A
   greeting-first rule (you must have stood next to them once) kills most
   abuse before it starts and costs very little. **Needs his call.**
4. **Does the card show days survived to strangers?** It is a soft score, and
   showing it invites comparison. Harmless, probably good, but it is a tone
   decision.
5. **Where reports go.** Room memory is not moderation. Nothing here ships to
   a global audience without somewhere for a report to land.

Size: the plate and the card are small-to-medium each. The chat sheet is
medium and must wait for the live-voice work to clear `hud/chat/**`. Nothing
here is started.

---

## From the coordinator, 10 December — after the re-audit

The re-audit's real lesson was not any one bug: it was that a green suite had
been standing in for a proven claim. Three of these are about closing that
gap cheaply, two are about the game.

**1. A "does this test bite?" pass over the e2e suite.** Small-to-medium.
Three tests on this branch asserted something that could not fail, could not
pass, or measured an element that is always present. None of that shows up in
a green run. A short audit — for each spec, name the single change to the
product that would turn it red, and delete or fix any spec with no answer —
would find the rest. The two tests I replaced this session (`feedback.test.ts`
and `quest-card-fit.spec.ts`) are the shape I would aim for: assert against
the table or the drawn box, not against a string somebody remembered to check.

**2. A layout-fit guard for every clamped line in the interface.** Small.
The quest card cut its own sentence in half on the main target, and the
character limit written beside it said forty when the real one was eighteen —
derived from the pill's maximum width rather than the width it is given. There
are a dozen more `text-overflow: ellipsis` rules in the HUD. One spec that
walks them all and fails when `scrollWidth > clientWidth` would catch every
one of these before a screenshot does, and would have caught this one.

**3. Draw the HUD budget as a picture, not a percentage.** Small. D-001 has
been open for days as a number — 20.5% against 19% — and a number is a hard
thing to rule on. The layout spec already knows every box; have it write a
flat PNG of the screen with the HUD rectangles filled in and the middle
outlined, at all four sizes. Then the question stops being "is 20.5%
acceptable" and becomes "look at this, which of these comes off", which is a
question that can actually be answered in a glance.

**4. Give the Mend a building before giving it a mark.** Medium. A-061 is
written up as a mark that renders badly, but the real problem in the
screenshot is that there is no building: a canopy beam, two posts and a blank
wall, with half the frame empty pavement. A solid mass with a door reads as a
hospital from the pavement even with no sign at all; a perfect heart on
nothing still reads as nothing. Worth doing in that order, and worth checking
whichever mark we choose is not one with legal protection on it.

**5. A settle time before a newcomer is "in reach".** Small, and it would
blunt B-041 without the server needing place geometry. A player who has just
joined cannot be called or sent Coin until they have reported one
speed-checked pose. An honest player never notices — they walk. A client that
teleports in beside someone has to then stand still and actually walk to them,
which is the thing the distance gate was always trying to mean.

---

## District texture, 10 December (from the district audit)

Three that only became possible now that the chamfered chunk and the hipped
roof carry texture coordinates. All three are cheap and none of them touches
the palette or the shape language.

1. **Per-instance colour jitter of a few percent on facades and roofs.**
   A terrace is currently several copies of one colour standing in a row.
   A couple of percent of variation per instance would break it up and costs
   nothing — the colour is already per-instance. Small.
2. **A second grain map, coarser, bound to the `blob` batch only.** Foliage
   currently shares concrete's tooth, which is why tree crowns read as stone
   at close range. One more texture, one more material. Small.
3. **Kerb-edge darkening along the gutter line.** One extra instanced box per
   street. This is the thing that makes a pavement read as raised in the
   founder's references, and the Row does not have it. Small.

---

## Portraits, 11 December (from the portrait lane)

Five, in the order I would do them. None needs a credit or a new drawing.

1. **An expression pass on the portraits.** Medium. The booth already poses
   every raccoon from a clip and a stance; it could just as easily pose the
   face. One extra shot per character — a `mood` variant with the brow and
   the mouth bent off the idle, the way `STAGE_POSES` bends the shoulders —
   and a message from a flatmate could carry the face that goes with it
   instead of the same neutral one every time. The cost is one more PNG per
   raccoon and nothing at runtime.
2. **Portraits of the townsfolk and the keepers.** Small. Four townsfolk
   GLBs sit in `/assets/city/` with no face anywhere in the interface, and
   `world/venue/KeeperFace.tsx` draws its own stand-in because `RaccoonMark`
   only knows the cast. The booth does not care which GLB it is handed: it
   would take a path list rather than the cast, and the keeper behind the
   counter would look like the keeper you just spoke to.
3. **A 96 px tile shot, so the creator stops downloading 312 kB.** Small.
   The picker draws nineteen heads at 30 CSS pixels and fetches nineteen
   192 px portraits to do it. A third variant at 96 px would cut that screen
   to about 90 kB, and `<picture>`/`srcset` would pick the right one per call
   site with no screen changing.
4. **Use the portraits as the social layer's avatars.** Small, and it is
   mostly deletion. Friends, the leaderboard and the player list already go
   through `Avatar`, so they have portraits now — but the multiplayer
   nameplate in the world does not, and a floating name with no face is the
   weakest thing in a room with three other people in it.
5. **Render a wardrobe shot after an outfit is bought.** Medium. `WornItems`
   already dresses a raccoon on the stage, and the booth could take the same
   outfit. A player who buys a cap would get their _own_ portrait back,
   wearing it, in the profile and on the leaderboard — which is the cheapest
   reason anybody has ever had to buy a second hat.

## 11 December — story mode on screen

1. **The raccoon should actually walk.** The chip says "Along the Row" while
   the model stands in the flat; travel is still an abstraction over a
   stationary scene. A journey that panned a camera along the district the
   player can already see would make the chip a caption rather than the
   whole show. Big — a day or two, and it needs the founder's eye on what
   the camera does.
2. **A beat the player can act on.** One stretch in ten offers a tap: a
   stall-holder calls, a neighbour waves, something is dropped. Taking it
   costs a minute and gives something small. That turns watching into
   playing, which is the only honest answer to "why not skip?". Medium.
3. **Weather and hour in the lines.** The copy is written for a dry
   afternoon. `weatherOnDay` and the clock are both already to hand where
   the beat is chosen, so a wet Row or a dark Lampside could have its own
   line for the same stretch. Small, and it triples the apparent writing.
4. **Let the humour engine speak on a beat.** The engine landed this
   morning and has a `street` scene and a `late-night` occasion already.
   A quip over a journey, at its own 55% silence, is a two-line change and
   the first place the engine would be heard. Small.
5. **Remember the trips across a session end.** `storyStore.ts` counts
   visits in memory on purpose, so the fifth trip is shorter — but only
   until a reload. When the save grows a visit count the story reads it and
   nothing else changes. Small, and it waits on the save.

## 11 December — the humour engine, wired, and sound in the flows

1. **Give the screens a voice of their own.** The comedy engine now speaks
   in the flat, because the flat is the only place with a speech bubble in
   it. Three of the twelve written occasions — `shift-over`, `shopping`,
   `street-walk` — belong to the work, shop and street screens and cannot
   be heard anywhere. A small quiet aside line on a screen, in the game's
   own type and clearly not a receipt, would open all three. Small to
   build, and worth the founder's eye on where it sits.
2. **Let a roommate answer a remark.** The engine already knows who said
   the last line and when. A second roommate in reach replying to it, one
   time in four, would turn an aside into a conversation for the price of
   one more call. Small.
3. **A voice per event, not per verb.** An event card arriving in the flat
   is silent; a knock, a phone or a letter through the door would place it
   before the card is read. It needs a sound against each event in
   `packages/content/src/events.ts` — small per event, and the table is the
   decision.
4. **The shift should be heard, not only paid.** Work beats are text on a
   panel while the job site has a bed and nothing else. One sound per trade
   — a till, a hammer, a crate — chosen from the job rather than the beat,
   would make a shift feel like a place. Small.
5. **A humour line in the day recap.** The recap is the one screen that
   looks back, which is where a dry remark lands best, and the engine's
   memory means it would not repeat the one said in the flat an hour
   earlier. Small.

## 11 December — navigation and the keyboard

6. **Backspace as a second back key, and a real "where am I" breadcrumb.**
   The return table now knows the tree, so a sub-header could say "Jar ›
   Papers" without anyone maintaining it. Small, and it would make the Jar's
   five screens feel like one place rather than five.
7. **A "back to the flat" return for anything opened from the pause map.**
   Today a reload inside the Larder puts the player on the shell's Home,
   because the table's fallback cannot know they were standing in the
   kitchen. The pause map knows; it could record where it was opened from.
   Small, and it closes the last honest hole in the sweep.
8. **Swipe from the left edge to go back on a phone.** The paddle is a
   44 px target in the top-left of a 390 px-tall screen, which is the
   furthest point from a right-handed thumb. The gesture every phone
   already teaches would cost one listener and the table is already there.
   Medium, and it needs care not to fight the joystick.

## 11 December — wearables, the back socket

9. **A live portrait for your own raccoon.** `RaccoonMark` shows a baked
   PNG, so the face in the corner of every screen is wearing nothing the
   player bought. Rendering one small canvas _once_ when the outfit changes
   and caching the data URL would give the player their own raccoon, in
   their own hat, everywhere the interface shows a face. Medium: the booth
   already measures and frames; it would need the worn pieces mounted in
   plain three.js rather than in R3F.
10. **A back view in the wardrobe.** A bag is bought from behind and the
    wardrobe stage only faces forward, so the thing a player just paid 340
    Coins for is invisible on the one screen built to show it. A turn
    button, or a slow idle turn, is an afternoon. Small.
11. **Colourways instead of items.** The bags sheet is one shape in fifteen
    colours and the frames sheet is one shape in fifteen tints; the cut
    system already separates shape from colour. A colour picker on a
    wearable would multiply the wardrobe by ten without one new mesh or one
    Meshy credit. Medium, and it is the cheapest content in the game.
12. **A strap that knows there is a coat under it.** The pack is measured
    against the fur, not against what is worn over it, so a backpack over a
    puffer sinks into the puffer. One number — the body garment's own
    thickness — added to the measured offset would fix it. Small.
13. **Second Thread should feel like a market stall, not a shelf.** It is
    the only place in the city that sells what this lane built, it opens
    for five hours, and a player who has never found it will never own a
    bag. A line on the map, or a one-off nudge the first morning, would do
    it. Small.

## 11 December — saved outfits

14. **An outfit should be able to say what it is for.** The notes are named
    by the player and nothing else. If an outfit carried a time or a place —
    this is what I wear to work, this is for the Row on a Sunday — the game
    could put the right one up as a one-tap suggestion when the player
    leaves the flat on a working morning. The journey layer already knows
    where they are going. Medium, and it is the first thing that would make
    the wardrobe feel like it knows the player.
15. **Replace an outfit in place, instead of forgetting one to save one.**
    Four is the limit a landscape phone takes, and the fifth save is refused
    with "All four kept. Replace one to save another." — which is a sentence
    about a thing the screen does not yet let you do. A "keep over this one"
    on each card is an hour's work and closes the gap between the words and
    the screen. Small.
16. **A missing piece should offer to be bought again.** When a note names
    something sold, the toast says which piece is gone and stops there. The
    shop knows the price and whether it is still in stock; one key on that
    toast would turn a dead end into a purchase. Small, and it is the only
    place in the game where the player is told about a thing they wanted
    and given nothing to do about it.
17. **The two records of what is on should be one.** `things` marks lines
    `worn` and `profile.outfit` mirrors the same fact, kept in step by
    `putOn`. Nothing is wrong today — a test holds them together — but it
    is two places to get right forever, and a seeded save with only one of
    them written looks like a bug in the wardrobe rather than a bad seed.
    Medium: make the profile's mirror derived rather than stored.

## 11 December — the location selector and discovery

18. **A "not been yet" filter.** The record of what has been found now
    exists per place, so the city could be read by what is still unknown —
    one more chip on the filter, and the reward promise beside each row
    becomes a reason to use it. Small, and it turns a list into an errand.
19. **The discovery reward wants a sound and a mark on the HUD.** The
    arrival card says it plainly, but a first visit is the one moment in a
    journey worth a flourish: a coin sound and the purse chip counting up.
    Small, and `feedback` and the Jar's own numbers already exist.
20. **Places found belongs on the Mileposts.** The discovery record holds
    every place a player has reached and nothing reads the count. A lifetime
    counter beside chores done and rent paid is half an hour, and it gives the discovery record a second
    reason to exist. Small.
21. **A place should say when it is open.** `VenueDef` carries real opening
    hours and the map never mentions them, so a player can pay a fare to a
    shut door. The row has the room for "Open until 9" and the sim clock is
    already on screen. Medium, and it is the next honest thing the selector
    could say before the fare is taken.
22. **The twelve destinations want artwork.** The marks tell them apart
    now, which was the complaint; a drawn card each is what the founder's
    board actually shows. It is an image job, not an engineering one — one
    sheet of twelve, at the identity board's level. Medium, and it is the
    biggest single lift left on this screen.

## Lane 8, 14 December: story missions

1. **Story trust you can see.** When a story choice moves a roommate's trust, a small mark rises over that roommate's head in the flat the next time you see them (a warm or a cool one), so the consequence is felt in the world, not read in a log. Small: the trust hook already knows the delta.
2. **Replay a finished chapter** from the pause hub, in a sandbox that does not pay twice and does not touch the live save, so players can try the other side of a decision (the directive asks for replay). Medium.
3. **Roommate voice barks on story lines.** Each raccoon gets three or four short non-word vocal sounds (a grunt, a sigh, a laugh) played under their dialogue lines, so scenes have voices without recorded speech. Medium: CC0 sourcing plus a small mapping.
4. **Story-aware remarks.** After `tab-paid` or `tab-home`, the Freeloader's idle remarks in the flat pick up a line about it for a day. Small: a flag check in the remark picker.
5. **A missions page in the phone.** One app that lists the chapter, the mission in hand and the ones done, so the story is findable from the phone as well as the HUD pill. Small to medium, Lane 4's phone frame.
