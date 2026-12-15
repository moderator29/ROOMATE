/**
 * The hero corner as a list of pieces: a box or a plane, a material key
 * and its matrix. `HeroCorner` groups them by key into one instanced mesh
 * each, so a whole corner of real windows, shopfronts, cornices and snow
 * is a couple of dozen draw calls. Built once; nothing here runs a frame.
 */

import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { HERO_CORNER } from '@roomate/content';
import type { KitInstance } from '@roomate/world';
import type { HeroEdge, HeroShop, HeroWindow, WallPoint } from './heroLayout.ts';

/** A box, a flat plane, or a soft-edged box of snow. */
export type PieceShape = 'box' | 'plane' | 'snow';

export interface Piece {
  readonly shape: PieceShape;
  readonly material: string;
  readonly matrix: Matrix4;
}

const position = new Vector3();
const scale = new Vector3();
const quaternion = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');

/**
 * A piece on a wall: `lx` across it (to the right looking at it), `ly` up,
 * `lz` out of it; sized `sx` by `sy` by `sz`; tipped forward by `tilt`.
 */
function onWall(
  wall: WallPoint,
  local: readonly [number, number, number],
  size: readonly [number, number, number],
  tilt = 0,
): Matrix4 {
  const [lx, ly, lz] = local;
  const cos = Math.cos(wall.yaw);
  const sin = Math.sin(wall.yaw);
  position.set(wall.x + lx * cos + lz * sin, wall.y + ly, wall.z - lx * sin + lz * cos);
  euler.set(tilt, wall.yaw, 0);
  quaternion.setFromEuler(euler);
  scale.set(size[0], size[1], size[2]);
  return new Matrix4().compose(position, quaternion, scale);
}

/** A kit part's own box, moved along its own axes and resized. */
function onKit(
  part: KitInstance,
  local: readonly [number, number, number],
  size: readonly [number, number, number],
): Matrix4 {
  euler.set(part.tiltX, part.rotationY, 0);
  quaternion.setFromEuler(euler);
  position.set(local[0], local[1], local[2]).applyQuaternion(quaternion);
  position.add(new Vector3(part.x, part.y, part.z));
  scale.set(size[0], size[1], size[2]);
  return new Matrix4().compose(position, quaternion, scale);
}

/** The material key of a window's room: lit rooms 0 to 3, dark panes 4 to 7. */
export function roomKey(window: HeroWindow): string {
  return `room:${String(window.lit ? window.variant : window.variant + 4)}`;
}

/** Real windows: a stone surround and sill, the room behind, glass, glazing bars and snow. */
export function windowPieces(windows: readonly HeroWindow[], winter: boolean): Piece[] {
  const k = HERO_CORNER.window;
  const out: Piece[] = [];
  for (const w of windows) {
    const W = w.width;
    const H = w.height;
    const box = (
      material: string,
      l: [number, number, number],
      s: [number, number, number],
    ): void => {
      out.push({ shape: 'box', material, matrix: onWall(w, l, s) });
    };
    for (const side of [-1, 1]) {
      box(
        'stone',
        [side * (W / 2 + k.jambM / 2), 0, k.surroundDepthM / 2],
        [k.jambM, H + 0.04, k.surroundDepthM],
      );
    }
    const headW = W + k.jambM * 2 + 0.12;
    box('stone', [0, H / 2 + k.headM / 2, k.headDepthM / 2], [headW, k.headM, k.headDepthM]);
    const sillW = W + k.jambM * 2 + k.sillOverM * 2;
    box('stone', [0, -H / 2 - k.sillM / 2, k.sillDepthM / 2], [sillW, k.sillM, k.sillDepthM]);
    out.push({
      shape: 'plane',
      material: roomKey(w),
      matrix: onWall(w, [0, 0, k.roomM], [W, H, 1]),
    });
    out.push({
      shape: 'plane',
      material: 'glass',
      matrix: onWall(w, [0, 0, k.roomM + 0.012], [W, H, 1]),
    });
    box('bars', [0, 0, k.roomM + 0.02], [k.barM, H, 0.03]);
    box('bars', [0, -H / 2 + H * k.transomAt, k.roomM + 0.02], [W, k.barM, 0.03]);
    if (winter) {
      out.push({
        shape: 'snow',
        material: 'snow',
        matrix: onWall(
          w,
          [0, -H / 2 + 0.03, k.sillDepthM / 2 + 0.01],
          [sillW - 0.06, 0.06, k.sillDepthM - 0.04],
        ),
      });
      out.push({
        shape: 'snow',
        material: 'snow',
        matrix: onWall(
          w,
          [0, H / 2 + k.headM + 0.025, k.headDepthM / 2],
          [headW - 0.04, 0.05, k.headDepthM - 0.04],
        ),
      });
    }
  }
  return out;
}

/** A stepped stone cornice and a row of dentils along each top edge, and the stone base course. */
export function edgePieces(edges: readonly HeroEdge[], winter: boolean): Piece[] {
  const c = HERO_CORNER.cornice;
  const p = HERO_CORNER.plinth;
  const out: Piece[] = [];
  const [low, high] = c.stepsM;
  for (const e of edges) {
    out.push({
      shape: 'box',
      material: 'cornice',
      matrix: onWall(e, [0, -c.heightM * 1.5, 0], [e.length + low * 2, c.heightM, low * 2]),
    });
    out.push({
      shape: 'box',
      material: 'cornice',
      matrix: onWall(e, [0, -c.heightM / 2, 0], [e.length + high * 2, c.heightM, high * 2]),
    });
    const count = Math.floor(e.length / c.dentilEveryM);
    for (let i = 0; i <= count; i += 1) {
      const lx = -e.length / 2 + (e.length - count * c.dentilEveryM) / 2 + i * c.dentilEveryM;
      out.push({
        shape: 'box',
        material: 'cornice',
        matrix: onWall(
          e,
          [lx, -c.heightM * 2 - c.dentilM / 2, c.dentilM / 2 + 0.03],
          [c.dentilM, c.dentilM, c.dentilM],
        ),
      });
    }
    if (winter) {
      out.push({
        shape: 'snow',
        material: 'snow',
        matrix: onWall(e, [0, 0.03, high - 0.12], [e.length + high * 2 - 0.08, 0.07, 0.26]),
      });
      out.push({
        shape: 'snow',
        material: 'snow',
        matrix: onWall(
          e,
          [0, -c.heightM + 0.02, high + (low - high) / 2],
          [e.length + low * 2 - 0.06, 0.045, 0.1],
        ),
      });
    }
    const ground: WallPoint = { x: e.x, y: 0, z: e.z, yaw: e.yaw };
    out.push({
      shape: 'box',
      material: 'plinth',
      matrix: onWall(
        ground,
        [0, p.heightM / 2, 0],
        [e.length + p.proudM * 2, p.heightM, p.proudM * 2],
      ),
    });
  }
  return out;
}

/**
 * Number 14's two fitted shops: pilasters, a painted stall riser, the lit
 * shop through its glazing, a fascia with its pictogram, a striped awning,
 * and the warm pool they throw on the pavement.
 */
export function shopPieces(shops: readonly HeroShop[], winter: boolean): Piece[] {
  const s = HERO_CORNER.shop;
  const out: Piece[] = [];
  for (const shop of shops) {
    const W = shop.width;
    const paint = `paint:${shop.colour}`;
    const total = s.glassTopM + s.fasciaM;
    const add = (shape: PieceShape, material: string, m: Matrix4): void => {
      out.push({ shape, material, matrix: m });
    };
    for (const side of [-1, 1]) {
      add(
        'box',
        'cream',
        onWall(
          shop,
          [side * (W / 2 + s.pilasterM / 2), total / 2, 0.15],
          [s.pilasterM, total, 0.3],
        ),
      );
    }
    add('box', paint, onWall(shop, [0, s.riserM / 2, 0.1], [W, s.riserM, 0.2]));
    const glassH = s.glassTopM - s.riserM;
    const glassY = s.riserM + glassH / 2;
    add('plane', 'shop', onWall(shop, [0, glassY, 0.14], [W - 0.06, glassH, 1]));
    add('plane', 'glass', onWall(shop, [0, glassY, 0.155], [W - 0.06, glassH, 1]));
    for (const y of [s.riserM, s.glassTopM]) {
      add('box', paint, onWall(shop, [0, y, 0.17], [W, 0.08, 0.07]));
    }
    for (const x of [-W / 2, -W / 6, W / 6, W / 2]) {
      add('box', paint, onWall(shop, [x, glassY, 0.17], [0.08, glassH, 0.07]));
    }
    add(
      'box',
      paint,
      onWall(shop, [0, s.glassTopM + s.fasciaM / 2, 0.14], [W + s.pilasterM * 2, s.fasciaM, 0.28]),
    );
    add(
      'plane',
      `fascia:${shop.pictogram}:${shop.colour}`,
      onWall(shop, [0, s.glassTopM + s.fasciaM / 2, 0.285], [1.4, 0.5, 1]),
    );
    add(
      'box',
      'cream',
      onWall(shop, [0, total + 0.04, 0.17], [W + s.pilasterM * 2 + 0.1, 0.08, 0.36]),
    );
    /* The awning, hung under the fascia and sloping down to the street. */
    const slope = Math.atan2(s.awningDropM, s.awningOutM);
    const run = Math.hypot(s.awningDropM, s.awningOutM);
    const top = s.glassTopM - 0.03;
    add(
      'box',
      `awning:${shop.colour}`,
      onWall(shop, [0, top - s.awningDropM / 2, s.awningOutM / 2 + 0.2], [W, 0.04, run], slope),
    );
    add(
      'box',
      `awning:${shop.colour}`,
      onWall(shop, [0, top - s.awningDropM - 0.11, s.awningOutM + 0.2], [W, 0.22, 0.03]),
    );
    add('plane', 'pool', poolMatrix(shop, W + 1.6, s.poolM));
    if (winter) {
      const up = 0.05;
      add(
        'snow',
        'snow',
        onWall(
          shop,
          [
            0,
            top - s.awningDropM / 2 + up * Math.cos(slope),
            s.awningOutM / 2 + 0.2 + up * Math.sin(slope),
          ],
          [W - 0.1, 0.07, run - 0.12],
          slope,
        ),
      );
      add('snow', 'snow', onWall(shop, [0, total + 0.1, 0.17], [W + s.pilasterM * 2, 0.05, 0.3]));
    }
  }
  return out;
}

/** A warm pool lying on the pavement in front of a wall, bright end against it. */
function poolMatrix(wall: WallPoint, width: number, depth: number): Matrix4 {
  const at = onWall(
    wall,
    [0, HERO_CORNER.entrance.pavementY + 0.015, depth / 2 + 0.15],
    [width, depth, 1],
    -Math.PI / 2,
  );
  return at;
}

/**
 * The kit's own shop windows and awnings on the hero buildings (the
 * kiosks next door): a lit shop seen through the glass, glazing bars, a
 * stall riser under it, and snow on the awning.
 */
export function kitShopPieces(
  fronts: readonly KitInstance[],
  awnings: readonly KitInstance[],
  winter: boolean,
): Piece[] {
  const out: Piece[] = [];
  for (const front of fronts) {
    const W = front.sx;
    const H = front.sy;
    out.push({ shape: 'plane', material: 'shop', matrix: onKit(front, [0, 0, 0.135], [W, H, 1]) });
    out.push({ shape: 'plane', material: 'glass', matrix: onKit(front, [0, 0, 0.15], [W, H, 1]) });
    for (const x of [-W / 2, -W / 4, 0, W / 4, W / 2]) {
      out.push({
        shape: 'box',
        material: 'bars',
        matrix: onKit(front, [x, 0, 0.165], [0.07, H, 0.06]),
      });
    }
    for (const y of [-H / 2, H / 2]) {
      out.push({
        shape: 'box',
        material: 'bars',
        matrix: onKit(front, [0, y, 0.165], [W + 0.07, 0.07, 0.06]),
      });
    }
    const riser = Math.max(0, front.y - H / 2 - HERO_CORNER.entrance.pavementY);
    if (riser > 0.05) {
      out.push({
        shape: 'box',
        material: 'plinth',
        matrix: onKit(front, [0, -H / 2 - riser / 2, 0.08], [W + 0.2, riser, 0.16]),
      });
    }
    out.push({
      shape: 'plane',
      material: 'pool',
      matrix: poolMatrix(
        { x: front.x, y: 0, z: front.z, yaw: front.rotationY },
        W + 1.2,
        HERO_CORNER.shop.poolM,
      ),
    });
  }
  if (winter) {
    for (const awning of awnings) {
      out.push({
        shape: 'snow',
        material: 'snow',
        matrix: onKit(
          awning,
          [0, awning.sy / 2 + 0.03, -0.02],
          [awning.sx - 0.12, 0.07, awning.sz - 0.14],
        ),
      });
    }
  }
  return out;
}

/** Snow along each storey's ledge (the kit's floor bands). */
export function ledgeSnow(bands: readonly KitInstance[]): Piece[] {
  return bands
    .filter((band) => band.sx > 2 && band.sz > 2)
    .map((band) => ({
      shape: 'snow' as const,
      material: 'snow',
      matrix: onKit(band, [0, band.sy / 2 + 0.02, 0], [band.sx + 0.01, 0.045, band.sz + 0.01]),
    }));
}

/**
 * Number 14's front door: two stone steps, a panelled door in a stone
 * surround under a lit fanlight, a steel canopy on tie rods, a brass
 * letterbox and knob, an enamel house number and a lamp, and two potted
 * conifers. Snow on the canopy, banked at the ends of the steps and
 * drifted against the wall.
 */
export function entrancePieces(door: WallPoint, winter: boolean): Piece[] {
  const e = HERO_CORNER.entrance;
  const out: Piece[] = [];
  const add = (shape: PieceShape, material: string, m: Matrix4): void => {
    out.push({ shape, material, matrix: m });
  };
  let y = e.pavementY;
  const [s0, s1] = e.steps;
  [s0, s1].forEach((step) => {
    add(
      'box',
      'stone',
      onWall(door, [0, y + e.stepRiseM / 2, step.depth / 2], [step.width, e.stepRiseM, step.depth]),
    );
    y += e.stepRiseM;
  });
  const sill = y;
  const D = e.door;
  add('box', 'door', onWall(door, [0, sill + D.height / 2, 0.16], [D.width, D.height, 0.08]));
  for (const col of [-1, 1]) {
    for (const [rowY, h] of [
      [0, 0.62],
      [0.78, 0.52],
      [1.42, 0.52],
    ] as const) {
      add(
        'box',
        'doorPanel',
        onWall(door, [col * 0.24, sill + 0.22 + rowY + h / 2, 0.205], [0.36, h, 0.03]),
      );
    }
  }
  add('box', 'brass', onWall(door, [0, sill + 1.0, 0.215], [0.3, 0.05, 0.03]));
  add('box', 'brass', onWall(door, [0.38, sill + 1.1, 0.23], [0.06, 0.06, 0.06]));
  add('box', 'door', onWall(door, [0, sill + D.height + 0.03, 0.17], [D.width + 0.08, 0.07, 0.12]));
  add(
    'plane',
    'fanlight',
    onWall(door, [0, sill + D.height + 0.06 + e.fanlightM / 2, 0.14], [D.width, e.fanlightM, 1]),
  );
  const tall = D.height + e.fanlightM + 0.12;
  const pilasterX = D.width / 2 + e.pilasterM / 2 + 0.02;
  for (const side of [-1, 1]) {
    add(
      'box',
      'stone',
      onWall(door, [side * pilasterX, sill + tall / 2, 0.16], [e.pilasterM, tall, 0.32]),
    );
    add(
      'box',
      'stone',
      onWall(door, [side * pilasterX, sill + 0.13, 0.2], [e.pilasterM + 0.08, 0.26, 0.4]),
    );
  }
  const lintelY = sill + tall + 0.15;
  add(
    'box',
    'stone',
    onWall(door, [0, lintelY, 0.19], [D.width + e.pilasterM * 2 + 0.3, 0.3, 0.38]),
  );
  /* The canopy over it all. */
  const C = e.canopy;
  const canopyY = lintelY + 0.15 + 0.08 + C.thickM / 2;
  add('box', 'metal', onWall(door, [0, canopyY, C.depth / 2], [C.width, C.thickM, C.depth]));
  add('box', 'metal', onWall(door, [0, canopyY - 0.03, C.depth], [C.width, 0.18, 0.05]));
  const anchor = canopyY + 0.75;
  const rod = Math.hypot(C.depth, anchor - canopyY);
  const rodTilt = Math.atan2(anchor - canopyY, C.depth);
  for (const side of [-1, 1]) {
    add(
      'box',
      'metal',
      onWall(
        door,
        [side * (C.width / 2 - 0.1), (anchor + canopyY) / 2, C.depth / 2],
        [0.03, 0.03, rod],
        rodTilt,
      ),
    );
  }
  /* The lamp beside the door: bracket, cap, lit glass, base. */
  const lampX = -(pilasterX + e.pilasterM / 2 + 0.35);
  add('box', 'metal', onWall(door, [lampX, e.lampY + 0.1, 0.13], [0.04, 0.04, 0.26]));
  add('box', 'metal', onWall(door, [lampX, e.lampY + 0.16, 0.3], [0.22, 0.05, 0.22]));
  add('box', 'lamp', onWall(door, [lampX, e.lampY, 0.3], [0.16, 0.26, 0.16]));
  add('box', 'metal', onWall(door, [lampX, e.lampY - 0.15, 0.3], [0.19, 0.04, 0.19]));
  /* The house number and the bell panel, on the wall right of the door. */
  const plaqueX = pilasterX + e.pilasterM / 2 + 0.32;
  add(
    'plane',
    'plaque',
    onWall(door, [plaqueX, sill + 1.65, 0.025], [e.plaque.width, e.plaque.height, 1]),
  );
  add('box', 'metal', onWall(door, [plaqueX, sill + 1.1, 0.02], [0.15, 0.26, 0.04]));
  /* Two potted conifers. */
  const sh = e.shrub;
  for (const side of [-1, 1]) {
    const x = side * (s0.width / 2 + 0.45);
    add(
      'box',
      'pot',
      onWall(door, [x, e.pavementY + sh.potM / 2, 0.45], [sh.potM, sh.potM, sh.potM]),
    );
    add(
      'snow',
      'leaf',
      onWall(
        door,
        [x, e.pavementY + sh.potM + sh.heightM * 0.35, 0.45],
        [0.55, sh.heightM * 0.7, 0.55],
      ),
    );
    add(
      'snow',
      'leaf',
      onWall(
        door,
        [x, e.pavementY + sh.potM + sh.heightM * 0.78, 0.45],
        [0.34, sh.heightM * 0.4, 0.34],
      ),
    );
    if (winter) {
      add(
        'snow',
        'snow',
        onWall(door, [x, e.pavementY + sh.potM + sh.heightM * 0.98, 0.45], [0.2, 0.12, 0.2]),
      );
      add(
        'snow',
        'snow',
        onWall(door, [x, e.pavementY + sh.potM + sh.heightM * 0.7, 0.45], [0.46, 0.09, 0.46]),
      );
      add(
        'snow',
        'snow',
        onWall(
          door,
          [x, e.pavementY + sh.potM + 0.02, 0.45],
          [sh.potM - 0.04, 0.05, sh.potM - 0.04],
        ),
      );
    }
  }
  if (winter) {
    add(
      'snow',
      'snow',
      onWall(
        door,
        [0, canopyY + C.thickM / 2 + 0.045, C.depth / 2 - 0.02],
        [C.width - 0.08, 0.09, C.depth - 0.08],
      ),
    );
    const top0 = e.pavementY + e.stepRiseM;
    for (const side of [-1, 1]) {
      add(
        'snow',
        'snow',
        onWall(
          door,
          [side * (s0.width / 2 - 0.22), top0 + 0.03, s0.depth / 2 + 0.02],
          [0.42, 0.07, s0.depth - 0.08],
        ),
      );
      add(
        'snow',
        'snow',
        onWall(
          door,
          [side * (s1.width / 2 - 0.18), top0 + e.stepRiseM + 0.03, s1.depth / 2],
          [0.32, 0.06, s1.depth - 0.08],
        ),
      );
      add(
        'snow',
        'snow',
        onWall(door, [side * (s0.width / 2 + 1.15), e.pavementY + 0.06, 0.2], [0.9, 0.14, 0.38]),
      );
    }
  }
  return out;
}

/** Where the door lamp's own light hangs, district metres. */
export function lampLightAt(door: WallPoint): [number, number, number] {
  const e = HERO_CORNER.entrance;
  const m = onWall(door, [-(e.door.width / 2 + e.pilasterM + 0.4), e.lampY, 0.6], [1, 1, 1]);
  const at = new Vector3().setFromMatrixPosition(m);
  return [at.x, at.y, at.z];
}
