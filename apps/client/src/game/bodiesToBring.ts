/**
 * The bodies his door waits for: his own, and the roommates who stand beside
 * him as it opens. Known from the household alone, so they can be on their way
 * before there is a scene to ask for them. Each takes a third of a second to
 * get ready once it lands, and asked for by the scene they landed last.
 */

import { FLAT_3B, STAND_IN_MODEL, getCharacter, type CharacterId } from '@roomate/content';
import { createAgents, createRng } from '@roomate/sim';
import { comesWithHim } from '../scene/comesWithHim.ts';
import { houseCast } from './household.ts';

const modelOf = (who: CharacterId): string => getCharacter(who).model ?? STAND_IN_MODEL;

export function bodiesToBring(
  who: CharacterId,
  him: { readonly x: number; readonly z: number },
): readonly string[] {
  /* Where the household stands as a session opens does not turn on chance. */
  const { agents } = createAgents(FLAT_3B, createRng(1), who, houseCast(who));
  const beside = agents.filter(({ id, mover }) => comesWithHim(id, mover, him));
  return [...new Set([who, ...beside.map(({ id }) => id)].map(modelOf))];
}
