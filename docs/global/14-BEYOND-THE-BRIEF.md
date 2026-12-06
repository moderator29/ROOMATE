# 14 — Beyond the brief

**Design only. Gate 1 completes and is approved first.**

The founder asked for systems, locations, journeys and administrative
functions they did not list. Twenty-two, ranked by value per unit of work.
Every one is a **proposal** (`INDEX.md`, conventions) and none is researched
fact.

Each entry answers the eight questions the brief demands: why it belongs,
how players interact, multiplayer, connections, admin control, country data,
assets and animation, and how to build it.

---

## Rank 1 — The Letter

**A physical, delayed, written object that crosses borders.**

- **Why it belongs.** ROOMATE is about a shared flat and a mat by the front
  door. A letter that takes two sim days to arrive, lands physically in a
  flat, and has to be picked up is the cheapest and most emotionally
  effective cross-border mechanic in this entire document set. It also solves
  a real design problem: players in different time zones are rarely online
  together, and a letter does not need both of them awake.
- **Interaction.** Buy a card or a sheet at a shop, choose from a curated
  phrase set plus a stamp, a drawing and an enclosed item, post it at the
  post office (`12 §16`). It arrives on the recipient's mat; they pick it up,
  open it with an animation, and can keep it on a shelf.
- **Multiplayer.** Asynchronous, which is its whole point. Visible to anyone
  in the flat, so roommates see you got post.
- **Connects to** Post office, inventory, invitations (an invitation _is_ a
  letter), documents (a letter is a folder item), hosting, home decoration.
- **Admin** Phrase sets per pack; postage cost and delivery time by distance;
  a report route on any letter; the curated phrase list is the moderation
  boundary.
- **Country data** Postage cost, delivery days, the stamp and envelope art,
  the pack's phrase set.
- **Assets** One envelope, one card, four stamps per pack, a mat prop, and
  two animations: posting and opening.
- **Build** Small. A `letters` table, a delivery job on the sim clock, one
  venue interaction, one inventory item type, one shelf slot. **Two weeks.**

---

## Rank 2 — Souvenirs and _omiyage_

**Things you bring back, that other people can see.**

- **Why.** Travel needs a trace. A shelf of objects from everywhere you have
  been is the single best passive display of a player's history, and
  `06 §11` found that bringing a regional edible gift back for colleagues is
  a real and researched Japanese practice — so the mechanic is not invented
  whole, it is a researched behaviour generalised.
- **Interaction.** Buy a region-specific item abroad (airside retail, a
  market, a festival). It is bound to its origin. Display it at home, or give
  it to a friend. Giving is better: the giver gets reputation, the receiver
  gets an object they could not have bought.
- **Multiplayer** The best non-competitive reason to be glad a friend
  travelled.
- **Connects to** Travel, inventory, home decoration, reputation, the Letter,
  the Traveller leaderboard, hosting.
- **Admin** Souvenir catalogue per pack; rarity; gift caps (`10 §6`).
- **Country data** 6–10 souvenir items per pack with meshes, names, prices,
  and the region each comes from — which reinforces `03 §5.1`.
- **Assets** 6–10 small meshes per pack, a display shelf, a wrap-and-give
  animation.
- **Build** Small-to-medium. Mostly catalogue and a display surface.
  **Three weeks.**

---

## Rank 3 — The in-game phone as the real spine

The founder's `docs/VISION.md §8` lists a phone with apps. **Make it the
operating system of the global layer, not a menu.**

- **Why.** With a hundred countries, the player needs one consistent place
  for messages, bank, jobs, map, calendar, bookings, documents and social.
  Building each as a separate screen produces thirty screens; building one
  phone produces one and makes every future system a new app icon.
- **Interaction.** Pull it up anywhere, in the flat or in a street in Tokyo.
  It is a diegetic object: it has a battery, it can be low, it gets
  notifications.
- **Multiplayer** Messages, invitations, a social feed of friends' journeys.
- **Connects to** Everything. It is the connective tissue the founder's "one
  connected world" principle asks for.
- **Admin** App availability per gate and per country; feature flags per app.
- **Country data** Which apps exist where; the carrier/connectivity feel.
- **Assets** One phone model, an app grid, per-app UI; a raise-phone
  animation.
- **Build** Medium up front, then it _saves_ time on every later system.
  **Five weeks**, and it should be built early for that reason.

---

## Rank 4 — Time zones as a real mechanic

- **Why.** A global game whose countries are all on the same clock has thrown
  away the most interesting thing about being global. Different local times
  make friendships across borders feel genuinely different: your friend in
  Tokyo is asleep when you are at work.
- **Interaction.** Each city has a sim-clock offset. Your friends list shows
  their local time (`09 §7`). Arriving somewhere far east or west gives you
  jet lag: an energy and mood penalty that decays over a sim day or two, and
  that a business cabin reduces.
- **Multiplayer** It is the mechanic that makes an international friends list
  feel like one.
- **Connects to** Clock, needs, travel, events (a festival at 03:00 your
  time), work shifts.
- **Admin** Offsets per city; jet-lag severity curve; a toggle.
- **Country data** One number per city. Genuinely one number.
- **Assets** None beyond a clock chip.
- **Build** Small — the sim clock already takes an offset naturally.
  **One week.** The best value-per-hour idea in this document.

---

## Rank 5 — Weather and seasons that actually bite

- **Why.** `05` found that British winter darkness and `06` that Japanese
  four-season swing are among the most distinctive things about those places,
  and neither costs a new system. Weather is the cheapest way to make the same
  street feel different on a different day.
- **Interaction.** Rain means you need a coat or your mood drops; a Sapporo
  February means a different outfit; a Lagos wet season means an outdoor
  event is rained off; a typhoon window means a flight delay with a cause.
- **Multiplayer** Shared and visible; everyone in a city sees the same
  weather, which is a small, strong sense of a common world.
- **Connects to** Needs, clothing, events, travel delays, festivals,
  the daily rhythm section.
- **Admin** Weather tables per city per season; force a weather state for an
  event.
- **Country data** Already in the pack: `cities.climate.seasons`.
- **Assets** Rain, snow, dust and fog particle layers; wet and snow material
  variants; three lighting curves.
- **Build** Medium. **Four weeks**, and it re-uses the existing `SunRig`.

---

## Rank 6 — Greeting register and language learning

- **Why.** All three worked packs independently surfaced the same thing:
  greeting correctly matters, and it is different by register. Nigeria greets
  elders differently; Japan has an explicit register ladder; the UK's "You all
  right?" is a greeting and not a question. That is a researched, shared,
  cross-country mechanic sitting in the data already.
- **Interaction.** Greet a raccoon and choose a register from a small wheel.
  Right register, warmer reaction and a small reputation gain; wrong one, a
  cooler reaction and a funny line. Learn phrases at a language school or by
  repetition, and the wheel gains options.
- **Multiplayer** Greeting another _player_ in their home country's register
  is a genuinely lovely small courtesy.
- **Connects to** Language section, school, reputation, social customs,
  the phrase wheel in `09 §8`.
- **Admin** Phrase and register sets; the reaction table.
- **Country data** Already required: `language.greetings` with register and
  time of day.
- **Assets** Speech bubbles (exist), four reaction animations (several exist),
  a greeting wheel UI.
- **Build** Small-to-medium. **Three weeks.** It turns a research field that
  would otherwise be decoration into gameplay, which is the best possible
  answer to "is the research worth it?".

---

## Rank 7 — The neighbour system

- **Why.** The brief covers friends and roommates but not the people who live
  near you and whom you did not choose. Neighbours are the texture of a
  residential building and they are where small, funny, repeatable conflict
  lives.
- **Interaction.** NPC and player neighbours with a standing on a scale.
  Noise at night, the shared bin store, a parcel taken in for you, a
  complaint on the board, a favour asked. Good standing earns practical
  things: a spare key, a parcel held, a warning about the landlord.
- **Multiplayer** Other players' flats in your building; a building-wide
  noticeboard; the Household leaderboard scoped to a building.
- **Connects to** Residential building venue, reputation, events, hosting
  (a party annoys neighbours), the household economy.
- **Admin** Neighbour archetypes per pack; complaint thresholds.
- **Country data** How neighbouring works: how close, how formal, what counts
  as rude. This differs sharply across the three worked packs.
- **Assets** Reuse the cast; a door-ajar animation; a noticeboard prop.
- **Build** Medium. **Four weeks.**

---

## Rank 8 — The sketchbook and the stamp page

- **Why.** The brief's eleven leaderboards are all competitive. A game about
  travel needs a _private_, non-competitive record too: the thing you look at
  when you have no one to beat.
- **Interaction.** An in-game book that fills itself: a page per country
  visited, with the immigration stamp, the date, the dishes you ate, the
  people you met there, a photo you took, and the researched one-line fact
  with its source (`02 §2`). Shareable as an image.
- **Multiplayer** Compare books with a friend; see which pages they have that
  you do not.
- **Connects to** Travel, documents (the stamp), food, photos, the Traveller
  board, souvenirs.
- **Admin** Page templates; which facts appear.
- **Country data** Already in the pack. This is the surface where the research
  budget becomes visible to the player, which is the strongest argument for
  spending it.
- **Assets** A book model, page turn, the stamp set.
- **Build** Small-to-medium. **Three weeks.**

---

## Rank 9 — Photo mode and the shared album

- **Why.** Players screenshot travel games. Giving them a good camera is free
  marketing and a strong retention hook, and it fits the sketchbook.
- **Interaction.** A camera in the phone. Frame, pose your raccoon, choose a
  filter from the game's own palette, capture. Photos go to the album, the
  sketchbook, the flat wall and outward.
- **Multiplayer** Group photos; a friend can take one of you; a photo of
  someone's party in their flat.
- **Connects to** Sketchbook, home decoration, social feed, festivals.
- **Admin** Filters; a watermark; a report route on any shared photo.
- **Country data** None, which is part of why it is cheap.
- **Assets** A camera UI, pose set (several animations exist), frame props.
- **Build** Small. **Two weeks.**

---

## Rank 10 — Pen pals and the matching board

- **Why.** The brief's social systems all assume you already have friends.
  A new player in a hundred-country world has none, and the invitation
  mechanic does nothing for them. This is the onboarding gap.
- **Interaction.** Opt in to be matched with a player in another country,
  by language and play time. You exchange letters first (rank 1), then
  perhaps visit. Deliberately slow, which filters for people who mean it.
- **Multiplayer** It _is_ the multiplayer onboarding.
- **Connects to** Letters, invitations, travel, presence, safety.
- **Admin** Matching parameters, opt-out, age-band separation, a report route
  on every match.
- **Country data** None.
- **Assets** A board venue surface and a UI.
- **Build** Medium, and **the safety design is most of the work**: matching
  strangers across borders needs the full `09 §8` apparatus first. **Four
  weeks** after safety exists, not before.

---

## Rank 11 — Shared flats across borders

- **Why.** The game's own premise, globalised. Four players from four
  countries sharing one flat in a fifth is the most ROOMATE sentence in this
  document.
- **Interaction.** A group rents one dwelling together. Shared rent, shared
  cleanliness, shared bills, separate bedrooms, separate money. The existing
  household system in `packages/sim` already models most of it.
- **Multiplayer** Four to eight players, persistent, the strongest retention
  structure available because it creates obligation.
- **Connects to** Household economy, chores, documents (everyone needs the
  right one), the Household leaderboard, neighbours.
- **Admin** Caps on group size; a dissolution process that cannot lose
  anyone's things.
- **Country data** Whether sharing is common, with whom, and the dwelling
  type — all already in `housing`.
- **Assets** Larger dwelling layouts.
- **Build** Medium. **Four weeks**, mostly in the fair dissolution rules,
  which are where this goes wrong if rushed.

---

## Rank 12 — Local skills and recipes

- **Why.** Learning to cook a dish in the country it comes from, and then
  cooking it at home for roommates who have never had it, is a complete
  cross-border loop using systems that already exist.
- **Interaction.** Attend a class, or watch an NPC, or be taught by a player
  who knows it. The recipe enters your book permanently. Cooking it at home
  needs ingredients, which may need a specialist shop or a parcel from abroad.
- **Multiplayer** Teaching is a player-to-player action with a reward for the
  teacher. Cooking for guests is a hosting bonus.
- **Connects to** Food, markets, cooking, hosting, careers, souvenirs.
- **Admin** Recipe catalogue; which are teachable.
- **Country data** Already in `food.dishes`, including the regional field —
  so learning a dish teaches a _region_, not a country.
- **Assets** Already planned: cook animations, dish meshes.
- **Build** Small-to-medium. **Three weeks.**

---

## Rank 13 — Reputation that is local, not global

- **Why.** A single global reputation number is meaningless across a hundred
  countries and is a harassment target. Reputation per city is more
  interesting: you are respected in Yaba and unknown in Osaka.
- **Interaction.** Local standing rises with hosting, chores, honoured
  invitations, good neighbouring, and falls with the opposite. High local
  standing unlocks local things: a better flat, a job referral, a market
  discount.
- **Multiplayer** Visible to people in that city only.
- **Connects to** Neighbours, hosting, jobs, housing, the Social board.
- **Admin** Weights; decay rate; a reset.
- **Country data** What raises standing differs by pack's `social.customs`.
- **Assets** A standing chip in the HUD.
- **Build** Small. **Two weeks.**

---

## Rank 14 — The landlord, globally

- **Why.** The Landlord already exists in `packages/content/src/characters.ts`
  as the fourth raccoon, with no model and no role. The global layer gives
  them one: every country has a landlord, and what a landlord _is_ differs
  sharply — a year's rent up front in Lagos, a letting agent and a deposit
  scheme in London, key money and a guarantor company in Tokyo (`04`, `05`,
  `06` all found this independently).
- **Interaction.** Inspections, rent, repairs, a deposit argument at move-out,
  a reference for your next flat.
- **Multiplayer** A household-wide antagonist, which is good: shared enemies
  bond groups.
- **Connects to** Housing, economy, cleanliness, moving, documents (a tenancy
  is a folder item).
- **Admin** Landlord archetypes per pack; inspection frequency.
- **Country data** Already required: `housing.moveInCost`, tenure, guarantor.
- **Assets** The landlord model (not yet made), knock and inspection
  animations, a clipboard.
- **Build** Small-to-medium. **Three weeks**, and it uses an asset the game
  already intends to have.

---

## Rank 15 — Street performance and busking

- **Why.** An income source that is not a shift, that happens in public, and
  that other players can watch and tip. It makes the street a stage, which is
  what a shared outdoor space needs to be worth building.
- **Interaction.** A rhythm minigame in a public place. Passers-by stop;
  players can tip. Takings depend on location, time (the rhythm section),
  weather and skill.
- **Multiplayer** Audiences are real players; duets.
- **Connects to** Parks and plazas, skill leaderboard, economy, festivals,
  music.
- **Admin** Where it is allowed; earnings caps to prevent farming.
- **Country data** What is performed and where it is tolerated.
- **Assets** Instruments, a performance animation set, a tip jar.
- **Build** Medium. **Four weeks.**

---

## Rank 16 — The lost-and-found and the kindness ledger

- **Why.** A positive-sum interaction between strangers. Most multiplayer
  interaction designs are competitive or transactional; this is neither.
- **Interaction.** Players drop things. A dropped item appears at the local
  lost-and-found; returning it to its owner earns both of you something, and
  the owner can thank you. Unclaimed items are redistributed as cheap stock.
- **Multiplayer** Entirely.
- **Connects to** Inventory, reputation, venues, the Letter (a thank-you).
- **Admin** What can be dropped; claim windows; anti-abuse caps.
- **Country data** The venue's form.
- **Assets** A counter, a shelf, a hand-over animation.
- **Build** Small. **Two weeks.**

---

## Rank 17 — Businesses you own and staff

- **Why.** The late-game ambition beyond property. A player who has a flat, a
  job and a passport needs something bigger to want.
- **Interaction.** Buy or found a small business in a venue slot: a stall, a
  café, a shop, a delivery firm. Set prices, stock it, hire NPCs _or players_,
  take takings, pay rent on the unit.
- **Multiplayer** Hiring players is a real job in the job centre; customers
  are players; a business abroad needs a work document.
- **Connects to** Economy, jobs, careers, property, neighbourhoods, documents.
- **Admin** Unit availability per neighbourhood; margins; a cap on how many
  a player can own.
- **Country data** Which business types exist, costs, and what the premises
  look like.
- **Assets** Shop interiors, signage the player customises, stock props.
- **Build** Large. **Eight weeks.** Worth it only once there is a late game to
  serve, which is Gate 8 or later.

---

## Rank 18 — Public transport as a scene, not a teleport

- **Why.** `05` and `06` both found that _how you pay_ differs sharply by
  country and is one of the first things a traveller notices. A teleport-style
  "travel to district" button throws that away.
- **Interaction.** Board a vehicle, sit, the city passes the window, arrive.
  Thirty to sixty seconds, skippable after the first time. The payment
  interaction at the gate is the country-specific beat.
- **Multiplayer** Other players on the same bus; a crowded Tokyo carriage is
  a scene.
- **Connects to** Transport, time, work (being late), the rhythm section.
- **Admin** Which journeys are scened; skip rules.
- **Country data** Already in `transport.modes`.
- **Assets** 2–4 vehicle interiors per country, a passing-scenery strip.
- **Build** Medium. **Four weeks.**

---

## Rank 19 — Accessibility as a designed system

- **Why.** Not in the brief, and it should be. A global game is a game for
  people with a wide range of needs and devices, and retrofitting
  accessibility is three times the cost of designing it.
- **Interaction.** Colour-blind-safe palettes that work across a hundred
  country palettes; scalable text; full `prefers-reduced-motion`; a
  one-thumb control scheme; subtitles on every spoken or sound cue; a
  simplified-UI mode; an option to turn off time pressure on every timed
  stage.
- **Connects to** Everything.
- **Admin** Nothing; it is build-time.
- **Country data** Palettes must pass a contrast check — a validator rule.
- **Build** Continuous, roughly 10 % on top of every UI task. **Cheaper than
  any single feature in this list and it affects every player.**

---

## Rank 20 — Offline and poor-connection play

- **Why.** A game about Lagos that only works on fast broadband has missed
  the point of being global. Connectivity varies, and a mobile-first game
  must survive a dropped connection on a bus.
- **Interaction.** The flat is playable with a degraded connection; actions
  queue and reconcile; a travel journey that loses connection resumes at the
  stage it reached (`09 §1`, rule 5); asset bundles resume rather than
  restart; a low-data mode that fetches lower-resolution bundles.
- **Connects to** World loading, travel, persistence.
- **Admin** Low-data bundle variants per city.
- **Build** Medium and ongoing. **Four weeks** as a dedicated pass, and it
  should happen before launching in markets where it matters, not after.

---

## Rank 21 — The research credits screen

- **Why.** The founder is paying for a research standard most games do not
  attempt. Nobody will know unless the game says so. A credits screen listing
  every source, every reviewer and every country's confidence turns an
  invisible cost into a visible value — and it is an honesty mechanism, since
  publishing your sources is a strong incentive to have good ones.
- **Interaction.** A readable screen, searchable by country, plus the per-fact
  source button already designed in `02 §2`.
- **Admin** Generated from the pack provenance sections automatically.
- **Build** Tiny. **Three days.** The highest ratio of goodwill to effort in
  this document.

---

## Rank 22 — Country of the month, run from the admin panel

- **Why.** A hundred countries will not get equal attention from players.
  A rotating spotlight gives small packs their day and gives the live game a
  rhythm without new content each month.
- **Interaction.** A country is featured: its embassy holds an evening, its
  festival runs, its flights are discounted, its leaderboard is foregrounded,
  its sketchbook page gains a special stamp.
- **Multiplayer** A shared destination for a month pulls players together
  rather than spreading them thin — which also helps the sharding problem in
  `09 §7`.
- **Connects to** Events, travel pricing, leaderboards, embassy venue.
- **Admin** Pure scheduling, in area 13 of `11`.
- **Country data** None beyond what the pack has.
- **Build** Tiny once events exist. **One week.**

---

## The top five, if only five are built

1. **Time zones** (rank 4) — one week, and it makes the world feel real.
2. **The Letter** (rank 1) — two weeks, and it is the cross-border bond.
3. **Greeting register** (rank 6) — three weeks, and it converts the research
   budget into gameplay.
4. **The sketchbook** (rank 8) — three weeks, and it is where a player sees
   what they have done.
5. **The in-game phone as the spine** (rank 3) — five weeks, and it pays for
   itself on every later system.

Fourteen weeks, and they would do more for the feel of a global ROOMATE than
any one of the large systems in the brief.
