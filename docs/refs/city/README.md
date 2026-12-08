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
