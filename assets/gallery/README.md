# The Asset Gallery's data

Everything the Asset Gallery shows lives in this folder. Nothing here ships to
players: the game is built from `apps/client/public/`, and a third-party file
only gets there through `pnpm assets:intake`, which refuses anything that is
not approved.

| Path               | What it is                                                                                | Who writes it                  |
| ------------------ | ----------------------------------------------------------------------------------------- | ------------------------------ |
| `register.json`    | One record per candidate: source, licence, facts, status, decision record                 | The tools only. Never by hand. |
| `inbox/*.json`     | Batches of new candidates, waiting to be folded in                                        | Research lanes (33, 30)        |
| `candidates/<id>/` | Licence note, `facts.json` and preview pictures in git; the model itself is a local cache | The lane that sourced it       |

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
pnpm assets:preview <file> --thumbs <folder>   # also game thumbnails: <stem>.webp and <stem>-side.webp, 512 px, transparent
pnpm assets:fetch <id> | --missing | --all     # refill the local cache of candidate files
pnpm assets:diet                      # every candidate picture to an 800 px .webp, paths rewritten
pnpm assets:founder-list              # rewrite docs/design/ASSET-FOUNDER-LIST.md
pnpm assets:status <id> note --by <who> --why "<remark>"   # a remark that does not move the status
pnpm assets:status <id> <status> --by <who> --why "<reason>" [--lane <lane>] [--licence-by <who>]
pnpm assets:intake <id> --kind <kind> # approved assets only: the gate in front of Lane 23's asset:intake
```

The gallery page itself is a developer tool: `pnpm --filter @roomate/client dev`
and open `/assets.html`. It is not part of the production build.

## Candidate folders, and the cache

`candidates/<id>/` holds, in git:

- `LICENCE.md`: the licence name, the page it was read on, the date, who read it;
- `facts.json`: what was measured from the file (`pack-candidate.ts` writes it);
- the preview pictures.

The model itself (`<id>.glb`) is **not in git**. Models, archives and HDR files under
`candidates/` are gitignored: they are a local cache, and

```bash
pnpm assets:fetch <id>        # one candidate
pnpm assets:fetch --missing   # everything not yet on this machine
pnpm assets:fetch --all       # fetch everything again
```

puts them back from the source page the register records. Only Poly Haven's public API and
public GitHub repositories are fetched. A candidate that is paid or needs an account is
refused: nothing is bought and no account is used. In the gallery, a candidate whose file is
not in the cache shows its pictures and the fetch command where the 3D viewer would be.

`candidateFile` in a batch therefore names where the file will be, and the ingest and the
guard check that `LICENCE.md` and `facts.json` are beside it, not that the model is.
`candidateFile` is `null` when the source cannot be fetched this way (paid, account-only).
The guard fails if a model or archive is committed under `assets/gallery/`, or if the folder
passes 15 MB in git.

## The preview policy

How many pictures a candidate keeps in git depends on how far it has come:

| Status                     | Pictures                                  | Size                          |
| -------------------------- | ----------------------------------------- | ----------------------------- |
| Discovered                 | one three-quarter view                    | 480 px `.webp`, 15 kB         |
| Shortlisted, or decided on | up to five: four studio views and `close` | 800 px `.webp`, 90 kB the set |

`pnpm assets:preview` writes the five (front, side, three-quarter, top, close) already inside
the 90 kB. `pnpm assets:diet` brings everything else inside the policy: it keeps the pictures
the policy allows, re-encodes only what is over it, deletes other pictures in the candidate's
folder and rewrites the paths in the register and the batches. Run it after an ingest and
before a commit; the guard names any candidate that breaks the policy. When a Discovered
candidate is shortlisted, render its five again with `pnpm assets:preview <file> --register`
(or capture them again for a candidate with no file).

## The intake

The intake itself is Lane 23's: `pnpm asset:intake`, described in
`docs/design/ASSET-INTAKE.md`. It simplifies, writes the levels of detail, encodes KTX2 and
meshopt, judges the budgets and writes `ASSETS.csv` and `CREDITS.md`.

`pnpm assets:intake <id> --kind <kind> [--out <folder>] [--hero] [--dry-run]` is the
gallery's door in front of it:

1. **The gate.** Refused unless the candidate is Approved or Assigned with the main
   coordinator's approval on record, the licence allows commercial use, modification and
   serving to a browser, and the file is in the local cache. A conditional approval is
   refused by name.
2. **The hand-over.** Lane 23's script is run with the licence, source page, author, title
   and credit line taken from the register.
3. **The register.** The files named in the script's `<id>.intake.json` are recorded as the
   entry's `productionFiles`. The status does not move: the implementation lane sets
   `integrated` when the asset is in the game.
