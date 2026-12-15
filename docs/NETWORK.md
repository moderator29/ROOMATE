# Network access

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

**Use Full network access.** Set the Claude Code environment to Full. Free asset sites often send downloads through other hosts (Google Drive, itch.io storage, CDNs), so a fixed list will miss some. Full access covers every site below and any download link they redirect to.

If you must use a custom allowlist, add every domain in this file. When a download fails with a network error, add the host named in the error.

## 1. Build and install (required)

| Domain | Why |
| --- | --- |
| registry.npmjs.org | Install packages |
| nodejs.org | Node and corepack downloads |
| github.com, api.github.com, codeload.github.com | Push code, read library source and examples |
| raw.githubusercontent.com, objects.githubusercontent.com | Download files and releases from GitHub |
| cdn.jsdelivr.net, unpkg.com | Model decoders (Draco, meshopt, Basis for KTX2) and checking library versions |
| playwright.azureedge.net, playwright.download.prss.microsoft.com, cdn.playwright.dev | Browsers for Playwright tests and screenshots |

## 2. Services we use (required)

| Domain | Why |
| --- | --- |
| api.meshy.ai, docs.meshy.ai, assets.meshy.ai, and any download host the Meshy API returns | Generate, rig and download the raccoon models |
| vercel.com, api.vercel.com | Client deploys and preview links |
| railway.com, railway.app, backboard.railway.com | Game server deploys |

## 3. Documentation (read before using an API)

| Domain | Why |
| --- | --- |
| threejs.org | three.js docs and the examples gallery |
| docs.pmnd.rs, r3f.docs.pmnd.rs, drei.docs.pmnd.rs, zustand.docs.pmnd.rs | React Three Fiber, drei, zustand |
| docs.colyseus.io | Rooms, state sync, reconnection, deployment |
| gltf-transform.dev | Model compression and merging animation clips |
| vite.dev, vitest.dev, playwright.dev, zod.dev | Tooling docs |
| developer.mozilla.org | Web APIs: touch, pointer events, audio, fullscreen, vibration, orientation, manifest |
| web.dev | Mobile web performance and installable web apps |
| caniuse.com | What works in Safari on iPhone and iPad |
| developer.apple.com | Safari on iPhone and iPad, home-screen web apps |
| discourse.threejs.org | Answers to real three.js problems, mobile performance threads |
| discoverthreejs.com, sbcode.net | three.js guides and worked examples |
| supabase.com | Docs for the later stages |

## 4. Free 3D models and props

| Domain | Licence | Good for |
| --- | --- | --- |
| kenney.nl | CC0 | Furniture Kit, room props, UI packs, sounds |
| kaylousberg.com, kaylousberg.itch.io | CC0 (KayKit packs) | Chunky low-poly furniture and props that fit the green references |
| quaternius.com | CC0 | Low-poly furniture and household packs |
| poly.pizza, static.poly.pizza | Per model: check each | Fast search of low-poly props |
| polyhaven.com, dl.polyhaven.org, api.polyhaven.com | CC0 | Models, textures and lighting |
| itch.io, itch.zone | Per pack: check each | Many asset packs are hosted here |
| drive.google.com, drive.usercontent.google.com | Download host | Some free packs (Quaternius and others) download from Google Drive |

## 5. Free textures and lighting

| Domain | Licence |
| --- | --- |
| polyhaven.com, dl.polyhaven.org | CC0 textures and HDRI lighting |
| ambientcg.com, acg-download.struffelproductions.com | CC0 textures (the second domain is ambientCG's download host) |

## 6. Free sound and music

| Domain | Licence |
| --- | --- |
| kenney.nl | CC0 sound packs: interface clicks, footsteps, impacts |
| freesound.org, cdn.freesound.org | Per file: use CC0, or CC-BY with a credit |
| opengameart.org | Per file: CC0 or CC-BY only |
| mixkit.co, assets.mixkit.co | Mixkit free licence: commercial use allowed, check the page |
| pixabay.com, cdn.pixabay.com | Pixabay content licence: free commercial use, check the page |
| sonniss.com | Royalty-free game audio bundles, check the bundle licence |

## 7. Fonts and icons

| Domain | Why |
| --- | --- |
| fonts.google.com, fonts.googleapis.com, fonts.gstatic.com | Open-licence fonts. Download the files into the repo; do not load from Google at run time |
| fontshare.com, api.fontshare.com, cdn.fontshare.com | Free commercial fonts |
| lucide.dev | The icon set |

## 8. Ideas and references (look, never copy)

| Domain | Why |
| --- | --- |
| gameuidatabase.com | Thousands of real game interface screens: HUDs, menus, character select, choice panels |
| interfaceingame.com | Game interface screenshots by genre, including cosy and life sims |
| github.com/pmndrs | Open-source React Three Fiber games and demos: controllers, cameras, mobile input |
| codesandbox.io, csb.app | Live R3F examples linked from the pmndrs docs |
| threejs.org/examples | Techniques for toon shading, outlines and soft shadows |
| itch.io | Small browser games: mobile controls and onboarding in indie sims |
| sketchfab.com | Low-poly room and character styles, for reference. Download only with a licence that allows it |
| dribbble.com, behance.net | Cartoon game interface and character card styles |
| gamedeveloper.com, gdcvault.com | Articles and talks on game feel, onboarding and multiplayer design |

## 9. Needs a login (ask me)

| Domain | Why |
| --- | --- |
| mixamo.com | Free humanoid animations, if Meshy's are not good enough. Needs an Adobe login, so I download them |
| sketchfab.com downloads | Most downloads need an account |

Use references for ideas, layouts and techniques. Never copy another game's art, logos or interface. Log every download in `ASSETS.csv`.
