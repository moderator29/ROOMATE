/**
 * The yachts' geometry (founder, 16 December: "many yachts ... clean high
 * quality looks"): a lofted hull from `hullGeometry`, then the house in
 * stepped decks, each with a band of tinted glass, the overhangs that
 * shade the aft deck, a flybridge under a hardtop or a mast and domes on
 * top, chrome rails round the foredeck, a sunpad on the bow, a teak aft
 * deck with its sofa and table, and the swim platform with steps up.
 * Pure: the same design gives the same yacht. Bow towards +x, waterline y 0.
 *
 * The hero (`open`) leaves the main deck's saloon open above its low walls:
 * `YachtSaloon` puts in the glass, the furniture and the light.
 */

import { type BufferGeometry, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { REST, type BoatSpec, type YachtDesign } from '@roomate/content';
import { ball, box, placed, rod, type BoatParts } from './boatKit.ts';
import { halfBeamAt, hullGeometry, sheerAt } from './hullGeometry.ts';

type V3 = readonly [number, number, number];

/** A design as the hull lofter reads it. */
export function yachtSpec(design: YachtDesign): BoatSpec {
  return {
    kind: 'yacht',
    length: design.length,
    beam: design.beam,
    freeboard: design.freeboard,
    draft: design.draft,
    sheerRise: design.sheerRise,
  };
}

/** Where the main deck's saloon is, in the yacht's own frame: for the interior and its people. */
export interface SaloonBox {
  readonly fromX: number;
  readonly toX: number;
  readonly floorY: number;
  readonly height: number;
  readonly halfWidth: number;
}

export interface YachtLayout {
  readonly saloon: SaloonBox;
  /** The aft deck's floor and its sofa, the bow sunpad and the top deck, for the people aboard. */
  readonly aftDeck: { readonly x: number; readonly y: number };
  readonly sunpad: { readonly x: number; readonly y: number };
  readonly top: { readonly x: number; readonly y: number };
}

/** The deck stations a design's superstructure steps through, as shares of the length. */
function stations(design: YachtDesign): { house: [number, number]; height: number } {
  return design.sport
    ? { house: [-0.24, 0.2], height: 2.0 }
    : { house: [-0.28, 0.16], height: 2.35 };
}

export function yachtLayout(design: YachtDesign): YachtLayout {
  const L = design.length;
  const B = design.beam;
  const deckY = design.freeboard;
  const { house, height } = stations(design);
  return {
    saloon: {
      fromX: house[0] * L,
      toX: house[1] * L,
      floorY: deckY,
      height,
      halfWidth: B * 0.4,
    },
    aftDeck: { x: (house[0] - 0.08) * L, y: deckY },
    sunpad: { x: 0.31 * L, y: deckY + 0.42 },
    top: { x: 0, y: deckY + height * design.decks },
  };
}

function merge(parts: BufferGeometry[]): BufferGeometry | null {
  if (parts.length === 0) return null;
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

export function yachtParts(design: YachtDesign, open: boolean): BoatParts {
  const spec = yachtSpec(design);
  const { hull, deck } = hullGeometry(spec);
  deck.deleteAttribute('uv');
  const L = design.length;
  const B = design.beam;
  const deckY = design.freeboard;
  const { house, height } = stations(design);
  const teak: BufferGeometry[] = [];
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const canvas: BufferGeometry[] = [];
  const accent: BufferGeometry[] = [];

  /* One deck of house: walls, roof slab overhanging aft, the glass band round it, a raked screen at the front. */
  const deckOf = (
    level: number,
    x0: number,
    x1: number,
    width: number,
    overhang: number,
    solid: boolean,
  ): void => {
    const y = deckY + level * height;
    const len = (x1 - x0) * L;
    const cx = ((x0 + x1) / 2) * L;
    if (solid) {
      white.push(box([len, height - 0.15, width], [cx, y + (height - 0.15) / 2, 0]));
      glass.push(
        box([len * 0.88, height * 0.42, width + 0.06], [cx - len * 0.02, y + height * 0.56, 0]),
      );
    } else {
      /* The open saloon: its low walls and the front, the glass is the saloon's own. */
      for (const side of [-1, 1])
        white.push(box([len, 0.9, 0.12], [cx, y + 0.45, side * (width / 2 - 0.06)]));
      white.push(box([0.2, height - 0.15, width], [x1 * L - 0.1, y + (height - 0.15) / 2, 0]));
    }
    /* The raked front: a wedge of white with tinted glass, leaning back into the house. */
    white.push(
      box([1.2, height * 0.7, width * 0.96], [x1 * L + 0.25, y + height * 0.35, 0], [0, 0, 0.5]),
    );
    glass.push(
      box([0.06, height * 0.55, width * 0.9], [x1 * L + 0.55, y + height * 0.55, 0], [0, 0, 0.62]),
    );
    /* The roof, run aft over the deck below as its shade, with a chrome rail round its edge. */
    const roofFrom = x0 * L - overhang;
    const roofLen = x1 * L + 0.3 - roofFrom;
    white.push(box([roofLen, 0.18, width + 0.3], [roofFrom + roofLen / 2, y + height - 0.06, 0]));
    if (overhang > 1) {
      for (const side of [-1, 1])
        metal.push(
          rod(
            [roofFrom + 0.2, y, side * (width / 2)],
            [roofFrom + 0.2, y + height - 0.1, side * (width / 2)],
            0.05,
          ),
        );
    }
  };

  const widths = [B * 0.82, B * 0.72, B * 0.62];
  const spans: [number, number][] = [
    house,
    [house[0] + 0.07, house[1] - 0.05],
    [house[0] + 0.14, house[1] - 0.1],
  ];
  for (let level = 0; level < design.decks; level += 1) {
    const span = spans[level] ?? house;
    deckOf(
      level,
      span[0],
      span[1],
      widths[level] ?? B * 0.6,
      level === 0 ? L * 0.08 : L * 0.05,
      !(open && level === 0),
    );
  }
  const topY = deckY + design.decks * height;
  const topSpan = spans[design.decks - 1] ?? house;

  if (design.flybridge) {
    /* The flybridge: helm console, a sunpad and a U of seats, under a hardtop on four posts. */
    const fx = topSpan[0] * L + 1.2;
    const hx0 = topSpan[0] * L + 0.6;
    const hx1 = topSpan[1] * L - 0.4;
    white.push(box([1.0, 1.0, 1.4], [topSpan[1] * L - 1.6, topY + 0.5, B * 0.12]));
    glass.push(box([0.6, 0.05, 1.3], [topSpan[1] * L - 1.8, topY + 1.02, B * 0.12], [0, 0, 0.45]));
    metal.push(
      rod(
        [topSpan[1] * L - 2.1, topY + 1.0, B * 0.12],
        [topSpan[1] * L - 1.9, topY + 0.85, B * 0.12],
        0.03,
      ),
    );
    canvas.push(box([1.8, 0.35, B * 0.5], [fx + 0.6, topY + 0.18, 0]));
    accent.push(box([1.82, 0.04, B * 0.51], [fx + 0.6, topY + 0.37, 0]));
    const ht = 2.25;
    white.push(box([hx1 - hx0, 0.14, B * 0.66], [(hx0 + hx1) / 2, topY + ht, 0]));
    for (const x of [hx0 + 0.3, hx1 - 0.3]) {
      for (const side of [-1, 1])
        metal.push(rod([x, topY, side * B * 0.3], [x, topY + ht, side * B * 0.3], 0.05));
    }
    /* Rail round the flybridge. */
    const flyHalf = (widths[design.decks - 1] ?? B * 0.6) / 2;
    for (const side of [-1, 1]) {
      metal.push(
        rod(
          [topSpan[0] * L, topY + 0.95, side * flyHalf],
          [topSpan[1] * L, topY + 0.95, side * flyHalf],
          0.03,
        ),
      );
    }
    white.push(
      placed(new SphereGeometry(0.35, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), [
        hx0 + 1.2,
        topY + ht + 0.07,
        0,
      ]),
    );
  } else {
    /* A mast with its radar domes and an arch, on top of the house. */
    const mx = (topSpan[0] * 0.4 + topSpan[1] * 0.6) * L;
    metal.push(rod([mx, topY, 0], [mx - 0.6, topY + 3.2, 0], 0.12));
    metal.push(rod([mx - 0.6, topY + 2.6, -B * 0.22], [mx - 0.6, topY + 2.6, B * 0.22], 0.06));
    white.push(ball(0.55, [mx - 0.6, topY + 3.6, 0]));
    white.push(ball(0.4, [mx - 0.3, topY + 2.8, B * 0.2]));
    white.push(ball(0.4, [mx - 0.3, topY + 2.8, -B * 0.2]));
    canvas.push(box([3.2, 0.3, B * 0.4], [topSpan[0] * L + 2.2, topY + 0.15, 0]));
  }

  /* Chrome rails round the foredeck, on stanchions, closing at the bow. */
  const railH = 0.9;
  for (const side of [-1, 1]) {
    const pts: V3[] = [];
    for (let t = 0.66; t <= 0.985; t += 0.065) {
      pts.push([(t - 0.5) * L, sheerAt(spec, t) + railH, side * halfBeamAt(spec, t) * 0.94]);
    }
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      if (a && b) metal.push(rod(a, b, 0.025));
    }
    for (const p of pts) metal.push(rod([p[0], p[1] - railH, p[2]], p, 0.02));
    /* Along the side decks, aft to the cockpit. */
    metal.push(
      rod(
        [house[0] * L, deckY + railH, side * B * 0.47],
        [(0.66 - 0.5) * L, sheerAt(spec, 0.66) + railH, side * halfBeamAt(spec, 0.66) * 0.94],
        0.025,
      ),
    );
  }
  /* The bow sunpad, the foredeck hatch, the anchor windlass. */
  canvas.push(box([L * 0.11, 0.3, B * 0.52], [0.31 * L, deckY + 0.27, 0]));
  accent.push(box([L * 0.112, 0.04, B * 0.53], [0.31 * L, deckY + 0.43, 0]));
  white.push(box([0.9, 0.12, 0.9], [0.39 * L, sheerAt(spec, 0.89) + 0.05, 0]));
  metal.push(
    placed(
      new TorusGeometry(0.18, 0.06, 6, 12),
      [0.44 * L, sheerAt(spec, 0.94) + 0.2, 0],
      [Math.PI / 2, 0, 0],
    ),
  );

  /* The aft deck: a sofa across the stern, the table, two chairs, all under the overhang. */
  const aftX = (house[0] - 0.08) * L;
  const seat = REST.seat.cut.cushionM;
  const table = REST.cutFor.tableM;
  canvas.push(box([0.42, seat - 0.03, B * 0.7], [-0.47 * L + 0.51, deckY + (seat - 0.03) / 2, 0]));
  canvas.push(box([0.2, seat + 0.36, B * 0.7], [-0.47 * L + 0.2, deckY + (seat + 0.36) / 2, 0]));
  accent.push(box([0.44, 0.04, B * 0.71], [-0.47 * L + 0.51, deckY + seat - 0.02, 0]));
  teak.push(box([1.4, 0.06, 2.2], [aftX, deckY + table - 0.03, 0]));
  metal.push(rod([aftX, deckY, 0], [aftX, deckY + table - 0.04, 0], 0.06));
  /* A teak skin on the aft deck, and the swim platform low over the water with its steps. */
  teak.push(
    box(
      [(house[0] + 0.5) * L - 0.2, 0.04, B * 0.86],
      [((house[0] - 0.5) * L) / 2 + 0.1, deckY + 0.02, 0],
    ),
  );
  teak.push(box([2.0, 0.22, B * 0.86], [-0.5 * L - 0.9, 0.5, 0]));
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k += 1) {
      white.push(
        box(
          [0.4, 0.2, 0.9],
          [-0.5 * L + 0.1 + k * 0.35, 0.75 + k * ((deckY - 0.75) / 3), side * B * 0.3],
        ),
      );
    }
  }
  metal.push(rod([-0.5 * L - 1.85, 0.6, -B * 0.42], [-0.5 * L - 1.85, 0.6, B * 0.42], 0.03));

  /* The hull's own windows: a long tinted band low in the topsides, either side. */
  for (const side of [-1, 1]) {
    glass.push(
      box([L * 0.2, 0.3, 0.06], [L * 0.0, deckY * 0.52, side * (halfBeamAt(spec, 0.5) + 0.02)]),
    );
    glass.push(
      box([L * 0.06, 0.3, 0.06], [L * 0.16, deckY * 0.55, side * (halfBeamAt(spec, 0.66) + 0.02)]),
    );
  }

  return {
    hull,
    deck: merge([deck, ...teak]),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: merge(canvas),
    accent: merge(accent),
  };
}
