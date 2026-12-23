/**
 * The object booth: `/objects.html`, a developer page, never shipped.
 *
 * `tools/portraits/render-objects.ts` drives it and writes one small picture
 * for every thing in every interior that gives the player something to do.
 * The list of what is around him shows the thing itself, and a second live
 * 3D view beside the flat is not a price a phone should pay for that.
 *
 * It shoots the shops' goods too, one picture each, for the shop's list and the
 * bag (`tools/portraits/render-goods.ts`): one camera, one light, on nothing.
 *
 * What is drawn is what stands in that room, by the room's own rule
 * (`scene/props/drawnAs.ts`) and in the room's own colours: the approved
 * model fitted to the object's box, or the code-built parts. It is shot the
 * way a catalogue shoots it, on nothing. No clock and no chance: the same
 * room gives the same pictures.
 */

import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  CATALOGUE,
  GOODS_IDS,
  INTERIORS,
  PRODUCE_PROPS,
  furnitureModelUrl,
  isGoodsKind,
  swapColour,
  type FurnitureModel,
  type GoodsId,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { hasPicture } from '../hud/around/pictures.ts';
import { ktx2LoaderFor } from '../perf/gltfLoaders.ts';
import '../styles/fonts.css';
import { buildProp } from '../thumbs/render.ts';
import { bakedPictureFor } from '../thumbs/shapes.ts';
import { foodParts } from '../scene/props/food/index.ts';
import { goodsParts } from '../scene/props/goods/index.ts';
import { modelInRoom } from '../scene/props/drawnAs.ts';
import { BUILDERS } from '../scene/props/registry.ts';
import { interiorSwap } from '../scene/props/swap.ts';
import { composeMatrix, paintParts, placeParts, type Part } from '../scene/props/shapes.tsx';
import { paintedMaterialFor } from '../scene/props/materials.ts';
import { createStudioEnvironment } from '../scene/studio/studioEnvironment.ts';

/** Drawn at three times the size it is kept at, and brought down smooth. */
const SIZE = 480;
/** Three quarters from a little above; a thing as flat as a door is met nearer its face. */
const VIEW = new Vector3(1, 0.72, 1.15).normalize();
const FACE_ON = new Vector3(0.5, 0.3, 1.4).normalize();
const SIDE_ON = new Vector3(1.4, 0.3, 0.5).normalize();
const FLAT_BELOW = 0.3;
const FOV = 26;
const MARGIN = 1.04;
const DEG = Math.PI / 180;

interface Subject {
  readonly home: InteriorDef;
  readonly object: InteriorObjectDef;
}

const subjects = new Map<string, Subject>();
for (const home of Object.values(INTERIORS))
  for (const object of home.objects)
    if (hasPicture(object.kind)) subjects.set(`${home.id}/${object.id}`, { home, object });

function dress(material: Material, look: FurnitureModel): void {
  if (!(material instanceof MeshStandardMaterial)) return;
  if (look.tint !== undefined) material.color.multiply(new Color(look.tint));
  if (look.glow === undefined) return;
  material.emissive.set(look.glow);
  material.emissiveMap = material.map;
}

/** The approved model, fitted to the object's box as `FurnitureModelView` fits it. */
async function fromModel(object: InteriorObjectDef, look: FurnitureModel): Promise<Object3D> {
  const { scene } = await loader.loadAsync(furnitureModelUrl(look.asset));
  const source = look.part === undefined ? scene : (scene.getObjectByName(look.part) ?? scene);
  source.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const material: Material | Material[] = (child as Mesh).material;
    for (const one of Array.isArray(material) ? material : [material]) dress(one, look);
  });
  const turned = new Group();
  turned.add(source);
  turned.rotation.y = look.turn * DEG;
  turned.updateMatrixWorld(true);
  const size = new Box3().setFromObject(turned).getSize(new Vector3());
  const tall = look.stands ?? object.height;
  const fitted = new Group();
  fitted.add(turned);
  if (look.fit === 'box')
    fitted.scale.set(object.width / size.x, tall / size.y, object.depth / size.z);
  else fitted.scale.setScalar(tall / size.y);
  return fitted;
}

/** What the room's own table builds it from. The shop's goods have makers of their own and no picture here. */
const built = (object: InteriorObjectDef): Part[] =>
  isGoodsKind(object.kind) ? [] : BUILDERS[object.kind](object);

/** The code-built one, in the interior's own colours. */
function fromParts({ home, object }: Subject): Object3D {
  const swap = interiorSwap(home.id, home.style);
  return paintedUp(
    built(object).map((part) => ({ ...part, colour: swapColour(swap, part.colour) })),
  );
}

function paintedUp(painted: readonly Part[]): Object3D {
  const subject = new Group();
  const parts = placeParts([...painted], composeMatrix([0, 0, 0], [0, 0, 0]));
  for (const { surface, opacity, geometry } of paintParts(parts)) {
    /* The lamp's light on the floor and the shade under a chair are the room's. */
    if (surface === 'pool' || surface === 'soft') continue;
    subject.add(new Mesh(geometry, paintedMaterialFor(surface, opacity)));
  }
  return subject;
}

const renderer = new WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
const loader = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .setKTX2Loader(ktx2LoaderFor(renderer));
renderer.setSize(SIZE, SIZE, false);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = ACESFilmicToneMapping;
const surroundings = createStudioEnvironment(renderer);
document.body.append(renderer.domElement);

/** The corners of the box, so the camera stands as near as every one allows. */
function corners(box: Box3): Vector3[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].map(
    (i) =>
      new Vector3(
        (i & 1) === 0 ? box.min.x : box.max.x,
        (i & 2) === 0 ? box.min.y : box.max.y,
        (i & 4) === 0 ? box.min.z : box.max.z,
      ),
  );
}

function frame(subject: Object3D): PerspectiveCamera {
  const box = new Box3().setFromObject(subject);
  const centre = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const thin = Math.max(size.x, size.y, size.z) * FLAT_BELOW;
  const stands = size.y > thin;
  const view = stands && size.z < thin ? FACE_ON : stands && size.x < thin ? SIDE_ON : VIEW;
  /* Far enough that nothing is cut, then square on the middle of what shows. */
  const far = size.length() * 6;
  const camera = new PerspectiveCamera(FOV, 1, far / 100, far * 4);
  camera.position.copy(centre).addScaledVector(view, far);
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  const seen = corners(box).map((point) => point.project(camera));
  const xs = seen.map((point) => point.x);
  const ys = seen.map((point) => point.y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const span = Math.max(right - left, high - low) * MARGIN;
  const shift = (from: number, to: number): number => ((from + to) / 2 / 2) * SIZE;
  camera.setViewOffset(
    SIZE,
    SIZE,
    SIZE / 2 + shift(left, right) - (span * SIZE) / 4,
    SIZE / 2 - shift(low, high) - (span * SIZE) / 4,
    (span * SIZE) / 2,
    (span * SIZE) / 2,
  );
  return camera;
}

/**
 * Gives the card back what one subject was holding: hundreds are shot in one
 * page. A model's paint is its own copy; the painted parts share the room's.
 */
function letGo(subject: Object3D, ownPaint: boolean): void {
  subject.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const { geometry, material } = child as Mesh;
    geometry.dispose();
    if (!ownPaint) return;
    for (const one of Array.isArray(material) ? material : [material]) {
      for (const value of Object.values(one) as unknown[])
        if (value instanceof Texture) value.dispose();
      one.dispose();
    }
  });
}

async function shoot(id: string): Promise<string> {
  const wanted = subjects.get(id);
  if (wanted === undefined) throw new Error(`Nothing by this id to shoot: ${id}`);
  const { object } = wanted;
  const look = modelInRoom(object, built(object));
  const subject = look === undefined ? fromParts(wanted) : await fromModel(object, look);
  return taken(subject, look !== undefined);
}

const isGood = (id: string): id is GoodsId => (GOODS_IDS as readonly string[]).includes(id);

/** Everything the shops sell that has a picture: the goods, the food and the furniture. */
const SOLD = CATALOGUE.flatMap(({ id }) =>
  bakedPictureFor(id) === `/assets/goods/${id}.webp` ? [id] : [],
);

/** One of them, as it is sold, its labels inked in the real type. */
async function shootGood(id: string): Promise<string> {
  await document.fonts.load('800 40px "Mona Sans"');
  return taken(soldThing(id), false);
}

function soldThing(id: string): Object3D {
  if (isGood(id)) return paintedUp(goodsParts(id));
  const fresh = PRODUCE_PROPS[id];
  if (fresh !== undefined) return paintedUp(foodParts(fresh.kind, fresh.height));
  const subject = buildProp(id);
  if (subject === null) throw new Error(`Nothing is sold by this id: ${id}`);
  return subject;
}

function taken(subject: Object3D, ownPaint: boolean): string {
  const scene = new Scene();
  scene.environment = surroundings;
  scene.environmentIntensity = 0.55;
  scene.add(subject, new HemisphereLight(0xfff4e6, 0x2a2c31, 0.9), new AmbientLight(0xffffff, 0.3));
  const key = new DirectionalLight(0xfff1dc, 2.4);
  key.position.set(2, 3.5, 2.5);
  const rim = new DirectionalLight(0xcfe0ff, 0.9);
  rim.position.set(-2.5, 1.5, -2);
  scene.add(key, rim);
  scene.updateMatrixWorld(true);
  renderer.render(scene, frame(subject));
  const url = renderer.domElement.toDataURL('image/png');
  letGo(subject, ownPaint);
  return url;
}

declare global {
  interface Window {
    /** What the tool asks first, and what it calls once per picture. */
    roomateObjects?: readonly (readonly [id: string, looks: string])[];
    roomateObject?: (id: string) => Promise<string>;
    /** And the shops' goods, by id. */
    roomateShopGoods?: readonly string[];
    roomateShopGood?: (id: string) => Promise<string>;
  }
}

/** Two things with the same `looks` make the same picture, wherever they stand. */
window.roomateObjects = [...subjects].map(([id, { home, object }]) => {
  const drawn = { ...object, id: '', x: 0, z: 0 };
  return [id, JSON.stringify([drawn, interiorSwap(home.id, home.style)])];
});
window.roomateObject = shoot;
window.roomateShopGoods = SOLD;
window.roomateShopGood = shootGood;
