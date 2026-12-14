/**
 * Review pages for the recommendations Lane 32 builds as new modules.
 *
 * `?recs=w13` and so on, in development only. Each page draws the real data
 * through the real rules, so a part can be photographed at the four sizes
 * and judged before the lane that owns the screen adopts it.
 */

import { lazy, Suspense } from 'react';
import { LoadingState } from '../ui/index.ts';

const StandingBoard = lazy(async () => {
  const module = await import('./recs/StandingBoard.tsx');
  return { default: module.StandingBoard };
});

export function RecsPreview({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const which = query.get('recs');
  return (
    <Suspense fallback={<LoadingState title="Opening the review page" />}>
      {which === 'w13' ? <StandingBoard query={query} /> : null}
    </Suspense>
  );
}
