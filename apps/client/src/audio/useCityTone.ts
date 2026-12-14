/**
 * The street's ear.
 *
 * Out of doors the game was silent: `Footsteps` and `RoomTone` are mounted
 * inside the flat, so walking out of the front door took a player from a
 * room with air in it to nothing at all. This plays the street's bed while
 * they are on it, at a gain taken from the hour's own crowd share and the
 * day's weather — the same two numbers the crowd itself is drawn from.
 *
 * Mounted on the shell rather than on the street, beside `useLifeInStep`
 * and for the same reason: it is not a screen, it belongs to no lane's
 * scene, and it must not restart every time the scene remounts. It reads
 * twice a second and costs nothing per frame; the arithmetic it reads lives
 * in `cityTone.ts` and is tested on its own.
 */

import { useEffect, useRef } from 'react';
import { MARKET_ROW, SEED_DISTRICT } from '@roomate/content';
import { clockHour, weatherOnDay } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { loopSound, setSoundGain, stopSound } from './bus.ts';
import { marketGain, rainGain, streetGain } from './cityTone.ts';
import { dayShare } from './placeTone.ts';

/** Milliseconds between readings. The curve moves over hours, not frames. */
const INTERVAL_MS = 500;

/** How much of the way to the new gain one reading travels. */
const EASE = 0.22;

/**
 * Below this a bed is silent in practice, and an eased fade never quite
 * reaches zero, so something has to call it. A thousandth of full scale is
 * sixty decibels down: inaudible under anything else on the street.
 */
const SILENT = 0.001;

export function useCityTone(): void {
  const gain = useRef(0);
  const rain = useRef(0);
  const market = useRef(0);

  useEffect(() => {
    const tick = (): void => {
      const outdoors = usePlace.getState().place === SEED_DISTRICT;
      if (!outdoors) {
        if (gain.current === 0 && rain.current === 0 && market.current === 0) return;
        gain.current = 0;
        rain.current = 0;
        market.current = 0;
        setSoundGain('toneStreet', 0);
        stopSound('toneStreet');
        setSoundGain('toneRain', 0);
        stopSound('toneRain');
        setSoundGain('toneMarket', 0);
        stopSound('toneMarket');
        return;
      }
      /*
       * Asked every reading, not once on mount: audio only unlocks inside
       * the player's first tap, and a bed started before that would never
       * have begun playing at all.
       */
      loopSound('toneStreet');
      const clock = useGameStore.getState().clock;
      const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
      const weather = weatherOnDay(MARKET_ROW.seed, clock.day);
      // After dark the Row's night bed takes over (`useOutdoorTone`, Lane 29).
      const target = streetGain(hour, weather.density) * dayShare(hour);
      gain.current += (target - gain.current) * EASE;
      setSoundGain('toneStreet', gain.current);
      /*
       * The stalls, over the traffic. Started with the street rather than
       * on its own schedule: a market row with nobody talking on it was the
       * emptiest thing about standing out of doors.
       */
      const stalls = marketGain(hour, weather.density);
      if (stalls > SILENT || market.current > SILENT) loopSound('toneMarket');
      market.current += (stalls - market.current) * EASE;
      if (stalls === 0 && market.current <= SILENT) {
        market.current = 0;
        setSoundGain('toneMarket', 0);
        stopSound('toneMarket');
      } else {
        setSoundGain('toneMarket', market.current);
      }
      /*
       * The rain is only started when there is rain to play. A dry day is
       * most days, and a silent loop left running would hold a decoded
       * voice open from the first tap to the last for nothing.
       */
      const wet = rainGain(hour, weather.id);
      if (wet > 0 || rain.current > SILENT) loopSound('toneRain');
      rain.current += (wet - rain.current) * EASE;
      if (wet === 0 && rain.current <= SILENT) {
        rain.current = 0;
        setSoundGain('toneRain', 0);
        stopSound('toneRain');
        return;
      }
      setSoundGain('toneRain', rain.current);
    };

    tick();
    const timer = window.setInterval(tick, INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      gain.current = 0;
      rain.current = 0;
      market.current = 0;
      setSoundGain('toneStreet', 0);
      stopSound('toneStreet');
      setSoundGain('toneRain', 0);
      stopSound('toneRain');
      setSoundGain('toneMarket', 0);
      stopSound('toneMarket');
    };
  }, []);
}
