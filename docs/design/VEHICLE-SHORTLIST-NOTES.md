# Vehicle shortlist notes (Lane 30)

Working notes that go with the batches in `assets/gallery/inbox/lane30-batch-*.json`. The register is Lane 34's and the verdicts are the main coordinator's; this file is only how Lane 30 would finish a candidate once it is approved.

## The superbike slot

**First pick: `veh-sf-moto-gp-bike-2afc97`.** The coordinator's note is right: a red race replica with a pointed nose reads close to a real Italian superbike. If it is approved as a base, it is not shipped in that shape or colour:

| Part          | As it comes                                       | As Sabrecut's                                                                                                                               |
| ------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Paint         | Solid red with a word and a script on the fairing | Chalk white or carbon as the lead paint, red kept as an accent on the wheel stripes and the seat unit only; every word and mark painted out |
| Nose          | A pointed beak with a central intake              | Cut back and squared: a flat blade nose with Sabrecut's two narrow horizontal lamp slits, no central intake                                 |
| Fairing flank | One smooth panel                                  | Sabrecut's winglets added on each flank, and the panel split by one hard crease from the nose to the footpeg ("knife-edged")                |
| Tail          | A long seat unit with a hump                      | Cut short and high, ending at the rear axle line, with a single thin red line of light across it                                            |
| Swingarm      | Twin-sided                                        | Single-sided on the left, so the whole rear wheel shows from the right                                                                      |
| Screen        | A tall double bubble                              | A low flat screen                                                                                                                           |

The frame, the fork, the wheels, the discs and the engine stay; they are the quality in the model and they are generic.

**Alternative: `veh-sf-low-poly-bike-free-9e7b28`.** An original dark streetfighter with no race livery and no resemblance to a known superbike. It would need a half fairing and a screen added to become a superbike, which is more work, but it starts from a silhouette that is nobody else's. If the first pick's likeness is judged too close even after the re-shape, this is the base.

**Fallback: our own stand-in** (`apps/client/src/world/vehicles/build/superbike.ts`) already carries all five of Sabrecut's cues. By the main coordinator's ruling it does not pass the gate as a final model, but its proportions and anchors are the reference a sourced mesh is fitted to.

## The scooter slot

**First pick: `veh-sf-draft-2-ee2479`**, 20,000 triangles. That is inside the scooter's hero budget (25,000) and far over LOD 0 (6,000 in Lane 23's table). The intake must produce LOD 0 by: dropping the tyre tread (about a third of the mesh, by the previews), halving the round sections of the guard rail and the bars, and merging the small fixings into the body. The fat tyres, the looped rail and the flat floor are the silhouette and are kept at every level.

**Others with an original silhouette:** `veh-sf-diesel-punk-scooter-5f21b2` (an art-deco streamliner, a candidate for Hushride or Longstroke rather than Nippa) and `veh-sf-scooter-3ddecember-day2-b1e525`.

## Beside a raccoon

The main coordinator asked for candidates shot beside a raccoon. That needs the file, and every file here needs a signed-in Sketchfab account, so no candidate has been downloaded. Once a file is in `assets/gallery/candidates/<id>/` (never committed), `collection.html` can load it through `loadVehicle` and the proof spec's street shots give the picture beside the player. The stand-ins' own street frames are in `docs/screens/lane30-vehicles/game-*`.
