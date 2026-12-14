# The Asset Gallery's data

Everything the Asset Gallery shows lives in this folder. Nothing here ships to
players: the game is built from `apps/client/public/`, and a third-party file
only gets there through `pnpm assets:intake`, which refuses anything that is
not approved.

| Path               | What it is                                                                | Who writes it                  |
| ------------------ | ------------------------------------------------------------------------- | ------------------------------ |
| `register.json`    | One record per candidate: source, licence, facts, status, decision record | The tools only. Never by hand. |
| `inbox/*.json`     | Batches of new candidates, waiting to be folded in                        | Research lanes (33, 30)        |
| `candidates/<id>/` | The downloaded file, its licence note and `preview/` images, for review   | The lane that sourced it       |

## The rule

**Only the main coordinator approves.** A lane may set Discovered, Awaiting
inspection, Under review, Shortlisted, Rejected and Needs improvement. Approved,
Assigned, Integrated and Tested and verified need a decision record whose
`approvedBy` is `main-coordinator`. `tools/guards/asset-register.test.ts` checks
that on every test run, so an approval written into the JSON by hand fails the
build.

## Adding candidates (research lanes)

Write a batch to `inbox/<lane>-batch-NN.json`, then run `pnpm assets:ingest`.
Lane 30 may instead write `docs/design/vehicle-shortlist.json`; it is read too.

```json
{
  "lane": "lane-33",
  "assets": [
    {
      "id": "wooden-park-bench",
      "name": "Wooden park bench",
      "category": "Streets and infrastructure",
      "subcategory": "Street furniture",
      "source": {
        "site": "Poly Haven",
        "url": "https://polyhaven.com/a/the_asset_page",
        "creator": "The author named on the page",
        "needsAccount": false,
        "paid": false,
        "price": null
      },
      "licence": {
        "name": "CC0 1.0",
        "url": "https://polyhaven.com/license",
        "commercialUse": true,
        "modification": true,
        "redistribution": true,
        "attribution": null
      },
      "technical": {
        "formats": ["gltf", "blend", "fbx"],
        "triangles": 5120,
        "vertices": 2890,
        "materials": 1,
        "textures": "one PBR set, 1K to 8K",
        "textureFiles": [],
        "scale": "real-world metres",
        "sizeMetres": [1.8, 0.85, 0.6],
        "rigged": false,
        "animated": false,
        "animations": [],
        "downloadBytes": 2400000
      },
      "intendedUse": "Seating in the park and along residential streets",
      "replaces": "The box bench in apps/client/src/world/…",
      "qualityNotes": "Clean silhouette; wood grain reads at street distance.",
      "previews": ["assets/gallery/candidates/wooden-park-bench/preview/three-quarter.webp"],
      "candidateFile": "assets/gallery/candidates/wooden-park-bench/wooden-park-bench.glb",
      "status": "shortlisted",
      "note": "Best of four benches compared; see qualityNotes."
    }
  ]
}
```

Field by field:

- **`id`**: lower-case words joined by hyphens, unique in the register. It is
  the folder name under `candidates/` and the identifier an implementation lane
  is handed.
- **`category`, `subcategory`**: the tree in §3 of the founder's gallery
  document (`CATEGORY_TREE` in `packages/shared/src/assetRegister.ts`). Case
  does not matter. A new name is allowed and the gallery grows a branch for it.
- **`source.url`**: the asset's own page, the one the licence was read on. One
  page, one candidate: a second candidate for a registered page is refused.
- **`source.needsAccount`, `paid`, `price`**: nothing paid is bought and no
  account is opened. These candidates are still worth recording: the gallery
  filters on them and the list goes to the founder. `price` is text with its
  currency, and `null` when free.
- **`licence`**: the licence's real name (never "free"), where its text can be
  read, and three answers read on the page: commercial use, modification, and
  `redistribution`, which here means serving the file to a player's browser.
  `attribution` is the exact credit line, or `null`.
- **`technical`**: use `null` for a number nobody has measured yet.
  `pnpm assets:preview` measures triangles, vertices, materials, texture files,
  size and animations from the real file. `textures` and `scale` are in words.
- **`replaces`**: the placeholder it would replace, as a path or a description,
  or `null`.
- **`previews`, `candidateFile`**: paths from the repository root, under
  `assets/gallery/`, and the files must exist. `candidateFile` is `null` when
  the file was not downloaded (paid, needs an account, or too large to commit).
- **`status`** (optional, default `discovered`), **`note`** (optional, goes
  into the history line), **`licenceVerifiedBy`** (optional, default the lane).

The ingest is idempotent. A candidate already in the register is left exactly
as it is, so its status and decision record are safe. To push corrected facts
for one, run `pnpm assets:ingest --refresh <id>`; the status still does not
move.

## The register record

A register entry is the candidate above, without `note`, plus:

```json
{
  "status": "approved",
  "decision": {
    "by": "main-coordinator",
    "on": "2026-12-15",
    "why": "Looked at four angles; CC0 read on the page; right scale for the park.",
    "licenceVerifiedBy": "main-coordinator",
    "approvedBy": "main-coordinator",
    "approvedOn": "2026-12-15",
    "assignedLane": null,
    "integrationStatus": "not-started"
  },
  "history": [
    {
      "status": "shortlisted",
      "by": "lane-33",
      "on": "2026-12-14",
      "why": "Best of four benches."
    },
    { "status": "approved", "by": "main-coordinator", "on": "2026-12-15", "why": "…" }
  ],
  "addedBy": "lane-33",
  "addedOn": "2026-12-14"
}
```

`integrationStatus` is `not-started`, `in-progress`, `integrated` or `verified`.

`decision.verdict` and `decision.conditions` record a **conditional approval**: the main
coordinator wants the candidate, on conditions. It is not an approval. The status stays
`shortlisted`, `assignedLane` names the lane it is meant for, and the intake refuses it until
the conditions are met and the coordinator runs the real approval:

```bash
pnpm assets:status <id> shortlisted --by main-coordinator --lane lane-30 \
  --why "<the decision, in the coordinator's words>" --conditions "<what must happen first>"
```

`productionFiles` lists what the intake wrote under `apps/client/public/assets/`. It is empty
until the intake has run, and the guard fails if an unapproved candidate has any.

## The commands

```bash
pnpm assets:ingest                    # fold inbox/*.json into the register
pnpm assets:ingest --check            # report only
pnpm assets:preview <file-or-folder>  # four views and measured facts for each .glb / .gltf
pnpm assets:status <id> <status> --by <who> --why "<reason>" [--lane <lane>] [--licence-by <who>]
pnpm assets:intake <id>               # approved assets only: validate, optimise, log, write to production
```

The gallery page itself is a developer tool: `pnpm --filter @roomate/client dev`
and open `/assets.html`. It is not part of the production build.

## Candidate folders

`candidates/<id>/` holds the candidate file, a `LICENCE.md` note (the licence
name, the page it was read on, the date, who read it) and `preview/`. Only CC0
files, or files whose licence allows it, are downloaded here, for review only.
Keep the repository lean: no file over 25 MB; say so in `qualityNotes` and leave
`candidateFile` as `null` when a file is too large to commit.

## The intake, and the contract with Lane 23

`pnpm assets:intake <id>` is three steps. The gate: it refuses unless the candidate is
Approved or Assigned with the main coordinator's approval on record, the licence allows
commercial use, modification and serving to a browser, and the candidate file is in the
repository. The hand-over: it runs Lane 23's intake script, which owns validation,
simplification, LODs, KTX2 and meshopt. The bookkeeping: a row per written file in
`ASSETS.csv`, the credit in `CREDITS.md`, and `productionFiles` on the register entry.

What the wrapper asks of Lane 23's script:

```bash
tsx <script> --in <candidate.glb> --out-dir apps/client/public/assets/<folder> --id <id> --json
```

- exit code 0 only when every check and budget passed and the files are written;
- the last line of stdout is one JSON object:
  `{ "files": [{ "file": "<repository path>", "notes": "<triangles, bytes, LOD, texture format>" }] }`;
- every reported file is under `apps/client/public/assets/`;
- it writes nothing to `ASSETS.csv`, `CREDITS.md` or the register: the wrapper does, so the
  approval is recorded in one place.

The script is looked for at the paths in `INTAKE_SCRIPTS` in `tools/assets/intake.ts`, or at
`ROOMATE_INTAKE_SCRIPT`.
