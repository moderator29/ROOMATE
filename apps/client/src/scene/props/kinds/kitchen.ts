/**
 * Kitchen and utility props.
 *
 * Matching reference 04 and the in-game board: a rounded retro fridge as the
 * hero, a white counter run with a warm wood worktop, a cooker with real hob
 * rings and a lit oven window, and a front-loading washer in the nook.
 *
 * The forms were taken a second pass against the founder's prop reference
 * sheet, `docs/refs/props/sheet-03-kitchen.png`: kettle, toaster,
 * microwave, pans, board, plates, mugs, press, bowl. (For half a day that
 * image was on disk under the name `sheet-02-cleaning.png` — the first four
 * sheets were committed shifted by one, and the file then called
 * `sheet-03-kitchen.png` was a sheet of street furniture. The names were
 * corrected on 8 December; what this file was matched to did not change.)
 *
 * What that sheet teaches, and what this file now copies, is four things:
 *
 * - **A dark foot under every appliance.** Nothing on the sheet grows out of
 *   the surface it stands on; each thing sits on a charcoal base or plinth,
 *   and the shadow gap under it is what gives it weight.
 * - **Handles are chunky.** The sheet's handles are fat rounded bars you
 *   could get a paw round. Ours were four-centimetre sticks that vanished at
 *   phone size.
 * - **Glass is dark, and the light is small.** The microwave's window is a
 *   near-black panel inside a lighter bezel, with the lit part a fraction of
 *   it — not a pale slab.
 * - **One contrast band carries the controls**, rather than details floating
 *   on the body.
 *
 * The colour is ours, not the sheet's: every hex below is already in
 * `PROPS`, and nothing here introduces a new one. Parts merge by surface,
 * colour and opacity together, so one invented colour is one more draw call
 * for the whole flat — see `mergeParts` in `../shapes.tsx`.
 */

import {
  PALETTE,
  PROPS,
  containerFor,
  type CavityDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { ball, box, cone, cylinder, round, type Part, type PartExtra } from '../shapes.tsx';

/**
 * A door handle: a round bar standing proud of the front it is on.
 *
 * Every handle in this file used to be a two-centimetre slab. The founder's
 * prop sheet draws handles you could get a paw round — the kettle's, the
 * pan's, the toolbox's — and at 390 pixels tall a slab that thin is not a
 * handle, it is a smudge. This is the upright one, for a door facing the
 * camera; `doorFronts` lays the same bar on its side for a run of cupboards.
 */
function handle(
  x: number,
  y: number,
  front: number,
  length: number,
  extra: PartExtra = {},
  colour: string = PROPS.steel,
): Part {
  return cylinder(colour, [x, y, front + 0.055], [0.027, 0.027, length], extra);
}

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
  /* Brushed steel with black reveals, as the ref-16 kitchens are. */
  const BODY = PROPS.steel;
  return [
    // Hollow where the table says there is one; a plain block otherwise, so
    // a second fridge that nothing can open is still a fridge.
    ...(cavity === undefined ? [round(BODY, [0, h / 2, 0], [w, h, d])] : carcass(o, BODY, cavity)),
    /* A dark base the fridge stands on, a shade wider than the body.
       Every appliance on the founder's prop sheet has this foot, and the
       kettle's and the toaster's both sit *proud* of the body rather than
       recessed under it — which is lucky, because a recessed one is not
       possible here. The cooker and the washer get theirs by starting
       their bodies a few centimetres up and tucking a narrower box under,
       but the fridge's body is `carcass`, whose base slab runs the full
       width and depth from y=0 (the cavity table puts its floor at 0.06 of
       1.85 m, so 11 cm of solid white). A narrower plinth sits entirely
       inside that slab and cannot be seen — which is exactly what the
       first photographs of this showed, a fridge growing straight out of
       the tile. */
    box(PROPS.charcoal, [0, 0.035, 0], [w + 0.02, 0.07, d + 0.02]),
    /* The seam between the two doors, a shade narrower than they are: at
       the same width its ends stood in the same two planes as theirs and
       the edge of the fridge flickered. */
    box(PROPS.charcoal, [0, doorTop + 0.04, front + 0.002], [w * 0.94, 0.035, 0.012]),
    /* A reveal down each side of the door stack.
       The fridge is white, it stands against a white wall unit and a pale
       wall, and its doors were within three per cent of the body's width —
       so from the camera the whole thing was one undifferentiated slab and
       the only thing telling you where the doors were was a horizontal
       line. The doors are narrower now and these two shaded strips fill
       the gap, which is what gives a door an edge. The sheet's microwave
       gets its read the same way: a bezel a tone off the body. Our palette
       keeps the body white, as references 03 and 04 both do, so the tone
       change is in the reveal rather than in the door.

       The strips stop a centimetre short of the body's own sides. Run out
       to the full width and their outer faces are coplanar with the
       carcass's, which is the same z-fight the counter's worktop had. */
    ...[-1, 1].map((side) =>
      box(
        PROPS.charcoal,
        [side * w * 0.455, (h + 0.12) / 2, front + 0.004],
        [w * 0.06, h - 0.14, 0.014],
      ),
    ),
    // Freezer door above the seam: static, the fresh-food door below opens.
    round(
      BODY,
      [0, h - (h - doorTop) / 2 - 0.04, front + 0.015],
      [w * 0.86, h - doorTop - 0.12, 0.05],
    ),
    handle(w * 0.3, h - 0.17, front, 0.21, {}, PROPS.charcoal),
    // The fresh-food door, hinged at its left edge.
    round(BODY, [0, (doorTop + 0.12) / 2 + 0.06, front + 0.015], [w * 0.86, doorTop - 0.15, 0.05], {
      node: NODE.fridgeDoor,
      pivot: [-w / 2, 0, front],
    }),
    handle(
      w * 0.3,
      doorTop * 0.72,
      front,
      0.32,
      { node: NODE.fridgeDoor, pivot: [-w / 2, 0, front] },
      PROPS.charcoal,
    ),
    // Door shelves on the inside of the leaf, seen once it swings open.
    ...(cavity === undefined
      ? []
      : doorShelves(w, front, doorTop, { node: NODE.fridgeDoor, pivot: [-w / 2, 0, front] })),
    /* Hinges on the leading edge, which every hinged thing on the sheet —
       the toolbox, the press, the microwave door — is drawn with. Two
       blocks is enough at this size; they also stop the door's left edge
       dying into the reveal with nothing to explain why it turns there. */
    ...[doorTop * 0.22, doorTop * 0.86].map((y) =>
      box(PROPS.charcoal, [-w * 0.44, y, front - 0.01], [0.035, 0.05, 0.05], {
        node: NODE.fridgeDoor,
        pivot: [-w / 2, 0, front],
      }),
    ),
  ];
}

/**
 * The racks on the inside of a fridge door: three shallow trays with a lip,
 * and the bottles and cartons a fridge door always has in it. They ride the
 * door's own node, so they swing out with it; closed, the door hides them.
 */
function doorShelves(w: number, front: number, doorTop: number, door: PartExtra): Part[] {
  const inner = front - 0.01;
  const trayDepth = 0.06;
  const z = inner - trayDepth / 2;
  const span = w * 0.7;
  // Colours the flat already draws with, so the door costs no new material.
  const bottles = [PROPS.leaf, PROPS.pot, PROPS.leafDeep];
  const cartons = [PROPS.applianceWhite, PROPS.woodPale];
  const rows = [doorTop * 0.3, doorTop * 0.56, doorTop * 0.82];
  return rows.flatMap((y, row) => [
    // The tray floor and its front lip.
    box(PROPS.applianceShade, [0, y, z], [span, 0.012, trayDepth], door),
    box(PROPS.applianceShade, [0, y + 0.035, z - trayDepth / 2 + 0.004], [span, 0.06, 0.008], door),
    ...[-0.36, -0.12, 0.12, 0.36].map((across, n) => {
      const x = across * span;
      const tall = row === 0 && n % 2 === 0;
      const colour =
        (n + row) % 3 === 0
          ? (cartons[row % cartons.length] ?? PROPS.paper)
          : (bottles[(n + row) % bottles.length] ?? PROPS.paper);
      return tall
        ? round(colour, [x, y + 0.11, z], [0.07, 0.2, 0.05], door)
        : cylinder(colour, [x, y + 0.06, z], [0.022, 0.024, 0.11], door);
    }),
  ]);
}

/**
 * The cooker, with the oven door the sheet would draw.
 *
 * The old door was a charcoal rectangle with a `glowWarm` rectangle almost
 * as big laid over it, which at phone size was simply a cream slab in the
 * middle of a cream cooker — the one thing the first screenshot of this
 * pass made unarguable. The sheet's microwave says how it should go: a
 * near-black pane inside a lighter bezel, and the lit part a fraction of
 * the pane. The knobs now sit on a dark control band rather than floating
 * on the body, and the handle is a bar rather than a wire.
 */
export function cooker(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  const rings: Part[] = [
    [-w * 0.21, -d * 0.19],
    [w * 0.21, -d * 0.19],
    [-w * 0.21, d * 0.19],
    [w * 0.21, d * 0.19],
  ].map(([x, z]) => cylinder(PROPS.steel, [x ?? 0, h + 0.035, z ?? 0], [0.085, 0.085, 0.014]));
  return [
    round(PROPS.applianceWhite, [0, h / 2 + 0.05, 0], [w, h - 0.05, d]),
    // The dark foot every appliance on the sheet stands on.
    box(PROPS.charcoal, [0, 0.03, 0], [w * 0.9, 0.06, d * 0.9]),
    box(PROPS.charcoal, [0, h + 0.015, 0], [w * 0.94, 0.03, d * 0.9]),
    ...rings,
    /* Oven door: bezel, dark pane, and a short warm line of light in it.
       The bezel is `steel`, not `applianceShade`. Shade is four per cent
       off the body's white, so photographed it was not a frame at all —
       the door read as a black hole punched in a white cooker. The sheet's
       microwave gets its window from a frame a clear tone darker than the
       body with the glass darker again, and steel is the token we already
       draw that sits in that gap. */
    box(PROPS.steel, [0, h * 0.45, front + 0.012], [w * 0.86, 0.34, 0.02]),
    box(PROPS.screen, [0, h * 0.45, front + 0.026], [w * 0.66, 0.22, 0.012]),
    box(PROPS.glowWarm, [0, h * 0.39, front + 0.033], [w * 0.5, 0.055, 0.012], {
      surface: 'glow',
    }),
    cylinder(PROPS.steel, [0, h * 0.74, front + 0.045], [0.026, 0.026, w * 0.82], {
      turn: [0, 0, Math.PI / 2],
    }),
    /* The backguard, standing up behind the hob with the controls on it.
       The knobs were on a dark band across the front of the body, which is
       where a built-in oven has them — but this is a freestanding cooker
       against a wall, and reference 03's is the shape being matched: a
       panel rising at the back, its face carrying one dark strip and four
       knobs. It also reads from the camera, which looks down at the hob
       from the south-east and sees almost nothing of the front apron. */
    round(PROPS.applianceWhite, [0, h + 0.09, -d / 2 + 0.05], [w, 0.15, 0.09]),
    box(PROPS.charcoal, [0, h + 0.09, -d / 2 + 0.1], [w * 0.88, 0.09, 0.015]),
    ...[-w * 0.3, -w * 0.1, w * 0.1, w * 0.3].map((x) =>
      cylinder(PROPS.steel, [x, h + 0.09, -d / 2 + 0.12], [0.028, 0.03, 0.03], {
        turn: [Math.PI / 2, 0, 0],
      }),
    ),
  ];
}

/**
 * Cupboard doors along a run, with a handle on each. `faceX` is the signed
 * X of the face they sit on, so a run against the east wall opens westwards.
 */
function doorFronts(
  depth: number,
  height: number,
  faceX: number,
  base: number,
  face: string = PROPS.applianceShade,
): Part[] {
  const count = Math.max(1, Math.round(depth / 0.62));
  const pitch = depth / count;
  const out = Math.sign(faceX) * 0.04;
  const parts: Part[] = [];
  for (let i = 0; i < count; i += 1) {
    const z = -depth / 2 + pitch * (i + 0.5);
    const wide = pitch - 0.06;
    const tall = height - 0.08;
    parts.push(
      // A rounded front, proud of the carcass, rather than a flat plate:
      // the sheet's cupboard fronts all have a soft edge catching the light.
      round(face, [faceX, base + height / 2, z], [0.028, tall, wide]),
      // The upright bar of `handle`, laid on its side along the run.
      cylinder(PROPS.steel, [faceX + out, base + height - 0.13, z], [0.024, 0.024, wide * 0.5], {
        turn: [Math.PI / 2, 0, 0],
      }),
    );
  }
  return parts;
}

/**
 * A run of base units: matte shaker fronts with slim bar pulls, a pale
 * worktop with an overhang, a dark toe kick, and a tiled splashback on the
 * wall behind.
 *
 * It replaces the `rm-kitchen-unit-dark` model, whose own texture painted
 * an X across every front (the coordinator's review of the showcase stills,
 * 15 December): a kitchen at the founder's benchmark has plain doors. Every
 * colour here is one the flat already draws (`kitchenMaterials.test.ts`),
 * so the run costs no new draw call, and the model's file is no longer
 * fetched with the flat.
 *
 * The toe kick is narrower than the carcass, so the run stands on a shadow
 * rather than meeting the floor in a hard line.
 */
export function counter(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  /* A run longer than it is deep stands on the north wall and faces south (+z);
     the east-wall run faces west (-x), into the room. */
  const alongX = w >= d;
  const carcassTop = h - 0.075;
  const doorBase = 0.11;
  const doorTall = h - 0.21;
  return [
    /* The carcass stops two centimetres below the shadow line, not level
       with it: at the same height the two top faces are coplanar and the
       depth buffer has to choose between them every frame, which on a real
       GPU is nearly two square metres of worktop shimmering as the camera
       moves. `coplanar.test.ts` checks it arithmetically. */
    round(PROPS.applianceWhite, [0, (0.11 + carcassTop) / 2, 0], [w, h - 0.185, d]),
    // Worktop with a lip that overhangs the carcass, as in ref 04.
    box(PROPS.woodPale, [0, h - 0.025, 0], [w + 0.05, 0.05, d + 0.05]),
    // A thin shadow line under the lip, which is what makes it an overhang.
    box(PROPS.applianceShade, [0, h - 0.06, 0], [w + 0.03, 0.02, d + 0.03]),
    box(PROPS.charcoal, [0, 0.05, 0], [w * 0.92, 0.1, d * 0.92]),
    ...shakerFronts(alongX ? w : d, doorTall, doorBase, alongX, alongX ? d / 2 : -w / 2),
    /* An island shows doors to both sides and has no wall to tile. */
    ...(o.freestanding === true
      ? shakerFronts(alongX ? w : d, doorTall, doorBase, alongX, alongX ? -d / 2 : w / 2)
      : splashback(w, d, h, alongX)),
  ];
}

/**
 * Shaker doors along a run: a flat panel framed by four proud rails, all in
 * one colour so the frame reads by its own shading and costs no extra
 * material, and a slim steel bar pull near the top. `alongX` runs them
 * along the width and faces them +z; otherwise along the depth, facing -x.
 * `face` is the signed offset of the face they sit on.
 */
function shakerFronts(
  run: number,
  tall: number,
  base: number,
  alongX: boolean,
  face: number,
): Part[] {
  const count = Math.max(1, Math.round(run / 0.6));
  const pitch = run / count;
  const wide = pitch - 0.012;
  const rail = 0.06;
  const out = Math.sign(face);
  const parts: Part[] = [];
  /* Places a part `proud` off the face at `along` across the run, `up` high. */
  const at = (along: number, up: number, proud: number): [number, number, number] =>
    alongX ? [along, up, face + out * proud] : [face + out * proud, up, along];
  const size = (across: number, high: number, thick: number): [number, number, number] =>
    alongX ? [across, high, thick] : [thick, high, across];
  const mid = base + tall / 2;
  for (let i = 0; i < count; i += 1) {
    const c = -run / 2 + pitch * (i + 0.5);
    parts.push(
      // The recessed centre panel.
      box(PROPS.charcoal, at(c, mid, 0.01), size(wide, tall, 0.012)),
      // Stiles and rails, proud of it.
      box(PROPS.charcoal, at(c - wide / 2 + rail / 2, mid, 0.02), size(rail, tall, 0.016)),
      box(PROPS.charcoal, at(c + wide / 2 - rail / 2, mid, 0.02), size(rail, tall, 0.016)),
      box(PROPS.charcoal, at(c, base + tall - rail / 2, 0.02), size(wide, rail, 0.016)),
      box(PROPS.charcoal, at(c, base + rail / 2, 0.02), size(wide, rail, 0.016)),
      // A slim bar pull across the top rail.
      cylinder(PROPS.steel, at(c, base + tall - rail - 0.05, 0.04), [0.008, 0.008, wide * 0.34], {
        turn: alongX ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0],
      }),
    );
  }
  return parts;
}

/** A pale tiled splashback on the wall behind the worktop, from the worktop to the wall units. */
function splashback(w: number, d: number, h: number, alongX: boolean): Part[] {
  const high = 0.55;
  const thick = 0.012;
  return alongX
    ? [box(PROPS.tilePale, [0, h + high / 2, -d / 2 - 0.02], [w + 0.05, high, thick])]
    : [box(PROPS.tilePale, [w / 2 + 0.02, h + high / 2, 0], [thick, high, d + 0.05])];
}

/**
 * The sink, with a basin you can see into and a tap that bends.
 *
 * The basin was a steel slab flush with the worktop and the tap was an
 * upright pipe with a box on top — a lollipop, from any angle the game
 * actually uses. The sheet's saucepan and press both get their read from a
 * dark interior under a lighter rim, so the basin is now a charcoal well
 * inside a steel surround, and the tap is a riser, a lean and a downturned
 * spout: three cylinders that make the swan neck a single box cannot.
 */
export function sink(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const back = -d * 0.32;
  return [
    round(PROPS.applianceWhite, [0, (h - 0.05) / 2 + 0.03, 0], [w, h - 0.11, d]),
    box(PROPS.charcoal, [0, 0.03, 0], [w * 0.9, 0.06, d * 0.9]),
    box(PROPS.woodPale, [0, h - 0.025, 0], [w + 0.05, 0.05, d + 0.05]),
    box(PROPS.steel, [0, h - 0.015, 0], [w * 0.68, 0.05, d * 0.62]),
    // The well: dark, and set down far enough to read as a hollow.
    box(PROPS.charcoal, [0, h - 0.055, 0], [w * 0.56, 0.07, d * 0.5]),
    box(PROPS.water, [0, h - 0.035, 0], [w * 0.54, 0.02, d * 0.48], { surface: 'solid' }),
    cylinder(PROPS.steel, [0, h + 0.1, back], [0.026, 0.03, 0.2]),
    cylinder(PROPS.steel, [0, h + 0.21, back + d * 0.07], [0.023, 0.023, 0.14], {
      turn: [-0.85, 0, 0],
    }),
    cylinder(PROPS.steel, [0, h + 0.22, back + d * 0.2], [0.02, 0.02, 0.07]),
    box(PROPS.steel, [w * 0.1, h + 0.19, back], [0.09, 0.022, 0.022]),
  ];
}

/**
 * A wall unit in the dark cabinetry of reference 16, with the warm LED strip
 * that reference lights the worktop with. The strip is a glowing bar tucked
 * under the front edge, so the light reads as coming from the cabinet rather
 * than from the ceiling. Every colour here is one the flat already draws.
 */
export function cupboard(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.charcoal, [0, h / 2, 0], [w, h, d]),
    ...doorFronts(d, h, -(w / 2) - 0.005, 0, PROPS.screen),
    box(PROPS.glowWarm, [-w / 2 + 0.05, -0.008, 0], [0.025, 0.012, d * 0.92], {
      surface: 'glow',
    }),
    // The shadow a wall unit throws on the splashback behind the worktop.
    box(PALETTE.shadow, [0, -0.005, 0], [w * 0.98, 0.01, d * 0.98], {
      surface: 'soft',
      opacity: 0.18,
    }),
  ];
}

/**
 * The kettle, rebuilt to the shape the sheet draws.
 *
 * It was four parts: a straight tube, a dark cap, a cone and a flat strip
 * for a handle. At worktop height on a phone that read as a mug with a
 * stick glued to it. The sheet's kettle is a jug — wide at the foot,
 * drawing in at the shoulder — standing on a dark round base, with a fat D
 * of a handle you could get a paw round and a pale gauge down the front.
 * That is what the nine parts below are, and they are the parts that make a
 * kettle a kettle rather than a cylinder.
 */
export function kettle(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  /** The charcoal base the body stands on, as everything on the sheet does. */
  const foot = h * 0.1;
  const bodyTop = foot + h * 0.62;
  /*
   * The spout and the handle are swung onto the diagonal the camera looks
   * across, rather than left and right along the room's own X.
   *
   * `CAMERA.yaw` is 45 and never changes, so the view direction over the
   * floor is the x = z diagonal. A kettle built with its spout on +X and
   * its handle on -X therefore presents both of them nearly end-on: the
   * handle hides behind the body and the spout is a bump. Photographed, it
   * was a tapered tub with a dark lid. Turned a further 45 so the
   * spout–handle axis runs *across* the view instead of along it, the two
   * features sit at the silhouette's left and right edges, which is the
   * framing the sheet draws the kettle in. The lean of the spout is
   * unchanged; only which way it leans is.
   */
  const away = Math.SQRT1_2;
  const swing = Math.PI / 4;
  /** How far off the kettle's axis the handle's bar and struts sit. */
  const bar = -w * 0.58 * away;
  const strut = -w * 0.47 * away;
  return [
    cylinder(PROPS.charcoal, [0, foot / 2, 0], [w * 0.48, w * 0.44, foot]),
    // Jug body: wider at the foot than the shoulder, which is the whole
    // silhouette. A straight tube is a flask, not a kettle.
    cylinder(PROPS.applianceWhite, [0, (foot + bodyTop) / 2, 0], [w * 0.38, w * 0.46, h * 0.62]),
    // Shoulder, drawing in again to the lid.
    cylinder(PROPS.applianceWhite, [0, bodyTop + h * 0.07, 0], [w * 0.33, w * 0.38, h * 0.14]),
    cylinder(PROPS.charcoal, [0, bodyTop + h * 0.18, 0], [w * 0.3, w * 0.34, h * 0.09]),
    cone(
      PROPS.applianceWhite,
      [w * 0.38 * away, bodyTop + h * 0.03, -w * 0.38 * away],
      [w * 0.15, w * 0.36],
      // Leans about Z first, then swings about Y: Euler XYZ composes in
      // that order, so the spout keeps its tilt and only changes bearing.
      { turn: [0, swing, -Math.PI / 2.6] },
    ),
    // The water gauge: one pale strip is all it takes to say "kettle". It
    // sits on the face between the spout and the handle, which is the one
    // turned towards the camera.
    box(
      PROPS.applianceShade,
      [w * 0.42 * away, foot + h * 0.3, w * 0.42 * away],
      [w * 0.14, h * 0.34, 0.01],
      { turn: [0, -swing, 0] },
    ),
    /* A D handle: two struts off the body and a bar down the back of them.
       The bar stands a clear centimetre off the body and the struts are
       long enough to bridge the gap. Built tighter, the struts sat inside
       the body entirely and the bar floated beside the kettle attached to
       nothing, which is what the first photograph of it showed. */
    ...[bodyTop + h * 0.1, foot + h * 0.1].map((y) =>
      box(PROPS.charcoal, [strut, y, -strut], [w * 0.3, h * 0.075, w * 0.13], {
        turn: [0, swing, 0],
      }),
    ),
    cylinder(
      PROPS.charcoal,
      [bar, (foot + bodyTop) / 2 + h * 0.06, -bar],
      [w * 0.065, w * 0.065, h * 0.52],
    ),
  ];
}

export function washer(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const front = d / 2;
  // Graphite, as the ref-16 set's washer is: the flat has no white boxes.
  return [
    round(PROPS.charcoal, [0, h / 2 + 0.03, 0], [w, h - 0.06, d]),
    // The dark foot, as on the fridge and the cooker.
    box(PROPS.screen, [0, 0.03, 0], [w * 0.88, 0.06, d * 0.88]),
    box(PROPS.screen, [0, h - 0.07, front + 0.006], [w * 0.94, 0.12, 0.012]),
    // The detergent drawer: the one thing that says washer and not oven.
    box(PROPS.steel, [-w * 0.22, h - 0.07, front + 0.018], [w * 0.4, 0.07, 0.012]),
    ...[w * 0.22, w * 0.34].map((x) =>
      cylinder(PROPS.steel, [x, h - 0.07, front + 0.022], [0.022, 0.022, 0.024], {
        turn: [Math.PI / 2, 0, 0],
      }),
    ),
    box(PROPS.glowCool, [0, h * 0.42, front + 0.006], [w * 0.52, w * 0.52, 0.01], {
      surface: 'glow',
    }),
    // The door, hinged on its left edge, with a drum window in it.
    cylinder(PROPS.steel, [0, h * 0.42, front + 0.02], [w * 0.33, w * 0.33, 0.04], {
      turn: [Math.PI / 2, 0, 0],
      node: NODE.washerDoor,
      pivot: [-w / 2, 0, front],
    }),
    cylinder(PROPS.screen, [0, h * 0.42, front + 0.042], [w * 0.24, w * 0.24, 0.01], {
      turn: [Math.PI / 2, 0, 0],
      node: NODE.washerDoor,
      pivot: [-w / 2, 0, front],
    }),
  ];
}

/**
 * The clothes airer.
 *
 * Its frame was the balcony railing's green, which is what it was nearest
 * to in the palette when it was first built. The sheet draws the same object
 * — a folding airer — in cream, and so does every one in a real flat; the
 * laundry on it is what carries the colour. `linen` is already a material
 * the flat merges, so this costs nothing and reads warmer against the tile.
 */
export function dryingRack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [];
  for (const side of [-1, 1]) {
    parts.push(
      box(PROPS.linen, [-w / 2 + 0.03, h / 2, (side * d) / 2], [0.028, h, 0.028], {
        turn: [0, 0, side * 0.08],
      }),
      box(PROPS.linen, [w / 2 - 0.03, h / 2, (side * d) / 2], [0.028, h, 0.028], {
        turn: [0, 0, -side * 0.08],
      }),
    );
  }
  for (let i = 0; i < 4; i += 1) {
    parts.push(
      box(
        PROPS.linen,
        [0, h - 0.06 - i * 0.14, -d / 2 + 0.06 + (i % 2) * 0.1],
        [w - 0.1, 0.02, 0.02],
      ),
    );
  }
  /* A towel over the top rail: the thing that says somebody lives here. It
     is hung so that its top clears the rail rather than ending level with
     it — at the same height the two share a plane and the depth buffer has
     to pick one, which `coplanar.test.ts` catches. */
  parts.push(box(PROPS.linenBlue, [w * 0.18, h - 0.2, -d / 2 + 0.06], [0.3, 0.36, 0.04]));
  return parts;
}

/**
 * The bin bag, which was the wrong way up.
 *
 * Its body was a cylinder wider at the top than the bottom, so the sack
 * flared outwards as it rose and read as a waste basket. A full bag does
 * the opposite: it bulges where the weight is and gathers at the neck,
 * which is exactly how the sheet draws it. Bulge, taper, neck, tie.
 */
export function binBag(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    ball(PROPS.charcoal, [0, h * 0.3, 0], w * 0.5),
    cylinder(PROPS.charcoal, [0, h * 0.52, 0], [w * 0.22, w * 0.46, h * 0.46]),
    cylinder(PROPS.charcoal, [0, h * 0.8, 0], [w * 0.16, w * 0.22, h * 0.14]),
    box(PROPS.charcoal, [0, h * 0.92, 0], [w * 0.34, 0.05, w * 0.1], { turn: [0, 0.5, 0.35] }),
    box(PROPS.charcoal, [0, h * 0.93, 0], [w * 0.3, 0.05, w * 0.1], { turn: [0, -0.7, -0.3] }),
  ];
}
