/**
 * The rest of the games and living sheet, and the venue's stage kit.
 *
 * From `docs/refs/sheets/bonus-games-room-and-living.png`,
 * `docs/refs/sheets/bonus-venue-entertainment.png` and the two venue cells
 * of `docs/refs/sheets/2026-12-09-electronics-kit.png`. As with every sheet
 * in that folder, what is taken is the kit list, the silhouette and the
 * proportion; the sheets are glossy renders and `docs/GRAPHICS.md` §0
 * forbids that look, so the paint is the flat's own matte palette.
 *
 * Every builder works in the object's own footprint with its front on +Z,
 * which is the face the fixed south-east camera sees.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lightPool, round, type Part, type Vec3 } from '../shapes.tsx';
import { glowOf } from '../warmth.ts';

/** A square leg standing on the floor. */
function post(colour: string, at: Vec3, height: number, thick: number): Part {
  return box(colour, [at[0], height / 2, at[2]], [thick, height, thick]);
}

/** Book spines along a shelf: three palette colours, heights that vary. */
function books(y: number, from: number, to: number, depth: number): Part[] {
  const spines = [PROPS.bookA, PROPS.bookB, PROPS.bookC, PROPS.leafDeep, PROPS.linen];
  const parts: Part[] = [];
  let x = from;
  let i = 0;
  while (x < to - 0.04) {
    const thick = 0.035 + (i % 3) * 0.008;
    const tall = 0.17 + ((i * 7) % 5) * 0.012;
    parts.push(
      box(
        spines[i % spines.length] ?? PROPS.bookA,
        [x + thick / 2, y + tall / 2, 0],
        [thick, tall, depth],
      ),
    );
    x += thick + 0.006;
    i += 1;
    // A gap every so often, so a shelf is a shelf and not a wall of spines.
    if (i % 7 === 0) x += 0.08;
  }
  return parts;
}

/** A small potted trailing plant: a pot and three leaf masses. */
function pottedSprig(at: Vec3, size: number): Part[] {
  const [x, y, z] = at;
  return [
    cylinder(PROPS.pot, [x, y + size * 0.3, z], [size * 0.42, size * 0.32, size * 0.6]),
    ball(PROPS.leaf, [x, y + size * 0.78, z], size * 0.42, { surface: 'leaf' }),
    ball(PROPS.leafDeep, [x + size * 0.32, y + size * 0.62, z + size * 0.1], size * 0.28, {
      surface: 'leaf',
    }),
    ball(PROPS.leafDeep, [x - size * 0.3, y + size * 0.6, z - size * 0.06], size * 0.26, {
      surface: 'leaf',
    }),
  ];
}

/**
 * Games sheet cell 2 — the back-bar shelf.
 *
 * A tall open cabinet: two shelves of bottles over a panelled cupboard, and
 * a plant trailing off the top. The bottles are the point — a row of shapes
 * in four colours is what makes a wall read as a bar from across the room.
 */
export function bottleShelf(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const base = h * 0.36;
  const parts: Part[] = [
    round(PALETTE.woodWarm, [0, base / 2, 0], [w, base, d]),
    box(PROPS.woodPale, [-w * 0.24, base * 0.5, d / 2 + 0.01], [w * 0.42, base * 0.74, 0.02]),
    box(PROPS.woodPale, [w * 0.24, base * 0.5, d / 2 + 0.01], [w * 0.42, base * 0.74, 0.02]),
    ball(PROPS.charcoal, [-0.04, base * 0.55, d / 2 + 0.03], 0.018),
    ball(PROPS.charcoal, [0.04, base * 0.55, d / 2 + 0.03], 0.018),
    // The open case: back, two sides, the top and two shelves.
    box(PALETTE.woodWarm, [0, (base + h) / 2, -d / 2 + 0.03], [w, h - base, 0.04]),
    box(PALETTE.woodWarm, [-w / 2 + 0.025, (base + h) / 2, 0], [0.05, h - base, d]),
    box(PALETTE.woodWarm, [w / 2 - 0.025, (base + h) / 2, 0], [0.05, h - base, d]),
    box(PALETTE.woodWarm, [0, h - 0.025, 0], [w + 0.04, 0.05, d + 0.03]),
    box(PALETTE.woodWarm, [0, base + (h - base) * 0.5, 0], [w - 0.06, 0.035, d - 0.04]),
  ];
  const bottles = [PROPS.leafDeep, PROPS.pot, PROPS.linenBlue, PALETTE.accent, PROPS.linen];
  for (let shelf = 0; shelf < 2; shelf += 1) {
    const y = base + 0.02 + shelf * (h - base) * 0.5;
    const count = Math.max(3, Math.floor((w - 0.1) / 0.1));
    for (let i = 0; i < count; i += 1) {
      const x = -w / 2 + 0.1 + (i * (w - 0.2)) / (count - 1);
      const colour = bottles[(i + shelf * 2) % bottles.length] ?? PROPS.leafDeep;
      if ((i + shelf) % 4 === 3) {
        // A squat jar now and then, so the row has a rhythm.
        parts.push(cylinder(PROPS.linen, [x, y + 0.06, 0], [0.04, 0.04, 0.12]));
        continue;
      }
      parts.push(
        cylinder(colour, [x, y + 0.08, 0], [0.032, 0.034, 0.16]),
        cylinder(colour, [x, y + 0.19, 0], [0.012, 0.024, 0.06]),
      );
    }
  }
  parts.push(...pottedSprig([w * 0.3, h, 0], 0.16));
  return parts;
}

/**
 * Games sheet cell 7 — the vending machine.
 *
 * A red cabinet with a glass front full of rows of cans, a dark key panel
 * to the right and a pick-up slot at the foot. Blank everywhere a real one
 * would carry a brand: the panel is buttons and nothing else.
 */
export function vendingMachine(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2;
  const glassW = w * 0.64;
  const gx = -w / 2 + 0.06 + glassW / 2;
  const parts: Part[] = [
    round(PROPS.cushion, [0, h / 2, 0], [w, h, d]),
    round(PROPS.cushionShade, [0, 0.04, 0], [w - 0.02, 0.08, d - 0.02]),
    box(PROPS.charcoal, [gx, h * 0.56, face + 0.005], [glassW + 0.04, h * 0.7, 0.02]),
    box(PROPS.glowCool, [gx, h * 0.56, face + 0.012], [glassW, h * 0.66, 0.012], {
      surface: 'glow',
      opacity: 0.85,
    }),
    // The key panel and its buttons.
    box(PROPS.charcoal, [w * 0.33, h * 0.64, face + 0.01], [w * 0.2, h * 0.26, 0.02]),
    box(PROPS.charcoal, [w * 0.33, h * 0.36, face + 0.01], [w * 0.12, 0.08, 0.025]),
    // The slot at the foot.
    box(PALETTE.shadow, [-w * 0.06, h * 0.12, face + 0.01], [w * 0.6, h * 0.08, 0.03]),
  ];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      parts.push(
        box(
          PROPS.steel,
          [w * 0.29 + col * w * 0.08, h * 0.7 - row * 0.07, face + 0.025],
          [0.035, 0.035, 0.012],
        ),
      );
    }
  }
  // The cans: four rows on four shelves, colours cycling.
  const cans = [PALETTE.accent, PROPS.leaf, PROPS.linenBlue, PROPS.pot, PROPS.linen];
  for (let row = 0; row < 4; row += 1) {
    const y = h * 0.29 + row * h * 0.155;
    parts.push(box(PROPS.steel, [gx, y - 0.005, face - 0.04], [glassW - 0.02, 0.01, 0.06]));
    for (let i = 0; i < 4; i += 1) {
      const x = gx - glassW / 2 + glassW * ((i + 0.5) / 4);
      parts.push(
        cylinder(
          cans[(row + i) % cans.length] ?? PALETTE.accent,
          [x, y + 0.055, face - 0.04],
          [0.028, 0.028, 0.11],
        ),
      );
    }
  }
  return parts;
}

/**
 * Games sheet cell 9 — the hanging egg chair.
 *
 * A woven basket hung from a curved stand over a round foot, with a cream
 * cushion and a green one inside. The basket is two squashed shells and a
 * dark hollow, and the weave is a few bands across it; the stand is a
 * column, a curve of three segments and the chain.
 */
export function eggChair(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w * 0.36;
  const cy = h * 0.46;
  const parts: Part[] = [
    // The foot and the stand.
    cylinder(PROPS.charcoal, [0, 0.025, 0], [w * 0.42, w * 0.44, 0.05]),
    cylinder(PROPS.charcoal, [0, h * 0.45, -w * 0.4], [0.025, 0.03, h * 0.86]),
    box(PROPS.charcoal, [0, h * 0.92, -w * 0.25], [0.05, 0.05, w * 0.36], { turn: [0.5, 0, 0] }),
    box(PROPS.charcoal, [0, h * 0.97, -w * 0.02], [0.05, 0.05, w * 0.2]),
    cylinder(PROPS.steel, [0, h * 0.88, 0], [0.012, 0.012, h * 0.16]),
    // The basket.
    ball(PROPS.woodPale, [0, cy, 0], r, { scale: [1, 1.35, 0.95] }),
    ball(PALETTE.woodWarm, [0, cy + r * 0.1, r * 0.3], r * 0.86, { scale: [0.92, 1.18, 0.6] }),
    // The cushions in the hollow.
    round(PROPS.linen, [0, cy - r * 0.5, r * 0.25], [r * 1.3, r * 0.3, r * 1.0]),
    round(PROPS.leaf, [0, cy + r * 0.05, r * 0.05], [r * 0.7, r * 0.55, r * 0.2], {
      turn: [-0.2, 0, 0],
    }),
  ];
  for (let i = 0; i < 3; i += 1) {
    const y = cy - r * 0.6 + i * r * 0.6;
    const span = r * (i === 1 ? 2.0 : 1.6);
    parts.push(box(PALETTE.woodWarm, [0, y, -r * 0.2], [span, 0.025, r * 1.4], { opacity: 1 }));
  }
  return parts;
}

/**
 * Games sheet cell 12 — the ottoman. Venue sheet cell 19, games cell 17 —
 * the pouf (`pouf`), which is the round button-top seat.
 *
 * The ottoman is a buttoned slab on a wooden plinth with stub feet.
 */
export function ottoman(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const plinth = h * 0.3;
  return [
    round(PALETTE.woodWarm, [0, plinth * 0.6, 0], [w * 0.94, plinth * 0.5, d * 0.94]),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        post(PALETTE.woodWarm, [sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)], plinth * 0.5, 0.08),
      ),
    ),
    round(PALETTE.fabric, [0, plinth + (h - plinth) / 2, 0], [w, h - plinth, d]),
    round(PROPS.cushionShade, [0, h - 0.015, 0], [w - 0.08, 0.03, d - 0.08]),
    ball(PROPS.cushionShade, [0, h + 0.005, 0], 0.02),
  ];
}

export function pouf(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  // Which pouf it is decides its colour: the games sheet's is blue with a
  // cream top, the venue sheet's is green all over.
  const blue = o.id.includes('blue');
  const body = blue ? PROPS.linenBlue : PROPS.leaf;
  const top = blue ? PROPS.linen : PROPS.leafDeep;
  const parts: Part[] = [
    cylinder(body, [0, h * 0.45, 0], [w * 0.5, w * 0.48, h * 0.9], { scale: [1, 1, 1] }),
    ball(body, [0, h * 0.86, 0], w * 0.5, { scale: [1, 0.24, 1] }),
    cylinder(top, [0, h * 0.97, 0], [w * 0.3, w * 0.3, 0.02]),
  ];
  // Seams down the side, so it reads as stitched panels and not a drum.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(
      box(
        blue ? PROPS.linenDeep : PROPS.leafDeep,
        [Math.cos(a) * w * 0.5, h * 0.48, Math.sin(a) * w * 0.5],
        [0.015, h * 0.8, 0.015],
      ),
    );
  }
  return parts;
}

/**
 * Games sheet cell 16 — the side table: a drawer, a shelf under it and a
 * plant on top, on four square legs.
 */
export function sideTable(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = h - 0.04;
  return [
    round(PALETTE.woodWarm, [0, top + 0.02, 0], [w, 0.05, d]),
    box(PALETTE.woodWarm, [0, top - 0.09, 0], [w - 0.06, 0.16, d - 0.06]),
    box(PROPS.woodPale, [0, top - 0.09, d / 2 - 0.02], [w * 0.7, 0.1, 0.02]),
    box(PROPS.charcoal, [0, top - 0.09, d / 2 + 0.0], [w * 0.22, 0.025, 0.02]),
    box(PALETTE.woodWarm, [0, h * 0.18, 0], [w - 0.08, 0.035, d - 0.08]),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        post(PALETTE.woodWarm, [sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04)], top, 0.06),
      ),
    ),
    ...pottedSprig([0, h, 0], Math.min(w, d) * 0.5),
  ];
}

/**
 * Games sheet cell 18 — the desk fan: a round dark foot, a stem, and a ring
 * guard with four blue blades and a hub inside it, facing the room.
 */
export function deskFan(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w * 0.46;
  const cy = h - r;
  const parts: Part[] = [
    cylinder(PROPS.charcoal, [0, 0.025, 0], [w * 0.32, w * 0.36, 0.05]),
    cylinder(PROPS.charcoal, [0, (cy - r * 0.2) / 2, 0], [0.018, 0.022, cy - r * 0.2]),
    box(PROPS.charcoal, [0, cy, -0.06], [0.08, 0.08, 0.1]),
    cylinder(PROPS.charcoal, [0, cy, 0.005], [r, r, 0.02], {
      turn: [Math.PI / 2, 0, 0],
      opacity: 1,
    }),
    cylinder(PROPS.glass, [0, cy, 0.018], [r * 0.92, r * 0.92, 0.01], {
      turn: [Math.PI / 2, 0, 0],
    }),
    ball(PROPS.linenDeep, [0, cy, 0.04], r * 0.18, { scale: [1, 1, 0.6] }),
  ];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    parts.push(
      ball(PROPS.linenBlue, [Math.cos(a) * r * 0.48, cy + Math.sin(a) * r * 0.48, 0.03], r * 0.36, {
        scale: [1, 0.55, 0.12],
        turn: [0, 0, a],
      }),
    );
  }
  // Two spokes of the guard across the front.
  parts.push(
    box(PROPS.charcoal, [0, cy, 0.05], [r * 2, 0.012, 0.01]),
    box(PROPS.charcoal, [0, cy, 0.05], [0.012, r * 2, 0.01]),
  );
  return parts;
}

/**
 * Games sheet cell 19 — the clothes rail: an A-frame in warm wood with a
 * bar across the top, three garments on hangers and shoes on the shelf.
 */
export function clothesRail(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(PALETTE.woodWarm, [0, h * 0.12, 0], [w - 0.06, 0.04, d * 0.9]),
    cylinder(PALETTE.woodWarm, [0, h - 0.04, 0], [0.02, 0.02, w], { turn: [0, 0, Math.PI / 2] }),
  ];
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      parts.push(
        box(PALETTE.woodWarm, [sx * (w / 2 - 0.03), h / 2, sz * d * 0.22], [0.045, h, 0.045], {
          turn: [sz * -0.16, 0, 0],
        }),
      );
    }
    parts.push(ball(PALETTE.woodWarm, [sx * (w / 2 - 0.03), h - 0.02, 0], 0.035));
  }
  const coats = [PROPS.leaf, PROPS.linen, PROPS.linenBlue];
  for (let i = 0; i < 3; i += 1) {
    const x = -w * 0.22 + i * w * 0.22;
    parts.push(
      cylinder(PROPS.charcoal, [x, h - 0.08, 0], [0.008, 0.008, 0.08]),
      box(PROPS.charcoal, [x, h - 0.13, 0], [w * 0.2, 0.015, 0.015]),
      round(coats[i] ?? PROPS.leaf, [x, h * 0.6, 0], [w * 0.22, h * 0.46, 0.1]),
      box(coats[i] ?? PROPS.leaf, [x, h - 0.17, 0], [w * 0.24, 0.06, 0.1]),
    );
  }
  // Shoes on the shelf: three pairs.
  const shoes = [PROPS.charcoal, PROPS.woodPale, PALETTE.woodWarm];
  for (let i = 0; i < 3; i += 1) {
    const x = -w * 0.28 + i * w * 0.28;
    for (const side of [-1, 1] as const) {
      parts.push(
        round(
          shoes[i] ?? PROPS.charcoal,
          [x + side * 0.045, h * 0.12 + 0.045, 0],
          [0.07, 0.05, 0.16],
        ),
      );
    }
  }
  return parts;
}

/**
 * Games sheet cell 11, venue sheet cell 8 — the bookcase: an open case of
 * three shelves of spines, a plant trailing over the top corner.
 */
export function bookcase(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const shelves = h > 1.2 ? 3 : 2;
  const parts: Part[] = [
    box(PALETTE.woodWarm, [0, h / 2, -d / 2 + 0.02], [w, h, 0.04]),
    box(PALETTE.woodWarm, [-w / 2 + 0.03, h / 2, 0], [0.06, h, d]),
    box(PALETTE.woodWarm, [w / 2 - 0.03, h / 2, 0], [0.06, h, d]),
    round(PALETTE.woodWarm, [0, h - 0.025, 0], [w + 0.04, 0.05, d + 0.03]),
    box(PALETTE.woodWarm, [0, 0.05, 0], [w, 0.1, d]),
  ];
  const step = (h - 0.15) / shelves;
  for (let i = 0; i < shelves; i += 1) {
    const y = 0.1 + i * step;
    if (i > 0) parts.push(box(PALETTE.woodWarm, [0, y, 0], [w - 0.08, 0.035, d - 0.02]));
    parts.push(...books(y + 0.02, -w / 2 + 0.07, w / 2 - 0.07, d * 0.72));
  }
  parts.push(...pottedSprig([w * 0.28, h, 0], Math.min(0.22, w * 0.22)));
  // The trailing strand, down the front corner.
  for (let i = 0; i < 4; i += 1) {
    parts.push(
      ball(
        i % 2 === 0 ? PROPS.leaf : PROPS.leafDeep,
        [w / 2 - 0.04, h - 0.1 - i * 0.12, d / 2],
        0.05,
        {
          surface: 'leaf',
        },
      ),
    );
  }
  return parts;
}

/**
 * Games sheet cell 15 — the wall shelf: a deep board on two brackets, a pot
 * with a trailing plant at one end and a row of books at the other.
 */
export function wallShelf(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const board = 0.04;
  return [
    round(PALETTE.woodWarm, [0, board / 2, 0], [w, board, d]),
    box(PALETTE.woodWarm, [-w * 0.34, -0.06, -d * 0.2], [0.04, 0.12, d * 0.5]),
    box(PALETTE.woodWarm, [w * 0.34, -0.06, -d * 0.2], [0.04, 0.12, d * 0.5]),
    ...pottedSprig([-w * 0.26, board, 0], Math.min(h * 0.7, 0.2)),
    ball(PROPS.leaf, [-w * 0.2, -0.06, d * 0.36], 0.05, { surface: 'leaf' }),
    ball(PROPS.leafDeep, [-w * 0.22, -0.16, d * 0.38], 0.04, { surface: 'leaf' }),
    ...books(board, w * 0.08, w / 2 - 0.04, d * 0.7),
  ];
}

/**
 * Venue sheet cell 9 — the projector screen: a pale sheet in a dark frame
 * on a tripod. Blank, because a screen with a picture on it is somebody's
 * picture.
 */
export function projectorScreen(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const sh = h * 0.56;
  const cy = h - sh / 2 - 0.04;
  return [
    box(PROPS.charcoal, [0, cy, 0], [w, sh + 0.08, 0.05]),
    box(PROPS.paper, [0, cy, 0.03], [w - 0.1, sh - 0.04, 0.01]),
    cylinder(PROPS.charcoal, [-w / 2 - 0.02, cy, 0], [0.04, 0.04, sh + 0.16]),
    cylinder(PROPS.charcoal, [w / 2 + 0.02, cy, 0], [0.04, 0.04, sh + 0.16]),
    cylinder(PROPS.charcoal, [0, (cy - sh / 2) / 2, 0], [0.02, 0.022, cy - sh / 2]),
    ...[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return box(PROPS.charcoal, [Math.sin(a) * 0.2, 0.2, Math.cos(a) * 0.2], [0.03, 0.46, 0.03], {
        turn: [Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45],
      });
    }),
  ];
}

/**
 * Venue sheet cell 10, electronics sheet cell 11 — the microphone on a
 * stand: a weighted round foot, a telescoping stem and a mesh head.
 */
export function micStand(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  return [
    cylinder(PROPS.charcoal, [0, 0.02, 0], [w * 0.44, w * 0.48, 0.04]),
    cylinder(PROPS.charcoal, [0, h * 0.35, 0], [0.016, 0.02, h * 0.7]),
    cylinder(PROPS.steel, [0, h * 0.78, 0], [0.011, 0.011, h * 0.2]),
    box(PROPS.charcoal, [0, h * 0.7, 0], [0.04, 0.03, 0.04]),
    cylinder(PROPS.charcoal, [0, h * 0.9, 0.05], [0.022, 0.016, 0.14], { turn: [0.9, 0, 0] }),
    ball(PROPS.steel, [0, h * 0.95, 0.11], 0.04),
    box(PROPS.cushion, [0, h * 0.89, 0.07], [0.02, 0.012, 0.02], { turn: [0.9, 0, 0] }),
  ];
}

/**
 * Venue sheet cell 11 — the stage lights: three cans on a bar, on a post
 * with a foot, each throwing a warm pool on the floor in front of it.
 */
export function stageLights(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const bar = h - 0.08;
  const parts: Part[] = [
    cylinder(PROPS.charcoal, [0, bar, 0], [0.025, 0.025, w], { turn: [0, 0, Math.PI / 2] }),
    cylinder(PROPS.charcoal, [w / 2 - 0.04, bar / 2, -d * 0.1], [0.025, 0.03, bar]),
    cylinder(PROPS.charcoal, [w / 2 - 0.04, 0.02, -d * 0.1], [0.12, 0.13, 0.04]),
    ball(PROPS.charcoal, [-w / 2, bar, 0], 0.035),
  ];
  for (let i = 0; i < 3; i += 1) {
    const x = -w * 0.34 + i * w * 0.3;
    parts.push(
      box(PROPS.charcoal, [x, bar - 0.06, 0], [0.025, 0.1, 0.025]),
      cylinder(PROPS.charcoal, [x, bar - 0.16, 0.04], [0.085, 0.07, 0.18], { turn: [1.0, 0, 0] }),
      cylinder(PROPS.glowWarm, [x, bar - 0.22, 0.11], [0.072, 0.072, 0.02], {
        turn: [1.0, 0, 0],
        surface: 'glow',
      }),
    );
  }
  parts.push(...lightPool(glowOf(o), [0, -(o.elevation ?? 0) + 0.016, d * 0.9 + 0.4], w * 0.7));
  return parts;
}

/**
 * Electronics sheet cell 14 — the arcade cabinet: a tall red cabinet with
 * yellow edging, a sloped screen under a canopy, a panel with a stick and
 * buttons, and a coin door below. Nothing written on it anywhere.
 */
export function arcadeCabinet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const face = d / 2;
  const parts: Part[] = [
    round(PROPS.cushion, [0, h * 0.4, -d * 0.08], [w, h * 0.8, d * 0.84]),
    round(PROPS.cushion, [0, h * 0.9, -d * 0.18], [w, h * 0.2, d * 0.64]),
    box(PALETTE.accent, [-w / 2 - 0.005, h / 2, 0], [0.02, h, d * 0.9]),
    box(PALETTE.accent, [w / 2 + 0.005, h / 2, 0], [0.02, h, d * 0.9]),
    // The screen, sloped back under its canopy.
    box(PROPS.charcoal, [0, h * 0.72, face * 0.35], [w * 0.8, h * 0.24, 0.04], {
      turn: [-0.28, 0, 0],
    }),
    box(PROPS.glowCool, [0, h * 0.72, face * 0.35 + 0.025], [w * 0.64, h * 0.18, 0.01], {
      turn: [-0.28, 0, 0],
      surface: 'glow',
    }),
    box(PALETTE.accent, [0, h * 0.94, face * 0.2], [w * 0.86, 0.08, 0.05]),
    // The control panel.
    box(PROPS.charcoal, [0, h * 0.53, face * 0.7], [w * 0.92, 0.06, d * 0.32], {
      turn: [0.25, 0, 0],
    }),
    cylinder(PROPS.charcoal, [-w * 0.24, h * 0.57, face * 0.72], [0.012, 0.012, 0.07]),
    ball(PROPS.cushion, [-w * 0.24, h * 0.61, face * 0.72], 0.026),
    // The coin door.
    box(PROPS.charcoal, [0, h * 0.2, face - 0.06], [w * 0.38, h * 0.16, 0.02]),
    box(PALETTE.accent, [-w * 0.06, h * 0.22, face - 0.045], [0.02, 0.05, 0.01]),
    box(PALETTE.accent, [w * 0.06, h * 0.22, face - 0.045], [0.02, 0.05, 0.01]),
  ];
  const buttons = [PALETTE.accent, PROPS.leaf, PROPS.linenBlue, PROPS.pot];
  for (let i = 0; i < 4; i += 1) {
    parts.push(
      cylinder(
        buttons[i] ?? PALETTE.accent,
        [
          w * (0.02 + (i % 2) * 0.12),
          h * (0.565 + (i < 2 ? 0 : 0.012)),
          face * (0.74 - (i < 2 ? 0 : 0.08)),
        ],
        [0.02, 0.02, 0.02],
      ),
    );
  }
  return parts;
}

/**
 * Electronics sheet cell 12 — the projector: a cream box on dark feet, a
 * vented side and a round blue lens on the front. Pointed at the screen.
 */
export function projector(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.applianceWhite, [0, h / 2 + 0.01, 0], [w, h - 0.02, d]),
    round(PROPS.charcoal, [0, 0.012, 0], [w - 0.02, 0.024, d - 0.02]),
    cylinder(PROPS.charcoal, [w * 0.12, h * 0.5, d / 2 + 0.01], [h * 0.34, h * 0.34, 0.04], {
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(PROPS.linenBlue, [w * 0.12, h * 0.5, d / 2 + 0.03], [h * 0.22, h * 0.22, 0.02], {
      turn: [Math.PI / 2, 0, 0],
      surface: 'glow',
    }),
    ...[0, 1, 2].map((i) =>
      box(
        PROPS.charcoal,
        [-w * 0.26, h * (0.32 + i * 0.18), d / 2 + 0.005],
        [w * 0.3, 0.018, 0.01],
      ),
    ),
  ];
}

/**
 * Electronics sheet cell 5 — the speaker set: a woofer box with a big ring
 * cone between two small satellite speakers.
 */
export function speakerSet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const mid = w * 0.42;
  const sat = w * 0.24;
  const satH = h * 0.66;
  const parts: Part[] = [
    round(PROPS.charcoal, [0, h / 2, -d * 0.05], [mid, h, d * 0.9]),
    cylinder(PROPS.steel, [0, h * 0.52, d * 0.42], [mid * 0.36, mid * 0.36, 0.02], {
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(PROPS.screen, [0, h * 0.52, d * 0.43], [mid * 0.28, mid * 0.28, 0.02], {
      turn: [Math.PI / 2, 0, 0],
    }),
  ];
  for (const sx of [-1, 1] as const) {
    const x = sx * (w / 2 - sat / 2);
    parts.push(
      round(PROPS.charcoal, [x, satH / 2, d * 0.05], [sat, satH, d * 0.7]),
      cylinder(PROPS.steel, [x, satH * 0.34, d * 0.41], [sat * 0.32, sat * 0.32, 0.015], {
        turn: [Math.PI / 2, 0, 0],
      }),
      cylinder(PROPS.steel, [x, satH * 0.72, d * 0.41], [sat * 0.18, sat * 0.18, 0.015], {
        turn: [Math.PI / 2, 0, 0],
      }),
    );
  }
  return parts;
}
