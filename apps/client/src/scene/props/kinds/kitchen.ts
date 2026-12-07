/**
 * Kitchen and utility props.
 *
 * Matching reference 04 and the in-game board: a rounded retro fridge as the
 * hero, a white counter run with a warm wood worktop, a cooker with real hob
 * rings and a lit oven window, and a front-loading washer in the nook.
 */

import { PALETTE, PROPS, containerFor, type CavityDef, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cone, cylinder, round, type Part } from '../shapes.tsx';

/**
 * The carcass of a container, with a real hollow in it.
 *
 * A fridge used to be one solid block with a lit rectangle painted on its
 * front, so the door swung away from a white wall and the founder's reply
 * was *"it's like it didn't open"*. Five slabs in place of the block — base,
 * top, two sides and a back — leave the bay the shelves and the groceries
 * stand in. It costs nothing: they share one colour, so they merge into the
 * mesh the single block was.
 *
 * The hollow is the one in `packages/content`'s container table, so the
 * geometry and the shelf that lays itself out inside it cannot drift apart.
 */
export function carcass(o: InteriorObjectDef, colour: string, def: CavityDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const side = w * def.inset;
  const back = d * def.inset;
  const floor = h * def.floor;
  const ceiling = h * def.ceiling;
  const bay = ceiling - floor;
  return [
    round(colour, [0, floor / 2, 0], [w, floor, d]),
    round(colour, [0, (ceiling + h) / 2, 0], [w, h - ceiling, d]),
    ...[-1, 1].map((edge) =>
      box(colour, [(edge * (w - side)) / 2, floor + bay / 2, 0], [side, bay, d]),
    ),
    box(colour, [0, floor + bay / 2, -(d - back) / 2], [w - side * 2, bay, back]),
  ];
}

/** Named child groups other systems animate. Kept in one place, documented. */
export const NODE = {
  /** The fridge door, hinged on its left edge. */
  fridgeDoor: 'door',
  /** The washing machine door, hinged on its left edge. */
  washerDoor: 'door',
  /** The wardrobe's front, both panels swinging as one leaf. */
  wardrobeDoor: 'door',
  /**
   * The front door's leaf, hinged on its far edge. It is the one door in the
   * flat a raccoon walks through, and it was the only one with no node at
   * all: the open-door clip played and the leaf stayed rigid.
   */
  frontDoor: 'door',
  /** The television's picture. */
  screen: 'screen',
  /** A lamp's shade and bulb. */
  lamp: 'light',
} as const;

export function fridge(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  const doorTop = h * 0.64;
  const cavity = containerFor(o.id)?.cavity;
  return [
    // Hollow where the table says there is one; a plain block otherwise, so
    // a second fridge that nothing can open is still a fridge.
    ...(cavity === undefined
      ? [round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d])]
      : carcass(o, PROPS.applianceWhite, cavity)),
    // A plinth, so the body does not look poured out of the floor.
    box(PROPS.charcoal, [0, 0.03, 0], [w * 0.86, 0.06, d * 0.86]),
    /* The seam between the two doors, a shade narrower than they are: at
       the same width its ends stood in the same two planes as theirs and
       the edge of the fridge flickered. */
    box(PROPS.applianceShade, [0, doorTop + 0.04, front + 0.002], [w * 0.94, 0.03, 0.01]),
    // Freezer door above the seam: static, the fresh-food door below opens.
    round(
      PROPS.applianceWhite,
      [0, h - (h - doorTop) / 2 - 0.04, front + 0.015],
      [w * 0.97, h - doorTop - 0.12, 0.05],
    ),
    box(PROPS.steel, [w * 0.33, h - 0.16, front + 0.05], [0.04, 0.2, 0.05]),
    // The fresh-food door, hinged at its left edge.
    round(
      PROPS.applianceWhite,
      [0, doorTop / 2 + 0.05, front + 0.015],
      [w * 0.97, doorTop - 0.1, 0.05],
      { node: NODE.fridgeDoor, pivot: [-w / 2, 0, front] },
    ),
    box(PROPS.steel, [w * 0.33, doorTop * 0.72, front + 0.05], [0.04, 0.3, 0.05], {
      node: NODE.fridgeDoor,
      pivot: [-w / 2, 0, front],
    }),
  ];
}

export function cooker(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const rings: Part[] = [
    [-w * 0.21, -d * 0.19],
    [w * 0.21, -d * 0.19],
    [-w * 0.21, d * 0.19],
    [w * 0.21, d * 0.19],
  ].map(([x, z]) => cylinder(PROPS.steel, [x ?? 0, h + 0.035, z ?? 0], [0.075, 0.075, 0.012]));
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    box(PROPS.charcoal, [0, h + 0.015, 0], [w * 0.94, 0.03, d * 0.9]),
    ...rings,
    // Oven window with a warm light behind it, and a bar handle over it.
    box(PROPS.charcoal, [0, h * 0.48, d / 2 + 0.012], [w * 0.78, 0.3, 0.02]),
    box(PROPS.glowWarm, [0, h * 0.48, d / 2 + 0.024], [w * 0.66, 0.2, 0.01], { surface: 'glow' }),
    box(PROPS.steel, [0, h * 0.78, d / 2 + 0.03], [w * 0.8, 0.035, 0.05]),
    ...[-w * 0.26, -w * 0.09, w * 0.09, w * 0.26].map((x) =>
      cylinder(PROPS.steel, [x, h * 0.9, d / 2 + 0.02], [0.022, 0.022, 0.03], {
        turn: [Math.PI / 2, 0, 0],
      }),
    ),
  ];
}

/**
 * Cupboard doors along a run, with a handle on each. `faceX` is the signed
 * X of the face they sit on, so a run against the east wall opens westwards.
 */
function doorFronts(depth: number, height: number, faceX: number, base: number): Part[] {
  const count = Math.max(1, Math.round(depth / 0.62));
  const pitch = depth / count;
  const out = Math.sign(faceX) * 0.02;
  const parts: Part[] = [];
  for (let i = 0; i < count; i += 1) {
    const z = -depth / 2 + pitch * (i + 0.5);
    parts.push(
      box(PROPS.applianceShade, [faceX, base + height / 2, z], [0.02, height - 0.08, pitch - 0.06]),
      box(PROPS.steel, [faceX + out, base + height - 0.12, z], [0.02, 0.025, pitch * 0.4]),
    );
  }
  return parts;
}

export function counter(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, (h - 0.05) / 2, 0], [w, h - 0.05, d]),
    // Worktop with a lip that overhangs the carcass, as in ref 04.
    box(PROPS.woodPale, [0, h - 0.025, 0], [w + 0.05, 0.05, d + 0.05]),
    box(PROPS.charcoal, [0, 0.04, 0], [w * 0.9, 0.08, d * 0.94]),
    ...doorFronts(d, h - 0.18, -(w / 2) - 0.005, 0.1),
  ];
}

export function sink(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, (h - 0.05) / 2, 0], [w, h - 0.05, d]),
    box(PROPS.woodPale, [0, h - 0.025, 0], [w + 0.05, 0.05, d + 0.05]),
    box(PROPS.steel, [0, h - 0.015, 0], [w * 0.62, 0.05, d * 0.58]),
    box(PROPS.water, [0, h - 0.005, 0], [w * 0.54, 0.02, d * 0.5], { surface: 'solid' }),
    cylinder(PROPS.steel, [0, h + 0.13, -d * 0.3], [0.018, 0.02, 0.26]),
    box(PROPS.steel, [0, h + 0.25, -d * 0.18], [0.03, 0.03, 0.2]),
  ];
}

export function cupboard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    ...doorFronts(d, h, -(w / 2) - 0.005, 0),
    // The shadow a wall unit throws on the splashback behind the worktop.
    box(PALETTE.shadow, [0, -0.005, 0], [w * 0.98, 0.01, d * 0.98], {
      surface: 'soft',
      opacity: 0.18,
    }),
  ];
}

export function kettle(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.applianceWhite, [0, h * 0.45, 0], [w * 0.42, w * 0.48, h * 0.9]),
    cylinder(PROPS.charcoal, [0, h * 0.93, 0], [w * 0.3, w * 0.4, h * 0.14]),
    cone(PROPS.applianceWhite, [w * 0.42, h * 0.72, 0], [w * 0.16, w * 0.4], {
      turn: [0, 0, -Math.PI / 2.6],
    }),
    box(PROPS.charcoal, [-w * 0.45, h * 0.6, 0], [0.025, h * 0.6, 0.05]),
  ];
}

export function washer(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    box(PROPS.applianceShade, [0, h - 0.07, front + 0.006], [w * 0.94, 0.12, 0.01]),
    ...[-w * 0.3, -w * 0.16].map((x) =>
      cylinder(PROPS.steel, [x, h - 0.07, front + 0.02], [0.018, 0.018, 0.02], {
        turn: [Math.PI / 2, 0, 0],
      }),
    ),
    box(PROPS.glowCool, [0, h * 0.42, front + 0.006], [w * 0.52, w * 0.52, 0.01], {
      surface: 'glow',
    }),
    // The door, hinged on its left edge, with a drum window in it.
    cylinder(PROPS.applianceShade, [0, h * 0.42, front + 0.02], [w * 0.33, w * 0.33, 0.04], {
      turn: [Math.PI / 2, 0, 0],
      node: NODE.washerDoor,
      pivot: [-w / 2, 0, front],
    }),
    cylinder(PROPS.charcoal, [0, h * 0.42, front + 0.042], [w * 0.24, w * 0.24, 0.01], {
      turn: [Math.PI / 2, 0, 0],
      node: NODE.washerDoor,
      pivot: [-w / 2, 0, front],
    }),
  ];
}

export function dryingRack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [];
  for (const side of [-1, 1]) {
    parts.push(
      box(PROPS.rail, [-w / 2 + 0.03, h / 2, (side * d) / 2], [0.025, h, 0.025], {
        turn: [0, 0, side * 0.08],
      }),
      box(PROPS.rail, [w / 2 - 0.03, h / 2, (side * d) / 2], [0.025, h, 0.025], {
        turn: [0, 0, -side * 0.08],
      }),
    );
  }
  for (let i = 0; i < 4; i += 1) {
    parts.push(
      box(
        PROPS.rail,
        [0, h - 0.06 - i * 0.14, -d / 2 + 0.06 + (i % 2) * 0.1],
        [w - 0.1, 0.018, 0.018],
      ),
    );
  }
  // A towel over the top rail: the thing that says somebody lives here.
  parts.push(box(PROPS.linenBlue, [w * 0.18, h - 0.22, -d / 2 + 0.06], [0.3, 0.34, 0.04]));
  return parts;
}

export function binBag(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.charcoal, [0, h * 0.42, 0], [w * 0.46, w * 0.34, h * 0.84]),
    ball(PROPS.charcoal, [0, h * 0.88, 0], w * 0.3),
    box(PROPS.charcoal, [0, h * 0.99, 0], [w * 0.12, 0.1, w * 0.12], { turn: [0, 0.6, 0.3] }),
  ];
}
