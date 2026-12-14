/** A showcase street on the review stage: W-02, W-03's planters, W-05's lights and W-18's section. */

import { useMemo } from 'react';
import { BLUE_HOUR, type LightTier } from '@roomate/content';
import { blueHourAt } from '@roomate/sim';
import { buildStreet } from './build/street.ts';
import { DuskLight } from './DuskLight.tsx';
import { PartsView } from './kit/PartsView.tsx';
import { LightSlots } from './LightSlots.tsx';
import { ReviewStage } from './ReviewStage.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

export function tierOf(query: StageQuery): LightTier {
  const asked = query.raw.get('tier');
  return asked === 'low' || asked === 'mid' ? asked : 'high';
}

export function StreetSubject({ query }: { readonly query: StageQuery }): React.JSX.Element {
  const district = query.raw.get('district') ?? 'larkhill';
  const sectionId = query.raw.get('section') ?? undefined;
  const built = useMemo(() => buildStreet(district, sectionId), [district, sectionId]);
  const subject = useMemo<StageSubject>(
    () => ({ door: built.door, interior: null, blockers: built.blockers }),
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
    </ReviewStage>
  );
}
