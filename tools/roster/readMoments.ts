/**
 * Keeps, of a far copy's clips, only the moments the far crowd reads.
 *
 * The crowd poses each far copy once as a place opens: standing as `idle`
 * begins, and at `walkFrames` even steps of `walk` (`crowdBake.ts`). The
 * clips came whole, some hundred keys a bone each at moments of its own, and
 * with the text that lists them they were six sevenths of the file, times
 * fourteen, before any place with people in it could open. Read here by the game's own rules, so
 * each pose is the one the whole clip gave. All else is carried over byte for byte.
 */

import { closeGlb, openGlb, type Described, type View } from '../characters/glbBlocks.ts';

interface Accessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  type: string;
  count: number;
  min?: number[];
  max?: number[];
}
interface Clip {
  readonly name: string;
  readonly channels: { sampler: number; readonly target: { readonly path: string } }[];
  samplers: { input: number; output: number; interpolation?: string }[];
}
interface Posed extends Described {
  accessors: Accessor[];
  readonly animations: Clip[];
  readonly meshes: {
    readonly primitives: { indices?: number; readonly attributes: Record<string, number> }[];
  }[];
  readonly skins: { inverseBindMatrices?: number }[];
  readonly images: { bufferView?: number }[];
}

/** A channel's keys, unpacked: times, and values as plain numbers. */
export interface Keys {
  readonly times: Float32Array;
  readonly values: Float32Array;
}

const FLOAT = 5126;
/**
 * Each moment is written this much early, in seconds, and held until the
 * next: asked for at its own time it is handed over as it is. Blended, a
 * turn would be made one long a second time, and rounding could name the
 * moment before.
 */
const EARLY = 0.001;

/**
 * Part of the way from one turn to the next, the short way round, exactly as
 * three does it: a small step is made one long again even where none is
 * taken, and the stored turns are a hair off that.
 */
function turned(a: readonly number[], b: readonly number[], share: number): readonly number[] {
  if (a.every((v, i) => v === b[i])) return a;
  const dot = a.reduce((sum, v, i) => sum + v * (b[i] ?? 0), 0);
  const near = dot < 0 ? b.map((v) => -v) : b;
  const mixed = (from: number, to: number): number[] =>
    a.map((v, i) => v * from + (near[i] ?? 0) * to);
  if (Math.abs(dot) < 0.9995) {
    const angle = Math.acos(Math.abs(dot));
    const whole = Math.sin(angle);
    return mixed(Math.sin((1 - share) * angle) / whole, Math.sin(share * angle) / whole);
  }
  const out = mixed(1 - share, share);
  const long = Math.sqrt(out.reduce((sum, v) => sum + v * v, 0));
  return out.map((v) => v * (1 / long));
}

/** The value of a channel at one moment. */
export function readAt({ times, values }: Keys, stepped: boolean, at: number): readonly number[] {
  const width = values.length / times.length;
  const key = (i: number): number[] => [...values.subarray(i * width, (i + 1) * width)];
  const next = times.findIndex((time) => time > at);
  if (next === 0) return key(0);
  if (next < 0) return key(times.length - 1);
  const [before, after] = [times[next - 1] ?? 0, times[next] ?? 0];
  const share = (at - before) / (after - before);
  if (stepped) return key(next - 1);
  if (width === 4) return turned(key(next - 1), key(next), share);
  return key(next - 1).map((v, i) => v + ((key(next)[i] ?? 0) - v) * share);
}

/** `keysOf` gives a clip's channel, unpacked; `walkFrames` is how many steps the crowd reads. */
export function withReadMoments(
  glb: Buffer,
  walkFrames: number,
  keysOf: (clip: string, channel: number) => Keys,
): Buffer {
  const { gltf, bytes } = openGlb<Posed>(glb);
  const floats: number[] = [];
  const added: Accessor[] = [];
  const store = (type: string, values: readonly number[], timed: boolean): Accessor => {
    const width = type === 'SCALAR' ? 1 : type === 'VEC3' ? 3 : 4;
    const made: Accessor = {
      byteOffset: floats.length * 4,
      componentType: FLOAT,
      type,
      count: values.length / width,
    };
    if (timed) {
      made.min = [Math.fround(values[0] ?? 0)];
      made.max = [Math.fround(values.at(-1) ?? 0)];
    }
    floats.push(...values);
    added.push(made);
    return made;
  };

  /* Which table each new sampler names: numbered once the old ones are gone. */
  const samplers: { readonly clip: Clip; readonly input: Accessor; readonly output: Accessor }[] =
    [];
  for (const clip of gltf.animations) {
    const all = clip.channels.map((_, i) => keysOf(clip.name, i));
    const seconds = Math.max(...all.map(({ times }) => times.at(-1) ?? 0));
    const moments =
      clip.name === 'walk'
        ? Array.from({ length: walkFrames + 1 }, (_, f) => (f / walkFrames) * seconds)
        : [0];
    const held = moments.map((at) => (at === 0 || at === seconds ? at : at - EARLY));
    const input = store('SCALAR', held, true);
    clip.channels.forEach((channel, i) => {
      const keys = all[i];
      if (keys === undefined) throw new Error(`${clip.name} lost a channel.`);
      const { path } = channel.target;
      const stepped = clip.samplers[channel.sampler]?.interpolation === 'STEP';
      const output = store(
        path === 'rotation' ? 'VEC4' : 'VEC3',
        moments.flatMap((at) => readAt(keys, stepped, at)),
        false,
      );
      channel.sampler = i;
      samplers.push({ clip, input, output });
    });
    clip.samplers = [];
  }

  /* What the body itself is made of, in the order it was, and the clips' new tables after. */
  const ofBody = new Set<number>();
  for (const { primitives } of gltf.meshes)
    for (const { indices, attributes } of primitives)
      for (const one of [indices, ...Object.values(attributes)])
        if (one !== undefined) ofBody.add(one);
  for (const { inverseBindMatrices: one } of gltf.skins) if (one !== undefined) ofBody.add(one);
  const kept = [...ofBody].sort((a, b) => a - b);
  const moved = new Map(kept.map((old, i) => [old, i]));
  const now = (old: number | undefined): number => {
    const at = old === undefined ? undefined : moved.get(old);
    if (at === undefined) throw new Error('A body names a table that is not there.');
    return at;
  };
  for (const { primitives } of gltf.meshes)
    for (const primitive of primitives) {
      if (primitive.indices !== undefined) primitive.indices = now(primitive.indices);
      for (const [name, old] of Object.entries(primitive.attributes))
        primitive.attributes[name] = now(old);
    }
  for (const skin of gltf.skins) skin.inverseBindMatrices = now(skin.inverseBindMatrices);
  const body = kept.flatMap((old) => gltf.accessors[old] ?? []);

  const clips: View = {
    buffer: 0,
    byteOffset: Number.MAX_SAFE_INTEGER,
    byteLength: floats.length * 4,
  };
  const views = gltf.bufferViews.filter(
    (_, i) =>
      body.some(({ bufferView }) => bufferView === i) ||
      gltf.images.some(({ bufferView }) => bufferView === i),
  );
  const viewNow = (old: number | undefined): number => {
    const view = old === undefined ? undefined : gltf.bufferViews[old];
    if (view === undefined) throw new Error('A block that is not there.');
    return views.indexOf(view);
  };
  for (const table of body) table.bufferView = viewNow(table.bufferView);
  for (const image of gltf.images) image.bufferView = viewNow(image.bufferView);
  for (const table of added) table.bufferView = views.length;
  bytes.set(clips, new Uint8Array(Float32Array.from(floats).buffer));
  gltf.bufferViews = [...views, clips];
  gltf.accessors = [...body, ...added];
  for (const { clip, input, output } of samplers)
    clip.samplers.push({
      input: gltf.accessors.indexOf(input),
      output: gltf.accessors.indexOf(output),
      interpolation: 'STEP',
    });
  return closeGlb({
    gltf,
    bytes: new Map([...bytes].filter(([view]) => gltf.bufferViews.includes(view))),
  });
}
