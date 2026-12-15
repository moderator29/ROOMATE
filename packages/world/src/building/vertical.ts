/**
 * Lifts, stairs, escalators and lobbies: the shared vertical-movement kit.
 *
 * Every building that has more than one floor moves people between them
 * with these pieces (docs/LANES.md, "Every building works"). The kit draws
 * what is fixed (shafts, landing walls, door frames, call buttons, floor
 * displays, stair flights, escalator trusses, a lobby's fit-out) and
 * records what moves: each lift car's shaft and stops for the client to
 * run a car in on `liftStep`, and each stair flight and escalator as an
 * incline a raccoon can walk or ride.
 *
 * Geometry is drawn only where it can be seen: on a volume's open storeys
 * (a lobby behind clear glass), in a glass shaft, or on an open stair.
 * Behind painted rooms it would be triangles nobody sees, so there only the
 * records are written, at every tier.
 */

import {
  ESCALATOR,
  ESCALATOR_PITCH,
  LIFT,
  OPENING,
  STAIR,
  escalatorLength,
  plateFor,
  shaftSize,
  stairWell,
  type EscalatorRunDef,
  type FaceSide,
  type FinishId,
  type KitTier,
  type LiftBankDef,
  type LobbyDef,
  type StairDef,
  type VerticalDef,
  type VolumeDef,
} from '@roomate/content';
import { storeysOf, type Storey } from './facade.js';
import { subtract } from './parking.js';
import type { LocalRecords, LocalRect } from './records.js';
import { PartSink, type Face } from './sink.js';

/** Radians about Y each side looks: the face frames of `facade.ts`. */
const THETA: Readonly<Record<FaceSide, number>> = {
  front: 0,
  right: Math.PI / 2,
  back: Math.PI,
  left: -Math.PI / 2,
};

/** A frame at a point, looking towards `side`. */
function frameAt(x: number, z: number, side: FaceSide): Face {
  return { ox: x, oz: z, theta: THETA[side], width: 0 };
}

/** The middle of one edge of a rectangle, as a frame looking out of it. */
function edgeFrame(x0: number, z0: number, sx: number, sz: number, side: FaceSide): Face {
  switch (side) {
    case 'front':
      return frameAt(x0 + sx / 2, z0 + sz, side);
    case 'back':
      return frameAt(x0 + sx / 2, z0, side);
    case 'right':
      return frameAt(x0 + sx, z0 + sz / 2, side);
    case 'left':
      return frameAt(x0, z0 + sz / 2, side);
  }
}

/** A box in a frame with its long axis running out of the frame and tilted up by `pitch`. */
function slope(
  sink: PartSink,
  f: Face,
  finish: FinishId,
  a: number,
  b0: number,
  b1: number,
  y0: number,
  y1: number,
  width: number,
  thick: number,
  lift = 0,
): void {
  const run = b1 - b0;
  const rise = y1 - y0;
  const length = Math.hypot(run, rise);
  const pitch = Math.atan2(rise, run);
  /* Centre of the slab, dropped half its thickness below the pitch line. */
  const nx = -Math.sin(pitch) * (thick / 2 - lift);
  const ny = Math.cos(pitch) * (thick / 2 - lift);
  const at = PartSink.at(f, a, (b0 + b1) / 2 - nx);
  sink.box(finish, at.x, (y0 + y1) / 2 - ny, at.z, width, thick, length, f.theta, -pitch);
}

interface Context {
  readonly sink: PartSink;
  readonly records: LocalRecords;
  readonly vertical: VerticalDef;
  readonly volumes: readonly VolumeDef[];
  readonly volume: VolumeDef;
  readonly storeys: readonly Storey[];
  readonly tier: KitTier;
  readonly open: ReadonlySet<number>;
}

/**
 * The levels of a volume that are real space rather than painted rooms: a
 * lobby behind clear glass, every open parking deck, and a stair core's glazed landings.
 */
export function openLevels(vertical: VerticalDef | undefined, volume: VolumeDef): Set<number> {
  const out = new Set<number>();
  if (vertical?.lobby?.volume === volume.id) {
    for (const level of vertical.lobby.levels ?? [0]) out.add(level);
  }
  volume.storeys.forEach((use, level) => {
    if (use === 'parking' || use === 'core') out.add(level);
  });
  return out;
}

/* ------------------------------------------------------------------ lifts */

/**
 * The storeys a bank's shafts pass, lowest first: the volumes it runs down
 * through, then its own. Open levels are carried over from each volume.
 */
function bankStack(
  c: Context,
  bank: Pick<LiftBankDef, 'volume' | 'through'>,
): { storeys: Storey[]; open: Set<number> } {
  const storeys: Storey[] = [];
  const open = new Set<number>();
  const ids = [...(bank.through ?? []), bank.volume];
  for (const id of ids) {
    const volume = c.volumes.find((v) => v.id === id);
    if (volume === undefined) continue;
    const own = openLevels(c.vertical, volume);
    for (const storey of storeysOf(volume)) {
      if (own.has(storey.level)) open.add(storeys.length);
      storeys.push({ ...storey, level: storeys.length });
    }
  }
  return { storeys, open };
}

function emitLiftBank(c: Context, bank: LiftBankDef): void {
  const { sink } = c;
  const stack = bankStack(c, bank);
  const storeys = stack.storeys;
  const size = shaftSize();
  const wall = LIFT.shaftWall;
  const total = bank.cars * size.along + wall;
  const f = frameAt(bank.x, bank.z, bank.faces);
  const levels = (bank.stops ?? storeys.map((s) => s.level)).filter(
    (l) => storeys[l] !== undefined,
  );
  const top = storeys.length - 1;
  const stops = levels.map((level) => ({
    level,
    y: storeys[level]?.y0 ?? 0,
    plate: plateFor(level, top),
  }));

  for (let i = 0; i < bank.cars; i += 1) {
    const a = -total / 2 + wall + size.along * i + (size.along - wall) / 2;
    const centre = PartSink.at(f, a, -size.into / 2);
    c.records.lifts.push({
      id: `${bank.id}-${i + 1}`,
      bank: bank.id,
      x: centre.x,
      z: centre.z,
      rotationY: f.theta,
      stops,
      car: { width: LIFT.carWidth, depth: LIFT.carDepth, height: LIFT.carHeight },
      door: { width: LIFT.doorWidth, height: LIFT.doorHeight },
      landing: size.into / 2,
      glazed: bank.glazed === true,
    });
  }
  const shaftRect = rectOf(f, -total / 2, total / 2, -size.into, 0);
  c.records.solid.push(shaftRect);
  for (const id of [...(bank.through ?? []), bank.volume]) {
    c.records.cores.push({ ...shaftRect, volume: id });
  }
  if (c.tier === 'far') return;

  const seen = bank.glazed === true ? levels : levels.filter((l) => stack.open.has(l));
  if (seen.length === 0) return;
  const pitY = (storeys[levels[0] ?? 0]?.y0 ?? 0) - 0.02;
  const lastStorey = storeys[levels[levels.length - 1] ?? 0];
  const headY = lastStorey === undefined ? pitY + 3 : lastStorey.y0 + lastStorey.h;
  const shaftFinish: FinishId = bank.glazed === true ? 'glass' : 'concrete-grey';

  /* The shaft: back wall, end walls and the walls between cars. */
  const low = bank.glazed === true ? pitY : Math.min(...seen.map((l) => storeys[l]?.y0 ?? 0));
  const high =
    bank.glazed === true
      ? headY
      : Math.max(...seen.map((l) => (storeys[l]?.y0 ?? 0) + (storeys[l]?.h ?? 3)));
  if (bank.glazed === true) {
    sink.faceQuad(f, 'glass', -total / 2, total / 2, low, high, -size.into + 0.02);
    for (const a of [-total / 2, total / 2]) {
      sink.faceBox(f, 'metal-black', a - 0.06, a + 0.06, low, high, -size.into, 0);
    }
    for (let y = low; y < high; y += 3.5) {
      sink.faceBox(
        f,
        'metal-black',
        -total / 2,
        total / 2,
        y,
        y + 0.08,
        -size.into,
        -size.into + 0.08,
      );
    }
  } else {
    sink.faceBox(f, shaftFinish, -total / 2, total / 2, low, high, -size.into, -size.into + wall);
    for (let i = 0; i <= bank.cars; i += 1) {
      const a = -total / 2 + size.along * i;
      sink.faceBox(f, shaftFinish, a, a + wall, low, high, -size.into, 0);
    }
  }

  /* Each landing: the wall with the doors in it, frames, buttons and a display. */
  for (const level of seen) {
    const storey = storeys[level];
    if (storey === undefined) continue;
    const y0 = storey.y0;
    const y1 = storey.y0 + storey.h - OPENING.slab;
    const doorTop = y0 + LIFT.doorHeight;
    let a = -total / 2;
    for (let i = 0; i < bank.cars; i += 1) {
      const mid = -total / 2 + wall + size.along * i + (size.along - wall) / 2;
      const d0 = mid - LIFT.doorWidth / 2;
      const d1 = mid + LIFT.doorWidth / 2;
      sink.faceBox(f, bank.finish, a, d0, y0, y1, -wall, 0);
      sink.faceBox(f, bank.finish, d0, d1, doorTop, y1, -wall, 0);
      /* The frame: brushed steel reveals and head. */
      sink.faceBox(f, 'steel', d0 - 0.07, d0, y0, doorTop + 0.07, -wall, 0.03);
      sink.faceBox(f, 'steel', d1, d1 + 0.07, y0, doorTop + 0.07, -wall, 0.03);
      sink.faceBox(f, 'steel', d0 - 0.07, d1 + 0.07, doorTop, doorTop + 0.07, -wall, 0.03);
      /* The floor display over the doors, lit. */
      const dy = y0 + LIFT.displayHeight;
      sink.faceBox(f, 'metal-black', mid - 0.28, mid + 0.28, dy - 0.1, dy + 0.1, 0, 0.025);
      sink.faceQuad(f, 'lamp', mid - 0.2, mid + 0.2, dy - 0.05, dy + 0.05, 0.027);
      /* Call buttons on the jamb: a plate with an up and a down. */
      const ba = d1 + LIFT.buttonOffset;
      const by = y0 + LIFT.buttonHeight;
      sink.faceBox(f, 'steel', ba - 0.07, ba + 0.07, by - 0.16, by + 0.16, 0, 0.02);
      sink.faceQuad(f, 'lamp', ba - 0.03, ba + 0.03, by + 0.04, by + 0.1, 0.022);
      sink.faceQuad(f, 'lamp', ba - 0.03, ba + 0.03, by - 0.1, by - 0.04, 0.022);
      a = d1;
    }
    sink.faceBox(f, bank.finish, a, total / 2, y0, y1, -wall, 0);
    /* The sill the doors run in. */
    sink.faceBox(f, 'steel', -total / 2, total / 2, y0, y0 + 0.015, 0, 0.12);
  }
}

/** A rectangle in a frame, as a building-local box on the lot. */
function rectOf(
  f: Face,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
): {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
} {
  const p = PartSink.at(f, a0, b0);
  const q = PartSink.at(f, a1, b1);
  return {
    x0: Math.min(p.x, q.x),
    x1: Math.max(p.x, q.x),
    z0: Math.min(p.z, q.z),
    z1: Math.max(p.z, q.z),
  };
}

/* ----------------------------------------------------------------- stairs */

function emitStair(c: Context, stair: StairDef): void {
  const { sink } = c;
  /* A house's stair climbs through stacked volumes, the way a lift bank does. */
  const stack =
    stair.through === undefined ? { storeys: c.storeys, open: c.open } : bankStack(c, stair);
  const { storeys } = stack;
  const typical = storeys[0]?.h ?? 3;
  const well = stairWell(Math.max(...storeys.map((s) => s.h), typical));
  const across = stair.faces === 'front' || stair.faces === 'back';
  const sx = across ? well.width : well.length;
  const sz = across ? well.length : well.width;
  const f = edgeFrame(stair.x, stair.z, sx, sz, stair.faces);
  const to = Math.min(stair.to ?? storeys.length - 1, storeys.length - 1);
  const half = STAIR.width / 2 + 0.1;
  const landing = STAIR.landing;
  const open = stair.open === true;

  const wellRect = rectOf(f, -well.width / 2, well.width / 2, -well.length, 0);
  if (!open) c.records.solid.push(wellRect);
  c.records.cores.push({ ...wellRect, volume: stair.volume });

  for (let level = 0; level < to; level += 1) {
    const storey = storeys[level];
    if (storey === undefined) continue;
    const risers = Math.ceil(storey.h / STAIR.riser);
    const first = Math.ceil(risers / 2);
    const rise = storey.h / risers;
    const run = first * STAIR.going;
    const y0 = storey.y0;
    const yHalf = y0 + first * rise;
    const y1 = y0 + storey.h;
    const b0 = -landing;
    const b1 = -landing - run;
    const p = (a: number, b: number, y: number): { x: number; y: number; z: number } => ({
      ...PartSink.at(f, a, b),
      y,
    });
    c.records.inclines.push(
      {
        id: `${stair.id}-${level}a`,
        kind: 'stair',
        from: p(half, b0, y0),
        to: p(half, b1, yHalf),
        width: STAIR.width,
        speed: 0,
      },
      {
        id: `${stair.id}-${level}b`,
        kind: 'stair',
        from: p(-half, b1, yHalf),
        to: p(-half, b0, y1),
        width: STAIR.width,
        speed: 0,
      },
    );

    const seen = open || stack.open.has(level) || stack.open.has(level + 1);
    if (c.tier === 'far' || !seen) continue;
    const near = c.tier === 'near';
    /* Two flights, each a sloping slab with its treads on it. */
    for (const [a, fromB, toB, fy0, fy1, n] of [
      [half, b0, b1, y0, yHalf, first],
      [-half, b1, b0, yHalf, y1, risers - first],
    ] as const) {
      const dir = toB < fromB ? -1 : 1;
      slope(
        sink,
        f,
        'concrete-pale',
        a,
        Math.min(fromB, toB),
        Math.max(fromB, toB),
        dir < 0 ? fy1 : fy0,
        dir < 0 ? fy0 : fy1,
        STAIR.width,
        0.18,
      );
      if (near) {
        for (let k = 0; k < n; k += 1) {
          const bA = fromB + dir * k * STAIR.going;
          const bB = bA + dir * STAIR.going;
          sink.faceBox(
            f,
            'terrazzo',
            a - STAIR.width / 2,
            a + STAIR.width / 2,
            fy0 + k * ((fy1 - fy0) / n),
            fy0 + (k + 1) * ((fy1 - fy0) / n),
            Math.min(bA, bB),
            Math.max(bA, bB),
          );
        }
      }
      /* The handrail on the open side of each flight. */
      const ra = a + (a > 0 ? STAIR.width / 2 : -STAIR.width / 2);
      slope(
        sink,
        f,
        'metal-black',
        ra,
        Math.min(fromB, toB),
        Math.max(fromB, toB),
        (dir < 0 ? fy1 : fy0) + STAIR.rail,
        (dir < 0 ? fy0 : fy1) + STAIR.rail,
        0.05,
        0.05,
      );
      if (open) {
        slope(
          sink,
          f,
          'glass',
          ra,
          Math.min(fromB, toB),
          Math.max(fromB, toB),
          (dir < 0 ? fy1 : fy0) + STAIR.rail - 0.05,
          (dir < 0 ? fy0 : fy1) + STAIR.rail - 0.05,
          0.02,
          STAIR.rail - 0.1,
          0,
        );
      }
    }
    /* The half landing, and the floor landing at the top. */
    sink.faceBox(
      f,
      'concrete-pale',
      -well.width / 2 + 0.2,
      well.width / 2 - 0.2,
      yHalf - 0.2,
      yHalf,
      b1 - landing,
      b1,
    );
    sink.faceBox(f, 'terrazzo', -well.width / 2 + 0.2, well.width / 2 - 0.2, y1 - 0.02, y1, b0, 0);
    if (!open) {
      /* The well's walls, with the landing door's opening in the front one. */
      const w = well.width / 2;
      sink.faceBox(f, 'render-white', -w, -w + 0.2, y0, y1, -well.length, 0);
      sink.faceBox(f, 'render-white', w - 0.2, w, y0, y1, -well.length, 0);
      sink.faceBox(f, 'render-white', -w, w, y0, y1, -well.length, -well.length + 0.2);
      sink.faceBox(f, 'render-white', -w, -0.5, y0, y1, -0.2, 0);
      sink.faceBox(f, 'render-white', -0.5 + OPENING.doorWidth, w, y0, y1, -0.2, 0);
      sink.faceBox(
        f,
        'render-white',
        -0.5,
        -0.5 + OPENING.doorWidth,
        y0 + OPENING.doorHeight,
        y1,
        -0.2,
        0,
      );
      /* A fire door, held open on its magnet, and the green running-man sign. */
      sink.faceBox(f, 'timber-ash', -0.5 - 0.05, -0.5, y0, y0 + OPENING.doorHeight, -0.2, 0.9);
      sink.faceQuad(
        f,
        'lamp',
        -0.3,
        0.3,
        y0 + OPENING.doorHeight + 0.15,
        y0 + OPENING.doorHeight + 0.35,
        0.01,
      );
    }
  }
}

/* ------------------------------------------------------------- escalators */

function emitEscalator(c: Context, esc: EscalatorRunDef): void {
  const { sink, storeys } = c;
  const storey = storeys[esc.from];
  if (storey === undefined) return;
  const rise = storey.h;
  const f = frameAt(esc.x, esc.z, esc.faces);
  const run = rise / Math.tan(ESCALATOR_PITCH);
  const length = escalatorLength(rise);
  const y0 = storey.y0;
  const y1 = y0 + rise;
  const b0 = ESCALATOR.landing;
  const b1 = b0 + run;
  const lanes = esc.pair === true ? [0, ESCALATOR.overallWidth + 0.12] : [0];
  const seen = c.open.has(esc.from) || c.open.has(esc.from + 1);

  lanes.forEach((a, index) => {
    const up = index === 0;
    const foot = { ...PartSink.at(f, a, 0), y: y0 };
    const head = { ...PartSink.at(f, a, length), y: y1 };
    c.records.inclines.push({
      id: `${esc.id}-${up ? 'up' : 'down'}`,
      kind: up ? 'escalator-up' : 'escalator-down',
      from: up ? foot : head,
      to: up ? head : foot,
      width: ESCALATOR.stepWidth,
      speed: ESCALATOR.speed,
    });
    if (c.tier === 'far' || !seen) return;
    const w = ESCALATOR.overallWidth;
    /* The truss: a brushed-steel cladding under the incline, and its two flat ends. */
    slope(sink, f, 'metal-pale', a, b0, b1, y0, y1, w, 0.95);
    sink.faceBox(f, 'metal-pale', a - w / 2, a + w / 2, y0 - 0.95, y0, 0, b0);
    sink.faceBox(f, 'metal-pale', a - w / 2, a + w / 2, y1 - 0.95, y1, b1, length);
    /* The tread band, dark grooved steps, and the comb plates at each end. */
    slope(sink, f, 'rubber', a, b0, b1, y0 + 0.02, y1 + 0.02, ESCALATOR.stepWidth, 0.04, 0.04);
    sink.faceBox(
      f,
      'rubber',
      a - ESCALATOR.stepWidth / 2,
      a + ESCALATOR.stepWidth / 2,
      y0,
      y0 + 0.02,
      0.6,
      b0,
    );
    sink.faceBox(
      f,
      'rubber',
      a - ESCALATOR.stepWidth / 2,
      a + ESCALATOR.stepWidth / 2,
      y1,
      y1 + 0.02,
      b1,
      length - 0.6,
    );
    sink.faceBox(f, 'steel', a - w / 2, a + w / 2, y0, y0 + 0.025, 0, 0.6);
    sink.faceBox(f, 'steel', a - w / 2, a + w / 2, y1, y1 + 0.025, length - 0.6, length);
    /* Glass balustrades both sides with a black handrail on each. */
    for (const side of [-1, 1]) {
      const ga = a + side * (ESCALATOR.stepWidth / 2 + 0.12);
      slope(
        sink,
        f,
        'glass',
        ga,
        b0,
        b1,
        y0,
        y1,
        0.02,
        ESCALATOR.handrailHeight - 0.05,
        ESCALATOR.handrailHeight,
      );
      sink.faceBox(
        f,
        'glass',
        ga - 0.01,
        ga + 0.01,
        y0 + 0.05,
        y0 + ESCALATOR.handrailHeight,
        0.5,
        b0,
      );
      sink.faceBox(
        f,
        'glass',
        ga - 0.01,
        ga + 0.01,
        y1 + 0.05,
        y1 + ESCALATOR.handrailHeight,
        b1,
        length - 0.5,
      );
      slope(
        sink,
        f,
        'rubber',
        ga,
        b0,
        b1,
        y0 + ESCALATOR.handrailHeight,
        y1 + ESCALATOR.handrailHeight,
        0.08,
        0.08,
        0.08,
      );
      sink.faceBox(
        f,
        'rubber',
        ga - 0.04,
        ga + 0.04,
        y0 + ESCALATOR.handrailHeight,
        y0 + ESCALATOR.handrailHeight + 0.08,
        0.5,
        b0,
      );
      sink.faceBox(
        f,
        'rubber',
        ga - 0.04,
        ga + 0.04,
        y1 + ESCALATOR.handrailHeight,
        y1 + ESCALATOR.handrailHeight + 0.08,
        b1,
        length - 0.5,
      );
      /* The skirt light along the steps. */
      slope(sink, f, 'lamp', ga - side * 0.1, b0, b1, y0 + 0.08, y1 + 0.08, 0.02, 0.03, 0.03);
    }
  });
}

/* ------------------------------------------------------------------ lobby */

/** The hole each escalator needs through the floor above its foot, building-local. */
function voidsOf(c: Context): { from: number; rect: LocalRect }[] {
  const out: { from: number; rect: LocalRect }[] = [];
  for (const esc of c.vertical.escalators ?? []) {
    if (esc.volume !== c.volume.id) continue;
    const storey = c.storeys[esc.from];
    if (storey === undefined) continue;
    const f = frameAt(esc.x, esc.z, esc.faces);
    const run = storey.h / Math.tan(ESCALATOR_PITCH);
    const half = ESCALATOR.overallWidth / 2 + 0.15;
    const far = esc.pair === true ? ESCALATOR.overallWidth + 0.12 + half : half;
    out.push({
      from: esc.from,
      rect: rectOf(f, -half, far, ESCALATOR.landing - 0.4, ESCALATOR.landing + run + 0.2),
    });
  }
  return out;
}

function emitLobby(c: Context, lobby: LobbyDef): void {
  const { sink, volume } = c;
  const storey = c.storeys[0];
  if (storey === undefined) return;
  const t = OPENING.wall;
  const x0 = volume.x + t;
  const x1 = volume.x + volume.width - t;
  const z0 = volume.z + t;
  const z1 = volume.z + volume.depth - t;
  /* The sound zone, at every tier: the engine hears a lobby however far it is drawn. */
  const levels = (lobby.levels ?? [0]).flatMap((l) => c.storeys[l] ?? []);
  c.records.lobbies.push({
    x0,
    x1,
    z0,
    z1,
    zone: lobby.zone,
    y0: Math.min(...levels.map((l) => l.y0)),
    y1: Math.max(...levels.map((l) => l.y0 + l.h)),
  });
  if (c.tier === 'far') return;
  /* Every open level: polished floor, a plaster ceiling, a grid of downlights,
     with the escalators' voids cut through and glass round their edges. */
  const voids = voidsOf(c);
  const inVoid = (x: number, z: number): boolean =>
    voids.some((v) => x > v.rect.x0 && x < v.rect.x1 && z > v.rect.z0 && z < v.rect.z1);
  for (const level of lobby.levels ?? [0]) {
    const open = c.storeys[level];
    if (open === undefined) continue;
    const top = open.y0 + open.h - OPENING.slab;
    const below = voids.filter((v) => v.from === level - 1).map((v) => v.rect);
    const above = voids.filter((v) => v.from === level).map((v) => v.rect);
    const whole = { x0, x1, z0, z1 };
    for (const r of subtract(whole, below)) {
      sink.span(lobby.floor, r.x0, r.x1, open.y0, open.y0 + 0.03, r.z0, r.z1);
    }
    for (const r of subtract(whole, above)) {
      sink.span('render-white', r.x0, r.x1, top - 0.06, top, r.z0, r.z1);
    }
    for (const r of below) {
      for (const [ax0, ax1, az0, az1] of [
        [r.x0, r.x1, r.z0, r.z0],
        [r.x0, r.x1, r.z1, r.z1],
        [r.x0, r.x0, r.z0, r.z1],
        [r.x1, r.x1, r.z0, r.z1],
      ] as const) {
        sink.span('glass', ax0 - 0.01, ax1 + 0.01, open.y0, open.y0 + 1.05, az0 - 0.01, az1 + 0.01);
        sink.span(
          'metal-black',
          ax0 - 0.03,
          ax1 + 0.03,
          open.y0 + 1.05,
          open.y0 + 1.1,
          az0 - 0.03,
          az1 + 0.03,
        );
      }
    }
    if (c.tier !== 'near') continue;
    for (let x = x0 + 2; x < x1 - 1; x += 3) {
      for (let z = z0 + 2; z < z1 - 1; z += 3) {
        if (inVoid(x, z)) continue;
        sink.cylinder('lamp', x, top - 0.075, z, 0.12, 0.02, { segments: 10, under: true });
      }
    }
  }
  const y0 = storey.y0;
  const ceiling = y0 + storey.h - OPENING.slab;

  /* Reception: a stone desk with a timber top, a feature wall behind it. */
  const desk = frameAt(lobby.desk.x, lobby.desk.z, lobby.desk.faces);
  sink.faceBox(desk, 'stone-pale', -1.8, 1.8, y0, y0 + 1.05, -0.45, 0.45);
  sink.faceBox(desk, 'timber-honey', -1.9, 1.9, y0 + 1.05, y0 + 1.12, -0.5, 0.55);
  sink.faceBox(desk, 'timber-honey', -1.0, 1.0, y0 + 0.75, y0 + 0.8, -0.9, -0.5);
  sink.faceBox(desk, 'timber-honey', -2.6, 2.6, y0, ceiling, -2.4, -2.2);
  sink.faceQuad(desk, 'lamp', -2.5, 2.5, ceiling - 0.12, ceiling - 0.06, -2.19);
  for (const a of [-0.6, 0.6]) {
    sink.faceBox(desk, 'metal-black', a - 0.28, a + 0.28, y0 + 1.12, y0 + 1.42, -0.25, -0.22);
  }
  c.records.solid.push(rectOf(desk, -1.9, 1.9, -0.55, 0.55));

  /* Security gates: steel cabinets with glass flaps between them. */
  if (lobby.gates !== undefined) {
    const g = lobby.gates;
    const pitch = 0.9;
    const start = g.x - (g.count * pitch) / 2;
    for (let i = 0; i <= g.count; i += 1) {
      const x = start + i * pitch;
      sink.span('metal-pale', x - 0.1, x + 0.1, y0, y0 + 1.0, g.z - 0.7, g.z + 0.7);
      sink.span('lamp', x - 0.06, x + 0.06, y0 + 1.0, y0 + 1.015, g.z - 0.5, g.z - 0.2);
      if (i < g.count)
        sink.span(
          'glass',
          x + 0.1,
          x + pitch / 2 - 0.02,
          y0 + 0.35,
          y0 + 1.15,
          g.z - 0.01,
          g.z + 0.01,
        );
    }
  }

  /* Seating: two low sofas facing over a table. */
  for (const seat of lobby.seats ?? []) {
    for (const side of [-1, 1]) {
      const z = seat.z + side * 1.05;
      sink.span('fabric-slate', seat.x - 1.1, seat.x + 1.1, y0, y0 + 0.42, z - 0.42, z + 0.42);
      const back = z + side * 0.36;
      sink.span(
        'fabric-slate',
        seat.x - 1.1,
        seat.x + 1.1,
        y0 + 0.42,
        y0 + 0.8,
        back - 0.1,
        back + 0.1,
      );
      sink.span(
        'fabric-sand',
        seat.x - 1.0,
        seat.x + 1.0,
        y0 + 0.42,
        y0 + 0.5,
        z - 0.3,
        z + 0.25 * side,
      );
    }
    sink.span(
      'stone-graphite',
      seat.x - 0.6,
      seat.x + 0.6,
      y0,
      y0 + 0.38,
      seat.z - 0.4,
      seat.z + 0.4,
    );
    sink.cylinder('concrete-grey', seat.x + 1.7, y0 + 0.4, seat.z, 0.35, 0.8, { segments: 14 });
    sink.blob('foliage', seat.x + 1.7, y0 + 1.25, seat.z, 0.55, 0.6, 0.55);
  }

  /* The directory totem by the door: black, with a lit face. */
  if (lobby.totem !== undefined) {
    const { x, z } = lobby.totem;
    sink.span('metal-black', x - 0.32, x + 0.32, y0, y0 + 2.1, z - 0.08, z + 0.08);
    sink.quad('lamp', x, y0 + 1.35, z + 0.085, 0.5, 1.1, 0);
    sink.quad('lamp', x, y0 + 1.35, z - 0.085, 0.5, 1.1, Math.PI);
  }
}

/** Everything in a volume that moves people between its floors. */
export function emitVertical(
  sink: PartSink,
  records: LocalRecords,
  vertical: VerticalDef | undefined,
  volumes: readonly VolumeDef[],
  volume: VolumeDef,
  tier: KitTier,
): void {
  if (vertical === undefined) return;
  const c: Context = {
    sink,
    records,
    vertical,
    volumes,
    volume,
    storeys: storeysOf(volume),
    tier,
    open: openLevels(vertical, volume),
  };
  for (const bank of vertical.lifts ?? []) if (bank.volume === volume.id) emitLiftBank(c, bank);
  for (const stair of vertical.stairs ?? []) if (stair.volume === volume.id) emitStair(c, stair);
  for (const esc of vertical.escalators ?? []) if (esc.volume === volume.id) emitEscalator(c, esc);
  if (vertical.lobby?.volume === volume.id) emitLobby(c, vertical.lobby);
}
