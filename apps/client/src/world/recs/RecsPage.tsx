/**
 * The recommendations yard and review stage, at `/recs.html`.
 *
 * A developer tool, like `world.html`: not a screen a player reaches, and not
 * in the production build. It is where the review harness (W-01) shoots any
 * place at its five distances, and where the modules built from the
 * recommendation programme stand until their owning lanes adopt them
 * (`docs/design/recs/`).
 */

import { useEffect, useState } from 'react';
import { DistrictSubject } from './DistrictSubject.tsx';
import { EstateSubject } from './EstateSubject.tsx';
import { HomeSubject } from './HomeSubject.tsx';
import { PoolSubject } from './PoolSubject.tsx';
import { RoofSubject } from './RoofSubject.tsx';
import { StreetSubject } from './StreetSubject.tsx';
import { readStageQuery, type StageQuery } from './stageTypes.ts';

export function RecsPage(): React.JSX.Element {
  const [query, setQuery] = useState<StageQuery>(() => readStageQuery(window.location.search));

  /* The harness re-aims one loaded scene rather than loading it twenty times. */
  useEffect(() => {
    window.__recsGo = (search: string): void => {
      window.__recsReady = false;
      setQuery(readStageQuery(search));
    };
    return () => {
      delete window.__recsGo;
    };
  }, []);

  if (query.scene === 'estate') return <EstateSubject query={query} />;
  if (query.scene === 'home') return <HomeSubject query={query} />;
  if (query.scene === 'pool') return <PoolSubject query={query} />;
  if (query.scene === 'roof') return <RoofSubject query={query} />;
  if (query.scene === 'street') return <StreetSubject query={query} />;
  return <DistrictSubject query={query} />;
}
