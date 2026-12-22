/**
 * A clip played standing still keeps him where he stands.
 *
 * The generated `carry` and `push` clips are a man walking: the hips travel
 * up to two metres over the clip and jump back when it loops. Where a body
 * is belongs to the game, so a raccoon holding a box slid off his spot,
 * through whoever was in front of him, and snapped back. On two of the cast
 * the same clips also came with hips half as high again as his own, and he
 * floated. So every clip that travels is brought back to his own height and
 * his own spot, keeping the sway and the bob that make it a body.
 */

import { type AnimationClip, VectorKeyframeTrack } from 'three';

/** A clip that ends this far from where it began, as a share of his hip height, is travelling. */
const TRAVELS = 0.25;
/** Hips this far off his own height, as a share of it, belong to another body. */
const WRONG_HEIGHT = 0.2;

const HIPS = /Hips\.position$/;

const hipTrack = (clip: AnimationClip): VectorKeyframeTrack | undefined => {
  const track = clip.tracks.find((t) => HIPS.test(t.name));
  return track instanceof VectorKeyframeTrack ? track : undefined;
};

function mean(track: VectorKeyframeTrack): readonly [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  const { values } = track;
  for (let i = 0; i < values.length; i += 1) sum[(i % 3) as 0 | 1 | 2] += values[i] ?? 0;
  const keys = values.length / 3;
  return [sum[0] / keys, sum[1] / keys, sum[2] / keys];
}

/** One travelling clip, held on the spot `home` (his idle's hips) at his own height. */
function held(clip: AnimationClip, home: readonly [number, number, number]): AnimationClip {
  const track = hipTrack(clip);
  if (track === undefined || track.times.length < 2) return clip;
  const high = Math.abs(home[1]) >= Math.abs(home[2]) ? 1 : 2;
  const height = Math.abs(home[high]);
  const { values, times } = track;
  const last = values.length - 3;
  const end = (axis: number): number => (values[last + axis] ?? 0) - (values[axis] ?? 0);
  if (Math.hypot(end(0), end(1), end(2)) < TRAVELS * height) return clip;

  const at = mean(track);
  const off = at[high] / home[high];
  const scale = Math.abs(off - 1) > WRONG_HEIGHT ? 1 / off : 1;
  const [from = 0, to = 1] = [times[0], times[times.length - 1]];
  const still = new Float32Array(values.length);
  for (let i = 0; i < values.length; i += 1) {
    const axis = i % 3;
    const through = ((times[(i - axis) / 3] ?? from) - from) / (to - from) - 0.5;
    const level = (values[i] ?? 0) - end(axis) * through;
    still[i] =
      axis === high
        ? level * scale
        : (level - at[axis as 0 | 1 | 2]) * scale + home[axis as 0 | 1 | 2];
  }
  const out = clip.clone();
  out.tracks = out.tracks.map((t) =>
    t.name === track.name ? new VectorKeyframeTrack(t.name, Float32Array.from(times), still) : t,
  );
  return out;
}

/** One file's clips are shared by every rig wearing it, so they are worked out once. */
const done = new WeakMap<readonly AnimationClip[], readonly AnimationClip[]>();

/** The model's own clips, none of which carries him off his mark. */
export function onTheMark(clips: readonly AnimationClip[]): readonly AnimationClip[] {
  const known = done.get(clips);
  if (known !== undefined) return known;
  const idle = clips.find((clip) => clip.name === 'idle');
  const rest = idle === undefined ? undefined : hipTrack(idle);
  const home = rest === undefined ? undefined : mean(rest);
  const out = home === undefined ? clips : clips.map((clip) => held(clip, home));
  done.set(clips, out);
  return out;
}
