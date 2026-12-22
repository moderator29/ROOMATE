import type { DayPhase } from '@roomate/content';
import { useGameStore } from '../game/store.ts';

/** What a panel is drawn on: daylight, or ink. The kit's `data-rm`. */
export type PanelGround = 'day' | 'ink';

/** `docs/design/SYSTEM.md` section 2: a sheet is daylight, and ink from evening to dawn. */
export function groundAt(phase: DayPhase): PanelGround {
  return phase === 'evening' || phase === 'night' ? 'ink' : 'day';
}

/**
 * The ground every panel over the game stands on, by the game's own clock.
 * Off the game there is no hour, so it is day. It changes twice a game day,
 * and only then does a panel draw again.
 */
export function useGround(): PanelGround {
  return useGameStore((s) => groundAt(s.phase));
}
