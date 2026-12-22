/**
 * Where his feet come down along a way: the last few he has pressed, and the
 * ones he is about to. Pure numbers; `GuideTrail.tsx` draws them.
 *
 * The spacing, the sides and the place in the stride are the walk's own
 * (`content/gait`, `scene/walk/gaitPhase.ts`), so he walks in his prints and
 * not beside them, and a long-legged raccoon's are further apart.
 */

import { GUIDE_PRINTS, type CharacterStride } from '@roomate/content';
import type { GuidePoint } from '@roomate/sim';
import { footWindow, type GaitState } from '../scene/walk/gaitPhase.ts';

export interface Footfall {
  /** Metres along the route. */
  readonly along: number;
  readonly x: number;
  readonly z: number;
  /** Radians about y the print points along. */
  readonly facing: number;
  readonly foot: 'left' | 'right';
}

/** What of the gait the prints read. */
export type Gait = Pick<GaitState, 'phase' | 'strideM' | 'stroll' | 'scale' | 'downMost'>;

export interface ShownPrint {
  readonly fall: Footfall;
  /** 0 to 1. */
  readonly strength: number;
}

/** A line with the metres to each of its points, so a place along it is found at once. */
export interface MeasuredLine {
  readonly points: readonly GuidePoint[];
  readonly upTo: readonly number[];
  readonly metres: number;
}

export function measured(points: readonly GuidePoint[]): MeasuredLine {
  const upTo: number[] = [];
  let metres = 0;
  points.forEach((point, k) => {
    const before = points[k - 1];
    if (before !== undefined) metres += Math.hypot(point.x - before.x, point.z - before.z);
    upTo.push(metres);
  });
  return { points, upTo, metres };
}

/** A print pressed at a distance along a line, on its own side of it. Null off its ends. */
export function footfallAt(
  line: MeasuredLine,
  along: number,
  foot: Footfall['foot'],
): Footfall | null {
  if (along < 0 || along > line.metres) return null;
  const k = Math.max(
    1,
    line.upTo.findIndex((metres) => metres >= along),
  );
  const a = line.points[k - 1];
  const b = line.points[k];
  const from = line.upTo[k - 1];
  if (a === undefined || b === undefined || from === undefined) return null;
  const span = Math.hypot(b.x - a.x, b.z - a.z);
  if (span === 0) return null;
  const dir = { x: (b.x - a.x) / span, z: (b.z - a.z) / span };
  const { sideM, toeOutRad } = GUIDE_PRINTS;
  const hand = foot === 'right' ? 1 : -1;
  const t = along - from;
  return {
    along,
    x: a.x + dir.x * t - dir.z * sideM * hand,
    z: a.z + dir.z * t + dir.x * sideM * hand,
    facing: Math.atan2(dir.x, dir.z) - toeOutRad * hand,
    foot,
  };
}

export interface Landing {
  readonly foot: Footfall['foot'];
  /** Metres on from here at which it comes down, and how far ahead of him it does. */
  readonly inM: number;
  readonly aheadM: number;
}

/**
 * The next `count` times a foot comes down, from this place in the stride.
 * A foot lands ahead of him by half the floor it then covers under him.
 */
export function landingsFrom(
  gait: Gait,
  stride: CharacterStride,
  metresPerMetre: number,
  count: number,
): readonly Landing[] {
  const out: Landing[] = [];
  const own =
    stride.run.stepsAheadM + (stride.walk.stepsAheadM - stride.run.stepsAheadM) * gait.stroll;
  for (const [index, foot] of (['left', 'right'] as const).entries()) {
    const { lands, down } = footWindow(stride, index === 0 ? 0 : 1, gait.stroll, gait.downMost);
    const until = lands - gait.phase;
    const first = until - Math.floor(until);
    const aheadM = (down * gait.strideM) / 2 + own * gait.scale * metresPerMetre;
    for (let k = 0; k < count; k += 1) out.push({ foot, inM: (first + k) * gait.strideM, aheadM });
  }
  return out.sort((a, b) => a.inM - b.inM).slice(0, count);
}

const smooth = (t: number): number => {
  const held = Math.min(1, Math.max(0, t));
  return held * held * (3 - 2 * held);
};

/** The prints of one walk down one way. Those he has pressed stay where he pressed them. */
export class PrintTrail {
  private readonly line: MeasuredLine;
  private pressed: readonly Footfall[] = [];
  private was: number | null = null;
  private due: readonly { readonly at: number; readonly fall: Footfall }[] = [];

  constructor(points: readonly GuidePoint[]) {
    this.line = measured(points);
  }

  /** Where the way ends, and which way it runs there. */
  get end(): Footfall | null {
    return footfallAt(this.line, this.line.metres, 'left');
  }

  get metres(): number {
    return this.line.metres;
  }

  /** The prints with him `along` the way, none past `holdAt`: a kerb where the figure is red. */
  at(
    along: number,
    gait: Gait,
    stride: CharacterStride,
    metresPerMetre: number,
    holdAt: number = Number.POSITIVE_INFINITY,
  ): { readonly behind: readonly ShownPrint[]; readonly ahead: readonly ShownPrint[] } {
    const { ahead, behind, farthest } = GUIDE_PRINTS;
    /* What came due since the last look has been pressed, where it was going to be. */
    if (this.was !== null && along > this.was) {
      const done = this.due.filter(({ at }) => at <= along).map(({ fall }) => fall);
      if (done.length > 0) this.pressed = [...this.pressed, ...done].slice(-behind - 1);
    }
    this.was = along;
    this.due = landingsFrom(gait, stride, metresPerMetre, ahead).flatMap(
      ({ foot, inM, aheadM }) => {
        const place = along + inM + aheadM;
        const fall = place > holdAt ? null : footfallAt(this.line, place, foot);
        return fall === null ? [] : [{ at: along + inM, fall }];
      },
    );
    const stepM = gait.strideM / 2;
    return {
      behind: this.pressed.map((fall) => ({
        fall,
        strength: smooth(1 + (fall.along - along) / (behind * stepM)),
      })),
      ahead: this.due.map(({ fall }, k) => ({
        fall,
        strength: (1 + ((farthest - 1) * k) / ahead) * smooth((ahead - k) / 2),
      })),
    };
  }
}
