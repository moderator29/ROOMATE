# What this machine can actually do

> The founder's rule, 8 December: **"Do not claim a tool is connected if it
> is not."** Every line here was produced by running the command, in this
> container, on the date shown. Nothing is here because the stack is
> supposed to have it.

Checked 2026-12-08.

## 1. Present and working

| Tool               | Version / path                              | What we use it for                                 |
| ------------------ | ------------------------------------------- | -------------------------------------------------- |
| Node               | 22.23.5                                     | everything                                         |
| pnpm               | 10.28.0                                     | the workspace                                      |
| TypeScript         | 5.9.3, strict, `exactOptionalPropertyTypes` | `pnpm typecheck`                                   |
| Vite               | 8.4.1 (Rolldown)                            | the client                                         |
| React              | 19.3.1                                      | the client                                         |
| three.js           | 0.187.0                                     | the 3D world                                       |
| @react-three/fiber | 9.8.2                                       | scene architecture                                 |
| @react-three/drei  | 10.7.9                                      | helpers and controls                               |
| zustand            | 5.1.0                                       | view state                                         |
| howler             | 2.2.4                                       | audio                                              |
| Colyseus           | 0.18                                        | the server and the shared state                    |
| zod                | 4.6.7                                       | validating every client message                    |
| vitest             | 5.1.2                                       | 1638 unit tests                                    |
| Playwright         | 1.65.2                                      | end-to-end and every screenshot                    |
| Chromium           | `/opt/pw-browsers/chromium`                 | the browser Playwright drives                      |
| ffmpeg             | `/usr/bin/ffmpeg`                           | video, if we ever record a flow                    |
| ImageMagick        | `/usr/bin/convert`                          | cropping references                                |
| Python 3           | `/usr/local/bin/python3` + `sharp` via Node | cutting reference sheets, painting out brand marks |
| `gh`               | authenticated                               | the repository                                     |

**Connected services, verified by calling them:** Vercel (the client
deploys), Meshy (image-to-3D; the key is an environment secret and is never
printed), GitHub.

## 2. Not here, and what that costs us

| Missing                               | Consequence                                                                                            | What we do instead                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A GPU** (`/dev/dri` does not exist) | **A frame rate cannot be measured in this container.** Any "60 fps" claim from here would be invented. | We report **draw calls and triangle counts**, which are real and portable, and keep the budgets in `CLAUDE.md` §9. A frame rate needs a real phone. |
| Blender                               | no modelling or rigging pipeline locally                                                               | Meshy for models; glTF by hand where it is simple                                                                                                   |
| glTF-Transform CLI                    | compression is not automated                                                                           | listed in `CLAUDE.md` §7; to be added with a dated decision when assets justify it                                                                  |
| Railway token                         | the game server is not deployed from here                                                              | `docs/TODO.md` has carried this as blocked since prompt 02                                                                                          |

## 3. Worth connecting, and why

Not installed. Each needs a dated line in `docs/DECISIONS.md` before it goes
in — `CLAUDE.md` §7 — however good it looks on a list.

- **glTF-Transform** (CLI): meshopt/Draco compression and KTX2 textures.
  Already named in the stack; the first real character batch is the moment.
- **A navigation mesh library**: NPCs that walk round furniture rather than
  along authored points. The largest single win for §13's "world that is
  actually alive", and the one most likely to pay for its own weight.
- **An animation timeline library**: the founder's "beautiful zoom-out
  transitions" and "cinematic introductions to a place". Weigh it against
  what CSS and `useFrame` already do; we have shipped every transition so
  far without one.
- **Spatial audio** beyond howler's panner: only once there is a street
  worth listening to.

## 4. What needs the founder, and nothing else will do

1. **A Railway token**, or the decision to deploy the server another way.
2. **The list of places** the city is made of. Nothing in `places.ts` is a
   clinic, a club, a lecture hall, a watch house or a terminal, and travel
   and regulars are both blocked behind it. Names must be ours and belong
   to no country.
3. **Approval for the next Meshy batch** (11 characters, 51 credits each,
   561 total) — never run without a yes.

## 5. The standing honesty rule

If a report here says a thing works, somebody ran it. If a number appears,
it was measured. Where neither is true the line says so instead.
