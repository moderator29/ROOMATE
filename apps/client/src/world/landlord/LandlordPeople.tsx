/**
 * Draws the Landlord in Keyhole Lettings or at Number 9 when the clock puts
 * him there. Re-read every five sim minutes, like the Mend's rota.
 */

import { useMemo } from 'react';
import { AT_WORK, LANDLORD_ROUTINE } from '@roomate/content';
import { clockAtRotaMinute, createLandlord, landlordWhereabouts, rotaMinute } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { PlacePeople } from '../people/PlacePeople.tsx';
import { landlordCrowd } from './landlordCrowd.ts';

/*
 * The notice is the one reason that reads his own state. The client is not
 * sent it, so here he has served none: at worst he is drawn at home for the
 * half hour he is really at the door, which nobody can see from both places.
 */
const UNSEEN = createLandlord();

export function LandlordPeople({ place }: { readonly place: string }): React.JSX.Element | null {
  const clock = useGameStore((s) => s.clock);
  const cleanliness = useGameStore((s) => s.household.cleanliness);
  const step = Math.floor(rotaMinute(clock) / AT_WORK.auditStepMinutes);
  /* Only which side of his complaint line the flat is on changes where he is. */
  const filthy = cleanliness < LANDLORD_ROUTINE.visits.complaint.cleanlinessBelow;
  const crowd = useMemo(() => {
    const at = clockAtRotaMinute(step * AT_WORK.auditStepMinutes);
    const flat = { cleanliness: filthy ? 0 : 100 };
    return landlordCrowd(place, landlordWhereabouts(at, UNSEEN, flat));
  }, [place, step, filthy]);
  return crowd === null ? null : <PlacePeople crowd={crowd} />;
}
