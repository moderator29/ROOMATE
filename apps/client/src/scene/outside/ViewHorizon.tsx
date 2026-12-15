/**
 * The far layer of a home's window view: a painted horizon all the way
 * round, lit for the hour (`content/homes/windowViews.ts`).
 *
 * The near layer (`windowView.ts`) is real geometry across the street. Past
 * it, a city would cost a fortune in draw calls for something seen through a
 * pane. So the distance is painted once onto a canvas and wrapped round a
 * wide open cylinder:
 * - the sky's gradient;
 * - a skyline of roofs and tree crowns cut against it;
 * - once it is dark, a scatter of windows lit in it.
 *
 * Its horizon sits at the room's own eye height, so the perspective reads
 * true from every window. One draw call, no lights, no fog.
 */

import { useEffect, useMemo } from 'react';
import { BackSide, CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import type { ViewPhase, WindowViewDef } from '@roomate/content';
import type { PlanBounds } from '../surround.ts';

/** Metres out to the painted horizon, and how tall the band is. */
const RADIUS = 110;
const HEIGHT = 160;
/** The eye height the horizon is painted at, above the room's floor. */
const EYE = 1.6;
/** Times the painting repeats round the circle. */
const REPEATS = 4;
const W = 1024;
const H = 512;

/** A small stable random from an index, so the skyline is the same every time. */
function noise(i: number): number {
  const h = Math.sin(i * 78.233 + 12.9898) * 43758.5453;
  return h - Math.floor(h);
}

function paint(view: WindowViewDef, phase: ViewPhase): CanvasTexture {
  const sky = view.sky[phase];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const horizon = H / 2;

  const air = g.createLinearGradient(0, 0, 0, horizon);
  air.addColorStop(0, sky.top);
  air.addColorStop(0.75, sky.horizon);
  air.addColorStop(1, sky.horizon);
  g.fillStyle = air;
  g.fillRect(0, 0, W, horizon);

  /* The ground beyond the street: the skyline's own colour, fading down. */
  g.fillStyle = sky.skyline;
  g.fillRect(0, horizon, W, H - horizon);

  /* The skyline: low roofs and crowns, never more than a few degrees high. */
  g.fillStyle = sky.skyline;
  let x = 0;
  let i = 0;
  const lights: [number, number][] = [];
  while (x < W) {
    const width = 18 + noise(i) * 46;
    const roof = 6 + noise(i + 101) * 22;
    if (noise(i + 7) < 0.45) {
      /* A tree crown: two soft rounds. */
      g.beginPath();
      g.ellipse(x + width / 2, horizon - roof * 0.6, width * 0.55, roof * 0.7, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillRect(x, horizon - roof, width, roof + 1);
      for (let wy = horizon - roof + 4; wy < horizon - 2; wy += 5) {
        for (let wx = x + 3; wx < x + width - 3; wx += 6) lights.push([wx, wy]);
      }
    }
    x += width * 0.8;
    i += 1;
  }
  if (sky.litWindows > 0) {
    g.fillStyle = view.glow;
    lights.forEach(([lx, ly], n) => {
      if (noise(n + 977) < sky.litWindows * 0.5) g.fillRect(lx, ly, 2, 2);
    });
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(REPEATS, 1);
  return texture;
}

export function ViewHorizon({
  view,
  phase,
  bounds,
}: {
  readonly view: WindowViewDef;
  readonly phase: ViewPhase;
  readonly bounds: PlanBounds;
}): React.JSX.Element {
  const map = useMemo(() => paint(view, phase), [view, phase]);
  useEffect(() => () => map.dispose(), [map]);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  return (
    <mesh name="view-horizon" position={[cx, EYE, cz]} renderOrder={-1}>
      <cylinderGeometry args={[RADIUS, RADIUS, HEIGHT, 48, 1, true]} />
      <meshBasicMaterial
        map={map}
        side={BackSide}
        fog={false}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}
