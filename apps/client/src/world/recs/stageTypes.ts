/** What a scene on the review stage tells the stage about itself. */

import type { ReviewBlocker, ReviewCamera, ReviewDoor } from '@roomate/sim';

export interface StageSubject {
  /** The front door the outdoor shots are measured from. */
  readonly door: ReviewDoor;
  /** The one interior frame, when the subject has an inside on this stage. */
  readonly interior: ReviewCamera | null;
  /** Solid footprints a camera should not stand in or look through. */
  readonly blockers: readonly ReviewBlocker[];
}

export interface StageQuery {
  readonly scene: string;
  readonly place: string | null;
  readonly shot: string;
  readonly hours: number;
  readonly voidProbe: boolean;
  /** A free camera, `x,y,z`, that wins over the shot. */
  readonly cam: readonly [number, number, number] | null;
  readonly aim: readonly [number, number, number] | null;
  /** Free-form options a scene reads for itself. */
  readonly raw: URLSearchParams;
}

function triple(value: string | null): readonly [number, number, number] | null {
  if (value === null) return null;
  const parts = value.split(',').map(Number);
  const [x, y, z] = parts;
  if (x === undefined || y === undefined || z === undefined) return null;
  if (!parts.every((part) => Number.isFinite(part))) return null;
  return [x, y, z];
}

export function readStageQuery(search: string): StageQuery {
  const raw = new URLSearchParams(search);
  const hours = Number(raw.get('hours') ?? '11');
  return {
    scene: raw.get('scene') ?? 'district',
    place: raw.get('place'),
    shot: raw.get('shot') ?? 'street',
    hours: Number.isFinite(hours) ? hours : 11,
    voidProbe: raw.has('void'),
    cam: triple(raw.get('cam')),
    aim: triple(raw.get('aim')),
    raw,
  };
}
