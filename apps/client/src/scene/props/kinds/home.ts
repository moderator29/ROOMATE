/**
 * Homes by character: the appliances and the furniture a lived-in home has.
 *
 * `docs/design/HOMES.md` §8 and §9. Built from the same chunky primitives as
 * every other prop, matte and flat-coloured. The moving parts of the
 * devices are named groups, so `DeviceAnimator` can turn a fan's blades,
 * open an AC's flap and light a screen without a new mesh:
 *
 * - `blades`: a fan's rotor, pivoted on its hub;
 * - `head`: a standing fan's head, pivoted on its neck, for the sweep;
 * - `flap`: the AC's air flap, hinged along its top edge;
 * - `light`: the AC's status light;
 * - `screen`: a television's picture.
 *
 * The fan and the AC hang in Flat 3B, so they are painted only from the
 * flat's own palette (`registry.test.ts` holds that). The rest are for the
 * new homes and use `HOME_PROPS` as well.
 *
 * Then the interior kit's home pieces: the textiles, the small things on a
 * surface and the architecture a duplex, a villa or a penthouse needs that a
 * flat does not.
 *
 * Every piece paints in `KIT_COLOURS`, which is the palette an interior's
 * material swap recolours (`../swap.ts`): the same curtain is linen in one
 * home and velvet in the next without a second builder.
 */

import { HOME_PROPS, KIT_COLOURS, PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, decal, disc, lightPool, round, type Part } from '../shapes.tsx';

export const DEVICE_NODE = {
  blades: 'blades',
  head: 'head',
  flap: 'flap',
  light: 'light',
  screen: 'screen',
} as const;

/** A whole number of blades round a hub, each one a flat paddle. */
function rotor(
  colour: string,
  hubColour: string,
  centre: readonly [number, number, number],
  radius: number,
  count: number,
  axis: 'y' | 'z',
): Part[] {
  const node = DEVICE_NODE.blades;
  const pivot = centre;
  const parts: Part[] = [
    axis === 'y'
      ? cylinder(hubColour, centre, [radius * 0.16, radius * 0.18, 0.08], { node, pivot })
      : ball(hubColour, centre, radius * 0.18, { node, pivot, scale: [1, 1, 0.7] }),
  ];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const reach = radius * 0.58;
    if (axis === 'y') {
      parts.push(
        box(
          colour,
          [centre[0] + Math.cos(a) * reach, centre[1], centre[2] + Math.sin(a) * reach],
          [radius * 0.8, 0.018, radius * 0.22],
          { node, pivot, turn: [0.12, -a, 0] },
        ),
      );
    } else {
      parts.push(
        ball(
          colour,
          [
            centre[0] + Math.cos(a) * reach * 0.82,
            centre[1] + Math.sin(a) * reach * 0.82,
            centre[2],
          ],
          radius * 0.42,
          { node, pivot, scale: [1, 0.5, 0.12], turn: [0, 0, a] },
        ),
      );
    }
  }
  return parts;
}

/**
 * A ceiling fan: a rod down from the ceiling, a motor housing, and four
 * wooden blades. Hung at `elevation`; the rod runs up to a 2.6 m ceiling.
 */
export function ceilingFan(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const radius = w / 2;
  const hubY = h * 0.25;
  const rod = 2.6 - (o.elevation ?? 2.2) - hubY;
  return [
    cylinder(PROPS.applianceWhite, [0, hubY + rod / 2, 0], [0.018, 0.018, Math.max(0.05, rod)]),
    cylinder(PROPS.applianceWhite, [0, hubY + rod - 0.02, 0], [0.07, 0.05, 0.05]),
    cylinder(PROPS.applianceShade, [0, hubY + 0.06, 0], [0.11, 0.13, 0.12]),
    ...rotor(PALETTE.woodWarm, PROPS.applianceWhite, [0, hubY, 0], radius, 4, 'y'),
    // The light under the hub.
    ball(PROPS.lampShade, [0, hubY - 0.07, 0], 0.075, { scale: [1, 0.7, 1] }),
  ];
}

/**
 * A standing fan: a round base, a pole, and a head with a guard and three
 * blades that sweeps on its neck.
 */
export function standingFan(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w * 0.44;
  const neck: [number, number, number] = [0, h - r * 1.1, 0];
  const centre: [number, number, number] = [0, h - r, 0.05];
  const head = DEVICE_NODE.head;
  return [
    cylinder(HOME_PROPS.acBody, [0, 0.03, 0], [w * 0.36, w * 0.4, 0.06]),
    cylinder(PROPS.steel, [0, (h - r * 1.2) / 2, 0], [0.018, 0.022, h - r * 1.2]),
    box(PROPS.charcoal, [0, neck[1], -0.04], [0.1, 0.1, 0.14], { node: head, pivot: neck }),
    cylinder(HOME_PROPS.acBody, centre, [r, r, 0.025], {
      node: head,
      pivot: neck,
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(PROPS.glass, [centre[0], centre[1], centre[2] + 0.04], [r * 0.95, r * 0.95, 0.01], {
      node: head,
      pivot: neck,
      turn: [Math.PI / 2, 0, 0],
      opacity: 0.35,
    }),
    box(PROPS.steel, [centre[0], centre[1], centre[2] + 0.05], [r * 2, 0.012, 0.01], {
      node: head,
      pivot: neck,
    }),
    box(PROPS.steel, [centre[0], centre[1], centre[2] + 0.05], [0.012, r * 2, 0.01], {
      node: head,
      pivot: neck,
    }),
    // The rotor turns inside the head; its own pivot is the hub.
    ...rotor(
      HOME_PROPS.fanBlade,
      PROPS.charcoal,
      [centre[0], centre[1], centre[2] + 0.025],
      r,
      3,
      'z',
    ),
  ];
}

/**
 * A split AC unit: the long rounded body on the wall, a grille on top, the
 * flap that drops open underneath when it runs, a small display and a light.
 */
export function acSplit(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const flapY = h * 0.18;
  const front = d / 2;
  return [
    round(PROPS.applianceWhite, [0, h / 2, 0], [w, h, d]),
    box(PROPS.applianceShade, [0, h - 0.012, 0], [w * 0.92, 0.012, d * 0.8]),
    box(PROPS.applianceShade, [0, h * 0.62, front + 0.003], [w * 0.94, 0.008, 0.006]),
    box(PROPS.applianceShade, [0, flapY, front - 0.02], [w * 0.86, 0.05, 0.03], {
      node: DEVICE_NODE.flap,
      pivot: [0, flapY + 0.025, front - 0.02],
    }),
    box(PROPS.screen, [w * 0.34, h * 0.48, front + 0.004], [0.09, 0.04, 0.006]),
    box(PROPS.glowCool, [w * 0.42, h * 0.48, front + 0.006], [0.02, 0.02, 0.006], {
      surface: 'glow',
      node: DEVICE_NODE.light,
      pivot: [w * 0.42, h * 0.48, front],
    }),
  ];
}

/** The AC's outdoor half: a box on a bracket with a round fan grille. */
export function acOutdoor(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PROPS.steel, [0, 0.02, 0], [w * 0.9, 0.04, d]),
    round(HOME_PROPS.acBody, [0, h / 2 + 0.04, 0], [w, h - 0.04, d]),
    cylinder(
      HOME_PROPS.acVent,
      [-w * 0.15, h / 2 + 0.04, d / 2 + 0.005],
      [h * 0.36, h * 0.36, 0.01],
      {
        turn: [Math.PI / 2, 0, 0],
      },
    ),
    ...rotor(
      PROPS.charcoal,
      PROPS.charcoal,
      [-w * 0.15, h / 2 + 0.04, d / 2 + 0.012],
      h * 0.34,
      3,
      'z',
    ),
  ];
}

/** A flat television on the wall: a thin panel and its picture. */
export function tvWall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const bezel = 0.03;
  return [
    round(PROPS.screen, [0, h / 2, 0], [w, h, d]),
    box(PROPS.glowCool, [0, h / 2, d / 2 + 0.006], [w - bezel * 2, h - bezel * 2, 0.008], {
      surface: 'glow',
      node: DEVICE_NODE.screen,
      pivot: [0, h / 2, d / 2],
    }),
  ];
}

/** A desktop computer: a monitor on a foot, a keyboard, and a tower beside it. */
export function desktopComputer(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const screenH = h * 0.62;
  return [
    box(PROPS.charcoal, [0, 0.01, -d * 0.2], [0.2, 0.02, 0.16]),
    box(PROPS.charcoal, [0, h * 0.2, -d * 0.24], [0.04, h * 0.36, 0.03]),
    round(PROPS.screen, [0, h - screenH / 2, -d * 0.2], [w * 0.7, screenH, 0.04]),
    box(PROPS.glowCool, [0, h - screenH / 2, -d * 0.2 + 0.024], [w * 0.64, screenH * 0.86, 0.006], {
      surface: 'glow',
    }),
    box(PROPS.applianceShade, [0, 0.012, d * 0.28], [w * 0.5, 0.024, 0.14]),
    box(PROPS.charcoal, [w * 0.42, h * 0.32, -d * 0.1], [0.16, h * 0.64, d * 0.5]),
  ];
}

/** An office chair: five-star base, gas lift, seat and a mesh back. */
export function officeChair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = 0.46;
  const parts: Part[] = [
    cylinder(PROPS.steel, [0, seat / 2, 0], [0.025, 0.03, seat - 0.06]),
    round(HOME_PROPS.chairMesh, [0, seat, 0.02], [w * 0.9, 0.07, d * 0.82]),
    round(
      HOME_PROPS.chairMesh,
      [0, seat + (h - seat) / 2 + 0.04, -d / 2 + 0.06],
      [w * 0.84, h - seat - 0.06, 0.05],
    ),
  ];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(
      box(
        PROPS.charcoal,
        [Math.cos(a) * w * 0.22, 0.06, Math.sin(a) * w * 0.22],
        [w * 0.44, 0.03, 0.04],
        {
          turn: [0, -a, 0],
        },
      ),
      ball(PROPS.charcoal, [Math.cos(a) * w * 0.44, 0.03, Math.sin(a) * w * 0.44], 0.03),
    );
  }
  return parts;
}

/** A dressing table: a low desk with drawers and a round mirror on a stand. */
export function dressingTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const top = 0.74;
  return [
    round(HOME_PROPS.dressingWood, [0, top - 0.03, 0], [w, 0.06, d]),
    box(HOME_PROPS.dressingWood, [-w * 0.32, (top - 0.06) / 2, 0], [w * 0.3, top - 0.06, d * 0.9]),
    box(HOME_PROPS.dressingWood, [w * 0.38, (top - 0.06) / 2, 0], [0.05, top - 0.06, d * 0.9]),
    box(PALETTE.woodWarm, [-w * 0.32, top * 0.6, d / 2], [0.12, 0.02, 0.02]),
    cylinder(HOME_PROPS.dressingWood, [0, top + 0.4, -d * 0.3], [0.3, 0.3, 0.03], {
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(PROPS.glass, [0, top + 0.4, -d * 0.3 + 0.018], [0.26, 0.26, 0.01], {
      turn: [Math.PI / 2, 0, 0],
    }),
    ball(PROPS.bookA, [w * 0.25, top + 0.04, d * 0.1], 0.035),
    cylinder(PROPS.applianceWhite, [w * 0.33, top + 0.06, -d * 0.05], [0.025, 0.025, 0.1]),
  ];
}

/** A ring light on a tripod: three legs, a pole, and a glowing ring. */
export function ringLight(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const ringR = w * 0.42;
  const parts: Part[] = [
    cylinder(PROPS.charcoal, [0, (h - ringR) / 2, 0], [0.014, 0.016, h - ringR]),
  ];
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    parts.push(
      cylinder(PROPS.charcoal, [Math.cos(a) * 0.16, 0.2, Math.sin(a) * 0.16], [0.01, 0.01, 0.45], {
        turn: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6],
      }),
    );
  }
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    parts.push(
      box(
        HOME_PROPS.ringGlow,
        [Math.cos(a) * ringR, h - ringR + Math.sin(a) * ringR, 0],
        [ringR * 0.42, 0.04, 0.04],
        {
          surface: 'glow',
          turn: [0, 0, a + Math.PI / 2],
        },
      ),
    );
  }
  parts.push(box(PROPS.screen, [0, h - ringR, 0.02], [0.08, 0.15, 0.01]));
  return parts;
}

/** A soundbar: a long rounded bar with a fabric front. */
export function soundbar(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.charcoal, [0, h / 2, 0], [w, h, d]),
    box(PROPS.screen, [0, h / 2, d / 2 + 0.003], [w * 0.96, h * 0.7, 0.004]),
  ];
}

/** A shoe rack: two slatted shelves with shoes on them. */
export function shoeRack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(PALETTE.woodWarm, [-w / 2 + 0.02, h / 2, 0], [0.03, h, d]),
    box(PALETTE.woodWarm, [w / 2 - 0.02, h / 2, 0], [0.03, h, d]),
    box(PROPS.woodPale, [0, h * 0.2, 0], [w, 0.025, d]),
    box(PROPS.woodPale, [0, h * 0.72, 0], [w, 0.025, d]),
  ];
  const colours = [PROPS.cushion, PROPS.linenBlue, PROPS.charcoal, PROPS.linen];
  for (let i = 0; i < 4; i += 1) {
    const x = -w / 2 + w * (0.18 + i * 0.22);
    const y = i % 2 === 0 ? h * 0.2 : h * 0.72;
    parts.push(round(colours[i] ?? PROPS.linen, [x, y + 0.04, 0], [0.11, 0.07, d * 0.8]));
  }
  return parts;
}

/**
 * A pool: a stone coping round water, sunk to the floor. The water is two
 * flat sheets, the deeper one darker, so it reads as depth from above.
 */
export function pool(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const lip = 0.22;
  return [
    box(HOME_PROPS.poolEdge, [0, 0.03, -d / 2 + lip / 2], [w, 0.06, lip]),
    box(HOME_PROPS.poolEdge, [0, 0.03, d / 2 - lip / 2], [w, 0.06, lip]),
    box(HOME_PROPS.poolEdge, [-w / 2 + lip / 2, 0.03, 0], [lip, 0.06, d - lip * 2]),
    box(HOME_PROPS.poolEdge, [w / 2 - lip / 2, 0.03, 0], [lip, 0.06, d - lip * 2]),
    decal(HOME_PROPS.poolDeep, [0, 0.012, 0], [w - lip * 2, d - lip * 2], { surface: 'floor' }),
    decal(HOME_PROPS.poolWater, [-w * 0.08, 0.016, -d * 0.06], [w * 0.62, d * 0.5], {
      surface: 'soft',
      opacity: 0.55,
    }),
    // The ladder at the near end.
    box(PROPS.steel, [w / 2 - lip - 0.2, 0.3, d / 2 - lip - 0.02], [0.02, 0.5, 0.02]),
    box(PROPS.steel, [w / 2 - lip - 0.5, 0.3, d / 2 - lip - 0.02], [0.02, 0.5, 0.02]),
  ];
}

/** A lounger: a slatted frame with a raised back and a cushion. Head at -Z. */
export function lounger(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const seat = 0.32;
  return [
    box(HOME_PROPS.loungerFrame, [0, seat - 0.04, d * 0.12], [w, 0.05, d * 0.74]),
    round(HOME_PROPS.lounger, [0, seat, d * 0.12], [w * 0.92, 0.06, d * 0.7]),
    round(HOME_PROPS.lounger, [0, seat + 0.2, -d * 0.36], [w * 0.92, 0.06, d * 0.3], {
      turn: [-0.8, 0, 0],
    }),
    ...[
      [-w / 2 + 0.05, -d / 2 + 0.1],
      [w / 2 - 0.05, -d / 2 + 0.1],
      [-w / 2 + 0.05, d / 2 - 0.05],
      [w / 2 - 0.05, d / 2 - 0.05],
    ].map(([x, z]) =>
      box(HOME_PROPS.loungerFrame, [x ?? 0, (seat - 0.06) / 2, z ?? 0], [0.04, seat - 0.06, 0.04]),
    ),
  ];
}

/** A parasol: a weighted base, a pole and an eight-sided canopy. */
export function parasol(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  const parts: Part[] = [
    cylinder(PROPS.charcoal, [0, 0.04, 0], [0.18, 0.2, 0.08]),
    cylinder(PROPS.woodPale, [0, h / 2, 0], [0.022, 0.022, h]),
  ];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    parts.push(
      box(
        i % 2 === 0 ? HOME_PROPS.parasol : HOME_PROPS.parasolStripe,
        [Math.cos(a) * r * 0.48, h - 0.16, Math.sin(a) * r * 0.48],
        [r * 0.98, 0.02, r * 0.42],
        { turn: [0, -a, 0.3], surface: 'leaf' },
      ),
    );
  }
  parts.push(ball(PROPS.woodPale, [0, h + 0.02, 0], 0.04));
  return parts;
}

/** An outdoor shower: a post, a rose on an arm, a slatted floor. */
export function outdoorShower(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PALETTE.woodWarm, [0, 0.03, 0], [w, 0.05, d]),
    box(PROPS.steel, [0, h / 2, -d / 2 + 0.05], [0.05, h, 0.05]),
    box(PROPS.steel, [0, h - 0.04, -d / 2 + 0.2], [0.04, 0.04, 0.32]),
    cylinder(PROPS.steel, [0, h - 0.08, -d / 2 + 0.36], [0.09, 0.06, 0.04]),
    box(PROPS.steel, [0.05, h * 0.45, -d / 2 + 0.08], [0.06, 0.03, 0.03]),
  ];
}

/**
 * A parked car, ours and badge-free: a rounded body, a glasshouse, four
 * wheels. Long axis along Z. Lane 1's vehicle models replace it in a garage
 * once they land; until then this is the car in the garage.
 */
export function parkedCar(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const paint = HOME_PROPS.carPaint[0];
  const wheelR = 0.33;
  const parts: Part[] = [
    round(paint, [0, wheelR + (h * 0.42) / 2, 0], [w, h * 0.42, d]),
    round(paint, [0, h * 0.72, -d * 0.04], [w * 0.86, h * 0.36, d * 0.52]),
    box(HOME_PROPS.carGlass, [0, h * 0.74, -d * 0.04], [w * 0.88, h * 0.26, d * 0.48]),
    box(PROPS.glowWarm, [-w * 0.32, wheelR + h * 0.28, d / 2 + 0.005], [0.2, 0.08, 0.01]),
    box(PROPS.glowWarm, [w * 0.32, wheelR + h * 0.28, d / 2 + 0.005], [0.2, 0.08, 0.01]),
    box(PROPS.cushion, [-w * 0.34, wheelR + h * 0.28, -d / 2 - 0.005], [0.18, 0.07, 0.01]),
    box(PROPS.cushion, [w * 0.34, wheelR + h * 0.28, -d / 2 - 0.005], [0.18, 0.07, 0.01]),
  ];
  for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) {
    for (const z of [-d * 0.32, d * 0.32]) {
      parts.push(
        cylinder(HOME_PROPS.tyre, [x, wheelR, z], [wheelR, wheelR, 0.2], {
          turn: [0, 0, Math.PI / 2],
        }),
        cylinder(PROPS.steel, [x + Math.sign(x) * 0.1, wheelR, z], [0.16, 0.16, 0.02], {
          turn: [0, 0, Math.PI / 2],
        }),
      );
    }
  }
  return parts;
}

/** A roller garage door: a frame and horizontal ribs. Hung on the wall it closes. */
export function garageDoor(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [box(HOME_PROPS.garageDoor, [0, h / 2, 0], [w, h, d])];
  for (let y = 0.25; y < h; y += 0.3) {
    parts.push(box(HOME_PROPS.garageRib, [0, y, d / 2 + 0.004], [w * 0.98, 0.03, 0.008]));
  }
  return parts;
}

/** A weights bench with a bar on its rack and two plates on the floor. */
export function weightsBench(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    round(HOME_PROPS.benchPad, [0, 0.44, 0.05], [w * 0.5, 0.08, d * 0.8]),
    box(HOME_PROPS.bench, [0, 0.2, 0.05], [0.06, 0.4, d * 0.7]),
    box(HOME_PROPS.bench, [-w * 0.36, 0.5, -d / 2 + 0.08], [0.05, 1, 0.05]),
    box(HOME_PROPS.bench, [w * 0.36, 0.5, -d / 2 + 0.08], [0.05, 1, 0.05]),
    cylinder(PROPS.steel, [0, 0.95, -d / 2 + 0.08], [0.015, 0.015, w], {
      turn: [0, 0, Math.PI / 2],
    }),
    cylinder(HOME_PROPS.weight, [-w / 2 + 0.04, 0.95, -d / 2 + 0.08], [0.16, 0.16, 0.05], {
      turn: [0, 0, Math.PI / 2],
    }),
    cylinder(HOME_PROPS.weight, [w / 2 - 0.04, 0.95, -d / 2 + 0.08], [0.16, 0.16, 0.05], {
      turn: [0, 0, Math.PI / 2],
    }),
    cylinder(HOME_PROPS.weight, [w * 0.2, 0.025, d / 2 - 0.12], [0.13, 0.13, 0.05]),
  ];
}

/** An easel with a canvas on it, half painted. */
export function easel(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [
    box(PROPS.woodPale, [-w * 0.3, h / 2, 0], [0.04, h, 0.04], { turn: [0, 0, -0.12] }),
    box(PROPS.woodPale, [w * 0.3, h / 2, 0], [0.04, h, 0.04], { turn: [0, 0, 0.12] }),
    box(PROPS.woodPale, [0, h * 0.45, -0.2], [0.04, h * 0.9, 0.04], { turn: [-0.25, 0, 0] }),
    box(PROPS.woodPale, [0, h * 0.42, 0.04], [w * 0.8, 0.04, 0.08]),
    box(HOME_PROPS.easelCanvas, [0, h * 0.66, 0.05], [w * 0.74, h * 0.44, 0.03]),
  ];
  HOME_PROPS.paintDab.forEach((colour, i) => {
    parts.push(
      box(
        colour,
        [-w * 0.2 + i * w * 0.14, h * 0.6 + (i % 2) * 0.12, 0.068],
        [w * 0.16, 0.1, 0.004],
      ),
    );
  });
  return parts;
}

/** A guitar on a stand, leaning back. */
export function guitar(o: InteriorObjectDef): Part[] {
  const { height: h } = o;
  const lean = -0.2;
  return [
    box(PROPS.charcoal, [0, 0.12, 0.05], [0.3, 0.03, 0.2]),
    ball(HOME_PROPS.guitarBody, [0, h * 0.22, 0], h * 0.17, {
      scale: [1, 1, 0.3],
      turn: [lean, 0, 0],
    }),
    ball(HOME_PROPS.guitarBody, [0, h * 0.42, -0.04], h * 0.12, {
      scale: [1, 1, 0.3],
      turn: [lean, 0, 0],
    }),
    disc(PROPS.charcoal, [0, h * 0.32, 0.02], h * 0.04, { turn: [Math.PI / 2 + lean, 0, 0] }),
    box(HOME_PROPS.guitarNeck, [0, h * 0.72, -0.1], [0.05, h * 0.46, 0.03], { turn: [lean, 0, 0] }),
    box(HOME_PROPS.guitarNeck, [0, h - 0.06, -0.15], [0.08, 0.12, 0.03], { turn: [lean, 0, 0] }),
  ];
}

/** A kitchen island: a dark base and a pale overhanging top. */
export function kitchenIsland(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(HOME_PROPS.islandBody, [0, (h - 0.05) / 2, -0.06], [w - 0.1, h - 0.05, d - 0.25]),
    round(HOME_PROPS.islandTop, [0, h - 0.025, 0], [w, 0.05, d]),
    box(HOME_PROPS.islandTop, [w * 0.25, (h - 0.05) / 2, -d / 2 + 0.05], [w * 0.3, h - 0.1, 0.01]),
    ball(PROPS.leaf, [-w * 0.3, h + 0.06, 0], 0.06),
    cylinder(PROPS.woodPale, [w * 0.2, h + 0.02, 0.05], [0.14, 0.14, 0.03]),
  ];
}

const C = KIT_COLOURS;

/** How far apart a curtain's folds hang. */
const FOLD = 0.11;
/** How much of a window each drawn-back curtain covers. */
const STACK = 0.24;

/**
 * Window curtains on a ceiling track, drawn back to either side. `width` is
 * the track's length, `height` the drop from the track to just off the
 * floor, `depth` how far the track stands off the wall.
 */
export function curtains(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const stack = Math.min(STACK * w + 0.12, w / 2);
  const folds = Math.max(3, Math.round(stack / FOLD));
  const parts: Part[] = [
    box(C.metal, [0, h + 0.015, 0], [w + 0.08, 0.03, Math.max(0.04, d * 0.4)]),
  ];
  for (const side of [-1, 1]) {
    const inner = side * (w / 2 - stack);
    for (let i = 0; i < folds; i += 1) {
      const x = inner + side * (i + 0.5) * (stack / folds);
      // Alternate folds stand forward and back, which is what a gathered
      // curtain looks like from the room.
      const z = i % 2 === 0 ? 0.015 : -0.015;
      parts.push(cylinder(C.curtain, [x, h / 2, z], [FOLD * 0.42, FOLD * 0.5, h]));
    }
  }
  return parts;
}

/**
 * A cable lying where it was left: three short runs with two kinks and a
 * plug at the end. `width` is how far it reaches end to end.
 */
export function cable(o: InteriorObjectDef): Part[] {
  const w = o.width;
  const t = 0.008;
  const third = w / 3;
  return [
    box(C.cable, [-third, t / 2, 0], [third, t, t]),
    box(C.cable, [0, t / 2, 0.03], [third * 1.03, t, t], { turn: [0, 0.32, 0] }),
    box(C.cable, [third, t / 2, 0.01], [third, t, t], { turn: [0, -0.2, 0] }),
    box(C.cable, [w / 2, 0.012, 0.01], [0.04, 0.024, 0.022]),
  ];
}

/** A phone charger: the plug's body, its lead coiled once, the phone on it. */
export function charger(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    round(C.appliance, [-w * 0.32, 0.018, -d * 0.25], [0.045, 0.036, 0.045]),
    cylinder(C.cable, [0, 0.003, 0], [w * 0.22, w * 0.22, 0.006]),
    cylinder(C.appliance, [0, 0.0035, 0], [w * 0.2, w * 0.2, 0.007]),
    round(C.cable, [w * 0.22, 0.006, d * 0.1], [0.075, 0.009, 0.15]),
  ];
}

/**
 * A towel. Up off the floor it hangs over a rail, both halves showing;
 * on a surface it is folded in a stack of `height`.
 */
export function towel(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  if ((o.elevation ?? 0) > 0.4) {
    return [
      round(C.towel, [0, -h / 2, d * 0.22], [w, h, 0.02]),
      round(C.towel, [0, -h * 0.38, -d * 0.22], [w * 0.98, h * 0.76, 0.02]),
      box(C.towel, [0, 0, 0], [w, 0.03, d * 0.5]),
    ];
  }
  const layers = Math.max(1, Math.round(h / 0.05));
  const layer = h / layers;
  return Array.from({ length: layers }, (_, i) =>
    round(C.towel, [0, layer * (i + 0.5), 0], [w * (1 - i * 0.03), layer * 0.92, d]),
  );
}

/**
 * A throw over the arm or the end of something: a fold across the top and
 * a fall down the front, with a darker band at the hem. `height` is how far
 * it falls.
 */
export function throwBlanket(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(C.throw, [0, h, 0], [w, 0.03, d]),
    round(C.throw, [0, h / 2, d / 2], [w * 0.98, h, 0.025]),
    box(C.cable, [0, 0.05, d / 2 + 0.013], [w * 0.96, 0.02, 0.004], {
      opacity: 0.35,
      surface: 'soft',
    }),
  ];
}

/**
 * A modern floor lamp: a heavy black disc, a slim stem and a linen drum
 * shade lit from inside, with its pool on the floor.
 */
export function floorLamp(o: InteriorObjectDef): Part[] {
  const h = o.height;
  const r = Math.min(o.width, o.depth) / 2;
  const shade = Math.min(0.34, h * 0.22);
  return [
    cylinder(C.metal, [0, 0.012, 0], [r * 0.7, r * 0.75, 0.024]),
    cylinder(C.metal, [0, (h - shade) / 2, 0], [0.012, 0.012, h - shade]),
    cylinder(C.curtain, [0, h - shade / 2, 0], [r, r, shade], { surface: 'glow', opacity: 0.92 }),
    disc(C.bulb, [0, h - shade + 0.004, 0], r * 0.85, { surface: 'glow', turn: [Math.PI, 0, 0] }),
    ...lightPool(C.bulb, [0, 0.013, 0], 1.3),
  ];
}

/** A tread's rise and how deep one is. */
const RISE = 0.18;

/**
 * A floating stair: oak treads cantilevered from the wall on the object's
 * minus-x side, a black stringer up that wall, and a glass balustrade on
 * the open side. It climbs towards plus z: `depth` is the going, `height`
 * the rise to the floor above.
 */
export function floatingStair(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const treads = Math.max(2, Math.round(h / RISE));
  const rise = h / treads;
  const going = d / treads;
  const parts: Part[] = [];
  for (let i = 0; i < treads; i += 1) {
    parts.push(
      box(
        C.timber,
        [0, rise * (i + 1) - 0.025, -d / 2 + going * (i + 0.5)],
        [w, 0.05, going * 0.96],
      ),
    );
  }
  // The stringer along the wall, climbing with the flight.
  const slope = Math.atan2(h, d);
  const length = Math.hypot(h, d);
  parts.push(
    box(C.frame, [-w / 2 + 0.02, h / 2, 0], [0.04, 0.22, length], { turn: [-slope, 0, 0] }),
    // Glass on the open side, as tall as a rail, on its black shoe.
    box(C.glass, [w / 2 - 0.01, h / 2 + 0.5, 0], [0.012, 1, length], {
      turn: [-slope, 0, 0],
      surface: 'soft',
      opacity: 0.3,
    }),
    box(C.frame, [w / 2 - 0.01, h / 2 + 1.0, 0], [0.03, 0.03, length], { turn: [-slope, 0, 0] }),
  );
  return parts;
}

/**
 * A pool set into the floor: the water's surface, the tiled band under the
 * waterline and the stone coping round the edge. `width` and `depth` are
 * the water's own size.
 */
export function poolEdge(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const cope = 0.3;
  const t = 0.04;
  return [
    box(C.water, [0, -0.06, 0], [w, 0.01, d], { surface: 'soft', opacity: 0.85 }),
    box(C.water, [0, -0.6, 0], [w, 0.01, d]),
    box(C.coping, [0, t / 2, -(d + cope) / 2], [w + cope * 2, t, cope]),
    box(C.coping, [0, t / 2, (d + cope) / 2], [w + cope * 2, t, cope]),
    box(C.coping, [-(w + cope) / 2, t / 2, 0], [cope, t, d]),
    box(C.coping, [(w + cope) / 2, t / 2, 0], [cope, t, d]),
    // The walls of the pool, seen through the water.
    box(C.applianceShade, [0, -0.3, -d / 2], [w, 0.6, 0.02]),
    box(C.applianceShade, [0, -0.3, d / 2], [w, 0.6, 0.02]),
    box(C.applianceShade, [-w / 2, -0.3, 0], [0.02, 0.6, d]),
    box(C.applianceShade, [w / 2, -0.3, 0], [0.02, 0.6, d]),
  ];
}

/**
 * A frameless glass balustrade: one sheet in a black shoe at the floor,
 * a slim black cap along the top. `width` runs along the edge.
 */
export function glassBalustrade(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    box(C.frame, [0, 0.04, 0], [w, 0.08, 0.07]),
    box(C.glass, [0, h / 2, 0], [w, h - 0.06, 0.015], { surface: 'soft', opacity: 0.3 }),
    box(C.frame, [0, h - 0.015, 0], [w, 0.03, 0.04]),
  ];
}
