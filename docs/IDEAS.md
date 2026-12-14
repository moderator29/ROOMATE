# Ideas

The live recommendation queue, kept by Lane 9 (recommendations and research). It was
reset on 14 December 2026 under the founder's master directive; everything proposed
before that is kept, word for word, in `docs/ideas/ARCHIVE-2026-12-14.md`, with a
table of what was carried forward and why the rest was closed.

How this file works:

- **Only live ideas.** Nothing already built, nothing already owned as a task in
  `docs/LANES.md` or `docs/TODO.md`, nothing that looks good in a screenshot but does
  not change what a player does.
- **Ranked.** The queue is in the order Lane 9 would build it. High-impact items are
  marked as such; optional ones are marked optional.
- **Each item says** what it is, why it matters, the system it touches, the lane that
  would own it, what it depends on, roughly how big it is, and what the player gets.
- **Small polish** inside a lane's own scope is done by that lane without asking. An
  item here that changes scope or what the founder sees waits for his yes, or the
  coordinator's under the delegation in `CLAUDE.md` §0.
- **Sources** for the techniques and assets named here are in `docs/RESEARCH.md`.
- Reference games are described, never named (`tools/guards/naming.test.ts`).

Effort: **S** under a day for one lane, **M** two to four days, **L** a week or more.

---

## Carried forward from before the reset

Still valid against the new standard, still unbuilt on 14 December, still tied to
play. The original wording is in the archive.

### C-1. Discovery you can read: a "not been yet" filter and a places-found count

- **What:** one more filter chip on the map ("Not been yet"), and a lifetime "places
  found" count on the Mileposts beside chores done and rent paid.
- **Why:** the per-player discovery record exists and the first-visit reward is paid,
  but nothing lets a player use the record to choose where to go next. The directive's
  map section asks for discovery that is "fast, attractive and understandable".
- **System:** map and discovery; Mileposts. **Lane:** 5 (screens).
- **Depends on:** the discovery record (built, 11 December).
- **Effort:** S. **Impact:** medium.
- **Player gets:** an errand list for exploring the city, and a number that grows.

### C-2. Colourways instead of new items

- **What:** a colour choice per wearable, driven by the cut system that already
  separates shape from colour; owned colourways listed under the piece.
- **Why:** the accessory sheets are mostly one shape in many tints. Colourways
  multiply the wardrobe without a mesh or a credit, and they give the shop a reason to
  be revisited.
- **System:** wardrobe, creator studio, shop. **Lane:** 4.
- **Depends on:** the creator studio redesign (Lane 4, in progress).
- **Effort:** M. **Impact:** medium.
- **Player gets:** a look that is theirs, not one of fifteen identical caps.

### C-3. Saved outfits that close their own loops

- **What:** "Keep over this one" on each saved-outfit card when all four slots are
  full; and when a saved outfit names a piece the player no longer owns, the toast
  offers to buy it again at the shop's real price.
- **Why:** today the refusal names an action the screen does not offer, and the
  missing-piece toast is a dead end. Both break the directive's "no dead ends".
- **System:** wardrobe, shop, wallet. **Lane:** 4.
- **Depends on:** nothing new. **Effort:** S. **Impact:** low to medium.
- **Player gets:** no sentence that tells them about a thing they cannot do.

### C-4. Weather chooses the coat

- **What:** when the player leaves home into rain or cold, the game suggests the
  owned outfit that suits it (one tap to change, never automatic), and NPCs in the
  street dress for the weather.
- **Why:** weather must be visible in the world (directive §5). Raincoats and
  umbrellas on people are the cheapest, clearest signal that it is raining.
- **System:** weather, wardrobe, crowd. **Lanes:** 2 (weather state), 4 (suggestion),
  3 (crowd dressing).
- **Depends on:** the weather state Lane 2 is building. **Effort:** M.
- **Impact:** medium. **Player gets:** a city that reacts to the sky.

### C-5. A passenger seat, and a roommate who asks for a lift

- **What:** a second seat in owned cars and taxis; a roommate occasionally asks for a
  lift to work or the market; the player can say yes, drive them, and drop them at the
  door.
- **Why:** a car that only carries the player is a vehicle, not a life-sim object.
  This ties the vehicle lifecycle to relationships and the household.
- **System:** vehicles, roommate relationships. **Lane:** 1 (seat and drop-off), 3
  (sit-in animation).
- **Depends on:** enter, drive, park and exit (Lane 1 queue). **Effort:** M.
- **Impact:** medium. **Player gets:** a reason to own a car beyond getting somewhere.

### C-6. A want on every roommate, and gifts that answer it

- **What:** each roommate carries one small, visible want (a snack, a lamp, a quiet
  evening); the gift action gives the thing in the player's paws, and meeting a want
  moves the relationship.
- **Why:** shopping and relationships are separate systems today. A want makes a shop
  visit a social act.
- **System:** relationships, inventory, shops. **Lane:** 3 (roommate behaviour) with
  `packages/sim` rules; 4 for the chip.
- **Depends on:** nothing new. **Effort:** M. **Impact:** medium to high.
- **Player gets:** a reason to buy something for someone else.

### C-7. An invented civic system, written down before the police station is built

- **What:** a one-page design of an invented civic body (name, uniform, what it does,
  what it never does, how a report or a fine works), country-neutral, with the humour
  rules.
- **Why:** Lane 1 builds the police station next. `CLAUDE.md` §5 forbids a
  country-specific setting, and police procedure is the most country-specific thing in
  the game. Writing it first stops a real country's police leaking in.
- **System:** police station, safety, events. **Lane:** 1 writes it with Lane 9's help.
- **Depends on:** nothing. **Effort:** S. **Impact:** high for that one place.
- **Player gets:** a police station that belongs to ROOMATE's world.
