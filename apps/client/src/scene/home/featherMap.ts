/**
 * The two round soft-edged spots a home is touched in with, white in the
 * middle to nothing at the edge: `featherMap` falls away at once, as light
 * does; `shadeMap` stays dark out past what stands in it and then goes, as
 * the shade under a foot does.
 */

import { CanvasTexture } from 'three';

const SIZE = 64;
type Stop = readonly [number, string];

function spot(stops: readonly Stop[]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const round = g.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
  for (const [at, colour] of stops) round.addColorStop(at, colour);
  g.fillStyle = round;
  g.fillRect(0, 0, SIZE, SIZE);
  return new CanvasTexture(canvas);
}

let feather: CanvasTexture | null = null;
let shade: CanvasTexture | null = null;

export function featherMap(): CanvasTexture {
  feather ??= spot([
    [0, '#ffffff'],
    [0.25, '#a8a8a8'],
    [0.55, '#3c3c3c'],
    [0.8, '#0e0e0e'],
    [1, '#000000'],
  ]);
  return feather;
}

export function shadeMap(): CanvasTexture {
  shade ??= spot([
    [0, '#ffffff'],
    [0.42, '#f0f0f0'],
    [0.6, '#a6a6a6'],
    [0.8, '#404040'],
    [1, '#000000'],
  ]);
  return shade;
}
