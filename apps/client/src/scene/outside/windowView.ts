/**
 * The near layer of a home's window view: the street and the houses across
 * it, as parts (`content/homes/windowViews.ts` says which view and why).
 *
 * It takes the place of the generic row across the road in `surround.ts`,
 * on the same rule: behind the room the world rises, in front of it it stays
 * on the ground. So the houses, hedges and trees stand only behind the room,
 * and the road and kerbs run the whole width.
 *
 * Every house has the same anatomy, dressed per view:
 * - a ground floor and a floor above, the upper one oversailing the street;
 * - framed glass, a roof slab or a tiled pitch;
 * - a lawn, a clipped hedge and a bed;
 * - a tree between each pair.
 * Once it is dark, some windows, the soffits, porches and lamps glow, and
 * the same windows stay lit every night: the street is not random.
 */

import type { ViewPhase, WindowViewDef } from '@roomate/content';
import { ball, box, cone, cylinder, round, type Part } from '../props/shapes.tsx';
import { inFront, type PlanBounds } from '../surround.ts';
import { roofPlant } from './streetLife.ts';

/** Night and dusk light the windows; day and golden hour leave them dark glass. */
const DARK_GLASS = '#2a3138';
const LAMP_POST = '#2b2d31';
/** A small stable hash: which windows burn, the same street every night. */
function lit(index: number, share: number): boolean {
  const h = Math.sin(index * 12.9898) * 43758.5453;
  return h - Math.floor(h) < share;
}

interface Frame {
  readonly ground: number;
  /** The kerb on the far side of the road, and the front of the gardens there. */
  readonly kerb: number;
  readonly bounds: PlanBounds;
  readonly glowing: boolean;
}

/** One pane in a black frame on a face that looks south, towards the room. */
function pane(
  view: WindowViewDef,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  on: boolean,
): Part[] {
  const f = view.house.frame;
  const t = 0.06;
  return [
    box(on ? view.glow : DARK_GLASS, [x, y, z], [width, height, 0.04], {
      surface: on ? 'glow' : 'glass',
    }),
    box(f, [x, y + height / 2, z + 0.02], [width + t * 2, t, 0.08]),
    box(f, [x, y - height / 2, z + 0.02], [width + t * 2, t, 0.08]),
    box(f, [x - width / 2, y, z + 0.02], [t, height, 0.08]),
    box(f, [x + width / 2, y, z + 0.02], [t, height, 0.08]),
  ];
}

/** One house: its two boxes, roof, glass and garden. `front` is its street face. */
function house(view: WindowViewDef, x: number, front: number, index: number, at: Frame): Part[] {
  const h = view.house;
  const g = at.ground;
  const parts: Part[] = [];
  const back = front - h.depth;
  const mid = (front + back) / 2;
  const glowing = at.glowing;

  /* The ground floor, set back under the oversail. */
  parts.push(
    box(
      h.lowerColour,
      [x, g + h.lower / 2, mid - h.oversail / 2],
      [h.width, h.lower, h.depth - h.oversail],
    ),
  );
  /* The floor above, reaching out over the garden. */
  const upperY = g + h.lower + h.upper / 2;
  const upperWidth = h.width * 0.78;
  const upperX = x + (index % 2 === 0 ? -1 : 1) * h.width * 0.11;
  parts.push(box(h.upperColour, [upperX, upperY, mid], [upperWidth, h.upper, h.depth]));
  /* The slab between them and the roof's edge. */
  parts.push(box(h.trim, [x, g + h.lower + 0.08, mid], [h.width + 0.2, 0.16, h.depth + 0.2]));
  if (h.hip !== undefined) {
    parts.push(...hipRoof(h.hip, upperX, g + h.lower + h.upper, mid, upperWidth, h.depth));
    if (h.chimney !== undefined && index % 2 === 0) {
      parts.push(
        box(
          h.chimney,
          [upperX + upperWidth * 0.28, g + h.lower + h.upper + 1.6, mid - 1],
          [0.6, 1.6, 0.6],
        ),
        box(
          h.trim,
          [upperX + upperWidth * 0.28, g + h.lower + h.upper + 2.42, mid - 1],
          [0.72, 0.1, 0.72],
        ),
      );
    }
  } else if (h.pitched === undefined) {
    parts.push(
      box(
        h.trim,
        [upperX, g + h.lower + h.upper + 0.1, mid],
        [upperWidth + 0.3, 0.2, h.depth + 0.3],
      ),
    );
  } else {
    /* A tiled pitch: a low ridge along the street. */
    parts.push(
      box(
        h.pitched,
        [upperX, g + h.lower + h.upper + 0.55, mid],
        [upperWidth + 0.5, 0.18, h.depth * 0.75],
        {
          turn: [0.32, 0, 0],
        },
      ),
      box(
        h.pitched,
        [upperX, g + h.lower + h.upper + 0.55, mid - h.depth * 0.32],
        [upperWidth + 0.5, 0.18, h.depth * 0.75],
        {
          turn: [-0.32, 0, 0],
        },
      ),
    );
  }
  if (h.soffit !== undefined) {
    /* The glowing underside of each slab edge, the villas' signature. */
    const soffit = glowing ? h.soffit : h.trim;
    const surface = glowing ? 'glow' : 'solid';
    parts.push(
      box(soffit, [x, g + h.lower - 0.02, front + 0.1], [h.width + 0.2, 0.04, 0.5], { surface }),
      box(
        soffit,
        [upperX, g + h.lower + h.upper - 0.02, front + 0.12],
        [upperWidth + 0.3, 0.04, 0.5],
        { surface },
      ),
    );
    /* A glass balustrade round the roof terrace. */
    parts.push(
      box('#9fb4c0', [upperX, g + h.lower + h.upper + 0.65, front - 0.1], [upperWidth, 0.9, 0.04], {
        surface: 'glass',
        opacity: 0.35,
      }),
    );
  }

  if (h.hip !== undefined) {
    parts.push(...duplexFace(view, x, upperX, upperWidth, front, index, at));
    return parts;
  }
  /* Glass: a wide pane up, a door and a pane down, on the street face. */
  const upperFront = front + 0.03;
  parts.push(
    ...pane(
      view,
      upperX - upperWidth * 0.18,
      upperY,
      upperFront,
      upperWidth * 0.42,
      h.upper * 0.62,
      glowing && lit(index * 7 + 1, view.litAtNight),
    ),
    ...pane(
      view,
      upperX + upperWidth * 0.3,
      upperY,
      upperFront,
      upperWidth * 0.18,
      h.upper * 0.62,
      glowing && lit(index * 7 + 2, view.litAtNight),
    ),
  );
  const lowerFront = front - h.oversail + 0.03;
  parts.push(
    ...pane(
      view,
      x - h.width * 0.22,
      g + h.lower * 0.5,
      lowerFront,
      h.width * 0.3,
      h.lower * 0.7,
      glowing && lit(index * 7 + 3, view.litAtNight),
    ),
    /* The front door, and its porch light. */
    box(h.frame, [x + h.width * 0.18, g + 1.05, lowerFront], [1.0, 2.1, 0.06]),
    box(
      glowing ? view.glow : h.trim,
      [x + h.width * 0.18 + 0.75, g + 2.2, lowerFront + 0.06],
      [0.12, 0.22, 0.08],
      {
        surface: glowing ? 'glow' : 'solid',
      },
    ),
  );

  /* A glass balcony on every other house, as the reference row has. */
  if (index % 2 === 1 && h.soffit === undefined) {
    parts.push(
      box(
        '#a9bcc6',
        [upperX + upperWidth * 0.3, g + h.lower + h.upper + 0.55, front - 0.4],
        [upperWidth * 0.36, 0.95, 0.04],
        {
          surface: 'glass',
          opacity: 0.35,
        },
      ),
    );
  }
  return parts;
}

/**
 * A hipped roof: a four-sided pyramid squashed onto the upper floor's
 * plan, with a dark fascia under its eaves. Real house tops instead of a
 * slab, which is what made the lane read as boxes.
 */
function hipRoof(
  colour: string,
  x: number,
  top: number,
  z: number,
  width: number,
  depth: number,
): Part[] {
  const eave = 0.45;
  const rise = 2.1;
  /* A four-sided cylinder turned 45 degrees spans its radius times root two. */
  const r = 1 / Math.SQRT2;
  return [
    {
      shape: { form: 'cylinder', top: 0.04, bottom: r, height: rise, sides: 4 },
      colour,
      at: [x, top + 0.12 + rise / 2, z],
      turn: [0, Math.PI / 4, 0],
      scale: [width + eave * 2, 1, depth + eave * 2],
    },
    box('#2b2d31', [x, top + 0.06, z], [width + eave * 2 - 0.05, 0.16, depth + eave * 2 - 0.05]),
  ];
}

/**
 * The street face of a lane house (view 1): three framed windows with
 * sills on the upper floor over cream cladding boards, a wide picture
 * window below, and a panelled front door under a canopy with its lamp.
 */
function duplexFace(
  view: WindowViewDef,
  x: number,
  upperX: number,
  upperWidth: number,
  front: number,
  index: number,
  at: Frame,
): Part[] {
  const h = view.house;
  const g = at.ground;
  const parts: Part[] = [];
  const upperFront = front + 0.03;
  const upperY = g + h.lower + h.upper / 2;
  if (h.boards !== undefined) {
    /* Four boards, not six: a twelfth-floor view sees every house on the row,
       and the phone budget (VIEW_LIFE) has no room for the extra two. */
    for (let b = 0; b < 4; b += 1) {
      const y = g + h.lower + 0.35 + b * ((h.upper - 0.5) / 3);
      parts.push(box(h.boards, [upperX, y, front + 0.012], [upperWidth, 0.035, 0.03]));
    }
  }
  for (let wdw = 0; wdw < 3; wdw += 1) {
    const wx = upperX + (wdw - 1) * upperWidth * 0.31;
    parts.push(
      ...pane(
        view,
        wx,
        upperY + 0.1,
        upperFront + 0.02,
        1.15,
        1.45,
        at.glowing && lit(index * 7 + wdw, view.litAtNight),
      ),
      /* The glazing bar down the middle, and the sill under it. */
      box(h.frame, [wx, upperY + 0.1, upperFront + 0.05], [0.05, 1.45, 0.04]),
      box('#cfc8bb', [wx, upperY - 0.68, upperFront + 0.08], [1.35, 0.07, 0.18]),
    );
  }
  const lowerFront = front - h.oversail + 0.03;
  const doorX = x + h.width * 0.22;
  parts.push(
    ...pane(
      view,
      x - h.width * 0.18,
      g + h.lower * 0.5,
      lowerFront,
      h.width * 0.36,
      h.lower * 0.62,
      at.glowing && lit(index * 7 + 3, view.litAtNight),
    ),
    box(
      h.frame,
      [x - h.width * 0.18, g + h.lower * 0.5, lowerFront + 0.03],
      [0.05, h.lower * 0.62, 0.04],
    ),
    /* The door: a panel in a frame, a step, a canopy and the porch lamp. */
    box('#2f4a44', [doorX, g + 1.08, lowerFront], [1.0, 2.16, 0.07]),
    box(h.frame, [doorX, g + 1.08, lowerFront - 0.01], [1.16, 2.28, 0.05]),
    box('#d9c27a', [doorX + 0.36, g + 1.05, lowerFront + 0.06], [0.05, 0.22, 0.05]),
    box('#bdb6aa', [doorX, g + 0.06, lowerFront + 0.35], [1.5, 0.12, 0.6]),
    box(h.trim, [doorX, g + 2.5, lowerFront + 0.45], [1.7, 0.1, 0.95]),
    box(
      at.glowing ? view.glow : '#d8d4cc',
      [doorX + 0.75, g + 2.1, lowerFront + 0.07],
      [0.14, 0.24, 0.1],
      {
        surface: at.glowing ? 'glow' : 'solid',
      },
    ),
  );
  return parts;
}

/** The garden in front of one house: lawn, path, hedge and bed. */
function garden(view: WindowViewDef, x: number, front: number, at: Frame): Part[] {
  const gd = view.garden;
  const g = at.ground;
  const w = view.house.width;
  const z0 = front;
  const z1 = at.kerb;
  const depth = z1 - z0;
  const parts: Part[] = [
    box(gd.lawn, [x, g + 0.03, (z0 + z1) / 2], [view.house.pitch, 0.06, depth], {
      surface: 'soft',
    }),
    /* The path from the pavement to the door. */
    box(view.street.pavement, [x + w * 0.18, g + 0.07, (z0 + z1) / 2], [1.3, 0.04, depth]),
  ];
  /* The hedge either side of the path, clipped square with soft corners. */
  const hedgeZ = z1 - 0.7;
  const left = view.house.pitch / 2 - 0.4;
  const pathLeft = x + w * 0.18 - 0.9;
  const pathRight = x + w * 0.18 + 0.9;
  const hedgeA = pathLeft - (x - left);
  const hedgeB = x + left - pathRight;
  if (hedgeA > 0.4) {
    parts.push(
      round(
        gd.hedge,
        [(x - left + pathLeft) / 2, g + gd.hedgeHeight / 2, hedgeZ],
        [hedgeA, gd.hedgeHeight, 0.8],
        { surface: 'leaf' },
      ),
    );
  }
  if (hedgeB > 0.4) {
    parts.push(
      round(
        gd.hedge,
        [(pathRight + x + left) / 2, g + gd.hedgeHeight / 2, hedgeZ],
        [hedgeB, gd.hedgeHeight, 0.8],
        { surface: 'leaf' },
      ),
    );
  }
  if (gd.bed !== undefined) {
    /* Purple flowers and pale grasses along the front of the hedge. */
    for (let i = 0; i < 4; i += 1) {
      const bx = x - left + 0.6 + i * ((left * 2 - 1.2) / 3);
      if (bx > pathLeft - 0.3 && bx < pathRight + 0.3) continue;
      parts.push(
        ball(gd.bed, [bx, g + 0.22, z1 - 0.15], 0.28, { surface: 'leaf' }),
        cone('#c9b98a', [bx + 0.3, g + 0.4, z1 - 0.2], [0.22, 0.8], { surface: 'leaf' }),
      );
    }
  }
  return parts;
}

/** A street tree: round crowned, or a palm on the boulevard. */
function streetTree(
  view: WindowViewDef,
  x: number,
  z: number,
  ground: number,
  index: number,
): Part[] {
  const t = view.trees;
  if (t.palm === true) {
    return [
      cylinder(t.trunk, [x, ground + 3.6, z], [0.13, 0.2, 7.2]),
      ball(t.crown, [x, ground + 7.4, z], 1.3, { surface: 'leaf', scale: [1.4, 0.55, 1.4] }),
    ];
  }
  const size = 1.6 + (index % 3) * 0.35;
  return [
    cylinder(t.trunk, [x, ground + 1.4, z], [0.12, 0.16, 2.8]),
    ball(t.crown, [x, ground + 2.8 + size * 0.7, z], size, { surface: 'leaf' }),
    ball(t.crown, [x + size * 0.45, ground + 2.5 + size * 0.5, z + 0.2], size * 0.7, {
      surface: 'leaf',
    }),
  ];
}

/** A street lamp on the pavement, lit once it is dark. */
function lamp(view: WindowViewDef, x: number, z: number, ground: number, glowing: boolean): Part[] {
  return [
    cylinder(LAMP_POST, [x, ground + 2.3, z], [0.05, 0.07, 4.6]),
    box(LAMP_POST, [x, ground + 4.6, z + 0.35], [0.12, 0.08, 0.8]),
    box(glowing ? view.glow : '#d8d4cc', [x, ground + 4.53, z + 0.7], [0.28, 0.06, 0.18], {
      surface: glowing ? 'glow' : 'solid',
    }),
  ];
}

/**
 * The view across the street, between `fromX` and `toX`.
 *
 * `roadZ` is the near kerb of the road, on the room's side; the road runs
 * north from it, and the view's houses stand beyond the far kerb.
 */
export function viewParts(
  view: WindowViewDef,
  phase: ViewPhase,
  bounds: PlanBounds,
  ground: number,
  fromX: number,
  toX: number,
  roadZ: number,
  roadWidth: number,
  high = false,
  /** The houses beyond the road are a baked still: build the road and its kerbs only. */
  bakedBeyond = false,
): Part[] {
  const glowing = phase === 'night' || phase === 'dusk';
  const s = view.street;
  const farKerb = roadZ - roadWidth;
  const pavement = 2.4;
  const gardenFront = farKerb - pavement;
  const houseFront = gardenFront - view.garden.depth;
  const at: Frame = { ground, kerb: gardenFront, bounds, glowing };
  const midX = (fromX + toX) / 2;
  const span = toX - fromX;
  const parts: Part[] = [
    box(s.road, [midX, ground + 0.01, roadZ - roadWidth / 2], [span, 0.02, roadWidth], {
      surface: 'floor',
    }),
    box(s.kerb, [midX, ground + 0.07, roadZ], [span, 0.14, 0.22]),
    box(s.kerb, [midX, ground + 0.07, farKerb], [span, 0.14, 0.22]),
    box(s.pavement, [midX, ground + 0.06, farKerb - pavement / 2], [span, 0.1, pavement], {
      surface: 'floor',
    }),
  ];
  if (s.median !== undefined) {
    parts.push(
      box(s.kerb, [midX, ground + 0.09, roadZ - roadWidth / 2], [span, 0.18, 1.6]),
      round(s.median, [midX, ground + 0.35, roadZ - roadWidth / 2], [span, 0.5, 1.3], {
        surface: 'leaf',
      }),
    );
  }

  if (bakedBeyond) return parts;

  let index = 0;
  for (let x = fromX + view.house.pitch / 2; x < toX; x += view.house.pitch) {
    if (!inFront(bounds, x, houseFront)) {
      parts.push(...house(view, x, houseFront, index, at), ...garden(view, x, houseFront, at));
      if (high) {
        const roof = ground + view.house.lower + view.house.upper + 0.2;
        parts.push(...roofPlant(x, houseFront - view.house.depth / 2, roof, index));
      }
    }
    index += 1;
  }
  let t = 0;
  for (let x = fromX + view.trees.spacing; x < toX; x += view.trees.spacing) {
    const z = farKerb - 0.9;
    if (!inFront(bounds, x, z)) {
      parts.push(...streetTree(view, x, z, ground, t));
      if (t % 2 === 0)
        parts.push(...lamp(view, x + view.trees.spacing / 2, z + 0.3, ground, glowing));
    }
    t += 1;
  }
  return parts;
}
