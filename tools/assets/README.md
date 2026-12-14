# Asset pipeline

## Third-party assets: the gallery tools

Candidates from asset libraries go through the Asset Gallery before anything reaches the
game. The data, the rules and every command are described in `assets/gallery/README.md`.

| File                               | Job                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `ingest.ts`, `fold.ts`             | Fold `assets/gallery/inbox/*.json` into the register                            |
| `status.ts`, `pipeline.ts`         | Move a candidate along the pipeline; only the main coordinator approves         |
| `preview.ts`, `preview-booth.html` | Four studio views of any .glb or .gltf                                          |
| `glb-facts.ts`                     | Triangles, textures, size and animations, read from the file                    |
| `pack.ts`                          | A .gltf and its files into one .glb, unchanged                                  |
| `intake.ts`, `intake-gate.ts`      | The gate in front of Lane 23's `asset:intake`, and the register update after it |
| `fetch.ts`                         | Refill the local cache of candidate files from their open sources               |
| `founder-list.ts`                  | Write `docs/design/ASSET-FOUNDER-LIST.md` from the register                     |
| `squash-shots.ts`                  | Review screenshots small enough to commit                                       |

## Characters

The three demo raccoons are generated from the approved T-pose images with the
Meshy API v2. Nothing is done by hand in the Meshy web app.

```bash
pnpm meshy:characters              # every character that is not finished yet
pnpm meshy:characters boss         # one character
pnpm meshy:characters --dry-run    # print the plan and the cost, spend nothing
pnpm meshy:characters --force boss # ignore the ledger and remake
```

`MESHY_API_KEY` comes from the environment, or from `.env` locally. It is never
printed, logged or committed.

### What the script does, per character

| Step      | Endpoint                         | Settings                                                                                               | Credits |
| --------- | -------------------------------- | ------------------------------------------------------------------------------------------------------ | ------- |
| Mesh      | `POST /openapi/v2/image-to-3d`   | `meshy-t2.5` smart topology, `target_polycount: 10000`, `texture_model: meshy-n1`, `pose_mode: t-pose` | 15      |
| Rig check | `POST /openapi/v2/rigging/check` | —                                                                                                      | 1       |
| Rig       | `POST /openapi/v2/rigging`       | `biped`, `skeleton_template: mixamo`, `height_meters: 1.1`                                             | 5       |
| Animation | `POST /openapi/v2/animations`    | `action_ids: [0, 30, 14]` joined into one GLB                                                          | 9       |

Total **30 credits per character**, 90 for the three.

Smart Topology is used rather than remeshing a standard model, because it builds
a clean triangle mesh at a set face count, which is what a rigged game character
needs. `meshy-n1` paints flat stylised colour from the reference image, which
suits the cartoon look and keeps the file to one 2K base colour texture.

### The run ledger

Every task id is written to `tools/meshy/runs.json` the moment it is created.
A rerun reuses finished tasks and resumes pending ones, so a crash or a timeout
never pays for the same work twice. Delete a character's entry, or pass
`--force`, to make it again.

### Post-processing

`tools/meshy/optimise-glb.ts` turns the Meshy result into the game file:

- renames the library clips `Idle`, `Casual_Walk` and `Run_02` to `idle`,
  `walk` and `run`
- dedupes, flattens, joins, welds, resamples and prunes
- simplifies only when the mesh is over 12,000 triangles
- resizes textures to 1024 px and converts them to WebP
- compresses meshes with meshopt

It fails the run if the result breaks the budget: over 12,000 triangles, over
3 MB, or missing a clip.

### Checking a file

```bash
npx tsx tools/meshy/inspect-glb.ts apps/client/public/assets/raccoon/boss.glb
```

Reports clips, skin, triangles, textures and world bounds against the model
contract in `docs/BUILD_SPEC.md` under "Character system".

### Looking at a character

Run the client and open `/?viewer&character=boss` in development. The viewer
shows the model turning, with a button per clip and fixed front, side and back
angles. `tests/e2e/character-shots.spec.ts` saves those shots to
`docs/screens/characters/`.

## Licence

Meshy API output on a paid plan belongs to ROOMATE. Every generated file is
logged in `ASSETS.csv` with its source image, task ids and date.

## Fetching and packing candidates (Lane 33)

Candidates are fetched and packed outside `apps/client/public/`, then photographed
with `pnpm assets:preview`. Packed files are not committed: `facts.json` in each
candidate folder lists the source download URLs and the command that rebuilds it.

```bash
NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/fetch-polyhaven.ts <slug> <scratch-dir>
pnpm tsx tools/assets/pack-candidate.ts <scratch-dir>/<slug>.gltf <asset-id>
NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/pack-polyhaven-material.ts <slug> <asset-id>
NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/pack-ambientcg-material.ts <AssetId> <asset-id> <tile-metres> <scratch-dir>
pnpm tsx tools/assets/fbx-to-glb.ts <source.fbx> <out.glb>
pnpm tsx tools/assets/simplify-trial.ts <asset-id> <target-triangles>...
pnpm tsx tools/assets/simplify-trial.ts <asset-id> --per-mesh <label> <mesh>=<triangles>...
pnpm assets:preview assets/gallery/candidates/<asset-id>/<asset-id>.glb --size 1600
pnpm tsx tools/assets/close-crop.ts <asset-id>...
```

See `docs/research/2026-12-14-asset-sourcing.md` for the sources, the batches and the
decimation trial.
