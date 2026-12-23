/**
 * Dev only: where a raccoon's colour goes on its way to the screen. He
 * stands in his bind pose, as on his approved sheet, and is drawn at each
 * stage: his own texture with no light at all, under plain white light, with
 * the material tuned, with his face painted on, and in the flat's own light.
 *
 * Driven by `tools/design/colour-bench.ts`; no screen opens it.
 */

import {
  AgXToneMapping,
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {
  DAY_HOME,
  FACE_RIGS,
  LIGHTING,
  PALETTE,
  getCharacter,
  type CharacterId,
  type Expression,
} from '@roomate/content';
import { FaceDriver } from '../scene/face/faceDriver.ts';
import { installFace } from '../scene/face/faceMesh.ts';
import { createRoomEnvironment, ROOM_ENV_INTENSITY } from '../scene/lighting/roomEnvironment.ts';
import { skyAt } from '../scene/lighting/timeOfDay.ts';
import { tuneCharacterMaterials } from '../scene/studio/characterMaterial.ts';

export const STAGES = ['texture', 'light', 'tuned', 'face', 'flat'] as const;
type Stage = (typeof STAGES)[number];

const WIDE = 900;
const TALL = 960;
let renderer: WebGLRenderer | null = null;

function booth(): WebGLRenderer {
  if (renderer !== null) return renderer;
  renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDE, TALL);
  return renderer;
}

/** White light only: a white wall facing the lens comes out white. */
function whiteLight(scene: Scene): void {
  scene.add(new AmbientLight('#ffffff', Math.PI * 0.55));
  const key = new DirectionalLight('#ffffff', Math.PI * 0.6);
  key.position.set(-0.5, 0.9, 1.6);
  scene.add(key);
}

/** What the walls throw back (`SunRig.tsx`). */
const WALL_BOUNCE = new Color(PALETTE.wallGreen).lerp(new Color(PALETTE.floorPale), 0.55);

/** Eleven in the morning at home: the sky's fill, its bounce, the sun and the key through the glass. */
function homeLight(scene: Scene): void {
  const sky = skyAt(11, [0, 0]);
  const { fillScale, sunScale, key } = DAY_HOME;
  const fill = sky.hemisphere * fillScale;
  scene.add(new HemisphereLight(sky.sky, sky.ground, fill));
  scene.add(new AmbientLight(WALL_BOUNCE, fill * 0.42));
  const sun = new DirectionalLight(sky.sun, sky.sunIntensity * sunScale);
  sun.position.set(...sky.sunPosition);
  const window = new DirectionalLight(key.colour, key.intensity);
  /* From the side he is seen from: the worst case for pale fur. */
  window.position.set(key.from[0], key.from[1], Math.abs(key.from[2]));
  scene.add(sun, window);
}

function unlit(root: Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const worn: unknown = node.material;
    if (worn instanceof MeshStandardMaterial)
      node.material = new MeshBasicMaterial({ map: worn.map });
  });
}

/** A second and a half of the game's own face driver: long enough to arrive, short of a yawn. */
const FACE_FRAMES = 90;
/** Two syllables a second or so, caught on a loud one. */
const TALK_BEAT = 8;

/** A face as the game would have it: its driver run until the expression has arrived. */
export interface Wearing {
  readonly expression: Expression;
  readonly talking: boolean;
  /** Radians he is turned from the lens, for what only shows from the side. */
  readonly turned?: number;
}

/** One raccoon at one stage, as a data URL; `head` fills the picture with his head. */
export async function draw(
  id: CharacterId,
  stage: Stage,
  head: boolean,
  env: number = ROOM_ENV_INTENSITY,
  agx = true,
  wearing: Wearing = { expression: 'neutral', talking: false },
): Promise<string> {
  const gl = booth();
  const url = getCharacter(id).model;
  if (url === null) throw new Error(`${id} has no model`);
  const { scene: body } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const scene = new Scene();
  scene.background = new Color('#ffffff');
  scene.add(body);
  if (stage === 'texture') unlit(body);
  else if (stage === 'flat') homeLight(scene);
  else whiteLight(scene);
  const tuned = stage === 'tuned' || stage === 'face' || stage === 'flat';
  if (tuned) {
    tuneCharacterMaterials(body, gl, id, {
      environment: createRoomEnvironment(gl),
      intensity: stage === 'flat' ? env : 0,
    });
  }
  const rig = FACE_RIGS[id];
  if (rig !== undefined && (stage === 'face' || stage === 'flat')) {
    const slots = installFace(body, rig, id);
    if (slots !== null) {
      const driver = new FaceDriver(rig, 1);
      for (let i = 1; i <= FACE_FRAMES; i += 1) {
        const loud = wearing.talking && i % TALK_BEAT < TALK_BEAT / 2 + 1 ? 0.9 : 0;
        driver.update(1 / 60, wearing.expression, slots, { x: 0, y: 0 }, 0, {
          talk: loud,
          burst: 0,
        });
      }
    }
  }
  gl.toneMapping = stage === 'flat' && agx ? AgXToneMapping : NoToneMapping;
  gl.toneMappingExposure = stage === 'flat' ? LIGHTING.exposure : 1;

  body.rotation.y = wearing.turned ?? 0;
  body.updateMatrixWorld(true);
  const box = new Box3();
  body.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    node.frustumCulled = false;
    node.computeBoundingBox();
    if (node.boundingBox !== null)
      box.union(node.boundingBox.clone().applyMatrix4(node.matrixWorld));
  });
  const card = new Mesh(
    new PlaneGeometry(0.16, 0.16),
    new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
  );
  card.position.set(box.max.x - 0.1, box.max.y - 0.1, box.max.z);
  scene.add(card);
  const size = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  const tall = head ? size.y * 0.5 : size.y * 1.04;
  const wide = (tall * WIDE) / TALL;
  const camera = new OrthographicCamera(-wide / 2, wide / 2, tall / 2, -tall / 2, 0.01, 50);
  const y = head ? box.max.y - tall / 2 + size.y * 0.02 : middle.y;
  camera.position.set(middle.x, y, box.max.z + 5);
  camera.lookAt(middle.x, y, 0);
  gl.render(scene, camera);
  return gl.domElement.toDataURL('image/png');
}
