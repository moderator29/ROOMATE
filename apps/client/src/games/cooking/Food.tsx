/**
 * The food, from the board to the plate: what he bought coming to the knife,
 * what has been cut off it, the same pieces in the pan as they brown, what
 * went over the side, and the smoke off anything left too long.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type Texture,
} from 'three';
import { COOKING, COOK_CUTS, COOK_CUTS_SPARE, type CookCut, type CutForm } from '@roomate/content';
import { fedPast, type CookPiece } from '@roomate/sim';
import { cutMaterial, cutPicture, type Heat } from './cutLook.ts';
import { crownShape, cutShape, farFaceUp, isTwoBits, thickOf } from './cutShapes.ts';
import { smokeTexture } from './kitchenTextures.ts';
import { KITCHEN, panPlace } from './look.ts';
import { panTip, type CookFrame, type FrameRef } from './frame.ts';

const PUFFS = 24;

const at = new Vector3();
const from = new Vector3();
const size = new Vector3();
const turn = new Quaternion();
const lie = new Euler();
const matrix = new Matrix4();

/** Where on the board a stretch of the load is, by how much of it has been fed. */
function onBoard(
  out: Vector3,
  now: CookFrame,
  thick: number,
  past: number,
  middle: number,
  gap: number,
): Vector3 {
  const { knife, board, slice } = KITCHEN;
  return out.set(
    knife.x + (past - middle) * slice + gap,
    now.top + board.thick + 0.006 + thick,
    knife.z,
  );
}

/** A place on the plate for the nth piece: round and round from the middle, a second layer on the first. */
function onPlate(out: Vector3, top: number, index: number, count: number): Vector3 {
  const { plate } = KITCHEN;
  const lower = Math.ceil(count * 0.68);
  const up = index >= lower;
  const n = up ? index - lower : index;
  const far =
    plate.radius *
    (up ? 0.3 : 0.62) *
    Math.sqrt((n + 0.4) / Math.max(1, up ? count - lower : lower));
  const round = n * 2.39996;
  return out.set(
    plate.x + Math.cos(round) * far,
    top + 0.034 + (up ? 0.036 : 0),
    plate.z + Math.sin(round) * far * 0.94,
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

/** Puts one piece where it is this frame. */
function placePiece(
  now: CookFrame,
  bit: Bit,
  form: CutForm,
  piece: CookPiece,
  index: number,
): void {
  const { pan, food, slice } = KITCHEN;
  const { state, top } = now;
  const load = state.board[piece.load];
  const length = load?.length ?? 6;
  const lump = piece.size > 1.5 || isTwoBits(form, bit.front, bit.back, length);
  const spin = index * 2.1 + piece.x * 0.02;
  const thick = thickOf(form);
  const tip = soft(piece.age / COOKING.pan.tipInTicks);
  /* Whatever it was on the board, in the pan it takes the room the rules give it. */
  const fit = state.heated ? 1 + (food / thick - 1) * tip : 1;
  size.setScalar(fit);
  const lies = lump ? thick * fit : (piece.size * slice * fit) / 2;
  const floor = top + pan.sits + 0.008 + lies;
  const there = panPlace(piece.x, piece.y);
  onBoard(from, now, thick, length, (bit.front + bit.back) / 2, 0.012);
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
  if (tip < 1) lie.set(tip * Math.PI * 2, spin * tip, lump ? 0 : (tip * Math.PI) / 2, 'YXZ');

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
    const go = soft((now.sincePlated - 0.35 - index * 0.025) / 0.5);
    /* Up with the pan first, then out of it. */
    const lifted = panTip(now);
    from.copy(at);
    from.x += lifted.x;
    from.y += lifted.y + (there.x - pan.x) * Math.sin(lifted.turn);
    from.z += lifted.z;
    if (!state.heated) from.copy(at);
    onPlate(at, top, index, state.pieces.length);
    at.y += lies - 0.012;
    at.lerpVectors(from, at, go);
    at.y += Math.sin(Math.PI * go) * 0.16;
  }
  turn.setFromEuler(lie);
}

export function Food({ frame }: { readonly frame: FrameRef }): React.JSX.Element {
  const food = useMemo(() => new BoardFood(), []);
  const puffs = useMemo(() => {
    const material = new MeshBasicMaterial({
      map: smokeTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
      color: '#77737a',
    });
    const mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, PUFFS);
    mesh.frustumCulled = false;
    mesh.count = 0;
    return mesh;
  }, []);
  useEffect(
    () => () => {
      food.dispose();
      puffs.geometry.dispose();
      puffs.dispose();
    },
    [food, puffs],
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
      turn.identity();
      onBoard(at, now, thick, past, (lastCut + load.length) / 2, 0);
      put(food.bit(now, `${String(state.load)}:rest`, state.load, lastCut, load.length));
      const crown = food.crown(now, state.load);
      if (crown !== null) {
        crown.visible = true;
        crown.position.copy(onBoard(from, now, thick, past, load.length, 0));
      }
      let front = 0;
      state.cut.forEach((one, i) => {
        /* Each slice falls over a little once it is free. */
        const fresh = i === state.cut.length - 1 ? soft(now.sinceCut / 0.16) : 1;
        onBoard(at, now, thick, past, front + one / 2, 0.012 * fresh);
        turn.setFromEuler(lie.set(0, 0, -0.18 * fresh));
        put(food.bit(now, `${String(state.load)}:${String(i)}`, state.load, front, front + one));
        front += one;
      });
    }

    smoking.current.length = 0;
    let [within, nth, loadOf] = [0, 0, -1];
    state.pieces.forEach((piece, i) => {
      if (piece.load !== loadOf) [within, nth, loadOf] = [0, 0, piece.load];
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
      placePiece(now, bit, food.form(now, piece.load), piece, i);
      put(bit);
      within += piece.size;
      nth += 1;
      if (!piece.over && piece.done > 1.12 && (piece.sat > 40 || piece.done > COOKING.done.burnt)) {
        smoking.current.push(at.x, at.y, at.z);
      }
    });

    /* The smoke is off the very pieces that are catching: it is the warning. */
    const sources = smoking.current.length / 3;
    puffs.count = sources === 0 ? 0 : Math.min(PUFFS, 4 + sources * 3);
    for (let i = 0; i < puffs.count; i += 1) {
      const s = (i % sources) * 3;
      const k = (clock.elapsedTime * 0.55 + i * 0.37) % 1;
      const wide = (0.07 + k * 0.26) * (k > 0.7 ? (1 - k) / 0.3 : 1);
      at.set(
        (smoking.current[s] ?? 0) + Math.sin(k * 6 + i) * 0.02,
        (smoking.current[s + 1] ?? 0) + 0.02 + k * 0.62,
        smoking.current[s + 2] ?? 0,
      );
      puffs.setMatrixAt(i, matrix.compose(at, camera.quaternion, size.setScalar(wide)));
    }
    puffs.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <primitive object={food.group} />
      <primitive object={puffs} />
    </>
  );
}
