/**
 * The city's ear, mounted once on the shell.
 *
 * Starts the sound engine's loop and tells it, on each of its ticks, where
 * the player is, what hour it is and what the sky is doing. The engine does
 * the rest: the zone, the beds, the life over them, the voices. Replaces the
 * four separate bed drivers (`useCityTone`, `useAmbientLife`, the flat's
 * `RoomTone` timers and the Mend's `WardTone`), which each wrote gains on
 * their own clocks.
 *
 * On the shell rather than in a scene, so a screen change or a scene
 * remount never restarts the city's sound; the engine cross-fades instead.
 * It reads the stores with `getState` on the engine's own tick, so it costs
 * no React render.
 */

import { useEffect } from 'react';
import { SOUND_ZONE_IDS, type SoundZoneId } from '@roomate/content';
import { clockHour } from '@roomate/sim';
import { weatherToday } from '../world/weatherNow.ts';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { CROSSING_SOUNDS } from './crossing.ts';
import { setSubZone, startSoundscape, type SceneSample } from './engine/engine.ts';
import { weatherFromSky } from './engine/rules.ts';

function sample(): SceneSample {
  const { place, crossing } = usePlace.getState();
  const clock = useGameStore.getState().clock;
  const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
  const sky = weatherToday(clock.day);
  return {
    place,
    hour,
    weather: weatherFromSky(sky.id, sky.density),
    crossingSeconds: crossing?.seconds ?? null,
  };
}

/**
 * `?soundZone=<id>` puts the ear in that zone, wherever the body is.
 *
 * A developer instrument, in the family of `?at=`: it exists so the probe
 * end-to-end test (`tests/e2e/sound-zones.spec.ts`) can stand in every zone,
 * including ones whose scenes other lanes have not built yet. Gated on
 * `import.meta.env.DEV` like the others, so it never ships.
 */
function askedZone(): SoundZoneId | null {
  if (!import.meta.env.DEV) return null;
  const asked = new URLSearchParams(window.location.search).get('soundZone');
  return SOUND_ZONE_IDS.find((id) => id === asked) ?? null;
}

export function useSoundscape(): void {
  useEffect(() => {
    const zone = askedZone();
    if (zone !== null) setSubZone(zone);
    return startSoundscape(sample, CROSSING_SOUNDS);
  }, []);
}
