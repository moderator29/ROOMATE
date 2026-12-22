/**
 * Whom the crowd steps round, and by how much: the roommates playing a scene
 * and, since 22 December, the players. Until then a shopper queued on the
 * very spot a player stood at the counter, one body inside the other.
 */

import { CROWD } from '@roomate/content';
import type { CrowdCastSpot } from '@roomate/sim';
import { spotsOfKind, type CharacterSpot } from '../presence/characterSpots.ts';

const found: CharacterSpot[] = [];

export function givenRoom(out: CrowdCastSpot[]): CrowdCastSpot[] {
  out.length = 0;
  out.push(...spotsOfKind('staged', found));
  const room = CROWD.spacing.playerClearMetres;
  for (const kind of ['player', 'remote']) {
    for (const { x, z } of spotsOfKind(kind, found)) out.push({ x, z, room });
  }
  return out;
}
