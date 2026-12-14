/**
 * Where the example roof stands: on a three-storey podium of shops at the
 * end of Quay Boulevard, with its tower rising behind it.
 */

import { ROOF_KIT, roofDeckFromRect, type LightSlot, type RoofDeckDef } from '@roomate/content';
import {
  roofArrival,
  roofGardenLevel,
  roofSeats,
  type ReviewBlocker,
  type ReviewCamera,
  type ReviewDoor,
} from '@roomate/sim';
import { box, place, standing, steady, type Part } from '../kit/parts.ts';
import { framedWindow } from './house.ts';
import { lightSlot, lightSlotParts } from './lights.ts';
import { buildStreet } from './street.ts';

export interface RoofTowerBuild {
  readonly roof: RoofDeckDef;
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly door: ReviewDoor;
  readonly interior: ReviewCamera;
  readonly blockers: ReviewBlocker[];
  readonly people: readonly { x: number; y: number; z: number; facing: number }[];
}

const STOREY = 4.5;
const LEVEL = 0.14 + 3 * STOREY - 0.14;

export function buildRoofTower(): RoofTowerBuild {
  const base = buildStreet('tower-quay');
  const half = base.section.strips.reduce((sum, one) => sum + one.width, 0) / 2;
  const run = Math.max(base.street.north.length, base.street.south.length) * base.street.lotWidth;
  const plotX = run / 2 + base.street.lotWidth / 2 + 3;
  const street = buildStreet('tower-quay', undefined, { x: plotX, side: -1 });
  const width = 38;
  const depth = 22;
  const cz = -half - 2 - depth / 2;
  const roof = roofDeckFromRect('quay-podium-roof', { x: plotX, z: cz, width, depth }, LEVEL, {
    band: 'temperate',
  });

  const parts: Part[] = [...street.parts];
  const lights: LightSlot[] = [];
  const front = cz + depth / 2;

  /* The podium: stone piers, three storeys of glass with lit shops, a canopy over the pavement. */
  parts.push(
    standing('pavingStone', plotX, -0.26, cz, width + 6, 0.4, depth + 8, { tag: 'podium-plot' }),
    standing('glowWarm', plotX, 0.14, cz, width - 0.8, LEVEL - 0.9, depth - 0.8, {
      tint: '#ffd7a3',
      tag: 'shop-interior',
    }),
    standing('stoneCharcoal', plotX, 0.14, cz - 2, width - 0.2, LEVEL - 0.5, depth - 4),
    box('stonePale', plotX, 4.8, front + 1.2, width + 0.4, 0.3, 2.6, { tag: 'shop-canopy' }),
    box('timber', plotX, 4.63, front + 1.2, width + 0.3, 0.03, 2.5),
  );
  const bays = 8;
  for (let i = 0; i <= bays; i += 1) {
    const x = plotX - width / 2 + (i * width) / bays;
    parts.push(standing('stonePale', x, 0.14, front - 0.1, 0.7, LEVEL - 0.6, 0.8, { tag: 'pier' }));
    if (i === bays) continue;
    const mid = x + width / bays / 2;
    for (let floor = 0; floor < 3; floor += 1) {
      const y0 = 0.14 + floor * STOREY;
      parts.push(
        standing('glass', mid, y0 + 0.3, front - 0.14, width / bays - 0.7, STOREY - 0.9, 0.03, {
          tag: 'shopfront',
        }),
        standing('metalDark', mid, y0, front - 0.14, width / bays - 0.7, 0.3, 0.1),
        standing('stonePale', mid, y0 + STOREY - 0.6, front - 0.05, width / bays - 0.6, 0.6, 0.7),
        standing('fabricCharcoal', mid, y0 + 0.3, front - 1, width / bays - 1.8, 0.9, 0.7, {
          tint: (i + floor) % 2 === 0 ? '#6b4a33' : '#3c3d42',
        }),
        box('timberDark', mid, y0 + 2.7, front - 1.7, width / bays - 1.4, 0.06, 0.4),
      );
    }
    lights.push(lightSlot('soffit-downlight', mid, 4.6, front + 1.2, 0.14));
  }
  /* Side walls of the podium, in stone with a few windows. */
  for (const side of [-1, 1]) {
    parts.push(
      standing(
        'stonePale',
        plotX + side * (width / 2 - 0.05),
        0.14,
        cz,
        0.5,
        LEVEL - 0.5,
        depth - 0.4,
      ),
    );
    for (let floor = 0; floor < 3; floor += 1) {
      for (let k = 0; k < 3; k += 1) {
        parts.push(
          ...place(
            framedWindow(3, 2.4, steady(k + floor, side) < 0.7, 'metalDark', floor * 3 + k),
            plotX + side * (width / 2 + 0.2),
            0.14 + floor * STOREY + 2.2,
            cz - 6 + k * 6,
            side === 1 ? -Math.PI / 2 : Math.PI / 2,
          ),
        );
      }
    }
  }

  /* The tower behind: twenty storeys in bands of stone and glass, with a crown. */
  const tw = 24;
  const td = 18;
  const tz = cz - depth / 2 - td / 2 - 0.5;
  const floors = 22;
  const th = floors * 3.5;
  parts.push(standing('stonePale', plotX - 4, 0.14, tz, tw, th, td, { tag: 'tower-shaft' }));
  for (let band = 0; band < 8; band += 1) {
    const bx = plotX - 4 - tw / 2 + ((band + 0.5) * tw) / 8;
    if (band % 2 === 1) {
      parts.push(
        standing('bronze', bx, 0.14, tz + td / 2 + 0.12, 0.9, th, 0.3, { tag: 'band-fin' }),
      );
      continue;
    }
    for (let f = 0; f < floors; f += 1) {
      const lit = steady(band * 5.1 + 2, f * 1.7) < 0.6;
      parts.push(
        box(
          lit ? 'glowWarm' : 'fabricCharcoal',
          bx,
          0.14 + f * 3.5 + 1.85,
          tz + td / 2 + 0.03,
          tw / 8 - 0.3,
          2.7,
          0.03,
          { tint: lit ? (f % 2 === 0 ? '#ffb466' : '#ffd0a0') : '#20252b' },
        ),
        box('glass', bx, 0.14 + f * 3.5 + 1.85, tz + td / 2 + 0.06, tw / 8 - 0.3, 2.7, 0.015),
      );
    }
  }
  for (let f = 1; f < floors; f += 1)
    parts.push(box('stoneCharcoal', plotX - 4, 0.14 + f * 3.5, tz, tw + 0.1, 0.14, td + 0.1));
  parts.push(
    standing('glowWarm', plotX - 4, 0.14 + th, tz, tw - 5, 3.5, td - 5, { tint: '#f7a55c' }),
    standing('glass', plotX - 4, 0.14 + th, tz, tw - 4.9, 3.5, td - 4.9),
    box('renderWhite', plotX - 4, 0.14 + th + 3.7, tz, tw - 3, 0.4, td - 3),
  );
  parts.push(...lightSlotParts(lights));

  const arrival = roofArrival(roof);
  const steps = roofSeats(roof).filter((seat) => seat.kind === 'step');
  const stool = roofSeats(roof).find((seat) => seat.kind === 'bar-stool');
  const pit = roof.firePits[0];
  const top = roofGardenLevel(roof);
  return {
    roof,
    parts,
    lights,
    door: { x: plotX, z: front, outX: 0, outZ: 1 },
    /* From the top of the seat-steps, looking back over the deck: the screen, the pool, the bar, the tower. */
    interior: {
      position: [roof.steps.x + roof.steps.width / 2 + 1.6, top + 1.75, cz - 5.2],
      aim: [roof.deck.x - 3, LEVEL + 0.9, cz + 3.4],
    },
    blockers: [
      ...street.blockers,
      { minX: plotX - width / 2, maxX: plotX + width / 2, minZ: cz - depth / 2, maxZ: front },
      { minX: plotX - 4 - tw / 2, maxX: plotX - 4 + tw / 2, minZ: tz - td / 2, maxZ: tz + td / 2 },
    ],
    people: [
      { x: arrival.x + 1.2, y: LEVEL, z: arrival.z + 1.4, facing: 100 },
      { x: (stool?.x ?? arrival.x) + 0.2, y: LEVEL, z: (stool?.z ?? arrival.z) + 0.7, facing: 180 },
      { x: (steps[4]?.x ?? 0) - 1.6, y: LEVEL, z: steps[4]?.z ?? 0, facing: 250 },
      { x: (pit?.x ?? 0) + 2.6, y: top + ROOF_KIT.stepRise * 0, z: (pit?.z ?? 0) + 2, facing: 230 },
    ],
  };
}
