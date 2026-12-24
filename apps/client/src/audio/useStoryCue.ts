/**
 * Story mode's score (layer 4, D-S2): one cue per district, over the city.
 *
 * While a journey plays, the music slot carries the cue of the district the
 * journey is heading for; the city's beds keep playing underneath it, so the
 * story is the same game rather than a cutscene. Arriving (or skipping)
 * hands the music back to whatever was on before, over the engine's fade:
 * nothing cuts. Mounted on the shell beside the soundscape.
 */

import { useEffect, useRef } from 'react';
import { SOUND_ZONES, STORY_CUE, TRAVEL_PLAYBACK, type AudioLevelName } from '@roomate/content';
import { useTravel } from '../map/travelStore.ts';
import { musicWantedNow, setMusic } from './engine/engine.ts';
import { zoneOf } from './engine/rules.ts';
import type { SoundId } from './sounds.ts';

/** The cue for a journey's destination: its district's, else Market Row's. */
export function storyCueFor(place: string): AudioLevelName {
  const zone = SOUND_ZONES[zoneOf(place)];
  const district = zone.kind === 'interior' ? (zone.outside ?? 'market-row') : zone.id;
  const key = district === 'market-row-side' ? 'market-row' : district;
  return STORY_CUE[key] ?? STORY_CUE['market-row'] ?? 'storyCueMarketRow';
}

export function useStoryCue(): void {
  /* A walk or a taxi is over before a cue has begun: only a ride long enough to hear one has it. */
  const travelling = useTravel(
    (s) => s.journey?.phase === 'travelling' && s.playbackSeconds > TRAVEL_PLAYBACK.maxRealSeconds,
  );
  const to = useTravel((s) => s.journey?.plan.to ?? null);
  /** What was playing before the journey, to hand back on arrival. */
  const before = useRef<SoundId | null>(null);
  const playing = useRef(false);

  useEffect(() => {
    if (travelling && to !== null) {
      if (!playing.current) before.current = musicWantedNow();
      playing.current = true;
      setMusic(storyCueFor(to));
      return;
    }
    if (!playing.current) return;
    playing.current = false;
    setMusic(before.current);
  }, [travelling, to]);
}
