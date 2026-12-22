/**
 * The food, from the board to the plate: what he bought coming to the knife,
 * what has been cut off it, the same pieces in the pan as they brown, what
 * went over the side, and the smoke off anything left too long.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Euler, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Texture } from 'three';
import { COOKING, COOK_CUTS, COOK_CUTS_SPARE, type CookCut, type CutForm } from '@roomate/content';
import { cookedPlate, fedPast, type CookPiece } from '@roomate/sim';
import { cutMaterial, cutPicture, type Heat } from './cutLook.ts';
import { crownShape, cutShape, farFaceUp, isTwoBits, thickOf } from './cutShapes.ts';
import { Wisps } from './Wisps.ts';
import { KITCHEN, boardPlace, panPlace } from './look.ts';
import { panTip, platePlace, type CookFrame, type FrameRef } from './frame.ts';

const at = new Vector3();
const from = new Vector3();
const size = new Vector3();
const turn = new Quaternion();
const fromTurn = new Quaternion();
const tumble = new Quaternion();
const TUMBLES = new Vector3(1, 0, 0);
const lie = new Euler();

const UP = new Vector3(0, 1, 0);
const { ahead } = KITCHEN.knife;
/** How many slices can stand out past the knife before his belly turns them aside, and how far round, radians, for each after. */
const CLEARS = 1.2;
const TURNS = 0.26;

/**
 * Where a stretch of the load is, by how much of it has been fed, into `out`
 * and `turned`. It comes straight down the board; what stands out past the
 * knife and is not cut meets his belly and swings the lot round to his left.
 */
function onBoard(
  out: Vector3,
  turned: Quaternion,
  now: CookFrame,
  thick: number,
  past: number,
  middle: number,
  lastCut: number,
): Vector3 {
  const { knife, board, slice } = KITCHEN;
  const way = ahead + Math.max(0, past - lastCut - CLEARS) * TURNS;
  const far = (past - middle) * slice;
  turned.setFromAxisAngle(UP, Math.PI / 2 - way);
  return out.set(
    knife.x + Math.sin(way) * far,
    now.top + board.thick + 0.006 + thick,
    now.knifeZ - Math.cos(way) * far,
  );
}

/** What has been cut of one load, laid beside the board's load in short stacks: how high each is so far. */
type Stacks = number[];

/** Lays the next piece on its stack, into `out` and `turned`. */
function onHeap(
  out: Vector3,
  turned: Quaternion,
  now: CookFrame,
  bit: Bit,
  thick: number,
  lump: boolean,
  nth: number,
  stacks: Stacks,
): void {
  const { board, heap, slice } = KITCHEN;
  const column = nth % heap.columns;
  const tall = lump ? thick * 2 : (bit.back - bit.front) * slice;
  const under = stacks[column] ?? 0;
  stacks[column] = under + tall;
  const row = Math.floor(nth / heap.columns);
  const at = boardPlace(
    now.knifeZ,
    heap.along + column * heap.each + (row % 2) * 0.012,
    heap.across - (row % 2) * 0.01,
  );
  out.set(at.x, now.top + board.thick + 0.006 + under + tall / 2, at.z);
  const spin = Math.PI / 2 - ahead + nth * 0.5;
  turned.setFromEuler(lie.set(0, spin, lump ? 0 : Math.PI / 2 + bit.round * Math.PI, 'YXZ'));
}

/** A place on the plate for the nth piece: round and round from the middle, a second layer on the first. */
function onPlate(out: Vector3, now: CookFrame, index: number, count: number): Vector3 {
  const { plate } = KITCHEN;
  const there = platePlace(now);
  const lower = Math.ceil(count * 0.68);
  const up = index >= lower;
  const n = up ? index - lower : index;
  const far =
    plate.radius *
    (up ? 0.3 : 0.62) *
    Math.sqrt((n + 0.4) / Math.max(1, up ? count - lower : lower));
  const round = n * 2.39996;
  return out.set(
    there.x + Math.cos(round) * far,
    there.y + 0.034 + (up ? 0.036 : 0),
    there.z + Math.sin(round) * far * 0.94,
  );
}

function soft(k: number): number {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
}

/** One bit of food that is drawn: a slice, or what is left of a load. */
interface Bit {
  readonly mesh: Mesh;
  readonly material: MeshStandardMaterial;
  readonly heat: Heat;
  /** The end nearest the knife when it was cut, in slices along its load. */
  readonly front: number;
  readonly back: number;
  /** How brown each end is; the one towards the camera when it is first laid down is `above`. */
  below: number;
  above: number;
  was: number;
  sat: number;
  /** Which way up it is asked to be, in half turns, and how far round it has come. */
  over: number;
  round: number;
  /** Seconds since it was cut free. */
  free: number;
}

const SPARE = COOK_CUTS[COOK_CUTS_SPARE.veg];

function cutOf(itemId: string | undefined): CookCut {
  const own = itemId === undefined ? undefined : COOK_CUTS[itemId];
  if (own !== undefined) return own;
  if (SPARE === undefined) throw new Error('the spare vegetable has no cut');
  return SPARE;
}

/** All the bits of one run, made as they are cut and thrown away together. */
class BoardFood {
  readonly group = new Group();
  readonly #bits = new Map<string, Bit>();
  readonly #pictures = new Map<string, Texture>();
  readonly #crowns = new Map<number, Mesh | null>();
  readonly #green = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  #run: CookFrame['run'] | null = null;

  /** A new run starts with an empty board. */
  begin(run: CookFrame['run']): void {
    if (this.#run === run) return;
    this.#run = run;
    this.#clear();
  }

  hide(): void {
    for (const child of this.group.children) child.visible = false;
  }

  form(now: CookFrame, load: number): CutForm {
    return cutOf(now.state.board[load]?.itemId).form;
  }

  /** The stretch of a load from `front` to `back`, kept under `key` until it changes. */
  bit(now: CookFrame, key: string, load: number, front: number, back: number): Bit {
    const known = this.#bits.get(key);
    if (known !== undefined && known.front === front && known.back === back) return known;
    if (known !== undefined) this.#drop(key, known);
    const on = now.state.board[load];
    const look = cutOf(on?.itemId);
    const name = on?.itemId ?? '';
    const picture = this.#pictures.get(name) ?? cutPicture(look);
    this.#pictures.set(name, picture);
    const { material, heat } = cutMaterial(picture);
    const mesh = new Mesh(cutShape(look.form, front, back, on?.length ?? back), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    const up = farFaceUp(look.form, front, back, on?.length ?? back) ? 1 : 0;
    const made: Bit = {
      mesh,
      material,
      heat,
      front,
      back,
      below: 0,
      above: 0,
      was: 0,
      sat: 0,
      over: up,
      round: up,
      free: 0,
    };
    this.#bits.set(key, made);
    return made;
  }

  /** The leaves or the stalk still on the far end of the load at the knife. */
  crown(now: CookFrame, load: number): Mesh | null {
    const known = this.#crowns.get(load);
    if (known !== undefined) return known;
    const itemId = now.state.board[load]?.itemId ?? '';
    const shape = crownShape(itemId, cutOf(itemId).form);
    const mesh = shape === null ? null : new Mesh(shape, this.#green);
    if (mesh !== null) {
      mesh.castShadow = true;
      this.group.add(mesh);
    }
    this.#crowns.set(load, mesh);
    return mesh;
  }

  #drop(key: string, bit: Bit): void {
    this.group.remove(bit.mesh);
    bit.mesh.geometry.dispose();
    bit.material.dispose();
    this.#bits.delete(key);
  }

  #clear(): void {
    for (const [key, bit] of this.#bits) this.#drop(key, bit);
    for (const mesh of this.#crowns.values()) {
      if (mesh === null) continue;
      this.group.remove(mesh);
      mesh.geometry.dispose();
    }
    this.#crowns.clear();
  }

  dispose(): void {
    this.#clear();
    for (const picture of this.#pictures.values()) picture.dispose();
    this.#green.dispose();
  }
}

/** Seconds a slice takes from the knife to its stack. */
const SWEPT = 0.3;

/** Ticks sitting still before the spoon can be said to have turned it over. */
const SETTLED = 24;

/**
 * Shares out what a piece has just browned. Stirred, it goes to both ends;
 * stuck, it all goes to the one against the iron. The two always average
 * what the rules say it is, so the count at the end is true.
 */
function brown(bit: Bit, piece: CookPiece): void {
  const more = piece.done - bit.was;
  bit.was = piece.done;
  if (piece.sat === 0 && bit.sat > SETTLED) bit.over += 1;
  bit.sat = piece.sat;
  const stuck = Math.min(1, piece.sat / SETTLED);
  const down = more * (1 + stuck);
  const up = more * (1 - stuck);
  if (bit.over % 2 === 0) {
    bit.below += down;
    bit.above += up;
  } else {
    bit.above += down;
    bit.below += up;
  }
}

/** Whether it has to lie as it was: too long to stand on its cut, or in two bits. */
function lumpy(form: CutForm, bit: Bit, length: number): boolean {
  return bit.back - bit.front > 1.5 || isTwoBits(form, bit.front, bit.back, length);
}

/** Puts one piece where it is this frame, from where it lay on the board: `from`, turned `fromTurn`. */
function placePiece(
  now: CookFrame,
  bit: Bit,
  thick: number,
  lump: boolean,
  piece: CookPiece,
  index: number,
): void {
  const { pan, food, slice } = KITCHEN;
  const { state, top } = now;
  const spin = index * 2.1 + piece.x * 0.02;
  const tip = soft(piece.age / COOKING.pan.tipInTicks);
  /* Whatever it was on the board, in the pan it takes the room the rules give it. */
  const fit = state.heated ? 1 + (food / thick - 1) * tip : 1;
  size.setScalar(fit);
  const lies = lump ? thick * fit : (piece.size * slice * fit) / 2;
  const floor = top + pan.sits + 0.008 + lies;
  const there = panPlace(piece.x, piece.y);
  /* A little hop while the spoon has it, and a bigger one going over. */
  const speed = Math.hypot(piece.vx, piece.vy);
  const rolling = Math.sin(Math.min(1, Math.abs(bit.over - bit.round)) * Math.PI);
  at.set(there.x, floor + Math.min(0.018, speed * 0.004) + rolling * 0.03, there.z);
  if (!state.heated) at.copy(from);
  else if (tip < 1) {
    at.lerpVectors(from, at, tip);
    at.y += Math.sin(Math.PI * tip) * (0.1 + (index % 3) * 0.025);
  }
  const over = bit.round * Math.PI;
  lie.set(lump ? over : 0, spin, lump ? 0 : Math.PI / 2 + over, 'YXZ');

  if (piece.over) {
    /* Over the lip, a bounce on the worktop, and there it stays as evidence. */
    const t = now.over.get(index) ?? 9;
    const out = Math.hypot(piece.x, piece.y) || 1;
    const far = pan.radius * (1.02 + 0.32 * soft(t / 0.5) + 0.12 * soft((t - 0.5) / 0.4));
    const lift =
      t < 0.5
        ? Math.sin((Math.PI * (t + 0.18)) / 0.68) * 0.16
        : Math.abs(Math.sin(((t - 0.5) / 0.4) * Math.PI)) * 0.04 * (t < 0.9 ? 1 : 0);
    at.set(pan.x + (piece.x / out) * far, top + 0.018 + lies + lift, pan.z + (piece.y / out) * far);
    lie.x += Math.min(t, 0.9) * 9;
  } else if (state.phase === 'plate') {
    const go = soft((now.sincePlated - 0.6 - index * 0.025) / 0.5);
    /* Up with the pan first, then out of it. */
    const lifted = panTip(now);
    from.copy(at);
    from.x += lifted.x;
    from.y += lifted.y + (there.x - pan.x) * Math.sin(lifted.turn);
    from.z += lifted.z;
    if (!state.heated) from.copy(at);
    onPlate(at, now, index, state.pieces.length);
    at.y += lies - 0.012;
    at.lerpVectors(from, at, go);
    at.y += Math.sin(Math.PI * go) * 0.16;
  }
  turn.setFromEuler(lie);
  if (tip < 1 && state.heated) {
    /* Over once in the air on its way in. */
    turn.slerpQuaternions(fromTurn, turn, tip);
    turn.multiply(tumble.setFromAxisAngle(TUMBLES, tip * Math.PI * 2));
  }
}

/** Whether what is on the plate is burnt enough to go on smoking. */
function poor(now: CookFrame): boolean {
  const { grade, fault } = cookedPlate(now.state);
  return grade !== 'good' && fault === 'burnt';
}

export function Food({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const food = useMemo(() => new BoardFood(), []);
  const smoke = useMemo(() => new Wisps(), []);
  useEffect(
    () => () => {
      food.dispose();
      smoke.dispose();
    },
    [food, smoke],
  );
  const smoking = useRef<number[]>([]);

  useFrame(({ camera, clock }, delta) => {
    const now = frame.current;
    const { state } = now;
    const { burnt } = COOKING.done;
    food.begin(now.run);
    food.hide();
    const put = (bit: Bit): void => {
      bit.mesh.visible = true;
      bit.mesh.position.copy(at);
      bit.mesh.quaternion.copy(turn);
      bit.mesh.scale.copy(size);
    };

    const load = state.board[state.load];
    if (load !== undefined) {
      const past = Math.min(load.length, fedPast(state));
      const thick = thickOf(food.form(now, state.load));
      const { lastCut } = state;
      size.setScalar(1);
      onBoard(at, turn, now, thick, past, (lastCut + load.length) / 2, lastCut);
      put(food.bit(now, `${String(state.load)}:rest`, state.load, lastCut, load.length));
      const crown = food.crown(now, state.load);
      if (crown !== null) {
        crown.visible = true;
        crown.position.copy(
          onBoard(from, crown.quaternion, now, thick, past, load.length, lastCut),
        );
      }
      const stacks: Stacks = [];
      const form = food.form(now, state.load);
      let front = 0;
      state.cut.forEach((one, i) => {
        const key = `${String(state.load)}:${String(i)}`;
        const bit = food.bit(now, key, state.load, front, front + one);
        onHeap(at, turn, now, bit, thick, lumpy(form, bit, load.length), i, stacks);
        /* It falls off the knife and is swept aside onto the stack. */
        bit.free += delta;
        const go = soft(bit.free / SWEPT);
        if (go < 1) {
          onBoard(from, fromTurn, now, thick, past, front + one / 2, front);
          at.lerpVectors(from, at, go);
          at.y += Math.sin(Math.PI * go) * 0.05;
          turn.slerpQuaternions(fromTurn, turn, go);
        }
        put(bit);
        front += one;
      });
    }

    smoking.current.length = 0;
    let [within, nth, loadOf] = [0, 0, -1];
    let stacks: Stacks = [];
    state.pieces.forEach((piece, i) => {
      if (piece.load !== loadOf) {
        [within, nth, loadOf] = [0, 0, piece.load];
        stacks = [];
      }
      const key = `${String(piece.load)}:${String(nth)}`;
      const bit = food.bit(now, key, piece.load, within, within + piece.size);
      brown(bit, piece);
      if (state.phase === 'plate') {
        /* What is charcoal shows it. Anything else is laid with its better side up. */
        const up = bit.over % 2 === 0 ? bit.above : bit.below;
        const down = bit.over % 2 === 0 ? bit.below : bit.above;
        const wrong =
          piece.done >= burnt ? up < down : Math.abs(up - 1) > Math.abs(down - 1) + 0.05;
        if (wrong && now.sincePlated < 0.3) bit.over += 1;
      }
      bit.round = Math.min(bit.over, Math.max(bit.over - 1, bit.round) + delta * 5);
      /* An end is black only on a piece the count will call charcoal. */
      const most = piece.done >= burnt ? COOKING.done.smoke : burnt * 0.92;
      bit.heat.below = Math.min(bit.below, most);
      bit.heat.above = Math.min(bit.above, most);
      bit.heat.oil = state.heated ? soft(piece.age / 90) : 0;
      const form = food.form(now, piece.load);
      const thick = thickOf(form);
      const length = state.board[piece.load]?.length ?? within + piece.size;
      const lump = lumpy(form, bit, length);
      /* The last of a load is what was left at the knife. The rest waited beside it. */
      if (state.pieces[i + 1]?.load !== piece.load && state.heated) {
        onBoard(from, fromTurn, now, thick, length, (bit.front + bit.back) / 2, bit.front);
      } else onHeap(from, fromTurn, now, bit, thick, lump, nth, stacks);
      placePiece(now, bit, thick, lump, piece, i);
      put(bit);
      within += piece.size;
      nth += 1;
      if (!piece.over && piece.done > 1.12 && (piece.sat > 40 || piece.done > COOKING.done.burnt)) {
        smoking.current.push(at.x, at.y, at.z);
      }
    });

    /* The smoke is off the very pieces that are catching: it is the warning. A good dinner has none. */
    const plated = state.phase === 'plate';
    const left = !plated ? 1 : poor(now) ? 1 - soft((now.sincePlated - 2.2) / 2.5) : 0;
    smoke.draw(smoking.current, left, clock.elapsedTime, camera.position);
  });

  return (
    <>
      <primitive object={food.group} />
      <primitive object={smoke.mesh} />
    </>
  );
}
