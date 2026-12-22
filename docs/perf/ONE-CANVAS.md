# One canvas for the flat and the street: the plan

22 December 2026, load lane. **Nothing here is built.** The frame lane owns what a frame costs and should read steps 2 to 5 first.

## The short answer

One canvas saves time on the way **back**, not on the way out the first time. On this machine the second trip outside takes 24.4 s to be ready, and about 7.9 s of that is work the page had already done and threw away with the old canvas. The first trip outside keeps nearly all of its cost, because the street's shaders have never been built before.

Do steps 1 and 2 now: they are small and good in themselves. Decide on the rest after measuring a real phone, where building shaders costs something quite different from here.

## What was measured

Software drawing, 4 cores, no GPU, a 117x253 window, no slowdown, one browser. These are seconds on this machine, **not on a phone**; only the shares are worth carrying over. Shader and texture time is the time the page spent inside those calls.

| Crossing | Ready | Before the place is mounted | Waiting for files and the player | Building shaders and textures | First two frames | Shader links in all of it | Texture uploads |
|---|---|---|---|---|---|---|---|
| Out, first time | 23.5 s | 3.6 s | 8.7 s | 0.1 s | 10.6 s | 5.4 s | 0.4 s |
| Home, first time | 3.7 s | 0.4 s | 0.9 s | 0.7 s | 1.3 s | 0.2 s | 0.4 s |
| Out, second time | 24.4 s | 2.0 s | 3.9 s | 4.6 s | 13.7 s | 7.3 s | 0.5 s |
| Home, second time | 4.3 s | 0.4 s | 1.0 s | 0.7 s | 1.8 s | 0.5 s | 0.4 s |

- The second trip out fetched no files at all and was no faster. All it gained in files it spent building the same shaders again.
- 8.5 to 8.7 s of each trip's first two frames is the software renderer drawing. One canvas does not change that, and a phone does not have it.
- The "before the place is mounted" time is the street's own set-up in React: towers, planting, roads and painted facades.

### What one canvas would save

| Crossing | Saved | Why |
|---|---|---|
| Out, first time | little: only shaders and textures the flat already uses | the street's are new to the page |
| Home, first time | up to 0.8 s of 3.7 s | links, uploads, ending the old context |
| Out, second time and after | up to 7.9 s of 24.4 s | links 7.3 s, uploads 0.5 s, ending the old context 0.1 s |
| Home, second time and after | up to 1.1 s of 4.3 s | the same |

"Up to", because it is only true if the shaders are kept when the street is taken down (step 4). Without that step the saving is close to nothing.

## What each canvas owns today

| | Flat (`scene/HouseScene.tsx`) | Street (`world/StreetScene.tsx`) |
|---|---|---|
| Tone mapping when there is no post stack | Khronos neutral, `LIGHTING.exposure` | AgX, `CITY_LIGHT.exposure` |
| Shadows | always on, `PCFShadowMap` | on only if the tier has them, `PCFShadowMap` |
| Edge smoothing | `antialias` when the tier has no post stack | the same |
| Camera | near 0.1, far 100 | near 0.3, far 900 |
| Sun | `SunRig`, fixed on the middle of the home, `homeShadowMapSize` | `SunShadow`, follows the player, `shadowMapSize` |
| Kept still shadows | `StillShadows`, one per sun | the same, one per sun |
| Light from the sky | interior HDRI, loaded late | downtown HDRI, and the city's own mirror for the glass |
| Backdrop and haze | `SunRig` colour and fog | physical sky, snow sky or panorama, and height fog |
| Post stack | interior grade | downtown grade, with the physical sky's effects in front |
| Everything else per canvas | quality ladder, warm-up, camera rig, footsteps, the ear, other players | the same components, mounted a second time |

The coast, the train ride, the cabin and the jump each have a canvas of their own as well. They are outside this plan.

## What breaks when they share

1. **Edge smoothing cannot change.** It is chosen when the context is made. Both ask for the same thing today (`!settings.post`), but the quality ladder may lower the tier *between* places, and today the next canvas opens in the new tier. With one canvas a lowered tier would lose its smoothing until the page is reloaded.
2. **Tone mapping is part of the shader.** On the low tier the two places use different curves, so changing `toneMapping` at the door rebuilds every shared shader. With the post stack on, both draw without it and nothing changes.
3. **Shadows on or off is part of the shader too**, and so are the number and kind of lights. A shared material (the raccoon's fur) has one version for the flat's lights and one for the street's. Both are kept only while the material is.
4. **Two suns.** Each brings its own shadow map and its own `StillShadows`, which moves itself to the front of the scene's children and hides still casters from three. Two alive at once in one scene would fight over that. The old one must be gone before the new one starts.
5. **Things set on the scene by hand.** `scene.background`, `scene.fog`, `scene.environment` and `environmentIntensity` are set and cleared by about a dozen components. With a new canvas each starts clean. With one, whoever forgets to clear leaves a snow sky over the kitchen.
6. **The camera.** The rig reads the far plane once, as its canvas set it. In one canvas the near and far planes have to change at the door, before the rig mounts.
7. **The post stack is rebuilt anyway.** The street has the sky's effects in front and its own grade, so its combined shader is a different one. It is a handful of programs, not the street's 180.
8. **The fade.** `PlaceTransition` covers the swap and waits for `worldLoad`. With two canvases the old picture disappears with its canvas. With one, the last frame of the flat stays on the canvas under the card: harmless while the card is solid, wrong if it is ever see-through.
9. **Memory does not fall by itself.** Ending a canvas is what frees the street's textures on the card today (234 out there, about 90 at home). With one canvas nothing frees them until something asks. A phone that closes heavy pages would then be worse off than now.
10. **`LetGoOfCanvas` never runs**, because the canvas never goes. It was built for two canvases.

## The order, each step leaving the game working

1. **One list of what a place asks of its canvas.** A small `PlaceLook` per place: tone mapping, exposure, shadows, near, far. Both scenes read theirs from it. Nothing changes on screen. *Check: the same screenshots before and after.*
2. **Every hand-set scene property cleans up after itself**, through one shared hook, with a test that mounts and unmounts each owner and finds the scene as it was. Worth doing even if we stop here. *Check: the test.*
3. **Lift the canvas out** of both scenes into one `WorldCanvas` in `game/FlatGame.tsx`, but give it `key={outside ? 'street' : 'home'}`. The game behaves exactly as today, still with two contexts, and the scenes are now only their contents. *Check: the trips count and the screenshots.*
4. **Keep what is worth keeping.** Shaders live as long as their materials, and React throws the street's own materials away when it unmounts. The street's materials must belong to the page and not to the component; many already do. Add a rule for what is freed at the door: textures over a set size go, shaders stay. *Check: the programs count after a trip home stays up, the textures count comes back down.*
5. **Take the key away on the medium and high tiers.** The door now applies the new `PlaceLook`, waits a frame for the old sun to go, then mounts the new place. *Check: `pnpm perf:trips`: shader programs built on the second trip should fall from about 180 to a few dozen.*
6. **The low tier last, or never.** Its tone curves differ (point 2). Either give both places one curve, which is a change of look and the founder's to approve, or leave the low tier with two canvases.

Steps 1 to 3 change nothing a player can see. Step 5 is the only one that can go wrong in front of them, and putting the key back undoes it.

## Risks

- **Memory on small phones** is the biggest. Two places' textures in one context may be what closes the page. Step 4's freeing has to be proven first, with `pnpm perf:trips`.
- **A lost context takes both places down**, where today a door quietly gives a fresh one.
- **A wrong saving.** If phones build shaders side by side quickly, 7.3 s here may be under a second there. No phone has been measured. That number decides whether steps 4 and 5 are worth it.
- **Leftovers from the last place** (point 5) look like random lighting bugs, and only appear after a certain walk.

## What it does not fix, and what would

- **The first trip outside.** The street's shaders could be built while the player is still in the flat, which needs one context. That is the strongest reason to go as far as step 5, and it is the only thing here that helps the trip every new player makes. It is not in the savings above, because it has not been measured.
- **The street's set-up in React**, 2.0 to 3.6 s before anything is mounted. That can be cut without one canvas, by doing more of it in the flat's idle moments, as the roads and the planting already are.
