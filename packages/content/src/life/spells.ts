/**
 * The register of Spells.
 *
 * One list, every chapter, drawn or not. `drawnSpells()` is what a screen
 * reads: it is the only way a Spell reaches a player, so adding a chapter
 * to the list cannot accidentally ship a dead button.
 */

import { ILLNESS } from './illness.js';
import { NIGHT_OUT } from './nightlife.js';
import { AWAY_A_WHILE, NEIGHBOUR_ROW, NIGHT_CLASS, THE_WATCHHOUSE } from './laid-in.js';
import type { SpellDef, SpellKindId } from './types.js';

export const SPELLS: readonly SpellDef[] = [
  ILLNESS,
  NIGHT_OUT,
  NEIGHBOUR_ROW,
  THE_WATCHHOUSE,
  AWAY_A_WHILE,
  NIGHT_CLASS,
];

export function spellById(id: string): SpellDef | undefined {
  return SPELLS.find((spell) => spell.id === id);
}

/** Only the chapters that are finished. What every screen reads. */
export function drawnSpells(): readonly SpellDef[] {
  return SPELLS.filter((spell) => spell.drawn);
}

/** The chapters of one kind, drawn or not. */
export function spellsOfKind(kind: SpellKindId): readonly SpellDef[] {
  return SPELLS.filter((spell) => spell.kind === kind);
}
