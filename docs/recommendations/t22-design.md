# Design lane recommendations (`t22-design`)

What, why, size, and where it stands. Newest at the bottom of each group.

## Built

- **One token source and a 17-piece kit** (`styles/system.css`, `kit/`, `docs/design/SYSTEM.md`). Why: three looks in one product. Size: done, milestone 1.
- **A guard that only lets the slop counts fall** (`tools/guards/oneLook.test.ts`). Why: a rule that is only written down drifts back. Size: small.
- **Tabs refuse a sixth item.** Why: ten truncated bottom tabs. Size: small.

- **`RaccoonStage`, `Portrait`, `Thumb`, `DayBar`, `Earned`** in the kit. Why: the kit had nothing of ROOMATE in it. Size: done.
- **The cast's light measured against the sheets** and a rig and grade that hit them on brown fur and cloth (`SYSTEM.md` section 9). Size: done for the stage.

## Proposed to other lanes (through the lead)

- **The flat's character light: use the stage's rig and grade.** What: (1) tune the raccoon's materials _after_ cloning, not before, so the shader hooks (`onBeforeCompile` and its cache key) are on the material that is drawn: call `tuneCharacterMaterials` on the cloned scene, as `scene/studio/RaccoonStage.tsx` does; (2) no filmic tone mapping on the character pass, or the flat's exposure lowered until the Boss's chest fur measures 0.37 value in a flat still; (3) keep `CHARACTER_LIGHT.grade` (saturation gain 1.3, Boss exposure 0.42, Bill-Payer 1.25) as it now is in `packages/content/src/stage.ts`, which the flat already reads. Why: lane `bodies` measured the Boss at 0.57 value and 0.44 saturation in the flat against 0.37 and 0.58 on his sheet; restoring the old shader made him paler because the old shader added light and had no exposure. Check with `tools/design/cast-light.py` patches on a flat still. Size: small for whoever owns the flat's character rig. Note: the grade is in the shared material function, so wherever the flat's hooks do survive today the Boss gets darker at once; that is the intended direction.
- **Re-render the portraits** (`pnpm portraits`) with the new rig. Size: small, needs the render lock.

## Next (mine, in order)

2. **The first journey on the kit:** loading, title, sign-in, character creation, first entry to the flat. The target is the landing hero (`docs/screens/d21-landing/round3-hero-1440x900.jpg` on `d21-landing`): raccoons with character on screen from the first second, the place behind them, type and one gold key over it; never an empty strip or a form. Size: large.
3. **Point the older tokens at the new palette** (`--c-night*` to the ink ramp, `--font-*` to Mona Sans) so every screen not yet moved stops being charcoal overnight. Why: cheapest single step toward one look. Needs a word with the HUD lane first: it changes their colours too. Size: small to do, medium to check.
4. **Menu shell regroup to five places** (Home, Wardrobe, Map, Wallet, Me), with Den and profile merged into Me. Written up in `docs/design/JOURNEYS.md`. Size: medium.
5. **Swap the toast host** to the kit's `Toast` so news looks the same everywhere. Size: small.

## Needs the founder

- Nothing yet.
