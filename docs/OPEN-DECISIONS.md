# Everything open, 9 December — one list, nothing held back

Written because the founder asked for all of it in one place: what needs
his answer, what I will do unless told otherwise, and what is already
settled so nobody re-opens it.

**Three groups.** A: needs a straight answer, I should not guess. B: I
have a recommendation and will proceed unless told otherwise. C: already
decided, recorded so it is not re-litigated.

---

# A. Needs a straight answer

## A1. Letters and numbers cut into geometry — one decision, four places

The rule as written: no glyph baked into the world, because a glyph is a
language and a language is a country (`CLAUDE.md` §5). **The repository
already breaks it in two places deliberately, and the returned art broke
it in a third.**

| Where            | What                                     | File                                              |
| ---------------- | ---------------------------------------- | ------------------------------------------------- |
| Door numbers     | `3A` `3B` `3C` `5C` extruded as geometry | `packages/content/src/building/neighbours.ts:169` |
| Lift buttons     | `G` `3` `5` extruded as geometry         | `packages/content/src/building/lift.ts:89`        |
| Living-room sign | `GOOD VIBES` cut into wall geometry      | `apps/client/src/scene/props/kinds/walls.ts:190`  |
| Reaction marks   | an actual `!` and `?` set in a typeface  | returned batch A                                  |

**No guard catches any of it.** `naming.test.ts` reads documents for
product names; `neutrality.test.ts` bans countries, cities, currencies
and carriers. Neither catches a letter extruded into a door.

**My recommendation, and the reasoning.** Split it by whether the glyph
is _wayfinding_ or _decoration_:

- **Keep the door numbers and lift buttons.** A floor number is how a
  building is navigated, it is numeric rather than linguistic, and the
  comment at `lift.ts:85` already argues this. Arabic numerals are not a
  country.
- **Drop `GOOD VIBES`.** It is decorative English in a game that launches
  globally, and the street lane enforces the opposite rule on its own
  signs. Replace it with a drawn mark or a pattern.
- **Never a typographic glyph in a mark or icon.** Batch A cells 3 and 4
  get re-run as drawn shapes.

Whichever way this goes it needs a dated line in `docs/DECISIONS.md`, and
a guard so it cannot drift again.

## A2. Faces — the rigs cannot make one

Verified by reading the binary glTF of all nine shipped rigs:
**`morphTargets = 0` on every one, and no jaw, eye, brow, mouth, lip or
finger bone anywhere.** There is no face to animate. Three rigs have ten
clips, **six have only four** — the shopkeeper, cook, server, caretaker,
rider and meter reader cannot sit down.

Directive 2 §1 asks that the player "read facial expressions" and §25
test 5 is "Facial expressions". That cannot be delivered on these rigs.

**My recommendation: commit to marks above the head, and say so out
loud.** It is what nine of the founder's own fifteen first references do
— conversation state drawn above the head is the single most repeated
lesson in the set. The reaction layer, the speech containers and the
floor marks are all already built or specified for it. Cost: zero, and
mostly done.

The alternative is re-rigging nine characters with a face. That is real
money and real time, and I will not start it without a yes.

## A3. Multiplayer — is it in the next gate?

`CLAUDE.md` line 3 calls ROOMATE a "3D multiplayer browser life sim".
**Production ships no multiplayer.** `NetGame` is imported nowhere
outside `src/net/`; the whole net layer lives behind a second page,
`net.html`, which `build:web` strips — and `build:web` is the command
Vercel runs. What it _would_ sync is per-player position, facing, speed,
level, coins, host flag, and the fridge door. Not the clock, weather,
mess, chores, needs, NPCs or any other door.

The room itself is well made — 687 lines, ten zod-validated messages. It
simply is not mounted in the game anyone can play.

**My recommendation: this is the single biggest gap in the product and
it should be the next gate after character presence.** Directive 2 §5
makes multiplayer the flagship. Two players meeting in Market Row is
also the clearest proof the game works.

## A4. Meshy spend — confirm the number

**378 credits spent, 622 left** under the ceiling approved on 6 December.
The library has 678 biped actions and every character already has a
stored, succeeded rig task, so new clips cost **3 credits each with no
re-rigging**.

The social pack that fixes "zero social clips": talk, listen, chat,
wave, clap, cheer, shrug, dance, plus stand-to-sit and sit-to-stand
transitions — which also fixes the visible pop when anyone sits.

- Social pack on the three player raccoons: **~90 credits**
- Sit and sit-transitions for the six civic characters that cannot sit:
  **~54 credits**
- **Total ~144 of the 622 remaining**

The founder said "anything that need mushy run it up". This is money, so
the number is stated rather than assumed. Confirm and it runs.

## A5. The sofa

The raccoon sits with the backrest through his shoulders. Three fixes:
slide him forward on the cushion, lower the backrest from 0.88 to about
0.72, or move the camera. **Recommendation: slide him forward.** It is
one number, it changes no geometry, and it cannot affect the street.

## A6. The branch, and 247 commits not on main

The founder's point, in his own words: _"I keep seeing demo wallet demo
this and demo that we not demoing we building a game."_

Two separate things, and he is right about one of them.

**The word.** It comes from `CLAUDE.md` itself — §2 defines Gate 1 as
"the Clean Demo", and §10 gives `demo-characters` and `demo-room` as the
branch-naming examples. The branch is following his own document. If the
framing has moved on, `CLAUDE.md` §2 and §10 should change, and I will
make that edit on a yes.

**The real issue underneath it, which matters far more.** The branch is
**247 commits ahead of `main`**. Every system built in this project —
the flat, the street, the economy, the crowd, the screens, the audio,
the reaction layer, the whole thing — lives on one branch. `main` has
almost none of it.

**Recommendation:** rename the working branch to something that says
what it is (`game` or `roomate-main`), and plan a merge to `main`.
Renaming a shared branch rewrites where everyone's work points, so I
will not do it without an explicit yes.

## A7. Supabase — wire it now, or later?

Current state: **Supabase appears in four documents and in zero lines of
code.** `.env.example` has the slots (`VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) under a heading
that reads "Later stages", and `CLAUDE.md` §7 lists it as later-stage.

What it would unlock: accounts, so a player is the same player tomorrow;
persistence, so a flat and a wallet survive a refresh; and the player
identity multiplayer needs to mean anything.

**Recommendation: wire it when multiplayer goes in, not before.** Right
now there is nothing to persist that a player would miss, and an unused
auth layer is a security surface for no gain. If A3 is a yes, this
becomes part of it.

Railway and Vercel are both already configured — `railway.json` builds
the server from `apps/server/Dockerfile` with a `/health` check, and
`vercel.json` exists for the client.

---

# B. My recommendation, proceeding unless told otherwise

These need no decision, only time. Listed so nothing is invisible.

1. **Character presence: it is the camera, not the model.**
   `CAMERA.framedWidth: 5.5` is dead on every playing size — the
   distance clamps to the `distanceNear` floor of 10 m on all four
   landscape viewports, putting the raccoon at 15.5% of screen height
   everywhere. The two-arm experiment is running now.
2. **Correct `docs/STUDY.md`.** Wrong on three of seven rows, and
   `CLAUDE.md` §1 orders every session to read it first, so it is
   actively sending lanes to rebuild things that already exist.
3. **Publish a draw-call budget for the flat.** It measures 125–139 and
   has no budget in any spec. The scene with the most room to grow is
   the one nobody wrote a limit for.
4. **Move `DRAW_CALL_BUDGET` into `packages/content`.** It is a
   duplicated literal across five-plus spec files, against `CLAUDE.md` §8.
5. **Add a check that every exported sim function has a non-test
   caller.** Four systems were written, tested and called by nothing —
   `respondTo`, `fondnessFrom`, `memoryBalance`, `reasonFor`. They pass
   typecheck, lint and all 2,039 tests. This check would have caught all
   four.
6. **Wire `reasonFor` to the speech layer.** The most distinctive item in
   either reference set is a function that exists, called from a layer
   that already world-anchors a line over a raccoon's head. Zero art,
   zero new simulation, zero draw calls.
7. **Fix the wardrobe dead end**, the kitchen run on the wrong wall, and
   `Screen.module.css` having no container context — the root cause of
   the landscape-phone-styled-as-tablet bug class.
8. **Street audio:** no footsteps, no room tone, and footstep cadence
   does not follow speed.

---

# C. Already decided — not open

- Market Row is the first fully polished district. Prove it there before
  spreading anything across four.
- Exactly two agent lanes: World & Gameplay, Frontend & Social.
- References are studied for staging and readability, never copied as
  art. No source product is ever named in the repository.
- Money is the invented Coin. No real country, currency, flag or
  landmark. Pillar-box postboxes and above-ground hydrants are fine.
- Nothing is pushed to `main` without a decision. `main` frozen.
- No frame rate is ever claimed from this container — there is no GPU.
