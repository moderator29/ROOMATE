/**
 * A clip played standing still keeps him where he stands.
 *
 * The generated `carry` and `push` clips are a man walking: the hips travel
 * up to two metres over the clip and jump back when it loops. Where a body
 * is belongs to the game, so a raccoon holding a box slid off his spot,
 * through whoever was in front of him, and snapped back. So every clip that
 * travels is brought back to his own spot, keeping the sway and the bob that
 * make it a body.
 *
 * And it keeps him his own size. Seven of the Freeloader's and the
 * Bill-Payer's clips (a wave, a dance, a phone, a load) were made on a body
 * half as big again, bones and all: he grew to 1.8 m to wave and shrank when
 * his paw came down. Such a clip gives his joints their turns, never their
 * lengths.
 */

import { type AnimationClip, VectorKeyframeTrack } from 'three';

/** A clip that ends this far from where it began, as a share of his hip height, is travelling. */
const TRAVELS = 0.25;
/** Bones this much longer or shorter than his own, as a share, belong to another body. */
const WRONG_SIZE = 0.1;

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

/** How a clip has each bone set on the last: the first key of every position but the hips'. */
function bonesOf(clip: AnimationClip): ReadonlyMap<string, readonly [number, number, number]> {
  const out = new Map<string, readonly [number, number, number]>();
  for (const { name, values } of clip.tracks) {
    if (!name.endsWith('.position') || HIPS.test(name)) continue;
    out.set(name, [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0]);
  }
  return out;
}

/** The clip on his own bones, if it was made on somebody else's. */
function ownSize(clip: AnimationClip, idle: AnimationClip): AnimationClip {
  const own = bonesOf(idle);
  let [his, theirs] = [0, 0];
  for (const [name, bone] of bonesOf(clip)) {
    const same = own.get(name);
    if (same === undefined) continue;
    his += Math.hypot(...same);
    theirs += Math.hypot(...bone);
  }
  if (his === 0 || theirs === 0 || Math.abs(theirs / his - 1) < WRONG_SIZE) return clip;
  const share = his / theirs;
  const out = clip.clone();
  out.tracks = out.tracks.map((track) => {
    if (HIPS.test(track.name)) {
      return new VectorKeyframeTrack(
        track.name,
        Float32Array.from(track.times),
        Float32Array.from(track.values, (v) => v * share),
      );
    }
    const bone = own.get(track.name);
    return bone === undefined ? track : new VectorKeyframeTrack(track.name, [0], [...bone]);
  });
  return out;
}

/** One travelling clip, held on the spot `home` (his idle's hips). */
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
  const [from = 0, to = 1] = [times[0], times[times.length - 1]];
  const still = new Float32Array(values.length);
  for (let i = 0; i < values.length; i += 1) {
    const axis = i % 3;
    const through = ((times[(i - axis) / 3] ?? from) - from) / (to - from) - 0.5;
    const level = (values[i] ?? 0) - end(axis) * through;
    still[i] = axis === high ? level : level - at[axis as 0 | 1 | 2] + home[axis as 0 | 1 | 2];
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
  const out =
    home === undefined || idle === undefined
      ? clips
      : clips.map((clip) => held(ownSize(clip, idle), home));
  done.set(clips, out);
  return out;
}
