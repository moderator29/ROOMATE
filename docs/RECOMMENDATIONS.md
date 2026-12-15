# ROOMATE recommendations: from a set of places to a living universe

Agent F (the recommendations lane), 15 December 2026. Written for the coordinator, who routes each item to its building lane.

**260 items: 198 tagged "film" (this round: what the three pitch films need, `docs/pitch/THREE-FILMS.md`) and 62 tagged "later" (kept for the next round).** Within each section, film items come first.

## How this list was made

- The game was run on a local Vite dev server (software GL) and shot with Playwright at 844x390 first and 1440x900 for key views, plus 390x844 for the rotate card. The new shots are in `docs/screens/recommendations/`; its `README.md` lists every URL. The airport, night-quarter and coast views were still rendering on the shared CPUs when the survey closed, so for those places the items cite the lanes' own recent shots. Recent shots from the lanes in `docs/screens/` were looked at too, and are cited by their path under `docs/screens/`.
- Every shot was put beside `docs/ART-DIRECTION.md` (polished stylised realism; never cartoon, toy, blocky or gritty; consistency first) and the founder's five benchmarks: characters, animation, faces, environments and interactions.
- The rig and materials were read straight from the GLBs: every raccoon is one skinned mesh of about 10,000 triangles with **one material carrying only a base-colour texture**, on a 28-joint rig with **no tail, ear, jaw, eyelid or finger bones**. Faces are painted in the shader. Many items below follow from that one fact.
- Items already in `docs/IDEAS.md` or `docs/TODO.md` are not repeated. Where one is built on, the item says so.
- **Dev-server caveat:** shots come from the dev server on software GL, so load times are slow. Before anything is fixed, the coordinator checks the high-impact claims (the capsule, the empty streets, the missing interiors) in a production build. PT-02 was checked this way and turned out to be dev only.

Each item gives a **size** (S: an hour or less, M: a few hours, L: a day or more), its **impact** on investors and players, the owning **lane** (A: city, airport hall, club. B: Flat 3B, mall, film 1. C: voices, faces, animation, clips, sound. D: cars, airliner, airfield, train. E: coast and resort, film 3. Systems, coordinator, or "new" when nobody owns it), its **round** (film or later), what was **seen** and in which screenshot, and how to **build** it.

## 1. Do now: the top 30, ranked

Ranked by what investors will see in the three films first, then by how far each item lifts the five benchmarks.

| #   | Item                                                                                                | Size | Lane      | Why now                                                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------- | ---- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | FL-01 Never show the capsule (hold the curtain; silhouettes, not capsules)                          | S    | B/Systems | A brown or red capsule appears in the flat, the gate scene and the street (`04-flat-play-1440x900`, `05-frame-flat-844x390`, `06-street-*`) |
| 2   | MA-01 Townsfolk at the raccoons' finish and adult scale (in progress, Lane C)                       | L    | C         | Cartoon human children fill the mall, station and streets beside polished raccoons: the worst consistency break                             |
| 3   | FI-06 and FI-01 Re-shoot the character film set; build the TV line-up tunnel                        | S/M  | B         | The current set has a purple sofa and a yellow floor disc (banned palette), and it is the first thing film 1 shows                          |
| 4   | CH-02 Fur material: normal, roughness, sheen and rim                                                | M    | C         | Fur reads as shingles or pine-cone scales in every close shot                                                                               |
| 5   | CH-01 Tail chain and ear bones, driven by springs                                                   | L    | C         | Tails are rigid clubs and ears never move: the raccoon's best acting tools are switched off                                                 |
| 6   | CH-05 Eye contact: listeners track the speaker and nod                                              | M    | C         | Casts in every film still stare in different directions                                                                                     |
| 7   | CH-14 Mouths move with the ElevenLabs lines                                                         | M    | C         | Each film has at least 25 voiced lines; the mouths stay still                                                                               |
| 8   | CH-06 Expression drives posture                                                                     | M    | C         | On a phone the body reads before the face                                                                                                   |
| 9   | CH-16 and CH-17 Reaction ripples; slow burn, spit-take, deadpan to camera                           | S    | C         | A slip happens and the passer-by walks on (`style-frames/city-2-slip.jpg`)                                                                  |
| 10  | AP-14 and AP-15 The airliner cabin and the jet bridge                                               | L    | D         | No cabin exists, so film 3's cabin act cannot be shot                                                                                       |
| 11  | CA-01, CA-02 and CA-03 The car interior, face cameras and getting in                                | L    | D         | The interior is near black with a floating cylinder; the founder asked for the driver's eyes by name                                        |
| 12  | NI-01 The Deep End's interior (the drained-pool club; largely built on `film-2`, being checked)     | L    | A         | Film 2's night out has a door and a queue but no inside on the integration branch                                                           |
| 13  | AP-01, AP-02, AP-03 and AP-05 Hall, security and gates (largely built on `film-2`, being checked)   | M    | A         | On integration the hall and gates are empty at 13:00 and the desks are white boxes                                                          |
| 14  | SO-01, SO-02 and SO-03 Radio chatter, PA calls and jet engines                                      | M    | C/D       | The founder asked for these word for word                                                                                                   |
| 15  | CI-01 and CI-02 Real stall keepers; a busy Market Row from the first frame                          | S/M  | A         | The keepers are a box with an icosahedron head, and the HUD says "Nobody about"                                                             |
| 16  | FL-03 and FL-04 Floor discs and dither ghosts gone; a city view in every window                     | S/M  | B         | Pale circles cover the oak floor; the windows show a pink wall or plain white                                                               |
| 17  | TR-02, TR-03 and TR-08 A real train, its interior, and the ride sequence                            | M/L  | D         | The carriages are white boxes with flat green doors and the platform is empty                                                               |
| 18  | UI-01 Retire the purple v1 HUD everywhere                                                           | M    | B         | Two interface eras show in one game                                                                                                         |
| 19  | TF-01 to TF-05 Fix the title: gold action, no truncation, no black gutter, new wordmark, a lit cast | S    | B         | It is the first screen anyone sees                                                                                                          |
| 20  | CH-23 and CH-24 Character key light and contact shadows                                             | S    | C         | Raccoons go dark against bright backgrounds and float on pavements                                                                          |
| 21  | CO-17 Comic timing fields (beat before, hold, button)                                               | S    | B         | Jokes in `apartment.mp4` land on even spacing                                                                                               |
| 22  | FI-02 The drone zoom-in shot kit                                                                    | M    | A         | All three films need 6–7 s aerials, and none exist                                                                                          |
| 23  | AP-10, AP-11 and AP-12 The airfield's detail, the turnaround and take-off                           | M    | D         | From the air the airport reads as a model railway                                                                                           |
| 24  | CH-38 and CH-39 Personal space; glasses that sit right                                              | S    | C         | Arms pass through each other in the showcase                                                                                                |
| 25  | CS-01 and CS-02 The sea shader and a populated beach (film 3 uses the coast)                        | M    | E         | The sea tiles visibly and the promenade is empty                                                                                            |
| 26  | MA-03 and MA-05 Real shelves; kitchens and cooks behind the food counters                           | M    | B         | The supermarket shelves hold coloured bricks                                                                                                |
| 27  | CH-09 and CH-10 Walk styles; start, stop and turn without foot skate                                | M    | C         | Every raccoon walks the same walk                                                                                                           |
| 28  | CO-10 Burnt toast, then the whole building evacuates into the snow                                  | M    | B         | A big, cheap, very filmable comedy set piece                                                                                                |
| 29  | LU-06 and LU-07 Staff work loops and crowd micro-stories                                            | L/M  | A (frame) | "Staff working" is the founder's ask for every place                                                                                        |
| 30  | CA-08 The bike ride to the mall                                                                     | M    | B/D       | It is in film 1's plan and has not been shot                                                                                                |

## 2. Characters: models, fur, faces, clips, duets

What the survey found, in one paragraph: every raccoon is one 10k-triangle skinned mesh with **one material carrying only a base-colour texture** (no normal, roughness or AO map), on a 28-joint rig with **no tail, ear, jaw, eyelid or finger bones**. The face is painted in the shader (`scene/face/faceShader.ts`), which reads well in the face sheet, but the body, tail and ears never act. That is why the fur reads as shingles or pine-cone scales in close shots (`style-frames/characters-still-560.png`, `flat-3b/ref16-low-bedroom-phone.jpg`) and why a whole cast can stand in a row and look like statues. Fixing the rig and the material is the single biggest lift to the founder's five benchmarks.

### CH-01. Give every raccoon a tail chain and ear bones

- **Size** L · **Impact** High · **Lane** C · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`, `style-frames/characters-still-300.png`. The tail is rigid: it hangs off the hips like a club and never swings on a walk, a turn or a slip. Ears never move. On a raccoon these are the two most readable emotion signals after the eyes.
- **Build:** a `tools/meshy/add-tail-ears.ts` script on glTF-Transform: insert a 4-joint `tail0..tail3` chain from `Hips` along the tail's centre line (found as the vertex cluster behind the hips, below the spine), and `lEar`/`rEar` joints parented to `Head` at each ear's base (the highest vertex clusters left and right of `HeadTop_End`). Re-skin only the tail and ear vertices: weight by distance along the chain with a smooth falloff (two influences per vertex), leave every other weight untouched so the approved T-pose is preserved. Drive them in `scene/motionLife.ts`: a spring-damper per tail joint following hip velocity (lag 0.12 s, overshoot), wag on happy, tuck between legs on guilty and caught-freeze, bristle (scale 1.15 on X/Z of the tail mesh region via a tail-thickness uniform) on surprised. Ears: flat back on angry and guilty, perk on surprised and hungry, one ear flick every 4 to 9 s as idle life. Tuning (`TAIL_LIFE`, `EAR_LIFE`) in `packages/content/src/face/`. Add a test that the T-pose vertices outside the tail and ears are byte-identical.

### CH-02. Fur material: normal, roughness and sheen, with a fur-direction flow

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/characters-still-560.png` (the Boss's chest reads as overlapping brown petals), `flat-3b/ref16-low-bedroom-phone.jpg` (fur looks like feather shingles in warm light).
- **Build:** bake a tangent-space normal map from the base-colour luminance with a strand-direction blur (sharp across the strand, soft along it) in `tools/meshy/bake-fur-maps.ts` using sharp; a roughness map (0.75 on fur, 0.45 on clothing seams, 0.3 on glasses and shoe rubber, read from the existing garment masks); switch the material to `MeshPhysicalMaterial` with `sheen` 0.6, `sheenRoughness` 0.5, `sheenColor` from the fur colour lifted 20 %. Add a cheap rim term in `faceShader.ts`'s fragment head (fresnel × the key light colour × 0.25) so silhouettes separate from walls. Keep textures at 1K KTX2 for phones (the 8 MB budget); 2K on desktop through the texture ladder.

### CH-03. Fur silhouette fringe (shell cards on the outline only)

- **Size** M · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/09-showcase-1440x900.jpg`, `style-frames/characters-still-300.png`: the outline is a hard polygon edge on the cheeks, arms and tail; premium stylised fur has a soft broken edge.
- **Build:** at load, extrude 2 shell layers only on vertices whose normal is near perpendicular to the camera (done in the vertex shader: offset along the normal by 4 mm × layer and discard by a noise alpha in the fragment, alpha-to-coverage). Only on the high tier and on hero characters within 6 m of the camera (`lodTuning.ts`). Budget: +2 draw calls per hero raccoon.

### CH-04. Eyelid blink and eye darts that read behind dark glasses

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/faces/freeloader.png` (12 expressions read well at 300 px) versus `style-frames/apartment-still-24s.jpg` (at film distance the eyes behind the sunglasses are lost; the face is a mask).
- **Build:** for the 13 in dark lenses, let the lens tint fall from 0.85 to 0.55 opacity on the face close-up shots only (a `lensReveal` uniform the director raises on push-ins), so eyes and blinks read in the films; in play keep the tint. Add `glance` saccades every 1.5 to 4 s towards the nearest speaking raccoon (the `look-at` target the stager already knows). Data in `FACE_DRAW`.

### CH-05. Eye contact: heads and eyes track the speaker in every scene

- **Size** M · **Impact** High · **Lane** C (with B and A for their scenes) · **Round** film
- **Seen:** `style-frames/characters-still-560.png`: four raccoons, each staring a different way, none at the one talking. `style-frames/city-1-chat.jpg`: the chatting pair look past each other.
- **Build:** a `LookAtSolver` in `scene/motionLife.ts`: neck 30 %, head 50 %, eyes 20 % of the turn to a target, clamped (head 70° yaw, 25° pitch), eased with a critically damped spring (0.18 s). Targets come from one store (`useAttention`): the current speaker in a directed scene, the nearest raccoon who just emoted, the player when he walks within 2 m, else a point of interest (TV, fridge, window) from room anchors. Every listener does a small nod on the speaker's punchline (a 6° neck dip).

### CH-06. Expression drives the whole body, not only the face

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/faces/freeloader.png` "angry" and "sad" change only the mouth and brows; the shoulders, head and tail stay in their neutral pose. On a phone the body is what reads.
- **Build:** an `EXPRESSION_POSTURE` table in `packages/content/src/face/` that adds a pose layer per expression: sad (head down 12°, shoulders forward, tail low), angry (chest up, head forward, fists via the hand bone curl), embarrassed (shoulders up, head tilted away, paw to the back of the head on a 40 % chance), happy (bounce on the breath cycle +30 %), smug (chin up 8°, weight on one hip). Blend over 0.25 s on top of the clip in `motionLife.ts`.

### CH-07. Hand poses without finger bones: three paw shapes

- **Size** M · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `style-frames/apartment-still-24s.jpg`: the Freeloader's paws are open flat T-pose hands while he explains himself; holding a pizza slice the paw is still flat.
- **Build:** the rig has one `HandMiddle4` end joint and no fingers. Add a `paw` morph pair per model (fist, grip) generated in `tools/meshy/add-paw-morphs.ts` by curling the hand's vertices around the palm axis (vertices weighted to `*Hand`, rotated by distance from the wrist). Drive `fist` on angry and argue-point, `grip` whenever `CarriedThing` holds an object. Morphs cost almost nothing on the GPU.

### CH-08. Idle variety: eight idle fidgets per personality

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the player stands perfectly still between moves; the crowd on the street loops one idle.
- **Build:** author key-pose fidgets in `packages/content/src/clips/keys.ts` (scratch ear, check phone, stretch, yawn, shift weight, look at paws, brush fur, tail flick). Each personality in `personalities.ts` gets weights (Freeloader: yawn, scratch belly; Gym Bro: stretch, flex; Bill-Payer: check phone, tidy). After 4 to 9 s still, play one, never the same twice running. Seeded from the sim RNG where it affects others; client-only otherwise.

### CH-09. Walk cycles with personality

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/city-1-chat.jpg` and the street crowd at `city/golden-game-row-844x390.jpg`: every raccoon walks the same Meshy walk at the same tempo.
- **Build:** keep the one walk clip; layer a per-personality gait offset in `motionLife.ts` from `GAIT_STYLE` in content: Boss (wide stance, chest out, slower, arms swing wide), Freeloader (shuffle, low foot lift, belly sway), Gym Bro (bounce, shoulders roll), Night Owl (head forward, slumped), Bill-Payer (brisk, short stride, arms close). Play-rate and hip-sway per style. One table, every raccoon reads as himself from across a street.

### CH-10. Start, stop and turn transitions

- **Size** M · **Impact** High · **Lane** C (with Systems' rig) · **Round** film
- **Seen:** in the play camera the raccoon snaps from idle to full walk; on stopping the walk freezes mid-stride and slides.
- **Build:** in `scene/gait.ts` add `start` (0.2 s lean into the move, first step from the weight-bearing foot) and `stop` (0.25 s settle with an overshoot of the chest) as pose layers, plus a turn-in-place pivot when the desired heading differs more than 100° (rotate the hips first, the feet step after). Use foot-lock: during the stop blend pin the planted foot's world position for 0.15 s (two-bone IK in `motionLife.ts`) so the feet never skate.

### CH-11. Foot IK on stairs, kerbs and slopes

- **Size** M · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg` and the coast steps: feet float over kerbs and sink into steps.
- **Build:** a raycast down from each foot bone against the navigation height field (`packages/sim/src/navigation`) or a small set of walkable meshes; two-bone IK on thigh-shin-foot; pelvis drops by the lower foot's offset. Only for raccoons within 10 m of the camera.

### CH-12. A real sit: hips on the seat, hands on knees, lean back

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/characters-still-560.png`: the student sits on the bare floor with legs straight out like a doll. `airport/flow-7-boarded-844x390.jpg`: seated passengers float above the bench.
- **Build:** World's sitting fix already puts hips on cushions in the flat. Extend `restFit.ts` to every seat kind the crowd uses (benches, gate seats, train seats, café chairs, bar stools), with three sit variants in content (upright, slouch, legs crossed) chosen by personality. Ground sit gets its own clip (knees up, arms round them).

### CH-13. Eating that reads: bite, chew, swallow, crumbs

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** film 1's kitchen gags; the `eat` clip is a hand-to-mouth loop with no jaw.
- **Build:** a `chew` uniform in the face shader that animates the mouth line (open 0.3, close) at 3 Hz during `eat`; cheeks puff 6 % (scale the `headfront` joint X) on each bite; a crumb particle burst (12 instanced quads in the food's colour) on the bite frame; the sauce/crumbs/toothpaste smears from Lane C's idea list. Sound `munch` already exists.

### CH-14. Talking: jaw flap synced to the ElevenLabs lines

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** the films use ElevenLabs voices; faces only change expression per line, and the mouth does not move with the words.
- **Build:** at build time run an amplitude envelope (RMS at 60 Hz) on each voice file in `tools/audio/` and write `visemes.json` beside it (open amount per frame plus three vowel shapes from a cheap formant estimate). The face shader gets `mouthOpen` and `mouthShape` uniforms; `faceDriver.ts` reads the envelope at the scene clock. The babble voices in game can use their own synthesised envelope, which is already known in `audio/synth/voice.ts`.

### CH-15. Gesture while talking, by line type

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/apartment-still-24s.jpg`: the excuse "Food poisoning doesn't respect office hours" is delivered with arms at the sides.
- **Build:** tag each line in the comedy scripts with a delivery (`excuse`, `accuse`, `deadpan`, `brag`, `plead`, `explain`) and map each to a gesture set (open palms, finger point, arms folded, chest thump, hands together, counting on fingers via the paw morph). The stager plays the gesture on the line's first stressed word (from the viseme envelope peak). Data in `packages/content/src/comedy/perform.ts`.

### CH-16. Reaction chains with timing offsets

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: a raccoon slips into a snow pile and the passer-by on the right keeps walking without a glance.
- **Build:** already proposed in IDEAS (15 Dec, Lane C 1) and still not built. In `packages/sim/src/comedy/director.ts` broadcast a `ComedyEvent` with a position and a size; every raccoon with line of sight inside 12 m picks a reaction from his temperament (`temperament.ts`): double take, laugh, film it, help up, ignore. Delays seeded 0.2 to 0.9 s so a crowd reacts in a ripple. The reacting raccoon turns his head first, then body.

### CH-17. The double take and the slow burn as standard clips

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `double-take` exists in `clips/keys.ts`; the films use it once. The slow burn (a held stare that turns into anger over 2 s) does not exist.
- **Build:** add `slow-burn` (head turns 0.6 s, hold, brows lower over 1.5 s, one eye twitch), `spit-take` (drink, spray particles, cough), `deadpan-to-camera` (turn head to the camera, hold 1 s, blink once). Author as key poses with face tracks. These three carry most of the library's punchlines.

### CH-18. Pratfalls with real weight: slip, trip, bump, sit-miss

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: the slip lands into a blob of snow and the body reads as a stiff plank.
- **Build:** four fall clips keyed with anticipation, arms windmill, contact squash (spine compress 15 %), a bounce and the "I meant that" recovery. A head-follow spring so the head lags the body on impact. A dust or snow puff and a `thud` on contact frames. Tail whips on the fall (needs CH-01).

### CH-19. Hug, high five and hand-over with contact that holds

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** DECISIONS (Lane C round 2) fixed paws meeting; contact still drifts when two raccoons of different heights duet.
- **Build:** in `scene/duet/duetStage.ts` add a contact solve: on the contact frame, compute both paws' world positions and IK the shorter partner's arm to meet the taller's paw midpoint, held for the contact window. Scale the approach distance by the two `build.height` values.

### CH-20. Three-way duets (thief, catcher, latecomer)

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** the founder's gate asks for three raccoons interacting; duets are two-person only.
- **Build:** already listed (IDEAS, 15 Dec, Lane C 5). Generalise `social/duets.ts` from `a`/`b` to `parts[]` with marks relative to the first part, and a `cue` per part. First three: kitchen catch, last-slice standoff (two grab, third eats it), group selfie.

### CH-21. Clothing that moves: shirt hem and shorts follow the hips

- **Size** M · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `style-frames/apartment-still-24s.jpg`: the yellow shirt is painted onto the body and deforms like skin.
- **Build:** this is baked into the mesh, so do it cheaply: a vertex-shader sway on vertices tagged by the garment mask (hem band), offset by hip velocity, 1 cm amplitude. No cloth sim.

### CH-22. Accessories that sit right on every head

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the Boss's glasses intersect the fur at the temples; `hud/v2-status-open-844x390.jpg`, the arm of the glasses pokes out as a yellow spike.
- **Build:** a per-model `wearSockets.ts` offset table (temple width, brow height) measured from each model's head bounds; an automated check that renders each worn item on each model at three angles into a contact sheet (`tools/faces/` already shoots sheets) and fails if any item's vertices sit inside the head hull by more than 3 mm.

### CH-23. Character lighting: a soft key and rim on every raccoon, everywhere

- **Size** S · **Impact** High · **Lane** C (with every place lane) · **Round** film
- **Seen:** `recommendations/01-front-door-844x390.jpg`: the cast is backlit by the sun and reads as dark silhouettes; `airport/service-844x390.jpg`.
- **Build:** a `CharacterLight` component: one shadowless directional light on layer 2 only (characters), positioned 30° off the camera, intensity from the scene's exposure, plus the fresnel rim from CH-02. This is the film and game trick for keeping heroes readable in any set.

### CH-24. Contact shadows under every raccoon

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/01-front-door-1440x900.jpg`: the cast floats on the pavement at dusk; shadow maps miss small feet.
- **Build:** a blurred radial decal (one instanced quad, multiply blend) under each foot, sized to the foot and faded by foot height; on phones, instead of shadow maps for characters.

### CH-25. Breath you can see in the cold

- **Size** S · **Impact** Medium · **Lane** C (with A) · **Round** film
- **Seen:** `style-frames/city-1-chat.jpg`: snow is falling and nobody breathes out; TODO lists "breath" under winter but the shot has none.
- **Build:** a small particle puff (8 soft sprites, 0.6 s) at the `headfront` joint on each breath cycle from `motionLife.ts`, only when `season=winter` and outdoors; larger on speaking lines.

### CH-26. Shiver, stamp feet, hands in pockets in winter

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `style-frames/city-1-chat.jpg`: raccoons stand in snow in T-shirts and sandals as if indoors.
- **Build:** a `cold` idle set (shiver, rub arms, stamp, blow on paws) triggered outdoors in winter; and a winter wardrobe default (scarf, beanie, puffer) from the existing accessory kit when going out, which is itself a gag for the Freeloader (sandals in the snow, toes curling).

### CH-27. Sleep that looks like sleep

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `mend/03-in-bed-844x390.jpg`: patients lie on top of the bed, arms out in a T, like a dropped doll.
- **Build:** three sleep poses (curled on side, on back with paw on belly, face down with one leg out) in `bedClip.ts`; the duvet (`duvet.ts`) drawn over the body to the chest; a slow breath scale on the chest; snore Z particles only in comedy scenes (#122).

### CH-28. Personality idles on the roster line-up

- **Size** S · **Impact** High · **Lane** B (film 1) with C · **Round** film
- **Seen:** `style-frames/characters-still-560.png`: the cast stands like a team photo with no character.
- **Build:** each raccoon's "signature move" (Boss: finger guns, Freeloader: pats belly, Gym Bro: double bicep, Night Owl: yawns and puts glasses on, Bill-Payer: adjusts lanyard and checks receipt) authored as one key-pose clip and used in the TV line-up (THREE-FILMS film 1), the character select hover, and the win screen.

### CH-29. A real 3D turntable in the character select

- **Size** M · **Impact** High · **Lane** B (screens) with C · **Round** film
- **Seen:** `recommendations/03-create-844x390.jpg`: the preview is a still portrait; picking an accessory updates a flat picture.
- **Build:** a small R3F canvas in the creator's left card with the chosen GLB, its signature idle (CH-28), a slow auto-turn and drag-to-spin; worn items applied live through `WornItems`. Load the model on hover of the roster tile so the switch is instant; a portrait shows while it loads.

### CH-30. One reference sheet per raccoon, checked by eye each week

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** the cast varies in finish: the Boss's fur is shingled, the Bill-Payer's is soft (`style-frames/characters-still-560.png`).
- **Build:** `tools/faces/turnaround.ts` renders front, three-quarter, side and back plus three expressions for all twenty raccoons into `docs/screens/characters/turnaround-<id>.jpg`; the coordinator compares them in one grid. The model with the weakest finish is the next one fixed.

### CH-31. Crowd raccoons that are not clones

- **Size** M · **Impact** High · **Lane** C (with A) · **Round** film
- **Seen:** `recommendations/22-mall-foodcourt-844x390.jpg` and `city/golden-game-row-844x390.jpg`: repeated orange raccoons in the same outfit stand side by side.
- **Build:** in the crowd spawner give every instance a seeded variation: fur tint shift ±8 % hue and ±10 % value (a per-instance uniform), height ±6 %, girth ±8 %, one of four outfits per crowd model, a random accessory (40 %), and a never-adjacent rule for identical looks. Data in `packages/content/src/people/`.

### CH-33. Staff uniforms that say the job at a glance

- **Size** M · **Impact** High · **Lane** C (with each place lane) · **Round** film
- **Seen:** `airport/security-844x390-v2.jpg`, `mend/02-waiting-844x390.jpg`: staff wear the same clothes as customers, so the airport and hospital look unstaffed.
- **Build:** a uniform kit in `garments.ts`: hi-vis vest, airline jacket with neck scarf, security polo with radio, nurse scrubs, chef whites and hat, barista apron, bouncer black with earpiece, train guard cap. Each `atwork/workers.ts` role names its uniform. Painted from the existing garment texture atlas so it costs no new draw call.

### CH-34. Props held properly: phone, tray, suitcase, coffee

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** `airport/flow-7-boarded-844x390.jpg`: travellers board with nothing in their paws; the airport has no wheeled suitcase anywhere.
- **Build:** extend `CarriedThing.tsx` with attach points (right paw, left paw, both, under arm, pull behind) and a prop table in content: phone, coffee cup, tray, shopping bag, wheeled case (pulled with the arm back and the case trailing on a spring), backpack, pizza box. The crowd spawner gives 60 % of airport people a case and 40 % of mall people a bag.

### CH-36. Brows that are fur, not white paint strokes

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `recommendations/08-faces-1440x900.jpg`: on the Boss the brows are bright white strokes with torn edges that read as stickers on the fur; behind his fully opaque lenses there are no eyes at all, so "sleepy", "asleep" and "neutral" look the same.
- **Build:** draw brows in the fur's own light tone at 70 % (not pure white), with a soft 2 px feathered edge and a slight emboss (offset darker copy below) so they sit in the fur; add a brow "furrow" line between them on angry and frustrated. For opaque-lens raccoons, let the lenses carry the eyes on close-ups (CH-04), and give sleepy a head droop and a slow nod (CH-06) since the eyes cannot.

### CH-38. Personal space: raccoons never pass through each other

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `recommendations/09-showcase-1440x900.jpg`: the Bill-Payer's forearm passes through the student's shoulder; in `style-frames/characters-still-560.png` the Boss's arm is inside the space of the raccoon beside him.
- **Build:** a capsule-pair separation pass in the stager and the crowd (radius from `build.girth` plus the arms' reach while a gesture plays), run after blocking: push the lighter-girth raccoon out along the line between them. For posed group shots, a check in `tools/faces/` that renders the arm and torso bounding volumes and fails on overlap.

### CH-39. Glasses sit on the nose, eyes sit behind the lens

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/09-showcase-1440x900.jpg`: on the Freeloader the painted eyes appear on the lens plane, in front of the head; on the Bill-Payer the frames sit low on the muzzle and cut the eyes in half.
- **Build:** in `wearSockets.ts` lift the eyewear socket per model so the lens centre aligns with the painted eye centre (`FACE_DRAW` knows it); draw the eyes on the head and give the lens a parallax offset (eyes drawn 4 mm behind the glass plane) so they shift slightly with view angle.

### CH-32. Children, elders and couples in the crowd

- **Size** L · **Impact** High · **Lane** C · **Round** later
- **Seen:** every crowd shot: every raccoon is an adult of the same age. A living city needs a family with a kit on a scooter, an elder with a cane, a couple holding paws.
- **Build:** `youngBody.ts` exists: build a kit body (0.65 scale, bigger head ratio) and an elder body (stoop, cane prop, slower walk via CH-09). A `group` concept in the crowd sim: two to four agents walking together with shared targets, a couple linking paws (CH-19 contact). Parents stop when a kit stops.

### CH-35. Emote wheel faces carried into multiplayer

- **Size** S · **Impact** Medium · **Lane** C · **Round** later
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the emote button exists, but emotes are icons over the head, not faces.
- **Build:** each emote sets the sender's face and posture (CH-06) for 3 s and plays a short clip, synced over the network as one byte (`emote id`) in the pose message.

### CH-37. Labels in the face sheet are unreadable

- **Size** S · **Impact** Low · **Lane** C · **Round** later
- **Seen:** `recommendations/08-faces-1440x900.jpg`: purple 11 px labels over brown fur.
- **Build:** put labels in a cream strip under each cell in `dev/FaceSheet.tsx`; it is the sheet the founder is shown.

## 3. The title, the front door and the character select

### TF-01. Make "Start your life" the one gold action

- **Size** S · **Impact** High · **Lane** B (Screens work) · **Round** film
- **Seen:** `recommendations/01-front-door-844x390.jpg`: the key action is cream, the same weight as the menu below it. Known in TODO, still open.
- **Build:** in the welcome v2 stylesheet set the button to the `--v2-gold` token with `--v2-on-gold` text, a 1 px inner highlight and a soft gold glow on focus; pressed state darkens 8 %; the arrow nudges 4 px right on hover/press.

### TF-02. Glance cards never truncate

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/01-front-door-844x390.jpg`: "Keys on the mat. Nob…" and "Your first night starts …".
- **Build:** allow two lines (`-webkit-line-clamp: 2`), or shorten the copy in `content/welcome.ts` to fit 28 characters ("Keys on the mat." / "First night tonight."). Add a vitest that measures every glance line against the card width at 780 px.

### TF-03. Kill the dark gutter at the right and bottom edges

- **Size** S · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/01-front-door-1440x900.jpg`: a 22 px black strip down the right edge and a 12 px strip along the bottom; at 844x390 a dark band at the right too. It reads as a broken page.
- **Build:** the title canvas is sized from a value that excludes the scrollbar or a safe-area padding. Make the canvas wrapper `position: fixed; inset: 0` and size the renderer from `ResizeObserver` on that wrapper; `overflow: hidden` on `html, body`. Add an e2e check: the pixel at (width-2, height/2) is not pure black.

### TF-04. The wordmark in the locked style

- **Size** M · **Impact** High · **Lane** B (Screens) with the identity board owner · **Round** film
- **Seen:** `recommendations/01-front-door-844x390.jpg`: the ROOMATE logo is chunky gold letters with a brown ribbon and a crown, the old cartoon identity; the menu beside it is the new clean glass look. Two eras on one screen.
- **Build:** keep the identity (gold, cream, the crown) and redraw it as a refined lockup: a semibold geometric wordmark with a subtle gold gradient and a thin crown mark above the second O; the subline "Life in the Trenches" in small caps tracking 8 %. Export SVG; used on the title, the loading card, the film end card and the app icon.

### TF-05. Bring the cast forward and light them

- **Size** S · **Impact** High · **Lane** B (Screens) with C · **Round** film
- **Seen:** `recommendations/01-front-door-844x390.jpg`: three raccoons huddle at the far right edge, half-cut, backlit into dark silhouettes, overlapping each other.
- **Build:** move the cast to the right third at a third of the frame's height, spaced 0.9 m apart, facing the camera at 30°; each plays a signature idle (CH-28); CH-23's character light so faces read; a slow camera drift (2° over 12 s) for parallax. Rotate which three appear by time of day.

### TF-06. A real city across the bay, not grey grids

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `recommendations/01-front-door-1440x900.jpg`: the skyline is flat grey blocks with a window grid; the island is a flat blue dome; the lighthouse a grey stub.
- **Build:** bake a far-city impostor: render City's real tower skins from the title camera into a 2048x512 panorama strip (colour plus a lit-window emissive mask), placed as a curved card at the horizon with aerial-perspective fog. Swap the island for a landform mesh from `districts/Landforms.tsx` with grass and rock. Add 6 tiny lights blinking on the far towers (aircraft warning lights) for life.

### TF-07. Life on the title: a tram, gulls and a passer-by

- **Size** S · **Impact** Medium · **Lane** B (Screens) with E · **Round** film
- **Seen:** `recommendations/01-front-door-844x390.jpg`: an empty road, a crossing with no traffic, a still sea.
- **Build:** the coast tram (`coast/Tram.tsx`) crosses every 25 s with the crossing bell and barriers lowering; three gulls on a looping spline; a jogger raccoon passes once a minute; the sea gets the `sea/` water shader with a sun glitter path.

### TF-08. Overhead wires cross the menu

- **Size** S · **Impact** Low · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/02-title-844x390.jpg`: catenary wires run straight through the logo and buttons.
- **Build:** lower the camera 0.4 m or tilt it 3° down so the wires sit above the frame at 844x390; or fade the wires within the menu's screen rectangle.

### TF-09. Character select on the title scene, not a black void

- **Size** M · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/03-create-1440x900.jpg`: a dark console panel floating in black; ART-DIRECTION says "bright and warm, not a dark console menu". WELCOME-V2 already plans "creator on the same scene".
- **Build:** keep the title canvas alive behind the creator, blur it (CSS `backdrop-filter` on the panel), and place the chosen raccoon on the pavement in the scene (CH-29 turntable lives in the world). Panel colours from the warm light tokens.

### TF-10. The creator's empty right column

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/03-create-1440x900.jpg`: the area under Personality and Build is empty from y=320 to y=700.
- **Build:** show the personality's three traits as chips with a one-line comedy example each ("Eats your food. Calls it sharing."), a voice preview button (Lane C's voice, one line) and a small "Who he clashes with" row of two portraits. Fills the column with things that sell the personalities.

### TF-11. Start game in gold, with a name check

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/03-create-844x390.jpg`: "Start game" is an outlined dark button; the one key action is not gold.
- **Build:** gold token, and a disabled state with a short reason while the name is empty or blocked by the chat filter (`social/chatFilter.ts`).

### TF-12. Roster tiles that read on a phone

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/03-create-844x390.jpg`: 40 px portraits of dark raccoons on dark tiles; the Night Owl and the Crypto raccoon are nearly invisible.
- **Build:** a warm radial backdrop in each tile (the raccoon's `accentColour` at 25 %), portraits re-rendered from the face's three-quarter with CH-23 lighting, selected tile gets the gold ring, name on long press.

### TF-13. Accessory icons in the game's own art

- **Size** M · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/03-create-844x390.jpg`: accessories are flat clip-art glyphs (a white dome, an orange cone, a ring) unlike the 3D raccoon beside them.
- **Build:** render each accessory as a small 3D thumbnail with the portrait tool (`tools/portraits/render-portraits.ts`), on a transparent background, 96 px at 2x. One look for every icon that shows a thing you own.

### TF-14. An opening that hooks in five seconds

- **Size** M · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/02-title-844x390.jpg`: the first frame is a static sunset; the founder's motto is not on screen.
- **Build:** a 5 s cold open on first visit only: black, the motto types in ("Slow is smooth. Smooth is fast."), a beat, then a crash and "But living with these raccoons is never smooth." as the scene fades up on the cast mid-gag (one of them dropping a pizza). Skippable with a tap. Same motto as the films.

### TF-15. The rotate card as a little scene, in the new wordmark

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/10-portrait-rotate-390x844.jpg`: a still grey phone icon with a grey skyline, the old chunky wordmark, on near-black; it does not animate. It also offers "Play upright instead", which CLAUDE.md §3 rules out ("only to prove the rotate prompt, never as a layout").
- **Build:** show the Freeloader holding a phone that turns sideways with him (a 2 s loop of the 3D model, or a rendered sprite sheet if the canvas is not up yet), on the warm light background; text "Turn your phone." in the brand type; the new lockup (TF-04). Ask the coordinator whether "Play upright instead" stays; if it does, it belongs in Settings only.

## 4. Flat 3B, room by room

### FL-01. Never show the capsule: hold the curtain until the player is a raccoon

- **Size** S · **Impact** High · **Lane** B (with Systems) · **Status** Lane B will prove the fix in a production build · **Round** film
- **Seen:** `recommendations/04-flat-play-1440x900.jpg`: after 69 s the player in the flat is still a brown capsule; `recommendations/05-frame-flat-844x390.jpg`: two red capsules sit at the dining table in the gate scene. On a slow phone this is what the founder or an investor sees first.
- **Build:** keep `Curtain.tsx` up until `CharacterRig` reports the player's GLB mounted, with a progress line ("Fluffing tails"); for other raccoons replace `CapsuleRig` with a soft blurred silhouette sprite of a raccoon (the portrait's alpha), never a capsule. Add an e2e assertion that no capsule mesh is visible 10 s after the curtain lifts. The street capsule root cause (TODO, Systems) is the same family.

### FL-02. Remove the disabled verb chips that read like debug text

- **Size** S · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/04-flat-play-1440x900.jpg`: right column shows "Nothing of theirs." and "Paws empty." as greyed buttons beside "Hello" and "Wind up".
- **Build:** in `hud/actionPanel.ts` hide unavailable verbs entirely unless they teach something; if a verb is kept, show it as a tooltip on long press, not as a disabled row.

### FL-03. The floor's pale discs and dither ghosts

- **Size** S · **Impact** High · **Lane** B · **Round** film
- **Seen:** `recommendations/04-flat-play-1440x900.jpg`, `flat-3b/ref16-low-kitchen-phone.jpg`: big pale circles and lozenges across the oak floor (painted light pools plus the near-wall dither fade showing through).
- **Build:** DECISIONS already turned painted pools off in staged scenes; turn them off in play too and replace them with a light-cookie on the downlights (a soft radial texture on the spot light's `map`), cheap on phones. Restrict the dither fade to the walls that block the camera, and use a blue-noise dither with temporal jitter plus a 2-frame blur so it reads as a soft fade, not a screen-door.

### FL-04. A view out of every window

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the living-room window shows a flat pink wall and a green blob; `flat-3b/ref16-low-bedroom-phone.jpg`: the bedroom window is solid white.
- **Build:** one parallax-interior window shader (`WindowView`): a cube-map of the city rendered from the flat's real position at four times of day (bake with the existing render tools), sampled with the view direction so it parallaxes; winter adds the falling snow layer (`WinterView`). One 512 cube per time of day, KTX2.

### FL-05. The TV that is on, with real content

- **Size** S · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the TV shows a white rectangle in play; in the staged scene it shows a static sunset.
- **Build:** a looping video texture (a 6 s 256x144 clip of an invented cooking show, a football match with invented teams, or a nature film, all made in-game from our own scenes) on the screen with an emissive boost, a flicker of light onto the sofa (a point light modulated by the video's mean colour). Off by default when nobody watches; a remote prop to switch it (feeds CO-01 #118).

### FL-06. Kitchen props at real scale

- **Size** S · **Impact** High · **Lane** B · **Round** film
- **Seen:** `flat-3b/ref16-low-kitchen-phone.jpg`: a giant green bottle and a bowl of three toy-coloured balls on the counter, both about twice real size and in toy colours; the counter is a blank white slab.
- **Build:** run a scale audit: every prop's bounding box against a real-size table in `packages/content/src/furniture` (bottle 0.3 m, bowl 0.25 m); fail the test on more than 20 % off. Replace the toy bowl with a fruit bowl model from the gallery (CC0). Dress the counter: kettle, toaster, knife block, chopping board, a tea towel on the oven handle, a spice rack.

### FL-07. Wardrobe and bedroom built from real models

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `flat-3b/ref16-low-bedroom-phone.jpg`: the wardrobe is a code box in two oranges; the bed is clean but empty; the pinboard has blank notes.
- **Build:** a Meshy or Poly Haven wardrobe in oak with handles; bed with a throw, a book and a phone charger on the bedside table; pinboard notes with tiny real text (a rota, a takeaway menu, a "Who took my charger" note) as one atlas texture; a laundry pile and slippers by the bed. Every bedroom says who sleeps there (CO-related: the Gym Bro's dumbbells, the Night Owl's blackout blind and energy drinks).

### FL-08. Per-roommate bedrooms that tell character

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** the same bedroom dressing is used for every roommate.
- **Build:** a `BEDROOM_DRESSING` table keyed by personality in `content/apartment`: Freeloader (pizza boxes, unmade bed, borrowed items with other people's name stickers), Bill-Payer (filing box, labelled drawers, calendar), Gym Bro (bench, protein tubs, mirror), Night Owl (three monitors, blackout curtain, mugs), Boss (a framed photo of himself, an office chair as a throne). Drawn from a shared prop kit so it costs few new assets.

### FL-09. Bathroom with steam, a queue door and a mirror

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** no bathroom shot in the current screens at the new look; film 1 plans "the bathroom queue".
- **Build:** tiled walls (ambientCG tiles), a shower with glass and a steam particle volume, a fogged mirror (a mirror shader with a fog mask that wipes where a paw passes), toothbrush cups (one per roommate, one with too many brushes), a towel rail, a bath mat; the door with a lock state shown by a small red/green indicator for the queue (CO-08).

### FL-10. Hall: post, shoes, keys, the rota board

- **Size** S · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `recommendations/04-flat-play-1440x900.jpg`: the entrance has a mat, one pair of slippers and a cork board with blank notes.
- **Build:** a shoe pile with each roommate's footwear (the barefoot rule still holds indoors; shoes by the door make that read), a key bowl, letters on the mat driven by the sim's post (bills in red envelopes), coat hooks with each roommate's coat, and the chore rota board (CO-07).

### FL-11. Lived-in mess that follows the sim

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `recommendations/05-frame-flat-844x390.jpg`: the flat is showroom clean except for the scene's pizza box.
- **Build:** `sim/life/livedIn.ts` exists. Drive visible mess from it: dishes pile in the sink by day since last wash, a laundry pile grows, crumbs decals on the counter, takeaway boxes stack, a sock on the lamp. Three mess levels per room, swapped as props, so the flat tells the story of the week at a glance.

### FL-12. Ceiling, light fittings and practical lights everywhere

- **Size** S · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `recommendations/05-frame-flat-844x390.jpg`: good lamp pools in the staged scene; in play (`04-flat-play`) the lamps are off at 14:00 and the room reads flat.
- **Build:** in daytime let the windows be the key light (a rect-area light per window, the sky colour) so the room has a direction; at dusk lamps switch on one by one as roommates enter rooms (sim knows who is where).

### FL-15. Sunglasses off indoors by default

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the Boss wears black sunglasses inside at home; faces can not act.
- **Build:** keep the approved look outdoors; indoors, the eyewear slot swaps to the raccoon's "home" variant (sunglasses pushed up on the head, which is itself character). A rule in `WornItems` by place kind. Ask the founder before shipping, as the look is approved.

### FL-16. Furniture you can tell is used

- **Size** S · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `flat-3b/ref16-low-living-beside-ref-phone.jpg`: the sofa is perfect; the reference has throws, cushions at angles and a book left open.
- **Build:** a "dressing pass" prop list per furniture piece in content (`livedIn`): cushions rotated randomly ±15°, a throw on one arm, a book face-down, a mug ring decal on the coffee table, a phone charger cable to the socket.

### FL-17. The flat's soundscape by room

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** one `home-radio` zone covers the flat.
- **Build:** per-room beds: kitchen (fridge hum that stops when the door opens, a drip), bathroom (fan, reverb), living (traffic through the window, louder near it), bedroom (clock tick at night). Reverb send by room size.

### FL-18. The cutaway camera never cuts a raccoon's head off

- **Size** S · **Impact** Medium · **Lane** B (with Systems) · **Round** film
- **Seen:** `flat-3b/ref16-low-kitchen-phone.jpg`: the player raccoon fills the centre of the frame, close and overexposed, and blocks the kitchen.
- **Build:** frame the player at the lower third, not the centre; push the camera back 0.6 m in rooms wider than 4 m; clamp exposure on the character with the CH-23 light rather than the room exposure.

### FL-19. Morning, day, dusk and 3am looks as one cycle

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `NIGHT_HOME` and `DAY_HOME` exist for staged scenes; the play clock does not blend between them.
- **Build:** blend `HomeLightLook` presets by the sim hour (sun angle through the windows, colour temperature, lamp states) every sim minute, so a play session shows the morning light move across the floor.

### FL-13. A balcony with the city behind it

- **Size** M · **Impact** Medium · **Lane** B · **Round** later
- **Seen:** a `flat-balcony` sound zone exists; no balcony in the screens.
- **Build:** a small balcony off the living room with two chairs, a dead plant, fairy lights and the real street below (the hero corner from above). A great spot for the "phone call on the balcony" and smoke-out-the-window gags, and a film 1 transition shot from inside to the city.

### FL-14. The front door of the flat: a peephole and a knock

- **Size** S · **Impact** Medium · **Lane** B · **Round** later
- **Seen:** `recommendations/04-flat-play-1440x900.jpg`: the flat door is a plain dark slab.
- **Build:** door with a peephole, chain, number plate "3B", a doormat with a pun; knock sound and a peephole view (a fisheye post-process of the landing) when a raccoon checks who is there. Visitors (CO-related #74, #65) arrive here.

## 5. The three films (what investors see)

### FI-01. The TV line-up: a real tunnel, spotlights and lower thirds

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `style-frames/characters-still-300.png` and `-560.png`: the current character film is shot in a bare room with a purple wall, a blank counter and a yellow disc on the floor. That set is the toy look the art direction bans, and it is the first thing film 1 shows.
- **Build:** a dedicated `LineupStage` set: a dark tunnel mouth with concrete walls (ambientCG), a floor with a painted pitch-side line, two follow spots with volumetric cones (a cone mesh with a soft additive gradient), haze, camera flashes from the sides (point lights pulsing). Each raccoon walks out on a dolly track to a mark, does his signature move (CH-28), the lower third slides in (name, role, a stat line like "Rent paid on time: 0 %"), one voiced line, close-up on the expression. Twelve seconds each, five raccoons, one minute.

### FI-02. The aerial zoom-in shot kit

- **Size** M · **Impact** High · **Lane** A builds the kit; B, D, E use it · **Round** film
- **Seen:** THREE-FILMS asks for 6 to 7 s aerial zoom-ins into each key place; the films have none yet.
- **Build:** a `DroneShot` spline preset: start at 220 m, ease to 25 m over 6.5 s on a curved path with a 15° bank, the target held at the frame's golden point, aerial perspective fog falling off as it descends, a slight shake under 30 m. A `film` param picks the place. Reuse for in-game district arrivals (IDEAS) so the film and the game share the shot.

### FI-03. Transitions with identity

- **Size** S · **Impact** High · **Lane** B (shared kit) · **Round** film
- **Build:** three branded transitions in the film tool: a raccoon-tail wipe (a stylised tail swish mask), a phone-screen push (cut through the phone's screen into the next place), and a match cut on a door. Used between every major section.

### FI-04. A visible thumb on the gameplay shots

- **Size** S · **Impact** High · **Lane** B · **Round** film
- **Seen:** THREE-FILMS asks for gameplay moments with a visible thumb on the controls.
- **Build:** a semi-transparent stylised thumb sprite (our own drawing) composited in the film tool over the joystick and action buttons, driven by the same input log that moves the raccoon, so the thumb motion matches the movement. A phone bezel frame around the shot at 844x390 makes it read as "this runs on a phone".

### FI-05. Expression close-ups on every punchline

- **Size** S · **Impact** High · **Lane** B, A, E · **Round** film
- **Seen:** `style-frames/apartment-still-24s.jpg`: the punchline is played on a medium shot where the face is a few pixels.
- **Build:** in each film's shot list, mark every punchline with a `closeup` cue: the camera eases to a 35° three-quarter at head height with a 70 mm equivalent lens, depth of field on, the lens reveal from CH-04, held 1.2 s.

### FI-06. Re-shoot the characters film set first

- **Size** S · **Impact** High · **Lane** B · **Round** film
- **Seen:** `style-frames/characters-still-560.png`: the purple sofa and yellow disc are banned palette (VISUAL-REBOOT §2.4).
- **Build:** move the character showcase into Flat 3B's living room at golden hour (or FI-01's tunnel). Do not send any frame with the old room.

### FI-07. The film's colour pipeline

- **Size** S · **Impact** Medium · **Lane** B (shared) · **Round** film
- **Build:** render the films in linear with a fixed per-film LUT, a gentle film grain (0.03) and a 2.39:1 letterbox only on cinematic shots (gameplay shots stay 16:9 with the phone frame). The grade differences between places become intentional.

### FI-08. Film 3's airport sequence needs the plane interior

- **Size** L · **Impact** High · **Lane** D · **Round** film
- **Seen:** no cabin exists in code (no cabin interior anywhere under `world/airport/aircraft`); boarding ends at the gate desk (`airport/flow-7-boarded-844x390.jpg`).
- **Build:** see AP-14 below. Film 3's seat fight, window-blind war and take-off through the window all need it.

### FI-09. The founder's motto card as a designed title

- **Size** S · **Impact** Medium · **Lane** B (shared) · **Round** film
- **Build:** one animated motto card for all three films: the words appear one by one in the brand type, "never smooth" wobbles (a small shake on those two words), and a raccoon paw knocks the period off the end. Same card opens the game on first visit (TF-14).

### FI-10. An end card that asks for something

- **Size** S · **Impact** Medium · **Lane** B (shared) · **Round** film
- **Build:** the ROOMATE end card with the logo (TF-04), "Play in your browser" and a QR code to the demo, plus a 3 s montage of the five raccoons' faces.

### FI-11. Shot review checklist before any film goes out

- **Size** S · **Impact** High · **Lane** coordinator · **Round** film
- **Build:** for each film, a frame grab every 3 s into a contact sheet, checked against ART-DIRECTION's three questions and this list's "never" items: no capsule, no purple panel, no grey box, no white window, no floating sitter, no clipping glasses, no empty HUD slot, no truncated text. One sheet per film in `docs/screens/films/`.

## 6. Comedy as systems (from the founder's library)

The comedy runtime is real (`packages/sim/src/comedy/`, `apps/client/src/comedy/`), but the content is thin: `wave1.ts` authors 17 bits, `kitchen3am.ts` 6, the street story 1, against 130 scenarios in the library. The fastest way to "a universe that is funny everywhere" is to turn the library into **systems that fire on their own** from the sim's real state, not more hand-directed scenes.

### CO-01. A comedy trigger table: sim state in, library beat out

- **Size** L · **Impact** High · **Lane** B (owns the runtime) with A · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the flat in free play has three raccoons and nothing funny happens unless the directed scene is running.
- **Build:** `packages/content/src/comedy/triggers.ts`: each entry names a library number, a predicate over sim state, a cooldown and a cast rule. Examples: #2 fridge investigator (a raccoon with hunger > 60 opens a fridge that has had no new item for 24 h); #37 bathroom occupation (two raccoons want the bathroom within 60 s); #118 missing remote (the TV is on and the remote prop is not at its anchor); #123 alarm clock war (two alarms set within 10 min). The director in `sim/comedy/director.ts` evaluates the table each sim minute with the seeded RNG and plays the beat through the existing `layBeats`. Start with 20 triggers; the table grows weekly.

### CO-02. Personality reaction matrix for every beat

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** COMEDY-LIBRARY §3 asks that the Boss Lady calls a meeting, the Freeloader denies with food in his mouth, the Gym Bro demands protein, the Influencer films it. In the game the bystanders of `KITCHEN_3AM` react from one short list.
- **Build:** `reactions.ts` already exists: make it a matrix `[eventKind][personality] -> {clip, face, line, consequence}` covering the eight event kinds the library uses most (food stolen, mess made, noise, bill due, guest arrives, someone falls, something breaks, someone lies). Test that every personality has an entry for every kind.

### CO-03. The five-way choice after being caught, everywhere

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** the five-way `ChoiceSheet` exists (interface v2) but only the 3am scene uses it.
- **Build:** any beat tagged `caught` (stealing, lying, skipping a chore, breaking something) offers the library's §4 five options: apologise, excuse, blame someone, run, make amends. Each option carries a consequence in content (relationship ± with the victim, sanity, cash, a memory in `ai/memory.ts` so the victim brings it up later). The excuse option draws from a per-personality excuse pool written in the library's voice.

### CO-04. Callbacks: the flat remembers and brings it up

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `sim/comedy/callbacks.ts` exists; in play, nothing refers back to an earlier gag.
- **Build:** after a caught beat, write a `grudge` memory with a weight. On later social moments (dinner, bills meeting, a new theft) a roommate with a grudge says a callback line ("Like the pizza. Tuesday. I remember."). One callback line per beat kind per personality in content. Callbacks are cheap and make the comedy feel written.

### CO-05. Fridge ownership labels and the food-theft economy

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `recommendations/05-frame-flat-844x390.jpg`: the fridge is stocked but nothing belongs to anyone.
- **Build:** items in `packages/sim/src/larder` carry an `owner`. Labelled shelves render a tiny name sticker on the item (decal). Eating someone else's item is a theft event that feeds CO-01, CO-03 and relationships, and moves real coins only if the victim invoices (via the phone, CO-12). #1, #3, #6, #7, #9 and #10 all run on this one mechanic.

### CO-06. The flat group chat that reacts to what really happened

- **Size** M · **Impact** High · **Lane** B (with Screens) · **Round** film
- **Seen:** `phone/` has Flat Chat posts; they are scripted rather than driven by events.
- **Build:** every comedy event writes a post template to the flat thread from the victim or a witness, with the evidence photo (a render-to-texture still from the catch cam): "Who ate my yogurt." with a picture of the Freeloader's sauce face. Templates per event kind per personality in `content/phone/messaging.ts`. Players reply with stickers.

### CO-08. The bathroom queue as a shared-space system

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** film 1's plan has "the bathroom queue"; the sim has reservations (`ai/reservations.ts`) but no visible queue.
- **Build:** when the bathroom is reserved, other raccoons who need it form a queue at the door with escalating idles (tap foot, knock, dance in place, slide a note under the door). The occupant's time inside is a personality stat (Influencer 3x). A knock plays the door sound; the occupant's muffled reply is a voice bark through a low-pass filter.

### CO-10. The fire alarm as a whole-building event

- **Size** M · **Impact** High · **Lane** B (with A for the street) · **Round** film
- **Seen:** #130 and the founder's "burnt toast"; an alarm sound exists in audio (`alarm.mp3`).
- **Build:** cooking past done fills a smoke volume (a soft particle cloud under the ceiling); the alarm sounds, every raccoon in Number 14 evacuates on foot to the street in sleepwear (state-driven outfit), the cook argues the toast is fine on the pavement (directed beat). Neighbours from the other flats appear on the street: instant crowd and a great film moment.

### CO-15. Slapstick physics without a physics engine

- **Size** M · **Impact** High · **Lane** B (with C) · **Round** film
- **Seen:** no object in any shot ever falls, rolls or breaks.
- **Build:** a tiny kinematic "tumble" for props (ballistic arc plus a spin and two bounces, all scripted, deterministic from a seed) for knocked cups, dropped plates, flying laundry, a snowball. CLAUDE.md bans a physics engine, and this needs none. Pair with a break sound and a shard particle burst.

### CO-16. Comedy camera grammar: push-in, whip, freeze-frame caption

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** the directed stager pushes in on some lines; in free play the camera never helps a joke.
- **Build:** three comedy camera moves in `scene/cameraDirector.ts`: a slow push on the reaction (0.6 s), a whip pan to the culprit (0.25 s with motion blur on desktop), and a freeze frame with a caption chip ("The Freeloader. Moments before.") for the catch cam. The director cues them from the beat's tags. A setting can turn them off.

### CO-17. Comic timing rules in the stager

- **Size** S · **Impact** High · **Lane** B · **Round** film
- **Seen:** `style-frames/apartment.mp4`: the beats run on even spacing; jokes land when the line has a pause before the punch.
- **Build:** add `beatBefore` (silence before the punchline, default 0.4 s), `hold` (a reaction held after it, default 0.8 s) and `button` (a small final action, such as the thief taking one more bite) to `DirectedScene` lines. Tune by ear with the founder.

### CO-20. Street comedy beats picked by who is outside

- **Size** M · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: one hand-made beat (#60) per street.
- **Build:** already proposed in IDEAS (Lane A, winter 2). Turn #24 broken slipper, #25 almost-accident, #31 trolley race, #55 snowball war, #59 snowman, #115 lost tourist into street triggers (CO-01) on the street table.

### CO-22. Self-checkout confusion (#30) as the mall's signature gag

- **Size** M · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `recommendations/23-mall-supermarket-844x390.jpg`: tills exist, no self-checkout.
- **Build:** a self-checkout prop with a screen texture that shows "Unexpected item in the bagging area." on a 1 in 4 chance per scan, a raccoon pose of growing frustration (CH-17 slow burn) and an assistant who walks over and fixes it with one tap. Played for real coins.

### CO-07. A chore rota that is gamed, and the cleaning inspector

- **Size** M · **Impact** High · **Lane** B · **Round** later
- **Seen:** library D (#34 to #43); the game has chores but no rota on the wall and no cheating.
- **Build:** a rota board prop in the hall (rendered from sim state). A raccoon can "fake complete" a chore (#38): it ticks the board but leaves a visible mess flag that a roommate with the `inspector` trait checks with a white-glove clip (#42). Consequence chips through `ConsequenceChips.tsx`.

### CO-09. Noise complaints from the neighbours

- **Size** M · **Impact** Medium · **Lane** B · **Round** later
- **Seen:** #86, #13; the flat has a speaker, TV and party states but no neighbour.
- **Build:** a noise level per room in the sim (sum of sources), a neighbour with a patience meter; past a threshold the ceiling thumps (sound plus a little dust from the ceiling light), then a note under the door, then the landlord calls (phone). Ties into eviction risk.

### CO-11. Power cut

- **Size** S · **Impact** Medium · **Lane** B · **Round** later
- **Seen:** #62; the flat's lighting is data-driven (`HomeLightLook`), so this is cheap.
- **Build:** a city event switches the building's lights to off, the fridge light off, phone torches on (a spot light per raccoon holding a phone), candle props. Raccoons bump into furniture (a stumble clip) and someone screams at a coat. Ends with lights back on mid-scare.

### CO-12. Invoices, IOUs and the receipt-keeper

- **Size** M · **Impact** High · **Lane** B · **Round** later
- **Seen:** the Bill-Payer's tagline is "Keeps the receipts", but there are no IOUs in the sim.
- **Build:** a real IOU ledger in `sim/economy`: anyone can invoice a roommate from the phone for a stolen item or a shared bill. Unpaid IOUs age; the Bill-Payer's phone shows a red badge per debtor. Settling is a real transaction, never faked (CLAUDE.md §0).

### CO-13. The landlord's inspection as a panic-tidy mini game

- **Size** M · **Impact** High · **Lane** B · **Round** later
- **Seen:** the landlord's whereabouts and an inspection state exist (Systems, 15 Dec); nothing happens in the flat when an inspection is due.
- **Build:** a 90 s warning message in the group chat, then every raccoon runs to hide mess: stuff things in the wardrobe (which bursts open when the landlord opens it, #40 style), hide the dog, spray air freshener. The landlord walks a fixed route and scores what he sees. A natural three-player co-op moment.

### CO-14. The pet as a chaos agent

- **Size** L · **Impact** High · **Lane** B (the dog is still missing) · **Round** later
- **Seen:** library B (#11 to #22) is the largest single section and the dog does not exist yet (TODO: waiting on a download).
- **Build:** while the dog model waits, ship the cat (`CatRig.tsx` exists) as the chaos agent with the same behaviours: steals food from counters, knocks things off shelves while making eye contact, sleeps on the warm laptop, sits in the box not the bed. The behaviour tree in `sim/pet` drives a `mischief` need. Swap the dog in later on the same tree.

### CO-18. Clip it: auto-capture the last 8 seconds of any comedy beat

- **Size** M · **Impact** High · **Lane** B (with Screens) · **Round** later
- **Seen:** `ClipIt.tsx` and `recordClip.ts` exist; the library's final direction says "players share clips".
- **Build:** keep a ring buffer of the last 8 s of the sim's replay state (positions, clips, faces: tiny), and on "Clip it" re-render it through the frame-stepped film path into a 720p vertical-safe MP4 with the beat's caption and the ROOMATE end card. The share sheet uses the Web Share API.

### CO-19. A nightly episode recap: "Previously, in Flat 3B"

- **Size** M · **Impact** High · **Lane** B · **Round** later
- **Seen:** `?recap` dev page exists.
- **Build:** at the start of each session, a 10 s recap of the three biggest comedy events of the last day (ranked by witnesses and consequences), played from the replay log with captions, with an episode title generated from templates ("The One With the Missing Milk"). The interface v2 episode-title chip already exists.

### CO-21. Shop staff who know you (#27)

- **Size** S · **Impact** Medium · **Lane** A (corner shop) and B (mall) · **Round** later
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg`: the shopkeeper says the same line to everyone.
- **Build:** shopkeepers keep a per-player memory (visits, thefts, unpaid). Lines escalate: "Morning." / "You again." / "Pockets. Out." The theft record comes from the sim, never invented.

## 7. The hero corner, the city streets, the market and the square

### CI-01. The market stall keepers are placeholder shapes

- **Size** S · **Impact** High · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-1440x900.jpg`: both stall keepers are a dark box body with an icosahedron for a head. On any street walk this is the first face a player meets.
- **Build:** the stall's keeper uses the crowd's raccoon models (shopkeeper.glb exists) with a stall apron (CH-33) and a work loop (LU-06: weigh, bag, hand over, wave). If a model is not ready, draw nobody rather than a shape; `MarketStalls.tsx` should never render the fallback in a shipped view.

### CI-02. "Nobody about" on a market street at two in the afternoon

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-1440x900.jpg`: the HUD chip says "Nobody about" and the pavement is empty at 14:02.
- **Build:** the street crowd starts at a density from the hour (a curve in `content/city`), seeded at spawn along the pavements so the first frame is already busy (do not walk them in from the edges). Floor: at least 8 people inside the camera's view on Market Row between 08:00 and 22:00. Test it in `tests/e2e` with a count of visible crowd agents.

### CI-03. Market stalls as real stalls

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg`: the stall is a mustard box with four posts and a flat red roof, the toy look.
- **Build:** a stall kit: timber frame with turned posts, a striped canvas roof with a scalloped edge and sag (a cloth-like mesh, not a slab), crates of produce from the gallery's CC0 food models, price cards in our type, a hanging scale, strings of bulbs that glow after 16:00, a tarp at the back. Five stall kinds (fruit, flowers, bread, cheese, junk) from one kit, data in `content/city`.

### CI-04. Asphalt and road markings at the right scale

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-1440x900.jpg`: the asphalt's stones are pebble-sized at 1.5 m; the crossing bars are too wide and too bright, with no wear.
- **Build:** halve the asphalt texture's tiling scale and add a second, larger macro variation map (oil stains, patching, tyre tracks along lanes). Road paint as decals with a worn alpha mask and 80 % albedo. A zebra crossing gets its two striped poles with flashing amber globes.

### CI-05. Bins, benches and boxes from the street furniture kit

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-1440x900.jpg`: a concrete block and a grey slab stand where a bench and a bin should be.
- **Build:** swap the code primitives for the gallery's street furniture: a cast-iron bin with a liner, a slatted bench with arms, bollards, a post box (invented colour, no national livery), a bike rack with two bikes. Every piece gets snow caps in winter via the existing cover system.

### CI-06. Bus stop and signs that say something

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-1440x900.jpg`: the stop sign shows an unreadable glyph; the departure screens are unreadable smears at any size.
- **Build:** a clear stop flag with the stop's invented name and line numbers; the screens draw large type (3 rows, minutes to the next bus from the sim's transit timetable) on a canvas texture, emissive. Shelter with a timetable poster and an ad panel from the invented brands.

### CI-07. The place label hides under the joystick

- **Size** S · **Impact** Low · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg`: "…e Late Shelf" sits at the bottom-left corner, cut off and partly under the stick.
- **Build:** move the place label into the top status row (or use UI-13's arrival title) and never draw it in the stick's thumb arc.

### CI-08. The tour says "another room" on the street

- **Size** S · **Impact** Low · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg`.
- **Build:** the tour copy reads the place kind: "Drag the stick and walk to the shop." outdoors.

### CI-09. Shopfronts with a lit interior and a person inside

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: the shop windows show painted shelves with no one inside; the café sign is a pictogram on a maroon band.
- **Build:** IDEAS (Lane A, polish 2, 4) proposed shop interiors from the sim. Add a staff member behind each counter (a crowd raccoon at a fixed mark with a work loop) and one or two customers, drawn only when within 25 m. A window reflection layer (a faint env-map term on the glass) so the glass reads as glass.

### CI-10. Snow that reads as snow, not grey blobs

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: the snow pile the raccoon lands in is a lumpy blue-grey blob with bright dots, and the road is a dark smear.
- **Build:** a snow material with subsurface-like wrap lighting (a lighter, slightly blue shadow side), sparkle (a high-frequency glint term at grazing angles), a soft normal map, and a pile mesh with a shovel-cut edge. Road: slush with tyre tracks (a decal strip along each lane) rather than a uniform dark sheen. Footprints from IDEAS (Lane A winter 1).

### CI-11. Cars that park on the road, not the pavement

- **Size** S · **Impact** Medium · **Lane** D · **Round** film
- **Seen:** `city/golden-game-row-844x390.jpg`: the van on the left mounts the kerb; a red shard sticks out of the parked car on the right.
- **Build:** kerb-side parking slots from the road kit with the kerb offset; a test that no parked car's footprint overlaps the pavement polygon. Find the red shard (a tail-lamp lens normal flipped, same family as the bonnet streaks in TODO).

### CI-13. Fog colour that is not pink

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `city/golden-game-row-844x390.jpg`: at golden hour the distance turns to flat pink haze that swallows the far street.
- **Build:** height fog with a lower density and a colour from the sky's horizon sample; a second distance fog for aerial perspective that cools with distance. A golden hour should be warm in the light and cool in the shade, not one pink wash.

### CI-14. The square as a stage: a fountain, a busker and pigeons

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `SquareView.tsx` exists; no square appears in the current film plans' frames.
- **Build:** a fountain with an animated water shader and splash particles, benches round it, a busker raccoon with a guitar (the `musician` model) and a hat with coins, a crowd ring that forms and dissolves, pigeons (LU-13), a flower stall, a café terrace with heaters in winter. Film 2's "market and square" needs this one place to be full.

### CI-15. Street life at the hero corner of Number 14

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: the front of Number 14 is fine in structure, but empty: no bikes, no bins out, no delivery, no lit flat above.
- **Build:** bins out on collection day, a delivery rider waiting at the door (LU and #33), a neighbour shovelling snow, the café's chalkboard, a bicycle chained to the railing with snow on the seat, a cat in the window. Each prop from existing kits.

### CI-16. Street trees and planting with seasons

- **Size** M · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-1440x900.jpg`: one tree at the far end; the Row has no greenery.
- **Build:** street trees in pits with grates every 12 m (landscape kit), bare branches with snow in winter, planters outside cafés. Trees frame every street shot and hide the far LOD edge.

### CI-17. Traffic that behaves: queues, indicators, a horn

- **Size** M · **Impact** Medium · **Lane** D · **Round** film
- **Build:** cars queue at the crossing when a raccoon steps on it (the sim knows), indicate before turning (the lamps support `left`/`right`), a horn when one waits too long, a delivery van double-parked with hazards on. #25 the almost-accident uses this.

### CI-18. Lit windows across the whole street at dusk

- **Size** S · **Impact** High · **Lane** A · **Round** film
- **Seen:** `style-frames/city-2-slip.jpg`: the upper windows of the terrace are dark blue at dusk.
- **Build:** IDEAS (City, Lane A) proposed lit windows switching on over half an hour. Use the hero corner's painted rooms on the facades in shot, with 60 % lit at 18:00 and a few silhouettes moving.

### CI-19. A night street with wet reflections and neon

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Build:** TODO has the night set queued. Key pieces: screen-space reflections or a planar reflection on the wet road on desktop, a cube-map reflection on phones, emissive signs with a bloom threshold that catches only them, and steam from a manhole. Film 2 is "The City Never Sleeps": this look is its poster.

### CI-20. A rooftop vantage for the city film

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Build:** a rooftop above the hero corner with chimney pots, an aerial and two raccoons sharing a drink, looking over the lit city: one establishing shot that sells scale without building more city.

### CI-12. The street sign "spider" on the pavement

- **Size** S · **Impact** Low · **Lane** A · **Round** later
- **Seen:** `city/golden-game-row-844x390.jpg`, right pavement: a dark object with thin legs reads as a giant insect.
- **Build:** identify the prop (likely a bike rack or a planter with a sparse plant at low LOD) and replace or raise its LOD distance.

## 8. The Glasswharf mall

### MA-01. Bring the townsfolk up to the raccoons' finish and to adult scale

- **Size** L · **Impact** High · **Lane** C · **Status** in progress, Lane C · **Round** film
- **Seen:** `recommendations/21-mall-atrium-844x390.jpg`, `mall/highgen-supermarket-844x390.jpg`, `rail/night-concourse-844x390.jpg`: about three quarters of every crowd are townsfolk (by design, `world/life/crowdCasting.ts`), and they are drawn as low-poly cartoon human children with big heads and flat colours, standing beside our polished raccoons. In this survey it is the biggest consistency break, and it is in films 1 and 2.
- **Ruling (coordinator, 15 December):** the townsfolk stay. The founder asked for them by name (DECISIONS, 10 December). Do not cast raccoons only.
- **Build:** Lane C remodels the townsfolk to the raccoons' level of finish: adult proportions and scale (head-to-body about 1:6, not a child's 1:3), real clothing materials with normal and roughness maps (CH-02's pipeline), the same rim and key light (CH-23), and seeded variety (CH-31). Each townsperson keeps their role casting. Retarget the shared clips so townsfolk walk, sit and work with the raccoons' quality. Until a model is upgraded, keep it out of the films' hero frames (crowds behind the action, out of focus).

### MA-02. The player model in the food-court view is broken

- **Size** S · **Impact** High · **Lane** C · **Round** film
- **Seen:** `mall/foodcourt-people-844x390.jpg`: the foreground raccoon is a faceted orange low-poly shape, like the lowest LOD drawn at 1 m.
- **Build:** the LOD picker selects by distance to the camera; in the harness the camera sits inside the near model's bounds and the far model is chosen. Pick LOD by screen-space size, never below the near model for the player or within 4 m.

### MA-03. Shelves that hold products, not coloured blocks

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `mall/highgen-supermarket-844x390.jpg`: gondolas are grey frames with rows of white, green and orange bricks; the checkout is a grey slab.
- **Build:** a product atlas (our own invented packaging: cereal boxes, tins, bottles, jars, crisps; 64 designs on one 2K texture) and an instanced product mesh set (box, can, bottle, jar, bag) placed by a shelf filler in `fitKit.ts` with small random gaps, a few fallen items and price strips. The approved Meshy fixtures (TODO) replace the frames.

### MA-04. A self-checkout bank and a staffed till

- **Size** M · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `mall/highgen-supermarket-844x390.jpg`.
- **Build:** four self-checkouts (CO-22's gag) with lit screens and a staff raccoon in a uniform (CH-33) helping; a staffed till with a conveyor belt that moves items, a card reader and a receipt printer; queue lines from `people/queue.ts`.

### MA-05. The food court kitchen behind the counters

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `mall/foodcourt-people-844x390.jpg`: the dining area is a field of identical tables at the back, with no counters visible; TODO lists a kitchen strip with cooks.
- **Build:** each counter gets a lit back wall with a menu board (invented dishes, our type), a pass with plated food, steam from a pot (particle), two cooks on a work loop (chop, stir, plate, ring a bell), a tray stack and a pager system (a gag when it buzzes for the wrong raccoon).

### MA-06. Escalators that read as escalators

- **Size** S · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `mall/highgen-atrium-844x390.jpg`: the escalators are smooth white ramps.
- **Build:** stepped treads with a moving UV on the step texture, glass balustrades with a black handrail that slides, comb plates with yellow edges, and riders standing still on them (people already ride; add the stand pose).

### MA-07. Big ad screens with invented campaigns that move

- **Size** S · **Impact** Medium · **Lane** B · **Round** film
- **Seen:** `mall/highgen-atrium-844x390.jpg`: a large screen shows a static invented ad.
- **Build:** each screen cycles three 8 s animated ads (video textures rendered in-game: a raccoon in a snack ad, a phone ad, a mall sale) with a soft glow on the ceiling around it. The Influencer appears in one: a comedy payoff for her storyline.

### MA-08. Shop staff at every counter, every shop

- **Size** M · **Impact** High · **Lane** B · **Round** film
- **Seen:** `mall/highgen-atrium-844x390.jpg`: shops are lit and staffed at marks, but staff stand still.
- **Build:** LU-06 work loops for shop staff: fold clothes, restock, scan, greet at the door, walk a customer to a shelf. Fashion staff use a mirror and a rail; the phone shop has a demo table.

### MA-09. The mall's soundscape

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Build:** `mall-atrium` zone gets layers: soft mall music (code-built), the escalator hum, a fountain, distant tannoy ("Would the owner of a red scooter…"), shop doors and a baby crying once in a while. Each shop leaks its own music when you pass.

### MA-12. Remove the stats panel from any film or founder shot

- **Size** S · **Impact** High · **Lane** B · **Round** film
- **Seen:** `mall/highgen-atrium-844x390.jpg` and `highgen-supermarket-844x390.jpg`: the draw-call panel covers a quarter of the frame in shots sent for review.
- **Build:** default `panel=off` in the harness; the panel only on `?panel=on`. The proof scripts pass it explicitly.

### MA-13. The bicycle ride to the mall (film 1)

- **Size** M · **Impact** High · **Lane** B (with D) · **Round** film
- **Build:** the mall's bike racks, a ride sequence on the existing bike (bike sounds exist in `audio/`), helmet worn over the ears (a gag in itself), locking the bike with a comedy fumble, the arrival title (UI-13).

### MA-10. A cinema with a real lobby

- **Size** M · **Impact** Medium · **Lane** B · **Round** later
- **Seen:** the `cinema` view exists in the mall harness.
- **Build:** a popcorn machine with popping particles, invented film posters (our own art), a ticket desk, a queue, and a screen room you can sit in that plays an invented trailer: a date-night setting for #66 the bad date.

### MA-11. Mall life at night: closing time

- **Size** S · **Impact** Medium · **Lane** B · **Round** later
- **Build:** at closing the shutters roll down shop by shop, cleaners take over with floor machines, security walks with a torch, the lights drop to half. A great film 1 transition into the evening.

## 9. The station and the train (film 2)

### TR-01. Commuters on the platform, waiting like commuters

- **Size** M · **Impact** High · **Lane** D · **Round** film
- **Seen:** `rail/night-platform-844x390.jpg`: two trains at the platform and one figure on it. `recommendations/31-rail-concourse-844x390.jpg`: one traveller sits in the whole concourse in the day view; `recommendations/32-rail-platform-844x390.jpg`: at 13:00 there is no train and one passenger on the platform.
- **Build:** a platform crowd from the timetable in `content/rail/waits.ts`: people bunch at the marked door positions a minute before the train, read phones, check the board, one runs down the stairs as the doors close (the chime from SO-04); on arrival a wave of people leaves the doors before boarding starts. Cast raccoons only in the film (MA-01).

### TR-02. The train as a modern train, not green blocks

- **Size** M · **Impact** High · **Lane** D · **Round** film
- **Seen:** `rail/night-platform-844x390.jpg`: the carriages are white boxes with flat green door panels and blue rectangles for seats; no gaps, no bogies, no roof equipment.
- **Build:** a carriage kit: a curved roof with air-con pods, inter-car gangway bellows, bogies with wheels and brake discs below the skirt, doors with windows and a door-open button that lights, a livery stripe and a destination display with the invented line name, windows that show the lit interior (TR-03) with passengers. Doors open with a slide-out-then-across motion.

### TR-03. Inside the train: seats, poles, people, the city sliding by

- **Size** L · **Impact** High · **Lane** D · **Round** film
- **Seen:** `recommendations/33-rail-interior-844x390.jpg` (`rail.html?view=interior`): the seats are blue boxes, the doors flat green slabs, the info screen a black box, and the ceiling a dark flat plane with no lights. There are two poles, no straps, and two passengers.
- **Build:** moquette seats in an invented pattern (a tiling texture), grab poles and hanging straps that sway with acceleration, a route map strip above the doors with the next stop lit, a screen with the next stop, passengers seated and standing, and the city through the windows (the real city moving past at the train's speed, plus night reflections of the interior on the glass). The seat-hog gag (a raccoon's bag on the seat beside him, a look) and the door gag (a tail caught, CH-01) play here.

### TR-04. The concourse floor and the benches

- **Size** S · **Impact** Medium · **Lane** D · **Round** film
- **Seen:** `rail/night-concourse-844x390.jpg`: the floor is a washed-out grey with a blown highlight smear; benches are black boxes.
- **Build:** a polished stone floor (ambientCG) with a roughness map so the downlights reflect as soft pools, not one smear; benches from the street furniture kit (CI-05) with armrests that stop lying down (a gag when the Freeloader tries).

### TR-05. A station that sells tickets and coffee

- **Size** M · **Impact** Medium · **Lane** D · **Round** film
- **Seen:** `TicketMachines.tsx` exists; `rail/night-concourse-844x390.jpg` shows a kiosk far off.
- **Build:** ticket gates that open with a beep and close on the raccoon who follows too close (a gag), ticket machines with screens, a coffee kiosk with a barista loop and a queue, a newsagent, a flower stall by the entrance, a station clock with a moving second hand.

### TR-06. Boards and announcements that drive people

- **Size** S · **Impact** Medium · **Lane** D (with C) · **Round** film
- **Seen:** `rail/night-concourse-844x390.jpg`: the departures board is readable and lit, good; nobody reacts to it.
- **Build:** when a platform is announced, a group in the concourse turns, looks up, and walks to that platform (the board is the cue, as at the airport). A delay announcement causes a ripple of groans (CH-16).

### TR-07. The forecourt: arrivals and departures by road

- **Size** S · **Impact** Medium · **Lane** D · **Round** film
- **Seen:** `rail/night-forecourt-844x390.jpg` (the forecourt view of `rail.html`): a lit facade with an empty pavement in front.
- **Build:** a taxi rank, a bus stop with buses arriving on the transit timetable, bikes in racks, a busker at the entrance and a person running with a case.

### TR-08. A train journey sequence for the film

- **Size** M · **Impact** High · **Lane** D (with A) · **Round** film
- **Build:** a scripted ride: board at the hero station, three stops across town with the platform and the city visible, the next-stop screen updating, the doors at each stop, the arrival at the station for the night quarter. A drone shot (FI-02) of the train crossing a bridge over the river at dusk with its windows lit: one of the films' most attention-catching shots for little cost.

## 10. The airport hall, the airfield and the airliner

The founder's words for this area are the strongest in the brief: "real airline furnished clean high quality inside outside … the airport have people there working … planes taking off with all this airports sounds … voice over of on ground conductor". The airport's structure exists (stands, jet bridges, live boards, turnaround crews). The gaps are people, furnishing and the cabin.

### AP-01. Fill the hall with travellers

- **Size** M · **Impact** High · **Lane** A · **Status** largely built on branch `film-2`; Lane A is checking it against this item · **Round** film
- **Seen:** `airport/hall-844x390-v2.jpg`, `airport/hall-844x390-v2.jpg`: a large terrazzo hall with nobody in it at 13:00.
- **Build:** an airport crowd plan in `content/flight/terminal.ts`: queues at each check-in desk (6 to 12 people with cases, CH-34), people walking from the entrance to the desks and from the desks to security, groups saying goodbye, a family running late, people sitting on the seats with phones, people reading the board. Density by the board's departures in the next two hours.

### AP-02. Check-in desks that look like an airline's

- **Size** M · **Impact** High · **Lane** A · **Status** largely built on branch `film-2`; Lane A is checking it against this item · **Round** film
- **Seen:** `airport/hall-844x390-v2.jpg`: desks are white boxes with a purple band.
- **Build:** a check-in island: a long counter with a stone top and a backlit invented airline panel above each position, monitors on arms, a bag scale with a red number display (the overweight bag gag of film 3 reads the real weight), a belt behind that takes bags away (moving UVs and the bag sliding), queue belts with chrome posts. Agents in uniform (CH-33) on a work loop: type, print a tag, loop it on the handle, point to security.

### AP-03. Security with trays, scanners and a queue that moves

- **Size** M · **Impact** High · **Lane** A · **Status** largely built on branch `film-2`; Lane A is checking it against this item · **Round** film
- **Seen:** `airport/security-844x390-v2.jpg`.
- **Build:** roller benches with grey trays that slide into the X-ray tunnel and come out the other side, an X-ray monitor with a screen texture that shows the bag's contents (the snack in film 3 appears as a glowing sandwich shape), a walk-through arch that beeps (a light on top), a guard with a wand, a "recompose" bench where people put their shoes back on (raccoons barefoot: a gag where the guard asks for shoes and gets none).

### AP-04. A real ceiling and light in the hall

- **Size** M · **Impact** High · **Lane** A · **Status** largely built on branch `film-2`; Lane A is checking it against this item · **Round** film
- **Seen:** `airport/hall-844x390-v2.jpg`: the vault is a flat beige surface with two light strips; the end wall is missing (TODO "end walls on the vault").
- **Build:** a ribbed timber or metal-slat ceiling (instanced slats, a slat texture), skylight strips that let sun patches fall on the floor (a light cookie), the end walls glazed with mullions, big hanging wayfinding signs with pictograms. Smaller terrazzo chips (TODO).

### AP-05. Gate lounges with people waiting and the plane outside

- **Size** M · **Impact** High · **Lane** A · **Status** largely built on branch `film-2`; Lane A is checking it against this item · **Round** film
- **Seen:** `airport/gate-844x390.jpg`: empty teal seats, a white box desk, a blank grey room.
- **Build:** seats 70 % taken by sitting travellers (CH-12 sit variants, some asleep across three seats: film 3's gag), charging posts, a café cart, the gate desk with two agents and a lit "Boarding" sign that changes with the sim, a jet bridge door with a scanner gate, the aircraft at the stand visible through the glass with ground crew moving.

### AP-06. Shops and a café airside

- **Size** M · **Impact** Medium · **Lane** A · **Round** film
- **Build:** a duty-free style shop with perfume bottles on lit glass shelves (invented brands), a newsagent with magazines, a café with a barista loop (LU-06) and a queue. These are what make an airport feel like an airport rather than a hall.

### AP-07. The kerb: drop-off, trolleys, hugs and taxis

- **Size** M · **Impact** High · **Lane** A (with D) · **Round** film
- **Seen:** `airport/shell-landside-1280x800.jpg`.
- **Build:** cars pulling in and out of the drop-off lane with hazards on, raccoons unloading cases from boots, a trolley bay, a taxi rank queue, a traffic warden waving cars on, sliding doors that open as people approach (`AutoDoors.tsx` exists). Film 3's car arrival lands here.

### AP-08. Departure boards with more than two rows at night

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** TODO (open bug): the board shows one or two rows or none late at night.
- **Build:** extend the window to the next 12 departures whatever the hour, with an "End of today's departures" row after the last, and add an arrivals board. Rows flap (the split-flap exists) with a flap sound.

### AP-09. Collision for hall fittings

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** TODO (open bug): queue belts, the travelator and the lift have no collision.
- **Build:** add their footprints to the place's walkable mask in `content/flight/terminal.ts`; e2e check that the player cannot walk through a queue belt.

### AP-10. The airfield from the air: scale and detail

- **Size** M · **Impact** High · **Lane** D · **Round** film
- **Seen:** `airport/overview-844x390-v2.jpg`: a vast flat green with mowing stripes and lollipop trees; the terminal and aircraft read like a model railway.
- **Build:** for the 6 to 7 s aerial shots: runway and taxiway markings and edge lights, grass with a noise-driven colour variation and dry patches, service roads, a perimeter fence, hangars with open doors and a plane inside, a fuel farm with tank shadows, a cargo apron, wind socks, the approach lights out past the runway end, and the land around it (fields, a town edge, a motorway) so the field sits in a world. A tilt-shift depth of field on the aerial only.

### AP-11. Aircraft at the stand with a full turnaround

- **Size** M · **Impact** High · **Lane** D · **Round** film
- **Seen:** `airport/gate-844x390.jpg`: the aircraft outside is present but still.
- **Build:** the existing turnaround crews, timed as one choreography per stand: the jet bridge docks, the belt loader rises to the hold, bags ride up, the catering truck lifts its box to the door, the fuel bowser connects, a marshaller with wands (TODO), the tug attaches, chocks out, push-back with the beacon flashing (red strobe), engines start (SO-03). Ground crew in hi-vis with ear defenders.

### AP-12. Take-off you can watch, with sound

- **Size** M · **Impact** High · **Lane** D (with C) · **Round** film
- **Seen:** the founder asked for planes taking off; aircraft do take off in the sim.
- **Build:** a "watch the runway" vantage at the gate window and on the terrace; on take-off, a heat-haze shimmer behind the engines (a refraction quad), the nose lifting with the gear retracting after 4 s, landing lights, a contrail at altitude; SO-03 sound with distance delay. One plane every 90 s at peak.

### AP-13. Livery: invented airlines with full identity

- **Size** S · **Impact** Medium · **Lane** D · **Round** film
- **Seen:** `liveryAtlas.ts` exists; the airline names on boards (Hopscotch, Bandit Air, Lumen) are good.
- **Build:** each invented airline gets a tail mark, fuselage stripes, a uniform colour for its desk agents and cabin crew, and a desk panel: one identity table in `content/flight/routes.ts` used by planes, desks, staff and boards.

### AP-14. The airliner cabin

- **Size** L · **Impact** High · **Lane** D · **Round** film
- **Seen:** there is no cabin anywhere in the code; boarding ends at the gate (`airport/flow-7-boarded-844x390.jpg`). Film 3's cabin sequence (seat fight, window-blind war, take-off through the window) cannot be shot.
- **Build:** a cabin interior as its own place: a 3-3 single-aisle cabin, 24 rows built from instanced parts (seat with headrest cover, tray table, armrests, seat-back screen, overhead bins with lids that open, window with a blind that slides, reading lights, call buttons, an aisle carpet with a pattern), a galley and a lavatory door with an occupied light; cabin crew with a trolley loop (CH-33). The window shows the real airfield sliding past (a render target from a camera at the window's world position on the aircraft) and then clouds. Data for rows and seat letters in `content/flight/shell.ts`; the boarding pass seat (11D) is the player's real seat.

### AP-15. The jet bridge walk

- **Size** M · **Impact** High · **Lane** D · **Round** film
- **Build:** a walkable jet bridge interior (ribbed walls, carpet, a window strip with the aircraft's side visible, a slight slope) from the gate door to the aircraft door, where a cabin crew member greets each raccoon. A camera follows behind; it is the "entering" shot the founder named.

### AP-16. The airport at night

- **Size** M · **Impact** Medium · **Lane** A and D · **Round** later
- **Build:** IDEAS (Airport 5) has it: apron floodlights, runway and taxiway edge lights, the tower beacon, aircraft strobes and nav lights (red left, green right), the hall glowing from outside. A late-night gate with three people asleep.

### AP-17. Baggage reclaim with the lost bag gag

- **Size** M · **Impact** Medium · **Lane** E (arrival) with A · **Round** later
- **Build:** a carousel with moving plates and bags coming out of the flap, people crowding the edge, the "one bag going round alone" shot, and IDEAS (Airport 4)'s lost bag: the player's bag never comes, the desk scene follows.

### AP-18. Control tower with people inside

- **Size** S · **Impact** Low · **Lane** D · **Round** later
- **Build:** the tower cab gets lit windows at dusk and two controller silhouettes; SO-01's radio lines appear to come from it when the camera is near.

## 11. The car, the bike and the road (film 3's drive, film 1's ride)

### CA-01. A car interior you can film a face in

- **Size** L · **Impact** High · **Lane** D · **Round** film
- **Seen:** `recommendations/75-car-interior-844x390.jpg` (`/vehicles.html?view=interior`): the cabin is near black, the gear lever is a plain cylinder floating over a grey slab, there is no wheel, no seat, no gauge and no mirror in view. The founder asked by name to "show inside the car too like eyes part".
- **Build:** a hero interior for one car (the film's car) from a CC0/CC-BY interior or a Meshy body logged first: dashboard with a soft-touch material and stitched seams (normal map), a three-spoke wheel with a centre boss (no badge), two round gauges with emissive needles driven by speed, a centre screen (the GPS gag, CA-04), door cards with handles and pockets, seats with headrests and seat belts, a rear-view mirror that renders a small reflection (a low-res render target at 10 fps), a sun visor, a dangling air freshener on a spring (a comedy prop that swings in turns). Interior light: a cabin fill (a soft point light) plus the street lights sliding across the dash as moving light cards at night.

### CA-02. Camera rigs inside the car

- **Size** M · **Impact** High · **Lane** D (with E for film 3) · **Round** film
- **Build:** four mounted cameras on the car body: dash cam looking back at the driver's face (35 mm, slight shake from suspension), passenger side looking across at the driver, back seat over the shoulders through the windscreen, and the wing-mirror shot. Each is a named vantage the film tool can cut to, with the CH-04 lens reveal for the driver's eyes.

### CA-03. Getting in: doors, squeezing, the tail in the door

- **Size** M · **Impact** High · **Lane** D (with C) · **Round** film
- **Seen:** THREE-FILMS film 3 asks for doors, squeezing in and a tail in the door.
- **Build:** door hinge animation on the car (front and rear), an `enter-car` clip (turn, sit, swing the legs in) with the seat socket from CA-01, a `squeeze` variant for the back seat with three raccoons (shoulders up, faces pressed), and the tail gag: the door closes, a tail sticks out, a yelp, the door reopens, the tail is pulled in. Needs CH-01's tail chain for the tail to bend.

### CA-04. The GPS gag on the centre screen

- **Size** S · **Impact** Medium · **Lane** D · **Round** film
- **Build:** a centre-screen texture with a stylised map that follows the real route, and a voiced GPS (an extra synthetic voice) that says "Recalculating." four times as the driver ignores it, then "I give up." A route arrow that spins when the car does a U-turn.

### CA-05. Car exterior finish: paint, glass, wheels

- **Size** M · **Impact** High · **Lane** D · **Round** film
- **Seen:** `city/golden-game-row-844x390.jpg`: cars are clean shapes but the paint is flat and the glass is a dark tint with no reflection; TODO lists bonnet streaks.
- **Build:** clearcoat paint (`MeshPhysicalMaterial` clearcoat 1, roughness 0.15) with the environment map, glass with fresnel reflection and the interior visible through it at close range, wheels with tyre sidewall text-free detail and brake discs, panel gaps as a normal-map line, number plates with invented characters (no country format).

### CA-06. Driving feel: weight, suspension and wheels that turn

- **Size** M · **Impact** Medium · **Lane** D · **Round** film
- **Build:** body roll and pitch on a spring from the car's lateral and longitudinal acceleration (a few degrees), front wheels that steer with the input (the harness has a `steer` param), wheel spin from speed, a small squat on launch and dive on braking. All visual, no physics engine.

### CA-07. Traffic around the hero car

- **Size** S · **Impact** Medium · **Lane** D · **Round** film
- **Build:** for film 3's drive, a lane of traffic that the hero car can overtake and be overtaken by, a bus that pulls out, a cyclist, lights that change, so shots from inside never show an empty road.

### CA-08. The bicycle ride route for film 1

- **Size** M · **Impact** High · **Lane** B (with D) · **Round** film
- **Seen:** THREE-FILMS film 1: "a bicycle ride to the Glasswharf mall". There is no bike route shot in the current screens.
- **Build:** a fixed route from Number 14 to the mall along the hero corner, the square and a cycle lane, with a pedalling clip whose crank turns at a rate locked to speed, the chase camera low and wide, a bell, a near miss with a car door (CI-17 traffic), the helmet over the ears (MA-13), and the arrival at the mall's bike rack. Uses existing bike sounds.

### CA-09. Taxi and ride-share as a visible service

- **Size** S · **Impact** Medium · **Lane** D · **Round** later
- **Build:** a taxi with a roof light (lit when free), a raccoon driver with a cap, a meter on the dash; it can be the car of film 3 if the player does not own one. Pairs with UI-09's ride app.

### CA-10. The car harness default view should be the hero shot

- **Size** S · **Impact** Low · **Lane** D · **Round** later
- **Seen:** `recommendations/75-car-interior-844x390.jpg`: the debug caption ("14,746 / 3,753 / 718 tris · 107 calls") stays on in screenshot views.
- **Build:** hide the caption unless `?panel=on`, like the mall (MA-12).

## 12. The club and nightlife (film 2's night out)

### NI-01. Build the inside of The Deep End

- **Size** L · **Impact** High · **Lane** A · **Status** largely built on branch `film-2`; Lane A is checking it against this item · **Round** film
- **Seen:** `nightlife/door-queue-phone.jpg`: the venue's own copy is "A club in the old baths. Dance in the drained pool." The quarter, the queue, the tickets and the door exist; no harness view or place shows the interior (no dance floor, DJ booth or bar in the client code). THREE-FILMS film 2 needs "inside the upgraded club, with the DJ, the bar, bouncers, a dance-off and a group selfie".
- **Build:** the concept is excellent, so build it: a tiled Victorian swimming hall (white and teal tiles from ambientCG with grout normal maps), the drained pool as the sunken dance floor with ladders and lane lines painted on its floor, the DJ booth on the diving board platform, the bar along the old changing cubicles (cubicle doors as booths), the high-dive tower as the VIP spot. Light: moving beam heads (cone meshes with additive gradient and haze), a mirror ball on the high ceiling throwing dots (a projected texture on a spot light), colour washes on the tiles that pulse with the music's beat. A new place in `content/nightlife` with its own crowd plan.

### NI-02. A crowd that dances to the beat

- **Size** M · **Impact** High · **Lane** C (with A) · **Round** film
- **Build:** three dance clips (two-step, arms up, the bad dance) plus the Meshy `dance` clip that exists, played with a per-dancer phase, beat-locked to the music's tempo (SO-05) so the floor bounces together; head nods for people at the bar; one raccoon doing #124's embarrassing dance in the middle.

### NI-03. The dance-off as a duet

- **Size** M · **Impact** High · **Lane** C (with A) · **Round** film
- **Build:** a circle opens on the floor (crowd agents step back to a ring), two raccoons take turns with three moves each, the crowd reacts (cheer, wince), one wins with a signature move (CH-28). A duet in `social/duets.ts` with a ring formation.

### NI-04. Bouncers and the door with personality

- **Size** S · **Impact** High · **Lane** A · **Round** film
- **Seen:** `nightlife/door-queue-phone.jpg`: the queue is dark silhouettes, the door's sheet covers half the screen.
- **Build:** two bouncers (CH-33 uniform, earpiece, folded arms idle, a slow head shake on refusal), a rope with brass posts, a clipboard; the #83 nightclub entrance gag (refused for sandals, the Freeloader returns in someone else's shoes). The sheet becomes a side card at 40 % width so the door stays visible.

### NI-05. Light the queue and the street at night

- **Size** S · **Impact** High · **Lane** A · **Round** film
- **Seen:** `nightlife/door-queue-phone.jpg`: the queue is nearly black; faces are invisible.
- **Build:** the venue sign throws coloured light on the pavement (a rect-area light in its colour), a warm canopy downlight over the door, CH-23's character light on the queue, and wet pavement reflections (CI-19).

### NI-06. The bar with real drinks and a bartender loop

- **Size** M · **Impact** Medium · **Lane** A · **Round** film
- **Build:** back bar shelves with lit bottles (invented labels, an emissive strip behind), a bartender work loop (shake, pour, slide the glass), glasses with a refraction-lite material, and #84's expensive night out: the receipt prints and keeps printing.

### NI-07. The group selfie

- **Size** S · **Impact** High · **Lane** C (with A) · **Round** film
- **Build:** a three- or four-part duet (CH-20): the Influencer raises the phone, everyone squeezes in, pulls a face from the expression table, a flash; the photo lands in the phone's gallery and on the social feed (UI-08). Ends film 2's club section.

### NI-08. The walk home in the snow

- **Size** S · **Impact** Medium · **Lane** A · **Round** film
- **Build:** a closing beat for film 2: three raccoons arm in arm, one in someone else's shoes, a kebab shop's glow, snow falling heavier, the door of Number 14 and the light going on in Flat 3B's window. Reuses the street, the hero corner and the winter look.

### NI-09. The night quarter's street life

- **Size** M · **Impact** Medium · **Lane** A · **Round** film
- **Seen:** `nightlife/corner-night-phone.jpg`.
- **Build:** food trucks with steam and a queue, a taxi rank, groups spilling out of bars, a street performer, a couple arguing by a lamp post (LU-07 micro-stories), neon reflected in puddles.

## 13. The coast and the lake resort (film 3's destination)

### CS-01. A sea that does not tile

- **Size** M · **Impact** High · **Lane** E · **Round** film
- **Seen:** `districts/coast/promenade-844x390.jpg`, `districts/coast/promenade-844x390.jpg`: the sea is a repeating blue texture with visible tiles and no horizon fade.
- **Build:** two scrolling normal maps at different scales and directions (CC0 water normals from Poly Haven or ambientCG), fresnel blend between a deep colour and the sky's reflection, sun glitter (a specular term with a high exponent on the normal-perturbed reflection), a foam line where the water meets the sea wall and the beach (depth-based, or a painted mask along the shore), and distance fog that fades the far sea into the sky. One shader shared by the coast, the title bay (TF-07) and the lake (CS-04).

### CS-02. A beach with holidaymakers

- **Size** M · **Impact** High · **Lane** E · **Round** film
- **Seen:** `districts/coast/promenade-844x390.jpg`: an empty promenade, nobody on it at midday; the resort in film 3 must read as a holiday. Film 3 uses the coast (coordinator's ruling).
- **Build:** sand with a ripple normal and footprints near the water, towels and parasols in a few invented stripe patterns, sun loungers, a lifeguard tower with a lifeguard on a loop (binoculars, whistle), raccoons sunbathing (lie clip, sunglasses), building sandcastles (a kit), playing beach ball (CO-15 tumble), an ice cream kiosk with a queue, gulls (LU-13). Density by hour and the weather (LU-05).

### CS-03. Holiday gags as triggers

- **Size** M · **Impact** High · **Lane** E · **Round** film
- **Build:** the library's L section as coast triggers (CO-01): #112 the holiday photographer (twenty photos of the same pose, the others asleep), #114 the hotel room argument over the bed by the window, #116 the souvenir disaster, #102 the swimming disaster (an inflatable ring and a gull), sunburn faces from the face shader (a red tint on the muzzle that grows with sun exposure) for "the flight home, sunburnt".

### CS-05. The tram ride along the coast

- **Size** M · **Impact** High · **Lane** E (with D) · **Round** film
- **Seen:** IDEAS (Districts 1) proposed riding the tram; the tram crosses on the title.
- **Build:** board at the halt, a seat by the window, the chase camera inside the tram looking out at the sea sliding past, the conductor checking tickets, a raccoon asleep against the window, the stop bell. Film 3's "the tram" beat.

### CS-07. Coast street life

- **Size** S · **Impact** Medium · **Lane** E · **Round** film
- **Seen:** `districts/coast/promenade-844x390.jpg`: the street side is empty, two signs and poles.
- **Build:** cafés with terraces, a surf shop with boards outside, bikes for hire, a fish-and-chips window with a queue, flags and bunting along the promenade that move in the wind (a vertex shader wave).

### CS-08. Sunset as the coast's signature moment

- **Size** S · **Impact** Medium · **Lane** E · **Round** film
- **Build:** a golden-hour preset for the coast with the sun on the sea's glitter path, long shadows from the railing posts, the lights of the promenade switching on, and the cast silhouetted on the sea wall: one hero frame for film 3's poster.

### CS-04. The lake resort as a resort

- **Size** L · **Impact** High · **Lane** E · **Round** later
- **Seen:** `districts/lake/lake-844x390.jpg`: hills of cone trees, a flat lake and one empty pier. There is no resort building, no guests and no staff in frame.
- **Build:** a lodge hotel on the shore (timber and stone, a terrace with string lights, a pool deck), cabins, a boathouse with rowing boats and pedalos on the water (gently rocking), a jetty with raccoons fishing (#97, #98), a barbecue area (#99, #100) and a hot tub with steam. Conifers from the landscape kit's canopy trees with varied heights, not cones. **Ruling (coordinator, 15 December):** film 3 uses the coast; the lake is for a later round.

### CS-06. The hotel check-in desk and room

- **Size** M · **Impact** Medium · **Lane** E · **Round** later
- **Seen:** `apps/server/src/rooms/hotelDesk.ts` exists.
- **Build:** a lobby with a desk, a bell (dinged repeatedly by the Freeloader), keys on hooks, a porter with a luggage trolley, and one hotel room with a balcony over the sea (two beds, the #114 argument).

## 14. The hospital and other districts (later rounds)

### HO-01. The hospital in the locked style

- **Size** L · **Impact** Medium · **Lane** new · **Round** later
- **Seen:** `mend/03-in-bed-844x390.jpg`: toy-coloured hospital (teal stripes, orange bins, a box trolley), patients lying on top of the beds in a T-pose, the purple v1 HUD.
- **Build:** the founder's list for a complete hospital (CLAUDE.md §2): nurses on rounds with charts (LU-06), beds with rails and sheets (CH-27 sleep poses under the covers), drip stands with bags, monitors with a moving trace, a sharps bin and waste bins in the right colours, a waiting room with a ticket number display and #108's gag, a vending machine. Materials from the ref-16 kit (warm neutrals, not toy teal).

### HO-02. The hospital's comedy

- **Size** M · **Impact** Medium · **Lane** new · **Round** later
- **Build:** #103 the internet doctor (the phone's search results on screen), #105 the dramatic patient (a faint clip, a nurse unimpressed), #107 the medicine confusion, #104 the bill (UI-14's receipt) as triggers in the Mend visit.

### HO-03. Districts: one finished district beats five first passes

- **Size** M · **Impact** Medium · **Lane** A and E · **Round** later
- **Seen:** `districts/` has first passes of five districts (station quarter, lake, park, dusk corner, coast); TODO lists more.
- **Build:** freeze new districts until the film areas pass the art-direction test; bring each existing district to "finished" with the shared kits from this list (crowd, stalls, furniture, trees, water) before any new one starts.

### HO-04. Shared world edges

- **Size** S · **Impact** Low · **Lane** A · **Round** later
- **Build:** IDEAS (Districts 3) proposed a shared hedgerow and field kit for map edges; add a far landform ring with aerial perspective so no district ever ends at a void.

### HO-05. Park and podium plaza life

- **Size** S · **Impact** Low · **Lane** A · **Round** later
- **Build:** joggers, a dog walker, a tai-chi group, a football kick-about (#93 to #96), benches with readers; the podium park's towers in glass and spandrel (TODO).

## 15. The HUD, the phone and the interface

### UI-01. Retire the purple v1 HUD everywhere it still shows

- **Size** M · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `airport/flow-7-boarded-844x390.jpg` and `mend/03-in-bed-844x390.jpg`: chunky purple panels, cartoon type and fat bars, while the flat (`recommendations/04-flat-play-844x390.jpg`) already uses the thin glass v2. Two interfaces in one game fail the consistency test.
- **Build:** list every component still importing v1 tokens (`grep` for the old purple variables in `apps/client/src/**/*.module.css`), convert them to the v2 tokens in one sweep (the `:where()` sweep in TODO), and add a guard test that fails on any v1 colour token in a stylesheet.

### UI-02. The top-right cluster has too many buttons

- **Size** S · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: clock pill, phone, hide-HUD, settings and pause make five controls in the top right, plus the ear button under them: 6 targets in a 390 px tall screen.
- **Build:** fold settings into pause; fold hide-HUD into a long press on the clock pill (keep the faint eye from v2 only in photo mode); the ear (captions) moves into settings. Leaves phone and pause: the two a player uses.

### UI-03. The tutorial card covers a control

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: "Learn to move" sits over the "Clip it" pill whose edge shows under it.
- **Build:** the tour card registers in `hudSlots.ts` like any other slot and pushes or hides lower-priority pills while it is up; add an overlap test across the four sizes in `tests/e2e`.

### UI-04. One empty HUD slot box on the street

- **Size** S · **Impact** Medium · **Lane** A (StreetHud) · **Round** film
- **Seen:** `city/golden-game-row-844x390.jpg`: an empty dark rounded square to the right of the quest chip.
- **Build:** `StreetHud.tsx` renders a slot even when its content is null. Render nothing when the slot has no child; add a test that no `HudSlot` renders with zero children.

### UI-05. "Yours 320" reads oddly

- **Size** S · **Impact** Low · **Lane** B (Screens) · **Round** film
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: the coin pill says "Yours 320" beside a crown.
- **Build:** show the coin glyph and the amount only ("320"), with the word in the accessible label. The crown icon is for the jar; use the coin icon for money.

### UI-06. A phone that looks like a phone

- **Size** M · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `phone/conversation-844x390.jpg`, `phone/wallet-844x390.jpg`: a dark side sheet with a back arrow; it could be any settings panel. Film 1 plans "the group chat on the phone".
- **Build:** keep the side-sheet layout (CLAUDE.md §3) but draw it as a device: a rounded bezel, a status bar with the in-game time and a tiny battery, a home bar, a light theme in the day and dark at night, and app headers in each app's own accent. The raccoon in the world takes out his phone when it opens (the `phone` life clip exists) and his face lights from below.

### UI-07. A home screen of real apps with badges

- **Size** M · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `hud/phone/Phone.tsx` lists ten apps; the grid's icons are generic Lucide glyphs.
- **Build:** app icons in the game's own art: a rounded square per app with its own colour and a 3D-rendered emblem (the portrait tool can render a tiny envelope, wallet, map pin). Unread badges driven by the sim. A wallpaper that is a photo the player took (UI-12).

### UI-10. Speech bubbles in the v2 style with a tail that tracks

- **Size** S · **Impact** High · **Lane** B (Screens) · **Round** film
- **Seen:** `style-frames/apartment-still-24s.jpg`: a clean white bubble, but it sits over the fridge and its tail points between two raccoons.
- **Build:** the bubble's tail follows the speaker's head screen position every frame; bubbles avoid each other and the HUD slots with a simple force layout; a bubble never covers the speaker's face (offset above the head by the head's screen height). Text in the brand type with a word-by-word reveal at the voice's pace.

### UI-11. Captions and voice lines readable at 780x360

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** small phone sizes squeeze bubbles to two-word lines.
- **Build:** max bubble width 46 % of the screen; 15 px minimum; when two bubbles would overlap, the older one fades to a small "…" chip.

### UI-12. Photo mode

- **Size** M · **Impact** High · **Lane** new (Screens with Systems) · **Round** film
- **Seen:** listed in IDEAS (15 Dec) but not built. Every investor asks how players share.
- **Build:** pause the sim, free orbit camera on the existing rig with a collision sphere, depth of field (the post stack has it), five grades (the LUTs exist), poses and expressions for the player raccoon from the clip and face tables, frame overlays in the brand style, save to the in-game gallery and share via the Web Share API.

### UI-13. Location titles in the polished UI

- **Size** S · **Impact** High · **Lane** B (Screens) for the kit; every place lane uses it · **Round** film
- **Seen:** THREE-FILMS asks for location titles in each film; arriving in the mall or the airport in game shows no title.
- **Build:** a `PlaceTitle` component: the place's invented name in the brand type, a thin gold rule and the district under it, sliding in from the left for 2.5 s on first arrival each day. Names from `content/destinations.ts`.

### UI-14. Money moments that feel good

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** film
- **Seen:** `mend/05-paid-844x390.jpg`: paying shows a plain line of text.
- **Build:** a coin pill tick-down animation with a soft coin sound (never on controls), the receipt slip sliding out of the till in the world, and a red flash on the pill when the balance goes under the rent due. Earned money gets a gold shimmer.

### UI-08. A social feed app with an invented name

- **Size** L · **Impact** High · **Lane** B (Screens) with "new" · **Round** later
- **Seen:** no social feed exists; the founder's influencer roommate and the library's #48 and #112 need one.
- **Build:** an invented app (name it in `content/phone`, check the name guard) with a vertical feed of posts from roommates and NPCs: photos taken in game (UI-12), comedy clips (CO-18), auto-posts on events ("At the airport. Bag is 2 kg over."). Likes come from the sim's relationships; the Influencer's follower count is a stat that comedy beats move.

### UI-09. Rides, food delivery and flights on the phone

- **Size** L · **Impact** High · **Lane** new · **Round** later
- **Seen:** the phone has Map and Work but no way to call a taxi, order food or buy a flight, while film 3 needs a car, a flight and a resort.
- **Build:** three apps backed by real sim flows: a ride app (calls Lane D's car to the kerb, real fare), a delivery app (a rider raccoon brings food to the flat door, #33 wrong delivery and #129 delivery argument fire here), a travel app (the airport's `useFlight.buy` already exists). Each is a flow that ends in the world, never a menu that does the thing off-screen.

### UI-15. Needs readable without numbers

- **Size** S · **Impact** Medium · **Lane** B (Screens) with C · **Round** later
- **Seen:** `hud/v2-status-open-844x390.jpg`: three grey bars with tiny icons.
- **Build:** show needs on the raccoon first (hungry face and tummy rub, tired droop) and keep the bars as the detail. Colour bars by state (warm when fine, amber, red pulse) using palette tokens.

### UI-16. A map that is a beautiful object

- **Size** M · **Impact** Medium · **Lane** A · **Round** later
- **Seen:** `docs/screens/` map shots use a flat diagram.
- **Build:** render the map from the real world top-down (an orthographic bake of each district at dusk), with the invented district names in the brand type, live markers for roommates and transit, and a "you are here" with a raccoon portrait.

### UI-17. Loading as a moment, not a wait

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** later
- **Seen:** the loading card exists; on software GL the flat takes over a minute.
- **Build:** a loading card per destination with a hand-made illustration (rendered still from the place's best vantage), a tip in the game's voice ("Label your food. It will not help."), and a real progress line from the asset loader.

### UI-18. Pause menu as a snapshot of the flat

- **Size** S · **Impact** Low · **Lane** B (Screens) · **Round** later
- **Build:** the pause screen blurs the world and shows the flat's household: four portraits with their current mood face, money, rent due and the day's episode title (CO-19).

### UI-19. Touch feel: press states and haptics

- **Size** S · **Impact** Medium · **Lane** B (Screens) · **Round** later
- **Seen:** all v2 buttons have a pressed state; there is no haptic.
- **Build:** `navigator.vibrate(8)` on the primary action and a comedy beat landing (Android; silent elsewhere), never on movement. Controls stay silent (founder's rule).

### UI-20. Accessibility: text size and reduced motion in settings

- **Size** S · **Impact** Low · **Lane** B (Screens) · **Round** later
- **Build:** a text-size step (100/115/130 %) feeding the type tokens, and the reduced-motion flag (already present) turning off camera whips and shake from CO-16.

## 16. Sound

### SO-01. Airport radio chatter and ground dispatch

- **Size** M · **Impact** High · **Lane** C (with D) · **Round** film
- **Seen:** the founder asked word for word for "voice over of on ground conductor talking and dispatch airline flow, many many of this". The `airport-edge` zone has a bed but no voices.
- **Build:** write 40 short tower, ground and ramp lines in invented phraseology that sounds right without real call signs ("Hopscotch five-oh-two, cleared to push, face west."), voiced in ElevenLabs with two extra non-raccoon voices for the tower and ramp, through a radio filter chain (band-pass 300 to 3000 Hz, light distortion, squelch click in and out). Lines are keyed to `airfieldClock.ts` events (push-back, taxi, line-up, take-off) so what you hear matches what moves. Data in `content/soundscape/airport.ts`. Licence: our own recordings.

### SO-02. Terminal announcements and the gate call

- **Size** S · **Impact** High · **Lane** C (with A) · **Round** film
- **Seen:** `airport/hall-844x390-v2.jpg`: a busy hall with no PA.
- **Build:** a two-tone chime plus an announcer voice for boarding, final call and a comedy one ("Would the passenger who left a sandwich at security please stop crying."), triggered by the departures board rows; the `announce` duck in `mix.ts` already exists. Reverb by hall size.

### SO-03. Jet sounds that move with the plane

- **Size** M · **Impact** High · **Lane** C (with D) · **Round** film
- **Seen:** the founder asked for "planes taking off with all these airport sounds".
- **Build:** a positional engine source on every moving aircraft: idle whine at the stand, spool-up on take-off, a low rumble that lags the visual by distance/343 m/s (the speed-of-sound delay sells scale), a doppler on fly-by (Web Audio `PannerNode` plus a playback-rate curve). Synthesised in `audio/synth` from filtered noise and a tone stack, so no download.

### SO-04. Train sounds: doors, chime, wheels over joints

- **Size** S · **Impact** High · **Lane** C (with D) · **Round** film
- **Seen:** `station-platform` and `train-cabin` zones exist; film 2 has a door gag on the train.
- **Build:** a door warning chime (three notes), door slam, the clack of wheel joints rhythm-locked to the train's speed, a brake squeal into the station, a platform announcer. The door gag (#CO) lands on the chime.

### SO-05. Club sound: a real mix with the door muffle

- **Size** M · **Impact** High · **Lane** C (with A) · **Round** film
- **Seen:** `nightlife/door-queue-phone.jpg`: the club queue outside; the music should thump through the wall.
- **Build:** one music source in the club; outside, a low-pass at 250 Hz and −12 dB; opening the door sweeps the filter open over 0.4 s (the classic door-opens moment); inside, a crowd walla bed and glass clinks at the bar. Music generated in code like the existing beds (a four-on-the-floor kit with an invented melody) to stay clear of licences.

### SO-06. Footsteps on every surface, by shoe

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Seen:** the cue table has footsteps by floor; barefoot by default means soft paws on most floors.
- **Build:** a surface map per place (marble, wood, tile, snow, carpet, metal grate, sand) and a footwear modifier (paw, sandal flap, trainer, heel click). The Freeloader's sandal flap is its own comedy signature.

### SO-07. City ambience layered by distance

- **Size** S · **Impact** Medium · **Lane** C (with A) · **Round** film
- **Build:** three layers on the street: near (footsteps, chatter walla from the crowd within 8 m, a shop door bell), mid (traffic hiss, bus brakes, a bike bell), far (city hum, a distant siren every few minutes, aircraft overhead tied to the airfield clock). Weather adds rain on awnings or the hush of snow (high frequencies cut by 4 dB when snowing).

### SO-08. Music stingers for comedy, tuned to the scene's key

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Build:** IDEAS (Lane C sound 4) asked for a sting family; make each sting transpose to the current music bed's key so they never clash. A 'record scratch' sting for the freeze-frame caption (CO-16).

### SO-09. A signature ROOMATE musical theme

- **Size** M · **Impact** High · **Lane** C · **Round** film
- **Seen:** the films use two code-built beds (night piano, winter music box); none is a memorable theme.
- **Build:** a short theme (8 bars, whistle-able) that appears on the title, the TV line-up in film 1 and the end card, re-orchestrated per place (piano at home, brass in the city, steel drums at the coast). Composed in code or commissioned under a work-for-hire licence (founder's money: ask).

### SO-12. Raccoon foley: chitters, sniffs and tail swishes

- **Size** S · **Impact** Medium · **Lane** C · **Round** film
- **Build:** synthesise short raccoon chitters (fast formant chirps), sniffs (filtered noise bursts) and a fur swish for turns; play on idle fidgets (CH-08) and on sniffing food. This is what makes them raccoons and not people in costumes.

### SO-10. Mixing: one loudness target for game and film

- **Size** S · **Impact** Medium · **Lane** C · **Round** later
- **Build:** the films are −16 LUFS. Measure the game's master bus with an in-browser loudness meter in `?debug=1` and match within 2 LU so a clip of the game sounds like the film.

### SO-11. Room tone everywhere: never true silence

- **Size** S · **Impact** Low · **Lane** C · **Round** later
- **Build:** a −45 dB room tone per interior kind (flat, mall, hospital, hall) so cuts between places never drop to digital silence.

## 17. Multiplayer

### MP-01. Show other players' faces and emotes, not only positions

- **Size** S · **Impact** High · **Lane** C (with Systems) · **Round** later
- **Seen:** `apps/server/src/rooms/pose.ts` sends poses; faces and emotes are client-only.
- **Build:** add one byte for expression and one for emote to the pose message, zod-validated on the server; the receiver's `FaceDriver` plays them. Players pulling faces at each other is the cheapest multiplayer fun there is.

### MP-02. Join a friend's flat from a link, in one tap

- **Size** M · **Impact** High · **Lane** new (Systems) · **Round** later
- **Seen:** `?flat=<code>` exists for testing; the share flow is not a polished link.
- **Build:** a "Invite to Flat 3B" button that copies a short link (`/f/ABCD`), a landing that shows the flat's household and "Move in", and anonymous join. Investors will ask how it spreads; this is the answer.

### MP-03. Shared comedy: beats that need two real players

- **Size** M · **Impact** High · **Lane** B · **Round** later
- **Build:** let CO-01 triggers cast real players when present (the thief is a player, the catcher is a player), with the five-way choice shown only to the caught player and the reaction to the other. Server decides the outcome (CLAUDE.md §8).

### MP-04. Interpolation and smoothing check at phone latency

- **Size** S · **Impact** Medium · **Lane** Systems · **Round** later
- **Build:** a Playwright run with two clients and an artificial 150 ms / 2 % loss via a proxy; record remote raccoon paths and assert no step larger than 0.3 m between frames (no teleports, CLAUDE.md §13).

### MP-05. A presence layer in the city

- **Size** M · **Impact** Medium · **Lane** A (with Systems) · **Round** later
- **Build:** other players in the same `PlaceRoom` appear with nameplates in the street, the mall and the club; a wave when two players pass within 3 m; the group selfie duet (CH-20) works with players.

### MP-06. The household vote

- **Size** M · **Impact** Medium · **Lane** B · **Round** later
- **Build:** for shared decisions (who pays the bill, a new rule, evicting the Freeloader) the phone opens a vote card for everyone in the flat; the result is a sim event with consequences and a comedy beat (the loser's slow burn).

### MP-07. Spectate and react

- **Size** S · **Impact** Low · **Lane** B (Screens) · **Round** later
- **Build:** a player waiting for the bathroom or knocked out can watch another player's camera for 20 s with a reactions bar (three emotes that float up on the other player's screen).

### MP-08. Server-side anti-grief for pranks

- **Size** S · **Impact** Medium · **Lane** Systems · **Round** later
- **Build:** prank verbs get a per-target cooldown and a consent setting ("Pranks: friends only / everyone / off"), enforced in `HouseRoom`. Keeps the chaos funny for everyone.

## 18. The living universe: big systems

These are the systems that turn a set of beautiful places into a world that runs without the player. Each is designed to reuse what exists (`sim/ai/schedule.ts`, `sim/ai/memory.ts`, `sim/events/director.ts`, `sim/atwork`, `sim/transit`, the crowd).

### LU-05. Weather events that change behaviour

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Build:** rain (umbrellas out on the crowd, people run, puddles and wet roads, the coast empties), snowstorm (crowd thins, snowball duets, #56 frozen journey, #58 frozen pipes in the flat), heat (fans on, ice cream queue, sunburn faces at the coast). One `WeatherState` in sim feeding the grade, the crowd, the trigger table and the window views.

### LU-06. Staff work loops in every place

- **Size** L · **Impact** High · **Lane** each place lane, framework by A · **Round** film
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg`: the stall's keeper is a dark placeholder standing still; `airport/security-844x390-v2.jpg`.
- **Build:** `sim/atwork` already has duties. Make every duty a loop of three to five visible actions with props: barista (grind, tamp, pour, call name, hand over), cleaner (push cart, mop with a wet decal that fades, wet-floor sign), security (tray push, wand, wave through), nurse (check chart, adjust drip, walk to station), check-in agent (type, tag bag, belt moves). A `WorkLoop` content type and one player in `atwork` so every lane writes data, not code.

### LU-07. Ambient micro-stories in the crowd

- **Size** M · **Impact** High · **Lane** A · **Round** film
- **Build:** a library of 30 tiny two-agent stories the crowd plays out near the camera: a dropped bag picked up by a stranger, a couple arguing over a map, a kid tugging a parent to a toy shop, a busker and one fan, someone running for a tram and missing it, a selfie that takes five tries. Each is a short script on the comedy runtime with no player involvement. One plays within view every 40 s.

### LU-12. A day-night cycle that sells the universe

- **Size** M · **Impact** High · **Lane** A (with every place lane) · **Round** film
- **Build:** one sim clock drives the sky, the grade, lit windows switching on floor by floor (IDEAS, City), street lamps on at dusk, shop shutters down at close, the club queue forming at 22:00, the bakery's lights at 05:00. A time-lapse mode (×120) in the debug panel to film it.

### LU-13. Wildlife and pets in the city

- **Size** M · **Impact** Medium · **Lane** A · **Round** film
- **Build:** pigeons that scatter when a raccoon runs through them (instanced, a flee radius), gulls at the coast that steal chips (#100 style), a stray cat on the bins, dogs on leads in the park. Cheap instanced animals bring more life per triangle than anything else.

### LU-01. Daily-life schedules for every named raccoon

- **Size** L · **Impact** High · **Lane** new (Systems) with B · **Round** later
- **Seen:** `recommendations/04-flat-play-844x390.jpg`: roommates idle where they spawn; `sim/ai/schedule.ts` exists but its days are thin.
- **Build:** a weekday and weekend timetable per personality in `content/life/schedules.ts` (wake, bathroom, breakfast, commute or not, work at a real workplace from `atwork/workplaces.ts`, lunch, gym, shops, dinner, TV, bed), with personality noise (the Night Owl wakes at 14:00, the Freeloader's "work" is the sofa). Agents follow it through the existing navigation and reservations. The world looks inhabited because it is.

### LU-02. Roommate moods that drive comedy

- **Size** L · **Impact** High · **Lane** B · **Round** later
- **Build:** a mood vector per raccoon (annoyed, smug, lonely, broke, hungry, tired) from needs, money and recent events. Mood biases the trigger table (CO-01): an annoyed Bill-Payer starts the bills row; a broke Freeloader starts the fake-millionaire gag (#126). Moods show on the face idle (the neutral face drifts towards the mood).

### LU-03. Relationships with history and labels

- **Size** L · **Impact** High · **Lane** B · **Round** later
- **Seen:** `content/relationships.ts` exists; there is no visible relationship screen beyond pair chips.
- **Build:** a two-axis model per pair (warmth, respect) plus labels earned from history ("Fridge rivals", "Gym buddies", "Owes 40"). Labels show on pair chips and in the phone's contact card. Big shifts trigger a duet (hug, the silent treatment, a fist bump).

### LU-04. A city calendar

- **Size** M · **Impact** High · **Lane** new (A with E) · **Round** later
- **Build:** `content/world/calendar.ts`: a market every Saturday on the square, a football match night (the bar fills, chants from the windows, #93 to #96), a winter festival week with lights and a skating rink, a heatwave week at the coast, the rent day every Thursday (already in sim). The events director reads it, the phone's Events app shows it, and places change dressing for it.

### LU-08. The economy loop the player can feel

- **Size** L · **Impact** High · **Lane** new (Systems) · **Round** later
- **Build:** jobs that pay on the sim clock (work, `atwork`), rent and bills that come due, prices in shops from `content/economy.ts`, and sinks that are funny (fines, the hospital bill #104, the expensive night out #84). A weekly statement on the phone with a comedy line per category ("Food: 41. Food you ate: 12."). Money only moves through real sim transactions (CLAUDE.md §0).

### LU-09. Neighbours in Number 14

- **Size** M · **Impact** Medium · **Lane** B · **Round** later
- **Build:** three neighbour households with their own schedules who share the stairwell, the lift (#128 broken elevator), the post and the bins. Met on the landing; they complain (CO-09), borrow sugar, throw a party you hear through the ceiling.

### LU-10. A creator tool for flats and scenes

- **Size** L · **Impact** High · **Lane** new · **Round** later
- **Build:** a build mode on the flat: move, rotate and buy furniture from the catalogue with a grid and wall snap (the placeables system exists), plus a "scene director" that lets a player chain beats from the comedy library with their roommates as the cast and record it (CO-18). This is the long-tail engine of user content investors look for.

### LU-11. Progression: a life that goes somewhere

- **Size** L · **Impact** High · **Lane** new · **Round** later
- **Build:** milestones (first rent paid, first promotion, a bigger flat, a car, a holiday) shown as a timeline in the journey screen with photos taken automatically at each milestone. The story chapters ("A Key and a Note") hang off this.

### LU-14. News and gossip that spread

- **Size** M · **Impact** Medium · **Lane** B · **Round** later
- **Build:** a gossip graph: an event witnessed by one raccoon reaches others through conversations (#70 the gossip leak), with distortion ("He ate the whole pizza" becomes "He ate two pizzas"). Shown in the group chat and in idle chat bubbles. The flat's own rumour mill.

### LU-15. An AI-assisted barks system for NPC chatter

- **Size** M · **Impact** Medium · **Lane** new (with the copilot lane) · **Round** later
- **Build:** a build-time tool (not run-time, to stay cheap and safe) that generates thousands of short ambient lines per place and personality with the copilot's model, filtered by the chat filter and a human review list, stored in `content`. In game, crowd raccoons near the camera speak one as a small bubble every so often.

### LU-16. Holidays and the travel loop

- **Size** L · **Impact** High · **Lane** E (with D) · **Round** later
- **Build:** a full trip as a loop: book (UI-09), pack (#109 suitcase gag), drive or ride to the airport, fly, stay at the resort (hotel desk exists in the server), return sunburnt. Postcards in the phone gallery; souvenirs placed in the flat (#116).

## 19. Pipeline, performance and tooling

### PT-03. One KTX2 loader for the whole app

- **Size** S · **Impact** Medium · **Lane** Systems · **Round** film
- **Seen:** every area shot logs "Multiple active KTX2 loaders may cause performance issues". The capsule bug's suspects include this loader clash.
- **Build:** a singleton `KTX2Loader` (and meshopt decoder) in `render/loaders.ts`, passed to every `useGLTF` call through the `extendLoader` argument; a lint rule against `new KTX2Loader` outside that file.

### PT-05. Character GLB diet: meshopt plus KTX2

- **Size** M · **Impact** High · **Lane** Systems · **Round** film
- **Seen:** `apps/client/public/assets/raccoon/*.glb` are 0.57 to 0.91 MB each with one PNG/JPEG texture; the first-load margin is 0.27 MB.
- **Build:** run the glTF-Transform pipeline on every raccoon (meshopt geometry, KTX2 UASTC for the base colour, ETC1S for the new normal/roughness of CH-02), measure, record in DECISIONS. Frees room for CH-01 and CH-02.

### PT-07. Prop scale and palette guards in CI

- **Size** S · **Impact** High · **Lane** coordinator · **Round** film
- **Build:** two vitest guards: every prop in the catalogue within 20 % of its real size (FL-06), and no material base colour in the banned palette (pure white, saturated purple and orange floors, per VISUAL-REBOOT §2.4).

### PT-01. A visual regression gallery of every area at four sizes

- **Size** M · **Impact** High · **Lane** new (coordinator) · **Round** later
- **Build:** one Playwright config that walks the URL list used for this survey (front door, flat, street, mall, station, airport views, club, coast, lake) and writes a dated contact sheet per run. Diffing tomorrow's against today's shows regressions and progress for the founder in one image. The script used for this report (`docs/screens/recommendations/README.md` lists its URLs) is the start of it.

### PT-02. Reconnect spam in the dev server (dev only)

- **Size** S · **Impact** Low · **Lane** Systems · **Round** later
- **Seen:** `recommendations/06-street-corner-shop-844x390.jpg` run on the Vite dev server: 221 console errors in 100 s, nearly all `ERR_CONNECTION_REFUSED` while playing offline. **Dev only:** the coordinator checked a production build (vite preview) at the same URL for 60 s offline and saw 0 console errors and 0 failed requests.
- **Build:** optional: back off the dev reconnect (1, 2, 4, 8, cap 30 s) so offline dev sessions keep a clean console for the checks in CLAUDE.md §9.

### PT-04. Replace the deprecated clock

- **Size** S · **Impact** Low · **Lane** Systems · **Round** later
- **Seen:** every page logs "THREE.Clock: This module has been deprecated."
- **Build:** find the remaining `new Clock()` (likely in a dependency or a harness) and switch to `THREE.Timer`; if it is in a pinned dependency, note it in DECISIONS.

### PT-06. A per-area performance HUD in the harnesses

- **Size** S · **Impact** Medium · **Lane** Systems · **Round** later
- **Build:** each harness already shows draw calls; add frame time on a mid-tier throttled profile and the triangles of characters on screen, with a red line at the budget.
