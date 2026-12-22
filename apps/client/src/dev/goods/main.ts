/**
 * The goods stage at `/goods.html` (dev server only, never in a build): the
 * shop's goods under the game's own light, for looking at before they ship.
 *
 * - `?view=bay` is a stocked bay of shelving, and with `&old=1` the shelf the
 *   game had before in its place; `&bay=` names the stock
 *   list (`GOODS_BAYS`); `&cam=play` is the indoor play camera at
 *   its room stop, `&cam=close` its close stop, `&cam=far` the room stop
 *   with every row in its light model, `&cam=near` a lens at arm's length
 *   (aimed with `&x=` and `&y=`). `&bare=1` is the shelving before its goods come.
 * - `?view=sheet&ids=a,b,c` stands those goods in a row for a contact sheet
 *   (all of them when `ids` is left out); `&way=1` picks a colourway and
 *   `&far=1` the light models; `&cols=6` sets the grid.
 * - `?view=window&name=fullbar` is a shop's window from the pavement, and with
 *   `&cam=near` at the glass in full models (`&side=left`, or the right).
 * - `?view=household&name=toilet` is a mug, slippers, basket, toilet, basin or sink,
 *   and with `&look=modern` the interior kit's.
 * - `?view=atlas` is the goods' label sheet, every label inked.
 *
 *
 * Nothing waits on a clock: `window.roomateGoods.ready` turns true once the
 * labels are inked in the real typeface and a frame has been drawn. After
 * that `window.roomateGoods.show('view=...')` clears the stage and draws
 * another view, so one page load can be photographed many times.
 */

import {
  AgXToneMapping,
  Box3,
  type BufferGeometry,
  Color,
  DirectionalLight,
  Group,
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
  GOODS_BAY_NAMES,
  GOODS_BAYS,
  GOODS_IDS,
  GOODS_PROPS,
  GOODS_WINDOW_NAMES,
  GOODS_WINDOWS,
  LIGHTING,
  PALETTE,
  type GoodsId,
  type InteriorObjectDef,
} from '@roomate/content';
import '../../styles/fonts.css';
import { createRoomEnvironment } from '../../scene/lighting/roomEnvironment.ts';
import { goodsParts } from '../../scene/props/goods/index.ts';
import { ART, type LabelId } from '../../scene/props/goods/labelArt.ts';
import { labelled } from '../../scene/props/goods/labels.ts';
import { goodsPaper } from '../../scene/props/goodsPaper.ts';
import { stockParts } from '../../scene/props/goods/shelf.ts';
import { placedWindow, windowWidth } from '../../scene/props/goods/window.ts';
import { shelvingParts } from '../../scene/props/goodsShelving.ts';
import { paintedMaterialFor, setPropEnvironment } from '../../scene/props/materials.ts';
import { BUILDERS } from '../../scene/props/registry.ts';
import { composeMatrix, paintParts, placeParts, type Part } from '../../scene/props/shapes.tsx';

declare global {
  interface Window {
    roomateGoods?: {
      ready: boolean;
      /** Clears the stage and draws another view on it. */
      show: (query: string) => void;
      /** What the last frame cost. */
      tally: () => { calls: number; triangles: number; programs: number; textures: number };
    };
  }
}

/** What is being shown; `show` replaces it. */
let query = new URLSearchParams(window.location.search);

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
/** Everything a view puts up, and takes down again. */
const set = new Group();
const shapes: BufferGeometry[] = [];
scene.add(set);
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
  set.add(floor, wall);
}

/** Drawn exactly as the game draws props: painted, merged, one mesh a surface. */
function stand(parts: readonly Part[], at: readonly [number, number, number], turn = 0): void {
  const world: Matrix4 = composeMatrix(at, [0, turn, 0]);
  for (const mesh of paintParts(placeParts(parts, world))) {
    const drawn = new Mesh(mesh.geometry, paintedMaterialFor(mesh.surface, mesh.opacity));
    drawn.castShadow = mesh.surface !== 'glass' && mesh.surface !== 'glow';
    drawn.receiveShadow = true;
    shapes.push(mesh.geometry);
    set.add(drawn);
  }
}

const camera = new PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.05, 60);

function aim(from: Vector3, at: Vector3, fov: number): void {
  camera.fov = fov;
  camera.position.copy(from);
  camera.lookAt(at);
  camera.updateProjectionMatrix();
}

/** What the household has for each of these: its real size in the flat and in a modern home. */
const HOUSEHOLD = [
  ['mug', 0.12, 0.12, 0.1],
  ['slippers', 0.34, 0.26, 0.09],
  ['basket', 0.5, 0.35, 0.32],
  ['toilet', 0.5, 0.7, 0.8],
  ['basin', 0.5, 0.55, 0.9],
  ['sink', 0.6, 0.65, 0.95],
] as const;

/** One thing of the household's, `&name=toilet`, and with `&look=modern` the interior kit's. */
function householdView(): void {
  const [kind, width, depth, height] =
    HOUSEHOLD.find(([name]) => name === query.get('name')) ?? HOUSEHOLD[0];
  ground(8, 6, -1.2);
  const look = query.get('look') === 'modern' ? { look: 'modern' as const } : {};
  const thing: InteriorObjectDef = {
    ...{
      id: kind,
      kind,
      room: 'stage',
      x: 0,
      z: 0,
      width,
      depth,
      height,
      rotation: 0,
      solid: true,
    },
    ...look,
  };
  stand(BUILDERS[kind](thing), [0, 0, 0], 0.6);
  const big = Math.max(width, depth, height);
  aim(new Vector3(0, height * 0.55 + big * 1.6, big * 3), new Vector3(0, height * 0.5, 0), 30);
}

/** Shop windows (`GOODS_WINDOWS`), whole: from across the walk, or `&cam=near` at one side's glass. */
function windowView(): void {
  ground(20, 14, -0.6);
  const near = query.get('cam') === 'near';
  const asked = query.get('name');
  const name = GOODS_WINDOW_NAMES.find((one) => one === asked) ?? 'fullbar';
  const [left, right] = GOODS_WINDOWS[name].map(windowWidth);
  const widest = Math.max(left ?? 0, right ?? 0);
  const aside = widest / 2 + 0.3;
  const meshes = paintParts(placedWindow({ name, at: [0, 0, 0], turn: 0, aside }, near));
  for (const { geometry, surface, opacity } of meshes) {
    const drawn = new Mesh(geometry, paintedMaterialFor(surface, opacity));
    drawn.receiveShadow = true;
    shapes.push(geometry);
    set.add(drawn);
  }
  const middle = near ? (query.get('side') === 'left' ? -aside : aside) : 0;
  /* Back far enough for all of it, whatever shape the picture is, with a little air each side. */
  const half = (near ? widest / 2 : aside + widest / 2) * 1.12;
  const fov = 40;
  const back = Math.max(2.4, half / (Math.tan((fov * Math.PI) / 360) * camera.aspect));
  aim(
    new Vector3(middle + back * 0.08, 0.72 + back * 0.16, back),
    new Vector3(middle, 0.68, 0),
    fov,
  );
}

function bayView(): void {
  const { width, depth } = GOODS_BAY;
  ground(9, 7, -depth / 2 - 0.01);
  const cam = query.get('cam') ?? 'play';
  const asked = query.get('bay') ?? 'general';
  const bayName = GOODS_BAY_NAMES.find((name) => name === asked) ?? 'general';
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
    const stock = query.get('bare') === '1' ? [] : stockParts(GOODS_BAYS[bayName], rows);
    stand([...shelvingParts(), ...stock], [0, 0, 0]);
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
  const page = goodsPaper()?.texture.image;
  if (page === undefined) return;
  page.style.cssText = 'position:fixed;inset:0;width:100vmin;height:100vmin;';
  document.body.appendChild(page);
}

function strike(): void {
  for (const shape of shapes.splice(0)) shape.dispose();
  set.clear();
}

function show(asked: string): void {
  query = new URLSearchParams(asked);
  strike();
  const view = query.get('view') ?? 'bay';
  if (view === 'sheet') sheetView();
  else if (view === 'atlas') atlasView();
  else if (view === 'window') windowView();
  else if (view === 'household') householdView();
  else bayView();
  renderer.render(scene, camera);
}

const stage = {
  ready: false,
  show,
  tally: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    programs: renderer.info.programs?.length ?? 0,
    textures: renderer.info.memory.textures,
  }),
};
window.roomateGoods = stage;

/* The face first, so that every label is inked once and in the real one. */
void document.fonts.load('800 40px "Mona Sans"').then(() => {
  show(window.location.search);
  requestAnimationFrame(() => {
    renderer.render(scene, camera);
    stage.ready = true;
  });
});
