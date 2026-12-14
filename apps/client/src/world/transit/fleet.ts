/**
 * Every vehicle on screen, in eight draw calls.
 *
 * The founder's note on `docs/refs/founder/02-street-cars-wrong.png` is the
 * brief for this file: "things called car that don't look like". The answer
 * he asked for by name is a vehicle that holds up from any angle — round
 * wheels with a tyre that has thickness and a shoulder, a rim you can see
 * turn, arches over the wheels, a glasshouse with a windscreen and a rear
 * window, lamps at both ends, bumpers, a grille, mirrors, door seams, and
 * ground clearance under all of it.
 *
 * Matching `docs/refs/city/27-street-junction-traffic-crossings.jpg` and
 * `docs/refs/city/05-busy-junction-crossings.png`: a dark glasshouse that
 * wraps the cabin on four sides, black tyres with a pale hub face, and a
 * silhouette that is readable from behind and from above as well as from
 * the kerb. Our own chunky low-poly palette, never their art.
 *
 * Eight `InstancedMesh`es — hull, cabin, glass, tyre, rim, arch, lamp,
 * trim — however many vehicles there are. A new vehicle costs twenty-eight
 * matrices and no draw call. The street's budget is 40 (`docs/FEEL.md` §6);
 * the district spends 23 to 26, and this spends 8 of what is left.
 *
 * Materials are flat Lambert and matte, like the district's own: paint comes
 * from the instance, so one material paints a street of different vehicles.
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  type InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector2,
  Vector3,
} from 'three';
import { VEHICLE_SHAPE, vehicleKind, type VehicleKind, type VehicleKindId } from '@roomate/content';

/** One vehicle, as the renderer needs it: where, which way, what and what colour. */
export interface DrawnVehicle {
  readonly x: number;
  readonly z: number;
  /** Radians about Y. 0 points along +Z, as everything else in the sim does. */
  readonly facing: number;
  readonly kindId: VehicleKindId;
  readonly colour: string;
  /** How far the wheels have turned, in radians. Left out, they stand still. */
  readonly spin?: number;
  /** How far the front wheels are turned, in radians. Left is negative. */
  readonly steer?: number;
  /**
   * What the engine is doing, for the sound engine's `TrafficEar`: which
   * vehicle (stable id), how fast, and the throttle when it is known.
   */
  readonly sound?: { readonly id: number; readonly speedMps: number; readonly throttle?: number };
}

/** The eight parts a vehicle is drawn from, each one an instanced mesh. */
export const FLEET_PARTS = [
  'hull',
  'cabin',
  'glass',
  'tyre',
  'rim',
  'arch',
  'lamp',
  'trim',
] as const;

export type FleetPart = (typeof FLEET_PARTS)[number];

/** How many instances of each part one vehicle uses. */
export const PER_VEHICLE: Readonly<Record<FleetPart, number>> = {
  hull: 1,
  cabin: 1,
  glass: 1,
  tyre: 4,
  rim: 4,
  arch: 4,
  /** Two at the nose and two at the tail: a face, not a strip light. */
  lamp: 4,
  /**
   * Two bumpers, a grille, two mirrors, four door seams, and three more
   * for whatever the kind needs them for: a pickup's bed walls, or a
   * two-wheeler's handlebars, saddle and forks.
   */
  trim: 12,
};

/**
 * The parts a vehicle drops when it is far away.
 *
 * Eighteen of its twenty-eight pieces and over half its triangles, none of
 * them a pixel wide at thirty metres on a phone.
 */
export const DETAIL_PARTS: readonly FleetPart[] = ['rim', 'arch', 'trim'];

/** The meshes to write into. Null while React is still mounting them. */
export type FleetMeshes = Readonly<Record<FleetPart, InstancedMesh | null>>;

const UNIT_BOX = new BoxGeometry(1, 1, 1);

/** A corner of a cross-section, in the part's own unit space. */
type Corner = readonly [number, number, number];
/** Four corners, in order around the section. */
type Ring = readonly [Corner, Corner, Corner, Corner];

function centreOf(points: readonly Corner[]): Corner {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const point of points) {
    x += point[0];
    y += point[1];
    z += point[2];
  }
  const n = points.length;
  return [x / n, y / n, z / n];
}

/**
 * A skin over a run of four-corner sections.
 *
 * Every part of a vehicle used to be the same unit cube at a different
 * scale, which is why the founder photographed a crate: a cube has one hard
 * highlight edge down each corner and no amount of composition hides it.
 * Sections give a raked nose, a tapered roof and a bevel at every edge for
 * eight triangles a segment.
 *
 * Winding is worked out rather than assumed: a face is wound so that its
 * normal points away from the middle of the pair of sections it spans,
 * which is right for any shape that does not fold back on itself and saves
 * every caller from reasoning about handedness.
 */
function skin(
  rings: readonly Ring[],
  capped: boolean,
  skip: readonly number[] = [],
): BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  for (const ring of rings) {
    for (const corner of ring) positions.push(corner[0], corner[1], corner[2]);
  }

  const quad = (a: number, b: number, c: number, d: number, away: Corner): void => {
    const at = (i: number): Corner => [
      positions[i * 3] ?? 0,
      positions[i * 3 + 1] ?? 0,
      positions[i * 3 + 2] ?? 0,
    ];
    const p0 = at(a);
    const p1 = at(b);
    const p2 = at(c);
    const u: Corner = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const v: Corner = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const normal: Corner = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const face = centreOf([p0, p1, p2, at(d)]);
    const out: Corner = [face[0] - away[0], face[1] - away[1], face[2] - away[2]];
    const facing = normal[0] * out[0] + normal[1] * out[1] + normal[2] * out[2];
    if (facing >= 0) index.push(a, b, c, a, c, d);
    else index.push(a, d, c, a, c, b);
  };

  for (let ring = 0; ring + 1 < rings.length; ring += 1) {
    const here = rings[ring];
    const next = rings[ring + 1];
    if (here === undefined || next === undefined) continue;
    const middle = centreOf([...here, ...next]);
    const a = ring * 4;
    const b = (ring + 1) * 4;
    for (let corner = 0; corner < 4; corner += 1) {
      if (skip.includes(corner)) continue;
      const after = (corner + 1) % 4;
      quad(a + corner, b + corner, b + after, a + after, middle);
    }
  }

  if (capped && rings.length >= 2) {
    const first = rings[0];
    const last = rings[rings.length - 1];
    const second = rings[1];
    const penultimate = rings[rings.length - 2];
    if (first && last && second && penultimate) {
      const tail = (rings.length - 1) * 4;
      quad(0, 1, 2, 3, centreOf([...second]));
      quad(tail, tail + 1, tail + 2, tail + 3, centreOf([...penultimate]));
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * One station of a body: how wide and how tall it is at a point along it.
 *
 * `z` runs from the tail at -0.5 to the nose at +0.5, and everything is in
 * a unit box, so one geometry serves a runabout and a coach alike — the
 * instance's scale does the rest.
 */
interface Station {
  readonly z: number;
  readonly halfWidth: number;
  readonly bottom: number;
  readonly top: number;
}

function ringsOf(stations: readonly Station[]): readonly Ring[] {
  return stations.map(
    (station): Ring => [
      [-station.halfWidth, station.bottom, station.z],
      [station.halfWidth, station.bottom, station.z],
      [station.halfWidth, station.top, station.z],
      [-station.halfWidth, station.top, station.z],
    ],
  );
}

/** A closed body: a hull or a cabin. */
function bodyGeometry(stations: readonly Station[]): BufferGeometry {
  return skin(ringsOf(stations), true);
}

/**
 * The glasshouse: the ends and the two flanks, with no roof and no sill.
 *
 * A section's corners run bottom-left, bottom-right, top-right, top-left,
 * so the wall between corners 0 and 1 is the sill and the one between 2 and
 * 3 is the roof. Leave those two out and keep the caps, and what is left is
 * a windscreen, a rear window and a side window on each flank — with the
 * cabin's painted roof showing above them, which is what a car looks like
 * from a three-quarter camera.
 */
function glasshouseGeometry(stations: readonly Station[]): BufferGeometry {
  return skin(ringsOf(stations), true, [0, 2]);
}

/**
 * The hull: a nose that rakes, a waist that is widest at the doors, and a
 * bevel at every edge. Measured by eye against the chunky low-poly props in
 * `docs/refs/`, not copied from anything.
 */
export const HULL_GEOMETRY = bodyGeometry([
  { z: -0.5, halfWidth: 0.4, bottom: -0.32, top: 0.3 },
  { z: -0.44, halfWidth: 0.49, bottom: -0.46, top: 0.46 },
  { z: -0.12, halfWidth: 0.5, bottom: -0.5, top: 0.5 },
  { z: 0.2, halfWidth: 0.5, bottom: -0.5, top: 0.44 },
  { z: 0.42, halfWidth: 0.47, bottom: -0.46, top: 0.24 },
  { z: 0.5, halfWidth: 0.38, bottom: -0.3, top: 0.1 },
]);

/** The cabin: a greenhouse, narrower at the roof, raked at the windscreen. */
const CABIN_STATIONS: readonly Station[] = [
  { z: -0.5, halfWidth: 0.44, bottom: -0.5, top: 0.26 },
  { z: -0.36, halfWidth: 0.5, bottom: -0.5, top: 0.46 },
  { z: 0.1, halfWidth: 0.48, bottom: -0.5, top: 0.5 },
  { z: 0.38, halfWidth: 0.45, bottom: -0.5, top: 0.3 },
  { z: 0.5, halfWidth: 0.4, bottom: -0.5, top: 0.06 },
];

export const CABIN_GEOMETRY = bodyGeometry(CABIN_STATIONS);

/**
 * The glasshouse's own sections: the cabin's, cut down to the window band.
 *
 * Cut rather than scaled. Scaling the cabin's shape in two axes and not the
 * third changes every rake on it, so the pane and the paint behind it stop
 * being parallel and cross somewhere along the windscreen — which is the
 * dark streaking the coordinator photographed. Cutting the stations keeps
 * the two shapes similar, and then one uniform step outwards puts the glass
 * clear of the paint everywhere at once.
 */
const GLASS_STATIONS: readonly Station[] = CABIN_STATIONS.map((station) => ({
  z: station.z,
  halfWidth: station.halfWidth,
  bottom: station.bottom + (station.top - station.bottom) * 0.12,
  top: station.bottom + (station.top - station.bottom) * 0.74,
}));

/**
 * The glasshouse: a windscreen, a rear window and a window on each flank,
 * in one draw call, raked with the cabin that carries them.
 */
export const GLASS_GEOMETRY = glasshouseGeometry(GLASS_STATIONS);

/**
 * The tyre: turned on a lathe, so it has a tread band, a shoulder that
 * rounds into the sidewall and a hole for the rim to sit in.
 *
 * Twelve sides around. Diameter and width are both 1, so the instance
 * scales it by the kind's wheel radius like every other part.
 */
export const TYRE_GEOMETRY = ((): BufferGeometry => {
  /* Six points, which is five rings of triangles: a tread band, a shoulder
     each side and a sidewall each side. A seventh ring is 192 triangles a
     vehicle for a rounder corner nobody sees at street distance. */
  const profile = [
    new Vector2(0.28, -0.5),
    new Vector2(0.43, -0.46),
    new Vector2(0.5, -0.3),
    new Vector2(0.5, 0.3),
    new Vector2(0.43, 0.46),
    new Vector2(0.28, 0.5),
  ];
  const tyre = new LatheGeometry(profile, 12);
  /* The lathe turns about Y; an axle lies across the vehicle. */
  tyre.rotateZ(Math.PI / 2);
  return tyre;
})();

/**
 * The rim: a disc with a dozen spokes, so a wheel that is turning looks
 * like it is turning. A plain cylinder does not — it is its own blur.
 */
export const RIM_GEOMETRY = ((): BufferGeometry => {
  const spokes = 12;
  const positions: number[] = [];
  const index: number[] = [];
  /* Two hub centres, then a ring of alternating deep and shallow points on
     each face: the dozen flats catch the light differently as it turns. */
  positions.push(-0.5, 0, 0, 0.5, 0, 0);
  for (let side = 0; side < 2; side += 1) {
    const x = side === 0 ? -0.5 : 0.5;
    for (let step = 0; step < spokes; step += 1) {
      const angle = (step / spokes) * Math.PI * 2;
      const radius = step % 2 === 0 ? 0.5 : 0.38;
      positions.push(x, Math.sin(angle) * radius, Math.cos(angle) * radius);
    }
  }
  const ringAt = (side: number, step: number): number =>
    2 + side * spokes + (((step % spokes) + spokes) % spokes);
  for (let step = 0; step < spokes; step += 1) {
    /* A face each side, wound outwards, and the band between them. */
    index.push(0, ringAt(0, step + 1), ringAt(0, step));
    index.push(1, ringAt(1, step), ringAt(1, step + 1));
    index.push(ringAt(0, step), ringAt(0, step + 1), ringAt(1, step + 1));
    index.push(ringAt(0, step), ringAt(1, step + 1), ringAt(1, step));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
})();

/**
 * The arch over a wheel: a fender swept over the top of the tyre, flared
 * a little proud of the flank, open underneath where the wheel goes.
 *
 * In the same unit as the tyre — diameter 1 — so the two take the same
 * scale and an arch can never end up under its own wheel.
 */
export const ARCH_GEOMETRY = ((): BufferGeometry => {
  const steps = 6;
  const inner = 0.5 * VEHICLE_SHAPE.archInner;
  const outer = 0.5 * VEHICLE_SHAPE.archOuter;
  const rings: Ring[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const angle = (step / steps) * Math.PI;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    rings.push([
      [-0.5, sin * inner, cos * inner],
      [0.5, sin * inner, cos * inner],
      [0.5, sin * outer, cos * outer],
      [-0.5, sin * outer, cos * outer],
    ]);
  }
  return skin(rings, true);
})();

/** Glass used to be a box; lamps and trim still are, which is what they are. */
export const VEHICLE_GEOMETRY = UNIT_BOX;

/** Hull, cabin, arch, lamp and trim take the instance colour; rubber does not. */
export const VEHICLE_MATERIAL = new MeshLambertMaterial({ flatShading: true });
export const GLASS_MATERIAL = new MeshLambertMaterial({
  flatShading: true,
  color: VEHICLE_SHAPE.glassColour,
});
export const WHEEL_MATERIAL = new MeshLambertMaterial({
  flatShading: true,
  color: VEHICLE_SHAPE.wheelColour,
});
export const RIM_MATERIAL = new MeshLambertMaterial({
  flatShading: true,
  color: VEHICLE_SHAPE.rimColour,
});

/** What each part is drawn with, so one component can mount all eight. */
export const PART_GEOMETRY: Readonly<Record<FleetPart, BufferGeometry>> = {
  hull: HULL_GEOMETRY,
  cabin: CABIN_GEOMETRY,
  glass: GLASS_GEOMETRY,
  tyre: TYRE_GEOMETRY,
  rim: RIM_GEOMETRY,
  arch: ARCH_GEOMETRY,
  lamp: VEHICLE_GEOMETRY,
  trim: VEHICLE_GEOMETRY,
};

export const PART_MATERIAL: Readonly<Record<FleetPart, MeshLambertMaterial>> = {
  hull: VEHICLE_MATERIAL,
  cabin: VEHICLE_MATERIAL,
  glass: GLASS_MATERIAL,
  tyre: WHEEL_MATERIAL,
  rim: RIM_MATERIAL,
  arch: VEHICLE_MATERIAL,
  lamp: VEHICLE_MATERIAL,
  trim: VEHICLE_MATERIAL,
};

/**
 * How many instances of each part the renderer is asked to draw.
 *
 * Hiding an instance by scaling it to nothing stops it covering pixels, but
 * its triangles are still transformed: an instanced mesh draws every slot
 * up to its `count` whatever is in them. So the slots are kept in order of
 * distance and the count is moved instead, which is the only way a detail
 * tier saves anything a budget is written in.
 *
 * `bodies` are slots with a hull in them; `detailed` is how many of those,
 * counting from the first, are near enough to wear their small parts.
 */
export function setFleetCounts(meshes: FleetMeshes, bodies: number, detailed: number): void {
  for (const part of FLEET_PARTS) {
    const mesh = meshes[part];
    if (mesh === null) continue;
    const slots = DETAIL_PARTS.includes(part) ? Math.min(detailed, bodies) : bodies;
    mesh.count = Math.max(0, slots) * PER_VEHICLE[part];
  }
}

const matrix = new Matrix4();
const position = new Vector3();
const scale = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');
const tint = new Color();

/**
 * Where the wheels sit, as a fraction of the body: front and back, each side.
 * The first two are the front pair, and the front pair is the one that steers.
 */
const WHEEL_SPOTS: readonly { readonly along: number; readonly across: number }[] = [
  { along: 1, across: 0.44 },
  { along: 1, across: -0.44 },
  { along: -1, across: 0.44 },
  { along: -1, across: -0.44 },
];

/** The front pair, which steers and which wears the mirrors' side. */
const FRONT_WHEELS = 2;

function place(
  mesh: InstancedMesh,
  index: number,
  x: number,
  y: number,
  z: number,
  facing: number,
  sx: number,
  sy: number,
  sz: number,
  pitch = 0,
): void {
  /* 'YXZ': the yaw turns the vehicle, and the pitch then turns the wheel
     about its own axle rather than about the world's. */
  euler.set(pitch, facing, 0);
  rotation.setFromEuler(euler);
  position.set(x, y, z);
  scale.set(sx, sy, sz);
  matrix.compose(position, rotation, scale);
  mesh.setMatrixAt(index, matrix);
}

/** An instance nobody can see: scaled to nothing, rather than left stale. */
function hide(mesh: InstancedMesh, index: number): void {
  place(mesh, index, 0, -50, 0, 0, 0, 0, 0);
}

/**
 * A bicycle, a scooter or a motorcycle, written into the same eight meshes.
 *
 * Two wheels on the centre line, a frame rather than a hull, no glasshouse
 * and no fender flares — and the three trim slots a car spends on door
 * seams go on handlebars, a saddle and a pair of forks. Every part it does
 * not use is hidden, so a motorcycle and a lorry can share a slot.
 */
function writeTwoWheeler(
  meshes: FleetMeshes,
  slot: number,
  vehicle: DrawnVehicle,
  kind: VehicleKind,
  spin: number,
  steer: number,
  close: boolean,
): void {
  const { hull, cabin, glass, tyre, rim, arch, lamp, trim } = meshes;
  if (
    hull === null ||
    cabin === null ||
    glass === null ||
    tyre === null ||
    rim === null ||
    arch === null ||
    lamp === null ||
    trim === null
  ) {
    return;
  }
  const sin = Math.sin(vehicle.facing);
  const cos = Math.cos(vehicle.facing);
  const atX = (along: number, across: number): number => vehicle.x + sin * along + cos * across;
  const atZ = (along: number, across: number): number => vehicle.z + cos * along - sin * across;
  const paint = tint.set(vehicle.colour).getHex();

  const wheelY = kind.wheelRadius;
  const frameY = kind.wheelRadius + kind.height / 2;
  /* The frame is a narrow spine, not a body: a motorcycle seen head-on is
     a rider's width and no more. */
  place(
    hull,
    slot,
    vehicle.x,
    frameY,
    vehicle.z,
    vehicle.facing,
    kind.width * VEHICLE_SHAPE.frameWidth,
    kind.height * 0.74,
    kind.length * 0.52,
  );
  hull.setColorAt(slot, tint.setHex(paint));

  /* The tank and the seat, in one piece, over the back wheel. */
  const seatBack = kind.length * 0.02;
  place(
    cabin,
    slot,
    atX(-seatBack, 0),
    frameY + kind.height / 2 + kind.cabinHeight / 2,
    atZ(-seatBack, 0),
    vehicle.facing,
    kind.width * 0.8,
    kind.cabinHeight,
    kind.cabinLength,
  );
  cabin.setColorAt(slot, tint.setHex(paint).multiplyScalar(VEHICLE_SHAPE.cabinShade));
  hide(glass, slot);

  const tyreWidth = kind.wheelRadius * VEHICLE_SHAPE.wheelWidth * 0.7;
  [1, -1].forEach((end, index) => {
    const along = end * kind.axleAlong * kind.length;
    const x = atX(along, 0);
    const z = atZ(along, 0);
    const turned = index === 0 ? vehicle.facing + steer : vehicle.facing;
    const at = slot * PER_VEHICLE.tyre + index;
    place(
      tyre,
      at,
      x,
      wheelY,
      z,
      turned,
      tyreWidth,
      kind.wheelRadius * 2,
      kind.wheelRadius * 2,
      spin,
    );
    if (close) {
      place(
        rim,
        slot * PER_VEHICLE.rim + index,
        x,
        wheelY,
        z,
        turned,
        tyreWidth * VEHICLE_SHAPE.rimWidth,
        kind.wheelRadius * 2 * VEHICLE_SHAPE.rimRadius,
        kind.wheelRadius * 2 * VEHICLE_SHAPE.rimRadius,
        spin,
      );
      /* One mudguard, over the front wheel. A guard over both is a scooter
         whatever the kind is, and a bicycle does not have them anyway. */
      if (index === 0 && kind.mudguard === true) {
        place(
          arch,
          slot * PER_VEHICLE.arch + index,
          x,
          wheelY,
          z,
          turned,
          tyreWidth * 1.15,
          kind.wheelRadius * 2,
          kind.wheelRadius * 2,
        );
        arch.setColorAt(
          slot * PER_VEHICLE.arch + index,
          tint.setHex(paint).multiplyScalar(VEHICLE_SHAPE.archShade),
        );
      } else {
        hide(arch, slot * PER_VEHICLE.arch + index);
      }
    } else {
      hide(rim, slot * PER_VEHICLE.rim + index);
      hide(arch, slot * PER_VEHICLE.arch + index);
    }
  });
  for (let spare = 2; spare < PER_VEHICLE.tyre; spare += 1) {
    hide(tyre, slot * PER_VEHICLE.tyre + spare);
    hide(rim, slot * PER_VEHICLE.rim + spare);
    hide(arch, slot * PER_VEHICLE.arch + spare);
  }

  /* One lamp at each end, on the centre line. A bicycle has them too. */
  const nose = kind.length * 0.42;
  [
    { along: nose, colour: VEHICLE_SHAPE.headLampColour },
    { along: -nose, colour: VEHICLE_SHAPE.tailLampColour },
  ].forEach((end, index) => {
    const at = slot * PER_VEHICLE.lamp + index;
    place(
      lamp,
      at,
      atX(end.along, 0),
      frameY + kind.height * 0.3,
      atZ(end.along, 0),
      vehicle.facing,
      kind.width * 0.3,
      kind.height * 0.3,
      kind.length * 0.04,
    );
    lamp.setColorAt(at, tint.set(end.colour));
  });
  for (let spare = 2; spare < PER_VEHICLE.lamp; spare += 1) {
    hide(lamp, slot * PER_VEHICLE.lamp + spare);
  }

  if (!close) {
    for (let piece = 0; piece < PER_VEHICLE.trim; piece += 1) {
      hide(trim, slot * PER_VEHICLE.trim + piece);
    }
    return;
  }

  const barsAlong = kind.length * 0.3;
  const pieces = [
    /* Handlebars: the one part that says which way it is pointing. */
    {
      along: barsAlong,
      across: 0,
      y: frameY + kind.height * 0.75,
      sx: VEHICLE_SHAPE.barWidthM,
      sy: VEHICLE_SHAPE.barHeight * kind.height,
      sz: 0.06,
      colour: tint.set(VEHICLE_SHAPE.bumperColour).getHex(),
      yaw: vehicle.facing + steer,
    },
    /* The fork down to the front wheel. */
    {
      along: barsAlong,
      across: 0,
      y: (frameY + kind.wheelRadius) / 2 + kind.wheelRadius * 0.3,
      sx: 0.07,
      sy: kind.height + kind.wheelRadius * 0.6,
      sz: 0.07,
      colour: tint.set(VEHICLE_SHAPE.bumperColour).getHex(),
      yaw: vehicle.facing + steer,
    },
    /* The saddle, behind the tank. */
    {
      along: -kind.length * 0.18,
      across: 0,
      y: frameY + kind.height / 2 + kind.cabinHeight * 0.8,
      sx: kind.width * 0.55,
      sy: 0.07,
      sz: kind.length * VEHICLE_SHAPE.saddleLength,
      colour: tint.set(VEHICLE_SHAPE.wheelColour).getHex(),
      yaw: vehicle.facing,
    },
  ];
  pieces.forEach((piece, index) => {
    const at = slot * PER_VEHICLE.trim + index;
    place(
      trim,
      at,
      atX(piece.along, piece.across),
      piece.y,
      atZ(piece.along, piece.across),
      piece.yaw,
      piece.sx,
      piece.sy,
      piece.sz,
    );
    trim.setColorAt(at, tint.setHex(piece.colour));
  });
  for (let spare = pieces.length; spare < PER_VEHICLE.trim; spare += 1) {
    hide(trim, slot * PER_VEHICLE.trim + spare);
  }
}

/**
 * Write vehicles into the eight meshes, starting at `firstSlot`.
 *
 * Slots from `firstSlot` to `lastSlot` that no vehicle fills are hidden, so
 * a vehicle that has left the road goes away rather than freezing where it
 * was. `vehicles[0]` lands in `firstSlot`, not in slot 0.
 *
 * The range exists because most of a street's vehicles never move. A parked
 * car is written once, when the district loads, and then costs nothing a
 * frame; only the moving fleet is rewritten.
 */
export function writeFleet(
  meshes: FleetMeshes,
  vehicles: readonly DrawnVehicle[],
  firstSlot: number,
  lastSlot: number,
  viewer?: { readonly x: number; readonly z: number },
): void {
  const { hull, cabin, glass, tyre, rim, arch, lamp, trim } = meshes;
  if (
    hull === null ||
    cabin === null ||
    glass === null ||
    tyre === null ||
    rim === null ||
    arch === null ||
    lamp === null ||
    trim === null
  ) {
    return;
  }

  for (let slot = firstSlot; slot < lastSlot; slot += 1) {
    const vehicle = vehicles[slot - firstSlot];
    if (vehicle === undefined) {
      hide(hull, slot);
      hide(cabin, slot);
      hide(glass, slot);
      for (let corner = 0; corner < PER_VEHICLE.tyre; corner += 1) {
        hide(tyre, slot * PER_VEHICLE.tyre + corner);
        hide(rim, slot * PER_VEHICLE.rim + corner);
        hide(arch, slot * PER_VEHICLE.arch + corner);
      }
      for (let end = 0; end < PER_VEHICLE.lamp; end += 1) {
        hide(lamp, slot * PER_VEHICLE.lamp + end);
      }
      for (let piece = 0; piece < PER_VEHICLE.trim; piece += 1) {
        hide(trim, slot * PER_VEHICLE.trim + piece);
      }
      continue;
    }
    const kind = vehicleKind(vehicle.kindId);
    /* Far enough away that a bumper is not a pixel: body, glass, wheels and
       lamps only. See `VEHICLE_SHAPE.detailM`. */
    const close =
      viewer === undefined ||
      Math.hypot(vehicle.x - viewer.x, vehicle.z - viewer.z) < VEHICLE_SHAPE.detailM;
    const sin = Math.sin(vehicle.facing);
    const cos = Math.cos(vehicle.facing);
    const spin = vehicle.spin ?? 0;
    const steer = Math.max(
      -VEHICLE_SHAPE.steerMax,
      Math.min(VEHICLE_SHAPE.steerMax, vehicle.steer ?? 0),
    );
    if (kind.wheels === 2) {
      writeTwoWheeler(meshes, slot, vehicle, kind, spin, steer, close);
      continue;
    }

    /* Anywhere on the vehicle, from a point along it and a point across it. */
    const atX = (along: number, across: number): number => vehicle.x + sin * along + cos * across;
    const atZ = (along: number, across: number): number => vehicle.z + cos * along - sin * across;

    /* The hull rides on the wheels rather than sitting on the road, which is
       what lets four wheels be seen from a three-quarter camera at all. */
    const wheelY = kind.wheelRadius;
    const hullY = kind.wheelRadius * VEHICLE_SHAPE.rideHeight + kind.height / 2;
    const paint = tint.set(vehicle.colour).getHex();

    place(
      hull,
      slot,
      vehicle.x,
      hullY,
      vehicle.z,
      vehicle.facing,
      kind.width,
      kind.height,
      kind.length,
    );
    hull.setColorAt(slot, tint.setHex(paint));

    /* Set back from the nose: the length in front of it is the bonnet, and
       the bonnet is most of what tells you which way a car is pointing. */
    const cabinBack = kind.length * kind.cabinBackFrac;
    /*
     * Sunk into the body rather than balanced on it. The hull's roof falls
     * away towards the tail, so a cabin seated on the hull's *centre* top
     * has daylight under its back edge — which is what the founder saw in
     * `docs/screens/vehicles/hatchback-side.jpg`.
     */
    const cabinY =
      hullY + kind.height / 2 + kind.cabinHeight / 2 - kind.height * VEHICLE_SHAPE.cabinSink;
    const cabinX = atX(-cabinBack, 0);
    const cabinZ = atZ(-cabinBack, 0);
    const cabinWidth = kind.width * VEHICLE_SHAPE.cabinWidth;
    place(
      cabin,
      slot,
      cabinX,
      cabinY,
      cabinZ,
      vehicle.facing,
      cabinWidth,
      kind.cabinHeight,
      kind.cabinLength,
    );
    cabin.setColorAt(slot, tint.setHex(paint).multiplyScalar(VEHICLE_SHAPE.cabinShade));

    /*
     * The glasshouse, proud of the paint on every side and short of the
     * roof at the top. A car is glazed all the way back; a van is glazed
     * at the front of its box and painted behind, so the glass is pushed
     * forward by whatever of the cabin it does not cover.
     */
    const fullyGlazed = kind.glassSpan >= 1;
    /* One step outwards across and up, so pane and paint stay parallel. A
       cabin glazed only at the front has to take a bigger step, because
       shortening the band does tilt its windscreen. */
    const step = fullyGlazed
      ? VEHICLE_SHAPE.glassProudM
      : VEHICLE_SHAPE.glassProudM * VEHICLE_SHAPE.glassNarrowProud;
    const proud = 1 + step / cabinWidth;
    /*
     * Along the vehicle the step is that same distance and not that same
     * *ratio*. Scaling the band's length by `proud` stood its windscreen
     * proud of the cabin's nose by a share of the cabin's length, which is
     * three centimetres on a hatchback and nineteen on a coach — the dark
     * flap hanging in front of the bodywork in `gallery-coach.png` and
     * `gallery-delivery.png`. The band is as long as the glazing plus the
     * step, and sits so that each cap clears the paint by half of it.
     */
    const band = kind.cabinLength * kind.glassSpan;
    const glassLength = band + step;
    const glassForward = (kind.cabinLength - band) / 2;
    place(
      glass,
      slot,
      atX(-cabinBack + glassForward, 0),
      cabinY,
      atZ(-cabinBack + glassForward, 0),
      vehicle.facing,
      cabinWidth * proud,
      kind.cabinHeight * proud,
      glassLength,
    );

    const tyreWidth = kind.wheelRadius * VEHICLE_SHAPE.wheelWidth;
    WHEEL_SPOTS.forEach((spot, corner) => {
      const along = spot.along * kind.axleAlong * kind.length;
      const across = spot.across * kind.width;
      const turned = corner < FRONT_WHEELS ? vehicle.facing + steer : vehicle.facing;
      const x = atX(along, across);
      const z = atZ(along, across);
      place(
        tyre,
        slot * PER_VEHICLE.tyre + corner,
        x,
        wheelY,
        z,
        turned,
        tyreWidth,
        kind.wheelRadius * 2,
        kind.wheelRadius * 2,
        spin,
      );
      if (close) {
        place(
          rim,
          slot * PER_VEHICLE.rim + corner,
          x,
          wheelY,
          z,
          turned,
          tyreWidth * VEHICLE_SHAPE.rimWidth,
          kind.wheelRadius * 2 * VEHICLE_SHAPE.rimRadius,
          kind.wheelRadius * 2 * VEHICLE_SHAPE.rimRadius,
          spin,
        );
        /* The fender belongs to the body, so it does not turn with the wheel. */
        place(
          arch,
          slot * PER_VEHICLE.arch + corner,
          x,
          wheelY,
          z,
          vehicle.facing,
          tyreWidth * VEHICLE_SHAPE.archWidth,
          kind.wheelRadius * 2,
          kind.wheelRadius * 2,
        );
        arch.setColorAt(
          slot * PER_VEHICLE.arch + corner,
          tint.setHex(paint).multiplyScalar(VEHICLE_SHAPE.archShade),
        );
      } else {
        hide(rim, slot * PER_VEHICLE.rim + corner);
        hide(arch, slot * PER_VEHICLE.arch + corner);
      }
    });

    /* Two warm lamps at the nose, two red ones at the tail: a face at each
       end, which is the difference between a car and a parked box. */
    const nose = kind.length / 2 - kind.length * VEHICLE_SHAPE.lampInset;
    const lampSpread = kind.width * VEHICLE_SHAPE.lampSpread;
    const lampY = hullY + kind.height * 0.16;
    [
      { along: nose, across: lampSpread, colour: VEHICLE_SHAPE.headLampColour },
      { along: nose, across: -lampSpread, colour: VEHICLE_SHAPE.headLampColour },
      { along: -nose, across: lampSpread, colour: VEHICLE_SHAPE.tailLampColour },
      { along: -nose, across: -lampSpread, colour: VEHICLE_SHAPE.tailLampColour },
    ].forEach((end, index) => {
      const at = slot * PER_VEHICLE.lamp + index;
      place(
        lamp,
        at,
        atX(end.along, end.across),
        lampY,
        atZ(end.along, end.across),
        vehicle.facing,
        kind.width * VEHICLE_SHAPE.lampWidth,
        kind.height * VEHICLE_SHAPE.lampHeight,
        kind.length * 0.035,
      );
      lamp.setColorAt(at, tint.set(end.colour));
    });

    /*
     * The trim, in one mesh: a bumper at each end, a grille under the
     * headlamps, a mirror at each front corner of the glasshouse and two
     * door seams a flank. None of it is big; all of it is the difference
     * between a shape and a vehicle when the camera comes close.
     */
    if (!close) {
      for (let piece = 0; piece < PER_VEHICLE.trim; piece += 1) {
        hide(trim, slot * PER_VEHICLE.trim + piece);
      }
      continue;
    }

    const bumperY = hullY - kind.height * VEHICLE_SHAPE.bumperDrop;
    const seamColour = tint.setHex(paint).multiplyScalar(VEHICLE_SHAPE.doorSeamShade).getHex();
    const pieces: readonly {
      readonly along: number;
      readonly across: number;
      readonly y: number;
      readonly sx: number;
      readonly sy: number;
      readonly sz: number;
      readonly colour: number;
    }[] = [
      {
        along: kind.length / 2,
        across: 0,
        y: bumperY,
        sx: kind.width * VEHICLE_SHAPE.bumperWidth,
        sy: kind.height * VEHICLE_SHAPE.bumperHeight,
        sz: VEHICLE_SHAPE.bumperDepthM,
        colour: tint.set(VEHICLE_SHAPE.bumperColour).getHex(),
      },
      {
        along: -kind.length / 2,
        across: 0,
        y: bumperY,
        sx: kind.width * VEHICLE_SHAPE.bumperWidth,
        sy: kind.height * VEHICLE_SHAPE.bumperHeight,
        sz: VEHICLE_SHAPE.bumperDepthM,
        colour: tint.set(VEHICLE_SHAPE.bumperColour).getHex(),
      },
      {
        along: nose,
        across: 0,
        y: lampY - kind.height * VEHICLE_SHAPE.grilleDrop,
        sx: kind.width * VEHICLE_SHAPE.grilleWidth,
        sy: kind.height * VEHICLE_SHAPE.grilleHeight,
        sz: kind.length * 0.03,
        colour: tint.set(VEHICLE_SHAPE.grilleColour).getHex(),
      },
      {
        along: -cabinBack + glassForward + glassLength * VEHICLE_SHAPE.mirrorAlong,
        across: (cabinWidth / 2) * VEHICLE_SHAPE.mirrorStation + VEHICLE_SHAPE.mirrorWidthM * 0.3,
        y: cabinY - kind.cabinHeight * VEHICLE_SHAPE.mirrorDrop,
        sx: VEHICLE_SHAPE.mirrorWidthM,
        sy: VEHICLE_SHAPE.mirrorHeightM,
        sz: VEHICLE_SHAPE.mirrorDepthM,
        colour: paint,
      },
      {
        /* The same station as its pair. These two read the band's front
           corner, and one of them used to read the cabin's instead, which
           put a van's near mirror fifteen centimetres ahead of its off one. */
        along: -cabinBack + glassForward + glassLength * VEHICLE_SHAPE.mirrorAlong,
        across: -(
          (cabinWidth / 2) * VEHICLE_SHAPE.mirrorStation +
          VEHICLE_SHAPE.mirrorWidthM * 0.3
        ),
        y: cabinY - kind.cabinHeight * VEHICLE_SHAPE.mirrorDrop,
        sx: VEHICLE_SHAPE.mirrorWidthM,
        sy: VEHICLE_SHAPE.mirrorHeightM,
        sz: VEHICLE_SHAPE.mirrorDepthM,
        colour: paint,
      },
      ...VEHICLE_SHAPE.doorSeams.flatMap((at) =>
        [1, -1].map((side) => ({
          along: at * kind.length,
          across: (side * kind.width) / 2,
          y: hullY,
          sx: VEHICLE_SHAPE.doorSeamWidthM,
          sy: kind.height * VEHICLE_SHAPE.doorSeamHeight,
          sz: VEHICLE_SHAPE.doorSeamWidthM,
          colour: seamColour,
        })),
      ),
      /*
       * Roof rails, on the estate and the four-by-fours.
       *
       * `docs/refs/props/sheet-06-vehicles.png` puts two dark bars along
       * the roof of exactly those three and nothing else, and at the
       * distance a player sees a car on the Row they are the difference
       * between a tall family car and a tall saloon. Two boxes in the trim
       * batch: no material, no draw call.
       */
      ...(kind.roofRails === true
        ? [1, -1].map((side) => ({
            along: -cabinBack + kind.cabinLength * VEHICLE_SHAPE.railAlong,
            across: side * cabinWidth * VEHICLE_SHAPE.railAcross,
            y: cabinY + kind.cabinHeight * VEHICLE_SHAPE.railSeat,
            sx: VEHICLE_SHAPE.railWidthM,
            sy: VEHICLE_SHAPE.railHeightM,
            sz: kind.cabinLength * VEHICLE_SHAPE.railLength,
            colour: tint.set(VEHICLE_SHAPE.bumperColour).getHex(),
          }))
        : []),
      /*
       * The flag car's roof lamp: the amber box on the taxi in the same
       * sheet. A shape, never a word — it is what tells a raccoon across
       * the street which car stops for a raised paw.
       */
      ...(kind.roofLamp === true
        ? [
            {
              along: -cabinBack + kind.cabinLength * VEHICLE_SHAPE.railAlong,
              across: 0,
              y:
                cabinY +
                kind.cabinHeight * VEHICLE_SHAPE.roofSeat +
                VEHICLE_SHAPE.roofLampHeightM / 2,
              sx: cabinWidth * VEHICLE_SHAPE.roofLampWidth,
              sy: VEHICLE_SHAPE.roofLampHeightM,
              sz: VEHICLE_SHAPE.roofLampLengthM,
              colour: tint.set(VEHICLE_SHAPE.roofLampColour).getHex(),
            },
          ]
        : []),
      /*
       * A pickup's bed: two sides and a tailgate standing on the body
       * behind the cabin, which is the whole difference between a pickup
       * and a saloon with a long boot.
       */
      ...(kind.bed === true
        ? [
            ...[1, -1].map((side) => ({
              along: -kind.length * VEHICLE_SHAPE.bedAlong,
              across: side * kind.width * 0.46,
              y: hullY + kind.height * VEHICLE_SHAPE.bedRise,
              sx: VEHICLE_SHAPE.bedWallM,
              sy: kind.height * VEHICLE_SHAPE.bedHeight,
              sz: kind.length * VEHICLE_SHAPE.bedLength,
              colour: paint,
            })),
            {
              along: -kind.length * 0.47,
              across: 0,
              y: hullY + kind.height * VEHICLE_SHAPE.bedRise,
              sx: kind.width * 0.92,
              sy: kind.height * VEHICLE_SHAPE.bedHeight,
              sz: VEHICLE_SHAPE.bedWallM,
              colour: paint,
            },
          ]
        : []),
    ];
    pieces.forEach((piece, index) => {
      const at = slot * PER_VEHICLE.trim + index;
      place(
        trim,
        at,
        atX(piece.along, piece.across),
        piece.y,
        atZ(piece.along, piece.across),
        vehicle.facing,
        piece.sx,
        piece.sy,
        piece.sz,
      );
      trim.setColorAt(at, tint.setHex(piece.colour));
    });
    for (let spare = pieces.length; spare < PER_VEHICLE.trim; spare += 1) {
      hide(trim, slot * PER_VEHICLE.trim + spare);
    }
  }

  for (const part of FLEET_PARTS) {
    const mesh = meshes[part];
    if (mesh === null) continue;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }
}
