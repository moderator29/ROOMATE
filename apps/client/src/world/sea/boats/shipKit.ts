/**
 * The two big boats, in the same slots as the small ones (`boatKit.ts`) so
 * they share the harbour's paints: the ferry, with its glazed saloon, an
 * open upper deck with benches and rails, the bridge forward and a funnel
 * aft; and the container ship on the horizon, its stacks of boxes as one
 * instanced mesh of its own (`containerSpots`).
 */

import { CylinderGeometry, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CRUISE_SHIP, FERRY, HORIZON_SHIP, type BoatSpec } from '@roomate/content';
import { box, rod, type BoatParts } from './boatKit.ts';
import { hullGeometry, sheerAt } from './hullGeometry.ts';
import { hash2 } from '../../districts/noise.ts';

function merge(parts: BufferGeometry[]): BufferGeometry | null {
  if (parts.length === 0) return null;
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

export const FERRY_SPEC: BoatSpec = {
  kind: 'motor',
  length: FERRY.length,
  beam: FERRY.beam,
  freeboard: FERRY.freeboard,
  draft: FERRY.draft,
  sheerRise: 0.9,
};

/** Heights on the ferry, local metres: the main deck, and the open upper deck its riders stand on. */
export const FERRY_DECKS = {
  main: FERRY.freeboard - 0.1,
  upper: FERRY.freeboard - 0.1 + 2.7,
} as const;

export function ferryParts(): BoatParts {
  const { hull, deck } = hullGeometry(FERRY_SPEC);
  deck.deleteAttribute('uv');
  const L = FERRY.length;
  const W = FERRY.beam;
  const main = FERRY_DECKS.main;
  const upper = FERRY_DECKS.upper;
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const deckParts: BufferGeometry[] = [deck];
  const canvas: BufferGeometry[] = [];
  /* The saloon: a long glazed box, its roof the upper deck. */
  const saloonL = L * 0.62;
  white.push(box([saloonL, 2.6, W * 0.86], [-L * 0.04, main + 1.3, 0]));
  glass.push(box([saloonL * 0.94, 1.15, W * 0.86 + 0.04], [-L * 0.04, main + 1.45, 0]));
  deckParts.push(box([saloonL + 0.4, 0.12, W * 0.9], [-L * 0.04, upper - 0.06, 0]));
  /* The bridge forward on the upper deck, glazed all round. */
  white.push(box([3.4, 2.2, W * 0.6], [L * 0.2, upper + 1.1, 0]));
  glass.push(box([3.44, 0.8, W * 0.6 + 0.04], [L * 0.2, upper + 1.5, 0]));
  white.push(box([3.8, 0.12, W * 0.66], [L * 0.2, upper + 2.25, 0]));
  /* Benches back to back down the open deck, and its rails. */
  for (let x = -L * 0.3; x < L * 0.12; x += 2.6) {
    deckParts.push(box([1.8, 0.45, 0.5], [x, upper + 0.22, -1.1]));
    deckParts.push(box([1.8, 0.45, 0.5], [x, upper + 0.22, 1.1]));
  }
  const railX: [number, number] = [-L * 0.34, L * 0.27];
  for (const side of [-1, 1]) {
    const z = side * (W * 0.45 - 0.1);
    metal.push(rod([railX[0], upper + 1.05, z], [railX[1], upper + 1.05, z], 0.04));
    for (let x = railX[0]; x <= railX[1]; x += 2.4) {
      metal.push(rod([x, upper, z], [x, upper + 1.05, z], 0.03, 5));
    }
  }
  metal.push(rod([railX[0], upper + 1.05, -W * 0.45], [railX[0], upper + 1.05, W * 0.45], 0.04));
  /* The funnel aft, in the line's band colour (the canvas slot carries it here). */
  const funnel = new CylinderGeometry(0.9, 1.05, 2.8, 16);
  funnel.deleteAttribute('uv');
  funnel.applyMatrix4(new Matrix4().makeTranslation(-L * 0.3, upper + 1.4, 0));
  canvas.push(funnel);
  /* A mast over the bridge, and the bow's rail. */
  metal.push(rod([L * 0.2, upper + 2.3, 0], [L * 0.2, upper + 5.4, 0], 0.06));
  metal.push(
    rod(
      [L * 0.25, sheerAt(FERRY_SPEC, 0.75) + 1, -W * 0.38],
      [L * 0.47, sheerAt(FERRY_SPEC, 0.97) + 1, 0],
      0.04,
    ),
  );
  metal.push(
    rod(
      [L * 0.25, sheerAt(FERRY_SPEC, 0.75) + 1, W * 0.38],
      [L * 0.47, sheerAt(FERRY_SPEC, 0.97) + 1, 0],
      0.04,
    ),
  );
  return {
    hull,
    deck: merge(deckParts),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: merge(canvas),
    accent: null,
  };
}

export const SHIP_SPEC: BoatSpec = {
  kind: 'motor',
  length: HORIZON_SHIP.length,
  beam: HORIZON_SHIP.beam,
  freeboard: 13,
  draft: 9,
  sheerRise: 4,
};

export function shipParts(): BoatParts {
  const { hull, deck } = hullGeometry(SHIP_SPEC);
  deck.deleteAttribute('uv');
  const L = HORIZON_SHIP.length;
  const W = HORIZON_SHIP.beam;
  const top = SHIP_SPEC.freeboard - 0.2;
  /* The accommodation block aft, stepped, with its bridge wings and windows. */
  const x = -L * 0.38;
  const white = [
    box([14, 16, W * 0.8], [x, top + 8, 0]),
    box([10, 4, W * 1.04], [x + 1, top + 17.5, 0]),
  ];
  const glass = [
    box([14.1, 0.9, W * 0.8 + 0.1], [x, top + 4, 0]),
    box([14.1, 0.9, W * 0.8 + 0.1], [x, top + 8, 0]),
    box([14.1, 0.9, W * 0.8 + 0.1], [x, top + 12, 0]),
    box([10.1, 1.4, W * 1.04 + 0.1], [x + 1, top + 17.8, 0]),
  ];
  const funnel = new CylinderGeometry(2.6, 3, 9, 12);
  funnel.deleteAttribute('uv');
  funnel.applyMatrix4(new Matrix4().makeTranslation(x - 6, top + 20, 0));
  return {
    hull,
    deck,
    white: merge(white),
    glass: merge(glass),
    metal: rod([L * 0.44, top, 0], [L * 0.44, top + 12, 0], 0.4),
    canvas: funnel,
    accent: null,
  };
}

/** Where each container sits on the ship's deck, local, and which paint it is. */
export function containerSpots(): { readonly matrix: Matrix4; readonly colour: number }[] {
  const out: { matrix: Matrix4; colour: number }[] = [];
  const L = HORIZON_SHIP.length;
  const top = SHIP_SPEC.freeboard - 0.2;
  const across = 10;
  const q = new Quaternion();
  for (let bay = 0; bay < 11; bay += 1) {
    const x = -L * 0.26 + bay * 13.4;
    /* The stacks run lower towards the bow, where the hull narrows. */
    const tiers = bay > 8 ? 2 : 4 - Math.floor(hash2(bay, 3.3) * 1.6);
    const across1 = bay > 9 ? across - 4 : across;
    for (let row = 0; row < across1; row += 1) {
      for (let tier = 0; tier < tiers; tier += 1) {
        if (tier === tiers - 1 && hash2(bay * 31 + row, tier) < 0.18) continue;
        out.push({
          matrix: new Matrix4().compose(
            new Vector3(x, top + 1.3 + tier * 2.6, (row - (across1 - 1) / 2) * 2.5),
            q,
            new Vector3(1, 1, 1),
          ),
          colour: Math.floor(hash2(bay * 7 + row, tier + 11) * HORIZON_SHIP.containers.length),
        });
      }
    }
  }
  return out;
}

export const CRUISE_SPEC: BoatSpec = {
  kind: 'motor',
  length: CRUISE_SHIP.length,
  beam: CRUISE_SHIP.beam,
  freeboard: 12,
  draft: 8,
  sheerRise: 3,
};

const CRUISE_DECK_H = 2.9;

/** The cruise ship: tiered white decks with a window band each, lifeboats, two funnels. */
export function cruiseParts(): BoatParts {
  const { hull, deck } = hullGeometry(CRUISE_SPEC);
  deck.deleteAttribute('uv');
  const L = CRUISE_SHIP.length;
  const W = CRUISE_SHIP.beam;
  const top = CRUISE_SPEC.freeboard - 0.2;
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const accent: BufferGeometry[] = [];
  const canvas: BufferGeometry[] = [];
  /* Hull windows: two rows of portholes as bands along the topsides. */
  for (const y of [top - 3.5, top - 6.5]) {
    glass.push(box([L * 0.7, 0.8, W * 0.97], [-L * 0.04, y, 0]));
  }
  for (let d = 0; d < CRUISE_SHIP.decks; d += 1) {
    const length = L * (0.74 - d * 0.035);
    const x = -L * 0.06 - d * 1.5;
    const y = top + d * CRUISE_DECK_H;
    white.push(box([length, CRUISE_DECK_H, W * (0.92 - d * 0.02)], [x, y + CRUISE_DECK_H / 2, 0]));
    glass.push(box([length * 0.96, 1.0, W * (0.92 - d * 0.02) + 0.1], [x, y + 1.55, 0]));
  }
  /* Lifeboats hung along both sides of the second deck. */
  for (let x = -L * 0.3; x < L * 0.25; x += 13) {
    for (const side of [-1, 1]) {
      accent.push(box([9, 2.2, 3], [x, top + CRUISE_DECK_H * 1.4, side * (W * 0.47 + 1.6)]));
    }
  }
  /* Two funnels aft, in the line's colour. */
  for (const fx of CRUISE_FUNNELS_X) {
    canvas.push(box([9, 9, 6.5], [fx * L, top + CRUISE_SHIP.decks * CRUISE_DECK_H + 4.5, 0]));
  }
  return {
    hull,
    deck,
    white: merge(white),
    glass: merge(glass),
    metal: null,
    canvas: merge(canvas),
    accent: merge(accent),
  };
}

const CRUISE_FUNNELS_X = [-0.3, -0.18] as const;

/** Where each big ship's livery goes, local metres: its funnel's side, and its hull's name band. */
export interface LiveryPlace {
  /** A funnel mark, both sides: centre x and y, half-width across (z), and its size. */
  readonly funnel: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly size: number;
  };
  /** The hull lettering, both sides: centre x and y, z, and its length. */
  readonly hull: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly length: number;
  };
}

export const FERRY_LIVERY: LiveryPlace = {
  funnel: { x: -FERRY.length * 0.3, y: FERRY_DECKS.upper + 1.6, z: 1.08, size: 1.5 },
  hull: {
    x: -FERRY.length * 0.05,
    y: FERRY_DECKS.main - 0.75,
    z: FERRY.beam * 0.5 + 0.02,
    length: FERRY.length * 0.5,
  },
};

export const CARGO_LIVERY: LiveryPlace = {
  funnel: { x: -HORIZON_SHIP.length * 0.38 - 6, y: SHIP_SPEC.freeboard + 19.6, z: 3.05, size: 5 },
  hull: {
    x: 0,
    y: SHIP_SPEC.freeboard - 4.5,
    z: HORIZON_SHIP.beam * 0.5 + 0.1,
    length: HORIZON_SHIP.length * 0.55,
  },
};

export const CRUISE_LIVERY: LiveryPlace = {
  funnel: {
    x: CRUISE_FUNNELS_X[0] * CRUISE_SHIP.length,
    y: CRUISE_SPEC.freeboard + CRUISE_SHIP.decks * CRUISE_DECK_H + 4.3,
    z: 3.3,
    size: 6.5,
  },
  hull: {
    x: CRUISE_SHIP.length * 0.2,
    y: CRUISE_SPEC.freeboard - 1.6,
    z: CRUISE_SHIP.beam * 0.5 + 0.1,
    length: CRUISE_SHIP.length * 0.3,
  },
};
