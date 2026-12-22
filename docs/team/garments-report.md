# Garments lifted off the cast: what the method makes (22 December 2026)

Lane `garments`. No credits spent, nothing bought, no cast model changed.
How to run it: `tools/garments/README.md`. Pictures: `docs/screens/t22-garments/`.

## Milestone 1: the Banker's suit on another raccoon

- **How the cast files are built.** One welded skinned mesh, one material, one
  1024 colour map, about 10,000 triangles, the same 28 joint names on every
  raccoon. Nothing to split by mesh or material.
- **The split is clean.** Cloth is told from fur by colour in the map and by
  the joint that moves each triangle. The suit is 2,733 of the Banker's 10,016
  triangles (`00-the-cut-on-the-banker.jpg`); the file is 99 KB.
- **The fit.** The cloth is carried to the wearer joint by joint and let out or
  taken up along each bone. It is never made wider. The wearer's triangles
  under the cloth are not drawn; his model is untouched.
- **Cost.** One more draw (and one more shadow draw) per garment per raccoon.
  Triangles go down, not up: Student 10,377 bare, 9,448 in the suit;
  Bill-Payer 8,351; Freeloader 8,560; Boss 10,558. The same character program.
- **Not on sale.** The row is in `LIFTED_MODELS`, not `WORN_MODELS`. Moved
  across it passes `hasArt`; `forSale` then still says no because `full-suit`
  is in commerce's `MISSING` list, and `art.test.ts` fails on that. One line
  in `missingWearables.ts`, which is commerce's.

## Where it gives itself away (`01c-close-crops.jpg`)

| Place                                | What is seen                                                                      | Cause                                                                       | Fix                                                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Collar                               | Clean standing                                                                    | The head's fur overhangs the collar                                         | Not to be judged moving until bodies' `mendWeights` lands: 194 of 2,076 suit vertices carry Head weight (mean 0.15), 93 carry Neck |
| Cuffs                                | The wearer's own cuff shows past the sleeve (the Student's green cardigan)        | The cover stops at the cloth's open edge                                    | Hide the wearer's own clothing by colour past the cuff, or accept it as a jumper under a jacket                                    |
| Sleeves, posed                       | Specks of the wearer's own sleeve through the cloth                               | Cloth moves by the Banker's weights, the body by the wearer's               | Give the cloth the wearer's weights where it lies on him (next)                                                                    |
| Hems on bare feet                    | A ragged line at the ankle                                                        | The Banker wears shoes, so the trouser ends inside a shoe that is not there | Close the hem with a ring, or hide to a clean line across the shin bone                                                            |
| Tail                                 | Leaves the seat cleanly                                                           | The tail runs on into the open, so it is never hidden                       | None needed standing; sitting to be shown                                                                                          |
| A round, long-furred body (the Boss) | Fur stands out through the suit everywhere (`03-preview-suit-on-boss-breaks.jpg`) | The suit is the Banker's girth and is never widened                         | Needs a ruling: a second, wider cut of each garment made by the tool, or the Boss does not wear slim cuts                          |

## For bodies: how a lifted garment is loaded

`LiftedGarment.tsx` loads the file with `useGLTF`, reads the cloth's positions,
normals, joints and weights from its one skinned mesh (named `garment-<item id>`),
carries the positions to the wearer in `fitFor` and builds a new geometry whose
`skinIndex` is renumbered to the wearer's joints and whose `skinWeight` is the
source raccoon's, unchanged. It is bound to the wearer's own skeleton
(`mesh.bind(body.skeleton, body.bindMatrix)`). A mend of weights belongs in
`fit()` in that file, on `skinIndex` and `skinWeight` before the geometry is
made, or on the mesh by name afterwards. The collar is the part that needs it.

## For motion: shoes a model wears as part of its mesh

- **Can the tool mark them? Yes.** The same colour-and-joint cut marks the
  Student's trainers: 1,304 triangles on the foot and shin joints
  (`x-shoes-marked-then-hidden-student.jpg`, top). The game can skip them with a
  second index over the same vertices, exactly as it skips a body under cloth.
- **What is underneath: a hole.** The models are one surface; a shoe is the
  surface, with no foot inside it. Skipped, the trouser leg ends in nothing
  (same picture, bottom). It is not patched here.
- **What would fill it:** bare feet lifted from a barefoot raccoon (the Boss,
  Cook, Server, Shopkeeper and Caretaker have them) by this same tool, fitted
  at the ankle and tinted to the wearer's fur. Not built yet.
- **Who wears shoes in the mesh:** Bill-Payer, Freeloader (sandals), Crypto
  Degen (slides), Night Owl (slippers), Gym Bro, Rider, Meter Reader, Nurse,
  Student, Influencer, Musician, Tech Bro, Banker. Barefoot: Boss, Shopkeeper,
  Cook, Server, Caretaker. Read off the cast picture; each to be confirmed by
  its own cut.

## Which of the 103 inventory items this method can make

A first list from the cast picture; each is confirmed only when lifted and seen.

- **Can, source on the cast today (about 30 of the 34 body, 8 legs and 18 feet):**
  `full-suit` (Banker, done), `smart-trousers`, `waistcoat`, `smart-blazer`,
  `neck-tie`, `dress-shoes` (Banker); `denim-jacket`, `jeans-black`,
  `court-trainers` (Musician); `puffer-coat` (Influencer); `hooded-top`,
  `zip-hoodie`, `tracksuit-bottoms`, `fur-slippers` (Night Owl, Crypto
  Degen); `knit-cardigan`, `canvas-shoes` (Student); `gym-vest` (Gym Bro);
  `faded-tee`, `cotton-shorts`, `rubber-sandals` (Freeloader); `work-shirt`,
  `linen-shirt` (Bill-Payer); `boiler-suit`, `work-boots` (Meter Reader);
  `dungarees` (Shopkeeper); `rubber-apron` (Caretaker, Server); `hi-vis-vest`,
  `rain-coat`, `cargo-trousers`, `hiking-boots` (Rider); `fleece-top`
  (Tech Bro); `pyjama-set` only if scrubs pass for it (Nurse).
- **Can by recolouring a lifted one** (the map is ours to tint): `jeans-blue`
  from the black, `plain-tee` and `striped-tee` from the faded tee,
  `chelsea-boots` from the dress shoes.
- **Cannot, nothing on the cast to lift:** the four dresses and the skirt,
  `dressing-gown`, `poncho-wrap`, `wool-overcoat`, `leather-jacket`,
  `bomber-jacket`, heels, flats, wellingtons, flip-flops, socks.
- **Cannot, wrong kind of thing:** all 14 head, 7 face, 9 neck (bar the tie),
  3 back and 10 hand items. A hat on the cast is welded into head fur and ears
  (the Musician's beanie, the Influencer's bucket hat) and will not come off
  clean; glasses, chains, bags and watches are rigid things on a bone and want
  built or bought models, not a lift.
