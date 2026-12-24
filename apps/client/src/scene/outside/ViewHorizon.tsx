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

import { useEffect, useMemo, useState } from 'react';
import {
  BackSide,
  CanvasTexture,
  Color,
  MirroredRepeatWrapping,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import type { ViewSky } from '@roomate/content';
import { fillingComing } from '../../perf/worldLoad.ts';
import { DRAWN } from '../drawOrder.ts';
import type { PlanBounds } from '../surround.ts';

/** Metres out to the painted horizon, and how tall the band is. */
/*
 * Inside the indoor camera's far plane (100 m, `HouseScene`) from anywhere in
 * a home: at 110 m the horizon was cut away whenever the camera stood in the
 * room, and the windows looked out on the flat background colour.
 */
const RADIUS = 84;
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

/** A haze colour: the sky's horizon mixed a share of the way into the skyline. */
function haze(sky: ViewSky, share: number): string {
  const a = parseInt(sky.horizon.slice(1), 16);
  const b = parseInt(sky.skyline.slice(1), 16);
  const mix = (shift: number): number =>
    Math.round(((a >> shift) & 255) * (1 - share) + ((b >> shift) & 255) * share);
  return `rgb(${String(mix(16))}, ${String(mix(8))}, ${String(mix(0))})`;
}

/**
 * A far ring of towers in haze, for a home high enough to see past the
 * roofs (TIER-023): tall flat cards, paler than the near skyline.
 */
function towers(g: CanvasRenderingContext2D, sky: ViewSky, glow: string, horizon: number): void {
  g.fillStyle = haze(sky, 0.45);
  const lights: [number, number][] = [];
  let x = 6;
  let i = 300;
  while (x < W) {
    const width = 14 + noise(i) * 26;
    const tall = 40 + noise(i + 41) * 90;
    if (noise(i + 13) < 0.7) {
      g.fillRect(x, horizon - tall, width, tall);
      for (let wy = horizon - tall + 5; wy < horizon - 4; wy += 6) {
        for (let wx = x + 3; wx < x + width - 3; wx += 5) lights.push([wx, wy]);
      }
    }
    x += width + 8 + noise(i + 5) * 40;
    i += 1;
  }
  if (sky.litWindows > 0) {
    g.fillStyle = glow;
    g.globalAlpha = 0.7;
    lights.forEach(([lx, ly], n) => {
      if (noise(n + 4111) < sky.litWindows * 0.35) g.fillRect(lx, ly, 1.5, 1.5);
    });
    g.globalAlpha = 1;
  }
}

/** Two hex colours mixed, `k` of the way from `a` to `b`. */
function mix(a: string, b: string, k: number): string {
  const ca = new Color(a);
  return `#${ca.lerp(new Color(b), k).getHexString()}`;
}

/** One cumulus cloud: overlapping rounds, a lit crown over a soft grey base. */
function cloud(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seed: number,
): void {
  const puffs = 4 + Math.floor(noise(seed + 50) * 3);
  g.fillStyle = 'rgba(214, 222, 232, 0.55)';
  g.beginPath();
  g.ellipse(x, y + size * 0.25, size * 1.6, size * 0.35, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let p = 0; p < puffs; p += 1) {
    const px = x + (p - (puffs - 1) / 2) * size * 0.55;
    const r = size * (0.45 + noise(seed * 7 + p) * 0.35);
    g.beginPath();
    g.ellipse(px, y - r * 0.3, r, r * 0.8, 0, 0, Math.PI * 2);
    g.fill();
  }
}

function paint(sky: ViewSky, glow: string, high: boolean, skyOnly: boolean): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const horizon = H / 2;

  /* A graded sky with depth: the zenith deeper than the top colour, the
     horizon colour held low, and a pale band of haze where the land meets it. */
  const air = g.createLinearGradient(0, 0, 0, horizon);
  air.addColorStop(0, mix(sky.top, '#000000', 0.12));
  air.addColorStop(0.45, sky.top);
  air.addColorStop(0.82, sky.horizon);
  air.addColorStop(1, mix(sky.horizon, '#ffffff', 0.18));
  g.fillStyle = air;
  g.fillRect(0, 0, W, horizon);

  /* The sun's glow low in the sky, by day and at golden hour. */
  if (sky.litWindows < 0.3) {
    const sunX = W * 0.62;
    const sun = g.createRadialGradient(sunX, horizon * 0.72, 0, sunX, horizon * 0.72, horizon);
    sun.addColorStop(0, 'rgba(255, 244, 214, 0.55)');
    sun.addColorStop(0.35, 'rgba(255, 236, 200, 0.18)');
    sun.addColorStop(1, 'rgba(255, 236, 200, 0)');
    g.fillStyle = sun;
    g.fillRect(0, 0, W, horizon);
    /* Cumulus: each a cluster of soft rounds, lit on top and shaded beneath. */
    for (let c = 0; c < 7; c += 1) {
      const cx = noise(c + 700) * W;
      const cy = horizon * (0.3 + noise(c + 800) * 0.38);
      const size = 18 + noise(c) * 26;
      cloud(g, cx, cy, size, c);
    }
  }
  if (!skyOnly) roofs(g, sky, glow, high, horizon);
  else {
    g.fillStyle = mix(sky.horizon, sky.skyline, 0.35);
    g.fillRect(0, horizon, W, H - horizon);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(REPEATS, 1);
  return texture;
}

/** The town cut against the sky, for a view with no picture of its own. */
function roofs(
  g: CanvasRenderingContext2D,
  sky: ViewSky,
  glow: string,
  high: boolean,
  horizon: number,
): void {
  if (high) towers(g, sky, glow, horizon);

  /* A far, hazier skyline behind the near one: depth by aerial perspective. */
  g.fillStyle = mix(sky.skyline, sky.horizon, 0.55);
  for (let fx = 0, n = 0; fx < W; n += 1) {
    const width = 30 + noise(n + 300) * 60;
    const roof = 10 + noise(n + 400) * 18;
    g.beginPath();
    g.ellipse(fx + width / 2, horizon, width * 0.6, roof, 0, Math.PI, Math.PI * 2);
    g.fill();
    fx += width * 0.7;
  }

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
    g.fillStyle = glow;
    lights.forEach(([lx, ly], n) => {
      if (noise(n + 977) < sky.litWindows * 0.5) g.fillRect(lx, ly, 2, 2);
    });
  }
}

/**
 * A baked still's field of view, top to bottom, in degrees: the lens the lane
 * was photographed with (`tools/world/bake-window-view.ts`). The still covers
 * the height that lens sees at the horizon's distance, so nothing is stretched.
 */
const BAKED_FOV = 55;
/**
 * Where the horizon lies in a baked still, as a share of its height from the
 * bottom. The lane is photographed looking 7.6 degrees down, so the horizon
 * is above the middle; it is laid on the band's own eye line.
 */
const BAKED_HORIZON =
  0.5 + Math.tan(7.6 * (Math.PI / 180)) / (2 * Math.tan((BAKED_FOV / 2) * (Math.PI / 180)));
const BAKED_HEIGHT = 2 * RADIUS * Math.tan((BAKED_FOV / 2) * (Math.PI / 180));

/**
 * The baked still for a view, once it has arrived: a photograph of our own
 * lane from the home's storey, mirrored at each repeat so its edges meet.
 * Until then the painted sky stands in, and for a view with no still the painted town too.
 */
function useBakedView(url: string | undefined): Texture | null {
  const [baked, setBaked] = useState<Texture | null>(null);
  useEffect(() => {
    if (url === undefined) return undefined;
    let live = true;
    /* It fills the room's windows: the door waits for it, so it never appears by itself. */
    const came = fillingComing();
    const loading = new TextureLoader().load(
      url,
      (texture) => {
        came();
        if (!live) return;
        texture.colorSpace = SRGBColorSpace;
        texture.wrapS = MirroredRepeatWrapping;
        /* The still fills the middle of the band; its top and bottom rows run on to the band's edges. */
        texture.repeat.set(REPEATS, HEIGHT / BAKED_HEIGHT);
        /*
         * Half a tile round, so the middle of the still faces north, south,
         * east and west: unshifted, the seams between its mirrored copies lay
         * on those bearings and every window looked at the still's edge.
         */
        texture.offset.set(0.5, BAKED_HORIZON - HEIGHT / BAKED_HEIGHT / 2);
        setBaked(texture);
      },
      undefined,
      came,
    );
    return () => {
      live = false;
      came();
      loading.dispose();
      setBaked(null);
    };
  }, [url]);
  return baked;
}

export function ViewHorizon({
  sky,
  glow,
  high,
  bounds,
  baked,
}: {
  /** A baked still of the real street for this view and hour, if there is one. */
  readonly baked?: string | undefined;
  readonly sky: ViewSky;
  /** The warm of the view's lit windows. */
  readonly glow: string;
  /** High enough to see the far towers over the roofs. */
  readonly high: boolean;
  readonly bounds: PlanBounds;
}): React.JSX.Element {
  /* Waiting for its picture a view is open sky: a cut-out town first, then the real one, was a jolt. */
  const map = useMemo(() => paint(sky, glow, high, baked !== undefined), [sky, glow, high, baked]);
  useEffect(() => () => map.dispose(), [map]);
  const still = useBakedView(baked);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  return (
    <mesh name="view-horizon" position={[cx, EYE, cz]} renderOrder={DRAWN.horizon}>
      <cylinderGeometry args={[RADIUS, RADIUS, HEIGHT, 48, 1, true]} />
      <meshBasicMaterial
        map={still ?? map}
        side={BackSide}
        fog={false}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}
