/**
 * What the loft's tall windows look out on: our own street, three floors up.
 *
 * The terrace across the road stands in the Row's own facade colours, with
 * its windows, cornices, chimneys and roof clutter; behind it the next
 * street's roofs, then the towers, each further one paler with the air
 * between. Real geometry at real distances, so it slides behind the bars as
 * the camera moves. Unshadowed, and coloured as it is
 * built from the outdoors' own sky and sun (`skyAt`), so it follows them: one draw, and a second for the clouds.
 */

import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshBasicMaterial } from 'three';
import { eveningShare, MARKET_ROW } from '@roomate/content';
import { stock } from '../props/kinds/loft/kit.ts';
import { skyAt, type SkyState } from '../lighting/timeOfDay.ts';
import { featherMap } from './featherMap.ts';

/** Metres: the loft is on the third floor, so the street is this far down. */
const STREET_Y = -9.8;
const STOREY = 3.2;
const SKY_Z = -58;

/**
 * How the shared outdoor light (`skyAt`) falls on each face of a house: what
 * share of the sky's fill, and of the sun, it takes. Nothing here is a
 * colour, so when the outdoor sky changes this street changes with it.
 */
const FACE = {
  fill: 0.62,
  sun: { front: 0.06, side: 0.15, roof: 0.28 },
} as const;
/** The share of windows with somebody in, once it is dark. */
const LIT = 0.55;
/** Of those, the share with somebody stood at them. */
const AT_WINDOW = 0.3;
/** What a painted front weathers to, and how far these have gone. */
const STONE = new Color('#a89680');
const WEATHERED = 0.68;
/** A gable end is plain stock brick, whatever colour the front was painted. */
const GABLE = '#a48d78';

type V = readonly [number, number, number];

class Painter {
  readonly positions: number[] = [];
  readonly colours: number[] = [];

  quad(a: V, b: V, c: V, d: V, colour: Color, top: Color = colour): void {
    this.positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const paint of [colour, colour, top, colour, top, top]) {
      this.colours.push(paint.r, paint.g, paint.b);
    }
  }

  /** Somebody at a window, head and shoulders and two ears, dark against the lamp behind them. */
  neighbour(x: number, y: number, z: number, colour: Color): void {
    const at = (dx: number, dy: number): V => [x + dx, y + dy, z];
    this.quad(at(-0.25, 0), at(0.25, 0), at(0.2, 0.36), at(-0.2, 0.36), colour);
    this.quad(at(-0.19, 0.38), at(0.19, 0.38), at(0.23, 0.6), at(-0.23, 0.6), colour);
    this.quad(at(-0.23, 0.6), at(0.23, 0.6), at(0.13, 0.74), at(-0.13, 0.74), colour);
    for (const s of [-1, 1]) {
      this.quad(
        at(s * 0.21, 0.62),
        at(s * 0.09, 0.7),
        at(s * 0.12, 0.84),
        at(s * 0.2, 0.82),
        colour,
      );
    }
  }

  /** The three faces of a block a window three floors up can see. */
  block(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    face: readonly [Color, Color, Color],
  ): void {
    const [front, side, roof] = face;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], front);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], side);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], roof);
  }
}

type Shade = (hex: string, by: keyof typeof FACE.sun, far: number) => Color;

/** A colour as it stands in the hour's own light, with the hour's air in front of it. */
function shader(sky: SkyState): Shade {
  const fill = sky.sky.clone().multiplyScalar(sky.hemisphere * FACE.fill);
  const sun = sky.sun.clone().multiplyScalar(sky.sunIntensity);
  return (hex, by, far) =>
    new Color(hex)
      .multiply(fill.clone().add(sun.clone().multiplyScalar(FACE.sun[by])))
      .lerp(sky.backdrop, far);
}

function terrace(paint: Painter, light: SkyState, evening: number): void {
  const shade = shader(light);
  const litShare = LIT * evening;
  const next = stock(1407);
  const { roofs } = MARKET_ROW.palette;
  /* The Row's paints, weathered most of the way to stone: a view to look past, never at. */
  const facades = MARKET_ROW.palette.facades.map(
    (hex) => `#${new Color(hex).lerp(STONE, WEATHERED).getHexString()}`,
  );
  const warm = ['#ffcf7d', '#ffb861', '#ffe2ad'].map((hex) => new Color(hex));
  for (const [back, front, far, from, to, tallest] of [
    [-26, -15, 0.04, -34, 12, 5],
    [-42, -33, 0.3, -52, 14, 6],
  ] as const) {
    let x = from;
    while (x < to) {
      const wide = 5.5 + next() * 3.5;
      const floors = tallest - 1 + Math.floor(next() * 2.4) - (next() > 0.75 ? 1 : 0);
      const top = STREET_Y + floors * STOREY + 0.8;
      const wall = facades[Math.floor(next() * facades.length)] ?? '#cdbb9e';
      const roof = roofs[Math.floor(next() * roofs.length)] ?? '#6f5a49';
      const x1 = x + wide - 0.12;
      paint.block(x, x1, STREET_Y, top, back, front, [
        shade(wall, 'front', far),
        shade(GABLE, 'side', far),
        shade(roof, 'roof', far),
      ]);
      /* The end wall, where it stands clear of the house next door: a stair window to a floor, and a pipe. */
      const gable = x1 + 0.02;
      for (let f = Math.max(1, floors - 3); f < floors; f += 1) {
        const y = STREET_Y + f * STOREY + 0.9;
        for (const z of [front - 2.6, front - 6.4]) {
          const pane = next() < litShare ? '#ffcf7d' : null;
          paint.quad(
            [gable, y - 0.1, z + 0.6],
            [gable, y - 0.1, z - 0.6],
            [gable, y + 1.75, z - 0.6],
            [gable, y + 1.75, z + 0.6],
            shade('#efe6d3', 'side', far),
          );
          for (const half of [-0.27, 0.27]) {
            const glass = pane === null ? shade('#53687a', 'side', far) : new Color(pane);
            paint.quad(
              [gable + 0.02, y, z + half + 0.23],
              [gable + 0.02, y, z + half - 0.23],
              [gable + 0.02, y + 1.63, z + half - 0.23],
              [gable + 0.02, y + 1.63, z + half + 0.23],
              glass,
              pane === null ? shade('#93b0c4', 'side', far) : glass,
            );
          }
        }
        const band = STREET_Y + f * STOREY + 0.3;
        paint.quad(
          [gable, band, front],
          [gable, band, back],
          [gable, band + 0.14, back],
          [gable, band + 0.14, front],
          shade('#c9b49a', 'side', far),
        );
      }
      paint.quad(
        [gable + 0.03, STREET_Y, front - 4.4],
        [gable + 0.03, STREET_Y, front - 4.54],
        [gable + 0.03, top, front - 4.54],
        [gable + 0.03, top, front - 4.4],
        shade('#4b4f52', 'side', far),
      );
      /* A cornice, and a band at each floor. */
      paint.block(x - 0.12, x1 + 0.12, top - 0.22, top + 0.14, front - 0.2, front + 0.28, [
        shade('#ece2cd', 'front', far),
        shade('#ece2cd', 'side', far),
        shade('#ece2cd', 'roof', far),
      ]);
      /* A string course between each floor and the next. */
      for (let f = Math.max(1, floors - 3); f < floors; f += 1) {
        const y = STREET_Y + f * STOREY + 0.62;
        paint.quad(
          [x, y, front + 0.05],
          [x1, y, front + 0.05],
          [x1, y + 0.16, front + 0.05],
          [x, y + 0.16, front + 0.05],
          shade('#ece2cd', 'front', far),
        );
      }
      const across = Math.max(2, Math.round(wide / 1.62));
      for (let f = Math.max(0, floors - 4); f < floors; f += 1) {
        const y = STREET_Y + f * STOREY + 1.1;
        for (let i = 0; i < across; i += 1) {
          const cx = x + ((i + 0.5) * wide) / across;
          const on = next() < litShare;
          const z = front + 0.02;
          paint.quad(
            [cx - 0.58, y - 0.1, z],
            [cx + 0.58, y - 0.1, z],
            [cx + 0.58, y + 1.72, z],
            [cx - 0.58, y + 1.72, z],
            shade('#efe6d3', 'front', far),
          );
          const glass = on
            ? (warm[Math.floor(next() * 3)] ?? new Color('#ffcf7d'))
                .clone()
                .lerp(shade('#ffcf7d', 'front', far), far)
            : shade('#53687a', 'front', far);
          const upper = on ? glass : shade('#93b0c4', 'front', far);
          paint.quad(
            [cx - 0.46, y, z + 0.02],
            [cx + 0.46, y, z + 0.02],
            [cx + 0.46, y + 1.6, z + 0.02],
            [cx - 0.46, y + 1.6, z + 0.02],
            glass,
            upper,
          );
          if (on && far < 0.1 && next() < AT_WINDOW) {
            paint.neighbour(cx + (next() - 0.5) * 0.3, y, z + 0.03, new Color('#3a2416'));
          }
          const bar = shade('#efe6d3', 'front', far);
          paint.quad(
            [cx - 0.03, y, z + 0.04],
            [cx + 0.03, y, z + 0.04],
            [cx + 0.03, y + 1.6, z + 0.04],
            [cx - 0.03, y + 1.6, z + 0.04],
            bar,
          );
          paint.quad(
            [cx - 0.46, y + 0.78, z + 0.04],
            [cx + 0.46, y + 0.78, z + 0.04],
            [cx + 0.46, y + 0.84, z + 0.04],
            [cx - 0.46, y + 0.84, z + 0.04],
            bar,
          );
        }
      }
      /* Up on the roof: a chimney with pots, a hutch, a water tank now and then. */
      const brick: readonly [Color, Color, Color] = [
        shade('#9a5f45', 'front', far),
        shade('#9a5f45', 'side', far),
        shade('#c9a58c', 'roof', far),
      ];
      const cx = x + wide * (0.2 + next() * 0.2);
      paint.block(cx, cx + 1.1, top, top + 1.5, front - 3.2, front - 2.4, brick);
      for (const pot of [0.18, 0.62])
        paint.block(
          cx + pot,
          cx + pot + 0.24,
          top + 1.5,
          top + 1.95,
          front - 2.9,
          front - 2.66,
          brick,
        );
      if (next() > 0.5) {
        const tx = x + wide * 0.62;
        const slate: readonly [Color, Color, Color] = [
          shade('#6d7378', 'front', far),
          shade('#6d7378', 'side', far),
          shade('#8b9196', 'roof', far),
        ];
        paint.block(tx, tx + 1.7, top, top + 1.25, front - 5, front - 3.4, slate);
      }
      if (next() > 0.45) {
        const green: readonly [Color, Color, Color] = [
          shade('#4f7a45', 'front', far),
          shade('#4f7a45', 'side', far),
          shade('#74a062', 'roof', far),
        ];
        for (let k = 0; k < 3; k += 1) {
          const gx = x + wide * 0.5 + k * 0.7;
          paint.block(
            gx,
            gx + 0.55,
            top + 0.1,
            top + 0.55 + next() * 0.5,
            front - 0.9,
            front - 0.4,
            green,
          );
        }
      }
      x += wide;
    }
  }
  /* The towers beyond, mostly air. */
  for (let i = 0; i < 16; i += 1) {
    const x = -66 + i * 5.4 + next() * 2;
    const tall = 5 + next() * 13;
    const far = 0.52 + next() * 0.16;
    const wall = ['#8fa3b4', '#a7a29a', '#7d8ea3'][i % 3] ?? '#8fa3b4';
    const wide = 3 + next() * 2.6;
    paint.block(x, x + wide, STREET_Y, tall, -54, -50 - next(), [
      shade(wall, 'front', far),
      shade(wall, 'side', far),
      shade(wall, 'roof', far),
    ]);
    if (litShare > 0.05) {
      for (let k = 0; k < 9; k += 1) {
        if (next() > 0.6) continue;
        const wx = x + 0.4 + (k % 3) * ((wide - 0.9) / 2);
        const wy = tall - 1.6 - Math.floor(k / 3) * 1.9;
        const glow = new Color('#ffcf8a').lerp(shade(wall, 'front', far), 0.35);
        paint.quad(
          [wx, wy, -49],
          [wx + 0.42, wy, -49],
          [wx + 0.42, wy + 0.7, -49],
          [wx, wy + 0.7, -49],
          glow,
        );
      }
    }
  }
}

function sky(paint: Painter, light: SkyState): void {
  const { backdropLow: low, backdrop: middle, backdropHigh: high } = light;
  const bands = [
    [STREET_Y, 1.5, low, low],
    [1.5, 9, low, middle],
    [9, 40, middle, high],
  ] as const;
  for (const [y0, y1, from, to] of bands) {
    paint.quad([-80, y0, SKY_Z], [70, y0, SKY_Z], [70, y1, SKY_Z], [-80, y1, SKY_Z], from, to);
  }
}

function clouds(light: SkyState): BufferGeometry {
  /* Lit by the same sun and sky as everything under them. */
  const white = light.sky.clone().lerp(light.sun, 0.35).lerp(light.backdrop, 0.2);
  const next = stock(88);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colours: number[] = [];
  for (let bank = 0; bank < 7; bank += 1) {
    const x = -62 + bank * 12 + next() * 6;
    const y = 9 + next() * 9;
    for (let puff = 0; puff < 5; puff += 1) {
      const px = x + (puff - 2) * 2.6 + next();
      const py = y + next() * 1.4;
      const w = 3.4 + next() * 3;
      const h = 1.4 + next() * 1.3;
      const z = SKY_Z + 0.6 + puff * 0.05;
      const strength = 0.34 + next() * 0.24;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ] as const) {
        positions.push(px + (u - 0.5) * 2 * w, py + (v - 0.5) * 2 * h, z);
        uvs.push(u, v);
        colours.push(white.r, white.g, white.b, strength);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 4));
  return geometry;
}

/** The north view turned to the west, slid along so the middle of the row stands across from your window. */
const ROUND_THE_CORNER = {
  'rotation-y': Math.PI / 2,
  position: [0, 0, -7],
} as const;

/** `hour` is the light's own (`lightHour`), not the clock's. */
export function StreetOutlook({
  hour,
  west = false,
}: {
  readonly hour: number;
  /** Seen from a room whose windows face west: the same town, round the corner. */
  readonly west?: boolean;
}): React.JSX.Element {
  const evening = eveningShare(hour);
  const [town, bank] = useMemo(() => {
    const light = skyAt(hour, [0, 0]);
    const paint = new Painter();
    sky(paint, light);
    terrace(paint, light, evening);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(paint.positions), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(paint.colours), 3));
    return [geometry, clouds(light)] as const;
  }, [evening, hour]);
  useEffect(
    () => () => {
      town.dispose();
      bank.dispose();
    },
    [town, bank],
  );
  const [solid, air] = useMemo(
    () =>
      [
        new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }),
        new MeshBasicMaterial({
          vertexColors: true,
          alphaMap: featherMap(),
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      ] as const,
    [],
  );
  useEffect(
    () => () => {
      solid.dispose();
      air.dispose();
    },
    [solid, air],
  );
  return (
    <group {...(west ? ROUND_THE_CORNER : {})}>
      <mesh name="street-outlook" geometry={town} material={solid} />
      <mesh name="street-clouds" geometry={bank} material={air} renderOrder={-1} />
    </group>
  );
}
