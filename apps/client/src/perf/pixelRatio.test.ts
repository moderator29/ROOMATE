import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { drawnRatio, ratioAt } from './pixelRatio.ts';
import { useRelief } from './relief.ts';
import { useProfile } from '../state/profile.ts';

beforeEach(() => {
  vi.stubGlobal('window', { devicePixelRatio: 3, matchMedia: () => ({ matches: true }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
  useRelief.setState({ rung: { step: 0, fpsAtTop: 0 } });
});

it('gives a canvas the ratio the frame rate left it at, however often it is rendered', () => {
  useProfile.setState((now) => ({ settings: { ...now.settings, quality: 'auto' } }));
  expect(drawnRatio()).toBe(1.5);
  useRelief.setState({ rung: { step: 2, fpsAtTop: 20 } });
  expect(drawnRatio()).toBe(1);
});

it('gives a player who picked a step that step, and never more points than the screen has', () => {
  expect(ratioAt('high', 2)).toBe(2);
  expect(ratioAt('low', 0)).toBe(1);
  vi.stubGlobal('window', { devicePixelRatio: 1, matchMedia: () => ({ matches: true }) });
  expect(ratioAt('high', 0)).toBe(1);
});

/* A fixed ratio on the canvas undoes the choice at its next render, and nothing says so. */
it.each([
  'world/StreetScene.tsx',
  'scene/HouseScene.tsx',
  'world/theGreen/GreenPlay.tsx',
  'world/coast/play/CoastPlay.tsx',
])('%s hands its canvas that ratio', (file) => {
  expect(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')).toContain(
    'dpr={drawnRatio()}',
  );
});
