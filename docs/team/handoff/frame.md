# Handoff: lane `frame` to lane `load`

22 December 2026. Branch `d21-frame`, worktree `/home/user/ROOMATE/.claude/worktrees/d21-frame`. The base is merged up to `ae738f5ad`. My light up to `446775a87` is already in the coordinator's tree; everything after it is not.

## Commits after `446775a87`, and whether anybody has seen them

| Commit      | What                                                                                                      | Seen on screen                                                                                        |
| ----------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `5cbef5a94` | `tools/perf/hours.ts` counts shadows apart, `--radii`                                                     | a tool                                                                                                |
| `f5777f272` | Deeper blue by day; noon sun 1.9                                                                          | Yes: 12, 15, 16, 18, 23. Its longer lamp reach was dropped when the base's own lamp change was merged |
| `342946eb6` | `shadowRadius` 4 to 1; a ceiling on the sun's glare on the road; `--walk`                                 | Yes, same pictures. The ceiling was wrong and is replaced below                                       |
| `985a46545` | Afternoon sky stays blue until the sun is low; road glare is a share (`WET.sunGlare` 0.15), not a ceiling | **No**                                                                                                |
| `9f66cd8a6` | Lamp pools lie over the pavement; noon sun 1.6, fill 2.2                                                  | **No**                                                                                                |

Do not merge the last two before somebody has looked.

## Open items, in order

1. **`CITY_LIGHT.shadowRadius`, now 1.** Measured at 16:00 on Market Row at two pixels to the point. The figure is the mean difference from a 5-pixel median over the shadow's edge, so it counts dots and also hard edges.

   | Radius | 0           | 1           | 1.5        | 2    | 2.5  | 4        |
   | ------ | ----------- | ----------- | ---------- | ---- | ---- | -------- |
   | Grain  | 0.29        | 0.32        | 0.41       | 0.52 | 0.59 | 0.71     |
   | By eye | clean, hard | clean, soft | faint grid | grid | grid | all grid |

   Picture: `docs/screens/d21-frame/shadow-radius-0-1-1.5-2-2.5-4-twice-size.jpg`. At one pixel to the point the edge at radius 1 still showed small teeth. I think the glare ceiling caused them, because it flattens the soft part; not proven. Next: 16:00 with `--radii 0,0.5,1 --walk 2`, then a raccoon close up with the sun on them. Neither the close-up nor the moving check was done. `graphics.test.ts` pins it between 0 and 1.5.

2. **Lamp pools** (`world/life/Lamps.tsx`, `poolHeight.ts`). Each now lies 1.2 cm over the highest ground at its middle and half way out. A test holds every pool over 0.1 m; the old 0.09 m fails it. Strength is still `LAMPS.poolLift` 0.8 and has not been judged. It multiplies what is there, so snow takes more light than asphalt. Next: a night picture on a pavement with snow, dry and in rain. Snow heaps stand higher than the pool, so expect them to stay unlit. The base's lamps now have a cut-off cone (`STREETLIGHT.coneCos` 0.72); I kept those numbers and have not seen them with my light.
3. **Tower Quay at noon.** The pavement read about 190 of 255 with the sun at 2.1. It is now 1.6 with fill 2.2. Next: take the same view again, and check that Market Row at noon, mostly in tower shade, has not gone dull.
4. **The three changes of `f7df30916` nobody had seen.** Deeper blue: seen, good. Less noon sun: seen at 1.9, since lowered again. Longer lamp reach: dropped.
5. **Snow diamonds.** `winter/snowGrain.ts` makes the glints round, 3.5 mm, and fades them out between 4 m and 1.5 m from the lens. Never looked at. If diamonds are still there, look at the falling flakes (`winter/Snowfall.tsx`) instead.
6. **The budget tool.** `pnpm perf:frame --scenes <id> --check` works (`docs/perf/STAY-IN-BUDGET.md`). No budget lines yet for the mall, the station, Loft 3B or the new Market Row. `docs/perf/FRAME.md` and `RULES.md` do not mention `hours.ts` or `useCoversWorld`.
7. **The new Market Row.** Judge the light there again; the old stand is gone.

## What the light costs

Same stand and hours, base `9f42f5715` then `446775a87`, every pass counted, one frame each:

| Hour | Calls    | Triangles      | Programs |
| ---- | -------- | -------------- | -------- |
| 8    | 147, 146 | 304.7k, 307.3k | 99, 100  |
| 12   | 145, 143 | 297.9k, 297.7k | 95, 96   |
| 16   | 146, 146 | 300.2k, 307.2k | 99, 98   |
| 18   | 145, 145 | 303.2k, 304.9k | 99, 100  |
| 23   | 146, 149 | 313.0k, 336.4k | 100, 101 |

23:00 is 7.5 per cent up. Different passers-by stood near the lens, which I take to be the cause; not isolated. Frame time before and after was never measured. A build with `origin/t23-areas` merged drew 410k to 485k at the same stand.

## Not done

- The Green (every try ended before a picture), the coast at 18:00, Tower Quay at 16:00, overcast noon, rain, snow.
- The white tower edges: switching the air pass off (`--no-air`) to prove the cause was never run.
- Walking from the flat to the street, a face with the sun behind it, and dark interface text over the new sky.
- The flat's window showing the hour outside: no proposal written.
- The covered world (`perf/worldCovered.ts`): draw calls of the flat with the porter open, and the first frame after closing.
- Shader families for `CityTowers`, `roomGlass`, `StillShadows`, `PostStack`. The models that only draw shadows, looked at. The 300k against 350k comparison.
- `const hours = lightHour(minuteOfDay / 60);` in The Green and Tower Quay. `tools/guards/lightHour.test.ts` prints the line when a place lacks it.

## Seen, and belongs to others

- White vans stay white at night, in the base too. Not traced (vehicles).
- A pale patch with a straight edge on the road at night, in the base too. Perhaps a headlight's beam; not traced (vehicles).

## Tests

- Passed on `9f66cd8a6`: `pnpm typecheck`; 278 tests in `world/life`, `world/road`, `world/city`, `scene/lighting` and `graphics.test.ts`; eslint on the four files changed in `world/life`.
- Passed after that, on the same code: guards (but one), `tools/perf`, `winter`, `sea`, `perf`, `kit` and `zebraRoutes`, 354 tests. `zebraRoutes` had failed once before on its 5 s limit, under load.
- **Fails:** `tools/guards/shaderKeyNames.test.ts`, on `world/winter/snowCover.ts` (the `-car` part of its shader key). The file and the guard are the same as in the base `ae738f5ad`, so the base should fail too; I did not run it there. Left alone.
- Not run since merging `ae738f5ad`: the rest of the suite and the end-to-end tests.

## Taking pictures of the light

Build with `import.meta.env.DEV` on (the script at the end; save it outside the repo as `build.mjs`), serve it, then one hold of the lock per run, under three minutes:

```
node build.mjs "$PWD" /tmp/<yours>/dist [districts]
cp -rsn "$PWD"/apps/client/public/. /tmp/<yours>/dist/
cd apps/client && npx vite preview --outDir /tmp/<yours>/dist --port <port> --strictPort --bypass-lock
flock -w 3000 /tmp/roomate-render.lock timeout 175 npx tsx tools/perf/hours.ts --base-url http://127.0.0.1:<port> \
  --out /tmp/<yours>/strip --settle 4000 --at street:street-e2:0.51:270 --face 270 --dsf 1 --hours 12,15,16,18,23
```

Hours are the clock's; in winter the light runs up to 1.75 h ahead. `--at` without `--face` failed on the last build I tried ("The camera ladder has no stops"). Hours already saved in `--out` are skipped.

```js
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const [tree, outDir] = process.argv.slice(2);
process.env.NODE_ENV = 'production';
process.chdir(`${tree}/apps/client`);
const { build } = await import(
  pathToFileURL(createRequire(`${tree}/apps/client/package.json`).resolve('vite')).href.replace(
    /index\.cjs$/,
    'dist/node/index.js',
  )
);
await build({
  root: `${tree}/apps/client`,
  configFile: `${tree}/apps/client/vite.config.ts`,
  mode: 'production',
  define: { 'import.meta.env.DEV': 'true' },
  logLevel: 'warn',
  build: {
    minify: false,
    outDir,
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: {
      input: Object.fromEntries(
        [...(process.argv[4] ?? '').split(',').filter(Boolean)].map((p) => [
          p,
          `${tree}/apps/client/${p}.html`,
        ]),
      ),
    },
  },
});
console.log('built', outDir);
```
