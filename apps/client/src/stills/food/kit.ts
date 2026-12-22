/**
 * The food pilot's first route: the same ten foods from CC0 kits, given the
 * game's materials. Read from `/food-kit/`, which only the pilot's own
 * script serves; nothing here ships.
 */

import {
  Box3,
  type BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import type { MADE } from './made.ts';

export type FoodId = keyof typeof MADE;

interface Source {
  readonly path: string;
  /** Height to stand it at, metres: the size of its code-built twin. */
  readonly tall: number;
  readonly turn?: number;
  /** Take one part of a set. */
  readonly part?: string;
  readonly skin?: string;
}

const AT = '/food-kit/';
const SOURCES: Readonly<Partial<Record<FoodId, Source>>> = {
  bread: {
    path: 'toast/x/Toast.fbx',
    tall: 0.022,
    part: 'Bread_Slice',
    skin: 'toast/x/Toast_C.png',
    turn: 0.5,
  },
  milk: { path: 'klo/Gltf/Healthy_Food/Milk_Pack.glb', tall: 0.2, turn: 0.4 },
  eggs: { path: 'klo/Gltf/Healthy_Food/Eggs.glb', tall: 0.07, turn: 0.4 },
  apple: { path: 'ph/apple/root.gltf', tall: 0.09 },
  noodles: { path: 'kenney/bowl-broth.glb', tall: 0.09, turn: 0.4 },
  tin: { path: 'ph/cans/root.gltf', tall: 0.112, part: 'russian_food_cans_01_can_cond' },
  jar: { path: 'quat/OBJ/Jar_Large.obj', tall: 0.115 },
  cereal: { path: 'kenney/bowl-cereal.glb', tall: 0.07, turn: 0.4 },
  juice: { path: 'klo/Gltf/Healthy_Food/Natural_Juice_Orange.glb', tall: 0.17 },
  takeaway: { path: 'kenney/pizza-box.glb', tall: 0.06, turn: 0.5 },
};

async function read(source: Source): Promise<Object3D> {
  const url = AT + source.path;
  if (url.endsWith('.fbx')) return new FBXLoader().loadAsync(url);
  if (url.endsWith('.obj')) {
    const looks = await new MTLLoader().loadAsync(url.replace('.obj', '.mtl'));
    return new OBJLoader().setMaterials(looks).loadAsync(url);
  }
  return (await new GLTFLoader().loadAsync(url)).scene;
}

export async function kitFood(id: FoodId): Promise<Group> {
  const source = SOURCES[id];
  if (source === undefined) throw new Error(`No kit model for ${id}.`);
  let model = await read(source);
  if (source.part !== undefined) {
    const part = model.getObjectByName(source.part);
    if (part === undefined) throw new Error(`No ${source.part} in ${source.path}.`);
    /* Its place in the set is dropped; its own turn and size stay. */
    part.removeFromParent();
    part.position.set(0, 0, 0);
    model = part;
  }
  const map =
    source.skin === undefined ? null : await new TextureLoader().loadAsync(AT + source.skin);
  if (map !== null) map.colorSpace = SRGBColorSpace;
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const mesh = node as Mesh<BufferGeometry>;
    const own = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const dressed = own.map((was) => {
      if (was instanceof MeshStandardMaterial && was.normalMap !== null) return was;
      const old = was as { color?: Color; map?: MeshStandardMaterial['map'] };
      return new MeshStandardMaterial({
        color: map === null ? (old.color ?? new Color('#ffffff')) : '#ffffff',
        map: map ?? old.map ?? null,
        roughness: 0.62,
      });
    });
    const [first] = dressed;
    if (first !== undefined) mesh.material = dressed.length === 1 ? first : dressed;
  });
  const holder = new Group();
  holder.add(model);
  const box = new Box3().setFromObject(holder);
  const size = box.getSize(new Vector3());
  const k = source.tall / size.y;
  const middle = box.getCenter(new Vector3());
  model.position.sub(new Vector3(middle.x, box.min.y, middle.z));
  holder.scale.setScalar(k);
  holder.rotation.y = source.turn ?? 0;
  const out = new Group();
  out.add(holder);
  return out;
}
