/**
 * The prop kit's modelling primitives: soft-edged slabs, turned profiles and
 * swept sections, written straight into flat arrays.
 *
 * Every primitive here has softened edges, because the founder ruled out the
 * blocky look (15 December): a slab's edges are rounded with a real radius,
 * a turned piece carries its bevels in its profile, and a swept tube follows
 * filleted corners. There is no sharp box in the kit.
 *
 * Units are metres, y up, the front faces +z.
 */

export type Vec3 = readonly [number, number, number];

/** One piece of a prop: triangles, smooth normals, and the material it wears. */
export interface Part {
  readonly position: number[];
  readonly normal: number[];
  readonly index: number[];
  /** A material key (see `materials.ts`): `p:<swatch>`, `s:<surface>:<tint>`, `glass`, `label:<atlas>:<cell>`. */
  readonly material: string;
  /** Hand-made UVs: 0..1 for labels and screens, metres for textured surfaces; otherwise the builder projects them. */
  readonly uv?: number[];
  /** Which axis the texture grain follows when projected: wood runs along a board. */
  readonly grain?: 'x' | 'y' | 'z';
}

const normalise = (x: number, y: number, z: number): [number, number, number] => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

/**
 * Samples along one axis of a rounded slab: two flat ends and `k` steps of
 * arc into each edge band. Spaced by tan so the pushed-out normals step in
 * even angles (0 to 45 degrees on each face).
 */
function axisSamples(half: number, radius: number, k: number): number[] {
  const inner = half - radius;
  const band: number[] = [];
  for (let j = 0; j <= k; j += 1) band.push(inner + radius * Math.tan(((j / k) * Math.PI) / 4));
  const negative = band.map((v) => -v).reverse();
  return radius <= 0 ? [-half, half] : [...negative, ...band];
}

/**
 * A box with sharp edges and one normal per face (24 vertices, 12
 * triangles): what a slab of radius 0 is. Shared vertices would have no
 * edge band to push their normals out from, and would render black.
 */
function hardBox(half: Vec3, material: string, grain?: Part['grain']): Part {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (let axis = 0; axis < 3; axis += 1) {
    for (const sign of [-1, 1]) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      const base = position.length / 3;
      for (const [su, sv] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const p = [0, 0, 0];
        p[axis] = sign * (half[axis] ?? 0);
        p[u] = su * (half[u] ?? 0);
        p[v] = sv * (half[v] ?? 0);
        position.push(...p);
        const n = [0, 0, 0];
        n[axis] = sign;
        normal.push(...n);
      }
      if (sign > 0) index.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else index.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  }
  return grain === undefined
    ? { position, normal, index, material }
    : { position, normal, index, material, grain };
}

/**
 * A slab with every edge and corner rounded to `radius`: the kit's cabinet,
 * shelf, door and panel. `k` arc steps per 45 degrees (1 = a two-step soft
 * chamfer for small parts, 2 or 3 for edges the camera sees close).
 */
export function slab(
  size: Vec3,
  radius: number,
  material: string,
  k = 2,
  grain?: Part['grain'],
): Part {
  const half = [size[0] / 2, size[1] / 2, size[2] / 2] as const;
  const r = Math.max(0, Math.min(radius, half[0], half[1], half[2]));
  if (r === 0) return hardBox(half, material, grain);
  const inner = [half[0] - r, half[1] - r, half[2] - r] as const;
  const samples = [
    axisSamples(half[0], r, k),
    axisSamples(half[1], r, k),
    axisSamples(half[2], r, k),
  ];
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  // Each face: the fixed axis, and the two axes the grid runs along (right-handed, facing out).
  const faces: [number, 1 | -1, number, number][] = [
    [0, 1, 2, 1],
    [0, -1, 1, 2],
    [1, 1, 0, 2],
    [1, -1, 2, 0],
    [2, 1, 1, 0],
    [2, -1, 0, 1],
  ];
  for (const [axis, sign, ua, va] of faces) {
    const us = samples[ua] ?? [];
    const vs = samples[va] ?? [];
    const base = position.length / 3;
    for (const v of vs) {
      for (const u of us) {
        const p = [0, 0, 0];
        p[axis] = sign * (half[axis as 0 | 1 | 2] ?? 0);
        p[ua] = u;
        p[va] = v;
        const q = p.map((c, i) =>
          Math.max(-(inner[i as 0 | 1 | 2] ?? 0), Math.min(inner[i as 0 | 1 | 2] ?? 0, c)),
        );
        const [nx, ny, nz] = normalise(
          (p[0] ?? 0) - (q[0] ?? 0),
          (p[1] ?? 0) - (q[1] ?? 0),
          (p[2] ?? 0) - (q[2] ?? 0),
        );
        position.push((q[0] ?? 0) + nx * r, (q[1] ?? 0) + ny * r, (q[2] ?? 0) + nz * r);
        normal.push(nx, ny, nz);
      }
    }
    const row = us.length;
    for (let j = 0; j < vs.length - 1; j += 1) {
      for (let i = 0; i < row - 1; i += 1) {
        const a = base + j * row + i;
        index.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
      }
    }
  }
  return fixWinding({ position, normal, index, material, ...(grain ? { grain } : {}) });
}

/** Flips any triangle whose winding disagrees with its normals, so every face is front-facing. */
function fixWinding(part: Part): Part {
  const { position: p, normal: n, index } = part;
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] ?? 0;
    const b = index[t + 1] ?? 0;
    const c = index[t + 2] ?? 0;
    const e1 = [
      (p[b * 3] ?? 0) - (p[a * 3] ?? 0),
      (p[b * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0),
      (p[b * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0),
    ];
    const e2 = [
      (p[c * 3] ?? 0) - (p[a * 3] ?? 0),
      (p[c * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0),
      (p[c * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0),
    ];
    const cx = (e1[1] ?? 0) * (e2[2] ?? 0) - (e1[2] ?? 0) * (e2[1] ?? 0);
    const cy = (e1[2] ?? 0) * (e2[0] ?? 0) - (e1[0] ?? 0) * (e2[2] ?? 0);
    const cz = (e1[0] ?? 0) * (e2[1] ?? 0) - (e1[1] ?? 0) * (e2[0] ?? 0);
    const sx = (n[a * 3] ?? 0) + (n[b * 3] ?? 0) + (n[c * 3] ?? 0);
    const sy = (n[a * 3 + 1] ?? 0) + (n[b * 3 + 1] ?? 0) + (n[c * 3 + 1] ?? 0);
    const sz = (n[a * 3 + 2] ?? 0) + (n[b * 3 + 2] ?? 0) + (n[c * 3 + 2] ?? 0);
    if (cx * sx + cy * sy + cz * sz < 0) {
      index[t + 1] = c;
      index[t + 2] = b;
    }
  }
  return part;
}

/**
 * A turned piece: the profile [radius, y] pairs revolved round the y axis.
 * Bevels live in the profile, so a lid or a bollard cap is rounded by adding
 * points. Normals come from the profile's own slope, smoothed per point
 * unless `sharp` lists point indices that keep a crease.
 */
export function lathe(
  profile: readonly (readonly [number, number])[],
  segments: number,
  material: string,
  options: { sharp?: readonly number[]; arc?: number; grain?: Part['grain'] } = {},
): Part {
  const arc = options.arc ?? Math.PI * 2;
  const creases = new Set(options.sharp ?? []);
  // Duplicate crease points so each side keeps its own normal.
  const rings: { r: number; y: number; nr: number; ny: number }[] = [];
  const slope = (i: number, j: number): [number, number] => {
    const a = profile[i] ?? [0, 0];
    const b = profile[j] ?? [0, 0];
    const dr = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = Math.hypot(dr, dy) || 1;
    return [dy / length, -dr / length];
  };
  for (let i = 0; i < profile.length; i += 1) {
    const point = profile[i] ?? [0, 0];
    const before = i > 0 ? slope(i - 1, i) : null;
    const after = i < profile.length - 1 ? slope(i, i + 1) : null;
    if (creases.has(i) && before && after) {
      rings.push({ r: point[0], y: point[1], nr: before[0], ny: before[1] });
      rings.push({ r: point[0], y: point[1], nr: after[0], ny: after[1] });
      continue;
    }
    const nr = (before?.[0] ?? 0) + (after?.[0] ?? 0);
    const ny = (before?.[1] ?? 0) + (after?.[1] ?? 0);
    const length = Math.hypot(nr, ny) || 1;
    rings.push({ r: point[0], y: point[1], nr: nr / length, ny: ny / length });
  }
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (let s = 0; s <= segments; s += 1) {
    const theta = (s / segments) * arc;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    for (const ring of rings) {
      position.push(ring.r * sin, ring.y, ring.r * cos);
      normal.push(ring.nr * sin, ring.ny, ring.nr * cos);
    }
  }
  const count = rings.length;
  for (let s = 0; s < segments; s += 1) {
    for (let i = 0; i < count - 1; i += 1) {
      const a = s * count + i;
      const b = (s + 1) * count + i;
      // Skip the zero-length strip between a crease's two copies.
      const ra = rings[i];
      const rb = rings[i + 1];
      if (ra && rb && ra.r === rb.r && ra.y === rb.y) continue;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  return fixWinding({
    position,
    normal,
    index,
    material,
    ...(options.grain ? { grain: options.grain } : {}),
  });
}

/** A round section [radius] or any closed 2D section, swept along a path. */
export function sweep(
  path: readonly Vec3[],
  section: number | readonly (readonly [number, number])[],
  material: string,
  sides = 10,
  caps = true,
): Part {
  const ring: (readonly [number, number])[] =
    typeof section === 'number'
      ? Array.from({ length: sides }, (_, i) => {
          const a = (i / sides) * Math.PI * 2;
          return [Math.cos(a) * section, Math.sin(a) * section] as const;
        })
      : [...section];
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const count = ring.length;
  // Section normals in the section's own plane (outward from its centre).
  const sectionNormals = ring.map(([x, y], i) => {
    const prev = ring[(i - 1 + count) % count] ?? [0, 0];
    const next = ring[(i + 1) % count] ?? [0, 0];
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const length = Math.hypot(tx, ty) || 1;
    const out: [number, number] = [ty / length, -tx / length];
    return out[0] * x + out[1] * y < 0 ? ([-out[0], -out[1]] as const) : out;
  });
  // A rotation-minimising frame along the path.
  let up: [number, number, number] = [0, 1, 0];
  const frames: {
    o: Vec3;
    t: [number, number, number];
    u: [number, number, number];
    v: [number, number, number];
  }[] = [];
  for (let i = 0; i < path.length; i += 1) {
    const a = path[Math.max(0, i - 1)] ?? [0, 0, 0];
    const b = path[Math.min(path.length - 1, i + 1)] ?? [0, 0, 0];
    const t = normalise(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (i === 0 && Math.abs(t[1]) > 0.9) up = [1, 0, 0];
    // u = up projected off t
    const d = up[0] * t[0] + up[1] * t[1] + up[2] * t[2];
    const u = normalise(up[0] - d * t[0], up[1] - d * t[1], up[2] - d * t[2]);
    const v: [number, number, number] = [
      t[1] * u[2] - t[2] * u[1],
      t[2] * u[0] - t[0] * u[2],
      t[0] * u[1] - t[1] * u[0],
    ];
    up = u;
    frames.push({ o: path[i] ?? [0, 0, 0], t, u, v });
  }
  for (const frame of frames) {
    for (let j = 0; j < count; j += 1) {
      const [x, y] = ring[j] ?? [0, 0];
      const [nx, ny] = sectionNormals[j] ?? [0, 0];
      position.push(
        frame.o[0] + frame.u[0] * x + frame.v[0] * y,
        frame.o[1] + frame.u[1] * x + frame.v[1] * y,
        frame.o[2] + frame.u[2] * x + frame.v[2] * y,
      );
      const n = normalise(
        frame.u[0] * nx + frame.v[0] * ny,
        frame.u[1] * nx + frame.v[1] * ny,
        frame.u[2] * nx + frame.v[2] * ny,
      );
      normal.push(...n);
    }
  }
  for (let i = 0; i < frames.length - 1; i += 1) {
    for (let j = 0; j < count; j += 1) {
      const a = i * count + j;
      const b = i * count + ((j + 1) % count);
      index.push(a, b, b + count, a, b + count, a + count);
    }
  }
  if (caps) {
    for (const [end, sign] of [
      [0, -1],
      [frames.length - 1, 1],
    ] as const) {
      const frame = frames[end];
      if (!frame) continue;
      const centre = position.length / 3;
      position.push(...frame.o);
      normal.push(frame.t[0] * sign, frame.t[1] * sign, frame.t[2] * sign);
      const start = position.length / 3;
      for (let j = 0; j < count; j += 1) {
        const k = end * count + j;
        position.push(position[k * 3] ?? 0, position[k * 3 + 1] ?? 0, position[k * 3 + 2] ?? 0);
        normal.push(frame.t[0] * sign, frame.t[1] * sign, frame.t[2] * sign);
      }
      for (let j = 0; j < count; j += 1) index.push(centre, start + j, start + ((j + 1) % count));
    }
  }
  return fixWinding({ position, normal, index, material });
}

/** A path through corner points with each corner filleted to `radius`: bent tube, not mitred pipe. */
export function filleted(points: readonly Vec3[], radius: number, steps = 4): Vec3[] {
  if (points.length < 3) return [...points];
  const out: Vec3[] = [points[0] ?? [0, 0, 0]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const p = points[i] ?? [0, 0, 0];
    const a = points[i - 1] ?? p;
    const b = points[i + 1] ?? p;
    const da = normalise(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
    const db = normalise(b[0] - p[0], b[1] - p[1], b[2] - p[2]);
    const la = Math.hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]);
    const r = Math.min(radius, la / 2, lb / 2);
    const s: Vec3 = [p[0] + da[0] * r, p[1] + da[1] * r, p[2] + da[2] * r];
    const e: Vec3 = [p[0] + db[0] * r, p[1] + db[1] * r, p[2] + db[2] * r];
    for (let j = 0; j <= steps; j += 1) {
      const t = j / steps;
      // Quadratic Bezier through the corner: smooth and tangent at both ends.
      const w0 = (1 - t) * (1 - t);
      const w1 = 2 * (1 - t) * t;
      const w2 = t * t;
      out.push([
        w0 * s[0] + w1 * p[0] + w2 * e[0],
        w0 * s[1] + w1 * p[1] + w2 * e[1],
        w0 * s[2] + w1 * p[2] + w2 * e[2],
      ]);
    }
  }
  out.push(points[points.length - 1] ?? [0, 0, 0]);
  return out;
}

/** A flat rectangle facing +z (or up with `facing: 'y'`), with its own 0..1 UVs. */
export function panel(
  width: number,
  height: number,
  material: string,
  uvRect: readonly [number, number, number, number] = [0, 0, 1, 1],
  facing: 'z' | 'y' = 'z',
): Part {
  const w = width / 2;
  const h = height / 2;
  const [u0, v0, u1, v1] = uvRect;
  const position =
    facing === 'z'
      ? [-w, -h, 0, w, -h, 0, w, h, 0, -w, h, 0]
      : [-w, 0, h, w, 0, h, w, 0, -h, -w, 0, -h];
  const n = facing === 'z' ? [0, 0, 1] : [0, 1, 0];
  return {
    position,
    normal: [...n, ...n, ...n, ...n],
    index: [0, 1, 2, 0, 2, 3],
    uv: [u0, v1, u1, v1, u1, v0, u0, v0],
    material,
  };
}

/** A soft cushion: a rounded slab whose top and front faces swell like a filled cover. */
export function cushion(size: Vec3, radius: number, swell: number, material: string, k = 3): Part {
  const part = slab(size, radius, material, k);
  const [w, h, d] = size;
  const p = part.position;
  for (let i = 0; i < p.length; i += 3) {
    const x = (p[i] ?? 0) / (w / 2);
    const y = (p[i + 1] ?? 0) / (h / 2);
    const z = (p[i + 2] ?? 0) / (d / 2);
    const fx = 1 - x * x;
    const fz = 1 - z * z;
    const fy = 1 - y * y;
    p[i + 1] = (p[i + 1] ?? 0) + Math.sign(y) * swell * fx * fz * h;
    p[i + 2] = (p[i + 2] ?? 0) + Math.sign(z) * swell * 0.5 * fx * fy * d;
  }
  recomputeNormals(part);
  return part;
}

/** Area-weighted smooth normals, for parts whose positions were bent after building. */
export function recomputeNormals(part: Part): void {
  const { position: p, index, normal: n } = part;
  n.fill(0);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] ?? 0;
    const b = index[t + 1] ?? 0;
    const c = index[t + 2] ?? 0;
    const e1 = [
      (p[b * 3] ?? 0) - (p[a * 3] ?? 0),
      (p[b * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0),
      (p[b * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0),
    ];
    const e2 = [
      (p[c * 3] ?? 0) - (p[a * 3] ?? 0),
      (p[c * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0),
      (p[c * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0),
    ];
    const cx = (e1[1] ?? 0) * (e2[2] ?? 0) - (e1[2] ?? 0) * (e2[1] ?? 0);
    const cy = (e1[2] ?? 0) * (e2[0] ?? 0) - (e1[0] ?? 0) * (e2[2] ?? 0);
    const cz = (e1[0] ?? 0) * (e2[1] ?? 0) - (e1[1] ?? 0) * (e2[0] ?? 0);
    for (const v of [a, b, c]) {
      n[v * 3] = (n[v * 3] ?? 0) + cx;
      n[v * 3 + 1] = (n[v * 3 + 1] ?? 0) + cy;
      n[v * 3 + 2] = (n[v * 3 + 2] ?? 0) + cz;
    }
  }
  // Weld normals of coincident vertices (slab faces are separate grids).
  const key = (i: number): string =>
    `${Math.round((p[i * 3] ?? 0) * 1e4)},${Math.round((p[i * 3 + 1] ?? 0) * 1e4)},${Math.round((p[i * 3 + 2] ?? 0) * 1e4)}`;
  const sums = new Map<string, [number, number, number]>();
  for (let i = 0; i < p.length / 3; i += 1) {
    const s = sums.get(key(i)) ?? [0, 0, 0];
    s[0] += n[i * 3] ?? 0;
    s[1] += n[i * 3 + 1] ?? 0;
    s[2] += n[i * 3 + 2] ?? 0;
    sums.set(key(i), s);
  }
  for (let i = 0; i < p.length / 3; i += 1) {
    const s = sums.get(key(i)) ?? [0, 1, 0];
    const [x, y, z] = normalise(s[0], s[1], s[2]);
    n[i * 3] = x;
    n[i * 3 + 1] = y;
    n[i * 3 + 2] = z;
  }
}

/** Moves, turns (degrees, applied x then y then z) and scales a part in place; returns it. */
export function place(part: Part, at: Vec3, turn: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): Part {
  const [ax, ay, az] = turn.map((d) => (d * Math.PI) / 180) as [number, number, number];
  const rotate = (x: number, y: number, z: number): [number, number, number] => {
    let [px, py, pz] = [x, y, z];
    [py, pz] = [py * Math.cos(ax) - pz * Math.sin(ax), py * Math.sin(ax) + pz * Math.cos(ax)];
    [px, pz] = [px * Math.cos(ay) + pz * Math.sin(ay), -px * Math.sin(ay) + pz * Math.cos(ay)];
    [px, py] = [px * Math.cos(az) - py * Math.sin(az), px * Math.sin(az) + py * Math.cos(az)];
    return [px, py, pz];
  };
  const { position: p, normal: n } = part;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = rotate(
      (p[i] ?? 0) * scale[0],
      (p[i + 1] ?? 0) * scale[1],
      (p[i + 2] ?? 0) * scale[2],
    );
    p[i] = x + at[0];
    p[i + 1] = y + at[1];
    p[i + 2] = z + at[2];
    const [nx, ny, nz] = rotate(
      (n[i] ?? 0) / scale[0],
      (n[i + 1] ?? 0) / scale[1],
      (n[i + 2] ?? 0) / scale[2],
    );
    const [ux, uy, uz] = normalise(nx, ny, nz);
    n[i] = ux;
    n[i + 1] = uy;
    n[i + 2] = uz;
  }
  if (scale[0] * scale[1] * scale[2] < 0) {
    for (let t = 0; t < part.index.length; t += 3) {
      const b = part.index[t + 1] ?? 0;
      part.index[t + 1] = part.index[t + 2] ?? 0;
      part.index[t + 2] = b;
    }
  }
  return part;
}

/** A turned leg tapering from `top` to `foot` radius, with a softened foot. */
export function taperedLeg(
  height: number,
  top: number,
  foot: number,
  material: string,
  sides = 10,
): Part {
  return lathe(
    [
      [0, 0],
      [foot * 0.8, 0],
      [foot, 0.006],
      [top, height - 0.004],
      [top * 0.85, height],
      [0, height],
    ],
    sides,
    material,
    { grain: 'y' },
  );
}

/** A cylinder with rounded rims: radius, height, rim radius. */
export function puck(
  radius: number,
  height: number,
  rim: number,
  material: string,
  sides = 24,
): Part {
  const r = Math.min(rim, radius, height / 2);
  const profile: [number, number][] = [[0, 0]];
  for (let j = 0; j <= 3; j += 1) {
    const a = -Math.PI / 2 + (j / 3) * (Math.PI / 2);
    profile.push([radius - r + Math.cos(a) * r, r + Math.sin(a) * r]);
  }
  for (let j = 0; j <= 3; j += 1) {
    const a = (j / 3) * (Math.PI / 2);
    profile.push([radius - r + Math.cos(a) * r, height - r + Math.sin(a) * r]);
  }
  profile.push([0, height]);
  return lathe(profile, sides, material);
}

/** Appends the parts of several helpers into one list (a readability helper for prop recipes). */
export const parts = (...list: (Part | readonly Part[])[]): Part[] => list.flat();

/** A flat disc facing +z with planar UVs over its square (for a clock face or a printed lid). */
export function disc(radius: number, material: string, segments = 32): Part {
  const position = [0, 0, 0];
  const normal = [0, 0, 1];
  const uv = [0.5, 0.5];
  const index: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    position.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    normal.push(0, 0, 1);
    uv.push(0.5 + Math.cos(a) * 0.5, 0.5 - Math.sin(a) * 0.5);
    if (i > 0) index.push(0, i, i + 1);
  }
  return fixWinding({ position, normal, index, material, uv });
}
