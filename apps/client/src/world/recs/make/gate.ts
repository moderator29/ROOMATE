/**
 * The estate gate drawn (W-12), in the gate's own space: the road runs along
 * z, the estate is beyond +z, the barrier line is z = 0.
 *
 * Stone piers and a rendered wall with a hedge in front of it, a gatehouse
 * with a lit window band under a deep slab roof, the barrier's post, a
 * raised table of setts at the line, visitor bays with wheel stops, palms in
 * a pair, and lights. The arm itself moves and is drawn by `GateView.tsx`.
 */

import { GATE_KIT, type EstateGateDef, type LightSlot } from '@roomate/content';
import { gatehouseLocal } from '@roomate/sim';
import { box, drum, mass, place, standing, type Part } from '../kit/parts.ts';
import { framedWindow } from './house.ts';
import { lightSlot, lightSlotParts } from './lights.ts';
import { hedge, palmTree } from './planting.ts';
import { placeLights } from './slots.ts';

export interface GateBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
  /** The barrier's pivot, in world metres, and the way the arm lies when down (radians about Y). */
  readonly pivot: { x: number; y: number; z: number; rotY: number; length: number };
}

const G = 0.14;

export function gateTurn(def: EstateGateDef): number {
  /* The sim turns clockwise in quarter steps; the same turn for parts. */
  return (-Math.round(def.rotation / 90) * Math.PI) / 2;
}

export function gateParts(def: EstateGateDef): GateBuild {
  const local: Part[] = [];
  const lights: LightSlot[] = [];
  const half = def.roadWidth / 2;
  const side = def.gatehouseSide;
  const house = gatehouseLocal(def);
  const kit = GATE_KIT.gatehouse;

  /* The road through the gate, and a raised table of setts at the line. */
  local.push(
    box('asphaltDark', 0, -0.196, -4, def.roadWidth, 0.4, 26, { tag: 'gate-road' }),
    box('setts', 0, 0.02, 0, def.roadWidth, 0.05, 3.2, { tag: 'gate-table' }),
    box('paintWhite', 0, 0.05, -1.75, def.roadWidth - 0.6, 0.012, 0.3, { tag: 'stop-line' }),
  );
  for (const sx of [-1, 1]) {
    /* Piers, with a bronze plate for the estate's name, and a lantern on top. */
    const px = sx * (half + 0.55);
    local.push(
      standing('stonePale', px, 0, 0, 1, GATE_KIT.pierHeight, 1, { tag: 'pier' }),
      standing('stoneCharcoal', px, 0, 0, 1.08, 0.5, 1.08),
      standing('stonePale', px, GATE_KIT.pierHeight, 0, 1.2, 0.12, 1.2),
      standing('bronze', px, 1.5, -0.52, 0.6, 0.36, 0.03, { tag: 'name-plate' }),
      standing('metalDark', px, GATE_KIT.pierHeight + 0.12, 0, 0.3, 0.08, 0.3),
      standing('glowLamp', px, GATE_KIT.pierHeight + 0.2, 0, 0.24, 0.36, 0.24, {
        tag: 'pier-lantern',
      }),
      standing('metalDark', px, GATE_KIT.pierHeight + 0.56, 0, 0.34, 0.05, 0.34),
    );
    lights.push(lightSlot('lamp-head', px, GATE_KIT.pierHeight + 0.2, -0.3, G));
    /* The wall: white render on a stone base with a coping, a hedge and a lawn verge in front. */
    const from = half + 1.1;
    const length = 30;
    const wx = sx * (from + length / 2);
    local.push(
      standing('renderWhite', wx, 0, 0, length, GATE_KIT.wallHeight, 0.4, { tag: 'estate-wall' }),
      standing('stoneCharcoal', wx, 0, 0, length + 0.02, 0.45, 0.46),
      standing('stonePale', wx, GATE_KIT.wallHeight, 0, length + 0.04, 0.09, 0.52),
      box('lawn', wx, G - 0.2, -3, length, 0.4, 5.4, { tint: '#78a25a' }),
      box('kerbStone', wx, G - 0.1, -5.85, length, 0.3, 0.3),
    );
    const clearFrom =
      sx === side ? house.x * sx + kit.width / 2 + 0.6 : from + (sx === -side ? 6.4 : 0);
    const hedgeLength = from + length - clearFrom - 0.4;
    local.push(...hedge(sx * (clearFrom + hedgeLength / 2), G, -0.95, hedgeLength, 1.1, 0.9));
    for (let at = clearFrom + 2; at < from + length; at += 6)
      lights.push(lightSlot('wall-washer', sx * at, G + 0.12, -1.6, G));
    /* A pair of palms flanking the gate, lit from below. */
    const tx = sx * (half + 3.4 + (sx === side ? kit.width + 1.6 : 0));
    local.push(...palmTree(tx, G, -3.4, 8.4));
    lights.push(lightSlot('tree-uplight', tx + 0.6, G + 0.1, -3.9, G));
    for (let k = 0; k < 3; k += 1)
      local.push(
        mass(
          k === 1 ? 'bloom' : 'leafBroad',
          tx - 1 + k,
          G + 0.4,
          -2.6 - (k % 2) * 0.5,
          0.9,
          0.7,
          0.9,
        ),
      );
  }

  /* The gatehouse: a stone base, a band of glass on three sides, a slab roof that shades the window. */
  const hx = house.x;
  const hz = house.z;
  local.push(
    box('pavingStone', hx, G - 0.2, hz, kit.width + 1.6, 0.4, kit.depth + 1.6, {
      tag: 'gatehouse-apron',
    }),
    standing('stonePale', hx, G, hz, kit.width, 1.05, kit.depth, { tag: 'gatehouse' }),
    standing('stoneCharcoal', hx, G, hz, kit.width + 0.06, 0.4, kit.depth + 0.06),
    standing('glowWarm', hx, G + 1.05, hz, kit.width - 0.3, 1.3, kit.depth - 0.3, {
      tint: '#ffd7a3',
      tag: 'gatehouse-room',
    }),
    standing('stonePale', hx, G + 2.35, hz, kit.width, kit.height - 2.35, kit.depth),
    box(
      'renderWhite',
      hx - side * 0.5,
      G + kit.height + 0.18,
      hz,
      kit.width + 2.6,
      0.36,
      kit.depth + 1.8,
      { tag: 'slab-eave' },
    ),
    box(
      'timber',
      hx - side * 0.5,
      G + kit.height - 0.02,
      hz,
      kit.width + 2.5,
      0.03,
      kit.depth + 1.7,
      { tag: 'soffit' },
    ),
    box(
      'roofDark',
      hx - side * 0.5,
      G + kit.height + 0.38,
      hz,
      kit.width + 2.2,
      0.04,
      kit.depth + 1.4,
    ),
    /* The sill the guard leans on, the desk behind it and a lamp on the desk. */
    box('timber', hx - side * (kit.width / 2 + 0.12), G + 1.06, hz, 0.34, 0.05, 1.7, {
      tag: 'gate-sill',
    }),
    standing('timberDark', hx + side * 0.3, G + 0.2, hz, 0.7, 0.72, 1.6),
    standing('glowLamp', hx + side * 0.3, G + 0.95, hz - 0.5, 0.14, 0.2, 0.14),
    /* The door on the estate side, and the visitor book on the sill. */
    standing('timberDark', hx, G + 0.02, hz + kit.depth / 2 + 0.02, 0.9, 2.05, 0.05, {
      tag: 'door',
    }),
    box('fabricCream', hx - side * (kit.width / 2 + 0.12), G + 1.1, hz + 0.45, 0.24, 0.03, 0.32, {
      tint: '#f1ead8',
      tag: 'visitor-book',
    }),
    box('fabricTeal', hx - side * (kit.width / 2 + 0.12), G + 1.1, hz - 0.5, 0.05, 0.02, 0.16),
  );
  for (const [rot, lx, lz, w] of [
    [side === 1 ? Math.PI / 2 : -Math.PI / 2, -side * (kit.width / 2), 0, kit.depth - 0.5],
    [0, 0, -kit.depth / 2, kit.width - 0.5],
  ] as const) {
    local.push(
      ...place(framedWindow(w, 1.25, true, 'metalDark', 3 + lx), hx + lx, G + 1.7, hz + lz, rot),
    );
  }
  for (const dz of [-1, 1]) {
    lights.push(
      lightSlot(
        'soffit-downlight',
        hx - side * (kit.width / 2 + 0.7),
        G + kit.height - 0.05,
        hz + dz,
        G,
      ),
    );
  }

  /* The barrier's post and its rest on the far side. */
  const postX = side * (half + 0.05);
  local.push(
    standing('metalDark', postX, G - 0.1, 0.9, 0.34, GATE_KIT.barrierHeight + 0.24, 0.34, {
      tag: 'barrier-post',
    }),
    box('glowFire', postX - side * 0.18, GATE_KIT.barrierHeight + 0.14, 0.9, 0.03, 0.1, 0.1, {
      tint: '#ff5a3c',
    }),
    standing('metalDark', -side * (half - 0.1), 0, 0.9, 0.1, GATE_KIT.barrierHeight - 0.08, 0.1, {
      tag: 'barrier-rest',
    }),
    box('metalDark', -side * (half - 0.1), GATE_KIT.barrierHeight - 0.06, 0.9, 0.24, 0.05, 0.16),
  );

  /* Visitor bays outside the wall on the other side: setts, white lines, a wheel stop each. */
  const bayX = -side * (half + GATE_KIT.bay.length / 2 + 0.3);
  local.push(
    box(
      'setts',
      bayX,
      G - 0.2,
      -2.2 - (def.visitorBays * GATE_KIT.bay.width) / 2,
      GATE_KIT.bay.length + 0.4,
      0.42,
      def.visitorBays * GATE_KIT.bay.width + 0.4,
      { tag: 'visitor-bays' },
    ),
  );
  for (let i = 0; i <= def.visitorBays; i += 1) {
    local.push(
      box(
        'paintWhite',
        bayX,
        G + 0.02,
        -2.2 - i * GATE_KIT.bay.width,
        GATE_KIT.bay.length,
        0.012,
        0.1,
        { tag: 'bay-line' },
      ),
    );
  }
  for (let i = 0; i < def.visitorBays; i += 1) {
    local.push(
      box(
        'concrete',
        bayX - side * (GATE_KIT.bay.length / 2 - 0.5),
        G + 0.07,
        -2.2 - (i + 0.5) * GATE_KIT.bay.width,
        0.16,
        0.12,
        1.7,
        { tag: 'wheel-stop' },
      ),
      drum('paintWhite', bayX, G + 0.022, -2.2 - (i + 0.5) * GATE_KIT.bay.width, 0.5, 0.012, {
        tag: 'bay-disc',
      }),
    );
  }
  lights.push(
    lightSlot(
      'step-light',
      bayX + side * (GATE_KIT.bay.length / 2),
      G + 0.4,
      -2.2 - (def.visitorBays * GATE_KIT.bay.width) / 2,
      G,
    ),
  );

  const turn = gateTurn(def);
  const worldLights = placeLights(lights, def.x, 0, def.z, turn);
  const pivotLocal = { x: postX, z: 0.9 };
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return {
    parts: [...place(local, def.x, 0, def.z, turn), ...lightSlotParts(worldLights)],
    lights: worldLights,
    pivot: {
      x: def.x + pivotLocal.x * cos + pivotLocal.z * sin,
      y: GATE_KIT.barrierHeight + 0.08,
      z: def.z - pivotLocal.x * sin + pivotLocal.z * cos,
      /* Down, the arm lies across the road, away from its post. */
      rotY: turn + (side === 1 ? Math.PI : 0),
      length: def.roadWidth - 0.1,
    },
  };
}
