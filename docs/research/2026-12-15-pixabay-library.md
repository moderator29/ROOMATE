# Pixabay library for the pitch videos (15 December 2026)

A small, hand-checked staging library to lift the two pitch videos: **Flat 3B**
(cosy apartment, day and 3am) and **the snowy street at blue dusk**. Nothing here is
wired into the game or the first-load bundle. Files live in `assets/library/pixabay/`.
The contact sheet is `docs/screens/pixabay/contact-sheet.png`.

## What the API really gives

- **Images** (`https://pixabay.com/api/`) and **videos** (`https://pixabay.com/api/videos/`).
  Those are the only two endpoints in the official docs (pixabay.com/api/docs).
- **No music and no sound effects.** The docs have no audio endpoint. A probe of
  `api/music/`, `api/sounds/` and `api/audio/` returned 404/403. Pixabay's audio is on
  the website only, and the website was **not** scraped. If we want Pixabay audio, a
  person downloads it by hand from the page, and it is logged like any other asset.
- **Resolution:** a standard key gets `largeImageURL`, which is at most 1280 px.
  `fullHDURL` (1920 px) and the original `imageURL` need an account approved for full
  API access. So textures here are 1024 px. Getting 2048 px would need that approval;
  it is a request to Pixabay, not a purchase.
- **Rules from the docs:** 100 requests a minute per key; results must be cached for
  24 hours; no permanent hotlinking (download the files first); no systematic mass
  downloads. `tools/pixabay/pixabay.ts` caches every answer in `tools/pixabay/.cache/`
  (gitignored) for 24 hours, spaces its requests, and downloads each pick once.
- **Licence:** Pixabay Content License. Commercial use and changes are allowed and
  credit is not required. It forbids selling or sharing the files on their own, and it
  forbids anything with a recognisable person, brand, logo, landmark or artwork used in
  a misleading way. Every pick was checked by eye against that list.

## The tool

```bash
pnpm pixabay search images "<query>" [--orientation horizontal] [--per 30]
pnpm pixabay search videos "<query>"
pnpm pixabay get image <id> <out-file>
pnpm pixabay get video <id> <out-file> [--size tiny|small|medium|large]
```

The key comes from `PIXABAY_API_KEY`. It travels only as the `key` query parameter.
The script never prints a URL, and every line it writes, errors included, passes
through a redactor. No new dependency: it uses Node's own `fetch`.

## What was kept (26 sources, 27 files, 8.0 MB)

Textures are a 1024 px tileable WebP. Each was centre-cropped, its lighting flattened
(vignettes removed) and its colour balanced warm (city surfaces only half as much). The
seams were blended. The red brick and the white tile were cropped to a whole number of
pattern repeats first, so they tile cleanly.

| File                                              | Where it goes                                                     | Derive next                              |
| ------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| `textures/wood-floor-oak.webp`                    | Flat 3B living-room and bedroom floor                             | normal + roughness                       |
| `textures/wood-planks-warm.webp`                  | Feature wall, shelves, kitchen table                              | normal + roughness                       |
| `textures/rug-rag-woven.webp`                     | Hallway runner, kitchen mat                                       | normal; maybe desaturate                 |
| `textures/rug-shag-cream.webp`                    | Living-room rug under the sofa                                    | normal, fully rough                      |
| `textures/fabric-linen.webp`                      | Sofa, cushions, curtains, lampshades (tint per object)            | fine-weave normal                        |
| `textures/fabric-knit-grey.webp`                  | Throw on the sofa and bed                                         | normal                                   |
| `textures/plaster-white.webp`                     | Base wall for every room in Flat 3B (tint warm)                   | normal + roughness                       |
| `textures/plaster-warm-sand.webp`                 | Stairwell, building facade render                                 | normal                                   |
| `textures/tile-white-wall.webp`                   | Kitchen splashback, bathroom walls                                | normal + roughness; clean one faint seam |
| `textures/marble-white.webp`                      | Kitchen counter, bathroom vanity                                  | low roughness                            |
| `textures/brick-red.webp`                         | Street facades; exposed brick wall in Flat 3B                     | normal + AO from mortar                  |
| `textures/asphalt-dry.webp`                       | Street surface; wet look via roughness + puddle mask              | normal + roughness + puddle mask         |
| `textures/snow-ground.webp`                       | Snow on pavements, roofs, car tops, window ledges                 | normal + roughness, sparkle in shader    |
| `textures/snow-cobbles.webp`                      | Snowy side street and courtyard                                   | normal; slight ghosting near edges       |
| `textures/glass-pebbled.webp`                     | Bathroom window, front-door glass                                 | use as a refraction normal only          |
| `backdrops/night-city-warm-bokeh.webp`            | Flat 3B window at 3am                                             | none: a far plane behind the glass       |
| `backdrops/night-city-blue-bokeh.webp`            | Flat 3B window at blue dusk                                       | none                                     |
| `backdrops/day-city-soft.webp`                    | Flat 3B window by day                                             | none                                     |
| `backdrops/snowy-street-night.webp`               | Street-side window; city pitch intro plate                        | none (blurred so cars are unreadable)    |
| `overlays/snow-bokeh.webp`                        | Soft snow layer outside the window                                | none                                     |
| `overlays/snow-bokeh-screen.webp`                 | Same photo on black, for screen/additive blending over the street | none                                     |
| `overlays/warm-bokeh.webp`                        | Cosy depth layer for the 3am mood and menus                       | none                                     |
| `overlays/frost-window.webp`                      | Frost in the corners of the night window                          | alpha mask from luminance                |
| `videos/snowy-park-lamps.mp4` (654 kB, 10 s loop) | TV or laptop in the night scene                                   | none                                     |
| `videos/fireplace-logs.mp4` (1.2 MB, 10 s loop)   | TV "fireplace channel" gag; flickering light source               | none                                     |
| `videos/wok-cooking.mp4` (1.6 MB, 10 s)           | Cooking show on the kitchen TV                                    | play as a cut, the loop crossfade shows  |
| `videos/abstract-gold.mp4` (344 kB, 8 s loop)     | Laptop screensaver, idle TV                                       | none                                     |

Videos are H.264, 960x540, 25 fps, no audio, with `faststart`. Each loop crossfades
its last second into its first, so it repeats without a jump.

Every file is in `ASSETS.csv` (licence "Pixabay Content License", author, source page).
Every source page is in `assets/gallery/register.json` as `discovered`, with one small
preview (`pxb-*` ids, batch `assets/gallery/inbox/pixabay-library-2026-12-15.json`).
`snow-bokeh-screen` sits on the `pxb-snow-bokeh` record because it is the same photo.

## Rejected, and why

- **White painted brick** (2068283): too few, too large bricks. The seam blend left
  grey smears and no clean repeat exists in the photo.
- **Reeded glass** (2198953): the coloured background behind the glass makes it tile
  as visible bands.
- **Wet asphalt** (926437): it had a drain grate, and its big wet patches repeat
  visibly when tiled. A wet road is better made from the dry asphalt with a roughness
  and puddle mask.
- **Snow ground, first pick** (7634083): shallow depth of field, half the frame is
  blurred. It was replaced by 8306815.
- Seen and passed over: most "city skyline" results show named landmarks or famous
  skylines. Many "city night" and "snowy city" results show people, readable shop signs
  or car plates. Tartan and ethnic-pattern textiles were skipped (country-specific).
  Kitchen tile searches returned whole kitchens, not surfaces.

## What to do next

1. Derive normal and roughness maps for the 15 textures (a small `tools/textures/`
   script from luminance: a Sobel normal, roughness from inverted local contrast), then
   KTX2 for the game.
2. Wire the three window backdrops behind Flat 3B's window as an unlit far plane that
   switches by time of day. Add the snow overlay as a slow-scrolling plane between the
   glass and the backdrop.
3. Put `fireplace-logs.mp4` and `snowy-park-lamps.mp4` on the TV as a `VideoTexture`
   that loads after first play, never in the first-load bundle.
4. If 2048 px textures are wanted, ask Pixabay to approve the key for full API access.
