# Free-asset sourcing: audit, sources and batches

**Lane 33, Cloud D, 14 December 2026.** This is the working record for the founder's
"Complete free 3D asset discovery" document
(`docs/refs/chat-prompts/2026-12-14-new-vehicle-agent-assets-gallery-copilot.md`).
The candidates themselves are in `assets/gallery/inbox/lane33-batch-*.json`, with files,
licence notes and previews in `assets/gallery/candidates/<id>/`. Nothing here is
approved and nothing is in the game: only the main coordinator approves.

## 1. The audit: the most damaging placeholders, ranked

`ASSETS.csv` holds no third-party 3D model at all: the raccoons and townsfolk are our
own, and everything else in the world is built from boxes, cylinders and spheres in
code (`apps/client/src/scene/props/kinds/*.ts`, `apps/client/src/world/`,
`packages/content/src/building/`). So every category below is a placeholder today.
The order follows `docs/research/2026-12-14-quality-gaps.md`: what decides most of
every frame comes first.

| Rank | Placeholder today                                                  | Where                                                      | What it needs                                                 | Batch     |
| ---- | ------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------- | --------- |
| 1    | Road, pavement, walls and floors are one flat colour each          | `StreetScene.tsx`, `DistrictView.tsx`, `block.ts`, Flat 3B | Tiling PBR surfaces                                           | 1         |
| 2    | Light is a gradient and one sun; nothing reflects                  | `apps/client/src/scene/lighting/`                          | An HDRI per time of day                                       | 1         |
| 3    | Buildings are boxes with a window band and a hipped roof           | `packages/content/src/building/block.ts`                   | Facade materials now; modern houses need an account (batch 4) | 1, 4      |
| 4    | Vehicles are a box with a cabin                                    | `apps/client/src/world/transit/`                           | Lane 30's programme                                           | passed on |
| 5    | Flat 3B furniture is one material per object; no other home exists | `props/kinds/living.ts`, `kitchen.ts`, `rooms.ts`          | Modern furniture, lamps, plants                               | 2         |
| 6    | Trees are a ball on a stick                                        | `DistrictView.tsx`                                         | Stylised trees; no free tree could be fetched here            | 3         |
| 7    | Shopfronts are coloured panels; cafe seating is boxes              | `props/kinds/cafe.ts`, `venue.ts`, `MarketStalls.tsx`      | Terrace sets, A-boards, counters, food                        | 3         |
| 8    | Street furniture is primitive: lamps, benches, bins                | street and park prop kinds                                 | Modern bench kit found; modern lamp and bins need an account  | 1, 4      |
| 9    | The mall (Lane 20) has no planting or furniture source             | Cloud A                                                    | Indoor plants found; signs and counters must be built         | 5         |

## 2. The sources, and what each one allowed

Each site's `robots.txt` was read before anything else was fetched from it.

| Source                           | Licence                                                                    | What happened here                                                                                                                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Poly Haven                       | CC0, stated on polyhaven.com/license                                       | Used through its public API, as its `llms.txt` asks. 522 models, 876 textures, 1,003 HDRIs. Photoreal. No modern sofa, bed, kitchen or bathroom, and every tree is 0.3 to 17 million triangles               |
| ambientCG                        | CC0, stated on docs.ambientcg.com/license (covers the preview renders too) | API read; six materials recorded with the site's own renders. Zips not downloaded yet                                                                                                                        |
| KayKit (Kay Lousberg)            | CC0, `LICENSE.txt` in each GitHub repository                               | City Builder, Furniture and Restaurant Bits cloned and packed. Clean, but toy-like                                                                                                                           |
| Quaternius                       | CC0, stated on each pack page                                              | Pages read. The Google Drive folders answered "Quota exceeded" for every file from this machine; nothing fetched, not retried. A person can download them in a browser with no account                       |
| Kenney                           | CC0 (one page seen)                                                        | `robots.txt` disallows AI agents from the whole site. One page was fetched before I read it; nothing since. A person must download                                                                           |
| OpenGameArt                      | Per file                                                                   | `robots.txt` disallows AI agents (it names this tool). Not fetched                                                                                                                                           |
| Fab                              | Per item                                                                   | `robots.txt` disallows AI agents. Not fetched                                                                                                                                                                |
| Sketchfab                        | Per model                                                                  | Public API read for each model's own licence record. Every download needs a login: 34 models recorded as "needs founder account". The full text of the "Free Standard" licence could not be read (bot check) |
| CGTrader, BlenderKit             | Per item                                                                   | Free items need an account (BlenderKit also needs its Blender add-on). Not pursued further                                                                                                                   |
| Smithsonian Open Access, NASA 3D | CC0 / NASA media guidelines                                                | Museum scans and spacecraft: nothing a flat, a street or a mall needs. No candidates                                                                                                                         |

## 3. The batches

| Batch                                          | File                   | Candidates | Shortlisted | Review sheets                                      |
| ---------------------------------------------- | ---------------------- | ---------- | ----------- | -------------------------------------------------- |
| 1. Worst placeholders: surfaces, light, street | `lane33-batch-01.json` | 38         | 20          | `docs/screens/lane33-assets/batch-01-sheet-*.webp` |
| 2. Furniture and interiors                     | `lane33-batch-02.json` | 45         | 12          | `batch-02-sheet-*.webp`                            |
| 3. Streets, nature, commercial                 | `lane33-batch-03.json` | 43         | 3           | `batch-03-sheet-*.webp`                            |
| 4. Needs the founder's Sketchfab account       | `lane33-batch-04.json` | 23         | 0           | none: not downloadable                             |
| 5. The mall, for Lane 20                       | `lane33-batch-05.json` | 22         | 6           | `batch-05-sheet-1.webp`                            |

Shortlisted means: I looked at five rendered views and it would look right beside the
raccoons at the level the founder set. Everything else is Discovered, with the reason
in its `qualityNotes`.

## 4. What the search found, plainly

- **Surfaces and light are solved for free.** Poly Haven and ambientCG cover asphalt,
  paving, render, cladding, floors, lawn and day, dusk and night skies, all CC0.
  ambientCG's Facade 021 A has an emission map: lit tower windows at night for one
  material.
- **Modern furniture is half solved.** Poly Haven has excellent modern chairs, tables,
  a sideboard, shelves, lamps and plants. It has **no modern sofa, bed, kitchen or
  bathroom**. Those exist free only on Sketchfab under CC BY (credit required), behind
  a login.
- **No free modern house was downloadable here.** The CC0 buildings (KayKit) are the
  same toy blocks the quality-gap review calls the problem. Modern villas and duplexes
  exist on Sketchfab under CC BY, behind a login, at 14,000 to 190,000 triangles.
- **No free vehicle clears the bar without an account.** The only no-account cars are
  KayKit's five toy cars. No superbike, scooter or bicycle exists on Poly Haven or in
  the KayKit packs. Quaternius has Cars and Public Transport packs that a person can
  download.
- **Poly Haven's bedroom and dining furniture is antique.** Beds, wardrobes, nightstands
  and dining chairs are carved period pieces. A modern bedroom cannot be furnished from
  CC0 sources reachable here.
- **No tree could be fetched.** Poly Haven's are film assets. The stylised Quaternius
  sets are the right kind and could not be downloaded from this machine.
- **Stylised or realistic is a decision, not a detail.** Poly Haven is photoreal;
  KayKit and Quaternius are flat-shaded and chunky. The ruled references
  (`ref-modern-duplex-street`) are realistic, so the shortlist leans to Poly Haven, but
  photoreal props beside a stylised raccoon need one material pass to pull them
  together. The main coordinator should rule on this before anything is integrated.
- **Text on models.** Several good models carry English words or maker's marks (the
  wet-floor sign, the manhole cover, the utility box, the wall clock). Each is flagged;
  none may be used until repainted.

## 5. The replacement map

Each placeholder in the game, what replaces it, and where that stands. "Approved, on
conditions" is the main coordinator's ruling of 14 December: every Poly Haven and
ambientCG base goes through the ROOMATE material pass and Lane 23's intake first.
Nothing below is in the game yet.

| Placeholder today                                   | Where                                 | Replacement                                                                                                                                                               | Status                                                                                   |
| --------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Flat-colour road                                    | `StreetScene.tsx`, `DistrictView.tsx` | `ph-mat-clean-asphalt`, `ph-mat-worn-asphalt`, `acg-asphalt033`, `acg-road012a`, `ph-mat-asphalt-pit-lane`                                                                | Approved for Lane 21, on conditions                                                      |
| Flat-colour pavement                                | same                                  | `ph-mat-concrete-pavement`, `ph-mat-concrete-pavement-02`, `ph-mat-pavement-03`, `ph-mat-hexagonal-concrete-paving`, `ph-mat-granite-tile`, `acg-pavingstones128/150/152` | Approved for Lane 21, on conditions                                                      |
| No drains or covers                                 | roads                                 | `acg-grate001`                                                                                                                                                            | Approved for Lane 21. The manhole cover model has English text: build a pictogram cover  |
| Gradient sky, no image light                        | `scene/lighting/`                     | `ph-hdri-wide-street-01` (day), `-the-sky-is-on-fire` (dusk), `-rooftop-night`, plus overcast, wet night, clear day and suburban night in batch 11                        | First three approved, on conditions; batch 11 shortlisted                                |
| Flat-colour walls                                   | `building/block.ts`                   | `ph-mat-painted-plaster-wall`, `ph-mat-synthetic-wood`, `acg-planks040`, `acg-facade021a` (lit windows)                                                                   | Approved, on conditions                                                                  |
| Toy-block buildings                                 | `building/block.ts`                   | None free. Lane 10's kit, with the surfaces above                                                                                                                         | Build                                                                                    |
| Box cars                                            | `world/transit/`                      | Lane 30's programme. No free no-account car, superbike or scooter clears the bar                                                                                          | With Lane 30; waits on the founder's account answer                                      |
| Flat floors in homes                                | Flat 3B, interior kit                 | `ph-mat-laminate-floor-02`, `ph-mat-marble-01`, `ph-mat-concrete-floor-worn-001`                                                                                          | Approved, on conditions                                                                  |
| Primitive armchair                                  | `props/kinds/living.ts`, `lounge.ts`  | `ph-modern-arm-chair-01`, `ph-mid-century-lounge-chair`                                                                                                                   | Approved, on conditions                                                                  |
| Box coffee and side tables                          | `living.ts`                           | `ph-modern-coffee-table-01` (Lane 34's entry), `ph-coffee-table-round-01`, `ph-side-table-01`; `ph-modern-coffee-table-02`                                                | First three approved, on conditions; the last shortlisted                                |
| Wood TV unit, box shelves                           | `living.ts`, `rooms.ts`               | `ph-modern-wooden-cabinet`, `ph-steel-frame-shelves-01`; `-03`, `ph-drawer-cabinet`, `ph-wooden-display-shelves-01`                                                       | First two approved, on conditions; the rest shortlisted                                  |
| Floor lamp only, no ceiling light                   | Flat 3B                               | `ph-modern-ceiling-lamp-01`, `ph-ceiling-fan`, `ph-desk-lamp-arm-01` (cut to 5,799)                                                                                       | Approved, on conditions                                                                  |
| Primitive potted plants                             | Flat 3B, lobbies                      | `ph-potted-plant-04` (Lane 34's entry); `ph-potted-plant-02` at 7,600                                                                                                     | First approved; second accepted in principle under 8,000                                 |
| Box sofa, bed, wardrobe, kitchen, bathroom          | `living.ts`, `rooms.ts`, `kitchen.ts` | None free without an account                                                                                                                                              | Build: `docs/design/briefs/interior-kit.md`                                              |
| Primitive cooker                                    | `kitchen.ts`                          | `ph-electric-stove`                                                                                                                                                       | Shortlisted                                                                              |
| Bare surfaces in homes                              | every room                            | Batch 9 set dressing: vases, clock, frame, croissant, apple, pot, duck, ukulele, watering can, broom                                                                      | Shortlisted                                                                              |
| Box cafe tables and chairs                          | `props/kinds/cafe.ts`                 | `ph-outdoor-table-chair-set-01`                                                                                                                                           | Approved, on conditions                                                                  |
| Flat shop sign panels                               | shopfronts                            | `ph-standing-chalkboard-01` (blank; the game draws the menu)                                                                                                              | Approved, on conditions                                                                  |
| Park tables                                         | `props/kinds/park.ts`                 | `ph-wooden-picnic-table`                                                                                                                                                  | Approved, on conditions                                                                  |
| Box benches                                         | `park.ts`, street                     | `ph-modular-street-seating`                                                                                                                                               | Approved, on conditions                                                                  |
| Primitive lamp posts                                | street                                | `ph-street-lamp-01` and `-02` cut to about 1,250 (heritage quarters only); the modern lamp is a build                                                                     | Approved for Lane 21, decimated; modern lamp in `docs/design/briefs/street-furniture.md` |
| No bins, bollards or bus shelter                    | street                                | None free                                                                                                                                                                 | Build: `street-furniture.md`                                                             |
| Blank roofs and balconies                           | buildings                             | `ph-exterior-aircon-unit` (the clean unit)                                                                                                                                | Approved, on conditions                                                                  |
| Ball-on-a-stick trees                               | `DistrictView.tsx`                    | None free at game weight                                                                                                                                                  | Build with EZ-Tree: `docs/design/briefs/rail.md` section 5                               |
| No mall planting                                    | Lane 20                               | `ph-calathea-orbifolia-01`, `ph-fern-02`, `ph-pachira-aquatica-01` (11,649); `ph-anthurium-botany-01` at 7,699                                                            | First three approved, on conditions; the last accepted in principle                      |
| No wet-floor sign                                   | Lane 20                               | `ph-wetfloorsign-01`, repainted to the pictogram alone                                                                                                                    | Approved, on that condition                                                              |
| No mall signs, counter, queue posts, food-court set | Lane 20                               | None free                                                                                                                                                                 | Build: `docs/design/briefs/mall.md`                                                      |
| No platform surfaces                                | Lane 14                               | `ph-mat-concrete-tiles-02`, `ph-mat-terrazzo-tiles`, `acg-terrazzo013`, `acg-terrazzo018`                                                                                 | Shortlisted                                                                              |
| No train, ticket machine or station bench           | Lane 14                               | None free                                                                                                                                                                 | Build: `docs/design/briefs/rail.md`                                                      |

## 6. The decimation trial

Asked by the main coordinator: can the heavy plants be used at all? Sheets:
`docs/screens/lane33-assets/decimation-trial.webp` (even cuts),
`decimation-under-8k.webp` (a budget per mesh, with close crops), and one sheet per
candidate in `docs/screens/lane33-assets/lod/`.

| Candidate                               | As downloaded | Result | Verdict                                                                                                                                                                                                |
| --------------------------------------- | ------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ph-potted-plant-02`                    | 69,806        | 7,600  | Passes. 54,000 of its triangles were soil; the leaves were already alpha cards and keep 5,600                                                                                                          |
| `ph-anthurium-botany-01` (seven plants) | 67,152        | 7,699  | Passes. About 1,100 to 1,500 a plant                                                                                                                                                                   |
| `ph-pachira-aquatica-01` (four plants)  | 76,914        | 11,649 | Passes at about 2,900 a plant                                                                                                                                                                          |
| `ph-potted-plant-01`                    | 176,226       | 7,878  | Fails close up: its hundreds of small leaves turn to shards. It holds at 19,863. Under 8,000 it needs its leaf clusters re-authored as cards by hand, which this machine cannot do (no modelling tool) |
| `ph-street-lamp-01`                     | 30,610        | 2,543  | Passes: silhouette and lantern intact                                                                                                                                                                  |
| `ph-street-lamp-02`                     | 20,338        | 2,533  | Passes                                                                                                                                                                                                 |

What it taught: in these scans the weight is rarely where it looks. Soil, pots and
stems carried most of it. A budget per mesh (`simplify-trial.ts --per-mesh`) keeps the
leaves and takes the triangles from everything else.

## 7. The tools

| Script                                                                                      | What it does                                                                            |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `tools/assets/fetch-polyhaven.ts`                                                           | Downloads one Poly Haven model through the API and checks every md5                     |
| `tools/assets/pack-candidate.ts`                                                            | Packs a glTF as a preview GLB (1K WebP textures) and writes facts counted from the file |
| `tools/assets/pack-polyhaven-material.ts`, `pack-ambientcg-material.ts`, `material-ball.ts` | Pack a tiling surface as a review ball on a slab at real tiling                         |
| `tools/assets/fbx-to-glb.ts`                                                                | Converts an FBX-only pack with three.js in headless Chromium; no new dependency         |
| `tools/assets/simplify-trial.ts`                                                            | The decimation trial, evenly or with a budget per mesh                                  |
| `tools/assets/close-crop.ts`                                                                | Adds the close crop to previews made by `pnpm assets:preview --size 1600`               |

Previews are made by Lane 34's `pnpm assets:preview`; Lane 33's own renderer is gone.
Packed files are no longer committed: each `facts.json` carries the source download
URLs and the command that rebuilds the file.

The build briefs for what no free source covers are in `docs/design/briefs/`.
