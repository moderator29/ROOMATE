/**
 * Fairlight Square, heard: the trees and birds over it by day, its own
 * night after dark, and the fountain at its centre. Lane 29, on Lane 16's
 * engine.
 *
 * Three emitters, registered while the street is mounted: the garden and
 * the night garden as **area** emitters over the square's own rectangle
 * (heard from its nearest edge, so walking in from the Row brings them up),
 * and the fountain as a point at the water. The engine does the distance,
 * the voices and the fades; this only says where they are and hands the
 * garden over to the night on the same curve as the districts' night beds
 * (`nightShare`), with rain thinning the birds and the crickets.
 */

import { useEffect } from 'react';
import { SQUARE_TONE, isWetWeather, squareObjects } from '@roomate/content';
import { clockHour } from '@roomate/sim';
import { weatherToday } from '../world/weatherNow.ts';
import type { DistrictLayout } from '@roomate/world';
import { useGameStore } from '../game/store.ts';
import { registerEmitter } from './engine/engine.ts';
import { nightShare } from './placeTone.ts';

/** Seconds between hand-over readings: the curve moves over sim hours. */
const EVERY_MS = 1_000;

export function SquareTone({ layout }: { readonly layout: DistrictLayout }): null {
  useEffect(() => {
    const square = layout.square;
    if (square === null) return;
    const fountain = squareObjects(square).find((object) => object.kind === 'fountain');
    const box = {
      x: [square.x, square.x + square.width] as const,
      z: [square.z, square.z + square.depth] as const,
    };
    const garden = registerEmitter({ sound: 'toneGarden', box, height: 4, loop: true });
    const night = registerEmitter({ sound: 'toneSquareNight', box, height: 1, loop: true });
    const water =
      fountain === undefined
        ? null
        : registerEmitter({
            sound: 'toneFountain',
            at: () => ({ x: fountain.x, y: 0.8, z: fountain.z }),
            cls: 'medium',
            loop: true,
          });
    const handOver = (): void => {
      const clock = useGameStore.getState().clock;
      const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
      const wet = isWetWeather(weatherToday(clock.day).id);
      const weather = wet ? SQUARE_TONE.wetFactor : 1;
      const dark = nightShare(hour);
      garden.setGain((1 - dark) * weather);
      night.setGain(dark * weather);
    };
    handOver();
    const timer = window.setInterval(handOver, EVERY_MS);
    return () => {
      window.clearInterval(timer);
      garden.dispose();
      night.dispose();
      water?.dispose();
    };
  }, [layout]);

  return null;
}
