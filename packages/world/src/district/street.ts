/**
 * The furniture that stands on a street, built from the district's own kit.
 *
 * `docs/refs/props/sheet-05-road.png` is a tile set, and a tile set is the
 * wrong half of it for us: this city already lays its roads as one slab per
 * carriageway with the paint instanced on top (`streetParts` in `kit.ts`),
 * and swapping that for tiles would be re-architecting a city that works.
 * The valuable half is what stands on the road — the signal, the bollard,
 * the barrier, the bump, the blank signs, the drain and the kerb's own edge
 * — and that is what this file is.
 *
 * **Form from the sheet, colour from us.** Proportion, chunkiness and level
 * of detail are the sheet's. Every hex is `packages/content/src/palette.ts`,
 * because `CLAUDE.md` §5 makes the founder's palette rule one and that sheet
 * is brighter and more saturated than Market Row has ever been.
 *
 * **It adds no material, and it costs three draw calls.** A batch is a
 * shape and a material (`districtMaterials.ts`), not a part, so every piece
 * below is built out of shapes the street already uploads — the chamfered
 * box, the blob, the hipped wedge and the flat box — with its colour
 * carried per instance. But `DistrictView.tsx` draws the ground and the
 * streaming kit as two separate groups, and a batch used in both is two
 * meshes and two calls. The ground was one mesh of flat boxes; with this
 * furniture in it, it is four. Three calls out of the fourteen the street
 * had spare. The commit that first wrote this file said the furniture was
 * free, and `apps/client/src/world/streetFurniture.test.ts` now holds the
 * real number instead.
 *
 * Pure data, like the rest of the kit: no three.js, no RNG, no clock. The
 * same layout gives the same street on every device.
 */

import {
  BOLLARD,
  HYDRANT,
  KERB_EDGE,
  ROAD_BARRIER,
  ROAD_DRAIN,
  ROAD_GROUND,
  ROAD_SIGN,
  SPEED_BUMP,
  STREET_FURNITURE_PLACEMENT as PLACE,
  STREET_PAINT,
  STREET_POSTBOX,
  TRAFFIC_LIGHT,
} from '@roomate/content';
import { districtCrossings, onRuler, type KitInstance, type KitPart } from './kit.js';
import type { DistrictLayout, Rect, StreetSegment } from './types.js';

/** Where a piece of furniture stands and which way it looks. */
export interface Anchor {
  readonly x: number;
  readonly z: number;
  /** Radians about Y. The piece's front faces this way. */
  readonly rotationY: number;
}

/** Across the piece's front, up, and out of its front. Metres. */
interface Local {
  readonly u: number;
  readonly y: number;
  readonly v: number;
}

interface Size {
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
}

/**
 * One box of a piece, placed in the piece's own frame.
 *
 * The same two axes the kit uses for a building and for a bench: `u` runs
 * across the front and `v` out of it, so a slot is in the front of a
 * postbox rather than through its side however the pavement is turned.
 */
function piece(
  part: KitPart,
  anchor: Anchor,
  at: Local,
  size: Size,
  colour: string,
  tiltX = 0,
): KitInstance {
  const sin = Math.sin(anchor.rotationY);
  const cos = Math.cos(anchor.rotationY);
  return {
    part,
    x: anchor.x + at.u * cos + at.v * sin,
    y: at.y,
    z: anchor.z - at.u * sin + at.v * cos,
    rotationY: anchor.rotationY,
    tiltX,
    ...size,
    colour,
  };
}

/** The way something on the pavement looks when it faces the carriageway. */
function facing(outX: number, outZ: number): number {
  return Math.atan2(outX, outZ);
}

/**
 * A signal: a post, a head and three lenses standing proud of it.
 *
 * The lenses are ordinary lit-by-the-sun boxes rather than the night
 * `glow` batch, because a signal's lenses are coloured by day as well —
 * and a day frame does not draw the glow mesh at all.
 */
function trafficLight(anchor: Anchor): KitInstance[] {
  const t = TRAFFIC_LIGHT;
  const lensV = t.headDepth / 2 + t.lensProud / 2;
  const lenses: readonly { readonly step: number; readonly colour: string }[] = [
    { step: 1, colour: STREET_PAINT.stop },
    { step: 0, colour: STREET_PAINT.amber },
    { step: -1, colour: STREET_PAINT.go },
  ];
  return [
    piece(
      'post',
      anchor,
      { u: 0, y: t.baseHeight / 2, v: 0 },
      { sx: t.baseWidth, sy: t.baseHeight, sz: t.baseWidth },
      STREET_PAINT.post,
    ),
    piece(
      'post',
      anchor,
      { u: 0, y: t.postHeight / 2, v: 0 },
      { sx: t.postThick, sy: t.postHeight, sz: t.postThick },
      STREET_PAINT.post,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: t.headY, v: 0 },
      { sx: t.headWidth, sy: t.headHeight, sz: t.headDepth },
      STREET_PAINT.dark,
    ),
    ...lenses.map((lens) =>
      piece(
        'sign',
        anchor,
        { u: 0, y: t.headY + lens.step * t.lensStep, v: lensV },
        { sx: t.lens, sy: t.lens, sz: t.lensProud },
        lens.colour,
      ),
    ),
  ];
}

/** A bollard: a short post, a narrower cap and a band round the neck. */
function bollard(anchor: Anchor): KitInstance[] {
  const b = BOLLARD;
  const shaft = b.height - b.capHeight;
  return [
    piece(
      'post',
      anchor,
      { u: 0, y: shaft / 2, v: 0 },
      { sx: b.thick, sy: shaft, sz: b.thick },
      STREET_PAINT.post,
    ),
    piece(
      'post',
      anchor,
      { u: 0, y: shaft + b.capHeight / 2, v: 0 },
      { sx: b.thick - b.capInset, sy: b.capHeight, sz: b.thick - b.capInset },
      STREET_PAINT.post,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: b.bandY, v: 0 },
      {
        sx: b.thick + b.bandProud,
        sy: b.bandHeight,
        sz: b.thick + b.bandProud,
      },
      STREET_PAINT.metal,
    ),
  ];
}

export type SignFace = 'round' | 'triangle';

/**
 * A blank sign on a post, round or triangular.
 *
 * Blank is the point. The sheet's signs carry nothing and neither do
 * these: a glyph cut into geometry is a language, and a language is a
 * country. The round face is the district's own blob — a twenty-faced
 * solid squashed flat reads as a disc at any distance a player sees it
 * from — and the triangle is the hipped roof shape stood on end, which is
 * a shape the street already uploads.
 */
function roadSign(anchor: Anchor, face: SignFace): KitInstance[] {
  const s = ROAD_SIGN;
  const post = [
    piece(
      'post',
      anchor,
      { u: 0, y: s.baseHeight / 2, v: 0 },
      { sx: s.baseWidth, sy: s.baseHeight, sz: s.baseWidth },
      STREET_PAINT.post,
    ),
    piece(
      'post',
      anchor,
      { u: 0, y: s.postHeight / 2, v: 0 },
      { sx: s.postThick, sy: s.postHeight, sz: s.postThick },
      STREET_PAINT.post,
    ),
  ];
  if (face === 'round') {
    return [
      ...post,
      piece(
        'dome',
        anchor,
        { u: 0, y: s.faceY, v: 0 },
        { sx: s.roundRim, sy: s.roundRim, sz: s.plateDepth },
        /* The dark, not the post's grey-green: a ring the colour of the
           pole it stands on is not a ring anybody sees. */
        STREET_PAINT.dark,
      ),
      piece(
        'dome',
        anchor,
        { u: 0, y: s.faceY, v: s.faceProud },
        { sx: s.roundFace, sy: s.roundFace, sz: s.plateDepth },
        STREET_PAINT.pale,
      ),
    ];
  }
  return [
    ...post,
    piece(
      'wedge',
      anchor,
      { u: 0, y: s.faceY, v: 0 },
      { sx: s.triWidth, sy: s.triHeight, sz: s.plateDepth },
      STREET_PAINT.warn,
    ),
    piece(
      'wedge',
      anchor,
      { u: 0, y: s.faceY - s.triHeight * 0.06, v: s.faceProud },
      {
        sx: s.triWidth * s.triFaceScale,
        sy: s.triHeight * s.triFaceScale,
        sz: s.plateDepth,
      },
      STREET_PAINT.pale,
    ),
  ];
}

/**
 * A works barrier: two striped rails on four splayed legs.
 *
 * The splay is the one thing on this sheet the kit could not have drawn a
 * month ago — a part tilts about its own across-axis, which is exactly the
 * way an A-frame's feet go, so the end of a barrier is an A and not a
 * ladder.
 */
function barrier(anchor: Anchor): KitInstance[] {
  const b = ROAD_BARRIER;
  const out: KitInstance[] = [];
  const stripe = b.width / b.stripes;
  for (const rail of [b.upperY, b.lowerY]) {
    for (let i = 0; i < b.stripes; i += 1) {
      out.push(
        piece(
          'sign',
          anchor,
          { u: -b.width / 2 + stripe * (i + 0.5), y: rail, v: 0 },
          { sx: stripe, sy: b.railHeight, sz: b.railDepth },
          i % 2 === 0 ? STREET_PAINT.warn : STREET_PAINT.pale,
        ),
      );
    }
  }
  for (const side of [-1, 1]) {
    for (const lean of [-1, 1]) {
      out.push(
        piece(
          'post',
          anchor,
          {
            u: side * (b.width / 2 - b.legThick),
            y: b.legHeight / 2,
            v: (lean * b.legSpread) / 2,
          },
          { sx: b.legThick, sy: b.legHeight, sz: b.legThick },
          STREET_PAINT.post,
          lean * b.legSplay,
        ),
      );
    }
    out.push(
      piece(
        'sign',
        anchor,
        {
          u: side * (b.width / 2 - b.legThick),
          y: b.upperY + b.railHeight / 2 + b.lampSize / 2,
          v: 0,
        },
        { sx: b.lampSize, sy: b.lampSize, sz: b.lampSize },
        STREET_PAINT.amber,
      ),
    );
  }
  return out;
}

/** A bump across a carriageway, in alternating bands. */
function speedBump(centre: { x: number; z: number }, axis: 'x' | 'z', span: number): KitInstance[] {
  const s = SPEED_BUMP;
  const across = Math.max(s.bandLength, span - s.inset * 2);
  const bands = Math.max(2, Math.round(across / s.bandLength));
  const band = across / bands;
  const out: KitInstance[] = [];
  for (let i = 0; i < bands; i += 1) {
    const offset = -across / 2 + band * (i + 0.5);
    const alongX = axis === 'x';
    out.push({
      part: 'sign',
      /* The bump lies across the street, so it runs along the other axis. */
      x: alongX ? centre.x : centre.x + offset,
      y: s.height / 2,
      z: alongX ? centre.z + offset : centre.z,
      rotationY: 0,
      tiltX: 0,
      sx: alongX ? s.depth : band,
      sy: s.height,
      sz: alongX ? band : s.depth,
      colour: i % 2 === 0 ? STREET_PAINT.dark : STREET_PAINT.amber,
    });
  }
  return out;
}

/** A drain in the gutter: a frame, a dark throat and a few grate bars. */
function drain(x: number, z: number): KitInstance[] {
  const d = ROAD_DRAIN;
  const flat = (y: number, sx: number, sz: number, colour: string): KitInstance => ({
    part: 'marking',
    x,
    y,
    z,
    rotationY: 0,
    tiltX: 0,
    sx,
    sy: 0.02,
    sz,
    colour,
  });
  const out = [
    flat(d.frameY, d.frame, d.frame, STREET_PAINT.metal),
    flat(d.grateY, d.inner, d.inner, STREET_PAINT.dark),
  ];
  const step = d.inner / (d.bars + 1);
  for (let i = 0; i < d.bars; i += 1) {
    out.push({
      part: 'marking',
      x,
      y: d.grateY + 0.004,
      z: z - d.inner / 2 + step * (i + 1),
      rotationY: 0,
      tiltX: 0,
      sx: d.inner,
      sy: 0.02,
      sz: d.barThick,
      colour: STREET_PAINT.metal,
    });
  }
  return out;
}

/** A manhole cover in the lane: a dark rim and a metal lid. */
function manhole(x: number, z: number): KitInstance[] {
  const g = ROAD_GROUND;
  const flat = (y: number, size: number, colour: string): KitInstance => ({
    part: 'marking',
    x,
    y,
    z,
    rotationY: 0,
    tiltX: 0,
    sx: size,
    sy: 0.02,
    sz: size,
    colour,
  });
  return [
    flat(g.manholeY, g.manholeSize, STREET_PAINT.dark),
    flat(g.manholeY + 0.004, g.manholeSize - g.manholeRim * 2, STREET_PAINT.metal),
  ];
}

/** A postbox: a pillar, a domed cap, a slot with a hood and a door. */
function postbox(anchor: Anchor): KitInstance[] {
  const p = STREET_POSTBOX;
  const face = p.bodyDepth / 2;
  return [
    piece(
      'sign',
      anchor,
      { u: 0, y: p.plinthHeight / 2, v: 0 },
      { sx: p.plinthWidth, sy: p.plinthHeight, sz: p.plinthWidth },
      STREET_PAINT.post,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: p.bodyHeight / 2, v: 0 },
      { sx: p.bodyWidth, sy: p.bodyHeight, sz: p.bodyDepth },
      STREET_PAINT.warn,
    ),
    piece(
      'dome',
      anchor,
      { u: 0, y: p.bodyHeight, v: 0 },
      { sx: p.capWidth, sy: p.capHeight * 2, sz: p.capWidth },
      STREET_PAINT.warn,
    ),
    /* The slot, and the hood over it that keeps the rain out. */
    piece(
      'sign',
      anchor,
      { u: 0, y: p.slotY, v: face + p.proud / 2 },
      { sx: p.slotWidth, sy: p.slotHeight, sz: p.proud },
      STREET_PAINT.dark,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: p.slotY + p.slotHeight / 2 + p.hoodHeight / 2, v: face + p.proud },
      { sx: p.slotWidth + 0.08, sy: p.hoodHeight, sz: p.proud * 2 },
      STREET_PAINT.dark,
    ),
    /* The collection door, a panel line rather than a hole. */
    piece(
      'sign',
      anchor,
      { u: 0, y: p.doorY, v: face + p.proud / 4 },
      { sx: p.doorWidth, sy: p.doorHeight, sz: p.proud / 2 },
      STREET_PAINT.dark,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: p.bandY, v: 0 },
      { sx: p.bodyWidth + p.proud, sy: p.bandHeight, sz: p.bodyDepth + p.proud },
      STREET_PAINT.pale,
    ),
  ];
}

/** A hydrant: a barrel, a flange, a bonnet, a top nut and two outlets. */
function hydrant(anchor: Anchor): KitInstance[] {
  const h = HYDRANT;
  const top = h.baseHeight + h.barrelHeight;
  return [
    piece(
      'sign',
      anchor,
      { u: 0, y: h.baseHeight / 2, v: 0 },
      { sx: h.baseWidth, sy: h.baseHeight, sz: h.baseWidth },
      STREET_PAINT.post,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: h.baseHeight + h.barrelHeight / 2, v: 0 },
      { sx: h.barrelWidth, sy: h.barrelHeight, sz: h.barrelWidth },
      STREET_PAINT.amber,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: h.flangeY, v: 0 },
      { sx: h.flangeWidth, sy: h.flangeHeight, sz: h.flangeWidth },
      STREET_PAINT.amber,
    ),
    piece(
      'dome',
      anchor,
      { u: 0, y: top, v: 0 },
      { sx: h.bonnetWidth, sy: h.bonnetHeight * 2, sz: h.bonnetWidth },
      STREET_PAINT.amber,
    ),
    piece(
      'sign',
      anchor,
      { u: 0, y: top + h.bonnetHeight / 2 + h.nutHeight / 2, v: 0 },
      { sx: h.nutWidth, sy: h.nutHeight, sz: h.nutWidth },
      STREET_PAINT.metal,
    ),
    ...[-1, 1].map((side) =>
      piece(
        'sign',
        anchor,
        {
          u: side * (h.barrelWidth / 2 + h.outletProud / 2),
          y: h.baseHeight + h.outletY,
          v: 0,
        },
        { sx: h.outletProud, sy: h.outletHeight, sz: h.outletWidth },
        STREET_PAINT.metal,
      ),
    ),
  ];
}

/**
 * The pale lip round the top of a block's pavement.
 *
 * One line, and the thing in `sheet-05-road.png` that separates what you
 * walk on from what you drive on before a drop of paint is laid. Four
 * boxes a block, flat, batched with the road.
 */
function kerbEdge(block: Rect, pavement: number, top: number): KitInstance[] {
  const k = KERB_EDGE;
  const minX = block.x - pavement;
  const maxX = block.x + block.width + pavement;
  const minZ = block.z - pavement;
  const maxZ = block.z + block.depth + pavement;
  const midX = (minX + maxX) / 2;
  const midZ = (minZ + maxZ) / 2;
  const y = top + k.proud / 2;
  const band = (x: number, z: number, sx: number, sz: number): KitInstance => ({
    part: 'marking',
    x,
    y,
    z,
    rotationY: 0,
    tiltX: 0,
    sx,
    sy: k.proud,
    sz,
    colour: STREET_PAINT.kerb,
  });
  return [
    band(midX, minZ + k.width / 2, maxX - minX, k.width),
    band(midX, maxZ - k.width / 2, maxX - minX, k.width),
    band(minX + k.width / 2, midZ, k.width, maxZ - minZ),
    band(maxX - k.width / 2, midZ, k.width, maxZ - minZ),
  ];
}

/** One nameable piece of street furniture. */
export type StreetPieceKind =
  'traffic-light' | 'bollard' | 'sign-round' | 'sign-triangle' | 'barrier' | 'postbox' | 'hydrant';

/**
 * One piece, built where it is told to stand.
 *
 * The layout places these itself below, but a piece is also the unit a
 * test can measure — `streetFurniture.test.ts` holds every one of them to
 * the height of the people walking past it, the way
 * `streetProps.test.ts` does for the bench and the bin.
 */
export function streetPiece(kind: StreetPieceKind, anchor: Anchor): readonly KitInstance[] {
  return onRuler(anchor, builtPiece(kind, anchor));
}

/** The piece in the kit's own metres, before the ruler is applied. */
function builtPiece(kind: StreetPieceKind, anchor: Anchor): readonly KitInstance[] {
  switch (kind) {
    case 'traffic-light':
      return trafficLight(anchor);
    case 'bollard':
      return bollard(anchor);
    case 'sign-round':
      return roadSign(anchor, 'round');
    case 'sign-triangle':
      return roadSign(anchor, 'triangle');
    case 'barrier':
      return barrier(anchor);
    case 'postbox':
      return postbox(anchor);
    case 'hydrant':
      return hydrant(anchor);
  }
}

/** Along a street, and across it: the two unit vectors a segment has. */
function axesOf(street: StreetSegment): {
  along: { x: number; z: number };
  across: { x: number; z: number };
  from: number;
  length: number;
  centre: number;
} {
  const alongX = street.axis === 'x';
  const from = alongX ? street.from.x : street.from.z;
  const to = alongX ? street.to.x : street.to.z;
  const centre = alongX ? street.from.z : street.from.x;
  return {
    along: alongX ? { x: 1, z: 0 } : { x: 0, z: 1 },
    across: alongX ? { x: 0, z: 1 } : { x: 1, z: 0 },
    from,
    length: to - from,
    centre,
  };
}

/** A point on a street, `along` metres from its start and `out` across it. */
function onStreet(street: StreetSegment, along: number, out: number): { x: number; z: number } {
  const axes = axesOf(street);
  const base = axes.from + along;
  return {
    x: axes.along.x * base + axes.across.x * (axes.centre + out),
    z: axes.along.z * base + axes.across.z * (axes.centre + out),
  };
}

/**
 * Everything that stands on the district's streets, as kit instances.
 *
 * Deterministic and pure: the pieces are placed off the layout's own
 * streets, crossings and blocks, so the same district gives the same
 * street furniture on every device and in every session.
 */
export function streetFurniture(
  layout: DistrictLayout,
  /**
   * The road kit draws this district's streets (ROADS.md §12): its own
   * signals, drains and kerbs replace these, so only the pieces the kit does
   * not yet make (signs, works barriers, postboxes, hydrants) stand here.
   */
  onRoadKit = false,
): readonly KitInstance[] {
  const out: KitInstance[] = [];
  const pavement = layout.def.grid.pavement;
  /*
   * How far from the end of a street the junction with the next one
   * reaches. A sign placed a fixed seven metres in from the end stood in
   * the middle of the crossing carriageway — the outermost street is 18 m
   * wide, so its tarmac runs nine metres past the end of every street that
   * meets it, and the first blank sign in the district was in a traffic
   * lane. Measured off the widest street the layout actually has, so a
   * district with a different grid is right too.
   */
  const widest = layout.streets.reduce((most, street) => Math.max(most, street.width), 0);
  const junctionClear = widest / 2 + pavement;

  /* Signals and bollards belong to crossings, because that is what they are
     there for: a crossing is where the street tells somebody on foot where
     to walk, and these are what tell the traffic the same thing. */
  for (const crossing of onRoadKit ? [] : districtCrossings(layout)) {
    const alongX = crossing.axis === 'x';
    const half = crossing.span / 2;
    const kerbOut = half + PLACE.signalBackFromKerbM;
    /* One signal a crossing, on the far side, facing back over the bars. */
    const signalAt = alongX
      ? { x: crossing.x + PLACE.signalAlongFromCrossingM, z: crossing.z + kerbOut }
      : { x: crossing.x + kerbOut, z: crossing.z + PLACE.signalAlongFromCrossingM };
    const outVec = alongX ? { x: 0, z: -1 } : { x: -1, z: 0 };
    out.push(
      ...streetPiece('traffic-light', { ...signalAt, rotationY: facing(outVec.x, outVec.z) }),
    );

    const bollardOut = half + PLACE.bollardBackFromKerbM;
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const at = alongX
          ? {
              x: crossing.x + end * PLACE.bollardAlongFromCrossingM,
              z: crossing.z + side * bollardOut,
            }
          : {
              x: crossing.x + side * bollardOut,
              z: crossing.z + end * PLACE.bollardAlongFromCrossingM,
            };
        out.push(...streetPiece('bollard', { ...at, rotationY: 0 }));
      }
    }
  }

  layout.streets.forEach((street, index) => {
    const axes = axesOf(street);
    const half = street.width / 2;

    /* Drains down both gutters. */
    const drains = onRoadKit ? 0 : Math.max(1, Math.floor(axes.length / PLACE.drainSpacingM));
    const gap = axes.length / Math.max(1, drains);
    for (let i = 0; i < drains; i += 1) {
      for (const side of [-1, 1]) {
        const at = onStreet(street, (i + 0.5) * gap, side * (half - PLACE.drainFromKerbM));
        out.push(...drain(at.x, at.z));
      }
    }

    /* Manholes down the lanes, alternating sides so they do not line up. */
    const covers = Math.max(1, Math.floor(axes.length / PLACE.manholeSpacingM));
    const coverGap = axes.length / covers;
    for (let i = 0; i < covers; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const at = onStreet(street, (i + 0.3) * coverGap, side * PLACE.manholeOffCentreM);
      out.push(...manhole(at.x, at.z));
    }

    /* A bump across the middle of every other street. */
    if (!onRoadKit && index % PLACE.bumpEveryNthStreet === 0) {
      const at = onStreet(street, axes.length / 2, 0);
      out.push(...speedBump(at, street.axis, street.width));
    }

    /* A blank sign near each end, alternating round and triangular, on the
       pavement rather than in the gutter. */
    const signOut = half + pavement - PLACE.signBackFromKerbM;
    const inFromEnd = junctionClear + PLACE.signFromEndM;
    const ends: readonly number[] = [inFromEnd, axes.length - inFromEnd];
    ends.forEach((along, endIndex) => {
      if (along <= 0 || along >= axes.length) return;
      const side = endIndex === 0 ? -1 : 1;
      const at = onStreet(street, along, side * signOut);
      const outVec = {
        x: axes.across.x * -side,
        z: axes.across.z * -side,
      };
      out.push(
        ...streetPiece((index + endIndex) % 2 === 0 ? 'sign-round' : 'sign-triangle', {
          ...at,
          rotationY: facing(outVec.x, outVec.z),
        }),
      );
    });

    /* Works barriers, on a few streets, standing on the pavement clear of
       the people walking past them. */
    if (index % PLACE.barrierEveryNthStreet === 0) {
      const at = onStreet(
        street,
        axes.length * 0.5 + PLACE.drainSpacingM * 0.5,
        half + pavement - PLACE.barrierBackFromKerbM,
      );
      out.push(
        ...streetPiece('barrier', { ...at, rotationY: facing(-axes.across.x, -axes.across.z) }),
      );
    }
  });

  /* A postbox and a hydrant a block, on opposite runs of its pavement. */
  for (const block of layout.blocks) {
    const postAt = {
      x: block.x + block.width * PLACE.postboxAlongShare,
      z: block.z - pavement + PLACE.postboxBackFromKerbM,
    };
    out.push(...streetPiece('postbox', { ...postAt, rotationY: facing(0, -1) }));
    const hydrantAt = {
      x: block.x + block.width * PLACE.hydrantAlongShare,
      z: block.z + block.depth + pavement - PLACE.hydrantBackFromKerbM,
    };
    out.push(...streetPiece('hydrant', { ...hydrantAt, rotationY: facing(0, 1) }));
    if (!onRoadKit) out.push(...kerbEdge(block, pavement, 0.14));
  }

  return out;
}
