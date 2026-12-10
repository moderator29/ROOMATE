# Audit against the master prompt — 10 December 2026

The founder's required first action: inspect the project before coding, and
answer nineteen questions. These are the answers, read off the repository on
10 December, with the files that prove each one. Where the directive assumes
something does not exist and it does, that is said plainly — a plan built on
a wrong assumption would waste both lanes.

**The headline.** Three of the directive's biggest asks are already built and
are better than the brief credits: the attachment architecture, the shared
equipment model, and back navigation. Two are missing outright: discovery
rewards, and saved outfits. One is exactly as weak as he says: the character
artwork in the interface. The work is therefore **mostly breadth and finish,
not foundations** — which is good news for the schedule and bad news for any
plan that was going to start by rebuilding the character system.

---

## 1. What is already implemented in the character creator?

`apps/client/src/screens/CreateCharacterScreen.tsx`. It has: name with a dice
re-roll, character selection across `PLAYABLE_CHARACTERS`, accessories by
slot, personality, build presets, randomise, undo, and a live 3D raccoon
(`scene/studio/RaccoonStage.tsx`). Its icons are Lucide throughout. Its
selections already drive the real character, not a picture of one.

## 2. What needs upgrading in the creator?

- **Catalogue breadth.** Seven slots: head, face, neck, body, legs, hands,
  feet (`packages/content/src/wearables.ts`). No **back** socket, so the six
  sheets of bags have nowhere to hang. No ear socket for the earrings and
  buds. `hands` maps to `hand-right`, which is a _held_ socket — gloves need a
  pair of wrists, not a fist.
- **Presentation.** The raccoon is on a stage but small on a short screen, and
  there is no rotate, no face/body view, no zoom.
- **Randomise is all-or-nothing.** The directive wants per-category and locks.
- **No saved outfits** (see 6).

## 3. What is already implemented in the location selector?

`screens/map/` — `MapPlan.tsx`, `PlaceStack.tsx`, `TravelSheet.tsx`,
`JourneyCard.tsx`, plus `PlaceScreen.tsx`. The destinations, their travel
times and fares are real and come from `packages/content`; travel runs through
the journey sim (`packages/sim/src/travel/`), which is why story mode could be
built on top of it. The twelve names in his screenshot are the real ones.

## 4. What needs upgrading in the location selector?

His own complaint is accurate: the destinations wear near-identical marks, the
list reads as a list rather than a city, and nothing tells a player what a
place is _for_ before they pay to go. Also: no drawn map — ours is a plan, not
a picture — which was already on the queue from his 10 December reference set.

## 5. What navigation routes and back buttons are missing?

Fewer than the directive assumes. `screens/SubHeader.tsx` is a shared header
with a back paddle used across the screens below Home, and
`screens/pause/WayMap.tsx` already refuses to draw a row that does not open
("Nothing is drawn that does not open" — and `wiredWays()` enforces it). What
is genuinely missing is an **audited sweep**: Escape on desktop, and a written
list of every screen with its correct return context. That is a test, not a
rebuild.

## 6. Does a real wardrobe and clothing ownership system exist?

**Yes, and it is the part the directive most underestimates.** Ownership is in
`state/things.ts`, the shop writes to it, and `WardrobeScreen.tsx` reads the
same record the world does. There is **one** equipment model already: the
creator, the wardrobe and the street all read `worn()` from
`packages/content`. A bought item does appear on the raccoon.

What is missing: **saved, named outfits**. There is a current outfit and no way
to keep a second one. That is the gap, not the system.

## 7. Are the current character thumbnails actual approved raccoon renders?

**No.** `ui/RaccoonMark.tsx` draws a flat SVG raccoon from the character's
fur and accent colours, by its own admission "wherever a rendered portrait has
not arrived yet". This is precisely his complaint, and it is the cheapest big
win on the list: twenty approved GLBs already exist in
`apps/client/public/assets/raccoon/`, so portraits can be rendered offline
from the real models at one camera and one light, with no new art and no
credits.

## 8. Which location icons are placeholders?

All of them, in the sense he means: they are category marks, not places. No
destination has artwork of its own.

## 9. How does the existing economy work?

Real and proven. Coin in minor units, wallets reconciling to their ledgers,
buy/sell/send all server-side and refusing the eight bad cases (see the Done
section of `QUEUE.md`). Rent is `coins(1200)`. Jobs, shifts and household
costs exist. Price _range_ is thin — the directive's cheap/regular/premium
ladder is a content job, not an engineering one.

## 10. Can first-time location discoveries be rewarded safely?

**Nothing exists.** A repository-wide search for `firstVisit` or `discover`
returns no hits in `sim`, `content` or the client. So this is new work, and it
must be built the way he asked: per player, per location, granted once, stored
persistently, with the reward as configuration in `packages/content` rather
than a number written into a place. The exploit he names — revisiting for
money — is prevented by the record, not by a cooldown.

## 11. Which screens improve without rebuilding what is under them?

The main menu, the creator's presentation, the location cards, the pause hub,
and every portrait in the game. All of these are drawing over systems that
already hold the right data.

## 12. What image assets need generating?

Already arrived and filed: six accessory sheets, a hundred objects
(`docs/refs/accessories/`). Still needed, in order: **location artwork** for
the twelve destinations, and an **expression sheet** for faces (long-standing,
queue item 13). Character portraits need **no** generation — they are renders
of models we own.

## 13. The smallest plan that delivers a major quality improvement

Four things, in this order, because each one makes the next cheaper:

1. **Real portraits**, rendered from the twenty GLBs. Touches every screen
   that shows a raccoon. No new art, no credits, no new systems.
2. **The back socket and the first three wearables** — one cap, one pair of
   glasses, one backpack — through the whole route the directive demands, to
   prove the pipeline before a single batch is produced.
3. **Saved outfits**, on the equipment model that already exists.
4. **First-visit discovery**, per player and per location, with the reward in
   content.

Then the presentation work — menu, creator stage, location cards — which is
drawing, not plumbing, and the identity system that ties them together.

---

## What this audit changes about the plan

- **Do not rebuild the character system.** `scene/wearSockets.ts` already
  solves the hard parts the directive describes: per-model head measurement
  so a cap fits the Boss's fur and the Bill-Payer's skull alike, following a
  joint without inheriting the skeleton's scale, a fallback so a purchase is
  never invisible, and merge-by-colour so a garment is one draw call. Extend
  it. The sockets it lacks are `back`, `shoulder`, `wrist` and `ear`.
- **Do not plan a second wardrobe.** There is one record. Keep it that way.
- **Do not treat the two "screenshots" as evidence.** They are redrawings;
  see `docs/refs/current-build/README.md`. The emoji in them are not in the
  build.
- **Do not start Meshy.** The sheets are mostly one mesh and many materials.
