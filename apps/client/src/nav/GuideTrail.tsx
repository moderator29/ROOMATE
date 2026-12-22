/**
 * The way, on the ground itself: his own prints pressed into the paving a few
 * steps ahead of him, one band of gold light down his lane and round the turn at
 * the wheel, a pin over the door he is going to, and a light on that door.
 *
 * Mounted inside the street's canvas as `<GuideTrail />`. It asks for nothing:
 * the way comes from the guide's store. Nothing is built until a way has been
 * asked for, and nothing is drawn while there is none.
 *
 * The prints are one mesh lit by the street, so a lamp, a shadow and the sky
 * fall on them as they fall on the slab they are in.
 */

import { useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Camera,
} from 'three';
import {
  GUIDE_DOOR,
  GUIDE_HAND,
  GUIDE_MARKER,
  GUIDE_PRINTS,
  GUIDE_RIBBON,
  GUIDE_WALK,
} from '@roomate/content';
import {
  hiddenByHim,
  markerLook,
  markerSpot,
  shareOfView,
  squareAt,
  type GuidePoint,
  type GuideRoute,
} from '@roomate/sim';
import type { GroundHeight } from '@roomate/world';
import { MAP_DAY } from '../map/draw/colours.ts';
import { seasonNow } from '../world/winter/season.ts';
import { guidePlan } from './areas.ts';
import { crossingAhead } from './crossingAhead.ts';
import { poseNow, type GuidePose } from './guidePose.ts';
import { guideNow, useGuide, type GuideDoor } from './guideStore.ts';
import { groundOf } from './groundY.ts';
import { metresLeft } from './metresLeft.ts';
import { drawDoorLight, drawFar, drawHand, drawPin } from './marks.ts';
import { wayLeft } from './paintMini.ts';
import { PRINT_CELL, pressedTextures } from './pressed.ts';
import { PrintTrail, type Footfall } from './prints.ts';
import { ribbonOf } from './ribbon.ts';
import { StrideNow } from './strideNow.ts';

/** Quads the one mesh can hold: the prints and the glow, or the ribbon. */
const MOST = GUIDE_RIBBON.spots;
/** How fast a mark comes and goes, a second. */
const EASE_RATE = 9;
const RED = '#c8322b';

/** Whether a point is on the road, where the snow is cleared: which ink a print is pressed in. */
function onRoad(area: string, at: GuidePoint): boolean {
  const ground = guidePlan(area)?.walk.ground;
  if (ground === undefined) return false;
  const cost = ground.cost[squareAt(ground, at)] ?? 0;
  const { crossing, carriageway } = GUIDE_WALK.cost;
  return (
    cost >= carriageway ||
    Math.abs(cost - crossing) < 1e-3 ||
    Math.abs(cost - crossing - GUIDE_WALK.elbowCost) < 1e-3
  );
}

function painted(size: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const WET = new Color(GUIDE_PRINTS.wet.colour);
const SNOW = new Color(GUIDE_PRINTS.snow.colour);
const GLOW = new Color(GUIDE_PRINTS.glow.colour).multiplyScalar(GUIDE_PRINTS.glow.lift);
const GOLD = new Color(GUIDE_RIBBON.colour).multiplyScalar(GUIDE_RIBBON.lift);

const SEEN = new Vector3();
/** The picture the pin and its number share, and where in it the point of the pin is. */
const PIN_CARD = 192;
const PIN_TIP = 122;

class Trail {
  readonly group = new Group();
  private readonly prints: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly pin: Sprite;
  /** The pin and the metres under it, drawn again when the number changes. */
  private readonly pinCard = painted(PIN_CARD, () => undefined);
  private far: string | null = null;
  private readonly hand: Sprite;
  private readonly light: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly winter = seasonNow() === 'winter';
  private kind: GuideRoute['kind'] | null = null;
  private route: GuideRoute | null = null;
  private trail: PrintTrail | null = null;
  private readonly stride = new StrideNow();
  private turns: readonly number[] = [];
  private height: GroundHeight = () => 0;
  private door: GuideDoor | null = null;
  private end: GuidePoint | null = null;
  private shown = 0;
  private pinShown = 0;
  private handShown = 0;
  private lit = 0;

  constructor() {
    this.group.name = 'guide-trail';
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(MOST * 12), 3));
    shape.setAttribute('uv', new BufferAttribute(new Float32Array(MOST * 8), 2));
    shape.setAttribute('color', new BufferAttribute(new Float32Array(MOST * 16), 4));
    const up = new Float32Array(MOST * 12);
    const index: number[] = [];
    for (let quad = 0; quad < MOST; quad += 1) {
      for (let corner = 0; corner < 4; corner += 1) up[quad * 12 + corner * 3 + 1] = 1;
      const at = quad * 4;
      index.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    shape.setAttribute('normal', new BufferAttribute(up, 3));
    shape.setIndex(index);
    const ground = new MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      roughness: 0.42,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    /* He has just pressed them: the lying snow does not cover them again. */
    ground.userData['roomateSnow'] = true;
    this.prints = new Mesh(shape, ground);
    this.prints.receiveShadow = true;
    this.prints.frustumCulled = false;
    this.prints.renderOrder = 2;

    this.pin = new Sprite(
      new SpriteMaterial({
        map: this.pinCard,
        transparent: true,
        /* A mark for him, not a thing in the street: an awning in front of the door does not hide it. */
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.hand = new Sprite(
      new SpriteMaterial({
        map: painted(128, (ctx) => {
          drawHand(ctx, 128, RED);
        }),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.light = new Mesh(
      new PlaneGeometry(GUIDE_DOOR.widthM, GUIDE_DOOR.heightM),
      new MeshBasicMaterial({
        map: painted(128, (ctx) => {
          drawDoorLight(ctx, 128);
        }),
        color: GUIDE_DOOR.colour,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    );
    /* Hung by the middle of the pin, not of its card. */
    this.pin.center.set(0.5, 1 - (PIN_TIP - 50) / PIN_CARD);
    this.pin.renderOrder = 3;
    this.hand.renderOrder = 3;
    this.light.renderOrder = 3;
    this.group.add(this.prints, this.pin, this.hand, this.light);
    for (const child of this.group.children) child.visible = false;
  }

  /** The mark is cut for walking or for driving, the first time each is wanted. */
  private cut(kind: GuideRoute['kind']): void {
    if (this.kind === kind) return;
    this.kind = kind;
    const { material } = this.prints;
    material.map?.dispose();
    material.normalMap?.dispose();
    const made = pressedTextures(kind);
    const fresh = material.map === null;
    material.map = made?.cover ?? null;
    material.normalMap = made?.lean ?? null;
    if (fresh) material.needsUpdate = true;
    /* A print is only pressed; the ribbon has a light of its own, for the dark between lamps. */
    material.emissive.set(GUIDE_RIBBON.colour);
    material.emissiveIntensity = kind === 'drive' ? GUIDE_RIBBON.glow : 0;
  }

  private take(route: GuideRoute): void {
    this.route = route;
    this.cut(route.kind);
    this.height = groundOf(route.area);
    this.trail = route.kind === 'foot' ? new PrintTrail(route.points) : null;
    this.turns = route.kind === 'drive' ? route.turns.map((turn) => turn.along) : [];
    this.shown = 0;
  }

  frame(camera: Camera, seconds: number, elapsed: number): void {
    const { route, status, target } = useGuide.getState();
    const him = poseNow();
    if (route !== null && route !== this.route) this.take(route);
    const guiding = route !== null && status === 'guiding';
    const near = 1 - Math.exp(-seconds * EASE_RATE);
    const ease = (now: number, want: number): number => {
      const next = now + (want - now) * near;
      return next < 0.004 && want === 0 ? 0 : next;
    };
    this.shown = ease(this.shown, guiding ? 1 : 0);
    const along = guideNow.following?.along ?? 0;
    const crossing = guiding && route.kind === 'foot' ? crossingAhead() : null;
    const held = crossing !== null && crossing.says === 'wait' ? crossing.step.along : undefined;
    if (route?.kind === 'drive') this.unroll(along, him);
    else this.lay(camera, him, seconds, along, held);

    /* The door and the pin outlast the way by the moment it takes them to go. */
    if (target !== null && (guiding || status === 'arrived')) {
      this.door = target.door;
      this.end = target.spot.at;
    }
    const fov =
      camera instanceof PerspectiveCamera ? (camera.fov * Math.PI) / 180 : (45 * Math.PI) / 180;
    const left = guideNow.following?.leftM;
    this.tell(route?.kind === 'foot' && left !== undefined ? metresLeft(left) : '');
    this.hang(camera, fov, him, guiding && target?.spot.area === route.area, near, elapsed);
    this.lightDoor(him, target !== null && (guiding || status === 'arrived'), near);

    const kerb = held === undefined || route === null ? undefined : wayLeft(route.points, held)[0];
    this.handShown = ease(this.handShown, kerb === undefined ? 0 : 1);
    this.hand.visible = this.handShown > 0;
    this.hand.material.opacity = this.handShown;
    if (kerb !== undefined) {
      this.hand.position.set(kerb.x, this.height(kerb.x, kerb.z) + GUIDE_HAND.overM, kerb.z);
      const metres = camera.position.distanceTo(this.hand.position);
      this.hand.scale.setScalar(
        Math.min(GUIDE_HAND.heightM, GUIDE_HAND.mostShare / shareOfView(1, metres, fov)),
      );
    }
  }

  /** Writes how far it is under the pin. Drawn only when the words change. */
  private tell(far: string): void {
    if (far === this.far) return;
    this.far = far;
    const canvas: unknown = this.pinCard.image;
    const ctx = canvas instanceof HTMLCanvasElement ? canvas.getContext('2d') : null;
    if (ctx === null) return;
    ctx.clearRect(0, 0, PIN_CARD, PIN_CARD);
    drawPin(ctx, PIN_CARD / 2, PIN_TIP, 100, MAP_DAY.pin);
    if (far !== '') drawFar(ctx, PIN_CARD / 2, PIN_TIP + 10, far);
    this.pinCard.needsUpdate = true;
  }

  private hang(
    camera: Camera,
    fov: number,
    him: GuidePoint | null,
    wanted: boolean,
    near: number,
    elapsed: number,
  ): void {
    const at = this.door ?? this.end;
    if (at === null) return;
    const { overM, bobM, bobSeconds } = GUIDE_MARKER;
    const y =
      this.height(at.x, at.z) + overM + Math.sin((elapsed / bobSeconds) * Math.PI * 2) * bobM;
    const look = markerLook(
      camera.position,
      him === null
        ? { x: at.x + 99, y: 0, z: at.z }
        : { x: him.x, y: this.height(him.x, him.z) + 0.8, z: him.z },
      { x: at.x, y, z: at.z },
      fov,
    );
    const { edge, leastShare } = GUIDE_MARKER;
    const { metres } = edge;
    const aspect = camera instanceof PerspectiveCamera ? camera.aspect : 1;
    camera.updateMatrixWorld();
    SEEN.set(at.x, y, at.z).applyMatrix4(camera.matrixWorldInverse);
    const spot = markerSpot({ right: SEEN.x, up: SEEN.y, ahead: -SEEN.z }, fov, aspect);
    const left = him === null ? 99 : Math.hypot(him.x - at.x, him.z - at.z);
    /* At the edge it is over nobody: only his being there sends it away. */
    const shown = spot.held && left > GUIDE_MARKER.goneWithinM ? 1 : look.opacity;
    const want = wanted ? shown : 0;
    /* Going is at once where it would be in the way; coming back is eased. */
    this.pinShown = Math.min(want, this.pinShown + (want - this.pinShown) * near + 0.004);
    this.pin.visible = this.pinShown > 0.004;
    this.pin.material.opacity = this.pinShown;
    let tall = look.heightM;
    if (spot.held) {
      const half = Math.tan(fov / 2) * metres;
      this.pin.position
        .set(spot.x * half * aspect, spot.y * half, -metres)
        .applyMatrix4(camera.matrixWorld);
      tall = leastShare / shareOfView(1, metres, fov);
    } else this.pin.position.set(at.x, y, at.z);
    /* The pin is drawn 100 tall in its card. */
    this.pin.scale.setScalar((tall * PIN_CARD) / 100);
  }

  private lightDoor(him: GuidePoint | null, wanted: boolean, near: number): void {
    const { door } = this;
    const { farM, farShare, fromM, fullM, opacity, heightM } = GUIDE_DOOR;
    let want = 0;
    if (door !== null && him !== null && wanted) {
      const metres = Math.hypot(him.x - door.x, him.z - door.z);
      const share = (from: number, to: number): number =>
        Math.min(1, Math.max(0, (from - metres) / (from - to)));
      want = share(farM, farM * 0.7) * farShare + share(fromM, fullM) * (1 - farShare);
    }
    this.lit += (want - this.lit) * near;
    if (want === 0 && this.lit < 0.004) this.lit = 0;
    this.light.visible = this.lit > 0;
    this.light.material.opacity = this.lit * opacity;
    if (door === null) return;
    this.light.position.set(door.x, this.height(door.x, door.z) + heightM / 2, door.z);
    this.light.rotation.y = door.facing + Math.PI;
  }

  /** His prints: those he has pressed, and those he is about to. */
  private lay(
    camera: Camera,
    him: GuidePose | null,
    seconds: number,
    along: number,
    holdAt: number | undefined,
  ): void {
    const { route, trail } = this;
    if (route === null || trail === null || him === null || this.shown === 0) {
      this.show(0);
      return;
    }
    const { body, gait } = this.stride.read(him, seconds);
    const { behind, ahead } = trail.at(along, gait, body.stride, body.metres, holdAt);
    const { glow, pool, nextFrom, sizeM } = GUIDE_PRINTS;
    const middle = { x: him.x, y: this.height(him.x, him.z) + 0.7, z: him.z };
    let quads = 0;
    /* The gold one leads, so it is one he can see: the first not behind his own back. */
    const clear = ahead.find(
      ({ fall }, k) =>
        k >= nextFrom &&
        !hiddenByHim(camera.position, middle, {
          x: fall.x,
          y: this.height(fall.x, fall.z),
          z: fall.z,
        }),
    );
    const next = clear ?? ahead[Math.min(nextFrom, ahead.length - 1)];
    if (next !== undefined) {
      /* Further off it is drawn larger, so it is as easy to find at four metres as at one. */
      const far = Math.hypot(next.fall.x - him.x, next.fall.z - him.z);
      const size = glow.sizeM * Math.min(glow.mostGrown, Math.max(1, far / glow.grownFromM));
      this.quad(quads, next.fall, 'glow', size, GLOW, glow.opacity * this.shown);
      quads += 1;
    }
    const { end } = trail;
    if (end !== null) {
      const left = trail.metres - along;
      const near =
        Math.min(1, Math.max(0, left / pool.nearM)) *
        Math.min(1, Math.max(0, (pool.farM - left) / 6));
      this.quad(quads, end, 'glow', pool.sizeM, GLOW, pool.opacity * near * this.shown);
      quads += 1;
    }
    for (const { fall, strength } of [...behind, ...ahead]) {
      if (quads >= MOST) break;
      const snow = this.winter && !onRoad(route.area, fall);
      const press = snow ? GUIDE_PRINTS.snow : GUIDE_PRINTS.wet;
      const opacity = press.opacity * strength * this.shown;
      this.quad(quads, fall, 'mark', sizeM, snow ? SNOW : WET, opacity);
      quads += 1;
    }
    this.show(quads);
  }

  /** The band of light, from beside the car: each piece shares its edge with the next. */
  private unroll(along: number, car: GuidePose | null): void {
    const { geometry } = this.prints;
    const { route } = this;
    if (route === null || car === null || this.shown === 0) {
      this.show(0);
      return;
    }
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    const ink = geometry.getAttribute('color');
    const spots = ribbonOf(car, route.points, along, this.turns);
    const half = GUIDE_RIBBON.widthM / 2;
    const [low, high] = PRINT_CELL.mark;
    const quads = Math.max(0, Math.min(MOST, spots.length - 1));
    for (let k = 0; k < quads; k += 1) {
      const from = spots[k];
      const to = spots[k + 1];
      if (from === undefined || to === undefined) break;
      /* Heel left, heel right, toe right, toe left, as a print is wound. */
      const corners = [
        [from, -half],
        [from, half],
        [to, half],
        [to, -half],
      ] as const;
      corners.forEach(([spot, right], c) => {
        const at = k * 4 + c;
        position.setXYZ(
          at,
          spot.x + spot.rightX * right,
          this.height(spot.x, spot.z) + GUIDE_PRINTS.liftM,
          spot.z + spot.rightZ * right,
        );
        uv.setXY(at, right < 0 ? low : high, spot.atM / GUIDE_RIBBON.pointer.everyM);
        const opacity = spot.strength * GUIDE_RIBBON.opacity * this.shown;
        ink.setXYZW(at, GOLD.r, GOLD.g, GOLD.b, opacity);
      });
    }
    this.show(quads);
  }

  private show(quads: number): void {
    const { geometry } = this.prints;
    this.prints.visible = quads > 0;
    geometry.setDrawRange(0, quads * 6);
    for (const name of ['position', 'uv', 'color']) {
      const attribute = geometry.getAttribute(name);
      if (attribute instanceof BufferAttribute) attribute.needsUpdate = true;
    }
  }

  private quad(
    k: number,
    fall: Footfall,
    cell: keyof typeof PRINT_CELL,
    size: number,
    colour: Color,
    opacity: number,
  ): void {
    const { geometry } = this.prints;
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    const ink = geometry.getAttribute('color');
    const ahead = { x: Math.sin(fall.facing), z: Math.cos(fall.facing) };
    const [low, high] = PRINT_CELL[cell];
    const half = size / 2;
    /* Heel left, heel right, toe right, toe left, seen from above with the toes ahead. */
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    const spots = corners.map(([right, toe]) => {
      const x = fall.x + (-ahead.z * right + ahead.x * toe) * half;
      const z = fall.z + (ahead.x * right + ahead.z * toe) * half;
      return { x, z, y: this.height(x, z) };
    });
    /* It leans with a dropped kerb. Over a full one it stays whole, on the side its middle is on. */
    const ys = spots.map((spot) => spot.y);
    const stepped = Math.max(...ys) - Math.min(...ys) > GUIDE_PRINTS.mostLeanM;
    const flat = this.height(fall.x, fall.z);
    corners.forEach(([right, toe], c) => {
      const at = k * 4 + c;
      const spot = spots[c];
      if (spot === undefined) return;
      position.setXYZ(at, spot.x, (stepped ? flat : spot.y) + GUIDE_PRINTS.liftM, spot.z);
      uv.setXY(at, right < 0 ? low : high, toe < 0 ? 0 : 1);
      ink.setXYZW(at, colour.r, colour.g, colour.b, opacity);
    });
  }

  dispose(): void {
    const { material, geometry } = this.prints;
    material.map?.dispose();
    material.normalMap?.dispose();
    material.dispose();
    geometry.dispose();
    for (const part of [this.pin, this.hand, this.light]) {
      part.material.map?.dispose();
      part.material.dispose();
    }
    this.light.geometry.dispose();
  }
}

export function GuideTrail(): React.JSX.Element | null {
  /* Made the first time a way is asked for, and kept: a player who never asks pays nothing. */
  const asked = useGuide((s) => s.target !== null);
  const [wanted, setWanted] = useState(asked);
  if (asked && !wanted) setWanted(true);
  return wanted ? <Laid /> : null;
}

function Laid(): React.JSX.Element {
  const trail = useMemo(() => new Trail(), []);
  useEffect(
    () => () => {
      trail.dispose();
    },
    [trail],
  );
  useFrame(({ camera, clock }, delta) => {
    trail.frame(camera, Math.min(delta, 0.1), clock.elapsedTime);
  });
  return <primitive object={trail.group} />;
}
