/**
 * The placement rules: how a street, a garden, a pool or a terrace is
 * planted. This is the API Lane 2's layout and Lane 10's estates call.
 *
 * Every rule is pure and deterministic. Randomness is a hash of the record's
 * own id, so a plant is the same plant on every device and adding a tree to
 * one end of a street does not reshuffle the other end. Every rule returns
 * only records that pass `clearOf`: no plant in a road, on a door or inside
 * a building.
 *
 * `docs/design/LANDSCAPE.md` §6 lists each rule with what calls it.
 */

import {
  HEDGE_SPECIES,
  PLANTING_RULES,
  plantingPalette,
  speciesOf,
  type ClimateBand,
  type PlantForm,
  type PlantingSetting,
  type SpeciesId,
} from '@roomate/content';
import type { Bounds } from '../district/types.js';
import {
  atGround,
  clearOf,
  crownOf,
  distanceToBounds,
  hasCrown,
  nearestBounds,
} from './keepout.js';
import type {
  Keepouts,
  LawnRecord,
  PlantContainer,
  PlantRecord,
  PlantingContext,
  Point,
} from './types.js';

/** A number in [0, 1) from a string: FNV-1a, then a final avalanche. */
export function roll(key: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x2c1b3c6d);
  hash ^= hash >>> 12;
  return (hash >>> 0) / 4_294_967_296;
}

const between = (key: string, low: number, high: number): number => low + (high - low) * roll(key);

/** How often a flowering accent tree may stand in a street run. */
const ACCENT_EVERY = 6;

/** A tree grown for its blossom. */
export function isFlowering(id: SpeciesId): boolean {
  const def = speciesOf(id);
  return def.flower !== undefined && (def.form === 'broadleaf' || def.form === 'conifer');
}

/**
 * Where planting may wander. The founder, 14 December: "make it organized
 * neat street". Streets, verges, medians, plazas and front gardens keep an
 * even rhythm; only parks, forest and estate grounds scatter naturally.
 */
export function isNatural(setting: PlantingSetting): boolean {
  return setting === 'park' || setting === 'forest' || setting === 'estate';
}

/**
 * One species from a band's palette for a setting, by weight. `forms`
 * narrows the choice (trees only on a kerb, low planting only in a verge).
 */
export function chooseSpecies(
  band: ClimateBand,
  setting: PlantingSetting,
  key: string,
  forms?: readonly PlantForm[],
  green = false,
): SpeciesId | null {
  const palette = plantingPalette(band, setting).filter(
    (entry) =>
      (forms === undefined || forms.includes(speciesOf(entry.species).form)) &&
      !(green && isFlowering(entry.species)),
  );
  const total = palette.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) return null;
  let pick = roll(key) * total;
  for (const entry of palette) {
    pick -= entry.weight;
    if (pick < 0) return entry.species;
  }
  return palette[palette.length - 1]?.species ?? null;
}

/** A single plant of a species, grown to its own size within the species' range. */
export function grow(
  id: string,
  species: SpeciesId,
  at: Point & { readonly y?: number },
  options: { readonly container?: PlantContainer; readonly soil?: number } = {},
): PlantRecord {
  const def = speciesOf(species);
  const size = roll(`${id}:size`);
  const vary = 1 + (roll(`${id}:vary`) - 0.5) * 2 * PLANTING_RULES.sizeVariation * 0.4;
  const tree =
    def.form === 'broadleaf' ||
    def.form === 'canopy' ||
    def.form === 'conifer' ||
    def.form === 'palm';
  return {
    id,
    species,
    x: at.x,
    z: at.z,
    y: at.y ?? 0,
    rotationY: roll(`${id}:turn`) * Math.PI * 2,
    height: (def.height[0] + (def.height[1] - def.height[0]) * size) * vary,
    spread:
      def.spread[0] + (def.spread[1] - def.spread[0]) * (size * 0.6 + roll(`${id}:wide`) * 0.4),
    lean: tree ? roll(`${id}:lean`) * PLANTING_RULES.lean : 0,
    leanToward: roll(`${id}:bearing`) * Math.PI * 2,
    tint: roll(`${id}:tint`) * 2 - 1,
    ...(options.container === undefined ? {} : { container: options.container }),
    ...(options.soil === undefined ? {} : { soil: options.soil }),
  };
}

/** How far a tree may lean away from a wall to find light, in radians. */
const MAX_LEAN = 0.1;

/**
 * Make a tree fit beside the walls it stands near, as a real street tree is
 * made to: it leans away from the facade towards the light, and it is
 * crown-lifted and pruned narrower if that is not enough. A tree that would
 * still have to be pruned below eight tenths of its species' smallest crown
 * is not planted at all.
 */
export function fitCrown(record: PlantRecord, keepouts: Keepouts): PlantRecord | null {
  if (!hasCrown(record) || !atGround(record.y)) return record;
  const wall = nearestBounds(record, keepouts.footprints);
  if (wall === null) return record;
  const fits = (candidate: PlantRecord): boolean =>
    keepouts.footprints.every(
      (box) => distanceToBounds(crownOf(candidate).at, box) >= crownOf(candidate).radius * 0.85,
    );
  if (fits(record)) return record;

  /* Away from the nearest point of the nearest wall. */
  const nearX = Math.max(wall.box.minX, Math.min(record.x, wall.box.maxX));
  const nearZ = Math.max(wall.box.minZ, Math.min(record.z, wall.box.maxZ));
  const away = Math.atan2(record.x - nearX, record.z - nearZ);
  let fitted: PlantRecord = { ...record, lean: MAX_LEAN, leanToward: away };
  const smallest = speciesOf(record.species).spread[0] * 0.8;
  while (!fits(fitted)) {
    const spread = fitted.spread - 0.2;
    if (spread < smallest) return null;
    fitted = { ...fitted, spread };
  }
  return fitted;
}

function keep(record: PlantRecord | null, keepouts: Keepouts): PlantRecord | null {
  if (record === null) return null;
  const fitted = fitCrown(record, keepouts);
  return fitted !== null && clearOf(fitted, keepouts) ? fitted : null;
}

function compact(list: readonly (PlantRecord | null)[]): readonly PlantRecord[] {
  return list.filter((record): record is PlantRecord => record !== null);
}

/** A unit vector and length from one point to another. */
function run(from: Point, to: Point): { ux: number; uz: number; length: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  return length === 0 ? { ux: 1, uz: 0, length: 0 } : { ux: dx / length, uz: dz / length, length };
}

/**
 * Trees along a kerb: street trees, a boulevard's median, an avenue in a
 * park. `from` and `to` are the planting line (the middle of the tree pits),
 * and the first tree stands half a spacing in from each end.
 */
export function plantAlong(
  context: PlantingContext,
  from: Point,
  to: Point,
  options: {
    readonly spacing?: number;
    readonly container?: PlantContainer;
    readonly species?: SpeciesId;
  } = {},
): readonly PlantRecord[] {
  const spacing = options.spacing ?? PLANTING_RULES.streetTreeSpacing;
  const line = run(from, to);
  const count = Math.floor(line.length / spacing);
  const out: (PlantRecord | null)[] = [];
  const start = (line.length - (count - 1) * spacing) / 2;
  for (let i = 0; i < count; i += 1) {
    const id = `${context.id}-${i}`;
    const along =
      start +
      i * spacing +
      (isNatural(context.setting)
        ? between(`${id}:slip`, -1, 1) * PLANTING_RULES.streetTreeJitter
        : 0);
    const picked =
      options.species ??
      chooseSpecies(context.band, context.setting, id, ['broadleaf', 'conifer', 'palm']);
    /* Blossom is an accent: on a street, a flowering tree only every sixth
       pit; anywhere else in the run it gives way to a green one. */
    const species =
      picked !== null &&
      options.species === undefined &&
      !isNatural(context.setting) &&
      isFlowering(picked) &&
      i % ACCENT_EVERY !== ACCENT_EVERY / 2
        ? chooseSpecies(
            context.band,
            context.setting,
            `${id}:green`,
            ['broadleaf', 'conifer', 'palm'],
            true,
          )
        : picked;
    if (species === null) continue;
    out.push(
      keep(
        grow(
          id,
          species,
          { x: from.x + line.ux * along, z: from.z + line.uz * along },
          options.container === undefined ? {} : { container: options.container },
        ),
        context.keepouts,
      ),
    );
  }
  return compact(out);
}

/**
 * A clipped hedge from one point to another, broken wherever an opening
 * (a driveway, a gate, a path) or a door crosses it. Comes back as modules
 * about `PLANTING_RULES.hedgeModule` long, each its own record, so a hedge
 * of any length draws from one instanced module and the gaps are exact.
 */
export function hedgeAlong(
  context: PlantingContext,
  from: Point,
  to: Point,
  options: { readonly height?: 'low' | 'tall'; readonly species?: SpeciesId } = {},
): readonly PlantRecord[] {
  const species = options.species ?? HEDGE_SPECIES[context.band][options.height ?? 'low'];
  const def = speciesOf(species);
  const line = run(from, to);
  const steps = Math.max(1, Math.round(line.length / PLANTING_RULES.hedgeModule));
  const module = line.length / steps;
  /* Bearing about Y whose local X runs from `from` to `to`. */
  const rotationY = Math.atan2(-line.uz, line.ux);
  const height = def.height[0] + (def.height[1] - def.height[0]) * roll(`${context.id}:height`);
  const depth = def.spread[0] + (def.spread[1] - def.spread[0]) * roll(`${context.id}:depth`);
  const out: (PlantRecord | null)[] = [];
  for (let i = 0; i < steps; i += 1) {
    const id = `${context.id}-${i}`;
    const along = module * (i + 0.5);
    const record: PlantRecord = {
      id,
      species,
      x: from.x + line.ux * along,
      z: from.z + line.uz * along,
      y: 0,
      rotationY,
      height,
      spread: depth,
      lean: 0,
      leanToward: 0,
      tint: roll(`${context.id}:tint`) * 2 - 1,
      length: module,
    };
    out.push(clearOf(record, context.keepouts) ? record : null);
  }
  return compact(out);
}

/**
 * Plants scattered over an area with a minimum gap between them: a bed,
 * a verge, a lawn's trees, a stretch of woodland. Deterministic dart
 * throwing: a fixed number of tries, each keyed on its own index.
 */
export function scatterIn(
  context: PlantingContext,
  area: Bounds,
  options: {
    /** Plants per square metre. */
    readonly density: number;
    readonly minGap: number;
    readonly forms?: readonly PlantForm[];
    readonly y?: number;
    readonly container?: PlantContainer;
  },
): readonly PlantRecord[] {
  const width = area.maxX - area.minX;
  const depth = area.maxZ - area.minZ;
  const wanted = Math.max(0, Math.round(width * depth * options.density));
  const tries = wanted * 6;
  const placed: PlantRecord[] = [];
  for (let i = 0; i < tries && placed.length < wanted; i += 1) {
    const id = `${context.id}-${i}`;
    const x = area.minX + roll(`${id}:x`) * width;
    const z = area.minZ + roll(`${id}:z`) * depth;
    if (placed.some((other) => Math.hypot(other.x - x, other.z - z) < options.minGap)) continue;
    const species = chooseSpecies(context.band, context.setting, id, options.forms);
    if (species === null) continue;
    const record = keep(
      grow(
        id,
        species,
        { x, z, ...(options.y === undefined ? {} : { y: options.y }) },
        options.container === undefined ? {} : { container: options.container },
      ),
      context.keepouts,
    );
    if (record !== null) placed.push(record);
  }
  return placed;
}

/**
 * A planted strip beside a road or a path: verge grasses, flowering shrubs
 * and low clipped balls, `width` metres deep, centred on the line.
 */
export function vergeAlong(
  context: PlantingContext,
  from: Point,
  to: Point,
  width: number,
): readonly PlantRecord[] {
  const line = run(from, to);
  const out: PlantRecord[] = [];
  const step = PLANTING_RULES.bedMinGap * 1.25;
  const rows = Math.max(1, Math.floor(width / step));
  const count = Math.floor(line.length / step);
  for (let i = 0; i < count; i += 1) {
    for (let r = 0; r < rows; r += 1) {
      const id = `${context.id}-${i}-${r}`;
      const natural = isNatural(context.setting);
      if (natural && roll(`${id}:skip`) < 0.18) continue;
      /* A tidy bed staggers its rows by half a step, like a planted border. */
      const along =
        (i + 0.5 + (natural ? 0 : (r % 2) * 0.5)) * step +
        (natural ? between(`${id}:a`, -0.2, 0.2) : 0);
      const across = (r - (rows - 1) / 2) * step + (natural ? between(`${id}:c`, -0.15, 0.15) : 0);
      const species = chooseSpecies(context.band, 'verge', id, ['grass', 'flowers', 'shrub']);
      if (species === null) continue;
      const record = keep(
        grow(id, species, {
          x: from.x + line.ux * along - line.uz * across,
          z: from.z + line.uz * along + line.ux * across,
        }),
        context.keepouts,
      );
      if (record !== null) out.push(record);
    }
  }
  return out;
}

/** Which sides of a rectangle: the compass of the district grid. */
export type Side = 'minX' | 'maxX' | 'minZ' | 'maxZ';

function sideLine(box: Bounds, side: Side, out: number): { from: Point; to: Point } {
  switch (side) {
    case 'minX':
      return { from: { x: box.minX - out, z: box.minZ }, to: { x: box.minX - out, z: box.maxZ } };
    case 'maxX':
      return { from: { x: box.maxX + out, z: box.minZ }, to: { x: box.maxX + out, z: box.maxZ } };
    case 'minZ':
      return { from: { x: box.minX, z: box.minZ - out }, to: { x: box.maxX, z: box.minZ - out } };
    case 'maxZ':
      return { from: { x: box.minX, z: box.maxZ + out }, to: { x: box.maxX, z: box.maxZ + out } };
  }
}

/**
 * Planting round a pool: a bed of tropical leaves and grasses along the
 * named sides, set `out` metres back from the water's edge so the coping
 * and the loungers keep their strip, and a palm at each planted corner.
 */
export function poolPlanting(
  context: PlantingContext,
  pool: Bounds,
  sides: readonly Side[],
  out = 1.6,
): readonly PlantRecord[] {
  const keepouts: Keepouts = {
    ...context.keepouts,
    footprints: [...context.keepouts.footprints, pool],
  };
  const records: PlantRecord[] = [];
  for (const side of sides) {
    const line = sideLine(pool, side, out);
    /* A palm at each planted corner first, so the bed grows round it. */
    for (const [end, at] of [
      ['a', line.from],
      ['b', line.to],
    ] as const) {
      if (records.some((r) => Math.hypot(r.x - at.x, r.z - at.z) < 1.5)) continue;
      const id = `${context.id}-${side}-palm-${end}`;
      const species = chooseSpecies(context.band, 'pool', id, ['palm']);
      if (species === null) continue;
      const palm = keep(grow(id, species, at), keepouts);
      if (palm !== null) records.push(palm);
    }
    const palms = records.filter((r) => speciesOf(r.species).form === 'palm');
    for (const record of vergeAlong(
      { ...context, id: `${context.id}-${side}`, setting: 'pool', keepouts },
      line.from,
      line.to,
      1.1,
    )) {
      if (palms.some((palm) => Math.hypot(palm.x - record.x, palm.z - record.z) < 1.1)) continue;
      const species = chooseSpecies(context.band, 'pool', record.id, [
        'tropical',
        'grass',
        'shrub',
      ]);
      records.push(species === null ? record : grow(record.id, species, record));
    }
  }
  return records.filter((record) => clearOf(record, keepouts));
}

/** The widest a low plant may grow in a planter or a pot, in metres. */
const CONTAINER_REACH = { planter: 1.25, pot: 0.85, pit: Infinity } as const;

/**
 * A plant in a container is kept in proportion to it: a paddle plant in a
 * terrace box is a young one, not a full-grown clump spilling over the edge.
 * Trees keep their own size; their container is a deep planter.
 */
export function fitContainer(record: PlantRecord): PlantRecord {
  if (record.container === undefined || hasCrown(record)) return record;
  const reach = CONTAINER_REACH[record.container];
  if (record.spread <= reach) return record;
  const shrink = reach / record.spread;
  return { ...record, spread: reach, height: record.height * shrink };
}

/** Raised planters, as a roof terrace, a balcony or a plaza has them. */
export function plantersAt(
  context: PlantingContext,
  points: readonly (Point & { readonly y?: number })[],
  options: { readonly container?: 'planter' | 'pot'; readonly soil?: number } = {},
): readonly PlantRecord[] {
  const container = options.container ?? 'planter';
  const soil = options.soil ?? (container === 'pot' ? 0.5 : 0.62);
  return compact(
    points.map((point, i) => {
      const id = `${context.id}-${i}`;
      const species = chooseSpecies(context.band, context.setting, id);
      if (species === null) return null;
      return keep(fitContainer(grow(id, species, point, { container, soil })), context.keepouts);
    }),
  );
}

/** A lawn: a rectangle of grass on the ground, or on a roof at `y`. */
export function lawn(id: string, bounds: Bounds, y = 0): LawnRecord {
  return { id, bounds, y };
}

/** The kinds of planting slot a building or a street section can leave open. */
export type PlantSlotKind = 'tree-pit' | 'planter' | 'pot' | 'bed' | 'roof-park' | 'green-wall';

/** A slot: its centre, its footprint (width along `rotationY`'s X), and its level. */
export interface PlantSlot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** The floor the slot sits on: 0 at street level, a storey up on a terrace. */
  readonly y?: number;
  readonly width: number;
  readonly depth: number;
  /** Only `rotationY` 0 or a quarter turn keep a bed's area axis-aligned. */
  readonly rotationY?: number;
}

/**
 * Fill one planting slot: the single call for Lane 31's planter slots, roof
 * parks and street sections, Lane 10's estates and Lane 26's homes. Give it
 * what the slot is, where and how big, and the climate; it returns what grows
 * there and any lawn, already kept off the keepouts.
 */
export function plantSlot(
  kind: PlantSlotKind,
  slot: PlantSlot,
  band: ClimateBand,
  keepouts: Keepouts = { roads: [], footprints: [], doors: [], openings: [] },
): { readonly plants: readonly PlantRecord[]; readonly lawns: readonly LawnRecord[] } {
  const y = slot.y ?? 0;
  const quarter = Math.abs(Math.sin(slot.rotationY ?? 0)) > 0.5;
  const halfX = (quarter ? slot.depth : slot.width) / 2;
  const halfZ = (quarter ? slot.width : slot.depth) / 2;
  const area: Bounds = {
    minX: slot.x - halfX,
    maxX: slot.x + halfX,
    minZ: slot.z - halfZ,
    maxZ: slot.z + halfZ,
  };
  const rooftop = y > 0;
  const setting: PlantingSetting = rooftop ? 'roof-terrace' : 'plaza';
  const context: PlantingContext = { id: slot.id, band, setting, keepouts };
  switch (kind) {
    case 'tree-pit':
      return {
        plants: compact([
          keep(
            (() => {
              const species = chooseSpecies(band, 'street', slot.id, [
                'broadleaf',
                'conifer',
                'palm',
              ]);
              return species === null
                ? null
                : grow(slot.id, species, { x: slot.x, z: slot.z, y }, { container: 'pit' });
            })(),
            keepouts,
          ),
        ]),
        lawns: [],
      };
    case 'pot':
      return {
        plants: plantersAt(context, [{ x: slot.x, z: slot.z, y }], { container: 'pot' }),
        lawns: [],
      };
    case 'planter': {
      const big = slot.width * slot.depth >= 2;
      const soil = 0.62;
      if (!big) {
        return { plants: plantersAt(context, [{ x: slot.x, z: slot.z, y }], { soil }), lawns: [] };
      }
      /* One long planter: a feature plant in the middle, a tidy border of
         low planting either side of it along the planter's length. */
      const box = { x: slot.x, z: slot.z, width: halfX * 2, depth: halfZ * 2 };
      const alongX = halfX >= halfZ;
      const reach = (alongX ? halfX : halfZ) - 0.2;
      const feature = plantersAt(
        { ...context, id: `${slot.id}-a` },
        [{ x: slot.x, z: slot.z, y }],
        {
          soil,
        },
      ).map(({ container: _drawnByTheBox, ...record }) => ({ ...record, planterBox: box }));
      /* A full planter, not a few tufts: a tight row down the middle and,
         along both long edges, trailing plants leaning out over the rim. */
      const length = reach * 2;
      const across = alongX ? halfZ : halfX;
      const step = 0.42;
      const count = Math.max(2, Math.floor(length / step));
      const border: PlantRecord[] = [];
      for (const row of [-1, 0, 1] as const) {
        const offset = row * Math.max(0, across - 0.22);
        for (let k = 0; k < count; k += 1) {
          const t = -reach + (k + 0.5 + (row === 0 ? 0 : 0.5 * (row + 1))) * (length / count);
          if (t > reach) continue;
          const at = alongX
            ? { x: slot.x + t, z: slot.z + offset }
            : { x: slot.x + offset, z: slot.z + t };
          /* The middle row makes room for the feature plant. */
          if (row === 0 && Math.abs(t) < 0.4) continue;
          const id = `${slot.id}-u${row + 1}-${k}`;
          const species = chooseSpecies(band, rooftop ? 'balcony' : 'verge', id, [
            'grass',
            'flowers',
            'shrub',
          ]);
          if (species === null) continue;
          const plant = fitContainer({
            ...grow(id, species, { ...at, y }),
            soil,
            container: 'planter' as const,
          });
          const { container: _drawnByTheBox, ...record } = plant;
          border.push(
            row === 0
              ? record
              : {
                  ...record,
                  /* Trailing: tipped out over the rim, away from the middle. */
                  lean: 0.5,
                  leanToward: alongX
                    ? row === 1
                      ? 0
                      : Math.PI
                    : row === 1
                      ? Math.PI / 2
                      : -Math.PI / 2,
                },
          );
        }
      }
      return { plants: [...feature, ...border], lawns: [] };
    }
    case 'bed':
      return {
        plants: scatterIn({ ...context, setting: 'verge' }, area, {
          density: PLANTING_RULES.bedDensity,
          minGap: PLANTING_RULES.bedMinGap,
          forms: ['grass', 'flowers', 'shrub', 'tropical'],
          y,
        }),
        lawns: [],
      };
    case 'green-wall': {
      const cos = Math.cos(slot.rotationY ?? 0);
      const sin = Math.sin(slot.rotationY ?? 0);
      const half = slot.width / 2;
      return {
        plants: hedgeAlong(
          context,
          { x: slot.x - half * cos, z: slot.z + half * sin },
          { x: slot.x + half * cos, z: slot.z - half * sin },
          { species: 'ivy-wall' },
        ).map((record) => ({ ...record, y })),
        lawns: [],
      };
    }
    case 'roof-park': {
      /* A lawn in the middle, a planted border round it, trees in deep
         planters at the corners: the roof park of Lane 31's W-11. */
      const border = 1.2;
      const inner: Bounds = {
        minX: area.minX + border,
        maxX: area.maxX - border,
        minZ: area.minZ + border,
        maxZ: area.maxZ - border,
      };
      const lawns =
        inner.maxX > inner.minX && inner.maxZ > inner.minZ
          ? [lawn(`${slot.id}-lawn`, inner, y)]
          : [];
      const corners = [
        { x: area.minX + border / 2, z: area.minZ + border / 2, y },
        { x: area.maxX - border / 2, z: area.minZ + border / 2, y },
        { x: area.maxX - border / 2, z: area.maxZ - border / 2, y },
        { x: area.minX + border / 2, z: area.maxZ - border / 2, y },
      ];
      const plants: PlantRecord[] = [
        ...plantersAt({ ...context, id: `${slot.id}-tree` }, corners, { soil: 0.8 }),
      ];
      const edges: readonly [Point, Point][] = [
        [
          { x: area.minX + border, z: area.minZ + border / 2 },
          { x: area.maxX - border, z: area.minZ + border / 2 },
        ],
        [
          { x: area.minX + border, z: area.maxZ - border / 2 },
          { x: area.maxX - border, z: area.maxZ - border / 2 },
        ],
      ];
      edges.forEach(([from, to], i) => {
        plants.push(
          ...vergeAlong(
            {
              ...context,
              id: `${slot.id}-edge${i}`,
              keepouts: { roads: [], footprints: [], doors: [], openings: [] },
            },
            from,
            to,
            border * 0.8,
          )
            .map((record) =>
              fitContainer({ ...record, y, soil: 0.45, container: 'planter' as const }),
            )
            .map(({ container: _drawnByTheBox, ...record }, k) =>
              k === 0
                ? {
                    ...record,
                    planterBox: {
                      x: (from.x + to.x) / 2,
                      z: (from.z + to.z) / 2,
                      width: Math.abs(to.x - from.x) + border * 0.6,
                      depth: Math.max(Math.abs(to.z - from.z), border * 0.9),
                    },
                  }
                : record,
            ),
        );
      });
      return { plants, lawns };
    }
  }
}
