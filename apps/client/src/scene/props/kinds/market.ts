/**
 * The market hall's stalls, each its own build (founder, 16 December: no
 * place re-uses another's parts). A greengrocer under a green-striped
 * awning, a fishmonger's ice bed on white tile, a baker's shelves of loaves
 * and baskets, a flower stand of tiered buckets, a spice stall of open
 * sacks heaped in cones, and a cheese counter under glass with wheels on
 * the shelf behind. Every stall carries chalk price tags on its goods.
 *
 * Each faces +Z, the customer's side. Width and depth come from the object;
 * the stall fills them. Nothing here names a real trader or a real brand.
 */

import { PALETTE, PROPS, type InteriorObjectDef } from '@roomate/content';
import { ball, box, cone, cylinder, round, type Part } from '../shapes.tsx';

const CHALK = '#2b2f2c';
const TAG = '#f4efe2';
const POST = '#6b4a32';

/** A chalk price tag on a pin, stuck into the goods at `at`, facing the aisle. */
function tag(x: number, y: number, z: number): Part[] {
  return [
    box(POST, [x, y - 0.06, z], [0.008, 0.12, 0.008]),
    box(CHALK, [x, y, z + 0.005], [0.11, 0.07, 0.01]),
    box(TAG, [x, y + 0.008, z + 0.011], [0.07, 0.012, 0.002]),
  ];
}

/** Four posts and a sloping awning in stripes of two colours, the stall's roof. */
function awning(w: number, d: number, h: number, a: string, b: string): Part[] {
  const parts: Part[] = [];
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05])
    for (const z of [-d / 2 + 0.05, d / 2 - 0.05])
      parts.push(box(POST, [x, h / 2, z], [0.06, h, 0.06]));
  const stripes = Math.max(4, Math.round(w / 0.3));
  for (let i = 0; i < stripes; i += 1) {
    const x = -w / 2 + (i + 0.5) * (w / stripes);
    parts.push(
      box(i % 2 === 0 ? a : b, [x, h + 0.08, 0.05], [w / stripes, 0.02, d + 0.3], {
        turn: [0.2, 0, 0],
      }),
    );
    /* The scalloped valance hanging off the front edge. */
    parts.push(
      round(i % 2 === 0 ? a : b, [x, h - 0.12, d / 2 + 0.2], [w / stripes - 0.01, 0.2, 0.02]),
    );
  }
  return parts;
}

/** The trader's own sign over the stall: a painted board, no words a player could misread. */
function board(w: number, y: number, z: number, ground: string, ink: string): Part[] {
  return [
    round(ground, [0, y, z], [Math.min(w * 0.6, 1.6), 0.3, 0.04]),
    box(ink, [0, y + 0.03, z + 0.022], [Math.min(w * 0.4, 1.0), 0.06, 0.004]),
    box(ink, [0, y - 0.06, z + 0.022], [Math.min(w * 0.25, 0.6), 0.03, 0.004]),
  ];
}

/** The greengrocer: tilted crates of fruit and veg under a green-and-white awning. */
export function produceStall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  /* In a shop it is a display and no taller than whoever buys from it: no awning, no scale. */
  const roofed = o.height > 1.6;
  const parts: Part[] = roofed ? [...awning(w, d, 2.3, '#3f7a3a', '#f3efe2')] : [];
  parts.push(box(PALETTE.woodWarm, [0, 0.35, 0], [w - 0.1, 0.7, d - 0.2]));
  const produce = ['#d64545', '#f28c28', '#f2d43a', '#6ba539', '#3f7a3a', '#7a2e4a', '#e9e1c8'];
  const crates = Math.max(3, Math.floor((w - 0.2) / 0.55));
  for (let row = 0; row < 2; row += 1)
    for (let i = 0; i < crates; i += 1) {
      const x = -w / 2 + 0.15 + (i + 0.5) * ((w - 0.3) / crates);
      const z = row === 0 ? d * 0.18 : -d * 0.12;
      const y = 0.78 + row * 0.18;
      parts.push(
        box(PROPS.woodPale, [x, y, z], [0.5, 0.14, 0.4], { turn: [0.25, 0, 0] }),
        round(
          produce[(i * 3 + row) % produce.length] ?? PROPS.leaf,
          [x, y + 0.08, z],
          [0.44, 0.08, 0.34],
          { turn: [0.25, 0, 0] },
        ),
      );
      if (row === 0) parts.push(...tag(x + 0.12, y + 0.2, z + 0.2));
    }
  if (!roofed) return parts;
  /* The hanging scale and a stack of paper bags at the end. */
  parts.push(
    box(PROPS.steel, [w / 2 - 0.4, 1.7, d / 2 - 0.2], [0.01, 0.6, 0.01]),
    cylinder(PROPS.steel, [w / 2 - 0.4, 1.35, d / 2 - 0.2], [0.14, 0.12, 0.08]),
    box('#c9a06d', [-w / 2 + 0.3, 1.0, -d / 2 + 0.25], [0.3, 0.2, 0.2]),
  );
  parts.push(...board(w, 2.05, d / 2 + 0.05, '#3f7a3a', '#f3efe2'));
  return parts;
}

/** The fishmonger: white-tiled counter, a bed of ice with the catch laid on it, lemons. */
export function fishStall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [
    box('#f2f4f4', [0, 0.45, 0], [w - 0.1, 0.9, d - 0.2]),
    box('#d9e8ee', [0, 0.95, 0.05], [w - 0.2, 0.1, d - 0.4], { surface: 'gloss' }),
  ];
  /* The tiles on the front, in courses. */
  for (let r = 0; r < 6; r += 1)
    parts.push(box('#c8d4d8', [0, 0.1 + r * 0.15, d / 2 - 0.09], [w - 0.1, 0.008, 0.005]));
  const fish = ['#9fb1bd', '#c7a9a0', '#7f8f98', '#d6c3a8'];
  const n = Math.max(4, Math.floor((w - 0.4) / 0.32));
  for (let i = 0; i < n; i += 1) {
    const x = -w / 2 + 0.3 + i * ((w - 0.6) / (n - 1));
    for (const z of [-0.12, 0.18]) {
      parts.push(
        round(
          fish[(i + (z > 0 ? 1 : 0)) % fish.length] ?? '#9fb1bd',
          [x, 1.03, z],
          [0.08, 0.05, 0.3],
          {
            turn: [0, 0.3 * (i % 2 === 0 ? 1 : -1), 0],
          },
        ),
      );
    }
    if (i % 2 === 0)
      parts.push(ball('#f2d43a', [x + 0.1, 1.04, 0.4], 0.035), ...tag(x, 1.15, 0.45));
  }
  /* The blue-and-white canopy, short, and the steel rail with the scale. */
  parts.push(...awning(w, d, 2.2, '#2d5d8a', '#f2f4f4'));
  parts.push(
    box(PROPS.steel, [0, 1.25, -d / 2 + 0.2], [w - 0.4, 0.03, 0.03], { surface: 'gloss' }),
    box(PROPS.applianceWhite, [w / 2 - 0.4, 1.12, -d / 2 + 0.35], [0.3, 0.12, 0.25]),
  );
  parts.push(...board(w, 1.95, d / 2 + 0.05, '#2d5d8a', '#f2f4f4'));
  return parts;
}

/** The baker: open shelves of loaves behind, baskets of rolls on the counter, a cream canopy. */
export function breadStall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [box(PALETTE.woodWarm, [0, 0.45, d * 0.15], [w - 0.1, 0.9, d * 0.5])];
  /* The shelves behind, three of them, loaves standing on each. */
  parts.push(box(POST, [0, 1.1, -d / 2 + 0.12], [w - 0.2, 2.2, 0.04]));
  for (const y of [0.9, 1.35, 1.8]) {
    parts.push(box(PROPS.woodPale, [0, y, -d / 2 + 0.3], [w - 0.3, 0.04, 0.36]));
    for (let i = 0; i < Math.floor((w - 0.5) / 0.28); i += 1) {
      const x = -w / 2 + 0.35 + i * 0.28;
      parts.push(
        round(i % 3 === 0 ? '#9a5a2c' : '#c98a4b', [x, y + 0.08, -d / 2 + 0.3], [0.22, 0.12, 0.14]),
      );
    }
  }
  /* Baskets of rolls along the counter, a tag in each. */
  for (let i = 0; i < Math.floor((w - 0.4) / 0.5); i += 1) {
    const x = -w / 2 + 0.45 + i * 0.5;
    parts.push(
      cylinder('#b98a52', [x, 0.98, d * 0.2], [0.2, 0.16, 0.14]),
      ball('#d9a35e', [x - 0.06, 1.06, d * 0.2], 0.06),
      ball('#c98a4b', [x + 0.06, 1.06, d * 0.22], 0.06),
      ...tag(x + 0.12, 1.16, d * 0.2 + 0.12),
    );
  }
  parts.push(box('#f0e2c2', [0, 2.3, 0], [w, 0.04, d + 0.2]));
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05])
    parts.push(box(POST, [x, 1.15, d / 2 - 0.1], [0.06, 2.3, 0.06]));
  parts.push(...board(w, 2.1, d / 2 + 0.02, '#f0e2c2', '#7a4a26'));
  return parts;
}

/** The flower stand: a stepped stand of zinc buckets, each a bunch of one colour, no roof. */
export function flowerStall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [];
  const blooms = ['#e85d75', '#f7a8b8', '#f2d43a', '#ffffff', '#b48ad0', '#f28c28', '#d64545'];
  const steps = 3;
  for (let s = 0; s < steps; s += 1) {
    const z = d / 2 - 0.3 - s * ((d - 0.4) / steps);
    const y = 0.15 + s * 0.3;
    parts.push(box('#5c6b5e', [0, y / 2, z], [w - 0.1, y, (d - 0.4) / steps]));
    const n = Math.floor((w - 0.2) / 0.36);
    for (let i = 0; i < n; i += 1) {
      const x = -w / 2 + 0.28 + i * 0.36;
      const colour = blooms[(i + s * 2) % blooms.length] ?? '#ffffff';
      parts.push(
        cylinder('#a9b2b6', [x, y + 0.14, z], [0.13, 0.1, 0.28], { surface: 'gloss' }),
        cylinder(PROPS.leafDeep, [x, y + 0.42, z], [0.08, 0.04, 0.3]),
        ball(colour, [x, y + 0.6, z], 0.14, { scale: [1, 0.7, 1] }),
      );
      if (s === 0 && i % 2 === 0) parts.push(...tag(x, y + 0.34, z + 0.14));
    }
  }
  /* The wrapping table at one end: brown paper on a roll and string. */
  parts.push(
    box(POST, [w / 2 - 0.35, 0.45, -d / 2 + 0.3], [0.6, 0.9, 0.5]),
    cylinder('#c9a06d', [w / 2 - 0.35, 0.95, -d / 2 + 0.3], [0.05, 0.05, 0.55], {
      turn: [0, 0, Math.PI / 2],
    }),
  );
  return parts;
}

/** The spice stall: open sacks with their tops rolled down, each heaped to a cone of colour. */
export function spiceStall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [...awning(w, d, 2.25, '#b8432e', '#e9c46a')];
  const spices = ['#b8432e', '#e9a23b', '#c4b04a', '#7a3b2e', '#d9c9a3', '#5b6b3a', '#e0622a'];
  const cols = Math.max(3, Math.floor((w - 0.2) / 0.45));
  for (let row = 0; row < 2; row += 1)
    for (let i = 0; i < cols; i += 1) {
      const x = -w / 2 + 0.25 + i * ((w - 0.5) / (cols - 1));
      const z = row === 0 ? d * 0.22 : -d * 0.12;
      const base = row === 0 ? 0 : 0.25;
      if (row === 1) parts.push(box(PROPS.woodPale, [x, base / 2, z], [0.42, base, 0.42]));
      parts.push(
        cylinder('#d9c9a3', [x, base + 0.22, z], [0.17, 0.19, 0.44]),
        cylinder('#c9b48a', [x, base + 0.44, z], [0.2, 0.19, 0.04]),
        cone(spices[(i * 2 + row) % spices.length] ?? '#b8432e', [x, base + 0.52, z], [0.16, 0.16]),
      );
      if (row === 0) parts.push(...tag(x + 0.1, 0.62, z + 0.2));
    }
  /* Strings of dried chillies hung from the awning, and a brass scoop. */
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2])
    for (let k = 0; k < 6; k += 1)
      parts.push(ball('#9e2a1f', [x, 2.05 - k * 0.09, d / 2 - 0.08], 0.03));
  parts.push(...board(w, 2.0, d / 2 + 0.05, '#b8432e', '#e9c46a'));
  return parts;
}

/** The cheese counter: a glass case of cut wedges, whole wheels on the shelves behind, a slate. */
export function cheeseStall(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [
    box('#2f3b33', [0, 0.45, d * 0.15], [w - 0.1, 0.9, d * 0.5]),
    box('#e9e3d2', [0, 0.92, d * 0.15], [w - 0.15, 0.04, d * 0.5]),
    box('#dfe8ec', [0, 1.12, d * 0.15], [w - 0.2, 0.36, d * 0.45], {
      surface: 'glass',
      opacity: 0.35,
    }),
  ];
  const cheeses = ['#f2d48a', '#f5e9c8', '#e8b04a', '#fff4d6', '#d9a441'];
  const n = Math.max(4, Math.floor((w - 0.4) / 0.3));
  for (let i = 0; i < n; i += 1) {
    const x = -w / 2 + 0.3 + i * ((w - 0.6) / (n - 1));
    parts.push(
      box(cheeses[i % cheeses.length] ?? '#f2d48a', [x, 1.0, d * 0.15], [0.18, 0.1, 0.14], {
        turn: [0, 0.4, 0],
      }),
      ...tag(x, 1.08, d * 0.15 + 0.12),
    );
  }
  parts.push(box(POST, [0, 1.1, -d / 2 + 0.12], [w - 0.2, 2.2, 0.04]));
  for (const y of [1.0, 1.45, 1.9]) {
    parts.push(box(PALETTE.woodWarm, [0, y, -d / 2 + 0.3], [w - 0.3, 0.04, 0.36]));
    for (let i = 0; i < Math.floor((w - 0.5) / 0.4); i += 1)
      parts.push(
        cylinder(
          cheeses[(i + Math.round(y * 3)) % cheeses.length] ?? '#f2d48a',
          [-w / 2 + 0.4 + i * 0.4, y + 0.08, -d / 2 + 0.3],
          [0.16, 0.16, 0.12],
        ),
      );
  }
  parts.push(...board(w, 2.35, -d / 2 + 0.16, '#2f3b33', '#e9e3d2'));
  return parts;
}

/** Empty crates stacked by a stall, the way a market is never cleared. */
export function crateStack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [];
  const layers = Math.max(1, Math.round(h / 0.3));
  for (let l = 0; l < layers; l += 1) {
    const turn = l % 2 === 0 ? 0 : 0.12;
    parts.push(box(PROPS.woodPale, [0, 0.15 + l * 0.3, 0], [w, 0.28, d], { turn: [0, turn, 0] }));
    parts.push(box('#b08a5a', [0, 0.15 + l * 0.3, d / 2 + 0.005], [w * 0.6, 0.08, 0.01]));
  }
  return parts;
}
