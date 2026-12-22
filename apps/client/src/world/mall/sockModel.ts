/**
 * One big knitted sock, hung by its cuff at the origin, and where each of
 * the forty-six in `SOCK_MOBILE` hangs. The knit's body is white so an
 * instance's colour dyes it; the cuff, heel and toe are vertex colours that
 * stay pale under any dye.
 */

import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { SOCK_MOBILE } from '@roomate/content';

const ROUND = 12;
const LONG = 22;

/** How thick the sock is along its length, 0 the cuff to 1 the toe. */
function girth(t: number): number {
  if (t < 0.1) return 0.17;
  if (t < 0.55) return 0.15 + 0.012 * Math.sin((t - 0.1) * 9);
  if (t < 0.72) return 0.165;
  /* The toe closes in a round, not a point. */
  const k = (t - 0.72) / 0.28;
  return 0.15 * Math.sqrt(Math.max(0, 1 - k ** 3.2)) + 0.002;
}

export function sockGeometry(): BufferGeometry {
  const path = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0, -0.3, 0),
    new Vector3(0.0, -0.62, 0),
    new Vector3(0.06, -0.86, 0),
    new Vector3(0.28, -0.98, 0),
    new Vector3(0.62, -1, 0),
  ]);
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const side = new Vector3(0, 0, 1);
  const across = new Vector3();
  for (let i = 0; i <= LONG; i += 1) {
    const t = i / LONG;
    const at = path.getPointAt(t);
    const along = path.getTangentAt(t);
    across.crossVectors(along, side).normalize();
    const g = girth(t);
    /* Pale cuff, one pale band, pale heel and toe: a sock from across an atrium. */
    const pale = t < 0.11 || t > 0.86 || (t > 0.2 && t < 0.26) || (t > 0.32 && t < 0.38);
    const shade = pale ? 1.9 : 1;
    for (let k = 0; k <= ROUND; k += 1) {
      const a = (k / ROUND) * Math.PI * 2;
      const u = Math.cos(a) * g;
      const v = Math.sin(a) * g * 0.62;
      position.push(at.x + across.x * u, at.y + across.y * u, at.z + v);
      const heel = t > 0.58 && t < 0.74 && Math.cos(a) < -0.35 ? 1.9 : shade;
      colour.push(heel, heel, heel);
    }
  }
  const row = ROUND + 1;
  for (let i = 0; i < LONG; i += 1)
    for (let k = 0; k < ROUND; k += 1) {
      const a = i * row + k;
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export interface HungSock {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The way the toe points, radians. */
  readonly turn: number;
  readonly scale: number;
  readonly colour: string;
}

/** Every sock's place round the sculpture's own middle, low to high up a widening spiral. */
export function hungSocks(): readonly HungSock[] {
  const m = SOCK_MOBILE;
  return Array.from({ length: m.count }, (_, i) => {
    const t = i / (m.count - 1);
    const a = t * m.turns * Math.PI * 2;
    const r = m.radiusLow + (m.radiusHigh - m.radiusLow) * t;
    const jitter = Math.sin(i * 12.9898) * 0.5;
    return {
      x: Math.cos(a) * r,
      y: m.low + (m.high - m.low) * t + jitter * 0.5 + m.sock,
      z: Math.sin(a) * r,
      turn: -a + Math.PI / 2 + jitter,
      scale: m.sock * (0.85 + 0.3 * Math.abs(jitter)),
      colour: m.colours[(i * 7) % m.colours.length] ?? '#ffffff',
    };
  });
}
