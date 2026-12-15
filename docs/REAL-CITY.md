# REAL CITY: the realism standard (15 December 2026)

> **Superseded on 15 December 2026, 11:55, by the founder: `docs/ART-DIRECTION.md`.** The target is polished stylised realism at his life-sim benchmark, not photoreal or gritty. The asset rules here (licences, refining, logging, budgets) still apply.

The founder's ruling, in the main chat on 15 December: every area and every
screen goes from cartoon to a real, modern, clean, next-generation 3D city.
Only the raccoon characters keep their style. This file is the standard
every lane builds to. It sits under `CLAUDE.md` §0 and replaces the old
`docs/GRAPHICS.md` §0.

His words are in:

- `docs/refs/chat-prompts/2026-12-15-real-not-cartoon.md`
- `docs/refs/chat-prompts/2026-12-15-level-question.md`

## The references (match these, 90% and beyond)

The references are in `docs/refs/benchmark/2026-12-15-level-question/`:

| File                               | What it sets                                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `ref-tower-boulevard.png`          | Tall residential towers, a boulevard with trees, a cycle lane, real asphalt, blue daylight                |
| `ref-glass-towers-plaza.png`       | Glass skyscrapers reflecting the sky, a busy plaza, crowds, buses, warm shopfronts at street level        |
| `ref-open-world-street-a.png`      | Density: billboards, LED screens, palms, bollards, wet stone, skyline haze (technique only, copy nothing) |
| `ref-open-world-street-b.png`      | The same street, the other direction                                                                      |
| `ref-modern-house-lane.png`        | Modern houses: cladding, dark brick plinths, hedges, a clean lane                                         |
| `ref-twin-villa-pools.png`         | Luxury villas, timber screens, pools, palms                                                               |
| `ref-apartment-living-kitchen.png` | The flat: dark wood floor, grey walls, sunlight through windows, curtains, a real kitchen                 |

The Times Square level references stay live: `docs/refs/benchmark/2026-12-15-times-square-level/`.

## What "real" means here

1. **Real assets, not code boxes.**
   - Buildings, furniture, vehicles and street furniture are real modelled
     or photo-scanned assets: Sketchfab (see below), Poly Haven, ambientCG.
   - Procedural geometry is allowed only where it reads as real: a curtain
     wall with mullions and reflective glass, kerbs with bevels, a road with
     wear.
   - A plain box with a flat colour is a fail.
2. **Real surfaces.** Every surface a player can see carries a PBR material
   (albedo, normal, roughness, and AO where it matters) at real-world
   scale. No flat colours on anything larger than a hand.
3. **Real light.**
   - Neutral, true daylight. Not the warm sepia grade, and not the saturated
     toy palette.
   - Glass and wet ground reflect: an environment map at least, planar or
     screen-space reflections where we can afford them.
   - Soft contact shadows and ambient occlusion everywhere.
   - Haze with distance.
   - At night, windows glow, LED screens are emissive, streetlights pool.
4. **Real proportions.** Doors are 2.1 m and floors 3–3.5 m. Towers run
   from 20 to 60 floors. Roads are 3.5 m a lane. Raccoons stay at their
   approved size; the world is not shrunk to them.
5. **Real density.** The street is full:
   - people, traffic and buses;
   - trees, planters and bollards;
   - benches, bins and signs;
   - lamp posts, traffic lights and street-level shops with interiors behind
     the glass.
     The skyline goes to the horizon.
6. **Interface: clean, modern, premium.**
   - Dark translucent glass panels and thin, clean type.
   - Lucide icons only.
   - Gold stays for the one important action.
   - No chunky toy type, no cartoon panels, no bubbly shapes.
   - It must look like a current console game's interface, not a mobile
     cartoon game.

## Asset rules (binding)

- **Sketchfab:**
  - The API key is injected by the network proxy for `api.sketchfab.com`.
    No variable holds it; never print or store it.
  - Search with `downloadable=true`.
  - Accept **CC0 (`cc0`) and CC-BY (`by`) only**. Refuse NC, ND, SA (unless
    a dated DECISIONS line clears SA), Editorial and anything paid.
  - Read the licence on the model's own API record before downloading, and
    record its uid, author, licence and URL.
- **What may never come in:**
  - anything with a real brand, logo, number plate or landmark;
  - anything ripped from another game or film (many Sketchfab uploads are
    rips; when unsure, skip it).
  - `packages/world/src/neutrality.test.ts` and
    `tools/guards/naming.test.ts` must stay green.
- **Logging:**
  - every asset gets a line in `ASSETS.csv`;
  - every CC-BY asset gets a credit in `CREDITS.md`;
  - every asset goes in the register at `assets/gallery/register.json`, as
    `discovered`; only the main coordinator approves.
- **Optimising:** run every model through glTF-Transform (meshopt,
  KTX2/webp textures, max 2048 px, usually 1024). Phone budgets:
  - a hero building under 60k triangles with LODs;
  - a street prop under 5k;
  - instancing for anything repeated.
- **First load stays under 8 MB.** The city streams in after the first
  screen.
- **Meshy:** no spending without the coordinator (98 credits left).

## The proof rule

Before any work spreads:

1. One avenue block with a Times Square-style corner is built to this
   standard.
2. Shots are taken at the four playing sizes.
3. The shots are set beside the references.
4. The founder approves.

The other lanes build their own areas to the same standard in parallel. The
founder's first approval sets the look they all converge on.

## The pass test

Put the shot beside its reference. If a stranger would say "cartoon", "toy",
"dollhouse" or "a different game's look", it fails and goes back.
