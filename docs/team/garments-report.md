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

## After the lead's review of proof 1 (same day)

- **The wearer's own clothes do not show.** Under a garment his own trunk and
  limbs near the cloth are not drawn at all, through the cloth and past its
  end, to the wrist and the ankle. The tail is kept: it is what runs out
  behind the legs clear of the cloth, with a short walk back along it for its
  root. `02-fixed-collar-cuff-hem.jpg`, `02a-…`, `02b-…`.
- **The hem.** Each trouser leg is closed with a dark cap from its own edge
  loop (`tools/garments/lib/cap.ts`, 17 triangles in all), so a bare foot comes
  out of a clean hem. The stray yellow line in the first crop was the Server's
  own apron hem: he is no longer offered the suit.
- **The collar.** A neck is hidden only just under a collar (4 cm in model
  units), so the collar is not a ring round a hole. The collar still carries
  the Banker's head and neck weights and follows a nod until bodies'
  `mendSkin(mesh, 'cloth', bodyHeight)` ships; its call site is marked in
  `LiftedGarment.tsx`, after `mesh.bind`.
- **Who it fits.** `LIFTED_FITS` lists the models, judged by eye on all twenty
  (`tools/garments/fit.ts`). The suit: fifteen of twenty. Not the Boss, the
  Landlord, the Server, the Caretaker or the Influencer. `drawnWear` does not
  draw a lifted garment on a model it is not listed for.
- **`fits.girth` cannot say this.** Builds are no longer applied, and what
  breaks a fit is the model (long fur, a wide apron), not a number. The field
  needed in `WORN_MODELS` is a list of models: `fits: { models: CharacterId[] }`.

## For motion: what a model wears as part of its mesh

```ts
import { meshPart } from '@roomate/content';
const hide = meshPart(characterId, 'eyewear'); // or 'shoes'; undefined when he wears none in his mesh
// Uint8Array, one entry for each triangle of the body mesh in index-buffer order, 1 = the part
```

The data is `packages/content/src/meshParts.ts`, generated by
`tools/garments/mark.ts`: one bit a triangle, lowest bit first, base64, with
the model's triangle count beside it (a list is not used on any other count).

| Raccoon | Part    | Triangles      | Left out, what is underneath                                                                                                                                                                                                | Picture |
| ------- | ------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Student | glasses | 1,016          | **His face and both eyes.** The frame and the two lens discs go; the discs stood in front of real eyes on his face. Clean from the front, three-quarter and side                                                            | `04b-…` |
| Student | shoes   | 1,162          | **A hole.** The trouser legs end in nothing, so bare feet go on in their place (below)                                                                                                                                      | `04a-…` |
| Boss    | shoes   | none           | He is barefoot                                                                                                                                                                                                              |         |
| Boss    | shades  | not listed yet | The lenses are dark slabs standing off his face in a frame the colour of his darkest fur; colour alone takes fur with the frame or leaves the frame. Needs a cut by shape. Whether he has eyes behind them is not yet known |         |

## Bare feet

- The Shopkeeper's paws lifted by the same tool (`bare-feet.glb`, 818
  triangles): of the five barefoot raccoons hers are the smoothest and
  shortest; the Server's read long and spiked at the ankle.
- In the game: worn in the feet slot, the wearer's own shoes are left out and
  the feet are carried to his ankles (`LiftedGarment.tsx`, `BARE_FEET`).
  `06-bare-feet-in-game-front-side-walking.jpg`: the Student, front, side and
  two walking frames, from the stage.
- **Not tinted.** They are the Shopkeeper's lavender grey on the Student. The
  tint to the wearer's fur waits for the colour hold to lift.
- Fits whoever has a shoe list: the Student today.

## Round three (same day)

- **Cuffs.** The white shirt cuff is carried with the suit (the sleeve part of
  the spec no longer treats white as fur) and each sleeve end is closed like
  the hems. `05b-collar-and-cuffs-walking-close.jpg`.
- **Hems.** Let down to just over the instep before they are closed
  (`hemTo`), so there is no ankle gap over a low shoe.
- **Collar.** Bodies' `mendSkin(mesh, 'cloth', bodyHeight)` is called on the
  bound cloth. `05-walking-strip-…jpg` is re-shot with it.
- **The fit list is measured.** `tools/garments/fits.ts` fits every garment to
  every model and measures how far his body stands out through it
  (`standsOut`: area times distance, over what is still drawn over the cloth).
  At most 0.5 fits. The suit: fifteen models at 0.2 or under; the Shopkeeper
  1.2, the Server 2.2, the Boss 3.4. The list and the numbers are generated
  into `packages/content/src/liftedFits.ts`.
- **Where the measure and the eye disagree.** The measure fails the
  Shopkeeper, whom I had passed by eye (a scrap at the tail: the measure is
  right). It passes the Landlord, the Caretaker and the Influencer, whom the
  eye fails: what hangs clear behind a raccoon below the waist is how a tail
  is known, so it is not counted. Those three are ruled out in the spec
  (`notFor`), each with its reason. Fits: fourteen of twenty.
- **Not done: the jacket's back hem.** It flares on the Banker's own stride
  because the rig moves it with the thighs. Giving it to the hips stops the
  flare and lets a lifted thigh through the front of the jacket; it is to be
  judged on the sitting strip, which waits for motion's stage.

## Round four (same day)

- **Glasses are loose pieces.** On every model looked at, a frame and its
  lenses are connected pieces of their own standing on the face, so they are
  cut by shape (`loosePieces`), not colour. Lists for nine flatmates are in
  `meshParts.ts` (`07-preview-glasses-left-out-seven-flatmates.jpg`). Under
  them the Student, Boss Lady, Bill-Payer, Freeloader and Landlord have a
  face with eyes; **the Boss and the Gym Bro have blank dark sockets**.
  The Crypto Degen and the Night Owl wear none.
- **Shoes** for eight of the nine by one automatic rule (what the foot joints
  move, and the shoe-coloured top of the shin); the Boss is barefoot. Under
  every one is a hole (`07b-…`). My first hand-made list for the Student left
  flecks of heel behind; the automatic rule replaced it (1,074 triangles).
- **Feet, measured** (`tools/garments/feet.ts`: the extent at bind of what
  the left foot joints move, shoe triangles only for a shod raccoon). The
  Shopkeeper's paw is 0.89 of the Student's shoe in length and **1.25 of it
  in width**: it is the width that reads large. The Cook's is the narrowest
  paw (0.284 wide): 1.07 of the Student's and the Bill-Payer's shoe width.
  Two donors would do: the Cook's for slim feet (shoe width up to 0.30:
  Student, Bill-Payer, Freeloader, Landlord), the Shopkeeper's for wide
  (Boss Lady, Crypto Degen, Night Owl, Gym Bro). Not built yet.
- **Garment two: the Musician's denim jacket** (1,940 triangles, 87 KB),
  worn open. `08-…`, `08b-…` (the Student, standing and walking, from the
  stage), `08c-…` (all twenty, tool preview).
- **What a top taught the cover.** The rule that hid the wearer's own trunk
  and limbs near cloth ate his hips and thighs below the jacket's hem and
  his shirt in its open front. Now: a limb is hidden past the cloth's end
  only where the cloth runs most of its bone (a sleeve); his trunk below the
  cloth's lowest point is his own; and where the nearest cloth is an open
  edge, a look outward from his body decides (cloth over it or none). I
  broke the suit's back on the way (own shirts showed through it on all
  twenty), saw it on the sheet, fixed it, and a test now holds it.
- **The fit measure is relative to the source raccoon.** An open jacket
  shows the wearer's shirt by design, so the number is never nothing: the
  Musician's own is 61.4. A model fits at up to a tenth over the source.
  Jacket: eleven models. Suit: unchanged, fourteen.

## Round five: the close sheet of the suit (session C)

Shot at device scale 2 with `tools/garments/closeups.ts`, six places a model,
each crop found from the wearer's own joints. Undressed, the same raccoons are
clean there, so every fault was ours. It was not one fault a model: all
fourteen failed close up.

- **The Banker's fur was in the suit.** Two loose pieces of his ruff (92 and
  98 triangles) and the fur of his wrists were lifted with it. Gone; the sleeve
  is cut square at the cuff, the notch in the back collar is level, and the
  inside of a collar, a cuff and a hem is dark and set back.
- **Paws, shoes and ruffs were cut open.** The cover left out whole triangles
  by their middle. Now the wearer is tucked under the cloth corner by corner
  (`liftedTuck.ts`) and a triangle goes only when all three corners are under.
- **His own collar, hood, cuffs and turn-ups showed.** `meshPart(id, 'clothes')`
  marks them by colour where they meet his fur (`markSpecs.ts`), fourteen models.
- **Hems stood off the ankle.** `liftedHem.ts` lets the hem out over his own
  heel and lets it ride up on the instep.
- **Shoulders folded into points.** The joints' pull is evened over the armhole
  (`tailor.ts`).
- **The fit measure now measures what is drawn** (`standsOut`, on the tucked
  body). Nine models at 0.1 or under.

Off the suit's list: the Night Owl (his hood is part of his head), the
Bill-Payer 5.6, the Musician 9.5 and the Meter Reader 4.2 (shoes wider than the
trouser leg), the Gym Bro 19.0 (tail and nape). On it: Freeloader, Boss Lady,
Crypto Degen, Rider, Cook, Nurse, Student, Tech Bro, Banker.

Still seen then (all but the last fixed in round six): flat planes of fur at the nape of the Crypto Degen and the Tech
Bro, and on the Crypto Degen's tail by the seat; a pale chip on the tongue of
the Student's and the Tech Bro's shoes; slivers beside the Rider's chin strap;
hems a little flared.

## Round six: the last round on the suit (session C)

- **The hem is made for its wearer.** The Banker's trousers ended crumpled over
  his own shoes and that crumple, stretched, was the flare and the zigzag. The
  file now stops under the knee where a leg is one clean ring (`legCut`), and
  `liftedHem.ts` builds the rest: straight down, a level edge with a small
  break on the instep, clear of his own shoe, closed inside, and moved all as
  one by the ankle, so it cannot open in a stride.
- **Nothing on a raccoon is repainted.** The flat grey planes were a strip of
  one colour I put between his fur and his own clothes. It is gone. Where the
  two meet, his fur's corners go in under the cloth too, so what shows is his
  own fur running in. The back collar stands a little higher over it.
- **The Rider's slivers** were ruff tips and strap pulled down with his collar.
  A ruff over the neck joint is never pulled now.
- **Shoe tops** under a hem stay whole: nothing of a shoe below the hem moves.
- **The red blotch in the Banker's palm is his own texture**, there undressed.
- **The new tests against the old code** (`b8589d20`): 9 of 13 fail there. The
  other four hold what must not change (an arm inside a sleeve, a body far
  off, cloth with no leg, a tube with no gap).

Off the list as well: the Boss Lady (paws broader than the trouser leg). The
Bill-Payer (0.7) and the Musician (0.5) are close with the new hem and stay
off: no third round.

**Scored on the final sheets** (`13a`, `13b` standing, `14a`, `14b` walking).
Off, for faults of their own: the Cook (6), the Student (7), the Tech Bro (7).
Left on the list: the Freeloader, Crypto Degen, Rider, Nurse and Banker, 8
standing but **7 walking**. In a stride a thin dark slit stands out each side
of the back collar. It is on every wearer, so it is the cloth, not the fit,
and it was fixed after these sheets.

**The slit, proven and fixed.** The dark sheet that closes the neck hole was
cut too big: its edge took the nearest cloth corner in a band of heights, not
the cloth at its own height, and stood 12 to 35 mm outside the jacket behind
the shoulders, standing as well as walking. Held stiff by the chest bone it
moved against the collar too, but that was the smaller part. Its edge now stops
just short of the cloth at its own height and is moved by that same cloth. On
the game's own idle and walk it stands 0.0 mm out on all five
(`liftedStride.test.ts`: five of five fail on the old file). Not yet seen on
the merged walk, so the scores above stand until it is shot.

## Round seven: the denim jacket, cut again

- **The cut had lost cloth.** The shade under the collar was read as black
  jeans, the top of the back collar is moved by the head bone and was never
  looked at, and six copper buttons were thrown out as scraps. All are back.
- **What is under an open front is drawn** (`liftedFront.ts`). The wearer is
  squeezed straight in towards his spine, not across to the nearest cloth, so
  a V-neck, a stripe or a print keeps its shape, and he eases back to his own
  width under the hem.
- **His nape goes into the collar, his ruff stays out of it.** A turned-up cuff
  is loose, so the arm in it is thinner than in a suit's.
- **Shot, and to be listed at 8:** Musician, Student, Nurse, Rider, Tech Bro,
  Banker. Nobody is on `fits` yet. Off for good reason: the
  Crypto Degen (headphones torn by the collar), the Gym Bro (ruff through the
  shoulders), and whoever has a pocket, a pouch or a wide lapel at the front.
- **Scored** on `15a` to `15d`: 8 standing, 7 walking on all six. In a stride
  a thin notch shows in one place of the right cuff on five of them (widest on
  the Musician), and a corner of the Student's cardigan comes through at the
  shoulder. The notch's cause is not found. Ruled out: how far up and how thin
  the arm goes in (changed twice, still there), and uneven weights in the cuff.
- **A cuff's edge is known by its corners too** (`clothGrid.ts`): an arm past a
  corner was left at the lip. On for open garments only. The suit has the same
  gap in its rule and is left as it is.
- **The T-shirt is not ready (5).** On the game's stage (`16`) its sleeve ends and
  armholes are ragged on everyone, the Freeloader it came off included.
- **Over a lifted shirt it has not been seen.** Both sit in `body` today, so
  only one is worn. That needs `outer`.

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
