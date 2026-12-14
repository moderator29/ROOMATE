/** The glass threshold in its home, on the review stage (W-03). */

import { useMemo } from 'react';
import { BLUE_HOUR } from '@roomate/content';
import { blueHourAt } from '@roomate/sim';
import { buildHome } from './make/home.ts';
import { DuskLight } from './DuskLight.tsx';
import { PartsView } from './kit/PartsView.tsx';
import { LightSlots } from './LightSlots.tsx';
import { ReviewStage } from './ReviewStage.tsx';
import { StageRaccoon } from './StageRaccoon.tsx';
import { tierOf } from './StreetSubject.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

export function HomeSubject({ query }: { readonly query: StageQuery }): React.JSX.Element {
  const built = useMemo(() => buildHome(), []);
  const subject = useMemo<StageSubject>(
    () => ({ door: built.door, interior: built.interior, blockers: built.blockers }),
    [built],
  );
  const night = blueHourAt(query.hours, BLUE_HOUR).lamps;

  return (
    <ReviewStage
      query={query}
      subject={subject}
      light={<DuskLight hours={query.hours} bare={query.voidProbe} />}
    >
      <PartsView parts={built.parts} night={night} />
      <LightSlots slots={built.lights} tier={tierOf(query)} night={night} />
      {query.raw.get('people') === 'off' ? null : (
        <StageRaccoon
          characterId="boss"
          x={built.balcony.x}
          y={built.balcony.y}
          z={built.balcony.z}
          facing={200}
        />
      )}
    </ReviewStage>
  );
}
