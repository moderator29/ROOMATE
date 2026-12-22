/**
 * The comedy engine's data (`docs/design/COMEDY.md`): bits, the five-way
 * choice, reactions per personality, and the dials. The engine is
 * `packages/sim/src/comedy/`; the stage-direction contract is
 * `docs/design/COMEDY-BEATS.md`.
 */

import type { BitDef } from './types.js';
import { WAVE_1 } from './wave1.js';
import { FITTING_BITS } from './fittings.js';
import { BREAKFAST_BITS } from './breakfast.js';

export * from './types.js';
export * from './tuning.js';
export * from './reactions.js';
export { WAVE_1 } from './wave1.js';
export { FITTING_BITS } from './fittings.js';
export * from './hold.js';
export * from './directed.js';
export { KITCHEN_3AM } from './kitchen3am.js';
export * from './showcase.js';
export * from './kitchen3amPlay.js';
export * from './breakfast.js';

/** Every bit the game ships. Waves are appended as they are built. */
export const COMEDY_BITS: readonly BitDef[] = [...WAVE_1, ...FITTING_BITS];

/** With the ones the story starts itself, which the dice never draw. */
export const EVERY_BIT: readonly BitDef[] = [...COMEDY_BITS, ...BREAKFAST_BITS];

export function bitById(id: string): BitDef | undefined {
  return EVERY_BIT.find((bit) => bit.id === id);
}
export * from './perform.js';
export * from './script.js';
export { GATE_SCENE } from './gateScene.js';
export { STREET_SCENE, streetScenePassing, type StreetSceneDef } from './streetScene.js';
export * from './soundCues.js';
export * from './voices.js';
export * from './voiceover.js';
export * from './airportRadio.js';
export * from './film.js';
export { FILM_1 } from './film1.js';
export * from './film1Lineup.js';
export * from './film1Night.js';
