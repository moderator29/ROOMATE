# The older tokens re-pointed at daylight and ink (branch `t22-design-remap`)

One commit, for the coordinator to merge or not. It changes values only, in `styles/tokens.css`, `styles/themes.css`, `styles/identity.css`, `index.html` and the manifest: charcoal becomes ink navy, the warm paper of the map, the wardrobe and the phone becomes daylight, the purple boot colour becomes ink, and both older typefaces become Mona Sans. No component or screen file is touched, so every screen that has not moved to the kit yet wears the one look at once.

Twelve screens before and after at 390x844 are here (`<screen>-before-390x844.jpg`, `<screen>-after-390x844.jpg`), with two contact sheets (`sheet-before.jpg`, `sheet-after.jpg`): home, jar, work, life, events, friends, ranks, den, profile, map, wardrobe, settings.

## Contrast

Worked out for every text and mark colour on the four ink surfaces, old against new. Two pairs fell under 4.5 to 1 and were corrected in the same commit:

| Pair | Before | After the remap alone | As committed |
| --- | --- | --- | --- |
| jade on the raised card (`--c-jade` on `--c-night-lift`) | 4.78 | 4.49 | jade lifted to `#3aa876` |
| coral text on the lit step (`--c-coral-text` on `--c-night-rise`) | 4.90 | 4.34 | coral text lifted to `#f48b7a` |

Already under 4.5 before, and still: violet on any ink surface (3.3 to 3.7, was 3.0 to 3.6), coral as a mark on raised cards (4.0, was 4.2), jade on the lit step (3.5, was 4.0). These are marks and fills rather than reading text in the screens pictured, but each is a debt for the screen's move to the kit.

Cream and soft text rose or held on every surface (cream 14.1 to 18.4; soft text 6.7 to 11.2).

## What changed for the worse, by screen

- **Home:** the headline "Flat 3B is still standing." is wider in the new face and now runs under the wordmark's strapline. The column was already too narrow (one word per line before); the screen is rebuilt in the first journey.
- **Everywhere a number is set in tabular figures** (the clock on Work, coin counts): Mona Sans draws its tabular zero with a slash. Readable, but not the look; the kit sets numbers in the text face instead.
- **Home's ten bottom tabs** are cut exactly as before ("Frie...", "The ..."). Not caused by this, not fixed by it.

## What did not change

No state disappeared in the twelve: selected segments (Life, Settings), disabled keys (Work's "Start the shift"), progress bars, badges and the map's open and shut marks all still read. The loading and character creation screens are not pictured: both are being rebuilt on the kit in the main branch.

## Not checked

Only 390x844 was shot. The HUD in play was not shot (it is session A's, and a 3D page): its plates read `--hud-*`, which follow the same ink values. Text that was sized to fit in the narrower older face may wrap elsewhere as it did on Home.
