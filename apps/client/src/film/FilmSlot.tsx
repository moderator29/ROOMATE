/**
 * Where pitch film 2 plugs into a world: renders nothing unless the page
 * asked for a shot (`asked.ts`), and only then loads the film's code, so
 * the game's first load carries none of it.
 */

import { lazy, Suspense, useMemo } from 'react';
import type { Pitch2Stage } from '@roomate/content';
import { pitch2ShotAsked } from './asked.ts';

const FilmTwo = lazy(() => import('./FilmTwo.tsx'));

export function FilmSlot({ stage }: { readonly stage: Pitch2Stage }): React.JSX.Element | null {
  const shot = useMemo(() => pitch2ShotAsked(), []);
  if (shot === null) return null;
  return (
    <Suspense fallback={null}>
      <FilmTwo shotId={shot} stage={stage} />
    </Suspense>
  );
}
