# Network access

Simplest: set the Claude Code environment to **Full** network access. If you use a custom allowlist instead, add every domain below. Each one is here for a reason.

## Build and install (required)

| Domain | Why |
| --- | --- |
| registry.npmjs.org | Install packages |
| nodejs.org | Node and corepack downloads |
| github.com, api.github.com, codeload.github.com, raw.githubusercontent.com, objects.githubusercontent.com | Push code, read library source and examples, download releases |
| cdn.jsdelivr.net, unpkg.com | Decoders (Draco, meshopt, KTX2 Basis) and checking library versions |
| playwright.azureedge.net, playwright.download.prss.microsoft.com, cdn.playwright.dev | Browsers for Playwright screenshots and tests |

## Services we use (required)

| Domain | Why |
| --- | --- |
| api.meshy.ai, docs.meshy.ai, and the asset download host the Meshy API returns | Generate, rig and download the raccoon models |
| vercel.com, api.vercel.com | Client deploys and preview links |
| railway.com, railway.app, backboard.railway.com | Game server deploys and logs |

## Documentation (read before using an API)

| Domain | Why |
| --- | --- |
| threejs.org | three.js docs and the examples gallery: lighting, shadows, animation mixing, GLTF loading |
| docs.pmnd.rs, r3f.docs.pmnd.rs, drei.docs.pmnd.rs, zustand.docs.pmnd.rs | React Three Fiber, drei helpers, zustand |
| docs.colyseus.io | Rooms, state sync, reconnection, deployment |
| gltf-transform.dev | Model compression and merging clips |
| vite.dev, vitest.dev, playwright.dev, zod.dev | Tooling docs |
| developer.mozilla.org | Web APIs: touch, pointer events, audio, fullscreen, vibration, screen orientation |
| web.dev | Mobile web performance, installable web apps |
| caniuse.com | What works in Safari on iPhone and iPad |
| discourse.threejs.org | Answers to real three.js problems, mobile performance threads |

## Assets (check each licence)

| Domain | Why |
| --- | --- |
| kenney.nl | CC0 furniture, props, UI packs and sounds |
| quaternius.com | CC0 low-poly furniture and household packs |
| poly.pizza | Search low-poly props (licence per model) |
| polyhaven.com, dl.polyhaven.org | CC0 textures and lighting (HDRI) |
| ambientcg.com | CC0 textures |
| freesound.org | Sound effects (CC0 or CC-BY only) |
| opengameart.org | Sounds and music (CC0 or CC-BY only) |
| fonts.google.com, fonts.gstatic.com, fontshare.com | Fonts |
| lucide.dev | Icon set |

## Ideas and references (look, never copy)

| Domain | Why |
| --- | --- |
| gameuidatabase.com | Thousands of real game interface screens: HUDs, menus, character select, choice panels |
| interfaceingame.com | Game interface screenshots by genre, including cosy and life sims |
| github.com/pmndrs | Open-source R3F games and demos: character controllers, cameras, mobile input |
| threejs.org/examples | Techniques for toon shading, outlines, soft shadows |
| itch.io | Small browser games: how indie sims handle mobile controls and onboarding |
| sketchfab.com | Browse low-poly room and character styles for reference (download only with a licence that allows it) |
| dribbble.com, behance.net | Cartoon game UI and character card styles |
| gamedeveloper.com, gdcvault.com | Articles and talks on game feel, onboarding and multiplayer design |
| web.dev, developer.apple.com | Mobile Safari and iPad behaviour for web games |

Use these for ideas, layouts and techniques. Never copy another game's art, logos or interface.
