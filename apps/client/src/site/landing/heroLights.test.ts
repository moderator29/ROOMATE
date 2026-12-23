import { expect, it } from 'vitest';
import { HERO } from '../copy/landing.ts';
import { LIGHTS, lightOf, shownAt } from './heroLights.ts';
import { lookAt } from './hello.ts';

it('never greets an hour the picture does not show', () => {
  for (let hour = 0; hour < 24; hour += 1) {
    const shown = shownAt(lookAt(hour));
    expect(LIGHTS[shown]).toBeDefined();
    expect(lightOf(shown)).toBe(LIGHTS[shown]);
    expect(HERO.hours[shown]).toHaveLength(2);
  }
});
