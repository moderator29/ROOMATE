/**
 * Which furniture models we ship have a panel missing.
 *
 *   pnpm exec tsx tools/props/missing-panels.ts [name ...]
 *
 * Some models came with one of the two triangles of a flat side gone: the
 * kitchen sink, the bedroom wardrobe. From most sides nothing shows it, and
 * then the camera clears what stood in front and a player sees through the
 * piece. A flat outside panel is judged by area: looked at square on, the
 * outermost surface on that side should fill its own outline. A lone right
 * triangle fills half of it.
 */

import { existsSync, readdirSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const GALLERY = 'apps/client/public/assets/gallery';
/** A triangle is a panel's half when it is this much of the side it lies on. */
const BIG = 0.2;
/** Square to an axis within this. */
const SQUARE = 0.985;

type P = readonly [number, number, number];

await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

async function trianglesOf(file: string): Promise<readonly (readonly [P, P, P])[]> {
  const doc = await io.read(file);
  const out: [P, P, P][] = [];
  for (const node of doc.getRoot().listNodes()) {
    const m = node.getWorldMatrix();
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const position = primitive.getAttribute('POSITION');
      if (position === null) continue;
      const index = primitive.getIndices();
      const count = index?.getCount() ?? position.getCount();
      const at = (i: number): P => {
        const [x = 0, y = 0, z = 0] = position.getElement(index?.getScalar(i) ?? i, []);
        return [
          m[0] * x + m[4] * y + m[8] * z + m[12],
          m[1] * x + m[5] * y + m[9] * z + m[13],
          m[2] * x + m[6] * y + m[10] * z + m[14],
        ];
      };
      for (let i = 0; i < count; i += 3) out.push([at(i), at(i + 1), at(i + 2)]);
    }
  }
  return out;
}

/** The sides, as "+x", with a big right triangle on the outside whose other half nothing covers. */
function halfPanels(triangles: readonly (readonly [P, P, P])[]): string[] {
  const all = triangles.flat();
  const low = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k] ?? 0)));
  const high = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k] ?? 0)));
  const size = low.map((v, k) => (high[k] ?? 0) - v);
  const found: string[] = [];
  for (const axis of [0, 1, 2] as const) {
    const [u, v] = ([0, 1, 2] as const).filter((k) => k !== axis) as [0 | 1 | 2, 0 | 1 | 2];
    const face = (size[u] ?? 0) * (size[v] ?? 0);
    const flat = triangles.flatMap((t) => {
      const [a, b, c] = t;
      const e = [0, 1, 2].map((k) => (b[k] ?? 0) - (a[k] ?? 0));
      const f = [0, 1, 2].map((k) => (c[k] ?? 0) - (a[k] ?? 0));
      const n = [
        (e[1] ?? 0) * (f[2] ?? 0) - (e[2] ?? 0) * (f[1] ?? 0),
        (e[2] ?? 0) * (f[0] ?? 0) - (e[0] ?? 0) * (f[2] ?? 0),
        (e[0] ?? 0) * (f[1] ?? 0) - (e[1] ?? 0) * (f[0] ?? 0),
      ];
      const area = Math.hypot(...n) / 2;
      if (area === 0 || Math.abs((n[axis] ?? 0) / (2 * area)) < SQUARE) return [];
      return [{ t, area, at: (a[axis] ?? 0) * 1 }];
    });
    for (const { t, area, at } of flat) {
      if (area < face * BIG) continue;
      const near = 0.06 * (size[axis] ?? 1);
      const side =
        at > (high[axis] ?? 0) - 3 * near ? '+' : at < (low[axis] ?? 0) + 3 * near ? '-' : '';
      if (side === '') continue;
      /* The corner across the longest edge from the triangle: is anything drawn just inside it? */
      const p2 = t.map((p) => [p[u], p[v]] as const);
      /* The squarest: on a long thin half, a sharp corner is nearly square too. */
      const cosines = p2.map((q, i) => {
        const [r, s] = p2.filter((_, j) => j !== i);
        if (r === undefined || s === undefined) return 1;
        const dot = (r[0] - q[0]) * (s[0] - q[0]) + (r[1] - q[1]) * (s[1] - q[1]);
        return Math.abs(
          dot / (Math.hypot(r[0] - q[0], r[1] - q[1]) * Math.hypot(s[0] - q[0], s[1] - q[1])),
        );
      });
      const least = Math.min(...cosines);
      if (least > 0.12) continue;
      const square = cosines.indexOf(least);
      const corner = p2[square];
      const [r, s] = p2.filter((_, j) => j !== square);
      if (corner === undefined || r === undefined || s === undefined) continue;
      const mid = [(r[0] + s[0]) / 2, (r[1] + s[1]) / 2] as const;
      const gaps = [0.3, 0.5].map(
        (k) => [mid[0] + (mid[0] - corner[0]) * k, mid[1] + (mid[1] - corner[1]) * k] as const,
      );
      const covered = gaps.some(([x, y]) =>
        flat.some(({ t: o, at: depth }) => {
          if (Math.abs(depth - at) > near) return false;
          const [a, b, c] = o.map((q) => [q[u], q[v]] as const);
          if (a === undefined || b === undefined || c === undefined) return false;
          const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
          const k = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
          const l = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
          return k >= -0.01 && l >= -0.01 && k + l <= 1.01;
        }),
      );
      if (!covered)
        found.push(
          `${side}${'xyz'[axis] ?? ''} (${((area / face) * 100).toFixed(0)}% of that side)`,
        );
    }
  }
  return [...new Set(found)];
}

const asked = process.argv.slice(2);
const names = asked.length > 0 ? asked : readdirSync(GALLERY);
let bad = 0;
for (const name of names) {
  const file = `${GALLERY}/${name}/${name}.glb`;
  if (!existsSync(file)) continue;
  const missing = halfPanels(await trianglesOf(file));
  if (missing.length === 0) continue;
  bad += 1;
  console.log(`${name}: ${missing.join(', ')}`);
}
console.log(`${String(names.length)} models looked at, ${String(bad)} with a panel missing`);
