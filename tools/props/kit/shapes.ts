/**
 * Shapes the close-up props need beyond slabs and lathes: a rounded outline
 * pushed up into a prism (a phone, a clock, an intercom), a two-sided sheet
 * bent by a function (cloth over a bar, open pages, a crisp), and a bend
 * applied to a part after it is built.
 */

import { recomputeNormals, type Part, type Vec3 } from '../mesh.ts';

/** A rounded rectangle outline in the xz plane, its corners in turn round the outline. */
export function roundedRect(
  width: number,
  depth: number,
  radius: number,
  steps = 4,
): [number, number][] {
  const r = Math.min(radius, width / 2, depth / 2);
  // Corner centres in turn round the outline, each with the angle its arc starts at (in half-turns).
  const corners: [number, number, number][] = [
    [width / 2 - r, depth / 2 - r, 0],
    [-width / 2 + r, depth / 2 - r, 0.5],
    [-width / 2 + r, -depth / 2 + r, 1],
    [width / 2 - r, -depth / 2 + r, 1.5],
  ];
  const out: [number, number][] = [];
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= steps; i += 1) {
      const a = (start + (i / steps) * 0.5) * Math.PI;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  return out;
}

/**
 * A convex outline in the xz plane pushed up from y = 0 to `height`, with a
 * small chamfer at the top and bottom edges so the light catches them.
 */
export function prism(
  outline: readonly (readonly [number, number])[],
  height: number,
  material: string,
  chamfer = 0.001,
): Part {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const n = outline.length;
  let cx = 0;
  let cz = 0;
  for (const [x, z] of outline) {
    cx += x / n;
    cz += z / n;
  }
  const inset = (x: number, z: number): [number, number] => {
    const dx = x - cx;
    const dz = z - cz;
    const length = Math.hypot(dx, dz) || 1;
    return [x - (dx / length) * chamfer, z - (dz / length) * chamfer];
  };
  // Rings: bottom inset, bottom, top, top inset; smooth normals round the sides.
  const rings: { y: number; inner: boolean; ny: number }[] = [
    { y: 0, inner: true, ny: -0.7 },
    { y: chamfer, inner: false, ny: 0 },
    { y: height - chamfer, inner: false, ny: 0 },
    { y: height, inner: true, ny: 0.7 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < n; i += 1) {
      const [x, z] = outline[i] ?? [0, 0];
      const [px, pz] = ring.inner ? inset(x, z) : [x, z];
      const dx = x - cx;
      const dz = z - cz;
      const length = Math.hypot(dx, dz) || 1;
      const side = Math.sqrt(1 - ring.ny * ring.ny);
      position.push(px, ring.y, pz);
      normal.push((dx / length) * side, ring.ny, (dz / length) * side);
    }
  }
  for (let r = 0; r < 3; r += 1) {
    for (let i = 0; i < n; i += 1) {
      const a = r * n + i;
      const b = r * n + ((i + 1) % n);
      index.push(a, a + n, b, b, a + n, b + n);
    }
  }
  // Caps, as fans round their own centre vertex.
  for (const [ring, ny] of [
    [0, -1],
    [3, 1],
  ] as const) {
    const centre = position.length / 3;
    position.push(cx, ring === 0 ? 0 : height, cz);
    normal.push(0, ny, 0);
    const capFirst = position.length / 3;
    for (let i = 0; i < n; i += 1) {
      position.push(
        position[(ring * n + i) * 3] ?? 0,
        ring === 0 ? 0 : height,
        position[(ring * n + i) * 3 + 2] ?? 0,
      );
      normal.push(0, ny, 0);
    }
    for (let i = 0; i < n; i += 1) {
      const a = capFirst + i;
      const b = capFirst + ((i + 1) % n);
      if (ny > 0) index.push(centre, b, a);
      else index.push(centre, a, b);
    }
  }
  return orient({ position, normal, index, material });
}

/** Flips any triangle whose winding disagrees with its vertex normals. */
function orient(part: Part): Part {
  const { position: p, normal: nn, index } = part;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] ?? 0, index[t + 1] ?? 0, index[t + 2] ?? 0];
    const e1 = [0, 1, 2].map((k) => (p[b * 3 + k] ?? 0) - (p[a * 3 + k] ?? 0));
    const e2 = [0, 1, 2].map((k) => (p[c * 3 + k] ?? 0) - (p[a * 3 + k] ?? 0));
    const cross = [
      (e1[1] ?? 0) * (e2[2] ?? 0) - (e1[2] ?? 0) * (e2[1] ?? 0),
      (e1[2] ?? 0) * (e2[0] ?? 0) - (e1[0] ?? 0) * (e2[2] ?? 0),
      (e1[0] ?? 0) * (e2[1] ?? 0) - (e1[1] ?? 0) * (e2[0] ?? 0),
    ];
    const sum = [0, 1, 2].map(
      (k) => (nn[a * 3 + k] ?? 0) + (nn[b * 3 + k] ?? 0) + (nn[c * 3 + k] ?? 0),
    );
    if (
      (cross[0] ?? 0) * (sum[0] ?? 0) +
        (cross[1] ?? 0) * (sum[1] ?? 0) +
        (cross[2] ?? 0) * (sum[2] ?? 0) <
      0
    ) {
      index[t + 1] = c;
      index[t + 2] = b;
    }
  }
  return part;
}

/**
 * A two-sided sheet of cloth, paper or a crisp: `surface(u, v)` gives the
 * point for u, v in 0..1, and the back is the same sheet set `thickness`
 * behind it, so it reads from both sides. UVs run with u and v, scaled to
 * metres by `size`, so a fabric's weave keeps its real scale.
 */
export function sheet(
  surface: (u: number, v: number) => Vec3,
  nu: number,
  nv: number,
  thickness: number,
  material: string,
  size: readonly [number, number] = [1, 1],
): Part {
  const front: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i <= nu; i += 1) {
      front.push(...surface(i / nu, j / nv));
      uv.push((i / nu) * size[0], (j / nv) * size[1]);
    }
  }
  const row = nu + 1;
  const index: number[] = [];
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const a = j * row + i;
      index.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }
  const top: Part = {
    position: front,
    normal: new Array<number>(front.length).fill(0),
    index,
    material,
  };
  recomputeNormals(top);
  const count = front.length / 3;
  const position = [...front];
  const normal = [...top.normal];
  for (let k = 0; k < count; k += 1) {
    for (let c = 0; c < 3; c += 1)
      position.push((front[k * 3 + c] ?? 0) - (top.normal[k * 3 + c] ?? 0) * thickness);
    for (let c = 0; c < 3; c += 1) normal.push(-(top.normal[k * 3 + c] ?? 0));
  }
  const all = [...index];
  for (let t = 0; t < index.length; t += 3)
    all.push((index[t] ?? 0) + count, (index[t + 2] ?? 0) + count, (index[t + 1] ?? 0) + count);
  return { position, normal, index: all, material, uv: [...uv, ...uv] };
}

/** Moves every vertex of a built part by `shift(x, y, z)` and smooths the normals again. */
export function bend(part: Part, shift: (x: number, y: number, z: number) => Vec3): Part {
  const p = part.position;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = shift(p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0);
    p[i] = x;
    p[i + 1] = y;
    p[i + 2] = z;
  }
  recomputeNormals(part);
  return part;
}
