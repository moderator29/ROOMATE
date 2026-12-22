/**
 * What is true of every everyday clip, whatever is in the paw, on three very
 * different builds: nothing jumps as it is taken, turned and put down; while
 * a paw has a thing his skin is on it; and whatever is said to be at his
 * lips is at his lips. A clip added to `HANDHELD_CUES` is held to it here.
 */

import { MathUtils } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  EVERYDAY_CLIP_DEFS,
  HANDHELD_CUES,
  HANDHELD_PROPS,
  LOOK_AT,
  clearOf,
  type ClipCues,
  type EverydayClip,
  type HandheldCue,
} from '@roomate/content';
import { loadPerformer, type Moment, type Performer } from './handheld.testkit.ts';

const BUILDS = ['boss', 'student', 'landlord'];
const CAST = CHARACTERS.filter(
  (c): c is typeof c & { model: string } => c.model !== null && BUILDS.includes(c.id),
);
const CLIPS = Object.entries(HANDHELD_CUES) as [EverydayClip, ClipCues][];

const STEP = 0.1;
/** A thing swung hard goes this far in a step; one that teleports goes further. */
const FURTHEST = 0.3;
/** Flung clear of a cough or a scald, or falling: only where the clip says so. */
const FLUNG = 0.55;
/** Nothing changes paw or place with a visible hop. */
const HOP = 0.02;

function heldAt(cue: HandheldCue, seconds: number): boolean {
  return (
    seconds >= (cue.take ?? 0) &&
    seconds < Math.min(cue.release ?? Infinity, cue.dropped ?? Infinity)
  );
}

/** How far the paw's nearest skin is from the thing it has. */
function gap(moment: Moment, cue: HandheldCue): number {
  const back = moment.thing(cue.prop).matrix.clone().invert();
  const { solid } = HANDHELD_PROPS[cue.prop];
  return Math.min(
    ...moment.paw(cue.paw === 'right' ? 'Right' : 'Left').map((point) => {
      const at = point.clone().applyMatrix4(back);
      return clearOf(solid, [at.x, at.y, at.z]);
    }),
  );
}

describe.each(CAST)('$id, at everything', ({ model }) => {
  let he: Performer;
  let glancing: Performer;
  beforeAll(async () => {
    he = await loadPerformer(model);
    /* As far as his head goes with a drink at his lips when somebody beside him speaks (`LOOK_AT`). */
    const goes = LOOK_AT.sippingShare * (LOOK_AT.neck + LOOK_AT.head);
    glancing = await loadPerformer(model, {
      looking: {
        left: MathUtils.radToDeg(LOOK_AT.maxYaw * goes),
        down: MathUtils.radToDeg(LOOK_AT.maxPitch * goes),
      },
    });
  }, 120_000);

  it.each(CLIPS)(
    '%s: nothing jumps, and what he holds is in his paw',
    (clip, cues) => {
      const { seconds } = EVERYDAY_CLIP_DEFS[clip];
      let last: Moment | null = null;
      for (let at = 0; at <= seconds - 0.01; at += STEP) {
        const now = he.at(clip, at);
        const flung = [...(cues.splash ?? []), ...cues.props.flatMap((c) => c.dropped ?? [])].some(
          (when) => at > when - 0.1 && at < when + 0.5,
        );
        for (const cue of cues.props) {
          const thing = now.thing(cue.prop);
          const was = last?.thing(cue.prop);
          if (thing.seen && was?.seen === true)
            expect(
              thing.point([0, 0, 0]).distanceTo(was.point([0, 0, 0])),
              `${cue.prop} at ${at.toFixed(1)}`,
            ).toBeLessThan(flung ? FLUNG : FURTHEST);
          if (thing.seen && heldAt(cue, at))
            expect(gap(now, cue), `${cue.prop} off the paw at ${at.toFixed(1)}`).toBeLessThan(
              0.006,
            );
        }
        last = now;
      }
      for (const cue of cues.props) {
        for (const edge of [cue.take, cue.release]) {
          if (edge === undefined) continue;
          const a = he.at(clip, edge - 0.01).thing(cue.prop);
          const b = he.at(clip, edge + 0.01).thing(cue.prop);
          if (a.seen && b.seen)
            expect(
              a.point([0, 0, 0]).distanceTo(b.point([0, 0, 0])),
              `${cue.prop} hops at ${edge.toFixed(2)}`,
            ).toBeLessThan(HOP);
        }
      }
    },
    60_000,
  );

  it.each(CLIPS.filter(([, cues]) => (cues.lips ?? cues.bites) !== undefined))(
    '%s: it reaches his mouth when it is said to',
    (clip, cues) => {
      const cue = cues.props.find((c) => HANDHELD_PROPS[c.prop].mouth !== undefined);
      const end = cue === undefined ? undefined : HANDHELD_PROPS[cue.prop].mouth?.point;
      if (cue === undefined || end === undefined) throw new Error(`${clip} has nothing to eat`);
      for (const at of [...(cues.lips ?? []), ...(cues.bites ?? [])]) {
        const now = he.at(clip, at);
        expect(now.thing(cue.prop).point(end).distanceTo(now.mouth), `at ${at}`).toBeLessThan(0.04);
      }
    },
  );

  it.each(CLIPS.filter(([, cues]) => (cues.lips ?? cues.bites) !== undefined))(
    '%s: and still does when he glances away as he drinks',
    (clip, cues) => {
      const cue = cues.props.find((c) => HANDHELD_PROPS[c.prop].mouth !== undefined);
      const end = cue === undefined ? undefined : HANDHELD_PROPS[cue.prop].mouth?.point;
      if (cue === undefined || end === undefined) throw new Error(`${clip} has nothing to eat`);
      for (const at of [...(cues.lips ?? []), ...(cues.bites ?? [])]) {
        const now = glancing.at(clip, at);
        expect(now.thing(cue.prop).point(end).distanceTo(now.mouth), `at ${at}`).toBeLessThan(0.04);
      }
    },
  );
});
