/**
 * The game's living background.
 *
 * The beds tell you where you are; this tells you that the place is
 * inhabited. Over whatever bed is playing, it scatters single sounds at
 * random moments, random gains and random pitches — a bird, a dog two
 * streets off, a car going past the window, a crate landing on a stall, a
 * floorboard, the neighbours laughing through the wall — so the same
 * fourteen seconds of bed never arrive at the ear the same way twice.
 *
 * It follows the place and the hour: birds in the morning and crickets at
 * night, stall calls on the Row and only while it is trading, rain on the
 * glass when the sky is wet. The timetable is data in `@roomate/content`
 * and the choosing is `ambientLife.ts`; this is only the clock that drives
 * them and the bus calls that follow.
 *
 * While a journey is being watched the scene comes from the story's current
 * beat rather than from the player's place, so the bed crosses from the
 * stairwell to the street to the market hall as the raccoon walks. Mounted
 * once on the shell beside `useCityTone`, so it survives a screen change and
 * never restarts on one. One timer, a second apart: a background
 * that cost a frame would not be worth having.
 */

import { useEffect, useRef } from 'react';
import { MARKET_ROW } from '@roomate/content';
import { clockHour, weatherOnDay } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { fadeSoundGain, loopSound, playSound } from './bus.ts';
import { bedsFor, openingWait, scattersFor, sceneOf, shapeScatter } from './ambientLife.ts';
import { storyScene } from './storyScene.ts';
import type { SoundId } from './sounds.ts';

/** Milliseconds between looks at the timetable. */
const TICK_MS = 1_000;

export function useAmbientLife(): void {
  /** When each scattered event is next due, as a page-clock millisecond. */
  const due = useRef(new Map<string, number>());
  /** The beds this scene has running, so leaving it can fade them out. */
  const beds = useRef(new Set<SoundId>());
  /** The scene we last set up for, so a crossing resets the timetable. */
  const scene = useRef<string | null>(null);

  useEffect(() => {
    const tick = (): void => {
      const now = Date.now();
      const place = usePlace.getState().place;
      const clock = useGameStore.getState().clock;
      const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
      const weather = weatherOnDay(MARKET_ROW.seed, clock.day);
      const wet = weather.id === 'rain';
      /*
       * A story in flight says where the ear is; the place id only says
       * where the body will be put down. See `storyScene.ts`.
       */
      const here = storyScene() ?? sceneOf(place);

      // A new place starts a new timetable: a market's crates must not keep
      // landing after the player has walked into a shop.
      if (scene.current !== here) {
        scene.current = here;
        due.current.clear();
        for (const bed of beds.current) fadeSoundGain(bed, 0, 900);
        beds.current.clear();
      }

      // The beds this place wants now. Anything no longer wanted fades out;
      // a bed whose hour has come fades in rather than starting at level.
      const wanted = bedsFor(here, hour, wet);
      const names = new Set(wanted.map((bed) => bed.sound as SoundId));
      for (const bed of [...beds.current]) {
        if (names.has(bed)) continue;
        fadeSoundGain(bed, 0, 1_200);
        beds.current.delete(bed);
      }
      for (const bed of wanted) {
        const id = bed.sound as SoundId;
        loopSound(id);
        if (!beds.current.has(id)) {
          beds.current.add(id);
          fadeSoundGain(id, bed.gain, 1_600);
        }
      }

      // And the life over them. One event at most per sound per tick, so a
      // tab that was asleep for a minute does not come back as a stampede.
      for (const scatter of scattersFor(here, hour, wet)) {
        const key = `${scatter.scene}:${scatter.sound}`;
        const at = due.current.get(key);
        if (at === undefined) {
          due.current.set(key, now + openingWait(scatter, Math.random) * 1_000);
          continue;
        }
        if (now < at) continue;
        const shape = shapeScatter(scatter, Math.random);
        playSound(shape.sound, { gain: shape.gain, rate: shape.rate });
        due.current.set(key, now + shape.waitSeconds * 1_000);
      }
    };

    tick();
    const timer = window.setInterval(tick, TICK_MS);
    return () => {
      window.clearInterval(timer);
      for (const bed of beds.current) fadeSoundGain(bed, 0, 300);
      beds.current.clear();
      due.current.clear();
      scene.current = null;
    };
  }, []);
}
