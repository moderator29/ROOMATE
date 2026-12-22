# Design lane recommendations (`t22-design`)

What, why, size, and where it stands. Newest at the bottom of each group.

## Built

- **One token source and a 17-piece kit** (`styles/system.css`, `kit/`, `docs/design/SYSTEM.md`). Why: three looks in one product. Size: done, milestone 1.
- **A guard that only lets the slop counts fall** (`tools/guards/oneLook.test.ts`). Why: a rule that is only written down drifts back. Size: small.
- **Tabs refuse a sixth item.** Why: ten truncated bottom tabs. Size: small.

## Next (mine, in order)

1. **`RaccoonStage`: one raccoon everywhere.** The real 3D model, lit and posed, one canvas, paused when hidden, with a drawn loading state that is never an empty box. Used by character creation, wardrobe, shop, profile. Why: the game shows three different raccoons today. Size: medium.
2. **The first journey on the kit:** loading, title, sign-in, character creation, first entry to the flat. The target is the landing hero (`docs/screens/d21-landing/round3-hero-1440x900.jpg` on `d21-landing`): raccoons with character on screen from the first second, the place behind them, type and one gold key over it; never an empty strip or a form. Size: large.
3. **Point the older tokens at the new palette** (`--c-night*` to the ink ramp, `--font-*` to Mona Sans) so every screen not yet moved stops being charcoal overnight. Why: cheapest single step toward one look. Needs a word with the HUD lane first: it changes their colours too. Size: small to do, medium to check.
4. **Menu shell regroup to five places** (Home, Wardrobe, Map, Wallet, Me), with Den and profile merged into Me. Written up in `docs/design/JOURNEYS.md`. Size: medium.
5. **Swap the toast host** to the kit's `Toast` so news looks the same everywhere. Size: small.

## Needs the founder

- Nothing yet.
