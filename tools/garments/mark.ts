/**
 * Marks what a cast model wears as part of its one mesh (shoes, glasses), so
 * the game can stop drawing it: the triangle lists in
 * `packages/content/src/meshParts.ts`.
 *
 *   pnpm tsx tools/garments/mark.ts [--preview <folder>]
 *
 * Every raccoon in `MARK_SPECS` (`markSpecs.ts`) is marked and the data file is
 * written whole. `--preview` draws each part twice without a browser: marked
 * in pink, and with the marked triangles left out, which shows what is
 * underneath (on these one-surface models, usually nothing).
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { preview } from './lib/preview.ts';
import { leadJoint, loosePieces, segment, type LiftPart, type Rgb } from './lib/segment.ts';
import { readBody, texel, type Body } from './lib/skin.ts';
import { MARK_SPECS } from './markSpecs.ts';

const CAST = resolve(import.meta.dirname, '../../apps/client/public/assets/raccoon');
const OUT = resolve(import.meta.dirname, '../../packages/content/src/meshParts.ts');

/** One bit a triangle, lowest bit first, as base64. */
function pack(marked: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(marked.length / 8));
  marked.forEach((on, t) => {
    if (on === 1) bytes[t >> 3] = (bytes[t >> 3] ?? 0) | (1 << (t & 7));
  });
  return Buffer.from(bytes).toString('base64');
}

function mark(body: Body, parts: readonly LiftPart[]): Uint8Array {
  return segment(body, { source: '', parts, keepShare: 0.05, caps: [] });
}

const HEAD: ReadonlySet<string> = new Set(['Head', 'HeadTop_End', 'headfront']);
/** Glasses reach at least this far forward; a loose piece behind it is an ear or a hood. */
const EYEWEAR_FRONT = 0.4;

const FEET = /Foot|Toe/;
const SHIN = /(Left|Right)Leg$/;
/** Below this height a shin may be the top of a shoe; above it, it shows what a shin looks like. */
const ANKLE_BAND = -0.78;
const SHIN_ABOVE = -0.7;

/** The commonest colours of the triangles a test picks, coarsely: enough to tell shoe from shin. */
function commonColours(
  body: Body,
  pick: (joint: string, height: number) => boolean,
  most: number,
): Rgb[] {
  const lead = leadJoint(body);
  const seen = new Map<string, number>();
  for (let t = 0; t < lead.length; t += 1) {
    const a = body.index[t * 3] ?? 0;
    const b = body.index[t * 3 + 1] ?? 0;
    const c = body.index[t * 3 + 2] ?? 0;
    if (!pick(body.joints[lead[t] ?? 0] ?? '', body.position[a * 3 + 1] ?? 0)) continue;
    const colour = texel(
      body.picture,
      ((body.uv[a * 2] ?? 0) + (body.uv[b * 2] ?? 0) + (body.uv[c * 2] ?? 0)) / 3,
      ((body.uv[a * 2 + 1] ?? 0) + (body.uv[b * 2 + 1] ?? 0) + (body.uv[c * 2 + 1] ?? 0)) / 3,
    );
    const key = colour.map((value) => Math.round(value / 24) * 24).join(',');
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return [...seen]
    .sort((x, y) => y[1] - x[1])
    .slice(0, most)
    .map(([key]) => {
      const [r = 0, g = 0, b = 0] = key.split(',').map(Number);
      return [r, g, b] as const;
    });
}

/** A shoe spec read off the model itself (`'auto'` in `MARK_SPECS`). */
function shoeParts(body: Body): LiftPart[] {
  const shoe = commonColours(body, (joint) => FEET.test(joint), 10);
  const shin = commonColours(body, (joint, height) => SHIN.test(joint) && height > SHIN_ABOVE, 8);
  return [
    { covers: body.joints.filter((joint) => FEET.test(joint)), cloth: shoe, notCloth: [] },
    {
      covers: body.joints.filter((joint) => SHIN.test(joint)),
      cloth: shoe,
      notCloth: shin,
      band: [-1, ANKLE_BAND],
    },
  ];
}

async function main(): Promise<void> {
  const previewAt = process.argv[2] === '--preview' ? process.argv[3] : undefined;
  if (previewAt !== undefined) mkdirSync(previewAt, { recursive: true });
  const rows: string[] = [];
  for (const [name, spec] of Object.entries(MARK_SPECS)) {
    const body = await readBody(resolve(CAST, `${name}.glb`));
    const count = body.index.length / 3;
    const fields = [`triangles: ${String(count)}`];
    const sets: [string, Uint8Array, { y: number; times: number; z?: number }][] = [];
    if (spec.shoes !== undefined) {
      const parts = spec.shoes === 'auto' ? shoeParts(body) : spec.shoes;
      sets.push(['shoes', mark(body, parts), { y: -0.8, times: 3 }]);
    }
    if (spec.eyewear !== undefined)
      sets.push([
        'eyewear',
        loosePieces(body, HEAD, { height: spec.eyewear, front: EYEWEAR_FRONT }),
        { y: 0.56, times: 3.4, z: 0.4 },
      ]);
    for (const [part, marked, look] of sets) {
      const n = marked.reduce((sum, on) => sum + on, 0);
      const span = [Infinity, -Infinity, Infinity, -Infinity];
      marked.forEach((on, t) => {
        if (on !== 1) return;
        const v = (body.index[t * 3] ?? 0) * 3;
        span[0] = Math.min(span[0] ?? 0, body.position[v + 1] ?? 0);
        span[1] = Math.max(span[1] ?? 0, body.position[v + 1] ?? 0);
        span[2] = Math.min(span[2] ?? 0, body.position[v + 2] ?? 0);
        span[3] = Math.max(span[3] ?? 0, body.position[v + 2] ?? 0);
      });
      console.log(
        `${name} ${part}: ${String(n)} of ${String(count)} triangles, ` +
          `height ${span
            .slice(0, 2)
            .map((x) => x.toFixed(2))
            .join(' to ')}, ` +
          `forward ${span
            .slice(2)
            .map((x) => x.toFixed(2))
            .join(' to ')}`,
      );
      fields.push(`${part}: '${pack(marked)}'`);
      if (previewAt !== undefined) {
        const without = body.index.filter((_, at) => marked[Math.floor(at / 3)] !== 1);
        await preview(
          [{ ...body, kept: Uint8Array.from(marked, (on) => 1 - on) }],
          [0, 50, 90],
          resolve(previewAt, `${name}-${part}-marked.jpg`),
          390,
          look,
        );
        await preview(
          [{ ...body, index: without }],
          [0, 50, 90],
          resolve(previewAt, `${name}-${part}-left-out.jpg`),
          390,
          look,
        );
      }
    }
    rows.push(`  ${name}: {\n    ${fields.join(',\n    ')},\n  },`);
  }
  /* Written as the formatter would leave it, so a fresh run is never a formatting change. */
  const source = `/**
 * What a cast model wears as part of its one mesh, as lists of triangles, so
 * the game can stop drawing it: shoes in bed, glasses asleep.
 *
 * GENERATED by \`pnpm tsx tools/garments/mark.ts\` from \`MARK_SPECS\` in
 * \`tools/garments/markSpecs.ts\`. Do not edit by hand.
 *
 * The format: each list is one bit for each triangle of the model's body
 * mesh, in the order of its index buffer as the file has it, lowest bit of
 * each byte first, as base64. \`triangles\` is how many the model had when the
 * list was made; a list is not to be used on a model with any other count.
 * \`meshPart\` unpacks one to a byte a triangle, 1 where it is the part.
 *
 * Leaving the triangles out leaves a hole: these models are one surface, and
 * there is no foot inside a shoe or eye behind a lens
 * (\`docs/team/garments-report.md\`).
 */

export type MeshPart = 'shoes' | 'eyewear';

export interface MeshParts {
  /** Triangles in the body mesh the lists were made from. */
  readonly triangles: number;
  readonly shoes?: string;
  readonly eyewear?: string;
}

export const MESH_PARTS: Readonly<Record<string, MeshParts>> = {
${rows.join('\n')}
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * One entry for each triangle of the raccoon's body mesh, 1 where it is the
 * part; undefined when he does not wear one in his mesh.
 */
export function meshPart(characterId: string, part: MeshPart): Uint8Array | undefined {
  const parts = MESH_PARTS[characterId];
  const packed = parts?.[part];
  if (parts === undefined || packed === undefined) return undefined;
  const out = new Uint8Array(parts.triangles);
  let bits = 0;
  let held = 0;
  let at = 0;
  for (const letter of packed) {
    const six = ALPHABET.indexOf(letter);
    if (six < 0) continue;
    held = (held << 6) | six;
    bits += 6;
    if (bits < 8) continue;
    bits -= 8;
    const byte = (held >> bits) & 0xff;
    for (let bit = 0; bit < 8 && at < out.length; bit += 1, at += 1) out[at] = (byte >> bit) & 1;
  }
  return out;
}
`;
  writeFileSync(OUT, await format(source, { ...(await resolveConfig(OUT)), filepath: OUT }));
  console.log(`wrote ${OUT}`);
}

void main();
