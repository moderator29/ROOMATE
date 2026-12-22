/**
 * A small software picture of a mesh, for looking at a cut without a browser
 * (and so without the shared render lock). Orthographic, z-buffered, lit by
 * one lamp, coloured from the model's own map. Good enough to see which
 * triangles a cut took; the proof pictures come from the real game stage.
 */

import sharp from 'sharp';
import { texel, type Picture } from './skin.ts';

export interface PreviewMesh {
  readonly position: Float32Array;
  readonly uv: Float32Array;
  readonly index: Uint32Array;
  readonly picture: Picture;
  /** One entry a triangle: 0 draws it as a flat tint instead of its texture. */
  readonly kept?: Uint8Array | undefined;
}

const TINT: readonly [number, number, number] = [255, 0, 200];

/**
 * Draw each figure from each of the given headings (degrees about Y), one
 * figure a row. A figure is one mesh, or several drawn together: a body and
 * what it wears.
 */
export async function preview(
  figures: readonly (PreviewMesh | readonly PreviewMesh[])[],
  headings: readonly number[],
  out: string,
  cell = 300,
  /** Look closer: the height (and how far forward) the picture turns about, and how many times nearer. */
  look: { readonly y: number; readonly times: number; readonly z?: number } = { y: 0, times: 1 },
): Promise<void> {
  const cellH = cell;
  const width = cell * headings.length;
  const height = cellH * figures.length;
  const rgb = new Uint8Array(width * height * 3).fill(120);
  const depth = new Float32Array(width * height).fill(-Infinity);
  /* The cast's bind pose is a T two units tall about the origin; frame that. */
  const scale = (cell / 2.1) * look.times;
  const drawn = figures.flatMap((figure, row) =>
    (Array.isArray(figure) ? (figure as readonly PreviewMesh[]) : [figure as PreviewMesh]).map(
      (mesh) => ({ mesh, row }),
    ),
  );
  drawn.forEach(({ mesh, row }) => {
    headings.forEach((heading, h) => {
      const ox = (h + 0.5) * cell;
      const oy = (row + 0.5) * cellH;
      const cos = Math.cos((heading * Math.PI) / 180);
      const sin = Math.sin((heading * Math.PI) / 180);
      const px = new Float32Array(mesh.position.length);
      for (let i = 0; i < mesh.position.length; i += 3) {
        const x = mesh.position[i] ?? 0;
        const y = mesh.position[i + 1] ?? 0;
        const z = (mesh.position[i + 2] ?? 0) - (look.z ?? 0);
        px[i] = ox + (x * cos + z * sin) * scale;
        px[i + 1] = oy - (y - look.y) * scale;
        px[i + 2] = (-x * sin + z * cos) * scale;
      }
      for (let t = 0; t < mesh.index.length; t += 3) {
        const a = mesh.index[t] ?? 0;
        const b = mesh.index[t + 1] ?? 0;
        const c = mesh.index[t + 2] ?? 0;
        const ax = px[a * 3] ?? 0;
        const ay = px[a * 3 + 1] ?? 0;
        const az = px[a * 3 + 2] ?? 0;
        const bx = px[b * 3] ?? 0;
        const by = px[b * 3 + 1] ?? 0;
        const bz = px[b * 3 + 2] ?? 0;
        const cx = px[c * 3] ?? 0;
        const cy = px[c * 3 + 1] ?? 0;
        const cz = px[c * 3 + 2] ?? 0;
        const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (area >= 0) continue;
        const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const nz = area;
        const lamp = (-nz * 0.8 + ny * 0.45 - nx * 0.3) / (Math.hypot(nx, ny, nz) || 1);
        const light = 0.5 + 0.5 * Math.max(0, lamp);
        const keep = mesh.kept === undefined || mesh.kept[t / 3] === 1;
        /* Each view keeps to its own cell, however close it looks. */
        const x0 = Math.max(h * cell, Math.floor(Math.min(ax, bx, cx)));
        const x1 = Math.min((h + 1) * cell - 1, Math.ceil(Math.max(ax, bx, cx)));
        const y0 = Math.max(row * cellH, Math.floor(Math.min(ay, by, cy)));
        const y1 = Math.min((row + 1) * cellH - 1, Math.ceil(Math.max(ay, by, cy)));
        for (let y = y0; y <= y1; y += 1) {
          for (let x = x0; x <= x1; x += 1) {
            const w0 = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area;
            const w1 = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area;
            const w2 = 1 - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const z = w0 * az + w1 * bz + w2 * cz;
            const at = y * width + x;
            if (z <= (depth[at] ?? 0)) continue;
            depth[at] = z;
            const colour = keep
              ? texel(
                  mesh.picture,
                  w0 * (mesh.uv[a * 2] ?? 0) +
                    w1 * (mesh.uv[b * 2] ?? 0) +
                    w2 * (mesh.uv[c * 2] ?? 0),
                  w0 * (mesh.uv[a * 2 + 1] ?? 0) +
                    w1 * (mesh.uv[b * 2 + 1] ?? 0) +
                    w2 * (mesh.uv[c * 2 + 1] ?? 0),
                )
              : TINT;
            rgb[at * 3] = colour[0] * light;
            rgb[at * 3 + 1] = colour[1] * light;
            rgb[at * 3 + 2] = colour[2] * light;
          }
        }
      }
    });
  });
  await sharp(rgb, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 85 })
    .toFile(out);
}
