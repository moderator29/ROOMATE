/**
 * Walks him through a place the way the game does, frame by frame, with the
 * doors opening and closing as they do, and the follow camera behind him.
 */

import {
  AUTO_DOOR,
  CAMERA_FOLLOW,
  CAMERA_SUBJECT,
  INTERIOR_KIT,
  interiorSetting,
  type InteriorDef,
} from '@roomate/content';
import {
  buildObstacles,
  findPath,
  isWalkable,
  navGridFor,
  stepMovement,
  type MoverState,
} from '@roomate/sim';
import {
  advance,
  doorways,
  easeSwing,
  holdsForLens,
  leafAt,
  solidToTheLens,
  sideOf,
  swingOf,
  type Swing,
} from '../autoDoors.ts';
import { followFrame } from '../cameraFraming.ts';
import { clearAngle } from '../leafClear.ts';
import { dropLeaf, hangLeaf, setLeaf } from './doorLeaves.ts';
import { aheadOn, leftOn } from './aheadOn.ts';
import { newFollow, stepFollow, type FollowAsk, type FollowState } from './followLens.ts';
import { seesPast, solidBox, type SolidBox } from './clearance.ts';
import { doorLeaves } from './doorLeaves.ts';
import { followKind, lensRoom, type LensRoom } from './lensRoom.ts';

const DEG = Math.PI / 180;
export const UPRIGHT = 390 / 844;

export interface Frame {
  readonly x: number;
  readonly z: number;
  readonly eye: { readonly x: number; readonly y: number; readonly z: number };
  readonly yaw: number;
  /** Metres the lens moved since the last frame, and him. */
  readonly step: number;
  readonly his: number;
  /** Something solid is between the lens and his chest. */
  readonly hidden: boolean;
  /** A door leaf as it is drawn stands across him. */
  readonly behindDoor: boolean;
  /** The share of him, ears to toes, that is in the picture with nothing solid across it. */
  readonly seen: number;
  /** Degrees between where the lens looks and his chest. */
  readonly off: number;
  /** The share of the picture's height he takes. */
  readonly share: number;
  readonly away: number;
  /** The way the view looks, in degrees. */
  readonly looks: number;
  /** How wide it sees, top to bottom, in degrees. */
  readonly fov: number;
}

export function roomOf(place: InteriorDef): LensRoom {
  return lensRoom({
    walls: place.walls,
    objects: place.objects,
    rooms: place.rooms,
    ceiling: place.ceiling ?? place.shell?.ceiling,
    floor: { width: place.width, depth: place.depth },
    openAir: interiorSetting(place.id).openAir,
  });
}

/** How tall he stands in the picture, ears to toes, for a lens where it is, looking where it looks. */
export function shareOf({ eye, look, fov }: FollowState, x: number, z: number): number {
  const flat = Math.hypot(look.x - eye.x, look.z - eye.z);
  const pitch = Math.atan2(eye.y - look.y, flat);
  const [ux, uz] = [(look.x - eye.x) / flat, (look.z - eye.z) / flat];
  const along = (x - eye.x) * ux + (z - eye.z) * uz;
  const at = (y: number): number => {
    const down = eye.y - y;
    const depth = along * Math.cos(pitch) + down * Math.sin(pitch);
    return (down * Math.cos(pitch) - along * Math.sin(pitch)) / Math.max(depth, 0.05);
  };
  return (at(0) - at(CAMERA_SUBJECT.height)) / (2 * Math.tan((fov * DEG) / 2));
}

function offCentre({ eye, look }: FollowState, x: number, y: number, z: number): number {
  const a = [look.x - eye.x, look.y - eye.y, look.z - eye.z] as const;
  const b = [x - eye.x, y - eye.y, z - eye.z] as const;
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.acos(Math.min(1, dot / (Math.hypot(...a) * Math.hypot(...b)))) / DEG;
}

export class Walk {
  readonly room: LensRoom;
  readonly lens = newFollow();
  readonly frames: Frame[] = [];
  mover: MoverState;
  readonly #doors;
  readonly #swings = new Map<string, Swing>();
  readonly #obstacles;
  readonly #drawn = new Map<string, SolidBox>();
  #placed = true;
  #kind: ReturnType<typeof followFrame>;

  constructor(
    readonly place: InteriorDef,
    start: { x: number; z: number; facing: number },
    readonly aspect = UPRIGHT,
    readonly dt = 1 / 60,
  ) {
    this.room = roomOf(place);
    this.#doors = doorways(place.walls, place.objects);
    this.#obstacles = buildObstacles(place);
    this.mover = { ...start, speed: 0 };
    this.lens.yaw = start.facing / DEG + 180;
    this.#kind = followFrame(followKind(place.rooms, start.x, start.z), aspect);
    this.frame({ x: 0, z: 0, run: false });
  }

  #swing(): void {
    const { x, z } = this.mover;
    for (const door of this.#doors) {
      const swing = this.#swings.get(door.id) ?? { open: 0, hold: 0, side: 1 as const };
      this.#swings.set(door.id, swing);
      const { eye } = this.lens;
      const people = [{ x, z }];
      const held = this.#placed ? null : holdsForLens(door, swing, eye, this.mover);
      if (held !== null) people.push({ x: held.x, z: held.z });
      const shut = swing.open <= 0;
      const nearest = advance(swing, door.x, door.z, people, this.dt, AUTO_DOOR);
      if (shut && nearest !== null) swing.side = sideOf(door, nearest.x, nearest.z);
      for (let index = 0; index < door.leaves; index += 1) {
        const leaf = leafAt(door, index);
        const side = (index === 0 ? swing.side : -swing.side) === 1 ? 1 : -1;
        const want = easeSwing(swing.open) * swingOf(door, index, side);
        const angle = side * clearAngle(leaf, side, want, [this.mover]);
        const id = `${door.id}:${String(index)}`;
        const head = INTERIOR_KIT.doorHead;
        const heading = leaf.heading + angle;
        const drawn = this.#drawn.get(id) ?? solidBox(0, 0, 0, 0, 0, 0, 0);
        this.#drawn.set(id, drawn);
        setLeaf(drawn, leaf.x, leaf.z, heading, leaf.length, head);
        setLeaf(hangLeaf(id), leaf.x, leaf.z, heading, leaf.length, head, !solidToTheLens(swing));
      }
    }
  }

  /** Points on him, from his toes to his ears and across, that reach the glass. */
  #seen(x: number, z: number): number {
    const { eye, look, fov } = this.lens;
    const flat = Math.hypot(look.x - eye.x, look.z - eye.z) || 1e-6;
    const [ux, uz] = [(look.x - eye.x) / flat, (look.z - eye.z) / flat];
    const pitch = Math.atan2(eye.y - look.y, flat);
    const tall = Math.tan((fov * DEG) / 2);
    const boxes = [...this.room.boxes, ...this.#drawn.values()];
    let seen = 0;
    let all = 0;
    for (let y = 0.1; y < 1.35; y += 0.2)
      for (const aside of [-0.32, 0, 0.32]) {
        all += 1;
        const [px, pz] = [x - uz * aside, z + ux * aside];
        const along = (px - eye.x) * ux + (pz - eye.z) * uz;
        const across = (pz - eye.z) * ux - (px - eye.x) * uz;
        const down = eye.y - y;
        const depth = along * Math.cos(pitch) + down * Math.sin(pitch);
        const up = along * Math.sin(pitch) - down * Math.cos(pitch);
        if (depth <= 0.05 || Math.abs(up / depth) > tall) continue;
        if (Math.abs(across / depth) > tall * this.aspect) continue;
        if (seesPast(boxes, px, y, pz, eye.x, eye.y, eye.z)) seen += 1;
      }
    return seen / all;
  }

  frame(input: { x: number; z: number; run: boolean }, hand: Partial<FollowAsk> = {}): void {
    const was = { ...this.lens.eye };
    const before = this.mover;
    this.mover = stepMovement(this.mover, input, this.dt, this.#obstacles);
    this.#swing();
    const { x, z } = this.mover;
    const wanted = followFrame(followKind(this.place.rooms, x, z), this.aspect);
    const ease = 1 - Math.exp((-this.dt * 1000) / CAMERA_FOLLOW.profileMs);
    const mix = (a: number, b: number): number => a + (b - a) * ease;
    this.#kind = {
      arm: mix(this.#kind.arm, wanted.arm),
      tilt: mix(this.#kind.tilt, wanted.tilt),
      fov: mix(this.#kind.fov, wanted.fov),
      widest: wanted.widest,
      leans: wanted.leans,
    };
    stepFollow(this.lens, this.room, {
      x,
      y: 0,
      z,
      ...this.#kind,
      aspect: this.aspect,
      handTurn: 0,
      his: false,
      extraTurn: 0,
      others: [],
      seconds: this.dt,
      placed: this.#placed,
      ...hand,
    });
    const { eye } = this.lens;
    const chest = CAMERA_FOLLOW.aim;
    this.frames.push({
      x,
      z,
      eye: { ...eye },
      yaw: this.lens.yaw,
      step: this.#placed ? 0 : Math.hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z),
      his: Math.hypot(x - before.x, z - before.z),
      hidden: ![this.room.boxes, doorLeaves()].every((boxes) =>
        seesPast(boxes, x, chest, z, eye.x, eye.y, eye.z),
      ),
      behindDoor: !seesPast([...this.#drawn.values()], x, chest, z, eye.x, eye.y, eye.z),
      seen: this.#seen(x, z),
      off: offCentre(this.lens, x, chest, z),
      share: shareOf(this.lens, x, z),
      away: this.lens.away,
      looks: this.lens.looks,
      fov: this.lens.fov,
    });
    this.#placed = false;
  }

  /** Walks there by the way the game would find, steering for a point a little ahead on it. False when he never comes to it. */
  to(x: number, z: number, run = false, others: FollowAsk['others'] = []): boolean {
    const path = findPath(navGridFor(this.place), this.mover, { x, z });
    if (path.length === 0) return false;
    let best = Number.POSITIVE_INFINITY;
    let stuck = 0;
    for (;;) {
      if (Math.hypot(x - this.mover.x, z - this.mover.z) < 0.15) return true;
      const aim = aheadOn(path, this.mover, 0.55);
      const [dx, dz] = [aim.x - this.mover.x, aim.z - this.mover.z];
      const long = Math.hypot(dx, dz) || 1;
      this.frame({ x: dx / long, z: dz / long, run }, { others });
      const left = leftOn(path, this.mover);
      if (left < best - 0.005) {
        best = left;
        stuck = 0;
      } else stuck += this.dt;
      if (stuck > 1.5) return Math.hypot(x - this.mover.x, z - this.mover.z) < 0.5;
    }
  }

  stand(seconds: number, others: FollowAsk['others'] = []): void {
    for (let t = 0; t < seconds; t += this.dt) this.frame({ x: 0, z: 0, run: false }, { others });
  }

  done(): void {
    for (const door of this.#doors)
      for (let index = 0; index < door.leaves; index += 1) dropLeaf(`${door.id}:${String(index)}`);
  }
}

/** Out of the picture, or behind something but for a third of him. */
export const lost = ({ hidden, seen }: Frame): boolean => hidden || seen < 0.34;

/** The longest one thing lasts without a break, in seconds, and where that was. */
export function longest(
  frames: readonly Frame[],
  which: (frame: Frame) => boolean,
  dt = 1 / 60,
): { s: number; where: string } {
  let most = 0;
  let where = '';
  let run = 0;
  for (const frame of frames) {
    run = which(frame) ? run + 1 : 0;
    if (run > most) {
      most = run;
      where = `${frame.x.toFixed(1)}, ${frame.z.toFixed(1)}`;
    }
  }
  return { s: most * dt, where };
}

/** A spot to stand near the middle of each room. */
export function middles(place: InteriorDef): { id: string; x: number; z: number }[] {
  const obstacles = buildObstacles(place);
  return place.rooms.flatMap((room) => {
    const cx = (room.x[0] + room.x[1]) / 2;
    const cz = (room.z[0] + room.z[1]) / 2;
    for (let r = 0; r < 9; r += 0.25)
      for (let a = 0; a < 360; a += 30) {
        const x = cx + Math.sin(a * DEG) * r;
        const z = cz + Math.cos(a * DEG) * r;
        if (x < room.x[0] || x > room.x[1] || z < room.z[0] || z > room.z[1]) continue;
        if (isWalkable(x, z, 0.36, obstacles)) return [{ id: room.id, x, z }];
      }
    return [];
  });
}
