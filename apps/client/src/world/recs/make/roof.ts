/**
 * The roof park drawn (W-11): three levels, and what a roof park has on them.
 *
 * Landscape board, `arch/ref-rooftop-pool-amphitheatre`: "The roof as a
 * park: deck, seat-steps, garden, curved paths." A timber deck with the pool
 * at its edge, seat-steps with timber pads facing a screen, a raised garden
 * of lawn and gravel with fire-pit circles, a bar under a pergola, planters
 * all round, a glass rail and the lift core.
 */

import { ROOF_KIT, type LightSlot, type RoofDeckDef, type RoofRect } from '@roomate/content';
import { roofGardenLevel, roofLiftCore, roofSeats } from '@roomate/sim';
import { box, drum, mass, place, standing, type Part } from '../kit/parts.ts';
import { glassRail } from './house.ts';
import { lightSlot, lightSlotParts } from './lights.ts';
import { fillPlanterSlot, smallPlant, youngTree } from './planting.ts';

export interface RoofBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
}

const edges = (rect: RoofRect): { minX: number; maxX: number; minZ: number; maxZ: number } => ({
  minX: rect.x - rect.width / 2,
  maxX: rect.x + rect.width / 2,
  minZ: rect.z - rect.depth / 2,
  maxZ: rect.z + rect.depth / 2,
});

export function roofParts(def: RoofDeckDef): RoofBuild {
  const parts: Part[] = [];
  const lights: LightSlot[] = [];
  const all = edges(def.rect);
  const y = def.level;
  const top = roofGardenLevel(def);

  /* The roof slab and its three floors. */
  parts.push(
    box(
      'renderWhite',
      def.rect.x,
      y - 0.3,
      def.rect.z,
      def.rect.width + 0.4,
      0.5,
      def.rect.depth + 0.4,
      { tag: 'roof-slab' },
    ),
    box('deck', def.deck.x, y - 0.03, def.deck.z, def.deck.width, 0.06, def.deck.depth, {
      tag: 'roof-deck',
    }),
    standing(
      'pavingStone',
      def.garden.x,
      y,
      def.garden.z,
      def.garden.width,
      top - y,
      def.garden.depth,
      { tag: 'roof-garden' },
    ),
  );

  /* Seat-steps: stone risers, a timber pad on each seat, a light under each nose, an aisle up the middle. */
  const steps = edges(def.steps);
  for (let row = 0; row < def.stepRows; row += 1) {
    const x = steps.minX + (row + 0.5) * ROOF_KIT.stepGoing;
    const rise = (row + 1) * ROOF_KIT.stepRise;
    parts.push(
      standing('pavingStone', x, y, def.steps.z, ROOF_KIT.stepGoing, rise, def.steps.depth, {
        tag: 'seat-step',
      }),
    );
    for (const side of [-1, 1]) {
      const length = def.steps.depth / 2 - 1.9;
      const z = def.steps.z + side * (0.7 + length / 2);
      parts.push(
        box('timber', x + 0.08, y + rise + 0.025, z, ROOF_KIT.stepGoing - 0.3, 0.05, length, {
          tag: 'seat-pad',
        }),
      );
      for (let at = z - length / 2 + 0.6; at < z + length / 2; at += 2.4) {
        lights.push(
          lightSlot(
            'step-light',
            x - ROOF_KIT.stepGoing / 2 - 0.04,
            y + rise - 0.1,
            at,
            y + rise - ROOF_KIT.stepRise,
          ),
        );
      }
    }
    /* Half-height treads in the aisle, so the steps are also a stair. */
    parts.push(
      standing(
        'pavingStone',
        x - ROOF_KIT.stepGoing / 2 + 0.2,
        y,
        def.steps.z,
        0.4,
        rise - ROOF_KIT.stepRise / 2,
        1.3,
        { tint: '#bdb8ab', tag: 'aisle-tread' },
      ),
    );
  }
  /* A few cushions left on the steps. */
  for (const seat of roofSeats(def)
    .filter((one) => one.kind === 'step')
    .filter((_, index) => index % 7 === 3)) {
    parts.push(
      box(
        seat.z > def.steps.z ? 'fabricTerracotta' : 'fabricTeal',
        seat.x + 0.1,
        seat.y + 0.09,
        seat.z,
        0.44,
        0.09,
        0.44,
      ),
    );
  }

  /* The screen the steps face, at the far end of the deck's open floor. */
  const screenX = steps.minX - 7.5;
  parts.push(
    standing(
      'metalDark',
      screenX,
      y,
      def.steps.z - ROOF_KIT.screen.width / 2,
      0.1,
      ROOF_KIT.screen.height + 0.9,
      0.1,
    ),
    standing(
      'metalDark',
      screenX,
      y,
      def.steps.z + ROOF_KIT.screen.width / 2,
      0.1,
      ROOF_KIT.screen.height + 0.9,
      0.1,
    ),
    standing(
      'fabricCream',
      screenX,
      y + 0.8,
      def.steps.z,
      0.05,
      ROOF_KIT.screen.height,
      ROOF_KIT.screen.width,
      { tint: '#f6f3ec', tag: 'screen' },
    ),
    standing(
      'glowCool',
      screenX + 0.03,
      y + 0.86,
      def.steps.z,
      0.01,
      ROOF_KIT.screen.height - 0.12,
      ROOF_KIT.screen.width - 0.12,
      { tint: '#9fb4d6', tag: 'screen-glow' },
    ),
  );

  /* The garden: a lawn, a gravel path across it, fire-pit circles with curved stone seats. */
  parts.push(
    box(
      'lawn',
      def.garden.x,
      top + 0.03,
      def.garden.z,
      def.garden.width - 2.6,
      0.06,
      def.garden.depth - 3,
      { tint: '#78a25a', tag: 'roof-lawn' },
    ),
    box(
      'gravel',
      def.garden.x - def.garden.width * 0.02,
      top + 0.045,
      def.garden.z,
      1.5,
      0.07,
      def.garden.depth - 3,
    ),
    box('gravel', def.garden.x, top + 0.045, def.garden.z, def.garden.width - 2.6, 0.07, 1.4),
  );
  for (const pit of def.firePits) {
    parts.push(
      drum('gravel', pit.x, top + 0.02, pit.z, (pit.radius + 0.9) * 2, 0.08, {
        tag: 'fire-circle',
      }),
      drum('stoneCharcoal', pit.x, top + 0.08, pit.z, 1.05, 0.4, { tag: 'fire-bowl' }),
      drum('glowFire', pit.x, top + 0.48, pit.z, 0.8, 0.03),
      mass('glowFire', pit.x, top + 0.62, pit.z, 0.4, 0.42, 0.4, { tint: '#ffb04a' }),
      mass('glowFire', pit.x + 0.12, top + 0.56, pit.z - 0.08, 0.26, 0.26, 0.26, {
        tint: '#ff7a2c',
      }),
    );
    lights.push(lightSlot('wall-washer', pit.x, top + 0.75, pit.z, top + 0.08));
    for (let i = 0; i < pit.seats; i += 1) {
      const angle = (i / pit.seats) * Math.PI * 2 + 0.3;
      const sx = pit.x + Math.sin(angle) * pit.radius;
      const sz = pit.z + Math.cos(angle) * pit.radius;
      parts.push(
        standing('stonePale', sx, top + 0.08, sz, 1.25, 0.36, 0.55, {
          rotY: angle,
          tag: 'fire-seat',
        }),
        box('fabricCream', sx, top + 0.48, sz, 1.1, 0.08, 0.46, { rotY: angle }),
      );
    }
  }
  /* Two trees in the lawn and grasses along the path. */
  for (const [dx, dz] of [
    [0.3, -0.36],
    [-0.32, 0.34],
  ] as const) {
    const tx = def.garden.x + def.garden.width * dx;
    const tz = def.garden.z + def.garden.depth * dz;
    parts.push(...youngTree(tx, top + 0.05, tz).filter((part) => part.tag !== 'tree-pit'));
    lights.push(lightSlot('tree-uplight', tx + 0.5, top + 0.12, tz + 0.3, top + 0.06));
  }
  for (let i = 0; i < 9; i += 1) {
    parts.push(
      ...place(
        smallPlant(i % 3 === 0 ? 'flowering' : 'grass-tuft', i + 40),
        def.garden.x - def.garden.width * 0.02 + 1.1,
        top + 0.06,
        def.garden.z - def.garden.depth / 2 + 2.4 + i * 1.9,
      ),
    );
  }

  /* The bar: a stone front, a timber top, a back shelf with bottles, stools, and a pergola with lights over it. */
  if (def.bar !== null) {
    const bar = def.bar;
    const local: Part[] = [
      standing(
        'stoneCharcoal',
        0,
        0,
        0,
        bar.length,
        ROOF_KIT.barHeight - 0.05,
        ROOF_KIT.barDepth - 0.1,
        { tag: 'bar' },
      ),
      box(
        'timber',
        0,
        ROOF_KIT.barHeight - 0.025,
        0.04,
        bar.length + 0.2,
        0.05,
        ROOF_KIT.barDepth + 0.12,
      ),
      box('glowWarm', 0, 0.1, ROOF_KIT.barDepth / 2 - 0.04, bar.length - 0.2, 0.03, 0.02, {
        tint: '#ffcf96',
      }),
      standing('timberDark', 0, 0, -1.25, bar.length, 1.9, 0.3, { tag: 'back-bar' }),
      box('glowWarm', 0, 1.2, -1.08, bar.length - 0.3, 0.02, 0.03, { tint: '#ffcf96' }),
    ];
    for (let i = 0; i < Math.floor(bar.length / 0.24); i += 1) {
      const tint = ['#3f8f8a', '#c8643c', '#d9b23c', '#e9e7df', '#5f9148'][i % 5] ?? '#e9e7df';
      local.push(
        drum(
          'glassRail',
          -bar.length / 2 + 0.2 + i * 0.24,
          1.22,
          -1.12,
          0.09,
          0.26 + (i % 3) * 0.04,
          { tint },
        ),
      );
      if (i % 2 === 0)
        local.push(
          drum('glassRail', -bar.length / 2 + 0.2 + i * 0.24, 0.72, -1.12, 0.09, 0.24, { tint }),
        );
    }
    local.push(box('timberDark', 0, 0.7, -1.2, bar.length, 0.04, 0.32));
    for (let i = 0; i < bar.stools; i += 1) {
      const along = (i - (bar.stools - 1) / 2) * ROOF_KIT.stoolEvery;
      local.push(
        drum('steel', along, 0, ROOF_KIT.barDepth / 2 + 0.45, 0.05, 0.7),
        drum('metalDark', along, 0, ROOF_KIT.barDepth / 2 + 0.45, 0.36, 0.03),
        drum('fabricTerracotta', along, 0.7, ROOF_KIT.barDepth / 2 + 0.45, 0.36, 0.07, {
          tag: 'bar-stool',
        }),
        drum('steel', along, 0.28, ROOF_KIT.barDepth / 2 + 0.45, 0.3, 0.02),
      );
    }
    const pw = bar.length + 1.4;
    for (const [px, pz] of [
      [-1, -1.5],
      [1, -1.5],
      [-1, 1.3],
      [1, 1.3],
    ] as const) {
      local.push(standing('metalDark', (px * pw) / 2, 0, pz, 0.1, 2.6, 0.1));
    }
    local.push(box('metalDark', 0, 2.65, -0.1, pw + 0.1, 0.1, 3));
    for (let i = 0; i < 9; i += 1)
      local.push(
        box('timber', -pw / 2 + (i * pw) / 8, 2.76, -0.1, 0.08, 0.14, 3.2, { tag: 'pergola' }),
      );
    parts.push(...place(local, bar.x, y, bar.z, bar.rotY));
    for (let i = 0; i < 3; i += 1) {
      const along = (i - 1) * (bar.length / 3);
      lights.push(
        lightSlot(
          'soffit-downlight',
          bar.x + along * Math.cos(bar.rotY),
          y + 2.6,
          bar.z - along * Math.sin(bar.rotY) + 0.3,
          y + ROOF_KIT.barHeight,
        ),
      );
    }
  }

  /* The lift core: dark stone, steel doors with a lit reveal, a canopy with a light. */
  const core = roofLiftCore(def);
  const kit = ROOF_KIT.liftCore;
  parts.push(
    standing('stoneCharcoal', def.lift.x, y, def.lift.z, kit.width, kit.height, kit.depth, {
      tag: 'lift-core',
    }),
    standing('steel', def.lift.x - 0.47, y + 0.02, core.maxZ + 0.02, 0.9, 2.15, 0.04, {
      tag: 'lift-door',
    }),
    standing('steel', def.lift.x + 0.47, y + 0.02, core.maxZ + 0.02, 0.9, 2.15, 0.04),
    standing('metalDark', def.lift.x, y, core.maxZ + 0.01, 2.1, 2.3, 0.03),
    box('glowLamp', def.lift.x, y + 2.42, core.maxZ + 0.03, 0.5, 0.14, 0.02, {
      tag: 'lift-indicator',
    }),
    box('glowWarm', def.lift.x + 1.25, y + 1.1, core.maxZ + 0.02, 0.1, 0.16, 0.02),
    box(
      'renderWhite',
      def.lift.x,
      y + kit.height + 0.1,
      def.lift.z + 0.7,
      kit.width + 0.6,
      0.2,
      kit.depth + 1.8,
      { tag: 'lift-canopy' },
    ),
    box('timber', def.lift.x, y + kit.height - 0.02, core.maxZ + 0.75, kit.width + 0.4, 0.03, 1.4),
  );
  lights.push(lightSlot('soffit-downlight', def.lift.x, y + kit.height - 0.05, core.maxZ + 0.8, y));

  /* A glass rail all round, on its level. */
  const rail = (ax: number, az: number, length: number, turn: number, base: number): void => {
    parts.push(
      ...glassRail(ax, base, az, length, turn).map((part) => ({
        ...part,
        h: part.tag === 'glass-rail' ? ROOF_KIT.railHeight - 0.1 : part.h,
      })),
    );
  };
  const deck = edges(def.deck);
  const low = steps.maxX - all.minX;
  rail(all.minX + low / 2, all.minZ + 0.1, low, 0, y);
  rail(all.minX + 0.1, def.rect.z, def.rect.depth - 0.2, Math.PI / 2, y);
  rail(def.garden.x, all.minZ + 0.1, def.garden.width, 0, top);
  rail(def.garden.x, all.maxZ - 0.1, def.garden.width, 0, top);
  rail(all.maxX - 0.1, def.rect.z, def.rect.depth - 0.2, Math.PI / 2, top);
  /* The front rail stops for the pool: the water is the edge there. */
  if (def.pool === null) rail(all.minX + low / 2, all.maxZ - 0.1, low, 0, y);
  else {
    const px0 = def.pool.x - def.pool.width / 2 - def.pool.coping;
    const px1 = def.pool.x + def.pool.width / 2 + def.pool.coping;
    if (px0 - deck.minX > 0.4) rail((deck.minX + px0) / 2, all.maxZ - 0.1, px0 - deck.minX, 0, y);
    if (steps.maxX - px1 > 0.4)
      rail((px1 + steps.maxX) / 2, all.maxZ - 0.1, steps.maxX - px1, 0, y);
    /* Stone paving round the pool, set into the deck. */
    parts.push(
      box(
        'pavingStone',
        def.pool.x,
        y - 0.01,
        def.pool.z - def.pool.depth / 2 - def.pool.coping - 1.5,
        def.pool.width + 3,
        0.05,
        3,
        { tag: 'pool-apron' },
      ),
    );
  }

  for (const slot of def.planters) {
    parts.push(...fillPlanterSlot(slot, def.band));
    /* The planter stands on its level, as a stone wall with the trough let into its top. */
    parts.push(
      ...place(
        [
          standing('stonePale', 0, -0.5, 0, slot.length + 0.14, 0.06, slot.width + 0.14, {
            tag: 'planter-plinth',
          }),
        ],
        slot.x,
        slot.y,
        slot.z,
        slot.rotY,
      ),
    );
  }

  parts.push(...lightSlotParts(lights));
  return { parts, lights };
}
