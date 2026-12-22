/**
 * A place on a two-way picture as custom properties: one set for the wide
 * composition, one for the upright, picked by `@media` in `place.module.css`.
 */

import type { CSSProperties } from 'react';
import { vars } from '../../ui/style.ts';
import type { Rect } from './landingPictures.ts';

type Point = readonly [number, number];

const pct = (value: number | undefined): string => `${String(value ?? 0)}%`;

export function placed(at: {
  readonly wide: Rect | Point;
  readonly tall: Rect | Point;
}): CSSProperties {
  return vars({
    '--wx': pct(at.wide[0]),
    '--wy': pct(at.wide[1]),
    '--ww': pct(at.wide[2]),
    '--wh': pct(at.wide[3]),
    '--tx': pct(at.tall[0]),
    '--ty': pct(at.tall[1]),
    '--tw': pct(at.tall[2]),
    '--th': pct(at.tall[3]),
  });
}
