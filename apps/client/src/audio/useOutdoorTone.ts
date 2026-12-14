/**
 * The open air over a district, and the crowd in a place.
 *
 * Lane 29, 14 December. `useCityTone` plays Market Row's street and stalls;
 * this adds what the sky, the hour and the people bring, in whichever
 * district or public room the player is in:
 *
 * - **Wind** by weather (`WIND_BED`), in any district out of doors.
 * - **Each district's own night** (`DISTRICT_NIGHT_BED`): a different
 *   recording per district, handed over from the day across dusk, never
 *   the day bed played quieter (the ruling of 14 December).
 * - **Walla by density** (`WALLA_TIERS`): a few voices, a murmur or a
 *   crowd, outdoors and in, following the crowd share the crowd itself is
 *   drawn from (or Lane 17's real count, through `reportCrowdShare`).
 *
 * On the shell beside `useCityTone`, so it never restarts with a scene. Two
 * readings a second.
 */

import { useEffect } from 'react';
import {
  DISTRICT_NIGHT_BED,
  MARKET_ROW,
  WALLA_INDOOR_SHARE,
  WALLA_SOUND,
  type WallaTier,
} from '@roomate/content';
import { clockHour, weatherOnDay } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { bedDriver, type BedDriver } from './bedDriver.ts';
import { crowdShareNow } from './crowdShare.ts';
import { districtOf, nightShare, wallaGains, wallaKindOf, windGains } from './placeTone.ts';
import type { SoundId } from './sounds.ts';

const INTERVAL_MS = 500;
const TIERS: readonly WallaTier[] = ['sparse', 'busy', 'packed'];

export function useOutdoorTone(): void {
  useEffect(() => {
    const drivers = new Map<SoundId, BedDriver>();
    const bed = (id: SoundId): BedDriver => {
      const existing = drivers.get(id);
      if (existing !== undefined) return existing;
      const made = bedDriver(id);
      drivers.set(id, made);
      return made;
    };
    const nights = Object.values(DISTRICT_NIGHT_BED);
    const walla = [...Object.values(WALLA_SOUND.outdoor), ...Object.values(WALLA_SOUND.indoor)];

    const tick = (): void => {
      const place = usePlace.getState().place;
      const clock = useGameStore.getState().clock;
      const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
      const weather = weatherOnDay(MARKET_ROW.seed, clock.day);
      const targets = new Map<SoundId, number>();

      const district = districtOf(place);
      const night = district === null ? undefined : DISTRICT_NIGHT_BED[district];
      if (district !== null && night !== undefined) {
        const wind = windGains(weather.id, hour);
        targets.set('windLight', wind.light);
        targets.set('windStrong', wind.strong);
        targets.set(night, nightShare(hour));
      }

      const kind = wallaKindOf(place);
      if (kind !== null) {
        const share = crowdShareNow(hour, weather.density);
        const gains = wallaGains(kind === 'indoor' ? share * WALLA_INDOOR_SHARE : share);
        for (const tier of TIERS) targets.set(WALLA_SOUND[kind][tier], gains[tier]);
      }

      for (const id of ['windLight', 'windStrong', ...nights, ...walla] as SoundId[]) {
        const target = targets.get(id) ?? 0;
        if (target > 0 || drivers.has(id)) bed(id).drive(target);
      }
    };

    tick();
    const timer = window.setInterval(tick, INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      for (const driver of drivers.values()) driver.stop();
    };
  }, []);
}
