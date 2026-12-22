/**
 * The goods stage at `/goods.html` (dev server only, never in a build): the
 * shop's goods under the game's own light, for looking at before they ship.
 *
 * - `?view=bay` is a stocked bay of shelving, and with `&old=1` the shelf the
 *   game had before in its place; `&cam=play` is the indoor play camera at
 *   its room stop, `&cam=close` its close stop, `&cam=far` the room stop
 *   with every row in its light model, `&cam=near` a lens at arm's length
 *   (aimed with `&x=` and `&y=`).
 * - `?view=sheet&ids=a,b,c` stands those goods in a row for a contact sheet
 *   (all of them when `ids` is left out); `&way=1` picks a colourway and
 *   `&far=1` the light models; `&cols=6` sets the grid.
 * - `?view=atlas` is the goods' label sheet, every label inked.
 *
 * Nothing waits on a clock: `window.roomateGoods.ready` turns true once the
 * labels are inked in the real typeface and a frame has been drawn.
 */

import {
  AgXToneMapping,
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  type Matrix4,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  CAMERA_INDOOR,
  GOODS_BAY,
  GOODS_IDS,
  GOODS_PROPS,
  LIGHTING,
  PALETTE,
  type GoodsId,
  type InteriorObjectDef,
} from '@roomate/content';
import '../../styles/fonts.css';
import { createRoomEnvironment } from '../../scene/lighting/roomEnvironment.ts';
import { goodsParts } from '../../scene/props/goods/index.ts';
import { ART, type LabelId } from '../../scene/props/goods/labelArt.ts';
import { goodsSheet, labelled } from '../../scene/props/goods/labels.ts';
import { bayParts, stockParts, type Stocked } from '../../scene/props/goods/shelf.ts';
import { paintedMaterialFor, setPropEnvironment } from '../../scene/props/materials.ts';
import { BUILDERS } from '../../scene/props/registry.ts';
import { composeMatrix, paintParts, placeParts, type Part } from '../../scene/props/shapes.tsx';

declare global {
  interface Window {
    roomateGoods?: {
      ready: boolean;
      /** What the last frame cost. */
      tally: () => { calls: number; triangles: number; programs: number; textures: number };
    };
  }
}

/** The first proof's bay, bottom shelf first. */
const PROOF: readonly (readonly Stocked[])[] = [
  [
    { id: 'towel-set' },
    { id: 'cushion-pair' },
    { id: 'laundry-powder' },
    { id: 'washing-up-liquid' },
    { id: 'surface-spray' },
    { id: 'bleach-bottle' },
    { id: 'dish-sponges' },
  ],
  [
    { id: 'desk-radio-fm' },
    { id: 'bluetooth-speaker-small' },
    { id: 'herb-pots' },
    { id: 'small-succulent' },
    { id: 'desk-cactus' },
    { id: 'plant-pot-clay' },
    { id: 'watering-can', turn: 1.15 },
  ],
  [
    { id: 'kettle-fast' },
    { id: 'toaster-two' },
    { id: 'cook-pot-big' },
    { id: 'mug-set' },
    { id: 'bowl-set' },
    { id: 'plate-set' },
    { id: 'lunch-flask' },
  ],
  [
    { id: 'framed-print' },
    { id: 'bedside-lamp' },
    { id: 'wall-clock-round' },
    { id: 'vase-tall' },
    { id: 'photo-frames' },
    { id: 'candle-set' },
    { id: 'reed-diffuser' },
  ],
];

const query = new URLSearchParams(window.location.search);
const view = query.get('view') ?? 'bay';

const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, Number(query.get('dpr') ?? window.devicePixelRatio)));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = AgXToneMapping;
renderer.toneMappingExposure = LIGHTING.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.appendChild(renderer.domElement);
setPropEnvironment(createRoomEnvironment(renderer));

const scene = new Scene();
scene.background = new Color(PALETTE.wallUpper);
scene.add(
  new HemisphereLight(
    LIGHTING.hemisphere.sky,
    LIGHTING.hemisphere.ground,
    LIGHTING.hemisphere.intensity,
  ),
);
const sun = new DirectionalLight(LIGHTING.sun.colour, LIGHTING.sun.intensity);
/* The flat's own sun, brought round so that it comes over the camera's shoulder. */
sun.position.set(2.6, 5.2, 4.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -3;
sun.shadow.camera.right = 3;
sun.shadow.camera.top = 3;
sun.shadow.camera.bottom = -1;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 14;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.012;
sun.shadow.radius = 4;
scene.add(sun);

function ground(wide: number, deep: number, wallAt: number): void {
  const floor = new Mesh(
    new PlaneGeometry(wide, deep),
    new MeshStandardMaterial({ color: PALETTE.floorWood, roughness: 0.78 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = wallAt + deep / 2;
  floor.receiveShadow = true;
  const wall = new Mesh(
    new PlaneGeometry(wide, 4),
    new MeshStandardMaterial({ color: PALETTE.wallUpper, roughness: 0.9 }),
  );
  wall.position.set(0, 2, wallAt);
  wall.receiveShadow = true;
  scene.add(floor, wall);
}

/** Drawn exactly as the game draws props: painted, merged, one mesh a surface. */
function stand(parts: readonly Part[], at: readonly [number, number, number], turn = 0): void {
  const world: Matrix4 = composeMatrix(at, [0, turn, 0]);
  for (const mesh of paintParts(placeParts(parts, world))) {
    const drawn = new Mesh(mesh.geometry, paintedMaterialFor(mesh.surface, mesh.opacity));
    drawn.castShadow = mesh.surface !== 'glass' && mesh.surface !== 'glow';
    drawn.receiveShadow = true;
    scene.add(drawn);
  }
}

const camera = new PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.05, 60);

function aim(from: Vector3, at: Vector3, fov: number): void {
  camera.fov = fov;
  camera.position.copy(from);
  camera.lookAt(at);
  camera.updateProjectionMatrix();
}

function bayView(): void {
  const { width, depth } = GOODS_BAY;
  ground(9, 7, -depth / 2 - 0.01);
  const cam = query.get('cam') ?? 'play';
  if (query.get('old') === '1') {
    /* The shelf the game had: the airside shop's, at the same width. */
    const old: InteriorObjectDef = {
      id: 'old-shelf',
      kind: 'shop-shelf',
      room: 'stage',
      x: 0,
      z: 0,
      width,
      depth: 0.6,
      height: 1.7,
      rotation: 0,
      solid: true,
    };
    stand(BUILDERS['shop-shelf'](old), [0, 0, -depth / 2 + 0.3]);
  } else {
    const rows = cam === 'near' ? 'all' : cam === 'far' ? 'none' : 'front';
    stand([...bayParts(), ...stockParts(PROOF, rows)], [0, 0, 0]);
  }
  if (cam === 'near') {
    const x = Number(query.get('x') ?? 0.1);
    const y = Number(query.get('y') ?? 0.78);
    aim(new Vector3(x + 0.4, y + 0.34, 1.55), new Vector3(x, y, 0), 34);
    return;
  }
  /* Where a raccoon stands to look at the bay, and the lens behind him. */
  const stood = new Vector3(0, CAMERA_INDOOR.aimHeight, 0.7);
  const arm = cam === 'close' ? CAMERA_INDOOR.closeArm : CAMERA_INDOOR.roomArm;
  const pitch = (CAMERA_INDOOR.pitch * Math.PI) / 180;
  const yaw = (Number(query.get('yaw') ?? 14) * Math.PI) / 180;
  const from = new Vector3(
    stood.x + Math.sin(yaw) * Math.cos(pitch) * arm,
    stood.y + Math.sin(pitch) * arm,
    stood.z + Math.cos(yaw) * Math.cos(pitch) * arm,
  );
  aim(from, stood, CAMERA_INDOOR.fov);
}

function sheetView(): void {
  const asked = query.get('ids');
  const ids = (asked === null ? [...GOODS_IDS] : asked.split(',')).filter((id): id is GoodsId =>
    Object.hasOwn(GOODS_PROPS, id),
  );
  const cols = Number(query.get('cols') ?? Math.ceil(Math.sqrt(ids.length * 1.6)));
  const cell = Number(query.get('cell') ?? 0.46);
  const rows = Math.ceil(ids.length / cols);
  const way = Number(query.get('way') ?? 0);
  const fine = query.get('far') !== '1';
  ground(cols * cell + 4, rows * cell + 6, -cell);
  ids.forEach((id, i) => {
    const [col, row] = [i % cols, Math.floor(i / cols)];
    stand(
      goodsParts(id, fine, way),
      [(col - (cols - 1) / 2) * cell, 0, row * cell],
      Number(query.get('turn') ?? -0.35),
    );
  });
  const box = new Box3(
    new Vector3((-cols * cell) / 2, 0, -cell / 2),
    new Vector3((cols * cell) / 2, 0.34, (rows - 0.5) * cell),
  );
  const centre = box.getCenter(new Vector3());
  const fov = 30;
  const half = Math.tan((fov / 2) * (Math.PI / 180));
  const reach =
    Math.max((cols * cell) / 2 / half / camera.aspect, (rows * cell * 0.4) / half) + 0.25;
  aim(
    new Vector3(centre.x, centre.y + reach * 0.62, centre.z + reach * 0.86),
    new Vector3(centre.x, 0.08, centre.z - cell * 0.12),
    fov,
  );
}

/** Every label inked, and the sheet itself laid over the page. */
function atlasView(): void {
  for (const id of Object.keys(ART) as LabelId[]) labelled(id, new PlaneGeometry(1, 1));
  const page = goodsSheet()?.image;
  if (page === undefined) return;
  page.style.cssText = 'position:fixed;inset:0;width:100vmin;height:100vmin;';
  document.body.appendChild(page);
}

if (view === 'sheet') sheetView();
else if (view === 'atlas') atlasView();
else bayView();

window.roomateGoods = {
  ready: false,
  tally: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    programs: renderer.info.programs?.length ?? 0,
    textures: renderer.info.memory.textures,
  }),
};

/* Inked once in whatever face is to hand, and again in the real one: draw after that. */
void document.fonts.load('800 40px "Mona Sans"').then(() => {
  requestAnimationFrame(() => {
    renderer.render(scene, camera);
    requestAnimationFrame(() => {
      renderer.render(scene, camera);
      if (window.roomateGoods !== undefined) window.roomateGoods.ready = true;
    });
  });
});
