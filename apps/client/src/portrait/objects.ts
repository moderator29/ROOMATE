/**
 * The object booth: `/objects.html`, a developer page, never shipped.
 *
 * `tools/portraits/render-objects.ts` drives it and writes one small picture
 * for every kind of thing a home gives the player something to do with. The
 * list of what is around him shows the thing itself, and a second live 3D
 * view beside the flat is not a price a phone should pay for that.
 *
 * What is drawn is what stands in the room: the approved model fitted to the
 * object's own box, or the code-built parts where no model is approved. It
 * is shot the way a catalogue shoots it, on nothing. No clock and no chance:
 * the same model gives the same picture.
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
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  DUPLEX_GROUND,
  DUPLEX_UPPER,
  FLAT_3B,
  FLAT_3C,
  LANDLORD_HOME,
  NUMBER_14_GROUND,
  furnitureModelFor,
  furnitureModelUrl,
  type FurnitureModel,
  type InteriorObjectDef,
} from '@roomate/content';
import { interactionsForKind } from '@roomate/sim';
import { BUILDERS } from '../scene/props/registry.ts';
import { composeMatrix, paintParts, placeParts } from '../scene/props/shapes.tsx';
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

/** The player's own flat first: the picture is of his sofa, not of another. */
const HOMES = [FLAT_3B, FLAT_3C, DUPLEX_GROUND, DUPLEX_UPPER, NUMBER_14_GROUND, LANDLORD_HOME];

/** A socket is a dot on a wall, and a curtained window is shown by the plain one. */
const NO_PICTURE: ReadonlySet<string> = new Set(['socket', 'window']);

const subjects = new Map<string, InteriorObjectDef>();
for (const home of HOMES)
  for (const object of home.objects) {
    if (NO_PICTURE.has(object.kind)) continue;
    /* A shelf dressed from the kit is a cooker hood: his shelf is a plain one. */
    const hood = object.kind === 'shelf' && object.kit !== undefined;
    if (!subjects.has(object.kind) && !hood && interactionsForKind(object.kind).length > 0)
      subjects.set(object.kind, object);
  }

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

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

function fromParts(object: InteriorObjectDef): Object3D {
  const subject = new Group();
  const parts = placeParts(BUILDERS[object.kind](object), composeMatrix([0, 0, 0], [0, 0, 0]));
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

async function shoot(kind: string): Promise<string> {
  const object = subjects.get(kind);
  if (object === undefined) throw new Error(`Nothing of this kind to shoot: ${kind}`);
  const look = furnitureModelFor(object);
  const subject = look === undefined ? fromParts(object) : await fromModel(object, look);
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
  return renderer.domElement.toDataURL('image/png');
}

declare global {
  interface Window {
    /** What the tool asks first, and what it calls once per picture. */
    roomateObjects?: readonly string[];
    roomateObject?: (kind: string) => Promise<string>;
  }
}

window.roomateObjects = [...subjects.keys()].sort();
window.roomateObject = shoot;
