/**
 * Which contextual control the flat draws: the action button, or the panel.
 *
 * `docs/INTERACTION-CONTRACT.md` §6 step 4 — "the panel is built behind a
 * flag and proved against the flat alone" — so the two live side by side
 * for exactly as long as it takes to prove the new one. `?panel=1` draws the
 * panel; anything else draws the button the flat has shipped with.
 *
 * Read once, from the address the page was opened with, the same way
 * `perf/stats.ts` reads `?debug=1`: it decides a layout, and a layout that
 * changed under a player mid-game would be worse than either of them.
 */

/** True when this page was opened with the panel asked for. */
export function panelAsked(search: string = window.location.search): boolean {
  return new URLSearchParams(search).get('panel') === '1';
}
