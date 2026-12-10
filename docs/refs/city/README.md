# City references: what we take, and what we must not

Fifteen images the founder sent on 2026-12-08, with one instruction:

> make it real looks like this bro make it fucking like this story building
> night view road people walking the neat way it's there you get the whole
> bro … don't follow our current dull flow

They are the art direction for the city, the street and the block. Open
them before you build anything out of doors.

**CLAUDE.md §5 governs every one of them.** These are other people's games
and other people's products. We learn camera, density, palette, lighting
and flow. We never copy art, characters, interfaces, layouts, signage or
naming. **Never write any of their names in this repository** —
`tools/guards/naming.test.ts` reads every file and fails the build on it,
and two of these are a title it bans. Describe the technique instead.

**Country-neutral still binds absolutely.** Several of these carry real
cities, real streets, real currencies and real languages. None of that
reaches ROOMATE. Our money is the Coin, no symbol, and our city belongs
to no country.

---

## The eight that matter most, and the one lesson each

| File | Take this |
| --- | --- |
| `04-dollshouse-block-many-floors.png` | **The most important image here.** A block of flats cut open, every floor and every home visible at once, each one furnished differently. ROOMATE is a block of flats and we have never once shown it as one. This is what Flat 3B should sit inside. |
| `06-night-market-neon.png` | **Night.** Lit signs, lanterns, glowing shopfronts, warm pools of light on a dark street, people everywhere. We have no night. Our evening is the same street with the sun lowered. |
| `05-busy-junction-crossings.png` | **A road reads as a road** because of crossings, lights, queued traffic, kerbs and people mid-stride. Not because there are car-shaped objects on it. |
| `03-garden-scene-people-doing-things.png` | **A scene is people plus props plus an activity.** Nobody stands idle: one cooks, one plays, one sits. Props tell you what just happened. |
| `01-cutaway-rooms-desk.png` | Interior density. Pigeonholes, a clock, a painting, clutter on every surface, and a character actually *working* at the desk rather than standing beside it. |
| `13-plaza-stalls-playful-props.png` | Humour in the props, and a plaza as a place to gather. Stalls, bikes, benches, one silly object that makes the square memorable. |
| `11-pastel-city-blocks.png` | Clean, readable, low-poly blocks with crossings, lamps and trees — closest to our palette, and proof that neat beats detailed. |
| `07-town-overview-lowpoly.png` | A whole town where each building says what it is from a distance, by shape and sign. |

The rest — `02`, `08`, `09`, `10`, `12` — are density, signage and skyline
studies. Mine them for how much can sit in a frame before it stops reading.

---

## The last two are a competitor's live product

`14-live-map-presence-pins.png` and `15-place-card-travel-cost.png` are a
shipped game, not concept art. Treat them as a study of **interface
mechanics**, and copy none of the look.

**Worth stealing as technique:**

- **Live presence on the map.** Pins carrying a head-count tell you where
  people actually are. That is the single strongest argument that the
  world is inhabited, and it costs a number.
- **A place card that states its price before you commit.** Tap a place,
  get what is there, what it costs to travel, and one clear action.
- **A persistent bottom bar** of four destinations, thumb-height.
- **Travel as a priced choice**, not a menu that teleports you.

**What we must not take:**

- Their money, their city, their street names, their language, their
  branding, their layout, their icons, their naming — any of it.
- **Their "Coming soon" and "Under Construction" tiles.** Two of them are
  on screen in one shot. `docs/FEEL.md` §10 forbids us that outright: a
  door that opens onto nothing is worse than no door. Where they draw a
  locked tile, we draw nothing until it works.
- Emoji in the interface. Theirs is full of it; CLAUDE.md §6 bans it and
  we use Lucide and our own art.

---

## The honest gap

Set `docs/screens/lane2/street-390x844.png` beside any of these. Ours has
a kerb, a pavement, one vehicle and nobody on it. Theirs have crossings,
lamps, signage, planting, shopfronts at eye level, light, and people in
the middle of doing something.

The difference is not polygons. It is **density, lighting, signage and
life**, in that order, and all four are cheap compared with modelling.

---

# Second batch: eleven more, 2026-12-08 evening

His words:

> look at the perfect references to blend all this areas flows views … look
> at the houses look at things options for clothes for glasses from flow …
> also not only raccoon that are character create high end characters many
> different kind and things they do … boy men women dogs etc … would be
> around the game roommates neighbours … navigations to easily access other
> areas street traveling airports etc

Same rules as the fifteen above: technique only, no names, no art, no
interface copied, nothing country-specific. These eleven are stored as JPEG
rather than PNG — they are screenshots for looking at, and a reference
folder has no business weighing seventeen megabytes.

| File | Take this |
| --- | --- |
| `16-cutaway-block-pixel-floors.jpg` | The dolls-house block again, and better than `04`: five floors, a glazed lift shaft running the full height, and **every home furnished differently** — one has a piano, one has a bathtub by the window, one is nearly empty. The block reads as a building because the homes disagree with each other. |
| `17-transit-hub-buses-crowd.jpg` | A transport hub as a **place**, not a loading screen: vehicles waiting in bays, an awning line, lit shopfronts underneath, and a crowd with somewhere to be. This is the shape our travel screen should take. |
| `18-lowpoly-plaza-neon-crowd.jpg` | Density at a shallow angle. Chunky low-poly shapes, saturated shopfronts, an awning every few metres, and a dozen figures doing a dozen different things. Nothing here is detailed; it is just **busy**. |
| `19-village-park-characters-busy.jpg` | Everyone on screen is mid-action — digging, fishing, carrying, running. Nobody idles. Read it as a rule: a background character without a verb is scenery. |
| `20-cutaway-rooms-crowd-hud.jpg` | A cut-open interior seen from above with **a crowd inside it**, plus a calm interface: a task card stack top right, a tip line at the bottom, a slim bar of icon buttons. Our panels can learn the restraint. |
| `21-overshoulder-village-hotbar.jpg` | Camera at head height behind the character, world in front, **a hotbar of verbs along the bottom**. This is a different camera from ours and it is worth a conversation, not a silent change. |
| `22-overshoulder-street-npc-lamps.jpg` | Same camera, in a street: lamps, planting, a stall, and a character standing still waiting to be talked to. Note how much of the frame is **lamp posts and foliage** rather than buildings. |
| `23-cosy-citybuilder-minimap-bubbles.jpg` | Speech bubbles over people's heads as the main sign of life, plus a minimap bottom left and a day-and-clock readout top. Three cheap things that make a scene feel inhabited. |
| `24-realistic-flat-interior-hud.jpg` | A flat interior at a looser camera, two characters mid-conversation, and a **single slim bottom bar** holding time, mood, the household's faces and the actions. One bar, not four panels. |
| `25-build-mode-catalogue-swatches.jpg` | The look-and-wardrobe pattern: a scrolling grid of items on the left, the object in the middle, and on the right a **named list of parts** — frame, sheets, blanket — each recolourable from a swatch grid. This is exactly the shape a clothes-and-glasses screen wants. |
| `26-world-map-pick-a-home.jpg` | A world map as a readable illustration with pins on it, and a single clear instruction across the top. Our map is a placeholder rectangle. This is the target. |

## What these eleven change

Three things, and only the first is a decision he has not already made.

**1. The world is not all raccoons.** He is explicit: the raccoons stay the
cast a player picks, and the city around them fills with other kinds of
character. The risk is obvious from `24` beside `19` — put a
realistically-proportioned person next to a stylised raccoon and the game
reads as two products stapled together. So the rule is: townsfolk are built
from **our own body system, our own proportions, our own shader**, with the
raccoon head swapped for another. Never imported, never a different
fidelity. `docs/DECISIONS.md` carries this as a dated entry.

**2. Looks are a screen, not a field.** `25` is the pattern: parts list,
swatches, live preview. Clothes, glasses, hats. Our characters currently
have a height slider and a girth slider.

**3. Getting around is a flow, not a teleport.** `17` and `26` together:
pick on a map, travel through a place that exists, arrive somewhere. The
map is a placeholder rectangle today.

---

# Third batch: eight more, 2026-12-08 late

> real sims road clean like this references proper road cars flows road
> lights etc … we going world wide real life sims not just those rubbish
> sims game something very big and also the starting screens to select
> characters etc bro need to change upgrade … make it that the game need
> to be played side way like you know football games

He sent sixteen. Eight are here. **Four were not taken**: they were
screenshots of a research board that lists other games by name, in large
readable type. CLAUDE.md §12 and `tools/guards/naming.test.ts` keep those
names out of this repository, and a picture of a name is still the name.
What the board was *for* survives as the six areas it grouped — big city
and open world, buildings and interiors, transport and terminals, hotels
and hospitality, entertainment and public space, mobile-friendly worlds —
and those are written into `docs/TODO.md` as work. Two more were images we
already hold as `25` and `26`.

| File | Take this |
| --- | --- |
| `27-street-junction-traffic-crossings.jpg` | **The road reference.** A junction that works: marked crossings on every arm, a centre line, traffic queued at different spacings rather than evenly, parked cars along the kerb, lamp posts, street trees, and pedestrians crossing *and* walking the pavement. Our street has a kerb and one vehicle. This is the difference between a road and a strip of grey. |
| `28-neighbourhood-map-pins.jpg` | A neighbourhood read from above: homes with gardens, roads that connect, and a pin over each place you can go. Compare with `26` — same idea, closer in. The pin is the whole interface. |
| `29-dark-modern-interior-night.jpg` | An interior lit at night from inside: warm strips, a lit screen, light spilling across a floor, deep shadow between. Nothing here is a lamp model; it is light placement. |
| `30-terminal-topdown-queues-seating.jpg` | A terminal from straight above: a snaking queue rail, banks of seating, scattered groups waiting, service desks along one edge. The queue rail is what makes it read as a terminal rather than a car park. |
| `31-park-social-menu-choices.jpg` | **The social interface.** Two characters at a table and a fan of named choices around them — tell a joke, apologise, mock an outfit, discuss interests. Every option is a verb with a consequence. Our social actions are a list in a panel. |
| `32-resort-pool-loungers-beach.jpg` | Leisure as a built place: a pool, loungers in rows, umbrellas, people in the water and on the sand. A destination that is worth travelling to because it is furnished. |
| `33-lobby-two-levels-task-panel.jpg` | Two floors in one shot, a balcony over a lobby, people standing about at human scale, and a task panel down one side. Vertical space inside a building, which we have never drawn. |
| `34-warm-living-room-plants-records.jpg` | The warmest interior in any batch: herringbone floor, plants at three heights, records on the wall, a guitar leaning, a pouffe, a rug that is a shape and not a rectangle. **Clutter at different heights is what makes a room look lived in.** |

## The instruction that changes the most

> make it that the game need to be played side way

**ROOMATE is now a landscape game.** `CLAUDE.md` §3 has been rewritten from
portrait-first to landscape-first and `docs/DECISIONS.md` carries the dated
entry. Controls on the edges, the middle of the screen left to the game, a
rotate card when the phone is held upright. Every screen we have is built
for a 390-wide portrait phone and has to be re-laid out for a 390-tall
landscape one. That is the largest single piece of work in the project.

---

# Fourth batch: two more, 2026-12-08, and a study brief

Six images. Three were a research table of studios, games and **what
ROOMATE should study from each**. The first two columns cannot enter this
repository; the third column is the value, and it is now `docs/STUDY.md` in
full, grouped, with what each line means for us and an honest scorecard of
where we stand against it. One image was a duplicate of `18`.

| File | Take this |
| --- | --- |
| `35-checkin-hall-desks-queues.jpg` | A check-in hall from above: a row of desks each with its own small queue, groups scattered across the floor waiting, seating banks, planting between the desks, and a luggage belt along the back. **The queues are what make it a terminal.** Ours is a screen with a fare on it. |
| `36-grand-lobby-double-height.jpg` | A double-height lobby: tall windows, a revolving door, a chandelier, armchairs in loose groups, a rug that defines a zone, luggage trolleys parked. One room, two storeys of air above it. Taken with `33`, this is the case for vertical interior space, which we have never drawn. |

Read `docs/STUDY.md` beside this file. This one says what the references
look like; that one says what to learn from them.
