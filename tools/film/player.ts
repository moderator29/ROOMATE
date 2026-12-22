/**
 * Who plays in a `play` shot: a save past the welcome, with the interface's
 * own movement on, the sharpest graphics and no sound. What the purse holds
 * is where the shot starts; everything spent in it is really spent.
 */

import type { CharacterId } from '../../packages/content/src/index.ts';

export interface FilmPlayer {
  readonly id: CharacterId;
  /** Whole Coins in the purse as the shot opens. Left out: 4,000. */
  readonly coins?: number;
  readonly name?: string;
}

/** The storage key the client keeps its profile under (`state/profile.ts`). */
const PROFILE_KEY = 'roomate.profile.v2';

/** Runs in the page before the game reads its save. */
export function playerScript(player: FilmPlayer = { id: 'boss' }): string {
  const save = {
    name: player.name ?? 'Maple',
    characterId: player.id,
    personality: 'chill',
    created: true,
    coinsMinor: (player.coins ?? 4000) * 100,
    xp: 0,
    settings: {
      masterVolume: 0,
      soundVolume: 0,
      musicVolume: 0,
      ambienceVolume: 0,
      voiceVolume: 0,
      muted: true,
      quality: 'high',
      reducedMotion: false,
      haptics: false,
      textSize: 'regular',
      stickSide: 'left',
      highContrast: false,
    },
    stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0, coinsEarnedMinor: 0 },
    welcome: { done: [], skipped: true },
    coached: true,
    build: { height: 1, girth: 1 },
  };
  return `window.localStorage.setItem(${JSON.stringify(PROFILE_KEY)}, ${JSON.stringify(JSON.stringify(save))});`;
}
