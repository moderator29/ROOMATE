# Sources

The full list of domains, and why each one is needed, is in `docs/NETWORK.md`.

Where to get documentation, code, assets and sounds for ROOMATE. Check the licence on the page every time, and log every download in `ASSETS.csv`.

## Documentation: read before using an API

| What | Where |
| --- | --- |
| three.js docs and examples | threejs.org/docs, threejs.org/examples |
| React Three Fiber | r3f.docs.pmnd.rs |
| drei helpers | drei.docs.pmnd.rs |
| zustand | zustand.docs.pmnd.rs |
| Colyseus 0.18 | docs.colyseus.io |
| glTF-Transform | gltf-transform.dev |
| Meshy API | docs.meshy.ai |
| Vite | vite.dev |
| Playwright | playwright.dev |
| vitest | vitest.dev |
| zod | zod.dev |
| howler | github.com/goldfire/howler.js |
| Supabase (later stages) | supabase.com/docs |
| Vercel | vercel.com/docs |

## Code and libraries worth using

| Need | Library |
| --- | --- |
| Model loading, camera, environment, text | @react-three/drei (useGLTF, useAnimations, Environment, ContactShadows, Html) |
| Turn a GLB into a typed React component | gltfjsx (npx gltfjsx) |
| Fast collision against room meshes | three-mesh-bvh |
| Compressed textures and meshes | glTF-Transform with meshopt and KTX2 |
| Joystick on touch | nipplejs, or a small custom component |
| Post effects, used lightly | @react-three/postprocessing |
| Performance overlay in development | r3f-perf |
| Icons | lucide-react |
| Interface motion | motion (formerly framer-motion) |

Read each library's licence before adding it. Prefer MIT, ISC, Apache 2.0 or BSD.

## 3D models and props

| Source | Licence | Good for |
| --- | --- | --- |
| Kenney (kenney.nl) | CC0 | Furniture kits, kitchen and room props, low-poly style |
| KayKit by Kay Lousberg (kaylousberg.com) | CC0 | Chunky low-poly furniture and props, a close match for the green references |
| Quaternius (quaternius.com) | CC0 | Low-poly furniture and household packs |
| Poly Pizza (poly.pizza) | Mixed: check each model | Fast search of low-poly props |
| Poly Haven (polyhaven.com) | CC0 | Textures, HDRI lighting, some models |
| Meshy (our account, Private licence) | Owned by ROOMATE | Characters and custom hero props |

Props must match the green references: chunky, simple, flat or soft colours, low texture detail. Recolour CC0 props to the palette in `docs/DECISIONS.md`.

## Textures and lighting

| Source | Licence |
| --- | --- |
| Poly Haven textures and HDRIs | CC0 |
| ambientCG (ambientcg.com) | CC0 |

Keep textures small (512 or 1024 px) and convert to KTX2.

## Sound and music

| Source | Licence |
| --- | --- |
| Kenney audio packs | CC0 |
| Freesound (freesound.org) | Per file: use CC0 only, or CC-BY with a credit |
| Sonniss GDC game audio bundles | Royalty-free, check the bundle licence |
| OpenGameArt (opengameart.org) | Per file: CC0 or CC-BY only |
| Mixkit (mixkit.co) | Mixkit free licence: commercial use allowed |
| Pixabay sounds and music (pixabay.com) | Pixabay content licence: free commercial use |

Needed first: footsteps on wood and tile, fridge door and hum, light switch, door, knock, crunch, chitter-style raccoon voices, one daytime loop, one night tiptoe loop.

## Fonts

| Source | Licence |
| --- | --- |
| Google Fonts | OFL |
| Fontshare | Free for commercial use, check each font |

One heavy rounded display face and one clean text face.

## Animation fallback

If Meshy animations are not good enough, Mixamo (mixamo.com) has free humanoid animations usable in games. It needs an Adobe login, so ask me to download them.

## Never use

Assets taken from other games, films or brands. Anything with a logo. Anything with no clear licence. Anything marked non-commercial.
