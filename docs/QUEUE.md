# ROOMATE work queue

**Standing rule, from the founder, 9 December:** when he says something in
chat, it goes on this queue. It does **not** stop work already running, and it
does **not** replace an unfinished job. Nothing is dropped to start something
new.

> "if I say something in chat be adding them to queue stop ending or stopping
> works that not finished and start the new thing"

**Two agent lanes run at a time, maximum** — the founder cut it from three on
10 December: _"you get only 2 agent Max with you and queue works to them
organize it all"_. When a lane finishes, it takes the top unclaimed item on
this queue. The coordinator holds no lane of its own: it verifies, commits and
pushes, and does the small jobs that fall between the lanes.

---

## Standing: where direction comes from

**The founder's chat outranks every file here, including `CLAUDE.md`.** Ruled
10 December: _"be following things I'm sending in chat be it prompt and images
refs and stuffs to follow don't read from any md or anything."_ The numbered
boards `docs/refs/01` to `07` — the concept boards and the green apartment
set — are **superseded**: _"this one is the old dated stuffs."_ They stay as
history; nothing new is matched to them.

`docs/CURRENT-DIRECTION.md` is the one page that lists what is live. Both
running lanes have been told. One open question sits with him: the flat's
interior has no live reference now, and nobody invents one.

---

## Running now — 10 December

| Lane | Work                                                                                                                                                                                                                                                 | State                                                                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A    | **Crowd species.** Townsfolk on the street, through the same pipeline at the same fidelity, wired through the near tier and the far flipbook atlas. Owns `content/src/city/crowd.ts`, `client/src/world/life/**`, `tools/meshy/**`.                  | **Landed, with the dog pulled.** Four townsfolk ship; the dog was a quadruped crop folded onto a biped rig and is held back (`docs/DECISIONS.md`, 11 December) |
| B    | **Crowd behaviour.** A walk is a list of legs, not a division: pace that varies, stops with a reason at the route's corners, give way with precedence, a hard 0.52 m body floor, benches that seat one, and legs nobody could walk no longer walked. | **Landed, `4b840cf`.** Verified here, not taken on trust: four of its twenty-five mutations re-run independently, all red                                      |

Lane C is on the one bug those two lanes left behind: a nearby crowd member
can be drawn in its **bind pose**, and because these generated rigs are
authored lying down, that reads as a raccoon floating on its side in mid-air
above the pavement. It is in this morning's proof shot at 844x390. The partial
guard already in `CrowdNear.tsx` catches the T-pose case and not this one.

**The master prompt has started, 11 December.** The founder gated it behind
the two crowd lanes — _"don't start the work until the current two work is
done crowd species and crowd stiffness"_ — and both have landed, so the first
item is running. It is the audit's own order: **real rendered portraits from
the twenty GLBs we already own**, because `ui/RaccoonMark.tsx` draws a flat
SVG raccoon in every place a face appears while twenty approved, rigged,
textured models sit in `public/assets/raccoon/`. No credits, no new art, and
it touches Welcome, Home, the creator, the avatar and the gallery at once.

After it, in the audit's order: the **back socket** plus a cap, glasses and a
backpack through the whole route (socket, metadata, equip, animate, save,
reload) — his rule is to prove the attachment pipeline on three items before
producing a hundred; then **saved named outfits**; then **first-visit
discovery rewards**, which have zero hits anywhere in the repo today.

Lane B's two findings for the founder are filed: **A-063** is re-diagnosed —
the lopsided pavements are where the stations are, not how the crowd routes —
and **A-068** is new and his to decide: honest walking costs about a fifth of
the bodies on the street, and the lever to put them back is one number in
content.

Lanes 1 to 3, 5 and 6 have reported and their work is landed and pushed.

### Held by the coordinator, in order

1. **Fog tied to district size.** Keep the opened 180/560 but derive it from
   the district's own diagonal, so a larger district cannot wash out.
   **Blocked:** `DISTRICT_FOG` lives in `content/src/city/crowd.ts`, which
   lane A owns. Do it the moment lane A reports.
2. **Camera upgrade**, including A-066. Held on purpose until both lanes
   land, because the street's composition is changing under it. Lane B's own
   proof shot strengthens the case: at 844x390 the player's raccoon is almost
   unreadable behind a dense crowd.
3. **Story mode's chip, camera, arc and sound.** Its sim and copy are built
   and tested; the rest was waiting on the master prompt and is now unblocked,
   except the sound, which waits on his sound brief.

---

## From the founder, 10 December — answered

**A. The visual target has moved. `docs/refs/` is no longer it.**

He said: _"The refs I sent in this session are not newest refs."_ Asked which
set the team builds to, he chose **the fifteen game screenshots he sent on
10 December**. So:

- `docs/refs/` — the 01–06 boards, the characters, and `founder/2026-12-09-*`
  — are **secondary**. `HANDOFF.md` §1.4 calling `2026-12-09-*` "the current
  target" is **wrong** and is corrected there.
- The fifteen are references for **flows and interface density only, never
  the art**. CLAUDE.md §5 binds absolutely: learn the technique, never copy
  the art, the interface, the layouts or the naming. The games are never
  named anywhere in this repo (`tools/guards/naming.test.ts` fails the build
  on it), which is why they are described here and not listed.
- What they show, and what each is wanted for:
  a dense friends-and-presence list (avatars, status, join in one row);
  a lobby and session-setup screen (roster, settings column, one big confirm);
  a launcher's friends rail beside a character stage;
  life-sim interiors at a three-quarter camera;
  **a drawn, pinned world map** — ours is a text list today;
  a town builder and a campus builder (thick icon bar, inspection cards).
- The lead frontend lane owes a written proposal in `docs/IDEAS.md` on what
  our Friends screen, our "Play together" flow and our Map should take from
  them. **Proposal only. He approves scope, not the lane.**

**B. Branch and pull request, not `main`.**

Asked straight out whether to push to `main` as he had instructed, or to keep
to CLAUDE.md §10, he chose **a branch and a pull request with screenshots**.
Work is on **`claude/audit-2026-12-09`**, cut from `main` at `c2fdd38`. One
pull request per batch, screenshots in the description, and he merges when he
has seen it. Nothing reaches `main` by any other route.

---

## From the founder, 10 December — the player-to-player layer

He sent two screenshots of a stranger-chat site (not a game, so it is outside
the reference-games guard, but it is still **flow and layout only, never the
art and never its labels** — CLAUDE.md §5 and `tools/guards/naming.test.ts`).

> _"Idea inside the chat for multiplayer and msg users in game can look
> similar in frontend and especially in ui … also in each users their name
> like their acorn name should be short form on top of it and when click the
> character then show infos of them … and option to invite them or msg them
> in the game you get the idea think about it and the ideas and the flow"_

Four things, and they are one chain: **see who that is → find out about them →
talk to them or bring them with you.**

**1. The chat sheet, reworked to that shape.** What the reference does well,
and what we take: one column of bubbles, nothing else on screen; the other
person's lines left and pale, your own right and in the game's yellow;
rounded-square bubbles, never capsules; a single input row pinned at the
bottom — a leave key, the field, a send key. It is plain, it is high
contrast, and it reads at arm's length on a phone held sideways. Our chat
today lives over the raccoon's head; this is the **sheet** you open to read
and reply, and per CLAUDE.md §3 it is a **side sheet**, not a bottom one.

**2. A short name over every raccoon.** Not the full name — the short form,
so it fits and so a crowd stays readable. Needs a rule for shortening that
cannot produce something rude or ambiguous, and a tie-break when two players
in view shorten to the same thing. Nameplates exist (`hud/Nameplates.tsx`);
this is a change to what they carry.

**3. Tap a raccoon, see who they are.** A card: short name and full name,
their raccoon, whether they are a player or a townsperson, and the honest
things we already hold — met before, level, days survived. It must say which
of them are facts about a _person_ and which are about a _character_.

**4. From that card: message them, or invite them.** Both exist in pieces
already. Invite is the room code and `net/play`. Message is the chat lane.
The card is what finally joins them to a raccoon you can see and point at.

**Safety is not optional here and does not wait for a second pass.**
`FEEL.md` §12 is explicit: open messaging between strangers needs a floor
under it before it ships. Mute and report exist; the audit found reports only
sit in room memory (B-005). The card is also where block, mute and report
belong, one tap each, and the audit's Coin findings (11, 12) are on this same
path — a stranger you can message is a stranger who can ask you for money.

**State, 10 December.** Written up as a flow, not code. **He approves the
scope; no lane does.** The one thing that blocked it is gone: the P0
live-voice fix landed in `fbe88e6`, so `hud/chat/**` is free. What it waits
on now is only his answer to the five below.

**The five questions for him, in the order they change the work:**

1. **Who may message whom?** Anyone in the same place, or only raccoons you
   have met or invited? This decides whether we are shipping open stranger
   chat, and `FEEL.md` §12 says that needs a floor under it first.
2. **The short name: chosen or derived?** If he picks it, two players can
   choose the same one and we need a tie-break in view. If we derive it from
   the full name, nobody can be rude on purpose but some names shorten badly.
3. **Is the card the same for a player and a townsperson?** One card that
   says which it is, or two different cards? A townsperson has no person
   behind it, and the card must not imply one.
4. **Does an invite move them, or ask them?** A key that drags someone into
   your flat is a grief tool; a key that asks is a slower, kinder thing.
5. **What does report do the moment it is tapped?** Today it only lives in
   the room's memory (audit B-005), which means it does nothing once the
   room closes. Does it mute immediately as well, and where does it go?

---

## From the founder, 10 December — animals, story mood, and the life stack

Sent as screenshots of a conversation elsewhere, plus his own instructions.
Recorded here in full because the standing rule is that nothing said in chat
is lost. **Scope-changing: none of it is approved to build beyond the one
piece named at the bottom.**

**The pet, and the chaos it makes.** A roommate owns an animal and will not
take responsibility for it, and the other raccoons suffer the consequences:
mess nobody cleans, a bowl nobody fills, noise at night, chewed furniture,
raided kitchen, a mess right after someone cleaned, neighbours complaining,
and finally somebody threatening to put it out. The line he liked: _"You
brought the dog. Why am I cleaning its poo?"_ His own framing is right and
worth keeping — this is a **roommate personality and event system, not a
separate pet game**, and the animal must be visibly animated and interactive
or the comedy is lost.

**The cat.** His words: _"the cat should be real cat in game cat small the
way it flows"_. A real four-legged animal, small.

**Story mood.** _"some action I say it to do and then the story mood showing
how it's doing it"_ — an action is ordered and the game then shows it being
carried out, as a told moment rather than a silent state change.

**The whole life stack.** Hospital flows included, explored deep, industry
standard, next generation. He asked for many ways and flows, and for the
result to be clean.

**A link on X, or a video.** He named one as the reference for the humour and
the flow. **It did not arrive** — no link or video is in the message. Asked
for; nothing can match a reference nobody has seen.

**State.** One agent is building the cat's simulation and content spine
(rules, consequences, money, bonds), pure and tested, with no 3D or HUD work,
because a large visual brief is arriving and must not collide with it. Design
only for everything else above; he rules on scope.

---

## From the founder, 10 December — the master prompt

Four directives and eleven images, sent together. The order attached to them
is explicit and governs everything below: **finish the two crowd lanes first,
then take this on fully.** Nothing in this section is started before lanes A
and B have reported, been verified and been pushed.

**What arrived, and where it now lives**

- Six accessory sheets, a hundred objects in all — `docs/refs/accessories/`,
  with a README naming each sheet's socket and its production route.
- Three identity boards (menu, creator, four-screen board) —
  `docs/refs/identity/`, with what we take from each and what we do not.
- Two screenshots of his own deployed build at 20:12 —
  `docs/refs/current-build/`. These are the honest baseline.

**The rulings are already recorded** in `DECISIONS.md`, dated 10 December: the
slogan and what it has to mean in play; purple and gold is the interface while
green stays the flat; barefoot by default; an accessory is a 3D object or it
does not ship; prove the attachment pipeline on three items before producing a
hundred; first-visit rewards are per player and per location; two lanes; the
twelve destination names stand; the emoji in the shipped screens are a rule
break. Those are settled. Nobody re-opens them.

**The required first action is an audit, not code.** His own words: "Before
coding, inspect the current project and both attached screenshots," and then
nineteen numbered questions. The coordinator does that audit itself, in the
repository, and reports it to him before either lane is briefed. A plan built
on a guess about what already exists would waste both lanes.

**The lanes, once the crowd work lands.** His section 22 names them, and they
keep the disjoint-scope rule that has been working:

| Lane | Becomes                                                                                                                                                                                   | Owns                                                                                                             |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| A    | **World and gameplay.** Attachment sockets on the rig, wearables as real geometry, the equipment model, camera and character framing, location interiors and what there is to do in them. | `packages/world/**`, `packages/sim/**`, `apps/client/src/scene/**`, `apps/client/src/world/**`, `tools/meshy/**` |
| B    | **Frontend and experience.** Main menu, creator, wardrobe, pause hub, location selector and map, back navigation, the identity system, UI motion.                                         | `apps/client/src/hud/**`, `screens/**`, `state/**`, `apps/client/src/ui/**`                                      |

They meet at one place on purpose: the **equipment model** — what a raccoon
owns and what it is wearing. That is one record, written once in
`packages/shared`, agreed before either lane builds on it, because his
directive is explicit that the creator and the wardrobe must not become two
systems. The coordinator writes that contract between the audit and the brief.

**The milestone he named, and it is the right one.** Not a feature count: one
journey, end to end, that feels good.

> open the game → enter the world → customise the raccoon → save an outfit →
> explore a destination → earn money → visit a shop → buy something → equip it
> → return home → see it on the raccoon in the actual world

Every piece of work in this section earns its place by moving that journey
forward. Anything that does not is a future opportunity, not a task.

**What is held back on purpose**

- **Meshy.** No wearable credits are spent until one cap, one pair of glasses
  and one backpack have been through the whole attachment route. The sheets
  are mostly reusable meshes and materials, not a hundred generations.
- **Portrait.** Both of his screenshots are upright, which A-067 says nothing
  was designed for. Designing an upright layout is a scope decision and waits
  for his ruling; it is not smuggled in under "responsive".
- **Story mode.** Its sim and copy are built and tested. Its chip, camera, arc
  and sound were waiting on this prompt and are now unblocked — they belong to
  lane B, after the audit, and its sound work waits on the sound brief he said
  is still coming.

---

## From the founder, 10 December — the humour directive

A fifth directive, sent with three more accessory sheets and his research
sources. Same order stands: it begins after the crowd lanes land.

**The ask, in one line:** humour stops being notifications and loading-screen
quotes and becomes something the game produces by playing it. His standard —
"players should develop stories they remember and share".

**The rulings are in `DECISIONS.md`**, dated 10 December: one engine with
context and a memory rather than jokes scattered through components; a joke
may never fake a game event or cover a number; comedy needs contrast, so quiet
moments are a requirement; the banned list (protected characteristics,
cruelty, forced slang, dating memes, characters who all sound the same); and
the reference games are studied, never named — four more were added to
`tools/guards/naming.test.ts` and the guard was probe-checked.

**Where it goes.** `packages/content` holds the lines and their conditions;
`packages/sim` holds nothing new, because the humour layer reads state and
never writes it. That separation is what makes the money ruling enforceable
rather than a promise.

**What it unblocks and what it blocks on.**

- Much of it rides on systems that exist: the phone, roommates, household
  events, the economy, the pet work, the crowd.
- It needs **faces**. Expression is half of physical comedy, and the nine rigs
  carry no morph targets and no jaw, eye, brow or lip bone. The route is a
  face decal layer on the head material — which is also what half of the new
  masks sheet needs (see `docs/refs/accessories/README.md`). One feature,
  two directives asking for it. It is a real build, not a batch of art.

**Three more accessory sheets arrived** and are filed: headbands and hair,
masks and face, costume and chains. That is nine sheets and about 165 objects.
The masks sheet is two sheets in one — objects that hang on a socket, and
marks on the fur that need the decal layer. The README says which is which.

**His research sources** are folded into `docs/SOURCES.md` rather than kept as
screenshots: interface references, the marketplaces, and the rule he was
firmest about — licence per item, never per platform.

---

## Queued, in priority order

0. **The speech layer clamps one frame behind the projector.** Lane 6's find,
   9 December. `SpeechLayer` reads the `translate3d` the projector wrote last
   frame, so with a moving camera a bubble sits at a new position wearing an
   old slide. It is what produced 5px and 9px intrusions over the pause
   button before the sampling was moved to a still camera. On this container
   a frame is about a second; on a phone it is 16 to 33ms, so the real-world
   version is small but present. `applyAnchorFit` exists for the
   projector-side caller precisely for this: the fix is `TagProjector`
   applying the fit in the frame it writes the transform, carrying a
   per-anchor inset. `apps/client/src/game/`.
1. **`docs/FEEL.md` section 6 carries numbers that are no longer true.** It
   says the district measures 26 to 29 and the standing spend is about 34 of 40. After Lane 5's batching the corner shop is 35 by day and 37 by night,
   and the composition has changed. Re-write the table from
   `docs/screens/street/cost-844x390.json`.
2. **The right-edge ladder below the pause button is not in the bubble's
   inset.** The actions wheel and the ways-out panel sit lower on the same
   edge, so a bubble over a raccoon close to the camera at the bottom right
   can still meet them. Pre-existing, not a regression. Wants a height-aware
   inset rather than a single rail.
3. **A `pair-answer` proof frame is a coin flip in this container.** A line
   holds 3.4 seconds and a screenshot costs about as long with no GPU, so
   catching a bubble is luck: Lane 6 ran the pair test four times and caught
   one good frame, which the next run overwrote. A debug-only longer
   `SPEECH_TIMING.holdSeconds`, or a `?debug=1` hold-the-last-line flag,
   would make the proof pack repeatable.
4. **Stale comment in `Nameplates.tsx:100`.** It says the projector writes the
   slide and the off flag in the frame it places the element. It does not:
   `--shift` and `--off` are written nowhere in `game/TagProjector.tsx` or
   `game/anchors.ts`, only in the two HUD loops.
5. **Shell screens are built taller than a landscape phone.** Found by the
   tour, 9 December, at 844x390 — the main target. On `#work` the primary
   action, START THE SHIFT, is sliced in half by the bottom of the screen
   (`docs/screens/tour/15-work-844x390.png`). On `#map` both columns are cut
   mid-card and a floating count pill sits on top of the text
   (`docs/screens/tour/09-map-844x390.png`). On `#home` the quick-link row
   runs off the right edge with a fourth chip half drawn
   (`docs/screens/tour/02-home-844x390.png`). CLAUDE.md section 3 is explicit:
   "A phone in landscape is 390 pixels tall. If something does not fit in
   that, redesign it; do not shrink it." A primary button a thumb cannot
   reach without scrolling is the sharp end of it. This is a redesign across
   several screens, not a patch, so it needs the founder's yes before a lane
   takes it.
6. **Market Row is over its draw-call budget: 58 against a cap of 40.**
   `street-shots.spec.ts` fails on `day-corner-shop` at 844x390. Confirmed
   pre-existing by stashing the ruler change and re-running: 58 either way.
   The batch key is `surface|colour|opacity`, so the suspect is new colours,
   not new props. Likeliest source is the forty prop kinds added for the
   square and the venue.
7. **A bubble at the top right slides behind the pause button.** Seen at
   780x360 in `docs/screens/expression/pair-answer-780x360.png`: the shout
   bubble's last word is covered by the pause control. `overlay/anchorFit.ts`
   clamps a world anchor to the screen edge only; it knows nothing of the
   controls on the edges. The chips learned this the hard way and now keep a
   284px rail (`hud/PairChips.tsx`). The clamp is shared with the nameplates,
   so the fix is a per-caller inset rather than a wider `MARGIN`.
8. **Migration drift is dangerous.** Nine migrations are live on the Supabase
   project; one migration file exists in `supabase/migrations/`. The repo
   cannot rebuild the database. Dump all nine to files, including one that
   drops the test harness, which was dropped by hand and so would come back
   on a replay.
9. **Account screens do not exist.** No sign up, sign in, forgot password or
   session restore anywhere in `apps/client/src`. Until they exist, nobody can
   reach their own wallet.
10. **The wallet, shop and profile screens are frontend-only.**
    `hud/phone/Wallet.tsx`, `screens/ShopScreen.tsx`, `screens/ProfileScreen.tsx`,
    `state/profile.ts`, `CoinPill`, `CoinChip` and `Coins` all exist and none of
    them read the real balance. Wire them to the proven economy.
11. **Production ships no multiplayer.** `vite.config.ts` builds `net.html` only
    when `ROOMATE_HARNESS` is not `off`, and `build:web` sets it to `off`.
    `NetGame` is imported nowhere outside `src/net/`. Mount it and wire it to
    Supabase identity.
12. **Invite links and apartment visits** — the founder's named flagship flow.
13. **Faces.** He rejected marks-above-head. The nine rigs have zero morph
    targets and no jaw, eye, brow, mouth, lip, tail or finger bone, so
    expressions need swappable face plates or decals on the existing head
    geometry. Needs a ChatGPT expression sheet first.
14. **Meshy social clip pack**, about 144 of 622 remaining credits. Approved.
    Six of the nine characters have only four clips (idle, walk, stand-use,
    lean); three have ten. Every character already has a stored rig, so new
    clips need no re-rig.
15. **Batch A and D re-runs.** A came back twice with typographic `!` and `?`
    instead of drawn marks. D not yet returned.
16. **The glyph decision.** Keep door numbers (`neighbours.ts:169`) and lift
    buttons (`lift.ts:89`), drop `GOOD VIBES` (`walls.ts:190`), add a guard,
    write a dated line in `DECISIONS.md`.
17. **`docs/STUDY.md` is wrong on three of seven rows,** and `CLAUDE.md` tells
    every new session to read it first.
18. **Branch rename.** Approved. It is still `demo-wallet-profile`; we are not
    building a demo.
19. **History and world memory** — the founder's second directive: player
    timeline, per-object history, audit records kept separate from
    notifications and from current state.

---

## Done and proven

- **The economy moves real money.** Starting balance 500 Coin with a welcome
  notification, granted inside the one insert that opens the wallet, so the
  balance can never disagree with the ledger. Buy, sell and player-to-player
  send all work; every wallet reconciles with its ledger to the Coin. Eight
  cases refused correctly: sending to yourself, a negative amount, more than
  you hold, a purchase you cannot afford, selling what you do not own, buying
  while signed out, and buying an item that does not exist.
- **A security hole closed.** All three money functions had kept Postgres's
  default `EXECUTE` grant to `PUBLIC`, so `anon` could reach
  `/rest/v1/rpc/buy_item`. No Coin could move, because each refuses a caller
  with no `auth.uid()`, but the grant was wider than reported. Revoked.
- **Door stations stood inside the facade.** `entrance.facing` points back at
  the building; `kerb.ts` and `venue/stands.ts` both negate it and
  `crowdGround.ts` did not, so all 109 door stations in Market Row stood
  inside a wall and the shopkeeper stood out in the street. The two were
  exactly swapped. Fixed.
