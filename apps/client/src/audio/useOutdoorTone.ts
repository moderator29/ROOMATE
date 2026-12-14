/**
 * The open air over Market Row: the wind by weather, and the Row's own night.
 *
 * Lane 29, 14 December. `useCityTone` plays the street and the stalls; this
 * adds what the sky and the hour bring. Wind arrives with cloud and rises
 * with rain (`WIND_BED`). After dark the Row's night bed takes over from its
 * day bed rather than the day simply turning down (the ruling of 14 December:
 * "each district gets a distinct night bed"), on the curve `nightShare`
 * shares with Fairlight Square.
 *
 * On the shell beside `useCityTone`, for the same reason: it is not a scene,
 * and it must not restart when the scene remounts. Two readings a second.
 */

import { useEffect } from 'react';
import { MARKET_ROW, SEED_DISTRICT } from '@roomate/content';
import { clockHour, weatherOnDay } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { bedDriver } from './bedDriver.ts';
import { nightShare, windGains } from './placeTone.ts';

const INTERVAL_MS = 500;

export function useOutdoorTone(): void {
  useEffect(() => {
    const light = bedDriver('windLight');
    const strong = bedDriver('windStrong');
    const night = bedDriver('toneRowNight');
    const all = [light, strong, night];

    const tick = (): void => {
      if (usePlace.getState().place !== SEED_DISTRICT) {
        for (const bed of all) bed.drive(0);
        return;
      }
      const clock = useGameStore.getState().clock;
      const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
      const weather = weatherOnDay(MARKET_ROW.seed, clock.day);
      const wind = windGains(weather.id, hour);
      light.drive(wind.light);
      strong.drive(wind.strong);
      night.drive(nightShare(hour));
    };

    tick();
    const timer = window.setInterval(tick, INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      for (const bed of all) bed.stop();
    };
  }, []);
}
