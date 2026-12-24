/**
 * A sitter's tail, curled round to his open side.
 *
 * It was moved there: folded small and set down beside his hip, and the skin
 * between him and it was drawn out into a torn web on the seat (23 December).
 * Here it stays on him and bends. A tail is taken as a tube along its own
 * line: its root is where it always is, and from there it goes round a
 * corner to his side, pressed flat between his back and what is behind it.
 * The root does not move and the turn is spread along nearly all of it, so no
 * part of the skin is stretched for the rest.
 *
 * The same sum twice: for the shader, and for a body posed on the processor.
 */

import { Vector3, type BufferGeometry } from 'three';
import { FUR_LIFE } from '@roomate/content';

/** One model's tail and the corner it goes round, in the mesh's own space and units. */
export interface TailBend {
  /** Where it leaves him, off the hinge it swings on. */
  readonly root: Vector3;
  /** The way it goes from its root, and, square to that, the way it turns. */
  readonly along: Vector3;
  readonly turn: Vector3;
  /** How far round, radians. */
  readonly angle: number;
  /** Its length and its thickness, shares of its own. */
  readonly long: number;
  readonly thin: number;
  /** The corner's radius. */
  readonly radius: number;
  /** Root to tip, once bent. */
  readonly reach: number;
  /** The furthest it stands out behind its root, and over it. */
  readonly press: number;
  readonly rise: number;
  /** It climbs on to the seat between these shares of its length. */
  readonly climbs: readonly [number, number];
}

/** No bend at all: a body with no tail. */
export const NO_BEND: TailBend = {
  root: new Vector3(),
  along: new Vector3(0, 0, -1),
  turn: new Vector3(1, 0, 0),
  angle: 0,
  long: 1,
  thin: 1,
  radius: 1,
  reach: 1,
  press: 1,
  rise: 1,
  climbs: [0, 1],
};

/** A vertex is all tail over this mark. */
const ALL_TAIL = 0.95;
/** And none of it under this; between the two is the rim, where it leaves him. */
const NO_TAIL = 0.02;

const middle = (points: readonly Vector3[]): Vector3 =>
  points.reduce((sum, at) => sum.add(at), new Vector3()).divideScalar(points.length);

/** The way it ends up going, and how far behind his back it may stand, a share of his height. */
export interface TailAim {
  readonly aim: readonly [number, number, number];
  readonly press: number;
  readonly turnOver?: number;
  readonly longest?: number;
  readonly longer?: number;
  readonly thick?: number;
  readonly climb?: readonly [number, number];
}

/** Reads a model's tail. `held` is how much of each vertex is tail, `pivot` its root, `height` the whole of him. */
export function bendOf(
  geometry: BufferGeometry,
  held: (vertex: number) => number,
  pivot: Vector3,
  height: number,
  way: TailAim = FUR_LIFE.sat,
): TailBend {
  const { aim, press, turnOver, longest, longer, thick, rise, rootOut, climb } = {
    ...FUR_LIFE.sat,
    ...way,
  };
  const position = geometry.getAttribute('position');
  const tail: Vector3[] = [];
  const rim: Vector3[] = [];
  for (let i = 0; i < position.count; i += 1) {
    const share = held(i);
    if (share < NO_TAIL) continue;
    const at = new Vector3().fromBufferAttribute(position, i).sub(pivot);
    (share > ALL_TAIL ? tail : rim).push(at);
  }
  if (tail.length === 0 || rim.length === 0) return NO_BEND;
  const root = middle(rim);
  const along = middle(tail).sub(root);
  if (along.lengthSq() === 0) return NO_BEND;
  along.normalize();
  /* One that grows up his back must clear it before it turns. */
  root.addScaledVector(along, Math.max(0, along.y) * rootOut * height);
  for (const at of tail) at.sub(root);
  let reach = 0;
  let wide = 0;
  for (const at of tail) {
    const s = at.dot(along);
    reach = Math.max(reach, s);
    wide += at.lengthSq() - s * s;
  }
  wide = Math.sqrt(wide / tail.length);
  /* Round to the side it leans to already: across his back it would tear. */
  const to = new Vector3(...aim).normalize();
  if (along.x < 0) to.x = -to.x;
  const angle = Math.acos(Math.min(1, Math.max(-1, along.dot(to))));
  const turn = to.addScaledVector(along, -along.dot(to));
  if (turn.lengthSq() < 1e-6) return NO_BEND;
  const long = Math.min(longer, (longest * height) / Math.max(reach, 1e-6));
  return {
    root,
    along,
    turn: turn.normalize(),
    angle,
    long,
    thin: Math.min(1, (thick * height) / Math.max(wide, 1e-6)),
    radius: (reach * long * turnOver) / angle,
    reach: reach * long,
    press: press * height,
    rise: rise * height,
    climbs: climb,
  };
}

/** As far as it likes near the root, and never as far as `most`. */
const pressed = (out: number, most: number): number =>
  out > 0 ? most * (1 - Math.exp(-out / most)) : out;

const across = new Vector3();
const line = new Vector3();

/**
 * How far it climbs on its way round, in the mesh's own space, to lie on the
 * seat beside him: his root is under the top of the cushion, and leaning back
 * he tips it further in. `behind` is how far the hinge is behind his hip bone
 * and `lean` how far back he leans, radians. With an armrest beside him (`straight`)
 * it goes straight up.
 */
export function climbOf(
  { root, turn, angle }: TailBend,
  behind: number,
  height: number,
  lean: number,
  straight = false,
  into = new Vector3(),
): Vector3 {
  if (angle === 0) return into.set(0, 0, 0);
  const { seatUnder, liesOver } = FUR_LIFE.sat;
  const { wider, further } = straight ? { wider: 0, further: 0 } : FUR_LIFE.sat;
  const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
  const rootOver = root.y * cos + (root.z + behind) * sin;
  const need = Math.max(0, (liesOver - seatUnder) * height - rootOver);
  return into
    .set(Math.sign(turn.x) * wider, cos + further * sin, sin - further * cos)
    .multiplyScalar(need);
}

/** Takes `at`, off the tail's hinge, round the corner, and up by `climb`. */
export function bendPoint(at: Vector3, how: TailBend, climb?: Vector3): Vector3 {
  const { root, along, turn, angle, long, thin, radius, reach, press, rise, climbs } = how;
  const s = at.dot(along) - root.dot(along);
  if (s <= 0) return at;
  across.copy(at).sub(root).addScaledVector(along, -s);
  const l = s * long;
  const a = Math.min(l / radius, angle);
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const t = Math.min(1, s / (FUR_LIFE.sat.thinBy * radius));
  const by = 1 + (thin - 1) * t * t * (3 - 2 * t);
  const n = across.dot(turn);
  const on = Math.max(0, l - radius * angle);
  line
    .set(0, 0, 0)
    .addScaledVector(along, radius * sin + cos * on - n * by * sin)
    .addScaledVector(turn, radius * (1 - cos) + sin * on + n * by * (cos - 1));
  at.copy(across).multiplyScalar(by).add(line);
  at.y = pressed(at.y, rise);
  at.z = -pressed(-at.z, press);
  if (climb !== undefined) {
    const [from, by] = climbs;
    const up = Math.min(1, Math.max(0, (l / reach - from) / (by - from)));
    at.addScaledVector(climb, up * up * (3 - 2 * up));
  }
  return at.add(root);
}

export const BEND_UNIFORMS = /* glsl */ `
uniform vec3 roomateTailRoot;
uniform vec3 roomateTailAlong;
uniform vec3 roomateTailTurn;
/* How far round, its length, its thickness, the corner's radius. */
uniform vec4 roomateTailBend;
/* How far out behind its root it stands, how far over it, and its length. */
uniform vec3 roomateTailPress;
/* Up on to the seat beside him: \`climbOf\`. */
uniform vec3 roomateTailClimb;
/* Between these shares of its length. */
uniform vec2 roomateTailClimbs;

float pressedTail(float at, float most, float by) {
  return at > 0.0 ? mix(at, most * (1.0 - exp(-at / most)), by) : at;
}

/** \`bendPoint\` in \`tailBend.ts\`; \`by\` is how far sat down he is. */
vec3 bentTail(vec3 at, float by) {
  float s = dot(at - roomateTailRoot, roomateTailAlong);
  if (s <= 0.0) return at;
  vec3 across = at - roomateTailRoot - s * roomateTailAlong;
  float radius = roomateTailBend.w;
  float angle = roomateTailBend.x * by;
  float l = s * mix(1.0, roomateTailBend.y, by);
  float a = min(l / radius, angle);
  float thin = mix(1.0, roomateTailBend.z, by * smoothstep(0.0, ${FUR_LIFE.sat.thinBy.toFixed(2)} * radius, s));
  float n = dot(across, roomateTailTurn) * thin;
  float on = max(0.0, l - radius * angle);
  vec3 to = across * thin
    + roomateTailAlong * (radius * sin(a) + cos(a) * on - n * sin(a))
    + roomateTailTurn * (radius * (1.0 - cos(a)) + sin(a) * on + n * (cos(a) - 1.0));
  to.y = pressedTail(to.y, roomateTailPress.y, by);
  to.z = -pressedTail(-to.z, roomateTailPress.x, by);
  to += roomateTailClimb * by * smoothstep(roomateTailClimbs.x, roomateTailClimbs.y, l / roomateTailPress.z);
  return roomateTailRoot + to;
}
`;
