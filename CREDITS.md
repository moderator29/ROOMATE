# Credits

Third-party assets that need a credit are listed here.

## Fonts

- **Baloo 2** by Ek Type — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Baloo+2
  Used for display type (logo, headings, buttons).
- **Nunito** by Vernon Adams, Cyreal and Jacques Le Bailly — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Nunito
  Used for body and interface text.

Both are self-hosted in `apps/client/public/fonts/` as latin and latin-ext woff2
subsets, so no player request leaves for a third party.

## Sound

Three libraries, all checked on the page they were downloaded from, and every
file logged in `ASSETS.csv` with its source, licence and author. The build
recipe — which source file became which game sound, and how it was trimmed,
filtered and encoded — is `tools/audio/import-sounds.ts`.

- **SFX Kit** by Wyzowl — CC0 1.0, no credit required —
  https://github.com/wyzowl/sfx-kit
  The money, the handling foley, the stings and the day-end flourishes.
  Credited here anyway, because the people who give work away are the reason
  a small studio can ship with sound.

- **Oculus Audio Pack 01** by Oculus VR, LLC — **CC BY 4.0, credit required**
  — https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/
  Taken from the CC0 mirror at
  https://github.com/facebookincubator/meta-open-sound, which carries the
  pack's own licence and attribution files beside the audio.
  The doors, drawers, plumbing, footsteps, machines, animals, birds,
  vehicles and the room, street, market and rain beds.
  Since 14 December (Lane 29, `tools/audio/import-library.ts`) also the
  glass and front-door hardware, the lift doors, the fan and the air
  conditioner, the garden, night and fountain beds of Fairlight Square, and
  the car's idle and driving engine loops, its doors and its starter, and
  the waves and the lapping water of the waterfront.

  > "Oculus Audio Pack 01" by Oculus VR, LLC
  > (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/),
  > licensed under CC BY 4.0. Files renamed to the UCS naming convention;
  > OGG previews transcoded from the original WAVs. Trimmed, cross-faded
  > into loops, filtered and re-encoded to mono MP3 for ROOMATE.

- **foley** by Constructive — CC0 1.0, no credit required —
  https://github.com/constructive-io/media-engine-library-foley
  The two music beds, the night bed, the clock tick, the wind and the
  murmur heard through a wall.

- **Freesound, CC0 1.0 per file**, no credit required, given anyway. Each
  file's licence was read on its own page (`ASSETS.csv` has the URL):
  barefoot footsteps by Yuval (205835), SpliceSound (338106), tothrec2
  (596538) and bruno.auzet (720441); wind by dhallcomposer (697217) and
  florianreichelt (459981); thunder by lennyboy (244053); Market Row's night air by leonelmail (427841).
  The district nights: Larkhill by robmerkle (162317), the Old Lanes by
  Eigeus (584048), Hillcrest by SukritSen (482687), Tower Quay by
  softwalls (385104), Lampside by vonfleisch (270881), The Green by kyles
  (451946). Crowd walla: hobonski (703644), brunoboselli (634880), kyles
  (405308), moxobna (46310), Breviceps (465699), florianreichelt (451733).
  Brand venues: CHallSmith (870512), cynthia_1968 (342638), martian
  (194636), kyles (637625), BageBoy (402845), evsecrets (332271),
  rocketchicken (421858), Elizabethmoimane (766036), nicotep (745877).
  Engines: amthomas101 (175836), lmbubec (119455), brucehep (724078),
  TheNashvilleJason (420464), JPBILLINGSLEYJR (484486), bikesnbassboi
  (540398), lauramellis (263111), Ryding (110130).
  The rest of the city: Snapper4298 (166703), clif_creates (251977),
  xkeril (628404), brunoboselli (871591).

Nothing is ripped from another game, film or brand, and nothing carries a
logo. No sound in the set is a voice saying words in any language: the game
ships globally, and a background that speaks has to speak somewhere.

## The city's surfaces and light

- **ambientCG** by Lennart Demes — CC0 1.0, no credit required —
  https://ambientcg.com — the asphalt (`Asphalt031`), slab paving (`Tiles038`)
  and plaster (`Plaster001`) the street's surfaces are baked from.
- **Poly Haven** by Greg Zaal and contributors — CC0 1.0, no credit required —
  https://polyhaven.com — the daylight sky (`kloofendal_48d_partly_cloudy_puresky`)
  that lights and reflects in the street.
- **Basis Universal transcoder** by Binomial LLC — Apache License 2.0 —
  https://github.com/BinomialLLC/basis_universal — shipped with three.js and
  served from `apps/client/public/assets/basis/` to decode the KTX2 textures.
- **postprocessing** by Raoul van Rüschen — Zlib — and **n8ao** by N8python —
  ISC (its repository also carries a CC0 dedication) — the post-processing
  stack and its ambient occlusion.

## 3D models from Sketchfab (CC BY 4.0)

Each model below was downloaded through Sketchfab's API by `tools/sketchfab/`, its licence read on its own record, then optimised and rescaled. They are library candidates until the main coordinator approves them.

- "Highrise concept" (https://sketchfab.com/3d-models/5d28f929fb8f45e2860370a6d82fca56) by VertaScan (https://sketchfab.com/VertaScan), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "High Rise Building Props" (https://sketchfab.com/3d-models/adc2f3679d364051a6a707cc79ad62d5) by VertaScan (https://sketchfab.com/VertaScan), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Building Modern Glass" (https://sketchfab.com/3d-models/1f79bf7c0d2c4d55b9958596543411a8) by overfota1988 (https://sketchfab.com/overfota1988), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Modern Blue Glass Skyscraper (Game-Ready)" (https://sketchfab.com/3d-models/a4ab70d7250d4ddaba2c8a27562956b6) by azoz@toji (https://sketchfab.com/Mohamedezzat12), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "City pack 7" (https://sketchfab.com/3d-models/6550e37439814c348e2c884aa740ca3c) by Pasha (https://sketchfab.com/Pasha.), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "High rise building (improved SketchUp reupload)" (https://sketchfab.com/3d-models/b05e137cee37443e91d750cd9e86d91d) by bean(alwayshasbean) (https://sketchfab.com/alwayshasbean), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Modern Building Design" (https://sketchfab.com/3d-models/c98f7de66b754cdea6e15224ba27eeb4) by stha8848.ramit (https://sketchfab.com/stha8848.ramit), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "office building" (https://sketchfab.com/3d-models/b9771e5fed0e4b08abd96fd9aae7d379) by iagoArt3D (https://sketchfab.com/iagoDev), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Realistic Storefront by Jungle Jim" (https://sketchfab.com/3d-models/a6a237f6b4ef4b6b95b0403d4ffc6978) by Jungle Jim (https://sketchfab.com/jungle_jim), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Street Lamp" (https://sketchfab.com/3d-models/9a09a3a47b03435f8d7d329d80e86516) by desvat (https://sketchfab.com/desvat), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Scifi Lamp" (https://sketchfab.com/3d-models/0ebe1c2b306c493ba4903f09c979739c) by Jokond (https://sketchfab.com/Jokond), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Modern Bench 1" (https://sketchfab.com/3d-models/caa4515e36444e4c8c100296463e83c1) by Elasta Kristya (https://sketchfab.com/luca3d), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "Modern Bench 2" (https://sketchfab.com/3d-models/118e358d76a642329b51c5cdd2ffc1c6) by Elasta Kristya (https://sketchfab.com/luca3d), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- "City Bench" (https://sketchfab.com/3d-models/973507d6b4e44265887f8feffa6de13e) by matejbiskup97 (https://sketchfab.com/matejbiskup97), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
