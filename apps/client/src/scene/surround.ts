/**
 * The building and the street around an interior, as parts.
 *
 * `docs/QUALITY-BAR.md`, rule four: no void, ever. Before this, a room was
 * a box on a grey card — the founder's "another planet". Now every interior
 * stands in the storeys of its own building, on a pavement, beside a road,
 * between the terrace next door and the block across the lane, and every
 * window looks out at one of them.
 *
 * The camera is fixed to the south-east and looks into the room over the
 * walls it cuts to a lip. So the world is built by one rule, the same one
 * the room's own walls follow: **behind the room it rises, in front of it
 * it stays on the ground.** A block in front of a room would stand between
 * the player and their raccoon; a block behind it is the city the room is
 * in. `inFront` is that rule, and the test holds every part to it.
 *
 * Everything is a box in the district's own palette, merged by the same
 * painter as the room, so the whole city around a room is a handful of
 * draw calls rather than one per window.
 */

import {
  FLOOR,
  MARKET_ROW,
  SURROUND,
  VIEW_LIFE,
  settingColours,
  windowViewFor,
  type InteriorSetting,
  type ViewPhase,
} from '@roomate/content';
import { box, cylinder, ball, type Part } from './props/shapes.tsx';
import { viewParts } from './outside/windowView.ts';
import { kerbLife, roofPlant } from './outside/streetLife.ts';

export interface PlanBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

const S = SURROUND;
const P = MARKET_ROW.palette;
/** Bark: the street trees' own brown, warmer than any wall. */
const PROPS_TRUNK = '#7a5a40';

/** Height of the ground outside, below the room's own floor at 0. */
export function groundLevel(setting: InteriorSetting): number {
  return setting.storey === 0 ? -S.step : -setting.storey * S.storeyHeight;
}

/**
 * Whether a point on the ground is between the camera and the room: south
 * of it and not well clear to the west, or east of it and not well clear to
 * the north. Nothing taller than the room's floor may stand there.
 */
export function inFront(bounds: PlanBounds, x: number, z: number): boolean {
  const margin = 1;
  return (
    (z > bounds.maxZ + margin && x > bounds.minX - margin) ||
    (x > bounds.maxX + margin && z > bounds.minZ - margin)
  );
}

/** The warm of a lit window across the road once it is dark. */
const TOWN_GLOW = '#ffd29a';

/** Which windows burn: a stable hash, so it is the same street every night. */
function lit(index: number, share: number): boolean {
  const h = Math.sin(index * 12.9898) * 43758.5453;
  return h - Math.floor(h) < share;
}

/** A small, stable number from an index: the same street every visit. */
function pick<T>(list: readonly T[], index: number): T {
  const found = list[((index % list.length) + list.length) % list.length];
  if (found === undefined) throw new Error('pick from an empty list');
  return found;
}

/**
 * One face of windows: rows by storey, columns along the face.
 *
 * `along` is the axis the face runs on; the panes stand `proud` of it on
 * the side `facing` points to.
 */
function panes(
  from: number,
  to: number,
  fixed: number,
  facing: 1 | -1,
  axis: 'x' | 'z',
  base: number,
  storeys: number,
  skipStorey = -1,
  litShare = 0,
): Part[] {
  const out: Part[] = [];
  const span = to - from;
  const columns = Math.max(1, Math.floor(span / S.pane.spacing));
  const gap = span / columns;
  for (let storey = 0; storey < storeys; storey += 1) {
    if (storey === skipStorey) continue;
    const y = base + storey * S.storeyHeight + S.pane.sill + S.pane.height / 2;
    for (let c = 0; c < columns; c += 1) {
      const along = from + gap * (c + 0.5);
      const out1 = fixed + facing * S.pane.proud;
      const at = axis === 'x' ? ([along, y, out1] as const) : ([out1, y, along] as const);
      const size =
        axis === 'x'
          ? ([S.pane.width, S.pane.height, 0.06] as const)
          : ([0.06, S.pane.height, S.pane.width] as const);
      const on = litShare > 0 && lit(Math.round(along * 7.3) + storey * 31 + facing, litShare);
      out.push(on ? box(TOWN_GLOW, at, size, { surface: 'glow' }) : box(P.glass, at, size));
      /* A sill under each pane, in the street's own trim. */
      const sillAt =
        axis === 'x'
          ? ([along, y - S.pane.height / 2 - 0.05, out1 + facing * 0.04] as const)
          : ([out1 + facing * 0.04, y - S.pane.height / 2 - 0.05, along] as const);
      const sillSize =
        axis === 'x'
          ? ([S.pane.width + 0.2, 0.08, 0.14] as const)
          : ([0.14, 0.08, S.pane.width + 0.2] as const);
      out.push(box(P.trim, sillAt, sillSize));
    }
  }
  return out;
}

/** A block of the city: walls, a parapet, and windows on the face asked for. */
function block(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  base: number,
  storeys: number,
  index: number,
  faces: readonly ('north' | 'south' | 'east' | 'west')[],
  litShare = 0,
): Part[] {
  const height = storeys * S.storeyHeight;
  const facade = pick(P.facades, index * 3 + 1);
  const roof = pick(P.roofs, index);
  const parts: Part[] = [
    box(facade, [(x0 + x1) / 2, base + height / 2, (z0 + z1) / 2], [x1 - x0, height, z1 - z0]),
    box(roof, [(x0 + x1) / 2, base + height + 0.2, (z0 + z1) / 2], [x1 - x0, 0.4, z1 - z0]),
  ];
  for (const face of faces) {
    if (face === 'south') parts.push(...panes(x0, x1, z1, 1, 'x', base, storeys, -1, litShare));
    if (face === 'north') parts.push(...panes(x0, x1, z0, -1, 'x', base, storeys, -1, litShare));
    if (face === 'east') parts.push(...panes(z0, z1, x1, 1, 'z', base, storeys, -1, litShare));
    if (face === 'west') parts.push(...panes(z0, z1, x0, -1, 'z', base, storeys, -1, litShare));
  }
  return parts;
}

/**
 * A row of blocks along X, between two Z lines, from `fromX` to `toX`.
 * Frontages and heights cycle through the tuning so no two neighbours match.
 */
function rowAlongX(
  fromX: number,
  toX: number,
  z0: number,
  z1: number,
  base: number,
  seed: number,
  face: 'north' | 'south',
  bounds: PlanBounds,
  litShare = 0,
  high = false,
): Part[] {
  const parts: Part[] = [];
  let x = fromX;
  let i = seed;
  while (x < toX) {
    const width = pick(S.frontage, i);
    const end = Math.min(toX, x + width);
    const mid = (x + end) / 2;
    if (!inFront(bounds, mid, z1) && !inFront(bounds, mid, z0)) {
      const storeys = pick(S.storeys, i);
      parts.push(...block(x, end - 0.15, z0, z1, base, storeys, i, [face], litShare));
      if (high)
        parts.push(...roofPlant((x + end) / 2, (z0 + z1) / 2, base + storeys * S.storeyHeight, i));
    }
    x = end;
    i += 1;
  }
  return parts;
}

/** A road along X between two kerb lines, with its centre dashes and kerbs. */
function roadAlongX(fromX: number, toX: number, z0: number, ground: number): Part[] {
  const z1 = z0 + S.road;
  /* Under a ground floor's own level: the floor runs on over the street for the low lens, and the kerb stood through it as a white stripe. */
  const kerb = ground > -1 ? Math.min(S.kerb, -ground - 0.03) : S.kerb;
  const parts: Part[] = [
    box(P.road, [(fromX + toX) / 2, ground + 0.01, (z0 + z1) / 2], [toX - fromX, 0.02, S.road]),
    box(P.trim, [(fromX + toX) / 2, ground + kerb / 2, z0], [toX - fromX, kerb, 0.22]),
    box(P.trim, [(fromX + toX) / 2, ground + kerb / 2, z1], [toX - fromX, kerb, 0.22]),
  ];
  for (let x = fromX; x < toX; x += S.dash.length + S.dash.gap) {
    parts.push(
      box(
        P.paint,
        [x + S.dash.length / 2, ground + 0.025, (z0 + z1) / 2],
        [S.dash.length, 0.01, S.dash.width],
      ),
    );
  }
  return parts;
}

/** A street tree: a trunk and a round crown. Only ever placed behind the room. */
function tree(x: number, z: number, ground: number, index: number): Part[] {
  return [
    cylinder(PROPS_TRUNK, [x, ground + S.tree.trunk / 2, z], [0.14, 0.16, S.tree.trunk]),
    ball(pick(P.foliage, index), [x, ground + S.tree.trunk + S.tree.crown * 0.6, z], S.tree.crown),
  ];
}

/**
 * Everything outside the room, in the room's own coordinates.
 *
 * Laid out from the building's face: the storeys below the room, then the
 * pavement and road on the street side, the back lane on the other, the
 * terrace continuing west, and a row of blocks behind.
 */
/** What the room looks out on, beyond what the setting says. */
export interface Outlook {
  /**
   * The far side of the road is a baked still of the real street
   * (`outside/ViewHorizon.tsx`): no houses are built there and the ground
   * stops at the far pavement, so the photograph is what the windows see.
   */
  readonly baked?: boolean;
  /** Sides with a window in them: no neighbour is built against a window. */
  readonly windows?: { readonly west: boolean; readonly east: boolean };
}

export function surroundParts(
  bounds: PlanBounds,
  setting: InteriorSetting,
  phase: ViewPhase = 'day',
  outlook: Outlook = {},
): Part[] {
  const ground = groundLevel(setting);
  const def = windowViewFor(setting.view);
  const glowing = phase === 'night' || phase === 'dusk';
  const litShare = glowing ? VIEW_LIFE.townLitAtNight : 0;
  /* High up, the view is roofs: their plant and tanks are what a tower sees. */
  const high = setting.storey >= VIEW_LIFE.highStorey;
  const colours = settingColours(setting);
  const parts: Part[] = [];
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const west = bounds.minX - S.shell;
  const east = bounds.maxX + S.shell;
  const north = bounds.minZ - S.shell;
  const south = bounds.maxZ + S.shell;
  const left = bounds.minX - S.rowReach;
  const right = bounds.maxX + S.rowReach;

  /* The street: on the side the door is, a pavement's width out. */
  const streetNorth = setting.street === 'north';
  const kerbZ = streetNorth ? north - S.pavement - S.road : south + S.pavement;
  const nearKerb = streetNorth ? kerbZ + S.road : north - S.lane * 0.25;
  const viewWidth = streetNorth ? S.road : S.lane * 0.75;
  const bakedBeyond = outlook.baked === true && def !== null;

  /*
   * The ground: pavement as far as the haze, under everything. Where the far
   * side of the road is a baked still, it stops at the far pavement instead:
   * seen from a window three storeys up, ground running on to the haze would
   * lie across the very houses the still is of.
   */
  const groundNorth = bakedBeyond ? nearKerb - viewWidth - S.farPavement : cz - S.groundSize / 2;
  const groundSouth = cz + S.groundSize / 2;
  parts.push(
    box(
      P.pavement,
      [cx, ground - 0.05, (groundNorth + groundSouth) / 2],
      [S.groundSize, 0.1, groundSouth - groundNorth],
      { surface: 'floor' },
    ),
  );

  /* The storeys under the room, down to the pavement, with their windows. */
  const below = -FLOOR.slab - ground;
  if (below > 0.05) {
    parts.push(
      box(colours.facade, [cx, ground + below / 2, cz], [east - west, below, south - north]),
      ...panes(west, east, south, 1, 'x', ground, setting.storey, -1, litShare),
      ...panes(north, south, east, 1, 'z', ground, setting.storey, -1, litShare),
      ...panes(west, east, north, -1, 'x', ground, setting.storey, -1, litShare),
      ...panes(north, south, west, -1, 'z', ground, setting.storey, -1, litShare),
    );
    /* A string course at every floor, the line a real block reads by. */
    for (let s = 1; s <= setting.storey; s += 1) {
      const y = ground + s * S.storeyHeight - FLOOR.slab - 0.06;
      parts.push(box(P.trim, [cx, y, cz], [east - west + 0.12, 0.12, south - north + 0.12]));
    }
  }

  /* A neighbour either side, unless a window looks that way. */
  const neighbours = [
    ...(outlook.windows?.west === true || setting.ownNeighbours === true
      ? []
      : terrace(left, west - 0.15, north, south, ground, streetNorth, bounds, 5, litShare)),
    ...(outlook.windows?.east === true || setting.ownNeighbours === true
      ? []
      : terrace(east + 0.15, right, north, south, ground, streetNorth, bounds, 9, litShare)),
  ];
  if (def !== null) {
    /*
     * A home with a window view looks out on it instead of the generic row:
     * across the road when the street is behind the room, across the back
     * lane when the street is in front of it.
     */
    if (!streetNorth) parts.push(...roadAlongX(left, right, kerbZ, ground));
    parts.push(
      ...viewParts(def, phase, bounds, ground, left, right, nearKerb, viewWidth, high, bakedBeyond),
      ...kerbLife(bounds, ground, left, right, nearKerb - viewWidth + 1.1, glowing, def.glow),
      ...neighbours,
    );
    return parts;
  }
  parts.push(...roadAlongX(left, right, kerbZ, ground));

  /* Behind the room: across the road, or across the back lane. */
  const backEdge = streetNorth ? kerbZ - S.farPavement : north - S.lane;
  parts.push(
    ...rowAlongX(
      left,
      right,
      backEdge - S.blockDepth,
      backEdge,
      ground,
      2,
      'south',
      bounds,
      litShare,
      high,
    ),
  );
  /* Parked cars and walkers on the far side, behind the room. */
  if (streetNorth) {
    parts.push(...kerbLife(bounds, ground, left, right, kerbZ + 1.1, glowing, TOWN_GLOW));
  }
  /* Trees on the pavement behind the room, never in front of it. */
  const treeZ = streetNorth ? kerbZ - 1.4 : backEdge + 1.6;
  let t = 0;
  for (let x = left + 4; setting.ownNeighbours !== true && x < right; x += S.tree.spacing) {
    if (!inFront(bounds, x, treeZ)) parts.push(...tree(x, treeZ, ground, t));
    t += 1;
  }

  /* The terrace either side of the building, on its own frontage line. */
  parts.push(...neighbours);

  return parts;
}

/** The blocks either side of this one, faced towards the street. */
function terrace(
  fromX: number,
  toX: number,
  north: number,
  south: number,
  ground: number,
  streetNorth: boolean,
  bounds: PlanBounds,
  seed: number,
  litShare = 0,
): Part[] {
  const parts: Part[] = [];
  let i = seed;
  /* Built outwards from the building, so the neighbour next door is whole. */
  const leftward = toX < bounds.minX;
  let edge = leftward ? toX : fromX;
  while (leftward ? edge > fromX : edge < toX) {
    const width = pick(S.frontage, i);
    const x0 = leftward ? edge - width : edge;
    const x1 = leftward ? edge : edge + width;
    const mid = (x0 + x1) / 2;
    if (!inFront(bounds, mid, south) && !inFront(bounds, mid, north)) {
      parts.push(
        ...block(
          x0,
          x1 - 0.12,
          north,
          south,
          ground,
          pick(S.storeys, i),
          i,
          [streetNorth ? 'north' : 'south', streetNorth ? 'south' : 'north'],
          litShare,
        ),
      );
    }
    edge = leftward ? x0 : x1;
    i += 1;
  }
  return parts;
}
