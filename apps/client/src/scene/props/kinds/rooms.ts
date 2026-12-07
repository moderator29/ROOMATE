/**
 * Bedroom and bathroom props.
 *
 * The bedrooms follow the isometric board 25: a wooden bed with a checked
 * quilt and a fat pillow, a tall panelled wardrobe, a small desk. The
 * bathroom follows the in-game board: white porcelain, a tiled shower with a
 * glass screen, a mirror over the basin.
 */

import { FLOOR, PALETTE, PROPS, containerFor, type InteriorObjectDef } from '@roomate/content';
import { box, cylinder, round, type Part, type PartExtra } from '../shapes.tsx';
import { carcass, NODE } from './kitchen.ts';

export function bed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const mattress = h * 0.55;
  return [
    // Frame and headboard.
    round(PALETTE.woodWarm, [0, mattress * 0.6, 0], [w, mattress * 0.7, d]),
    round(PALETTE.woodWarm, [0, h * 0.95, -d / 2 + 0.05], [w, h * 0.9, 0.1]),
    round(PALETTE.woodWarm, [0, h * 0.45, d / 2 - 0.05], [w, h * 0.5, 0.1]),
    // Mattress, quilt turned down, and a pillow.
    round(PROPS.linen, [0, mattress + 0.07, 0], [w - 0.1, 0.16, d - 0.14]),
    round(PROPS.linenBlue, [0, mattress + 0.18, d * 0.1], [w - 0.08, 0.1, d * 0.66]),
    ...[-w * 0.18, w * 0.18].map((x) =>
      box(PROPS.linenDeep, [x, mattress + 0.235, d * 0.1], [0.06, 0.012, d * 0.64]),
    ),
    round(PROPS.linen, [0, mattress + 0.2, -d / 2 + 0.28], [w - 0.24, 0.14, 0.34]),
    ...[-w / 2 + 0.09, w / 2 - 0.09].flatMap((x) => [
      box(PALETTE.woodWarm, [x, 0.08, -d / 2 + 0.09], [0.08, 0.16, 0.08]),
      box(PALETTE.woodWarm, [x, 0.08, d / 2 - 0.09], [0.08, 0.16, 0.08]),
    ]),
  ];
}

export function wardrobe(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  const cavity = containerFor(o.id)?.cavity;
  /*
   * Both panels and both handles swing as one leaf, hinged on the left edge.
   * It was a painted-on front: the verb said Open Wardrobe, the clip played,
   * and nothing on the wardrobe moved. `docs/FEEL.md` §2 — a door that does
   * not swing is a button with a picture of a door on it.
   */
  const swings: PartExtra =
    cavity === undefined ? {} : { node: NODE.wardrobeDoor, pivot: [-w / 2, 0, front] };
  return [
    ...(cavity === undefined
      ? [round(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d])]
      : carcass(o, PALETTE.woodWarm, cavity)),
    // A cornice, which is what makes a tall cupboard read as furniture.
    box(PROPS.woodPale, [0, h + 0.03, 0], [w + 0.06, 0.06, d + 0.06]),
    ...[-w * 0.24, w * 0.24].map((x) =>
      box(PROPS.woodPale, [x, h * 0.5, front + 0.008], [w * 0.44, h * 0.84, 0.015], swings),
    ),
    ...[-0.04, 0.04].map((x) =>
      cylinder(PROPS.steel, [x, h * 0.46, front + 0.03], [0.014, 0.014, 0.08], {
        turn: [Math.PI / 2, 0, 0],
        ...swings,
      }),
    ),
    ...[-w / 2 + 0.08, w / 2 - 0.08].flatMap((x) => [
      box(PALETTE.woodWarm, [x, 0.04, -d / 2 + 0.07], [0.08, 0.08, 0.08]),
      box(PALETTE.woodWarm, [x, 0.04, d / 2 - 0.07], [0.08, 0.08, 0.08]),
    ]),
  ];
}

export function desk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.woodPale, [0, h - 0.03, 0], [w, 0.06, d]),
    round(PALETTE.woodWarm, [-w / 2 + 0.16, (h - 0.06) / 2, 0], [0.3, h - 0.06, d - 0.06]),
    box(PROPS.woodPale, [-w / 2 + 0.16, h * 0.62, d / 2 + 0.008], [0.26, 0.14, 0.015]),
    ...[w / 2 - 0.06].flatMap((x) => [
      box(PALETTE.woodWarm, [x, (h - 0.06) / 2, -d / 2 + 0.06], [0.05, h - 0.06, 0.05]),
      box(PALETTE.woodWarm, [x, (h - 0.06) / 2, d / 2 - 0.06], [0.05, h - 0.06, 0.05]),
    ]),
  ];
}

export function toilet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.porcelain, [0, h * 0.22, d * 0.1], [w, h * 0.44, d * 0.72]),
    round(PROPS.porcelain, [0, h * 0.48, d * 0.1], [w * 0.96, 0.08, d * 0.68]),
    round(PROPS.porcelain, [0, h * 0.72, -d / 2 + 0.11], [w * 0.92, h * 0.56, 0.22]),
    box(PROPS.steel, [w * 0.26, h * 1.02, -d / 2 + 0.11], [0.07, 0.02, 0.05]),
  ];
}

export function basin(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    cylinder(PROPS.porcelain, [0, h * 0.4, 0], [w * 0.16, w * 0.24, h * 0.8]),
    round(PROPS.porcelain, [0, h - 0.06, 0], [w, 0.12, d]),
    box(PROPS.water, [0, h - 0.015, 0], [w * 0.64, 0.02, d * 0.58]),
    cylinder(PROPS.steel, [0, h + 0.1, -d * 0.3], [0.016, 0.018, 0.2]),
    box(PROPS.steel, [0, h + 0.19, -d * 0.18], [0.028, 0.028, 0.16]),
  ];
}

export function mirror(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PALETTE.woodWarm, [0, h / 2, 0], [w, h, d]),
    // Lit, not glowing: an unlit pane read as a switched-on screen at night.
    box(PROPS.glass, [0, h / 2, d / 2 + 0.006], [w - 0.07, h - 0.07, 0.01]),
  ];
}

export function shower(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  // The camera is fixed to the south-east, so the east panel is always the
  // face we see. At full height and plain white it read as a blank slab, so
  // it stops below the wall rail and carries its own tile joints.
  const wall = h * 0.92;
  /* Inset from the tray's own edge rather than flush with it: a tiled panel
     whose outer face shared a plane with the tray below it fought with it
     every time the camera moved. */
  const face = w / 2 - 0.045;
  const joints: Part[] = [];
  for (let y = 0.42; y < wall - 0.1; y += 0.42) {
    joints.push(box(FLOOR.tileJoint, [face + 0.042, y, 0], [0.004, FLOOR.jointWidth, d]));
  }
  for (let z = -d / 2 + 0.38; z < d / 2 - 0.05; z += 0.38) {
    joints.push(box(FLOOR.tileJoint, [face + 0.042, wall / 2, z], [0.004, wall, FLOOR.jointWidth]));
  }
  return [
    // Tray, tiled back walls, a glass screen on the open side.
    round(PROPS.porcelain, [0, 0.05, 0], [w, 0.1, d]),
    box(PROPS.tilePale, [face, wall / 2, 0], [0.08, wall, d - 0.012]),
    box(PROPS.tilePale, [0, wall / 2, -d / 2 + 0.04], [w - 0.012, wall, 0.08]),
    // A capping rail, so the panel ends on a line rather than in mid-air.
    box(PALETTE.trimWhite, [face, wall + 0.025, 0], [0.1, 0.05, d + 0.02]),
    box(PALETTE.trimWhite, [0, wall + 0.025, -d / 2 + 0.04], [w, 0.05, 0.1]),
    ...joints,
    box(PROPS.water, [-w / 2 + 0.05, wall * 0.46, 0.06], [0.03, wall * 0.84, d - 0.2], {
      surface: 'soft',
      opacity: 0.22,
    }),
    cylinder(PROPS.steel, [w * 0.22, wall - 0.16, 0], [0.012, 0.012, 0.3], { turn: [0, 0, 0.5] }),
    cylinder(PROPS.steel, [w * 0.05, wall - 0.28, 0], [0.07, 0.07, 0.03]),
    box(PROPS.linenBlue, [-w / 2 + 0.08, wall * 0.52, -d / 2 + 0.2], [0.04, 0.4, 0.22]),
  ];
}
