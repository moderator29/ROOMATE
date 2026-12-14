/** The pool kit on the review stage, in a garden (W-06). */

import { useMemo, useState } from 'react';
import { BLUE_HOUR } from '@roomate/content';
import { blueHourAt, poolWater } from '@roomate/sim';
import { buildPoolGarden } from './make/poolGarden.ts';
import { DuskLight } from './DuskLight.tsx';
import { PartsView } from './kit/PartsView.tsx';
import { LightSlots } from './LightSlots.tsx';
import { PoolView } from './PoolView.tsx';
import { ReviewStage } from './ReviewStage.tsx';
import { StageRaccoon } from './StageRaccoon.tsx';
import { tierOf } from './StreetSubject.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

export function PoolSubject({ query }: { readonly query: StageQuery }): React.JSX.Element {
  const built = useMemo(() => buildPoolGarden(), []);
  const subject = useMemo<StageSubject>(
    () => ({ door: built.door, interior: null, blockers: built.blockers }),
    [built],
  );
  const night = blueHourAt(query.hours, BLUE_HOUR).lamps;
  const hold = query.raw.get('ripple');
  const water = poolWater(built.pool);
  /* A float dropped in near the steps: the ripple the photograph holds, or one a click starts. */
  const [ripple, setRipple] = useState<{ x: number; z: number; at: number } | null>(
    hold === null ? null : { x: water.minX + 2.6, z: built.pool.z + 0.4, at: 0 },
  );

  return (
    <ReviewStage
      query={query}
      subject={subject}
      light={<DuskLight hours={query.hours} bare={query.voidProbe} />}
    >
      <PartsView parts={built.parts} night={night} />
      <group
        onPointerDown={(event) => {
          const { x, z } = event.point;
          if (x > water.minX && x < water.maxX && z > water.minZ && z < water.maxZ) {
            setRipple({ x, z, at: event.timeStamp / 1000 });
          }
        }}
      >
        <PoolView
          pool={built.pool}
          night={night}
          ripple={ripple}
          rippleHold={hold === null ? null : Number(hold)}
        />
      </group>
      <LightSlots slots={built.lights} tier={tierOf(query)} night={night} />
      {query.raw.get('people') === 'off'
        ? null
        : built.people.map((person, index) => (
            <StageRaccoon
              key={index}
              characterId={index === 0 ? 'boss' : 'freeloader'}
              x={person.x}
              y={built.pool.level}
              z={person.z}
              facing={person.facing}
            />
          ))}
    </ReviewStage>
  );
}
