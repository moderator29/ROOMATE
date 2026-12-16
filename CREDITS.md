# Credits

Third-party assets that need a credit are listed here.

## Fonts

- **Baloo 2** by Ek Type — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Baloo+2
  Used for display type (logo, headings, buttons).
- **Nunito** by Vernon Adams, Cyreal and Jacques Le Bailly — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Nunito
  Used for body and interface text.
- **Sora** by Jonathan Barnbrook and Julián Moncada — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Sora
  Used for the website's display type and captions.
- **Manrope** by Mikhail Sharanda — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Manrope
  Used for the website's reading text.
- **Bricolage Grotesque** by Mathieu Triay — SIL Open Font License 1.1 — https://fonts.google.com/specimen/Bricolage+Grotesque
  Used for the website's headlines.

All five are self-hosted in `apps/client/public/fonts/` as latin and latin-ext woff2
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

## Street cars (15 December 2026)

Seven cars by **DanielZhabotinsky** on Sketchfab, each under **CC BY 4.0**
(https://creativecommons.org/licenses/by/4.0/). Refined for ROOMATE by
`tools/world/refine-vehicles.ts`: number plates and badges removed, rescaled
and re-oriented, parts joined per material, a far level of detail added,
textures re-encoded. All are fictional designs with no real make. Shipped as
`apps/client/public/assets/library/vehicles/street-cars.glb`.

The film's hero car, `apps/client/public/assets/library/vehicles/hero-car.glb`,
is "Ace '11 - Low Poly model" by **DanielZhabotinsky** (CC BY 4.0, link
below), refined by `tools/world/refine-hero-car.ts`: plates and badges
removed, the doors and boot cut free along their shut lines so they open,
and rescaled.

- "Kiri '10 - Low poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/kiri-10-low-poly-model-7fd6e15785fa4aa9bfd6e31eb7c97ba6
- "Ace '11 - Low Poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/ace-11-low-poly-model-055ff8a21b8d4d279debca089e2fafcd
- "Compact '07 - Low poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/compact-07-low-poly-model-25c6874d173a4f6ca63e150bbd505686
- "Sigil '07 - Low poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/sigil-07-low-poly-model-22abe5284d4c4b55920b8462eb24a8c1
- "Urban '10 - Low poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/urban-10-low-poly-model-2866efdfa943484391ef8313768e074d
- "Shvan '92 - Low poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f
- "LCT 3000 '07- Low poly model" by DanielZhabotinsky — CC BY 4.0 — https://sketchfab.com/3d-models/lct-3000-07-low-poly-model-3be03b6a43aa41898c9ca806b8787052

## Models

- **House slippers, a pair** by headless_christ — CC BY 4.0, credit required — https://sketchfab.com/3d-models/ac25fc96e7ff4c138d8503b1072b7ea3
  "house slippers" (https://sketchfab.com/3d-models/ac25fc96e7ff4c138d8503b1072b7ea3) by headless_christ (https://sketchfab.com/headless_christ), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Snake plant in a white pot** by Massimiliano Castiglione — CC BY 4.0, credit required — https://sketchfab.com/3d-models/b7d6a29c6a5342a5823bde8bf9be81dc
  "Sansevieria Snake Plant" (https://sketchfab.com/3d-models/b7d6a29c6a5342a5823bde8bf9be81dc) by Massimiliano Castiglione (https://sketchfab.com/Maxider), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Executive chair, black leather** by clon6767 — CC BY 4.0, credit required — https://sketchfab.com/3d-models/9f95348e7bb74f8abbce55344a5ce70b
  "Office Chair" (https://sketchfab.com/3d-models/9f95348e7bb74f8abbce55344a5ce70b) by clon6767 (https://sketchfab.com/clon6767), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Ergonomic desk chair, grey** by Red Fox / nokillnando — CC BY 4.0, credit required — https://sketchfab.com/3d-models/b228a29fa84544c2be501c295653ffe7
  "Office Chair" (https://sketchfab.com/3d-models/b228a29fa84544c2be501c295653ffe7) by Red Fox / nokillnando (https://sketchfab.com/nokillnando), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Monstera in a stone pot** by MozzarellaARC — CC BY 4.0, credit required — https://sketchfab.com/3d-models/cb9396f16eef466cad54761c99f64d50
  "Monstera B02" (https://sketchfab.com/3d-models/cb9396f16eef466cad54761c99f64d50) by MozzarellaARC (https://sketchfab.com/mozzarellaARC), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Areca palm in a pot** by AllQuad — CC BY 4.0, credit required — https://sketchfab.com/3d-models/92f75abd656049608248cf76a8c88136
  "[FREE] Dyspis Lutescens - Potted Palm" (https://sketchfab.com/3d-models/92f75abd656049608248cf76a8c88136) by AllQuad (https://sketchfab.com/AllQuad), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Bird of paradise in a ceramic pot** by ouadierifi — CC BY 4.0, credit required — https://sketchfab.com/3d-models/63355803f8ec4f4e84ebae2fb7d7265a
  "bird of paradise plant ( Potted Indoor Plant )" (https://sketchfab.com/3d-models/63355803f8ec4f4e84ebae2fb7d7265a) by ouadierifi (https://sketchfab.com/ouadierifi), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Woven outdoor sofa with cushions** by sixonetwo — CC BY 4.0, credit required — https://sketchfab.com/3d-models/e8ffe7c914b24d3488cd1636902d72dd
  "Outdoor Couch Scan MEDPOLY" (https://sketchfab.com/3d-models/e8ffe7c914b24d3488cd1636902d72dd) by sixonetwo (https://sketchfab.com/evan4129), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Woven outdoor armchair with a cushion** by sixonetwo — CC BY 4.0, credit required — https://sketchfab.com/3d-models/7e6a2bd7e4f7459c9c799f3733545b8c
  "Outdoor Chair Scan MEDPOLY" (https://sketchfab.com/3d-models/7e6a2bd7e4f7459c9c799f3733545b8c) by sixonetwo (https://sketchfab.com/evan4129), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Bamboo palm in a tall stone planter** by EBEN STUDIO for ROOMATE, from models by PlantCatalog — CC BY 4.0, credit required — https://github.com/moderator29/ROOMATE/blob/main/assets/gallery/candidates/kit-luxe-palm-bamboo-planter/LICENCE.md
  "Realistic HD Bamboo palm (26/30)" (https://sketchfab.com/3d-models/395858acaf8b40d5ad72f07e645fe7ef) by PlantCatalog (https://sketchfab.com/PlantCatalog), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
- **Lounge chair, sage velvet, slim oak-tone legs** by Sempay_3D — CC BY 4.0, credit required — https://sketchfab.com/3d-models/5a45cfb8abb04d7cbcf147c6eb76f23d
  "Minimalist Upholstered Chair" (https://sketchfab.com/3d-models/5a45cfb8abb04d7cbcf147c6eb76f23d) by Sempay_3D (https://sketchfab.com/sempay_3D), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Optimised and rescaled for ROOMATE.
