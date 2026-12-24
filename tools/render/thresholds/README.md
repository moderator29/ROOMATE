# The doors a wait stands behind

Blender scenes for `apps/client/public/thresholds/`. The rule they serve is `docs/design/ARRIVALS.md`.
Blender is a tool here, never a dependency of the game.

```sh
python3 -m venv venv && venv/bin/pip install bpy==5.3.1 fonttools brotli pillow
export THRESHOLD_WORK=/some/empty/folder
pnpm exec tsx tools/render/thresholds/prepare.ts
venv/bin/python tools/render/thresholds/prepare.py
# share of 2400 x 1440, output, samples, threads: a draft first, then the real one
venv/bin/python tools/render/thresholds/door3b.py .3 $THRESHOLD_WORK/draft.png 24 2
venv/bin/python tools/render/thresholds/door3b.py 1 $THRESHOLD_WORK/home.png 72 3
venv/bin/python tools/render/thresholds/crop.py $THRESHOLD_WORK/home.png home
```

- `copies.py`: the small soft copy of each picture that stands there until it has come. `crop.py` runs it; run it yourself if
  you change a picture any other way.
- `set.py`: materials, boxes, turned shapes, letters, light and the straight-on camera.
- `bits.py`: the umbrella and the plant. `look.py`: a roommate's own shoes.
- `door3b.py`, `door14.py`: the two house doors.
- `away.py`: the first doors away from home. Theirs go as the entrances below land. Start nothing new here.
- `entrance.py` and `entrances/`: every place's own way in, seen from outside. Start a new one there.

Name a surprise as the last argument and only its patch of floor is drawn, for another day at that door:

```sh
venv/bin/python tools/render/thresholds/door3b.py 1 $THRESHOLD_WORK/cat.png 44 3 cat
venv/bin/python tools/render/thresholds/crop.py $THRESHOLD_WORK/cat.png home cat
```

Draw the patch from the same script as the picture it lies on, or its edges will show.

## Every place's own way in

What the founder asked for: getting to the airport shows an airport's gate; a restaurant shows its own door;
each has its own look, all of them look like the real thing, and it opens at once with no words under it.

To draw one you touch three things and nobody else's file:

1. A function in your family's file, `entrances/<family>.py`, named as the entrance (`-` becomes `_`).
2. An entry in `packages/content/src/entrances/<family>.ts`, with the place's whole address and the opening the script printed.
3. The place's line in `STILL_TO_DRAW` in `apps/client/src/threshold/entrances.test.ts`: take it out.

```sh
venv/bin/python tools/render/thresholds/entrance.py airport .4 $THRESHOLD_WORK/draft.png 24 2
venv/bin/python tools/render/thresholds/entrance.py airport 1 $THRESHOLD_WORK/airport.png 6 3
venv/bin/python tools/render/thresholds/entrance.py airport cut $THRESHOLD_WORK/airport.png
```

`entrances/travel.py`, `airport()` is the model. The kit gives the view (`look`), the doorway (`opening`, said once),
light (`day`, `dusk`, `night`, `downlight`, `glow`, `sheen`), `ground` and `kerb`, glass (`pane`, `glazing`,
`glass_leaves`, `timber_leaves`, `iron_leaves`, `slatted_leaves`, `surround`), signs (`lettering`, `lit`, `halo`), walls (`bricks`, `awning`), what grows and burns outdoors (`leaves`, `tree`,
`bare_tree`, `lamp_post`, `bulbs`), streets (`houses`, `brickwork`, `tower`, `flags`, and `placed` to stand a group of
things turned), `cutout` for a shape cut from board, `person`: anybody from the game in one of their own moves, and `prop`: any of the
game's own models (`ls $THRESHOLD_WORK/props` names 218;
`props.py` draws them on a sheet with their names). Add to the kit only what a second place will use.

A draft at .25 with 12 samples takes 20 to 30 processor seconds. A full picture takes 6 samples: the airport is 286 processor
seconds, against 833 with 22, and at a phone's size the two cannot be told apart. A room lit only by its lamps takes 10. Look at
the cut files at 100 percent, walls and ceilings first; if they are blotched, take 22. It needs 3.5 GB of memory, so on 4 cores
and 15 GB draw one full picture at a time, behind the lock, with drafts beside it on one core:

```sh
flock /tmp/roomate-render.lock venv/bin/python tools/render/thresholds/entrance.py airport 1 $THRESHOLD_WORK/airport.png 6 3
```

### On a fresh machine

From an empty folder to a cut file. Blender 5.3.1 as a Python package needs Python 3.13, which `uv` fetches:

```sh
git clone --depth 1 --branch <branch> <this repository> roomate && cd roomate
pnpm install --frozen-lockfile
uv venv --python 3.13 ../blender
uv pip install --python ../blender/bin/python bpy==5.3.1 fonttools brotli pillow
export THRESHOLD_WORK=$PWD/../work && mkdir -p $THRESHOLD_WORK
pnpm exec tsx tools/render/thresholds/prepare.ts
../blender/bin/python tools/render/thresholds/prepare.py
../blender/bin/python tools/render/thresholds/entrance.py the-mend 1 $THRESHOLD_WORK/the-mend.png 6 3
../blender/bin/python tools/render/thresholds/entrance.py the-mend cut $THRESHOLD_WORK/the-mend.png
```

### The bar

`airport()` is approved and is the model: you see a building, with sky over it and depth behind the glass, a sign that is
part of it, and real things inside.

- **Its own shape before its own colour.** Three pairs of glazed doors in three colours are one picture three times. Take the
  shape from the list below; `opening` takes any box, one leaf or two.
- **Step back.** The building's front and some sky or street round it, never a door close up.
- **Open air has no door.** A street, a square, a plaza, a park, a close and the coast get a gateway: an arch, park gates, a
  portal between buildings, the place going away behind it. If something moves, it is a gate's leaf or a barrier.
- **What is seen is drawn.** Real goods and real furniture of that place: `prop` stands any of the game's own models in the
  scene, `person` anybody in it. No coloured blocks for goods, no cones for trees. If it cannot be drawn, leave it out.
- **One sign, in its own lettering and material**: enamel, neon, carved, brass, painted on brick. The faces are below.
- The name on it is the one he chose in Go or on the map, and the only one he sees: readable at 390 x 844.
- What the game has built outside wins over the list below: draw the front he can walk up to.
- He must recognise inside what he saw at the door: materials and colours come from the place as the game has drawn it.
- **No words but the sign.** Boards, menus, labels, prices and posters are light, colour and shape: nothing on them can be read.
- Seen from outside, going in. Polished stylised realism. Nothing paid. No clutter, no floor jokes. One quiet detail at most.
- People at their own size: `person` gives 1.09 m and the slimmer body the game draws. Leave `tall` alone.
- These pictures stay up all year: no snow, no bare trees, no season's dress.
- Upright first. A phone sees the middle 0.277 of the width: the way in and the name lie inside it. The kit stops a doorway
  that does not.
- A lift or a stair shows that house's own arrival. Two floors of one house may be the same building, never the same picture.
- Later each place also gets its own inside, going out. Keep materials where that scene can use them.

### The faces a sign may have

`prepare.py` fetches them (SIL Open Font License 1.1, pinned; only ever drawn into a picture). `lettering(..., font="neon")`:
`wide` (the game's own, the airport has it), `carved`, `smallcaps`, `didone`, `fine`, `enamel`, `slab`, `stencil`, `painter`,
`script`, `neon`, `round`, `deco`, `thin`, `motor`, `chalk`.

### The shape of every way in

One leaf or two, and how they go. _Up_ is a shutter: `opens: 'up'`, drawn shut.

| Place                         | Shape                                                                            | Leaves                   | Lettering                   |
| ----------------------------- | -------------------------------------------------------------------------------- | ------------------------ | --------------------------- |
| **A** Riverside International | A terminal's wide glass front under a canopy                                     | 2 slide                  | `wide`, lit                 |
| Jet bridge                    | The end of the bridge and the aircraft's own rounded door in its white side      | 1 slide                  | the livery's                |
| Station                       | A glazed train hall with a clock, a row of ticket barriers                       | 2 slide                  | `enamel` on blue            |
| Saltmere                      | A bleached timber gateway on the boardwalk, sand and sea behind                  | 2 swing, louvred         | `round`, cut from board     |
| The Mend                      | A white clinic with a rounded teal porch and one broad automatic pane            | 1 slide                  | `baloo`, lit                |
| Market Row                    | A street's iron arch, the shops and their blinds going away behind it            | 2 slide, barriers        | `slab` in iron and gold     |
| Fairlight Square              | A white stone arch hung with bulbs, the fountain and the bandstand               | 2 swing, low gates       | `smallcaps`, carved         |
| Glasswharf Plaza              | A portal between two buildings with a glass bridge overhead                      | 2 slide, glass panels    | `thin`, steel               |
| The Green                     | Tall iron park gates between brick piers and hedges                              | 2 swing                  | `didone` on a painted board |
| Fern Close                    | A five-bar timber gate in a hedge, a lane of gables behind                       | 1 swing                  | `fine`, cut in a stone post |
| **B** Market Hall             | A market hall's great brick arch with a fan of glass over tall iron doors        | 2 swing                  | `slab`, painted on brick    |
| The Green Crate               | A grocer's open front, crates stacked to the street, a stable door in the middle | 1 swing                  | `painter` on timber         |
| The Late Shelf                | A narrow corner-shop door beside one bright window, late evening                 | 1 swing                  | `enamel`, halo              |
| Forkyard                      | Broad steps up to a glass food hall, the kitchens glowing                        | 1 swing, a pivoting pane | `round`, lit from behind    |
| Second Thread                 | A door set back between two dressed bay windows                                  | 1 swing                  | `script` on timber          |
| Nail and Bucket               | A blue tin shed, its rolling shutter shut on a line of light, tools hung outside | 1 up                     | `stencil` on timber         |
| **C** The Long Night          | A theatre front: a marquee of bulbs, padded doors with portholes, a velvet rope  | 2 swing                  | `deco`, bulbs               |
| The Deep End                  | The old baths: a pale stone arch up three steps, tiled pilasters, a neon wave    | 1 slide                  | `neon`                      |
| The Overnight, lobby          | A hotel's revolving door in a brass drum, awning and lamps either side           | 2 slide, curved          | `deco`, brass               |
| The Overnight, ninth floor    | The hotel's brass lift, 9 on its dial                                            | 2 slide                  | the dial                    |
| Room 904                      | The corridor and its door as it is today (`hotel`)                               | 1 swing                  | brass numbers               |
| The Overnight, roof           | The stairhead's glass hut on the roof, the city at night round it                | 1 swing                  | `thin`, neon                |
| The Long Room                 | A long dark stone wall with one tall oak door that turns on its middle           | 1 swing                  | `fine`, halo                |
| The Short Lease, Market Row   | An old garage's folding glazed doors, a car nose-out inside                      | 1 up                     | `motor`, painted            |
| The Short Lease, Glasswharf   | A drive-in bay beside a glass corner, a striped barrier                          | 1 slide                  | `motor`, face-lit           |
| Keyturn Motors                | A black glass box, one frameless pane two storeys high, one car on a plinth      | 1 slide                  | `motor`, halo               |
| Keyhole Lettings              | A little bow-fronted office with a round window in its door                      | 1 swing                  | `didone`, gilt on glass     |
| **D** Number 14, ground floor | A stone stoop: five steps, railings, tall black doors under a fanlight           | 2 swing                  | brass 14                    |
| Number 14, third floor        | An old lift with its folding gate, 3 over it                                     | 1 slide                  | brass                       |
| Number 14, fifth floor        | The top of the stairs under a skylight, the last door                            | 1 swing                  | painted 5                   |
| Tern House, lobby             | A waterside tower's portico of tall bronze fins                                  | 2 slide                  | `thin`, bronze              |
| Tern House, twelfth floor     | A steel lift in pale stone, 12 in light                                          | 2 slide                  | light                       |
| Studio 12A                    | A flush walnut door the height of the wall, a line of light beside it            | 1 swing                  | 12A, inlaid                 |
| Glasshouse                    | A glass pavilion among trees, one wall that slides                               | 1 slide                  | `thin`, on a stone          |
| Number 4, down                | A gabled house: path, porch, timber door                                         | 1 swing                  | 4 on a slate                |
| Number 4, up                  | The stairhead: white rails, a window, a panelled door                            | 1 swing                  | none: 4 on the way up       |
| Number 9                      | A broad brick house with a columned porch and steps                              | 2 swing                  | 9 in iron                   |

### Until yours is drawn

A place borrows a picture of its family with nobody's name on it: `shopfront`, `outdoors` (a garden gate), `front` or `hotel` (`borrowed` in
`packages/content/src/thresholds.ts`). Never 3B's door, and never another place's sign.

### Who draws what

| Family                                | File     | Places                                                                                                                                                                                        |
| ------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Travel and open air                | `travel` | Riverside International, the jet bridge into the cabin, the station and its train, Saltmere (its name large), The Mend, Market Row, Fairlight Square, Glasswharf Plaza, The Green, Fern Close |
| B. Food and shops                     | `shops`  | Market Hall, The Green Crate, The Late Shelf, Forkyard, Second Thread, Nail and Bucket                                                                                                        |
| C. Nights, hotel, showrooms, lettings | `nights` | The Long Night, The Deep End, The Overnight (lobby, ninth floor, room 904, roof), The Long Room, The Short Lease (the Row's and Glasswharf's), Keyturn Motors, Keyhole Lettings               |
| D. Homes and landings                 | `homes`  | Number 14 (ground, third and fifth floors), Tern House (lobby and twelfth floor), Studio 12A, Glasshouse, Number 4 (down and up), Number 9                                                    |

3B's own door and Number 14's street door stay as they are. So do the Galleria's and Tower Quay's, which nobody enters today.

### What the data says of each sign

| Place                 | Colours                       | Kind                   |
| --------------------- | ----------------------------- | ---------------------- |
| Market Hall           | `#c86f52` `#e4dccb` `#6f9f8c` | brick, spot-lit        |
| The Green Crate       | `#3f7a63` `#8bbf6a` `#e2d6c2` | timber                 |
| The Late Shelf        | `#4e6470` `#e0a53f` `#c86f52` | painted, halo          |
| Forkyard              | `#2d3142` `#eadbc8` `#ef8354` | glass, lit from behind |
| Second Thread         | `#b8577f` `#e0a53f` `#e4dccb` | timber                 |
| Nail and Bucket       | `#e0a53f` `#5f6b63` `#c86f52` | timber                 |
| The Deep End          | `#c8ad84` `#41e0e8` `#ff5aa8` | limestone, neon        |
| The Overnight         | `#3d2c5e` `#c9a96e` `#f2e2b1` | brass, halo            |
| The Long Room         | `#8aa8c4` `#d9cdbc` `#e0a53f` | dark stone, halo       |
| The Short Lease, both | `#4e6470` `#e0a53f` `#d9cdbc` | painted, face-lit      |
| Keyturn Motors        | `#0e0e10` `#8f949b` `#3a86ff` | glass, halo            |

The rest have none: take colour and material from the building as drawn.
