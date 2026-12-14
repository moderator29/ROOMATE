/**
 * The showroom's settings, read from the address so every shot can be
 * reproduced: `?model=halcyra-ledger&view=exterior&light=wet&angle=rear3q`.
 */

import { VEHICLE_DESIGNS } from '@roomate/content';
import type { Detail } from '../materials.ts';

export type View = 'exterior' | 'interior' | 'lineup' | 'lods' | 'marks' | 'identity' | 'street';
export type Light = 'day' | 'night' | 'wet';
export type Angle = 'front3q' | 'rear3q' | 'side' | 'front' | 'rear' | 'top' | 'street';
export type Lamps = 'auto' | 'off' | 'on' | 'brake' | 'left' | 'right';

export interface ShowroomQuery {
  readonly model: string;
  readonly view: View;
  readonly light: Light;
  readonly angle: Angle;
  readonly detail: Detail;
  readonly paint: number;
  readonly lamps: Lamps;
}

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find((a) => a === value) ?? fallback;
}

export function readQuery(search: string): ShowroomQuery {
  const q = new URLSearchParams(search);
  const ids = VEHICLE_DESIGNS.map((d) => d.id);
  return {
    model: pick(q.get('model'), ids, ids[0] ?? ''),
    view: pick(
      q.get('view'),
      ['exterior', 'interior', 'lineup', 'lods', 'marks', 'identity', 'street'] as const,
      'exterior',
    ),
    light: pick(q.get('light'), ['day', 'night', 'wet'] as const, 'day'),
    angle: pick(
      q.get('angle'),
      ['front3q', 'rear3q', 'side', 'front', 'rear', 'top', 'street'] as const,
      'front3q',
    ),
    detail: pick(q.get('detail'), ['near', 'mid', 'far'] as const, 'near'),
    paint: Math.max(0, Number.parseInt(q.get('paint') ?? '0', 10) || 0),
    lamps: pick(q.get('lamps'), ['auto', 'off', 'on', 'brake', 'left', 'right'] as const, 'auto'),
  };
}
