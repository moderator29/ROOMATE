/**
 * Draws the Landlord in Keyhole Lettings or at Number 9 when the clock puts
 * him there. Re-read every five sim minutes, like the Mend's rota.
 */

import { useMemo } from 'react';
import { AT_WORK, LANDLORD_ROUTINE } from '@roomate/content';
import { clockAtRotaMinute, landlordWhereabouts, rotaMinute } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useMinute } from '../../game/steady.ts';
import { PlacePeople } from '../people/PlacePeople.tsx';
import { landlordCrowd } from './landlordCrowd.ts';

export function LandlordPeople({ place }: { readonly place: string }): React.JSX.Element | null {
  const clock = useMinute();
  const cleanliness = useGameStore((s) => s.household.cleanliness);
  const landlord = useGameStore((s) => s.landlord);
  const step = Math.floor(rotaMinute(clock) / AT_WORK.auditStepMinutes);
  /* Only which side of his complaint line the flat is on changes where he is. */
  const filthy = cleanliness < LANDLORD_ROUTINE.visits.complaint.cleanlinessBelow;
  const crowd = useMemo(() => {
    const at = clockAtRotaMinute(step * AT_WORK.auditStepMinutes);
    const flat = { cleanliness: filthy ? 0 : 100 };
    return landlordCrowd(place, landlordWhereabouts(at, landlord, flat));
  }, [place, step, filthy, landlord]);
  return crowd === null ? null : <PlacePeople crowd={crowd} />;
}
