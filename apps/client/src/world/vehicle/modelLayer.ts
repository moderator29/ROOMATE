/**
 * Real modelled cars, drawn in one batch per shared material.
 *
 * `street-cars.glb` holds every car as meshes named `<car>.<class>` and
 * `<car>.far.<class>`, and all of them share nine materials (the paint, two
 * undersides, two cabins, glass, lit and unlit lamps, tyres). So the layer
 * is one `BatchedMesh` per material, each with one instance per fleet slot:
 * nine draws for every real car on the street, whichever cars they are.
 *
 * The file streams in after the first screen. Until it has arrived the
 * fleet draws its code-built bodies, as before.
 */

import {
  BatchedMesh,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  type Material,
  type Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CarSnowTexels, neverSnowed, topOf } from './carSnow.ts';
import type { DrawnVehicle } from './drawn.ts';
import { STREET_CARS_URL, VEHICLE_FINISH } from '@roomate/content';

export type CarLod = 'near' | 'far';

/** One car's parts, by material name, at each level. */
type CarParts = Readonly<Record<CarLod, ReadonlyMap<string, BufferGeometry>>>;

export interface StreetCars {
  readonly cars: ReadonlyMap<string, CarParts>;
  readonly materials: ReadonlyMap<string, Material>;
}

let loading: Promise<StreetCars> | null = null;

/** Float, world-placed, with the attribute set every batch shares. */
function plain(mesh: Mesh<BufferGeometry, Material>): BufferGeometry {
  mesh.updateWorldMatrix(true, false);
  const source = mesh.geometry;
  const made = new BufferGeometry();
  for (const name of ['position', 'normal', 'uv'] as const) {
    const from = source.getAttribute(name);
    const size = name === 'uv' ? 2 : 3;
    const count = source.getAttribute('position').count;
    const out = new Float32Array(count * size);
    if (from !== undefined) {
      for (let i = 0; i < count; i += 1) {
        out[i * size] = from.getX(i);
        out[i * size + 1] = from.getY(i);
        if (size === 3) out[i * size + 2] = from.getZ(i);
      }
    }
    made.setAttribute(name, new BufferAttribute(out, size));
  }
  const index = source.getIndex();
  if (index !== null) made.setIndex(new BufferAttribute(Uint32Array.from(index.array), 1));
  made.applyMatrix4(mesh.matrixWorld);
  return made;
}

/** The finish the file's materials are replaced or tuned with. */
function finished(name: string, from: Material): Material {
  if (name === 'paint') {
    return new MeshPhysicalMaterial({
      color: new Color('#ffffff'),
      metalness: VEHICLE_FINISH.paintMetalness,
      roughness: VEHICLE_FINISH.paintRoughness,
      clearcoat: VEHICLE_FINISH.clearcoat,
      clearcoatRoughness: VEHICLE_FINISH.clearcoatRoughness,
    });
  }
  /* The paint alone takes snow, by its own rule (`carSnow.ts`). */
  neverSnowed(from);
  if (!(from instanceof MeshStandardMaterial)) return from;
  if (name === 'glass') {
    from.color.set(VEHICLE_FINISH.glassColour);
    from.map = null;
    from.opacity = VEHICLE_FINISH.glassOpacity;
    from.metalness = 0.3;
    from.roughness = 0.04;
    from.depthWrite = false;
  }
  if (name === 'lamp') from.emissiveIntensity = 0;
  from.needsUpdate = true;
  return from;
}

/** A mesh with one material: every part in the file is one. */
function isPartMesh(object: Object3D): object is Mesh<BufferGeometry, Material> {
  return object instanceof Mesh && !Array.isArray(object.material);
}

/** Load the street's cars once per tab. */
export function loadStreetCars(): Promise<StreetCars> {
  if (loading !== null) return loading;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loading = loader.loadAsync(STREET_CARS_URL).then((gltf) => {
    const cars = new Map<
      string,
      { near: Map<string, BufferGeometry>; far: Map<string, BufferGeometry> }
    >();
    const materials = new Map<string, Material>();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((object) => {
      if (!isPartMesh(object)) return;
      const mesh = object;
      const parts = object.name.split('.');
      const car = parts[0];
      if (car === undefined) return;
      const far = parts[1] === 'far';
      const material = mesh.material;
      const name = material.name;
      if (!materials.has(name)) materials.set(name, finished(name, material));
      const entry = cars.get(car) ?? { near: new Map(), far: new Map() };
      entry[far ? 'far' : 'near'].set(name, plain(mesh));
      cars.set(car, entry);
    });
    return { cars, materials };
  });
  return loading;
}

/** One material's batch, holding that material's part of every car. */
interface PartBatch {
  readonly mesh: BatchedMesh;
  /** `<car>.<lod>` to the geometry id in this batch. */
  readonly ids: ReadonlyMap<string, number>;
  readonly instances: readonly number[];
}

export class ModelLayer {
  readonly object = new Group();
  private readonly batches: PartBatch[] = [];
  private readonly paint: PartBatch | null;
  private readonly lamps: MeshStandardMaterial | null;
  readonly cars: ReadonlySet<string>;
  private readonly source: StreetCars;
  private readonly snow: CarSnowTexels;
  private readonly heights = new Map<string, number>();

  constructor(capacity: number, source: StreetCars) {
    this.source = source;
    this.cars = new Set(source.cars.keys());
    this.snow = new CarSnowTexels(capacity);
    const paint = source.materials.get('paint');
    if (paint !== undefined) this.snow.layOn(paint);
    for (const [car, parts] of source.cars) {
      const shell = parts.near.get('paint');
      if (shell !== undefined) this.heights.set(car, topOf(shell));
    }
    for (const [name, material] of source.materials) {
      let vertices = 0;
      let indices = 0;
      const geometries: [string, BufferGeometry][] = [];
      for (const [car, parts] of source.cars) {
        for (const lod of ['near', 'far'] as const) {
          const geometry = parts[lod].get(name);
          if (geometry === undefined) continue;
          vertices += geometry.getAttribute('position').count;
          indices += geometry.getIndex()?.count ?? 0;
          geometries.push([`${car}.${lod}`, geometry]);
        }
      }
      if (geometries.length === 0) continue;
      const mesh = new BatchedMesh(capacity, vertices, indices, material);
      mesh.frustumCulled = false;
      mesh.sortObjects = material.transparent;
      mesh.castShadow = name === 'paint' || name.startsWith('under');
      mesh.receiveShadow = true;
      if (material.transparent) mesh.renderOrder = 1;
      const ids = new Map<string, number>();
      for (const [key, geometry] of geometries) ids.set(key, mesh.addGeometry(geometry));
      const first = geometries[0]?.[0];
      const firstId = first === undefined ? 0 : (ids.get(first) ?? 0);
      const instances: number[] = [];
      for (let slot = 0; slot < capacity; slot += 1) {
        const instance = mesh.addInstance(firstId);
        mesh.setVisibleAt(instance, false);
        instances.push(instance);
      }
      const batch = { mesh, ids, instances };
      this.batches.push(batch);
      this.object.add(mesh);
    }
    this.paint =
      this.batches.find((batch) => batch.mesh.material === source.materials.get('paint')) ?? null;
    const lamp = source.materials.get('lamp');
    this.lamps = lamp instanceof MeshStandardMaterial ? lamp : null;
  }

  /** Draw `car` at `lod` into a slot, painted `colour`. */
  place(slot: number, car: string, lod: CarLod, matrix: Matrix4, colour: Color): void {
    const key = `${car}.${lod}`;
    for (const batch of this.batches) {
      const instance = batch.instances[slot];
      if (instance === undefined) continue;
      const id = batch.ids.get(key);
      if (id === undefined) {
        batch.mesh.setVisibleAt(instance, false);
        continue;
      }
      if (batch.mesh.getGeometryIdAt(instance) !== id) batch.mesh.setGeometryIdAt(instance, id);
      batch.mesh.setMatrixAt(instance, matrix);
      batch.mesh.setVisibleAt(instance, true);
      if (batch === this.paint) batch.mesh.setColorAt(instance, colour);
    }
  }

  /** The snow lying on the car in a slot. */
  lay(slot: number, car: string, vehicle: DrawnVehicle): void {
    const instance = this.paint?.instances[slot];
    if (instance !== undefined) this.snow.write(instance, vehicle, this.heights.get(car) ?? 1.5);
  }

  /** A car's near parts, for measuring where its plates go. */
  partsOf(car: string): readonly BufferGeometry[] {
    const parts = this.source.cars.get(car);
    return parts === undefined ? [] : [...parts.near.values()];
  }

  hide(slot: number): void {
    for (const batch of this.batches) {
      const instance = batch.instances[slot];
      if (instance !== undefined) batch.mesh.setVisibleAt(instance, false);
    }
  }

  /** Headlamps and tails glow with the street's lamps, 0 to 1. */
  setLampGlow(level: number): void {
    if (this.lamps !== null) this.lamps.emissiveIntensity = level * VEHICLE_FINISH.lampGlow;
  }

  setEnvironment(texture: Texture | null): void {
    for (const batch of this.batches) {
      const material = batch.mesh.material;
      if (material instanceof MeshStandardMaterial) {
        material.envMap = texture;
        material.needsUpdate = true;
      }
    }
  }

  dispose(): void {
    this.snow.dispose();
    for (const batch of this.batches) batch.mesh.dispose();
  }
}
