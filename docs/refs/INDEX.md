# Reference library index: what each board is for

Ledger lane, 22 December 2026. One page that says what is in every folder under `docs/refs/`, what it is for, and whether it still counts. Folder contents were counted from the repository on this date.

This is an index of what the founder sent. It is not the outside research library the transformation prompt asked for; that one is `docs/refs/library/README.md`, started on `t22-design` and not merged (57 lines, 21 links, no images yet).

## How to read a reference

1. **His chat first.** The words that came with an image are in `chat-prompts/`. Read them with the image.
2. **The look is locked** in `docs/ART-DIRECTION.md` (15 December): polished stylised realism. Every board below is used for content, layout, density and ideas, translated into that look. A board in an older cartoon or low-poly style is never matched for style.
3. **Characters come from one place:** `characters/`. No other image is ever a character reference.
4. **Learn the quality, copy nothing.** No art, layout, logo or interface from another product. Files in this folder may name their source; nothing outside `docs/refs/` may (`tools/guards/naming.test.ts`).
5. **A filename can be wrong.** `VISUAL_REFERENCE_LIBRARY.md` records what several misnamed files in `brand/` and `global/` really show.
6. **One file must not be used:** `brand/22-iso-bedroom.png` is another company's raccoon characters (`README.md` in this folder says why).

## His words

| Folder          | Holds                                                                                                             | Use it for                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `chat-prompts/` | 59 prompt files word for word, 9 December to 22 December, with the images that came inside four of them, nine film fault stills, and `img/` for the two pictures of 22 December | The instruction itself. Newest wins. Start with the two below |

- `chat-prompts/2026-12-22-big-universe-generational.md`: his five later messages of 22 December: the sofa picture, the flat's rooms at 1.2 out of 10, the outdoor places at 2. The newest words in the repository.
- `chat-prompts/2026-12-22-living-universe-transformation.md`: the transformation prompt. Tracked ask by ask in `docs/founder/ASKS-LEDGER.md`.
- `chat-prompts/2026-12-21-mobile-first-landing-revamp.md`: phone upright first, the landing page, the films' faults.
- `chat-prompts/2026-12-15-founder-benchmark-confirmed.md`: the words behind the locked art direction.

## Characters (live, never replaced)

| Folder                  | Holds                                                                                                                         | Use it for                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `characters/`           | The first approved T-poses: `boss.png`, `boss-nochain.png`, `billpayer.png`, `freeloader.png`, `landlord.png`; a `README.md`   | The look of each raccoon. Match exactly                            |
| `characters/roster/`    | Three sheets of the wider cast (`sheet-01-services.png`, `sheet-02-city.png`, `sheet-03-flatmates.png`), the crops cut from them, and eight single T-poses | The sheet each of the other cast members was built from |
| `characters/pets/`      | `tuesday.png`                                                                                                                 | The pet                                                            |
| `characters/townsfolk/` | Four townsfolk and the dog; `rejected/` keeps a dog model that was turned down, with the reason                               | The crowd                                                          |

Which sheet built which model, and what is missing: `docs/founder/ASSETS-NEEDED.md`.

## What things look like

| Folder         | Holds                                                                                  | Use it for                                                              | Status                                                         |
| -------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------- |
| `accessories/` | Nine sheets, about 165 objects: bags, chains, glasses, gloves, hats, hair and more      | Designs to build wearables from. Art direction, not game assets         | Live. The clothing lane's source (`README.md` inside)          |
| `props/`       | Eleven prop sheets (tools, cleaning, kitchen, street furniture, road, vehicles, bedroom, electronics, outdoors, wearables, mess) and three marked `HELD` | Object designs by room and street | Live for content. 11 of the 30 sheets asked for exist. Why three are marked `HELD` is not written down |
| `sheets/`      | The sheets returned on 9 December, with a cell-by-cell review                           | Which cells passed and which did not, before building from one          | Read `00-SHEET-REVIEW.md` first                                |
| `identity/`    | Three interface direction boards of 10 December                                         | The level the interface must reach                                      | Mock-ups. The current interface rule is `docs/design/SYSTEM.md` |
| `brand/`       | App and HUD boards, room boards, and batches for phone, social and jobs                 | Screens, wording and what a room contains                               | Older. Content only. One file banned (rule 6)                  |

## The quality bar (benchmark boards)

All under `benchmark/`. These set how complete and finished the world should feel.

| Folder                                 | Files | Holds                                                               | Use it for                                   |
| -------------------------------------- | ----- | ------------------------------------------------------------------- | -------------------------------------------- |
| `2026-12-14/`                          | 22    | Homes, camera and HUD from another mobile life sim                  | How complete a world, a home and a HUD feel  |
| `2026-12-14-quality-bar/`              | 40    | Gallery frames sent as the quality bar                              | Finish, density, light                       |
| `2026-12-14-high-gen/`                 | 8     | Boards: city scale, commercial plaza, nightlife, residential, street level | District ambition                     |
| `2026-12-14-next-gen/`                 | 7     | Airport terminal and rail, a gated estate, nightlife streets        | The airport, estates, the night district     |
| `2026-12-14-architecture-interiors/`   | 17    | Sixteen images of buildings and interiors, with a table of what we take | Architecture and rooms                   |
| `2026-12-14-vehicles-residential/`     | 12    | Eleven images of vehicles and houses, with a table                  | Vehicles and home exteriors                  |
| `2026-12-14-coastal-rail/`             | 19    | Two screenshots and frames from two recordings: platform, tram, level crossing, sea | The coast, rail, sky                |
| `2026-12-15-city-life-districts/`      | 19    | Streets in rain, a coastal tram road, podium pools, villas, a clubhouse | Districts and city life                  |
| `2026-12-15-times-square-level/`       | 16    | Dense signage streets, towers, a boulevard, a plaza with a crowd    | The busiest district                         |
| `2026-12-15-level-question/`           | 7     | An apartment, glass towers, a house lane, two open streets          | The level he asked whether we can reach      |
| `2026-12-15-flat-interiors/`           | 7     | Dressing room, roof terrace, treatment room, dining, lounge         | Bigger, fuller flats                         |
| `2026-12-15-flat-views/`               | 3     | A duplex row, a sunset boulevard, villas at dusk                    | What a flat looks out on                     |
| `2026-12-15-homes-outside/`            | 2     | A leafy suburb street, a modern duplex row                          | Residential streets and home exteriors       |

Four of these have their own `README.md` with a file-by-file table: `2026-12-14/`, `2026-12-14-architecture-interiors/`, `2026-12-14-coastal-rail/`, `2026-12-14-vehicles-residential/`.

## The city and the wider world

| Folder      | Holds                                                                                       | Use it for                                              | Status                                                                 |
| ----------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------- |
| `city/`     | 36 images: cutaway buildings, junctions, markets, transit hubs, maps, lobbies, terminals     | Density, people doing things, how a place is laid out   | Content and layout. Many are low-poly; not a style reference           |
| `concepts/` | Eight concept tiles: grid city, waterfront, airport city, mall, resort, campus, interchange, festival | District ideas                                 | Content only                                                           |
| `global/`   | 25 images: world maps, destination lists, airport steps, embassy, rankings, system diagrams  | Travel, the map, more cities later                      | Later scope. Skipped by the naming guard, so it may name sources       |

## People, feeling and play together

| Folder         | Holds                                                                    | Use it for                                                      |
| -------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `experience/`  | 23 images with an index of what each teaches                             | Staging, readability and feeling: who faces whom, why a place is alive |
| `multiplayer/` | 12 screens with an index: friends, parties, privacy, player cards        | Social and multiplayer flows                                    |

## What he said was wrong

| Folder             | Holds                                                                                              | Use it for                                    |
| ------------------ | -------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `founder/`         | Eight screenshots of faults (fridge prompt, wrong cars, empty street, far camera, fake tiles, a map upside down) and his circled boards of 9 December | The faults he pointed at, as he saw them |
| `founder-bugs/`    | 14 and 15 December: a raccoon standing on a bed, a room in a void, a van through a raccoon (stills and a clip) | Bugs to keep fixed                  |
| `current-build/`   | Two redrawings of our build sent on 10 December. They are not real screenshots (`README.md` inside) | Read the `README.md` before trusting them     |
| `video/`           | Three stills of a task chip in its three states                                                    | One HUD chip                                  |

His screenshot with the yellow circles from 21 December is **not here**: it never arrived (ledger A-063).

## Older boards kept as history

The loose files in this folder (`01-concept-board-final.jpg` to `07-raccoon-character-mood.jpg`) were ruled out of date on 10 December. Nothing new is matched to them. `README.md` here explains.

## Indexes already inside the folders

`README.md` (this folder), `VISUAL_REFERENCE_LIBRARY.md` (7 December, covers the loose files, `brand/`, `characters/` and `global/` only), `accessories/README.md`, `characters/README.md`, `city/README.md`, `concepts/README.md`, `current-build/README.md`, `identity/README.md`, `experience/00-REFERENCE-INDEX.md`, `multiplayer/00-MULTIPLAYER-REFERENCE-INDEX.md`, `sheets/00-SHEET-REVIEW.md`.

## What is missing from the library

- Motion and animation references: none in this folder. The motion lane's sources are words in `docs/refs/library/README.md` on its branch.
- Clothing on bodies: the accessory sheets show objects alone, never worn.
- Faces and expressions: none.
- The yellow-circle screenshot.
