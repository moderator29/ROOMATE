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

  > "Oculus Audio Pack 01" by Oculus VR, LLC
  > (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/),
  > licensed under CC BY 4.0. Files renamed to the UCS naming convention;
  > OGG previews transcoded from the original WAVs. Trimmed, cross-faded
  > into loops, filtered and re-encoded to mono MP3 for ROOMATE.

- **foley** by Constructive — CC0 1.0, no credit required —
  https://github.com/constructive-io/media-engine-library-foley
  The two music beds, the night bed, the clock tick, the wind and the
  murmur heard through a wall.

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
