/**
 * The carriage kit, drawn on every car of a train (TR-01, TR-02).
 *
 * One instanced mesh per material slot and detail band, one instance per
 * car, so a train of any length costs the same handful of draw calls. The
 * hand straps are two meshes of their own, one per rail, swung about the
 * rail by how hard the train is pulling away or braking, with a little sway
 * on top while it runs.
 *
 * Each frame every car is placed in or out of each band by how far it is
 * from the eye and whether it is in view (`carriageDetail.ts`): a train
 * across the station shows its bogies and its seats through the glass, not
 * its door buttons and straps, and a car out of view draws nothing.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Frustum,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Sphere,
  Vector3,
  type Group,
  type InstancedMesh,
  type Material,
  type Texture,
} from 'three';
import { CARRIAGE_DETAIL, RIVERSIDE_CENTRAL, type GraphicsTier } from '@roomate/content';
import { useGraphicsTier } from '../../../render/graphicsTier.ts';
import {
  AD_CARD,
  CARRIAGE_BANDS,
  COVE_UP,
  RAIL_Y,
  ROUTE_STRIP,
  adCards,
  buildCarriageKit,
  coveMiddle,
  joinedSlot,
  routeStripCentres,
  type CarriageBand,
  type CarriageSlot,
} from './carriageKit.ts';
import { carsInBand } from './carriageDetail.ts';
import { routeStripTexture } from './routeStrip.ts';
import {
  AD_COLUMNS,
  AD_COUNT,
  AD_ROWS,
  adsTexture,
  floorTexture,
  moquetteTexture,
} from './carriageTextures.ts';

const T = RIVERSIDE_CENTRAL.train;

/** The rails the straps hang from, across the car. */
const RAIL_Z = 0.62;
/** How far a strap swings per metre a second squared, radians, and the most it swings. */
const SWING_PER_MPS2 = 0.09;
const SWING_MAX = 0.32;
/** The running sway: radians, and how fast. */
const SWAY = 0.025;
const SWAY_RATE = 1.7;
/** A sphere round one car, for the view test: half its length and a little over. */
const CAR_RADIUS = Math.hypot(T.carLength / 2, T.carHeight / 2) + 0.5;

const SLOTS: readonly CarriageSlot[] = [
  'moquette',
  'plastic',
  'lining',
  'floor',
  'ads',
  'steel',
  'rubber',
  'glass',
  'lit',
  'button',
  'route',
];

interface Painted {
  readonly route: Texture | null;
  readonly moquette: Texture | null;
  readonly floor: Texture | null;
  readonly ads: Texture | null;
}

function slotMaterial(slot: CarriageSlot, paint: Painted): Material {
  switch (slot) {
    case 'moquette':
      return new MeshStandardMaterial({
        vertexColors: true,
        map: paint.moquette,
        roughness: 0.95,
      });
    case 'lining':
      /* Lit from the diffusers: a cool glow over the lining, brightest overhead. */
      return new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.7,
        emissive: '#dfe8f3',
        emissiveIntensity: 0.42,
      });
    case 'floor':
      return new MeshStandardMaterial({
        map: paint.floor,
        color: paint.floor === null ? '#6a6f74' : '#ffffff',
        roughness: 0.75,
      });
    case 'ads':
      return new MeshStandardMaterial({
        map: paint.ads,
        color: paint.ads === null ? '#e8e4dc' : '#ffffff',
        roughness: 0.45,
        emissive: '#ffffff',
        emissiveMap: paint.ads,
        emissiveIntensity: 0.25,
      });
    case 'steel':
      return new MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.28 });
    case 'rubber':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    case 'glass':
      return new MeshStandardMaterial({
        color: '#dfe9ee',
        transparent: true,
        opacity: 0.22,
        roughness: 0.05,
        side: DoubleSide,
        depthWrite: false,
      });
    case 'lit':
      return new MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#eef5ff',
        emissiveIntensity: 2.2,
        toneMapped: false,
      });
    case 'button':
      return new MeshStandardMaterial({
        color: '#e3b54a',
        emissive: '#c8912a',
        emissiveIntensity: 0.6,
        metalness: 0.3,
        roughness: 0.35,
      });
    case 'route':
      return new MeshStandardMaterial({
        map: paint.route,
        color: paint.route === null ? '#f4f2ec' : '#ffffff',
        roughness: 0.6,
        emissive: '#ffffff',
        emissiveMap: paint.route,
        emissiveIntensity: 0.25,
      });
    default:
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  }
}

/**
 * Texture coordinates for a card on the cove: across it as a rider facing
 * it reads it (that is towards -x on the +z side), and up it.
 */
function coveUv(
  x: number,
  y: number,
  z: number,
  centreX: number,
  width: number,
  height: number,
): [number, number] {
  const side = z > 0 ? 1 : -1;
  const across = (x - centreX) / width;
  const mid = coveMiddle(side);
  const up = (y - mid.y) / (COVE_UP * height);
  return [side === 1 ? 0.5 - across : 0.5 + across, Math.min(1, Math.max(0, up + 0.5))];
}

function nearest(values: readonly number[], x: number): number {
  return values.reduce((best, v) => (Math.abs(v - x) < Math.abs(best - x) ? v : best), x);
}

function setUvs(
  geometry: BufferGeometry,
  map: (x: number, y: number, z: number, i: number) => [number, number],
): void {
  const at = geometry.getAttribute('position');
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i += 1) {
    const [u, v] = map(at.getX(i), at.getY(i), at.getZ(i), i);
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

/** Coordinates for each painted slot, worked out from where each vertex is. */
function paintUvs(slot: CarriageSlot, geometry: BufferGeometry): void {
  if (slot === 'route') {
    const centres = routeStripCentres();
    setUvs(geometry, (x, y, z) =>
      coveUv(x, y, z, nearest(centres, x), ROUTE_STRIP.length, ROUTE_STRIP.height),
    );
  } else if (slot === 'ads') {
    const cards = adCards(AD_COUNT);
    setUvs(geometry, (x, y, z) => {
      const side = z > 0 ? 1 : -1;
      const card = cards
        .filter((c) => c.side === side)
        .reduce<(typeof cards)[number] | null>(
          (best, c) => (best === null || Math.abs(c.x - x) < Math.abs(best.x - x) ? c : best),
          null,
        );
      if (card === null) return [0, 0];
      const [u, v] = coveUv(x, y, z, card.x, AD_CARD.width, AD_CARD.height);
      const col = card.index % AD_COLUMNS;
      const row = Math.floor(card.index / AD_COLUMNS);
      return [(col + u) / AD_COLUMNS, 1 - (row + 1 - v) / AD_ROWS];
    });
  } else if (slot === 'floor') {
    setUvs(geometry, (x, _y, z) => [
      (x + T.carLength / 2) / T.carLength,
      1 - (z + T.carWidth / 2) / T.carWidth,
    ]);
  } else if (slot === 'moquette') {
    /* A box projection, a tile every quarter metre, on the face's own plane. */
    const normal = geometry.getAttribute('normal');
    setUvs(geometry, (x, y, z, i) => {
      const nx = Math.abs(normal.getX(i));
      const ny = Math.abs(normal.getY(i));
      const nz = Math.abs(normal.getZ(i));
      if (ny >= nx && ny >= nz) return [x * 4, z * 4];
      if (nz >= nx) return [x * 4, y * 4];
      return [z * 4, y * 4];
    });
  }
}

export interface CarriageKitProps {
  readonly lineId: string;
  /** Each car's middle along the train, in the train's own frame. */
  readonly centres: readonly number[];
  /** The train's position along its track this frame, metres, read every frame. */
  readonly travelRef: { readonly current: number };
  /** The graphics tier to draw at; the device's own when not given. */
  readonly tier?: GraphicsTier | undefined;
  /** All of the inside in every car in the picture, whatever the tier. */
  readonly whole?: boolean;
}

interface BandSlot {
  readonly key: string;
  readonly band: CarriageBand;
  readonly geometry: BufferGeometry;
  readonly material: Material;
}

/** Every car in the picture has all of its inside, however far off. */
const WHOLE = { fineM: Infinity, coarseM: Infinity } as const;

export function CarriageKit({
  lineId,
  centres,
  travelRef,
  tier,
  whole = false,
}: CarriageKitProps): React.JSX.Element {
  const device = useGraphicsTier().tier;
  const reach = whole ? WHOLE : CARRIAGE_DETAIL[tier ?? device];
  const kit = useMemo(() => {
    const built = buildCarriageKit(AD_COUNT);
    const paint: Painted = {
      route: routeStripTexture(lineId),
      moquette: moquetteTexture(),
      floor: floorTexture(),
      ads: adsTexture(),
    };
    const materials = new Map<CarriageSlot, Material>();
    const slots: BandSlot[] = CARRIAGE_BANDS.flatMap((band) => {
      const parts = built.bands.get(band);
      if (parts === undefined) return [];
      return SLOTS.flatMap((slot) => {
        const geometry = joinedSlot(parts, slot);
        if (geometry === null) return [];
        paintUvs(slot, geometry);
        const material = materials.get(slot) ?? slotMaterial(slot, paint);
        materials.set(slot, material);
        return [{ key: `${band}:${slot}`, band, geometry, material }];
      });
    });
    /* The straps, split by rail, each moved so its rail is its own origin. */
    const sides = ([-1, 1] as const).map((side) => {
      const geometry = built.straps;
      const at = geometry.getAttribute('position');
      const keep: number[] = [];
      for (let t = 0; t < at.count; t += 3) {
        if (Math.sign(at.getZ(t)) === side) keep.push(t);
      }
      const position = new Float32Array(keep.length * 9);
      const normal = new Float32Array(keep.length * 9);
      const colour = new Float32Array(keep.length * 9);
      const n = geometry.getAttribute('normal');
      const c = geometry.getAttribute('color');
      keep.forEach((t, k) => {
        for (let v = 0; v < 3; v += 1) {
          const i = t + v;
          const o = (k * 3 + v) * 3;
          position.set([at.getX(i), at.getY(i) - RAIL_Y, at.getZ(i) - side * RAIL_Z], o);
          normal.set([n.getX(i), n.getY(i), n.getZ(i)], o);
          colour.set([c.getX(i), c.getY(i), c.getZ(i)], o);
        }
      });
      const own = new BufferGeometry();
      own.setAttribute('position', new BufferAttribute(position, 3));
      own.setAttribute('normal', new BufferAttribute(normal, 3));
      own.setAttribute('color', new BufferAttribute(colour, 3));
      own.computeBoundingSphere();
      return { side, geometry: own };
    });
    const strapMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    return { slots, sides, strapMaterial, straps: built.straps, paint, materials };
  }, [lineId]);

  useEffect(
    () => () => {
      for (const { geometry } of kit.slots) geometry.dispose();
      for (const material of kit.materials.values()) material.dispose();
      for (const { geometry } of kit.sides) geometry.dispose();
      kit.straps.dispose();
      kit.strapMaterial.dispose();
      const { route, moquette, floor, ads } = kit.paint;
      for (const texture of [route, moquette, floor, ads]) texture?.dispose();
    },
    [kit],
  );

  const root = useRef<Group>(null);
  const meshes = useRef(new Map<string, InstancedMesh>());
  const strapMeshes = useRef<(InstancedMesh | null)[]>([null, null]);
  /* Which cars each band drew last frame, so matrices are only rewritten when that changes. */
  const shown = useRef(new Map<CarriageBand, string>());
  useLayoutEffect(() => {
    shown.current.clear();
  }, [centres, kit]);

  /* Speed and pull from the train's own travel, eased so a frame's jitter is not a lurch. */
  const motion = useRef({ last: Number.NaN, speed: 0, pull: 0, clock: 0 });
  const scratch = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      roll: new Quaternion(),
      at: new Vector3(),
      one: new Vector3(1, 1, 1),
      across: new Vector3(0, 0, 1),
      along: new Vector3(1, 0, 0),
      eye: new Vector3(),
      frustum: new Frustum(),
      view: new Matrix4(),
      sphere: new Sphere(),
    }),
    [],
  );
  useFrame(({ camera }, delta) => {
    const group = root.current;
    if (group === null) return;
    /* Where the eye is in the train's frame, and what it can see. */
    scratch.eye.setFromMatrixPosition(camera.matrixWorld);
    group.worldToLocal(scratch.eye);
    scratch.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    scratch.frustum.setFromProjectionMatrix(scratch.view);
    const inView = centres.map((x) => {
      scratch.sphere.center.set(x, 0.8, 0).applyMatrix4(group.matrixWorld);
      scratch.sphere.radius = CAR_RADIUS;
      return scratch.frustum.intersectsSphere(scratch.sphere);
    });
    const bands = carsInBand(centres, scratch.eye, inView, reach);

    for (const band of CARRIAGE_BANDS) {
      const cars = bands[band];
      const key = cars.join(',');
      if (shown.current.get(band) === key) continue;
      shown.current.set(band, key);
      for (const { key: slotKey, band: own } of kit.slots) {
        if (own !== band) continue;
        const mesh = meshes.current.get(slotKey);
        if (mesh === undefined) continue;
        cars.forEach((car, i) => {
          mesh.setMatrixAt(i, scratch.m.makeTranslation(centres[car] ?? 0, 0, 0));
        });
        mesh.count = cars.length;
        mesh.visible = cars.length > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }

    const s = motion.current;
    const dt = Math.max(delta, 1e-3);
    const travel = travelRef.current;
    const speed = Number.isNaN(s.last) ? 0 : (travel - s.last) / dt;
    s.last = travel;
    const pull = (speed - s.speed) / dt;
    s.speed += (speed - s.speed) * Math.min(1, dt * 6);
    s.pull += (pull - s.pull) * Math.min(1, dt * 3);
    s.clock += dt;
    const moving = Math.min(1, Math.abs(s.speed) / 4);
    const riders = bands.near;
    kit.sides.forEach(({ side }, k) => {
      const mesh = strapMeshes.current[k];
      if (mesh === null || mesh === undefined) return;
      mesh.count = riders.length;
      mesh.visible = riders.length > 0;
      if (riders.length === 0) return;
      /* A pull along the car swings the straps back about an axis across it. */
      const swing = Math.max(-SWING_MAX, Math.min(SWING_MAX, -s.pull * SWING_PER_MPS2));
      riders.forEach((car, i) => {
        const x = centres[car] ?? 0;
        const sway = moving * SWAY * Math.sin(s.clock * SWAY_RATE + car * 0.9 + side);
        scratch.q.setFromAxisAngle(scratch.across, swing);
        scratch.q.multiply(scratch.roll.setFromAxisAngle(scratch.along, sway));
        scratch.at.set(x, RAIL_Y, side * RAIL_Z);
        scratch.m.compose(scratch.at, scratch.q, scratch.one);
        mesh.setMatrixAt(i, scratch.m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group ref={root}>
      {kit.slots.map(({ key, geometry, material }) => (
        <instancedMesh
          key={key}
          ref={(mesh: InstancedMesh | null) => {
            if (mesh === null) meshes.current.delete(key);
            else meshes.current.set(key, mesh);
          }}
          args={[geometry, material, centres.length]}
          castShadow={false}
          frustumCulled={false}
          visible={false}
        />
      ))}
      {kit.sides.map(({ side, geometry }, k) => (
        <instancedMesh
          key={`straps-${String(side)}`}
          ref={(mesh: InstancedMesh | null) => {
            strapMeshes.current[k] = mesh;
          }}
          args={[geometry, kit.strapMaterial, centres.length]}
          castShadow={false}
          frustumCulled={false}
          visible={false}
        />
      ))}
    </group>
  );
}
