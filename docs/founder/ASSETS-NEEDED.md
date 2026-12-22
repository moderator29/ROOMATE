# Raccoon assets: what we have, and what we need from the founder

Ledger lane, 22 December 2026. An audit of the twenty cast members in `packages/content/src/characters.ts`: the approved sheet, the model, the textures and the original source file for each. No art was made or changed for this page.

How it was checked: each model file in `apps/client/public/assets/raccoon/` was opened and measured (triangles, bones, clips, texture). Each texture was pulled out of its model and looked at. Each sheet was put beside the raccoon's in-game portrait and looked at. What could not be checked is listed at the end.

## The short version

1. **Rider has no sunglasses because the sheet he was built from has none.** The repository holds two different pictures of him. The founder needs to say which is right.
2. **Boss's fur is lighter in the model than on his sheet.** Measured, below. His glasses do have gold at the hinge in the model's texture; it is small, and it does not show in his portrait.
3. **Boss Lady has no approved sheet.** She is the Student's body, recoloured.
4. **No original model files are in the repository for any of the cast.** Only the finished, compressed game files.
5. **Ten of the cast were built from a posed picture, not a T-pose.**

## What every model is today

The same for all twenty, read from the files:

- One mesh, one material, one colour texture at 1024 by 1024 (WebP). No normal or roughness map.
- About 10,000 to 10,600 triangles each, inside the 12,000 budget.
- 28 bones. **No face bones and no shape keys**, so no model can blink, look or move its mouth by itself (ledger A-032).
- Glasses, hats, clothes and tails are part of the one mesh. Corrected 22 December by the garments lane: clothes can be taken off as a copy, by colour and joint, without the original (`tools/garments`; donors so far: the Banker's suit, the Musician's denim jacket, the Freeloader's T-shirt, the Bill-Payer's shirt and trousers, the Shopkeeper's bare feet). Glasses are loose pieces standing on the face and can be left undrawn (`packages/content/src/meshParts.ts`); the Boss and the Gym Bro have no eyes behind theirs. Hats are welded into head fur and cannot be lifted (ledger A-092).
- New on the base on 22 December (`packages/content/src/meshParts.ts`): for nine of the cast the triangles of the shoes, the glasses or both are marked, so the game can stop drawing them. It leaves a hole: there is no foot inside a shoe and no eye behind a lens. The game does not use the lists yet.
- One bone per hand: fingers cannot curl round a handle.
- Two lighter copies each for distance, in `apps/client/public/assets/raccoon/lod/`.
- A body portrait and a head portrait each, in `apps/client/public/assets/portraits/`.

## Cast by cast

Sheets are under `docs/refs/characters/`. "Posed" means the picture is a crop from a group sheet with the arms down or in pockets, not a T-pose.

| Raccoon            | Sheet the model was built from                     | Sheet kind | Triangles | Clips | Crowd copy | Seen beside the sheet                                                                                      |
| ------------------ | -------------------------------------------------- | ---------- | --------- | ----- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| The Boss           | `boss-nochain.png` (also `boss.png`, with a chain) | T-pose     | 10,463    | 17    | yes        | Fur lighter than the sheet. Gold hinge is in the texture, not visible in the portrait. No chain. See below |
| The Bill-Payer     | `billpayer.png`                                    | T-pose     | 10,321    | 17    | yes        | Matches. Trousers read darker in the portrait than the sheet's grey                                        |
| The Freeloader     | `freeloader.png`                                   | T-pose     | 10,285    | 17    | yes        | Matches. Fur a little darker than the sheet                                                                |
| The Boss Lady      | none (`tools/characters/make-bosslady.ts`)         | none       | 10,528    | 10    | no         | No sheet to compare with. See below                                                                        |
| The Landlord       | `roster/crop-landlord.png` (also `landlord.png`)   | posed      | 10,473    | 17    | no         | Matches: pinstripe suit, red tie, gold-rimmed glasses are in the texture                                   |
| The Crypto Degen   | `roster/crop-cryptodegen.png`                      | posed      | 10,354    | 17    | no         | Matches                                                                                                    |
| The Night Owl      | `roster/crop-nightowl.png`                         | posed      | 10,415    | 17    | no         | Matches                                                                                                    |
| The Gym Bro        | `roster/crop-gymbro.png`                           | posed      | 10,438    | 17    | no         | Matches                                                                                                    |
| The Delivery Rider | `roster/tpose-03-rider.png`                        | T-pose     | 10,312    | 10    | yes        | Matches his T-pose. His other picture has sunglasses and a backpack; the model has neither. See below      |
| The Shopkeeper     | `roster/tpose-04-shopkeeper.png`                   | T-pose     | 10,498    | 10    | yes        | Matches                                                                                                    |
| The Cook           | `roster/tpose-05-cook.png`                         | T-pose     | 10,108    | 10    | yes        | Fur is grey in the model's texture; the sheet's fur is warm beige                                          |
| The Server         | `roster/tpose-06-server.png`                       | T-pose     | 10,336    | 10    | yes        | Matches                                                                                                    |
| The Caretaker      | `roster/tpose-07-caretaker.png`                    | T-pose     | 10,566    | 10    | yes        | Matches                                                                                                    |
| The Meter Man      | `roster/tpose-08-meterreader.png`                  | T-pose     | 10,331    | 10    | yes        | Matches                                                                                                    |
| The Night Nurse    | `roster/crop-nurse.png`                            | posed      | 10,513    | 10    | no         | Texture matches the sheet's warm fur. Her portrait reads grey (portrait light, below)                      |
| The Student        | `roster/crop-student.png`                          | posed      | 10,377    | 10    | yes        | Matches                                                                                                    |
| The Influencer     | `roster/crop-influencer.png`                       | posed      | 10,111    | 10    | yes        | Texture matches. Trousers read black in the portrait; the sheet's are brown                                |
| The Musician       | `roster/crop-musician.png`                         | posed      | 10,320    | 10    | yes        | Matches                                                                                                    |
| The Tech Bro       | `roster/crop-techbro.png`                          | posed      | 10,251    | 10    | yes        | Matches                                                                                                    |
| The Banker         | `roster/crop-banker.png`                           | posed      | 10,016    | 10    | yes        | Suit matches. Fur a cooler grey than the sheet's grey-brown                                                |

"Matches" means outfit, colours and accessories agree at portrait size. It is a look at two pictures side by side, not a measurement.

The group sheets the crops were cut from: `roster/sheet-01-services.png`, `roster/sheet-02-city.png`, `roster/sheet-03-flatmates.png`.

## The three that need a decision

### The Delivery Rider

- The model was built from `roster/tpose-03-rider.png`. In that picture he wears a green helmet with a visor, his eyes are bare, and he carries no bag.
- `roster/crop-rider-alt.png` shows a different Rider: black sunglasses, a backpack, hands in pockets.
- So the model is faithful to its T-pose, and the T-pose disagrees with the other picture. Nothing was lost in the build.
- The design lane noted the same from the other side: "the Rider's model has no glasses" (`ca023fcf` on `t22-design`).

### The Boss

- Fur. The middle colour of the model's texture is about (98, 71, 59) in red, green, blue. The middle colour of the sheet's fur is about (83, 49, 35). The model is lighter and greyer; the sheet is a deeper, warmer brown.
- His portrait on the base (`apps/client/public/assets/portraits/boss-body.png`) is close to the sheet, about (78, 47, 43), because the portrait is lit and graded. In the game he reads paler. The media lane's picture `docs/screens/d21-media/boss-against-sheet.jpg` (on `d21-media`) shows it, and that lane darkens him in its pictures "towards his approved sheet".
- The fur was repainted once on purpose, to calm its tufts (`77aa0f48`). Whether that is where the colour moved was not traced.
- Glasses. The texture holds gold on the glasses' arms (about 1,400 gold pixels). In the portraits none shows. On the sheet the gold is two small hinges at the front corners. So the gold exists but is not where the sheet has it, or is too small to read.
- Chain. `docs/refs/characters/README.md` lists `boss.png`, the one with the gold chain, as the approved Boss. The model was built from `boss-nochain.png`.

### The Boss Lady

- There is no sheet. By a decision of 15 December she is the Student's body with the cardigan dyed plum, the trousers charcoal, the fur warmed and the trainers swapped for bare paws (`tools/characters/make-bosslady.ts`).
- She has 10 clips, no crowd copy, and no entry in the generation log.

## Original source files

- The repository holds **no original model files** for the cast: no untouched downloads and no editable scene files. Every `.glb` under `apps/client/public/assets/raccoon/` is the finished file after rigging, clips, fixes and compression.
- Raw downloads are written to `tools/meshy/downloads/`, which is kept out of the repository on purpose. On this machine it holds raws for the dog and four townsfolk only.
- `tools/meshy/runs.json` logs the generator's task id for every stage of 19 of the cast (all but the Boss Lady). The originals may still be downloadable from the founder's generator account with those ids. This was not tried: it needs his key.
- Why it matters: every repair so far (fur, faces, feet) was done on the compressed file. Cutting glasses or clothes off as separate pieces, or adding face bones, is far safer from the originals.

## What the founder needs to send or say

| #   | What                                                                                                                  | Why                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1   | **Rider: which picture is right?** With sunglasses and a backpack, or with neither. If with, a T-pose that shows them | The model follows the T-pose, which has neither                            |
| 2   | **Boss: chain or no chain?** And his word that the fur should go back to the sheet's deep brown                       | The approved list names the chain sheet; the model came from the other one |
| 3   | **Boss Lady: an approved T-pose sheet**, or his word that the recoloured Student stays                                | She is the only cast member with no sheet                                  |
| 4   | **The original model files** for the cast, if he has them outside the generator account                               | None are in the repository                                                 |
| 5   | **True T-poses** for the ten built from posed crops, only if any of them is to be rebuilt                             | A posed source gives worse shoulders and hands than a T-pose               |

Nothing here needs money today. Rebuilding a model would, and would be asked for separately.

## What the team can do without him

Not asks; listed so they are not lost.

- Six have no crowd copy: Boss Lady, Landlord, Crypto Degen, Night Owl, Gym Bro, Night Nurse (`apps/client/public/assets/raccoon/crowd/` holds 14).
- Thirteen have 10 clips where seven have 17.
- The portraits carry a cool light that turns warm and grey fur lavender (Nurse, Cook, Server, Shopkeeper, Banker). The Nurse's and Influencer's textures are right; their portraits are not.
- The Cook's texture fur is grey where his sheet is beige.
- Boss's fur colour, once the founder confirms the target.

## What could not be verified

- **"The original model file is missing the sunglasses" (Rider).** No original file is in the repository to open. What can be shown is that the finished model and the T-pose it was built from both have none.
- **Boss's colour in the running game.** This page measured the texture and looked at pictures. It did not run the game.
- **"Gold hinge"** is not written in any document in the repository; the comparison above is from the pictures.
- Whether the generator account still holds the originals.
- Small accessories at full size (the Landlord's watch, the Tech Bro's watch, the Musician's chain). They were checked at portrait size only.
