# The render foundation: how every scene gets high-gen light

Owner: Systems. Code: `apps/client/src/render/foundation/`. Tuning: `packages/content/src/render/look.ts`.
Implements `docs/HIGH-GEN-UPGRADE.md` items 1 (PBR materials), 2 (IBL and soft sun), 5 (fog and grade) and 9 (phones scaled down, never off).

## Use it in your scene (five lines)

```tsx
import { PCFShadowMap } from 'three';
import { RenderFoundation } from '../render/foundation/RenderFoundation.tsx';
import { useGradeLut, useLook } from '../render/foundation/hooks.ts';
import { PostStack } from '../render/PostStack.tsx';

<Canvas shadows={{ type: PCFShadowMap }}>
  <RenderFoundation district="downtown" hour={hour} focusRef={focus} />
  {/* your scene */}
  <PostStack settings={settings} lut={useGradeLut(useLook('downtown', hour).grade)} />
</Canvas>;
```

- Pick the `district` from `LOOK_DISTRICTS`: `downtown`, `residential`, `coastal`, `park`, `mall`, `airport` or `interior`.
- Pass `hour` as hours since midnight, fractions allowed, from the sim clock.
- `focusRef.current` is `[x, y, z]`: what the sun's shadow must cover, usually the player. It is read every frame.
- `parts` turns pieces off where your scene already has its own:
  - `{ sun: false }` if you light your own sun;
  - `{ backdrop: true }` to show the sky image behind outdoor scenes;
  - `{ fog: false }` to leave the air alone.
- Put `useGradeLut` inside the canvas (it is a hook). The `PostStack` `lut` prop is optional. Without it, the old fixed grade stays.

## What each piece does

| Piece     | File                  | What it does                                                                                                                                                                                       |
| --------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Look      | `look.ts`             | `lookAt(district, hour)` blends the hour keys (`HOUR_LOOKS`) and leans them per district (`DISTRICT_LOOKS`). Returns the sky, the environment strength, the fog colour and density, and the grade. |
| Sky light | `HdriEnvironment.tsx` | Loads an approved 1k Poly Haven HDRI once per session, prefilters it through PMREM and sets it as `scene.environment`. It can also be the backdrop.                                                |
| Sun       | `SunShadow.tsx`       | A directional sun. The shadow frustum covers `shadowReach` metres around the focus at the tier's map size, snapped to whole texels so edges do not crawl. PCF soft edges.                          |
| Air       | `Atmosphere.tsx`      | Height fog (`../heightFog.ts`) tinted to the sky at that hour, never grey. Interiors have none.                                                                                                    |
| Grade     | `gradeLut.ts`         | Lift, gain, gamma, contrast, saturation and temperature, baked into a 32³ lookup table. `useGradeLut` rebakes it in place, so the post stack is never rebuilt as the hour moves.                   |
| Materials | `pbr.ts`, `usePbrSet` | The `PBR_SETS` maps (colour, normal, ORM) at 1k on phones and 2k on desktop (`TEXTURE_LADDER`), as WebP. `wearPbr(material, id, maps, { metres })` tiles a set at real-world scale.                |

## Real materials on your surfaces

```tsx
const maps = usePbrSet('terrazzo-white');
const anisotropy = useAnisotropy();
useMemo(() => {
  if (maps) wearPbr(material, 'terrazzo-white', maps, { metres: [8, 24], anisotropy });
}, [maps]);
```

- Size the UVs 0 to 1 across the whole surface and pass its size in metres. The set's `tileMetres` sets the repeat.
- Roughness and metalness come from the ORM map. The material's own `roughness` and `metalness` become multipliers of 1.

## Getting a new material or sky into the game

1. **Find candidates.** Run `NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/fetch-ambientcg.ts --q "wood floor" --use "what it is for" [--limit 6 --category Interiors --subcategory "Living rooms"]`.
   - Each result becomes a gallery candidate with a preview, a licence note and its facts.
   - The tool runs the ingest itself.
2. **Approval.** The main coordinator approves it in the gallery.
3. **Add the set.** Add it to `PBR_SETS` with its gallery id, its ambientCG id and its tile size.
4. **Bake it.** Run `NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/bake-pbr.ts <scratch-dir> <set-id>`.
   - It refuses anything the register does not show as approved.
   - It writes `apps/client/public/assets/textures/pbr/<set>/{1k,2k}/{color,normal,orm}.webp` and logs every file in `ASSETS.csv`.
5. **Skies.** Add the sky to `HDRIS` with its approved gallery id, then run `NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/fetch-hdri.ts <id>`. The file is md5-checked and logged in `ASSETS.csv`.

Candidates registered on 15 December, waiting for approval (20 in all):

- wood floors: acg-woodfloor051, 064, 070, acg-planks037a
- plaster: acg-plaster001, 007, acg-paintedplaster017, acg-concrete034
- oak slats: acg-woodsiding005, 008, 009, 013
- fabric: acg-fabric084 to 087
- stone: acg-marble012, 016, acg-travertine009, acg-onyx015

## The physical sky (desktop, tablet and mid-tier phones)

The HDRI is still the light. The physical sky (`@takram/three-atmosphere`) is what you see behind the world: a real sky and horizon for the hour, the air between the camera and the far buildings, and on desktops and tablets real clouds (`@takram/three-clouds`).

```tsx
const look = useLook('downtown', hour);
const sky = usePhysicalSky(hour, look.band, settings.post);
<RenderFoundation district="downtown" hour={hour} focusRef={focus}
  parts={{ backdrop: sky === undefined }} />
<PostStack settings={settings} lut={useGradeLut(look.grade)} sky={sky} />
```

- When the sky is on, turn the HDRI backdrop off: the sky draws behind everything.
- Where a scene's ground stops short of the horizon, add `<FarGround />`. It is a wide disc of distant land just under the street, which the fog blends into the sky. Without it, the band under the horizon is black.
- The sky follows the game's sun (`skyAt`). Cloud cover goes by band (`PHYSICAL_SKY.cloudCoverage`).
- The tables are built on the GPU in idle moments after the scene starts. On a real GPU that takes under a second; the sky is dark until then.
- Tuning: `PHYSICAL_SKY` in `packages/content/src/render/look.ts`. That covers exposure, latitude, the far ground's colour and cloud quality.

## Wet ground

```ts
const wet = makeWetSurface(material); // patches the material in place, PBR maps and all
wet.setWetness(0.8); // 0 dry, 1 after a downpour
```

- Wet ground darkens, goes glossy and gathers puddles in world space, so a road made of many tiles puddles as one surface.
- The puddles reflect the sky light through PMREM. There is no screen-space pass, because realism-effects does not run on three 0.187 (DECISIONS, 15 December).
- Tuning: `WET_SURFACE`.

## Phones

- The low tier still gets the sky light, fog and 1k materials. It drops the shadow map and post stack, as `GRAPHICS_TIERS` already says.
- The mid tier gets a 1024 shadow map over 24 m, 1k materials and the LUT grade.
- The high tier gets 2048 over 34 m, 2k materials, AO and the grade.
- No frame rate is claimed. Measure it on a device.

## Review page

Open `/render.html?district=downtown&hour=18.5` with the dev server running. Add `&sky=physical` for the physical sky and `&wet=0.8` for wet ground. `&still=1` draws twice a second, so a software renderer has idle time to build the sky. Every PBR set is on the ground, with a mirror ball, a lacquer ball, a matte ball and plaster blocks, all under that district's sky at that hour. Shots are in `docs/screens/render-foundation/`.
