/**
 * The story's trust nudges, handed to the roommates in the flat.
 *
 * The story keeps a running total per roommate in its save (`from>you`).
 * The flat's agents are built fresh each time the game mounts, so the
 * whole total is handed over once per game, and each later nudge as the
 * difference — never the total twice.
 */

import { useEffect, useRef } from 'react';
import { CHARACTERS, type CharacterId } from '@roomate/content';
import type { GameApi } from '../../game/types.ts';
import { useStorySave } from '../../state/storySave.ts';

const SUFFIX = '>you';
const IDS = new Set<string>(CHARACTERS.map((one) => one.id));

function isCharacter(id: string): id is CharacterId {
  return IDS.has(id);
}

export function useStoryTrust(game: GameApi): void {
  const trust = useStorySave((s) => s.story.trust);
  const given = useRef<{ game: GameApi; totals: Record<string, number> } | null>(null);

  useEffect(() => {
    if (given.current?.game !== game) given.current = { game, totals: {} };
    const totals = given.current.totals;
    for (const [key, total] of Object.entries(trust)) {
      if (!key.endsWith(SUFFIX)) continue;
      const from = key.slice(0, -SUFFIX.length);
      if (!isCharacter(from)) continue;
      const delta = total - (totals[from] ?? 0);
      if (delta === 0) continue;
      game.nudgeTrust(from, delta);
      totals[from] = total;
    }
  }, [game, trust]);
}
