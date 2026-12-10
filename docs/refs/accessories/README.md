# Accessory reference sheets

Sent by the founder, 10 December 2026, in two batches. Nine sheets, about 165
objects, five columns wide, white background, no labels. They are **art direction, not game assets**:
each object is a design to build from, and nothing here can be hung on a raccoon as a PNG.

| Sheet | Objects | What it is for |
| --- | --- | --- |
| `2026-12-10-hats-and-headwear.png` | 20 | Caps, beanies, bucket hats, berets, sun hats, novelty heads. The `head` socket. |
| `2026-12-10-glasses-and-eyewear.png` | 15 | Frames, sunglasses, goggles, visors. The `face` socket. |
| `2026-12-10-headphones-and-ear.png` | 20 | Over-ear, buds in cases, studs and hoops. The `head` and `ear` sockets. |
| `2026-12-10-scarves-and-neckwear.png` | 15 | Scarves, bandanas, neck wraps. The `neck` socket. |
| `2026-12-10-bags.png` | 15 | Backpacks, totes, crossbody, bum bags, handbags. The `back` and `shoulder` sockets. |
| `2026-12-10-gloves-and-mittens.png` | 15 | Gloves, mittens, fingerless, paws. The `wrist` sockets. |
| `2026-12-10-headbands-and-hair.png` | 20 | Headbands, animal ears, scrunchies, flower crowns, hair clips. The `head` socket, behind a hat. |
| `2026-12-10-masks-and-face.png` | 30 | Bandanas, masks, novelty eyes, moustache, fangs, whiskers, plasters. **Two different things — see below.** |
| `2026-12-10-costume-and-chains.png` | 15 | Crowns, halo, horns, wings, animal hoods, a cape, chains, a spiked collar, a sling bag. The `head`, `neck`, `back` and `shoulder` sockets. |

## The masks sheet is two sheets in a coat

Half of it is **objects**: bandanas, the surgical mask, the cat hood, the
balaclava, the respirator, the monocle, the moustache, the pixel shades, the
goggles, the horns. Those hang on `face` or `head` like anything else.

The other half is **marks on the fur**: blush lines, whiskers, X eyes, angry
eyebrows, sleepy lids, a plaster, stitches, a pink nose. Those are not objects
and must never be built as floating geometry in front of a face — that is
exactly the "flat picture over the face" the directive forbids. They need a
**face decal layer** on the existing head material, which this game does not
have yet, and which is the same missing piece as backlog item 13 (faces). So:

- **Object half:** buildable now, on the proven route.
- **Mark half:** blocked on the face decal layer. It is a real feature with a
  real cost, not a batch of art, and it is written up as such rather than
  quietly skipped.

The nine rigs carry no morph targets and no jaw, eye, brow or lip bone, so
decals are the honest route to a face that changes. That is a finding, not a
preference.

## How these become real

A sheet is approved, cropped into single objects, named, and logged. Only then does each
object get a production route, and most of them are **not** Meshy:

- **Reusable mesh, many materials.** One good backpack carries every colourway on the sheet.
  One frame shape carries every lens tint. This is where most of the 100 objects go.
- **Code geometry.** Rings, hoops, studs, simple bands and straps are cheaper and cleaner
  built in `packages/world` than generated.
- **Meshy.** Reserved for shapes a lathe and a box cannot fake: the panda hat, the pilot
  helmet with goggles, the spiked bag. Each one needs a written case and the founder's yes.

Nothing is generated before the attachment system is proven on one cap, one pair of glasses
and one backpack. That order is the founder's, in the customisation directive, section 14.

## Rules these sheets do not override

- The raccoons are ours. Accessories fit the approved models; they never replace them.
- Barefoot is the default. Footwear is a deliberate exception, never an automatic category.
- No emoji anywhere a player can see, however a mock draws it (`CLAUDE.md` §6).
