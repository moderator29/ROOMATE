/** The roof park on its podium, on the review stage (W-11). */

import { useMemo } from 'react';
import { BLUE_HOUR } from '@roomate/content';
import { blueHourAt } from '@roomate/sim';
import { buildRoofTower } from './make/roofTower.ts';
import { DuskLight } from './DuskLight.tsx';
import { PartsView } from './kit/PartsView.tsx';
import { LightSlots } from './LightSlots.tsx';
import { ReviewStage } from './ReviewStage.tsx';
import { RoofView } from './RoofView.tsx';
import { StageRaccoon } from './StageRaccoon.tsx';
import { tierOf } from './StreetSubject.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

const CAST = ['boss', 'server', 'nightowl', 'cook'] as const;

export function RoofSubject({ query }: { readonly query: StageQuery }): React.JSX.Element {
  const built = useMemo(() => buildRoofTower(), []);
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
      <RoofView roof={built.roof} night={night} />
      <LightSlots slots={built.lights} tier={tierOf(query)} night={night} />
      {query.raw.get('people') === 'off'
        ? null
        : built.people.map((person, index) => (
            <StageRaccoon
              key={index}
              characterId={CAST[index % CAST.length] ?? 'boss'}
              x={person.x}
              y={person.y}
              z={person.z}
              facing={person.facing}
            />
          ))}
    </ReviewStage>
  );
}
