/**
 * Hotels and pools: the Overnight's own pieces (`docs/design/LEISURE.md` §6).
 *
 * Same rules as every builder beside this one: parts in the object's own
 * space, X and Z from the middle of the footprint and Y up from its
 * underside, in the game's chunky matte kit, with colour from `PALETTE`,
 * `PROPS` and the hotel's own short list (`OVERNIGHT_COLOURS`). Nothing is
 * written on anything: a sign is a pictogram, the mark is the brand's own
 * drawing from Lane 11's bible.
 *
 * **Swappable on purpose.** Lane 31 is building the shared pool kit (W-06)
 * and the roof-park kit (W-11), and Lane 33 sources professional props for
 * the loungers, parasols and bar. Each piece here is one builder keyed by
 * one kind, so replacing it is one line in `registry.ts`, and nothing else
 * in the game knows how a pool or a lounger is drawn.
 *
 * Matching: `ref-lake-resort-pool.jpg` (cream parasols over grey-green
 * loungers, teal water, a timber deck), `ref-rooftop-pool-amphitheatre.jpg`
 * (the stepped deck, the planting along every edge, the pergola) and
 * `ref-tower-lobby-rooftop-pool.jpg` (pale paving, a glass rail, brass).
 */

import {
  OVERNIGHT_COLOURS as C,
  PALETTE,
  PROPS,
  brandById,
  type InteriorObjectDef,
} from '@roomate/content';
import { ball, box, cone, cylinder, decal, lightPool, round, type Part } from '../shapes.tsx';

/** The water and its edge. Coping all round, the water set just below it. */
export function pool(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const lip = 0.3;
  const top = h;
  const waterY = top - 0.06;
  const innerW = w - lip * 2;
  const innerD = d - lip * 2;
  const parts: Part[] = [
    /* The coping: four slabs of pale stone, a hand above the deck. */
    ...[-1, 1].map((side) =>
      box(PROPS.tilePale, [0, top / 2, (side * (d - lip)) / 2], [w, top, lip]),
    ),
    ...[-1, 1].map((side) =>
      box(PROPS.tilePale, [(side * (w - lip)) / 2, top / 2, 0], [lip, top, innerD]),
    ),
    /* The tiled band under the water line, then the water itself. */
    box(C.poolTile, [0, waterY / 2, 0], [innerW, waterY, innerD]),
    box(C.water, [0, waterY, 0], [innerW - 0.04, 0.02, innerD - 0.04]),
    /* The shallow end's step, lighter under the water, and the lane line. */
    box(C.waterLight, [-innerW / 2 + 0.45, waterY + 0.011, 0], [0.8, 0.004, innerD - 0.1], {
      surface: 'soft',
      opacity: 0.55,
    }),
    box(C.poolTile, [0.4, waterY + 0.012, 0], [innerW - 2.2, 0.003, 0.12], {
      surface: 'soft',
      opacity: 0.6,
    }),
    /* Underwater lights along the long sides: painted glow, brighter at night. */
    ...[-1, 1].flatMap((side) =>
      [-0.3, 0, 0.3].map((k) =>
        box(
          PROPS.glowCool,
          [k * innerW, waterY - 0.02, side * (innerD / 2 - 0.02)],
          [0.24, 0.05, 0.02],
          {
            surface: 'glow',
          },
        ),
      ),
    ),
  ];
  /* Ripples: soft light streaks laid on the water, staggered so they never line up. */
  for (let i = 0; i < 9; i += 1) {
    const x = ((i * 0.37) % 1) * (innerW - 1) - (innerW - 1) / 2;
    const z = ((i * 0.61) % 1) * (innerD - 0.8) - (innerD - 0.8) / 2;
    parts.push(
      box(C.waterLight, [x, waterY + 0.013, z], [0.9 + (i % 3) * 0.3, 0.003, 0.08], {
        surface: 'soft',
        opacity: 0.5,
      }),
    );
  }
  return parts;
}

/** Brushed steel steps over the coping, down into the water. */
export function poolLadder(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const parts: Part[] = [];
  for (const side of [-1, 1] as const) {
    const x = (side * w) / 2;
    parts.push(
      cylinder(PROPS.steel, [x, h * 0.75, -0.05], [0.025, 0.025, h * 0.5]),
      cylinder(PROPS.steel, [x, h, 0.08], [0.025, 0.025, 0.3], { turn: [Math.PI / 2, 0, 0] }),
      cylinder(PROPS.steel, [x, h * 0.4, 0.23], [0.025, 0.025, h * 0.8]),
    );
  }
  for (const y of [0.12, 0.3]) parts.push(box(PROPS.steel, [0, y, 0.23], [w, 0.03, 0.08]));
  return parts;
}

/** A rinse shower on a post by the pool: a steel column, a rose, a tray. */
export function poolShower(o: InteriorObjectDef): Part[] {
  const { height: h } = o;
  return [
    box(PROPS.tilePale, [0, 0.03, 0], [0.5, 0.06, 0.5]),
    cylinder(PROPS.steel, [0, h / 2, 0], [0.04, 0.05, h]),
    cylinder(PROPS.steel, [0, h - 0.04, 0.16], [0.03, 0.03, 0.32], { turn: [Math.PI / 2, 0, 0] }),
    cylinder(PROPS.steel, [0, h - 0.08, 0.3], [0.1, 0.06, 0.05]),
    cylinder(C.brass, [0, h * 0.5, 0.06], [0.03, 0.03, 0.05], { turn: [Math.PI / 2, 0, 0] }),
  ];
}

/**
 * The pool rules on a post, drawn: a swimmer in waves on one panel and a
 * diver crossed through on the other. No words in any language.
 */
export function poolSign(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const panel = w * 0.9;
  const y = h - panel / 2 - 0.08;
  return [
    cylinder(C.bronze, [0, (h - panel) / 2, 0], [0.035, 0.04, h - panel]),
    box(C.bronze, [0, y, 0], [panel + 0.06, panel + 0.06, 0.04]),
    box(PALETTE.trimWhite, [0, y, 0.025], [panel, panel, 0.02]),
    /* The ring and the bar through it. */
    cylinder(PALETTE.fabric, [0, y, 0.04], [panel * 0.36, panel * 0.36, 0.012], {
      turn: [Math.PI / 2, 0, 0],
    }),
    cylinder(PALETTE.trimWhite, [0, y, 0.048], [panel * 0.29, panel * 0.29, 0.012], {
      turn: [Math.PI / 2, 0, 0],
    }),
    /* The diver: a head and an arched body, mid-dive. */
    ball(PROPS.charcoal, [-panel * 0.12, y + panel * 0.12, 0.06], 0.035),
    box(PROPS.charcoal, [0.0, y + 0.0, 0.06], [panel * 0.36, 0.035, 0.012], { turn: [0, 0, -0.6] }),
    box(PALETTE.fabric, [0, y, 0.066], [panel * 0.62, 0.04, 0.012], { turn: [0, 0, 0.78] }),
    /* Waves along the bottom of the panel. */
    ...[-1, 0, 1].map((k) =>
      box(C.water, [k * panel * 0.25, y - panel * 0.38, 0.05], [panel * 0.2, 0.025, 0.012], {
        turn: [0, 0, k % 2 === 0 ? 0.3 : -0.3],
      }),
    ),
  ];
}

/**
 * A lounger: a bronze frame on four feet, a cushion, the back raised at
 * the head end (−z), and a folded towel across the foot.
 */
export function lounger(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const seat = h * 0.62;
  const back = 0.62;
  const parts: Part[] = [
    box(C.bronze, [0, seat - 0.05, 0.12], [w, 0.06, d - back + 0.1]),
    round(C.cushion, [0, seat, 0.12], [w - 0.06, 0.09, d - back]),
    /* The raised back, tilted up at the head end. */
    box(C.bronze, [0, seat + 0.12, -d / 2 + back / 2], [w, 0.05, back], {
      turn: [0.55, 0, 0],
    }),
    round(C.cushion, [0, seat + 0.17, -d / 2 + back / 2 + 0.03], [w - 0.06, 0.08, back - 0.06], {
      turn: [0.55, 0, 0],
    }),
    /* A towel over the foot, white with a stripe. */
    box(C.towel, [0, seat + 0.06, d / 2 - 0.3], [w - 0.02, 0.03, 0.36]),
    box(C.towelStripe, [0, seat + 0.077, d / 2 - 0.3], [w - 0.01, 0.006, 0.07]),
  ];
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      parts.push(
        box(
          C.bronze,
          [(sx * (w - 0.08)) / 2, (seat - 0.08) / 2, sz * (d / 2 - 0.12)],
          [0.05, seat - 0.08, 0.05],
        ),
      );
    }
  }
  return parts;
}

/** A market parasol: a cream canopy in eight panels on a timber pole and a stone base. */
export function parasol(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  return [
    cylinder(PROPS.applianceShade, [0, 0.06, 0], [0.2, 0.24, 0.12]),
    cylinder(PALETTE.woodWarm, [0, h / 2, 0], [0.035, 0.035, h]),
    cone(C.canvas, [0, h - 0.18, 0], [r, 0.42]),
    /* The valance: a short drop at the canopy's edge. */
    cylinder(C.canvas, [0, h - 0.42, 0], [r * 0.98, r, 0.1]),
    ball(PALETTE.woodWarm, [0, h + 0.05, 0], 0.05),
  ];
}

/** A towel cart: a slatted timber stand, three shelves of rolled towels. */
export function towelStack(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [];
  for (const sx of [-1, 1] as const) {
    parts.push(box(C.deck, [(sx * (w - 0.05)) / 2, h / 2, 0], [0.05, h, d]));
  }
  const shelves = 3;
  for (let i = 0; i < shelves; i += 1) {
    const y = 0.08 + (i * (h - 0.16)) / (shelves - 1);
    parts.push(box(C.deck, [0, y, 0], [w - 0.06, 0.03, d - 0.04]));
    if (i === shelves - 1) continue;
    const rolls = Math.max(2, Math.floor((w - 0.1) / 0.22));
    for (let k = 0; k < rolls; k += 1) {
      const x = -((rolls - 1) * 0.22) / 2 + k * 0.22;
      const colour = (k + i) % 3 === 0 ? C.towelStripe : C.towel;
      parts.push(
        cylinder(colour, [x, y + 0.1, 0], [0.09, 0.09, d - 0.1], { turn: [Math.PI / 2, 0, 0] }),
      );
    }
  }
  /* The folded pile on top, square and white. */
  parts.push(box(C.towel, [0, h + 0.05, 0], [w * 0.6, 0.1, d * 0.7]));
  return parts;
}

/**
 * The stepped timber deck people sit on, facing the pool: three tiers
 * rising to the south (+z), a light strip under each nose.
 */
export function deckSteps(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const tiers = 3;
  const run = d / tiers;
  const rise = h / tiers;
  const parts: Part[] = [];
  for (let i = 0; i < tiers; i += 1) {
    const top = rise * (i + 1);
    const z = -d / 2 + run * i + (d - run * i) / 2;
    parts.push(box(C.deck, [0, top / 2, z], [w, top, d - run * i]));
    /* Board joints across the tread, and the warm strip under the nose. */
    for (let k = 1; k < 4; k += 1) {
      parts.push(
        box(
          PALETTE.woodWarm,
          [0, top + 0.002, -d / 2 + run * i + (k * run) / 4],
          [w, 0.004, 0.02],
          {
            surface: 'floor',
          },
        ),
      );
    }
    parts.push(
      box(PROPS.glowWarm, [0, top - 0.05, -d / 2 + run * i - 0.005], [w - 0.2, 0.025, 0.01], {
        surface: 'glow',
      }),
    );
  }
  /* A planter cut into the east end of the top tier. */
  parts.push(
    box(C.bronze, [w / 2 - 0.5, h + 0.15, d / 2 - run / 2], [0.9, 0.3, run - 0.2]),
    ball(PROPS.leaf, [w / 2 - 0.5, h + 0.45, d / 2 - run / 2], 0.34, { surface: 'leaf' }),
    ball(PROPS.leafDeep, [w / 2 - 0.7, h + 0.4, d / 2 - run / 2 + 0.1], 0.24, { surface: 'leaf' }),
  );
  return parts;
}

/**
 * A planted bed in a bronze-capped stone kerb: soil, a row of clipped
 * shrubs, tall grasses and a few flowers. A placeholder for Lane 28's
 * planting library, laid out so its plants can be swapped in by position.
 */
export function planterBed(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [
    box(C.stone, [0, h / 2, 0], [w, h, d]),
    box(C.bronze, [0, h + 0.01, 0], [w + 0.02, 0.02, d + 0.02]),
    box(PALETTE.shadow, [0, h + 0.015, 0], [w - 0.12, 0.02, d - 0.12]),
  ];
  const long = Math.max(w, d);
  const alongX = w >= d;
  const count = Math.max(2, Math.round(long / 0.55));
  for (let i = 0; i < count; i += 1) {
    const t = -long / 2 + 0.3 + (i * (long - 0.6)) / Math.max(1, count - 1);
    const across = ((i * 0.37) % 1) * 0.3 - 0.15;
    const x = alongX ? t : across * Math.min(1, w);
    const z = alongX ? across * Math.min(1, d) : t;
    const kind = i % 3;
    if (kind === 0) {
      parts.push(ball(PROPS.leafDeep, [x, h + 0.22, z], 0.26, { surface: 'leaf' }));
    } else if (kind === 1) {
      parts.push(
        cone(PROPS.leaf, [x, h + 0.35, z], [0.14, 0.7], { surface: 'leaf' }),
        cone(C.cushion, [x + 0.08, h + 0.28, z + 0.05], [0.1, 0.55], { surface: 'leaf' }),
      );
    } else {
      parts.push(
        ball(PROPS.leaf, [x, h + 0.18, z], 0.2, { surface: 'leaf' }),
        ball(i % 2 === 0 ? PALETTE.accent : PROPS.cushion, [x, h + 0.36, z], 0.05),
      );
    }
  }
  return parts;
}

/** A square of lawn on the roof: green turf with a darker mown stripe. */
export function lawn(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  const parts: Part[] = [decal(PROPS.leaf, [0, 0.009, 0], [w, d], { surface: 'floor' })];
  for (let i = 0; i < Math.floor(w / 0.8); i += 2) {
    parts.push(
      decal(PROPS.leafDeep, [-w / 2 + 0.4 + i * 0.8, 0.012, 0], [0.8, d], {
        surface: 'soft',
        opacity: 0.35,
      }),
    );
  }
  return parts;
}

/** A timber pergola: four posts, two beams and a run of slats overhead. */
export function pergola(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const parts: Part[] = [];
  for (const sx of [-1, 1] as const) {
    /* Posts on the open (south) side only; the back rests on the wall. */
    parts.push(box(C.deck, [(sx * (w - 0.16)) / 2, h / 2, d / 2 - 0.1], [0.16, h, 0.16]));
    parts.push(box(C.deck, [(sx * (w - 0.16)) / 2, h - 0.08, 0], [0.14, 0.14, d]));
  }
  parts.push(box(C.deck, [0, h - 0.06, d / 2 - 0.1], [w, 0.16, 0.14]));
  const slats = Math.floor(w / 0.45);
  for (let i = 0; i <= slats; i += 1) {
    parts.push(box(C.deck, [-w / 2 + (i * w) / slats, h + 0.04, 0], [0.06, 0.08, d]));
  }
  return parts;
}

/** A glass balustrade on a parapet: bronze posts, a glass pane, a brass cap. */
export function glassRail(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const alongX = w >= d;
  const long = alongX ? w : d;
  const parts: Part[] = [
    box(PROPS.glass, [0, h / 2, 0], alongX ? [w, h, 0.02] : [0.02, h, d], {
      surface: 'soft',
      opacity: 0.35,
    }),
    box(C.brass, [0, h, 0], alongX ? [w, 0.04, 0.06] : [0.06, 0.04, d]),
  ];
  const posts = Math.max(1, Math.floor(long / 1.4));
  for (let i = 0; i <= posts; i += 1) {
    const t = -long / 2 + (i * long) / posts;
    parts.push(box(C.bronze, alongX ? [t, h / 2, 0] : [0, h / 2, t], [0.04, h, 0.04]));
  }
  return parts;
}

/** A bank of changing-room lockers, each door with a brass number plate and a key. */
export function locker(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const columns = Math.max(2, Math.round(w / 0.4));
  const parts: Part[] = [box(PROPS.applianceShade, [0, h / 2, 0], [w, h, d])];
  const colW = w / columns;
  for (let c = 0; c < columns; c += 1) {
    const x = -w / 2 + colW * (c + 0.5);
    for (const half of [0.25, 0.75]) {
      parts.push(
        box(
          c % 2 === 0 ? C.marble : PROPS.applianceWhite,
          [x, h * half, d / 2 + 0.005],
          [colW - 0.03, h / 2 - 0.04, 0.01],
        ),
        box(C.brass, [x + colW * 0.25, h * half + 0.12, d / 2 + 0.012], [0.04, 0.05, 0.01]),
      );
    }
  }
  return parts;
}

/** The key-card encoder on the desk: a little machine with a lit slot. */
export function cardEncoder(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.charcoal, [0, h / 2, 0], [w, h, d]),
    box(PROPS.glowCool, [0, h + 0.002, d * 0.1], [w * 0.6, 0.004, 0.02], { surface: 'glow' }),
    box(C.glow, [w * 0.3, h * 0.6, d / 2 + 0.003], [0.03, 0.03, 0.006], { surface: 'glow' }),
    box(PALETTE.trimWhite, [-w * 0.1, h + 0.02, -d * 0.15], [w * 0.45, 0.004, 0.06]),
  ];
}

/** The reader beside a guest door: a dark plate with a light that goes green. */
export function cardReader(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.charcoal, [0, h / 2, 0], [w, h, d]),
    box(PROPS.leaf, [0, h * 0.78, d / 2 + 0.004], [w * 0.4, 0.02, 0.006], {
      surface: 'glow',
    }),
  ];
}

/** The housekeeping cart: linen in the top, towels on shelves, a bag on the end. */
export function housekeepingTrolley(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(PROPS.applianceShade, [0, h / 2, 0], [w * 0.7, h - 0.1, d]),
    box(C.towel, [-w * 0.1, h * 0.35, d / 2 + 0.01], [w * 0.5, 0.12, 0.02]),
    box(C.towelStripe, [-w * 0.1, h * 0.65, d / 2 + 0.01], [w * 0.5, 0.12, 0.02]),
    box(PROPS.linen, [0, h + 0.02, 0], [w * 0.68, 0.1, d - 0.06]),
    /* The laundry bag hanging on the end. */
    round(PROPS.linenBlue, [w * 0.42, h * 0.5, 0], [0.22, h * 0.7, d * 0.8]),
    ...[-1, 1].map((side) =>
      cylinder(PROPS.charcoal, [(side * w) / 3, 0.05, d / 2 - 0.08], [0.05, 0.05, 0.04], {
        turn: [0, 0, Math.PI / 2],
      }),
    ),
  ];
}

/** A hard-shell case standing on its wheels, handle up. */
export function suitcase(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    round(PROPS.linenDeep, [0, h / 2 + 0.03, 0], [w, h - 0.04, d]),
    box(PROPS.linenBlue, [0, h / 2 + 0.03, d / 2 + 0.002], [w * 0.9, 0.02, 0.004]),
    ...[-1, 1].map((side) =>
      box(PROPS.charcoal, [(side * w) / 4, h + 0.12, -d * 0.2], [0.02, 0.22, 0.02]),
    ),
    box(PROPS.charcoal, [0, h + 0.23, -d * 0.2], [w / 2 + 0.02, 0.03, 0.03]),
  ];
}

/** The do-not-disturb hanger on a door handle: a plum card with a cream moon, no words. */
export function doorHanger(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  return [
    box(C.plum, [0, h / 2, 0], [w, h, d]),
    box(C.glow, [0, h * 0.55, d / 2 + 0.002], [w * 0.5, w * 0.5, 0.004]),
  ];
}

/** A modern chandelier: a brass ring of warm globes, hung on a rod, a glow below. */
export function chandelier(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const r = w / 2;
  const parts: Part[] = [
    cylinder(C.brass, [0, h - 0.05, 0], [0.012, 0.012, 0.6]),
    cylinder(C.brass, [0, h * 0.45, 0], [r, r, 0.04]),
    ...lightPool(PROPS.glowWarm, [0, -(o.elevation ?? 0) + 0.01, 0], r * 2.2),
  ];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    parts.push(
      ball(PROPS.lampShade, [Math.cos(a) * r, h * 0.3, Math.sin(a) * r], 0.08, { surface: 'glow' }),
    );
  }
  parts.push(ball(PROPS.lampShade, [0, h * 0.2, 0], 0.11, { surface: 'glow' }));
  return parts;
}

/**
 * The Overnight's mark on the wall behind the desk, drawn from the brand
 * bible's own shapes (`brandById('the-overnight').mark`: a bed seen from
 * the foot, two pillows, a brass headboard) in the bible's own colours, on
 * a bronze plate. One drawing, read from one place: never redrawn here.
 * The name stays on the street front, in letters, where landmarks carry it.
 */
export function hotelEmblem(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const brand = brandById('the-overnight');
  const parts: Part[] = [box(C.bronze, [0, h / 2, 0], [w, h, d])];
  if (brand === undefined) return parts;
  const side = Math.min(w, h) * 0.9;
  const unit = side / 100;
  const face = d / 2;
  const fill: Readonly<Record<string, string>> = {
    primary: C.plum,
    secondary: C.brass,
    accent: C.glow,
    paper: C.towel,
    ink: C.bronze,
  };
  brand.mark.shapes.forEach((shape, i) => {
    if (shape.shape !== 'rect') return;
    const x = (shape.x + shape.w / 2 - 50) * unit;
    const y = h / 2 + (50 - (shape.y + shape.h / 2)) * unit;
    parts.push(
      box(
        fill[shape.fill] ?? C.brass,
        [x, y, face + 0.005 + i * 0.004],
        [shape.w * unit, shape.h * unit, 0.008],
        {
          surface: shape.fill === 'accent' ? 'glow' : 'solid',
        },
      ),
    );
  });
  return parts;
}

/** A runner or a rug in the hotel's deep red, with a brass-coloured border. */
export function carpet(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d } = o;
  return [
    decal(C.carpet, [0, 0.009, 0], [w, d], { surface: 'floor' }),
    decal(C.brass, [0, 0.011, 0], [w - 0.14, d - 0.14], { surface: 'floor' }),
    decal(C.carpet, [0, 0.013, 0], [w - 0.22, d - 0.22], { surface: 'floor' }),
  ];
}

/**
 * The hotel's front desk: cream stone fluted along the front, a brass kick
 * band and rail, a dark bronze top, a working shelf behind, two screens.
 * The guest's side is +z, the staff's −z, as every counter in the game.
 */
export function hotelDesk(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = 0.06;
  const parts: Part[] = [
    round(C.stone, [0, (h - top) / 2, 0], [w, h - top, d]),
    box(C.brass, [0, 0.06, d / 2 + 0.005], [w, 0.12, 0.02]),
    box(C.brass, [0, h * 0.78, d / 2 + 0.008], [w, 0.035, 0.02]),
    round(C.bronze, [0, h - top / 2, 0.02], [w + 0.08, top, d + 0.12]),
    box(PROPS.woodPale, [0, h * 0.72, -d / 2 - 0.12], [w * 0.92, 0.04, 0.26]),
  ];
  const flutes = Math.floor(w / 0.18);
  for (let i = 1; i < flutes; i += 1) {
    parts.push(
      box(C.marble, [-w / 2 + (i * w) / flutes, h * 0.42, d / 2 + 0.006], [0.05, h * 0.62, 0.012]),
    );
  }
  for (const x of [-w * 0.22, w * 0.3]) {
    parts.push(
      box(PROPS.charcoal, [x, h + 0.12, -d * 0.12], [0.04, 0.16, 0.04]),
      box(PROPS.charcoal, [x, h + 0.3, -d * 0.1], [0.46, 0.3, 0.04]),
      box(PROPS.screen, [x, h + 0.3, -d * 0.1 + 0.025], [0.4, 0.24, 0.01], { surface: 'glow' }),
    );
  }
  return parts;
}
