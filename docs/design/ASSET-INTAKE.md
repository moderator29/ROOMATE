# The asset intake

Owner: Lane 23. Users: every lane that imports a model (2, 10, 11, 12, 17, 19, 21, 22, 26, 28) and Lane 34's Asset Gallery. This page is the contract: the command line, what is
written and where, the log columns, the licence check and the budgets. If you change it,
change this page in the same commit.

Code: `tools/perf/intake/`. Budgets: `packages/content/src/perf/assetBudgets.ts` (and
`vehicleBudgets.ts` for vehicles). Tests: `tools/perf/intake/intake.test.ts`.

## Commands

```bash
# Bring a model in: simplify, levels of detail, KTX2, meshopt, log.
pnpm asset:intake <source.glb|source.gltf> \
  --kind <kind> --name <id> --out <folder in the repo> \
  --licence <SPDX id> --source-url <exact download page> --author <name> \
  [--title <display title>] [--credit <credit line>] \
  [--hero] [--no-ktx2] [--dry-run] [--no-log]

# Measure a model already on disk against its budget. Changes nothing.
pnpm asset:check <file.glb> --kind <kind> [--level hero|lod0|lod1|lod2]
```

Run either through `tools/dev/heavy.sh` on the shared machines. A 10,000-triangle
character with ten clips takes about 12 seconds.

### `asset:intake` options

| Option         | Required          | Meaning                                                                                                                                                          |
| -------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<source>`     | yes               | The downloaded or exported model, `.glb` or `.gltf`. Keep downloads outside the repository (CLAUDE.md: downloaded files are untrusted; one folder per download). |
| `--kind`       | yes               | One of the kinds below. Picks the budget.                                                                                                                        |
| `--name`       | yes               | The file stem: lower-case letters, digits and hyphens, for example `street-lamp-tall`.                                                                           |
| `--out`        | yes               | The folder to write into, inside the repository, for example `apps/client/public/assets/props`.                                                                  |
| `--licence`    | yes               | `CC0-1.0`, `CC-BY-4.0`, `CC-BY-3.0` or `ROOMATE-owned`. Anything else is refused.                                                                                |
| `--source-url` | yes               | The exact page the licence was read on. `https://` for third-party models; a repository path is accepted only with `ROOMATE-owned`.                              |
| `--author`     | yes               | The author as the source page names them.                                                                                                                        |
| `--credit`     | for CC-BY         | The credit line, written into `CREDITS.md` under "Models".                                                                                                       |
| `--title`      | no                | Display title for the credit; defaults to `--name`.                                                                                                              |
| `--hero`       | no, vehicles only | Also write the hero level (showroom and the player's own vehicle).                                                                                               |
| `--no-ktx2`    | no                | WebP textures instead of KTX2. Only for a tool that cannot read KTX2; the game always gets KTX2.                                                                 |
| `--dry-run`    | no                | Do everything in memory and print the result; write nothing.                                                                                                     |
| `--no-log`     | no                | Write the files but not `ASSETS.csv` or `CREDITS.md`. For a scratch run you will delete; never for a file that ships.                                            |

Exit code 0 when everything was written. Exit 1, with nothing written, when the licence is
refused, an option is wrong, a level cannot meet its budget, or the set is over its download
budget.

## What it does, in order

1. **Licence check** (below). Refused means nothing else runs.
2. **Clean**: `dedup`, `prune`, `weld`.
3. For each level (`hero` with `--hero`, then `lod0`, `lod1`, `lod2`):
   1. **Simplify** to the level's triangle budget with the meshopt simplifier. It tries the
      smallest error tolerance first and loosens it until the budget is met, so a model is
      never cut harder than needed. A model already under budget is left as it is. If even
      the loosest tolerance cannot reach the budget, the run fails: model a lighter source.
   2. **Merge**: `join` with named nodes kept apart, so a vehicle's wheels and doors still
      move if their nodes are named. At `lod2` everything is flattened and joined, and a
      static model's plain-colour materials are folded into one palette texture (one
      material, one draw call).
   3. **Textures**: resized to fit the level's size, then encoded to **KTX2 (Basis
      Universal)** with mipmaps. Colour maps (base colour, emissive) use ETC1S in sRGB.
      Normal maps use UASTC, linear, with Zstandard. Data maps (metal-roughness, occlusion)
      use ETC1S, linear.
   4. **Geometry**: meshopt compression (`EXT_meshopt_compression`, level medium).
4. **Judge** each level against its budget, and the set against its download budget.
5. **Write** the files, the report, the log rows and, for CC-BY, the credit.

Skinned models keep their skin and their clips at every level. Each level carries its own
copy of the clips, which is why a character's download budget is 2 MB.

## What it writes

In `--out`:

| File                 | What                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `<name>.hero.glb`    | Hero level, vehicles with `--hero` only                                                                                              |
| `<name>.glb`         | LOD0, the default the game loads                                                                                                     |
| `<name>.lod1.glb`    | LOD1                                                                                                                                 |
| `<name>.lod2.glb`    | LOD2                                                                                                                                 |
| `<name>.intake.json` | The report: provenance, source triangles, each level's triangles, materials, texture size, bytes and verdict, the total and the date |

The `.intake.json` shape (`IntakeReport` in `tools/perf/intake/intake.ts`):

```json
{
  "name": "street-lamp-tall",
  "kind": "prop-small",
  "source": "../downloads/lamp/lamp.glb",
  "provenance": {
    "licence": "CC0-1.0",
    "sourceUrl": "https://…",
    "author": "…",
    "title": "…",
    "credit": null
  },
  "sourceTriangles": 30610,
  "levels": [
    {
      "level": "lod0",
      "file": "apps/client/public/assets/props/street-lamp-tall.glb",
      "measured": {
        "triangles": 1180,
        "materials": 2,
        "meshes": 1,
        "textures": 2,
        "textureSize": 512,
        "skinned": false,
        "animations": 0
      },
      "budget": { "triangles": 1200, "textureSize": 512 },
      "bytes": 81234,
      "pass": true,
      "problem": null
    }
  ],
  "totalBytes": 160000,
  "downloadBudget": 250000,
  "pass": true,
  "date": "2026-12-14"
}
```

`asset:check` prints one JSON line: `file, kind, level, pass, problem, triangles,
budgetTriangles, materials, textures, textureSize, budgetTextureSize, skinned, animations,
bytes`. A gallery can call it for every file it shows.

## The licence check

- **Accepted:** `CC0-1.0`, `CC-BY-4.0`, `CC-BY-3.0`, `ROOMATE-owned` (our own modelling, or a
  paid generation we own outright, such as the Meshy characters). The list is
  `INTAKE_LICENCES` in `assetBudgets.ts`; adding to it is a dated line in
  `docs/DECISIONS.md`.
- **Refused:** no licence; any other licence (NC, ND, SA, "free for personal use", a
  marketplace's standard licence until the founder rules on it); a third-party model without
  its `https` download page; CC-BY without `--credit`.
- The tool cannot read a web page for you. Read the licence on the exact page you
  downloaded from, at the time you download, and pass that page as `--source-url`
  (CLAUDE.md §12, `docs/design/SOUND.md` §13). A pack's licence does not cover a file
  re-uploaded elsewhere.
- Paid models are never bought or imported by a lane. They go to the founder as a
  shortlist and wait for his word.

## `ASSETS.csv` and `CREDITS.md`

One row per written file, with the same columns as every other row and as Lane 16's sound
intake:

| Column    | Value                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| `file`    | Repository path of the written file                                                            |
| `source`  | `--source-url`                                                                                 |
| `licence` | `--licence`                                                                                    |
| `author`  | `--author`                                                                                     |
| `tool`    | `tools/perf/intake (gltf-transform: dedup, weld, meshopt simplify, join; KTX2 Basis; meshopt)` |
| `date`    | The day of the run, `YYYY-MM-DD`                                                               |
| `notes`   | Level, name, kind, source file name, triangles, materials, texture size and format, MB         |

A file already in the log has its row replaced (a re-intake rewrote it); every other row is
left alone. A CC-BY model adds one line under `## Models` in `CREDITS.md`, once per source
page.

## Budgets by kind (mid tier)

From `packages/content/src/perf/assetBudgets.ts`. Triangles and the largest texture side,
per level; materials at LOD0; the whole set's download.

| Kind                 | Examples                                         | LOD0         | LOD1        | LOD2       | Materials | Download |
| -------------------- | ------------------------------------------------ | ------------ | ----------- | ---------- | --------: | -------: |
| `character`          | raccoon, keeper, crowd body (skinned)            | 12,000, 1024 | 5,000, 512  | 2,500, 512 |         1 |   2.0 MB |
| `prop-small`         | lamp, bollard, bin, hydrant, planter, bench      | 1,200, 512   | 500, 256    | 120, 128   |         2 |  0.25 MB |
| `prop`               | bus shelter, kiosk, stall, cash machine          | 2,000, 1024  | 800, 512    | 200, 256   |         3 |   0.5 MB |
| `furniture`          | sofa, bed, counter, hospital bed, appliance      | 5,000, 1024  | 2,000, 512  | 500, 256   |         3 |   0.8 MB |
| `tree`               | street tree, park tree, hedge, palm              | 8,000, 1024  | 2,500, 512  | 600, 256   |         2 |   0.9 MB |
| `building`           | facade bay, shopfront, roof unit, small building | 20,000, 2048 | 6,000, 1024 | 1,200, 512 |         4 |   2.0 MB |
| `vehicle-car`        | hatchback to supercar, taxi                      | 10,000, 1024 | 3,000, 512  | 600, 256   |         4 |   3.0 MB |
| `vehicle-large`      | pickup, van, bus, fire engine                    | 14,000, 1024 | 3,500, 512  | 800, 256   |         4 |   3.5 MB |
| `vehicle-motorcycle` | superbike to commuter                            | 8,000, 1024  | 2,000, 512  | 400, 256   |         3 |   2.5 MB |
| `vehicle-scooter`    | maxi, retro, electric, everyday                  | 6,000, 1024  | 1,500, 512  | 300, 256   |         3 |   1.8 MB |
| `vehicle-bicycle`    | city, road, cruiser, e-bike                      | 5,000, 1024  | 1,200, 512  | 250, 256   |         2 |   1.2 MB |

Vehicle hero levels: car 50,000 at 2048, large 60,000 at 2048, motorcycle 40,000 at 2048,
scooter 25,000 at 2048, bicycle 20,000 at 1024. Tiers, distance bands, traffic and the
showroom: `docs/perf/BUDGETS.md` "Vehicles".

## Loading it in the game

The client loads intake output with `useAssetGLTF(url)` from
`apps/client/src/perf/gltfLoaders.ts`, or with drei's `useGLTF(url, false, true,
useKtx2())`. Meshopt is decoded by drei; KTX2 goes through one `KTX2Loader` per renderer,
with the Basis transcoder served from `/basis/` (copied from three; a unit test keeps the
copy equal to the installed release). Proof: `docs/screens/perf/intake-ktx2-lods-844x390.jpg`
shows LOD0, LOD1 and LOD2 of the Boss after an intake, loaded by three with compressed
textures (Chromium, software GL).

## Not done yet

- Impostor cards for far trees, crowds and vehicles are written by the LOD and stand-in work
  (Lane 23, item 5), not by this command.
- Levels share no clip file yet: each skinned level carries its own animations.
- The HDRI path (KTX2 cube maps for environment light) is not in this command.
