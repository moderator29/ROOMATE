/**
 * The loading bay: the back of the market hall and the van in front of it,
 * as four merged shapes (matte, gloss, metal, light), so the whole set is
 * four draws. Metres; the porter runs along z = 0 and the camera is at +z.
 */

import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { facedBox } from '../kit/index.ts';
import { LOOK } from './look.ts';

type V3 = readonly [number, number, number];
export type BayFinish = 'matte' | 'gloss' | 'metal' | 'light';

/** The van: its back edge, its bed and its inside. */
export const VAN = { back: -2.3, bed: 0.8, width: 2.5, top: 3.0, long: 3.4 } as const;
/** The wall of the hall. */
export const WALL_Z = -6.2;

const WINDOWS = [-11.4, -9.5, -7.6, -5.7, -3.8, -1.9, 0, 1.9, 3.8, 5.7, 7.6, 9.5, 11.4] as const;

class Bay {
  private readonly parts: Record<BayFinish, BufferGeometry[]> = {
    matte: [],
    gloss: [],
    metal: [],
    light: [],
  };

  add(finish: BayFinish, geometry: BufferGeometry, colour: string, at: V3, shade = 1): void {
    const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
    flat.translate(at[0], at[1], at[2]);
    const c = new Color(colour).multiplyScalar(shade);
    const count = flat.getAttribute('position').count;
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) data.set([c.r, c.g, c.b], i * 3);
    flat.setAttribute('color', new BufferAttribute(data, 3));
    this.parts[finish].push(flat);
  }

  box(finish: BayFinish, colour: string, at: V3, size: V3, edge = 0.015, shade = 1): void {
    const g =
      edge === 0
        ? new BoxGeometry(...size)
        : new RoundedBoxGeometry(size[0], size[1], size[2], 1, edge);
    this.add(finish, g, colour, at, shade);
  }

  done(): Record<BayFinish, BufferGeometry> {
    const join = (finish: BayFinish): BufferGeometry => mergeGeometries(this.parts[finish]);
    return {
      matte: join('matte'),
      gloss: join('gloss'),
      metal: join('metal'),
      light: join('light'),
    };
  }
}

/** An arch: a flat face `w` by `h` with a round head, `deep` metres thick. */
function arch(w: number, h: number, deep: number): BufferGeometry {
  const s = new Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
  s.lineTo(w / 2, 0);
  s.lineTo(-w / 2, 0);
  return new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 14 });
}

/** Every arch's glass as one shape, neighbours showing different halves of the hall inside. */
export function windowShape(): BufferGeometry {
  const w = 1.22;
  const h = 1.72;
  return mergeGeometries(
    WINDOWS.map((x, i) => {
      const s = new Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(-w / 2, h - w / 2);
      s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
      s.lineTo(w / 2, 0);
      const pane = new ShapeGeometry(s, 14);
      const at = pane.getAttribute('position');
      const uv = pane.getAttribute('uv');
      for (let p = 0; p < at.count; p += 1) {
        const across = (at.getX(p) + w / 2) / w;
        uv.setXY(p, ((i % 2) + 0.04 + across * 0.92) / 2, at.getY(p) / h);
      }
      pane.translate(x, 4.82, WALL_Z + 0.15);
      return pane;
    }),
  );
}

function hall(bay: Bay): void {
  const z = WALL_Z;
  const { stone, stoneDark, glass, frame } = LOOK;
  /* Coursed stone: long blocks, each its own shade, joints between them. */
  let n = 0;
  for (let row = 0; row < 14; row += 1) {
    const y = 0.25 + row * 0.5;
    for (let i = -8; i <= 8; i += 1) {
      n += 1;
      const shade = 0.82 + ((n * 37) % 23) / 80;
      const x = i * 1.8 + (row % 2) * 0.9;
      bay.add('matte', facedBox(1.78, 0.48, 0.4, 0.02, 'front'), stone, [x, y, z - 0.2], shade);
    }
  }
  bay.box('matte', stoneDark, [0, 3.5, z - 0.42], [32, 7, 0.1], 0, 0.6);
  bay.box('matte', stone, [0, 7.12, z], [32, 0.24, 0.8], 0.03, 1.08);
  bay.box('matte', stoneDark, [0, 6.92, z + 0.05], [32, 0.12, 0.6], 0.02);
  for (const x of WINDOWS) {
    /* The lit arch, its stone surround and its glazing bars. */
    bay.add('matte', arch(1.5, 1.95, 0.12), stone, [x, 4.72, z], 1.12);
    for (const at of [-0.3, 0, 0.3]) {
      bay.box('metal', frame, [x + at, 5.6, z + 0.18], [0.035, 1.6, 0.05], 0);
    }
    for (const at of [5.15, 5.6]) bay.box('metal', frame, [x, at, z + 0.18], [1.2, 0.035, 0.05], 0);
    bay.box('matte', stone, [x, 4.7, z + 0.12], [1.62, 0.12, 0.4], 0.02, 1.1);
  }
  /* Ground floor: shutters down either side, one up behind the van. */
  for (const x of [-8.2, -4.4, 4.4, 8.2]) {
    bay.box('metal', '#5d6d6a', [x, 1.45, z + 0.08], [2.6, 2.9, 0.08], 0.02);
    for (let i = 0; i < 14; i += 1) {
      const slat = facedBox(2.5, 0.13, 0.05, 0.02, 'front');
      bay.add('metal', slat, '#6f807c', [x, 0.16 + i * 0.2, z + 0.14]);
    }
  }
  bay.box('light', glass, [0, 1.5, z + 0.03], [4.4, 3, 0.05], 0, 0.42);
  bay.box('matte', LOOK.fascia, [0, 3.86, z + 0.28], [5.0, 0.86, 0.3], 0.04);
  /* The step the bay sits against, and its painted edge. */
  bay.box('matte', stoneDark, [0, 0.12, z + 0.8], [32, 0.24, 1.2], 0.03);
  for (let i = -24; i <= 24; i += 1) {
    if (i % 2 === 0) bay.box('matte', '#e8b52c', [i * 0.6, 0.2, z + 1.42], [0.58, 0.1, 0.03], 0);
  }
  /* A drainpipe, a lantern each side of the van. */
  for (const x of [-2.95, 2.95]) {
    bay.add('metal', new CylinderGeometry(0.06, 0.06, 6.8, 10), frame, [x, 3.4, z + 0.14]);
    bay.box('metal', frame, [x * 0.86, 3.1, z + 0.35], [0.05, 0.05, 0.5], 0);
    bay.add('light', new SphereGeometry(0.13, 12, 10), LOOK.bulb, [x * 0.86, 2.94, z + 0.56], 1.5);
  }
}

function van(bay: Bay): void {
  const { back, bed, width: w, top, long } = VAN;
  const mid = back - long / 2;
  const { van: paint, vanStripe, vanDark, ply, rubber } = LOOK;
  /* The box: two sides, roof and front wall, hollow so the load shows. */
  for (const side of [-1, 1] as const) {
    bay.box(
      'gloss',
      paint,
      [side * (w / 2 - 0.04), (bed + top) / 2, mid],
      [0.08, top - bed, long],
      0.03,
    );
    bay.box(
      'gloss',
      vanStripe,
      [side * (w / 2 + 0.003), bed + 0.55, mid],
      [0.02, 0.26, long - 0.1],
      0,
    );
    bay.box(
      'matte',
      ply,
      [side * (w / 2 - 0.1), 1.75, mid],
      [0.03, top - bed - 0.2, long - 0.1],
      0,
      0.85,
    );
    /* The door frame, tail lamp, hinge posts. */
    bay.box(
      'gloss',
      paint,
      [side * (w / 2 - 0.05), (bed + top) / 2, back - 0.02],
      [0.14, top - bed + 0.04, 0.14],
      0.03,
      1.05,
    );
    bay.box(
      'light',
      LOOK.tail,
      [side * (w / 2 - 0.05), bed + 0.32, back + 0.06],
      [0.1, 0.34, 0.03],
      0.012,
      1.5,
    );
    bay.box(
      'light',
      '#ffb347',
      [side * (w / 2 - 0.05), bed + 0.58, back + 0.06],
      [0.1, 0.12, 0.03],
      0.012,
      1.1,
    );
    /* The open door, swung right back, with its rail and hinges. */
    const doorX = side * (w / 2 + 0.6);
    bay.box('gloss', paint, [doorX, (bed + top) / 2, back - 0.02], [1.14, top - bed, 0.07], 0.03);
    for (const y of [0.95, 1.8, 2.65]) {
      bay.box('metal', vanDark, [side * (w / 2 + 0.03), y, back + 0.02], [0.12, 0.09, 0.09], 0.015);
    }
    bay.box(
      'metal',
      '#aab2b8',
      [side * (w / 2 + 0.2), 1.35, back + 0.06],
      [0.03, 0.7, 0.05],
      0.012,
    );
    /* Wheel, arch and mudflap. */
    const wheel = new CylinderGeometry(0.4, 0.4, 0.26, 22);
    wheel.rotateZ(Math.PI / 2);
    bay.add('matte', wheel, rubber, [side * (w / 2 - 0.2), 0.4, back - 0.75]);
    bay.box('matte', rubber, [side * (w / 2 - 0.2), 0.36, back - 0.24], [0.3, 0.44, 0.03], 0);
    /* The shelves the load stands on. */
    for (const y of [1.18, 1.72, 2.26]) {
      bay.box('matte', ply, [side * 0.84, y, mid + 0.1], [0.62, 0.035, long - 0.3], 0.008);
      bay.box('metal', '#aab2b8', [side * 0.55, y, back - 0.12], [0.03, 0.05, 0.03], 0);
    }
    bay.box('metal', '#aab2b8', [side * 0.55, 1.7, back - 0.12], [0.035, 2.1, 0.035], 0.008);
  }
  bay.box('gloss', paint, [0, top + 0.02, mid], [w, 0.1, long], 0.04, 1.04);
  bay.box('gloss', vanStripe, [0, top - 0.09, back + 0.03], [w - 0.3, 0.16, 0.05], 0.02);
  bay.box('light', '#fff0cf', [0, top - 0.24, back - 0.9], [0.9, 0.04, 0.14], 0.01, 1.7);
  bay.box('matte', ply, [0, 1.8, back - long + 0.1], [w - 0.2, top - bed, 0.05], 0, 0.7);
  bay.box('matte', ply, [0, bed - 0.02, mid], [w - 0.12, 0.05, long], 0.01, 0.95);
  /* Under the bed: chassis, bumper with its chevrons, the step, the plate. */
  bay.box('metal', vanDark, [0, bed - 0.16, mid], [w - 0.3, 0.22, long - 0.1], 0.02);
  bay.box('metal', '#8d969c', [0, 0.45, back + 0.12], [w - 0.1, 0.17, 0.2], 0.03);
  for (let i = -5; i <= 5; i += 1) {
    bay.box(
      'matte',
      i % 2 === 0 ? '#e8b52c' : vanStripe,
      [i * 0.2, 0.45, back + 0.225],
      [0.17, 0.1, 0.012],
      0,
    );
  }
}

/** The porter's own lamp: a battered yellow flood on three legs, pointed at the job. */
export const LAMP = { x: -1.44, y: 1.2, z: 1.25 } as const;

function lamp(bay: Bay): void {
  const { x, y, z } = LAMP;
  for (let i = 0; i < 3; i += 1) {
    const round = (i / 3) * Math.PI * 2 + 0.5;
    const leg = new CylinderGeometry(0.014, 0.014, 0.84, 7);
    leg.translate(0, -0.42, 0);
    leg.rotateX(0.36);
    leg.rotateY(round);
    bay.add('metal', leg, LOOK.vanDark, [x, 0.79, z]);
  }
  bay.add('metal', new CylinderGeometry(0.018, 0.018, 0.5, 8), '#aab2b8', [x, 0.95, z]);
  /* The head, turned in towards him and a little up at the stack. */
  const turned = (g: BufferGeometry): BufferGeometry => {
    g.rotateX(-0.12);
    g.rotateY(Math.PI - 0.88);
    return g;
  };
  bay.add('gloss', turned(new RoundedBoxGeometry(0.36, 0.26, 0.1, 2, 0.025)), '#e8a91c', [x, y, z]);
  const glass = new BoxGeometry(0.3, 0.2, 0.012);
  glass.translate(0, 0, 0.056);
  bay.add('light', turned(glass), '#fff3d6', [x, y, z], 1.9);
}

function floorThings(bay: Bay): void {
  /* The bay's painted lines, worn, and a drain. */
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 7; i += 1) {
      if ((i + side) % 4 === 0) continue;
      bay.box(
        'matte',
        LOOK.paint,
        [side * 1.72, 0.004, 1.5 - i * 0.55],
        [0.09, 0.008, 0.46],
        0,
        0.72,
      );
    }
  }
  bay.box('metal', '#2a2d33', [-1.05, 0.004, -0.95], [0.5, 0.012, 0.32], 0);
  for (let i = 0; i < 6; i += 1) {
    bay.box('metal', '#596067', [-1.25 + i * 0.08, 0.012, -0.95], [0.03, 0.01, 0.28], 0);
  }
  /* A hose, coiled and never put away. */
  for (let i = 0; i < 4; i += 1) {
    const ring = new TorusGeometry(0.2 + (i % 2) * 0.035, 0.022, 6, 26);
    ring.rotateX(Math.PI / 2);
    bay.add('gloss', ring, '#2f7a55', [3.1, 0.03 + i * 0.035, -0.9]);
  }
}

export function bayShapes(): Record<BayFinish, BufferGeometry> {
  const bay = new Bay();
  hall(bay);
  van(bay);
  floorThings(bay);
  lamp(bay);
  return bay.done();
}
