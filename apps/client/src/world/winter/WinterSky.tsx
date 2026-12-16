/**
 * The winter sky: a painted gradient behind the street, from the fog's own
 * colour at the horizon up to a deep blue at the zenith, with a low warm
 * glow on the side the sun went down (`WINTER.sky`).
 *
 * The panorama and the physical sky are both summer skies: the dusk one is
 * a bright blue that fights the cold grade, and its horizon is not the
 * fog's colour, so the far city stood out against it as a cut-out. This
 * one is drawn from the scene's own fog every few frames, so the far
 * blocks melt into it. One small canvas, nothing downloaded.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, Color, EquirectangularReflectionMapping, SRGBColorSpace } from 'three';
import { WINTER } from '@roomate/content';
import { winterSkyAt } from './winterLook.ts';

const WIDTH = 256;
const HEIGHT = 128;
/** How often the gradient is looked at again, seconds: the hour moves slowly. */
const REDRAW_S = 0.5;

function hex(colour: Color): string {
  return `#${colour.getHexString()}`;
}

function paint(
  g: CanvasRenderingContext2D,
  horizon: Color,
  sky: ReturnType<typeof winterSkyAt>,
): void {
  /* Equirectangular: the top row is the zenith, the middle row the horizon. */
  const grad = g.createLinearGradient(0, 0, 0, HEIGHT);
  /* A street camera sees the sky only a few degrees up, so the blue has to
     arrive within ten degrees of the horizon (a degree is 1/180 of the height). */
  grad.addColorStop(0, hex(sky.zenith));
  grad.addColorStop(0.32, hex(sky.zenith.clone().lerp(sky.mid, 0.5)));
  grad.addColorStop(0.44, hex(sky.mid));
  grad.addColorStop(0.485, hex(sky.mid.clone().lerp(horizon, 0.55)));
  grad.addColorStop(0.5, hex(horizon));
  grad.addColorStop(1, hex(horizon.clone().multiplyScalar(0.8)));
  g.fillStyle = grad;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  if (sky.glowStrength <= 0.01) return;
  /* All round the horizon, a thin warm band under the blue: the city's own
     light in the low cloud at dusk, so every bearing has a lit horizon and
     not only the one the sun went down on (16 December, "looks dry"). */
  const band = g.createLinearGradient(0, HEIGHT * 0.42, 0, HEIGHT * 0.5);
  const tint = (a: number): string =>
    `rgba(${String(Math.round(sky.glow.r * 255))},${String(Math.round(sky.glow.g * 255))},${String(Math.round(sky.glow.b * 255))},${String(a)})`;
  band.addColorStop(0, tint(0));
  band.addColorStop(1, tint(WINTER.sky.bandShare * sky.glowStrength));
  g.fillStyle = band;
  g.fillRect(0, HEIGHT * 0.42, WIDTH, HEIGHT * 0.08);
  /* The glow: an ellipse low on the horizon, soft at every edge. */
  const centre = (WINTER.sky.glowAzimuthDeg / 360) * WIDTH;
  const across = (WINTER.sky.glowWidthDeg / 360) * WIDTH;
  for (const x of [centre, centre - WIDTH, centre + WIDTH]) {
    const glow = g.createRadialGradient(x, HEIGHT * 0.5, 0, x, HEIGHT * 0.5, across);
    const warm = sky.glow;
    const rgba = (a: number): string =>
      `rgba(${String(Math.round(warm.r * 255))},${String(Math.round(warm.g * 255))},${String(Math.round(warm.b * 255))},${String(a)})`;
    glow.addColorStop(0, rgba(0.75 * sky.glowStrength));
    glow.addColorStop(0.45, rgba(0.25 * sky.glowStrength));
    glow.addColorStop(1, rgba(0));
    g.save();
    g.translate(x, HEIGHT * 0.5);
    g.scale(1, 0.32);
    g.translate(-x, -HEIGHT * 0.5);
    g.fillStyle = glow;
    g.fillRect(x - across, 0, across * 2, HEIGHT);
    g.restore();
  }
}

export function WinterSky({ hour }: { readonly hour: number }): null {
  const scene = useThree((state) => state.scene);
  const made = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const g = canvas.getContext('2d');
    if (g === null) return null;
    const texture = new CanvasTexture(canvas);
    texture.mapping = EquirectangularReflectionMapping;
    texture.colorSpace = SRGBColorSpace;
    return { g, texture };
  }, []);
  const since = useRef(REDRAW_S);
  const drawn = useRef('');
  const horizon = useMemo(() => new Color(WINTER.fog), []);

  useFrame((_, delta) => {
    if (made === null) return;
    /* Held every frame: the street's own light writes a flat colour back
       whenever the hour's colour changes, and the last to write wins. */
    if (scene.background !== made.texture) scene.background = made.texture;
    scene.backgroundIntensity = 1;
    since.current += delta;
    if (since.current < REDRAW_S) return;
    since.current = 0;
    const fog = scene.fog;
    if (fog !== null) horizon.copy(fog.color);
    const sky = winterSkyAt(hour);
    const key = `${horizon.getHexString()}:${sky.zenith.getHexString()}:${sky.glowStrength.toFixed(2)}`;
    if (key === drawn.current) return;
    drawn.current = key;
    paint(made.g, horizon, sky);
    made.texture.needsUpdate = true;
  });

  useEffect(
    () => () => {
      if (made === null) return;
      if (scene.background === made.texture) scene.background = null;
      made.texture.dispose();
    },
    [scene, made],
  );

  return null;
}
