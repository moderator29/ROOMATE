/**
 * Goods standing on a shop shelf: the thing, and the shadow it throws.
 *
 * Every picture is taken by one camera, square on and a little above, under
 * one lamp from the upper left, with the thing standing on the same line. A
 * whole shelf is taken at one scale (`shelfScale`), so on that shelf a
 * chocolate bar is smaller than a box of cereal because it is.
 *
 * The thing and its shadow are two pictures. Tapped, the thing lifts off the
 * shelf and its shadow stays behind and pales, the way a real one would.
 */

import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  OrthographicCamera,
  PCFSoftShadowMap,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  type WebGLRenderer,
} from 'three';
import { placeableFor } from '@roomate/content';
import {
  SHOP_KEY,
  SHOP_PAINT,
  dropScene,
  oakBoards,
  painted,
  shopLights,
} from '../scene/shop/shopSet.ts';
import { stoodUp } from '../scene/shop/standing.ts';
import { propShapeFor } from './shapes.ts';
import { buildProp, release, withPictureRenderer } from './render.ts';

/** Pixels in the picture for each pixel on the page. */
const DENSITY = 2;
/** How far above square-on the camera looks from. */
const PITCH = 0.26;
/** How far a thing is turned, so it shows a front and a sliver of side. */
const YAW = { good: -0.42, furniture: 0.55 } as const;
/** The board under the goods, in page pixels: its top face, then its edge. */
export const BOARD = { top: 26, edge: 13 } as const;
/** How far up from the front of the board a thing's middle stands. */
const STANDS_AT = 12;
/** The strip light over a shelf: how far down from its top, and how thick, in page pixels. */
const STRIP = { at: 7, thick: 4 } as const;
/** What share of its place the tallest and the widest thing on a shelf may fill. */
const FILLS_UP = 0.94;
const FILLS_ACROSS = 0.86;
/** No shelf is taken closer than this, in page pixels to a metre: a can is still a can. */
const CLOSEST = 560;
/** How strong the fill is beside the lamp: the shaded side still reads. */
const FILL = 1.7;

export interface ShelfSlot {
  /** Page pixels one thing's place is wide, and tall from the front of the board up. */
  readonly width: number;
  readonly height: number;
}

const yawOf = (itemId: string): number =>
  placeableFor(itemId) === undefined ? YAW.good : YAW.furniture;

/** The thing as it will be seen: turned, and looked down on. Metres. */
function seenSize(itemId: string): { readonly wide: number; readonly tall: number } | undefined {
  const shape = propShapeFor(itemId);
  if (shape === undefined) return undefined;
  const yaw = Math.abs(yawOf(itemId));
  const along = Math.sin(yaw);
  const across = Math.cos(yaw);
  return {
    wide: shape.width * across + shape.depth * along,
    tall:
      shape.height * Math.cos(PITCH) +
      (shape.width * along + shape.depth * across) * 0.5 * Math.sin(PITCH),
  };
}

/** Page pixels to a metre at which everything on this shelf fits its place. One scale a shelf. */
export function shelfScale(itemIds: readonly string[], slot: ShelfSlot): number {
  const fits = itemIds.flatMap((itemId) => {
    const seen = seenSize(itemId);
    if (seen === undefined) return [];
    return [
      (slot.width * FILLS_ACROSS) / seen.wide,
      ((slot.height - STANDS_AT - STRIP.at - STRIP.thick) * FILLS_UP) / seen.tall,
    ];
  });
  /* Whole steps, so a picture is found again when a shelf is laid out anew. */
  return Math.floor(Math.min(CLOSEST, ...fits));
}

/** How many places wide the picture of a shadow is, the thing in the middle. */
export const SHADE_REACH = 2;

export interface StandingPicture {
  readonly thing: string;
  readonly shade: string;
}

const taken = new Map<string, Promise<StandingPicture | null>>();

/** Square on, a little above, with `below` page pixels under the line things stand on. */
function lens(width: number, height: number, below: number, scale: number): OrthographicCamera {
  const wide = width / scale;
  const low = -below / scale;
  const eye = new OrthographicCamera(-wide / 2, wide / 2, low + height / scale, low, 0.01, 40);
  eye.position.set(0, Math.sin(PITCH) * 12, Math.cos(PITCH) * 12);
  eye.lookAt(0, 0, 0);
  return eye;
}

/** The thing and its shadow, taken once for each scale and kept for the session. */
export function standingPicture(
  itemId: string,
  slot: ShelfSlot,
  scale: number,
): Promise<StandingPicture | null> {
  const key = `${itemId}:${String(scale)}:${String(slot.width)}x${String(slot.height)}`;
  const known = taken.get(key);
  if (known !== undefined) return known;
  const made = withPictureRenderer(slot.width * DENSITY, slot.height * DENSITY, (gl) =>
    take(gl, itemId, slot, scale),
  ).catch(() => null);
  taken.set(key, made);
  void made.then((picture) => {
    if (picture === null) taken.delete(key);
  });
  return made;
}

function take(
  gl: WebGLRenderer,
  itemId: string,
  slot: ShelfSlot,
  scale: number,
): StandingPicture | null {
  const thing = buildProp(itemId);
  const shape = propShapeFor(itemId);
  if (thing === null || shape === undefined) return null;
  const stand = stoodUp(thing, shape);
  stand.rotation.y = yawOf(itemId);
  gl.toneMapping = NoToneMapping;
  const eye = lens(slot.width, slot.height, STANDS_AT, scale);

  const lit = new Scene();
  lit.add(stand, shopLights(FILL).group);
  gl.render(lit, eye);
  const picture = gl.domElement.toDataURL('image/png');

  /* The same thing seen only by the lamp: what is left is its shadow. */
  const unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  thing.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const mesh = node as Mesh;
    mesh.castShadow = true;
    mesh.material = unseen;
  });
  const reach = Math.max(shape.width, shape.depth, shape.height);
  const { group: lamp, key } = shopLights(0);
  key.position
    .set(...SHOP_KEY.from)
    .normalize()
    .multiplyScalar(reach * 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  const view = key.shadow.camera;
  view.left = -reach * 1.8;
  view.right = reach * 1.8;
  view.top = reach * 1.8;
  view.bottom = -reach * 1.8;
  view.near = 0.01;
  view.far = reach * 12;

  const back = (BOARD.top - STANDS_AT) / scale / Math.sin(PITCH);
  const front = STANDS_AT / scale / Math.sin(PITCH);
  const catchers = new Group();
  const floor = new Mesh(
    new PlaneGeometry(reach * 8, back + front),
    new ShadowMaterial({ opacity: 0.42 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = (front - back) / 2;
  floor.receiveShadow = true;
  const wall = new Mesh(
    new PlaneGeometry(reach * 8, reach * 6),
    new ShadowMaterial({ opacity: 0.2 }),
  );
  wall.position.set(0, reach * 3, -back);
  wall.receiveShadow = true;
  catchers.add(floor, wall);
  /* Where it touches: a soft pool, darkest at its foot. */
  const rings = 12;
  for (let ring = 0; ring < rings; ring += 1) {
    const pool = new Mesh(
      new CircleGeometry(0.5, 40),
      new MeshBasicMaterial({
        color: SHOP_PAINT.ink,
        transparent: true,
        opacity: 0.05,
        depthWrite: false,
      }),
    );
    const grow = 1.22 - ring * 0.035;
    pool.scale.set(shape.width * grow, shape.depth * grow, 1);
    pool.rotation.set(-Math.PI / 2, 0, yawOf(itemId));
    pool.position.y = 0.0002 * (ring + 1);
    catchers.add(pool);
  }

  const shaded = new Scene();
  shaded.add(stand, lamp, catchers);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  gl.shadowMap.needsUpdate = true;

  /* A shadow runs on past its own place, under the next thing along. */
  gl.setSize(slot.width * SHADE_REACH * DENSITY, slot.height * DENSITY, false);
  gl.render(shaded, lens(slot.width * SHADE_REACH, slot.height, STANDS_AT, scale));
  const shade = gl.domElement.toDataURL('image/png');

  release(thing);
  unseen.dispose();
  dropScene(catchers);
  key.dispose();
  return { thing: picture, shade };
}

/** Page pixels wide one length of wall and shelf is before it repeats. */
export const BAY_WIDTH = 480;
/** Page pixels to a metre the empty shelf is taken at: only the grain of the wood says so. */
const BAY_SCALE = 400;
/** The wall's boards, in page pixels, and how far their paint wanders from board to board. */
const PLANK = 60;
const WANDER = [0, 0.05, -0.04, 0.02, -0.05, 0.03, -0.02, 0.04] as const;

let wall: string | null = null;

/**
 * The shop's wall: tongue-and-groove in the same navy as the wall behind the
 * keeper, so the shelves are in his shop and not on a page. One strip of it,
 * which repeats both ways.
 */
export function shopWall(): string | null {
  if (wall !== null) return wall;
  const sheet = document.createElement('canvas');
  sheet.width = BAY_WIDTH * DENSITY;
  sheet.height = 8;
  const pen = sheet.getContext('2d');
  if (pen === null) return null;
  pen.fillStyle = SHOP_PAINT.deep;
  pen.fillRect(0, 0, sheet.width, sheet.height);
  const plank = PLANK * DENSITY;
  WANDER.forEach((by, at) => {
    pen.fillStyle = by > 0 ? SHOP_PAINT.paper : SHOP_PAINT.ink;
    pen.globalAlpha = Math.abs(by);
    pen.fillRect(at * plank, 0, plank, sheet.height);
    pen.fillStyle = SHOP_PAINT.ink;
    pen.globalAlpha = 0.42;
    pen.fillRect(at * plank, 0, 3, sheet.height);
    pen.fillStyle = SHOP_PAINT.paper;
    pen.globalAlpha = 0.1;
    pen.fillRect(at * plank + 3, 0, 2, sheet.height);
  });
  wall = sheet.toDataURL('image/png');
  return wall;
}

/** The strip light and what it does to the wall under it, for the back of a bay. */
function stripLight(above: number): CanvasTexture | null {
  const sheet = document.createElement('canvas');
  sheet.width = 8;
  sheet.height = above * DENSITY;
  const pen = sheet.getContext('2d');
  if (pen === null) return null;
  const from = (STRIP.at + STRIP.thick) * DENSITY;
  const fall = pen.createLinearGradient(0, from, 0, sheet.height * 0.94);
  fall.addColorStop(0, 'rgba(255, 240, 208, 0.26)');
  fall.addColorStop(0.35, 'rgba(255, 240, 208, 0.1)');
  fall.addColorStop(1, 'rgba(255, 240, 208, 0)');
  pen.fillStyle = fall;
  pen.fillRect(0, from, 8, sheet.height - from);
  pen.fillStyle = SHOP_PAINT.ink;
  pen.fillRect(0, (STRIP.at - 4) * DENSITY, 8, 4 * DENSITY);
  pen.fillStyle = SHOP_PAINT.bulb;
  pen.fillRect(0, STRIP.at * DENSITY, 8, STRIP.thick * DENSITY);
  const map = new CanvasTexture(sheet);
  map.colorSpace = SRGBColorSpace;
  return map;
}

const bays = new Map<string, Promise<string | null>>();

/**
 * One length of empty shelf, seen by the same camera under the same lamp:
 * the strip light and its fall on the wall, the board, and the rail along
 * its edge that the price tickets hang from. It repeats along the page, and
 * the wall itself (`shopWall`) shows through it.
 * `above` is from the front of the board up, `below` from there down.
 */
export function shelfBay(above: number, below: number): Promise<string | null> {
  const key = `${String(above)}+${String(below)}`;
  const known = bays.get(key);
  if (known !== undefined) return known;
  const made = oakBoards()
    .then((oak) =>
      withPictureRenderer(BAY_WIDTH * DENSITY, (above + below) * DENSITY, (gl) => {
        gl.toneMapping = NoToneMapping;
        const wide = BAY_WIDTH / BAY_SCALE;
        const deep = BOARD.top / BAY_SCALE / Math.sin(PITCH);
        const thick = BOARD.edge / BAY_SCALE / Math.cos(PITCH);
        const front = STANDS_AT / BAY_SCALE / Math.sin(PITCH);
        const room = new Group();
        const wood = painted(oak === null ? '#b98a5c' : '#ffffff', 0.7);
        if (oak !== null) {
          const map = oak.clone();
          map.repeat.set(1, 0.24);
          wood.map = map;
        }
        const board = new Mesh(new BoxGeometry(wide * 1.001, thick, deep), wood);
        board.position.set(0, -thick / 2, front - deep / 2);
        const rail = new Mesh(
          new BoxGeometry(wide * 1.001, thick * 0.62, 0.008),
          painted(SHOP_PAINT.ink, 0.35),
        );
        rail.position.set(0, -thick * 0.56, front + 0.004);
        room.add(board, rail);
        const scene = new Scene();
        scene.add(room, shopLights(FILL).group);
        const eye = lens(BAY_WIDTH, above + below, STANDS_AT + below, BAY_SCALE);
        const light = stripLight(above);
        if (light !== null) {
          /* Square to the lens and behind everything: it is on the wall, and it is not lit. */
          const fall = new Mesh(
            new PlaneGeometry(wide * 1.001, above / BAY_SCALE),
            new MeshBasicMaterial({ map: light, transparent: true, depthWrite: false }),
          );
          fall.quaternion.copy(eye.quaternion);
          fall.position
            .set(0, (above / 2 - STANDS_AT) / BAY_SCALE, -6)
            .applyQuaternion(eye.quaternion);
          fall.renderOrder = -1;
          room.add(fall);
        }
        gl.render(scene, eye);
        const picture = gl.domElement.toDataURL('image/png');
        wood.map?.dispose();
        light?.dispose();
        dropScene(room);
        return picture;
      }),
    )
    .catch(() => null);
  bays.set(key, made);
  void made.then((picture) => {
    if (picture === null) bays.delete(key);
  });
  return made;
}
