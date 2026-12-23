/** The Row's own winter on the plaza (`winter/Winter.tsx`): what falls, what lies, and the wet between. */

import { useMemo, useState } from 'react';
import { useGameStore } from '../../game/store.ts';
import { weatherToday } from '../weatherNow.ts';
import { winterAsked } from '../winter/season.ts';
import { Winter } from '../winter/Winter.tsx';

export function PlazaWinter(): React.JSX.Element | null {
  /* The day he arrives on, as the street takes it. */
  const [day] = useState(() => useGameStore.getState().clock.day);
  const weather = useMemo(() => weatherToday(day).id, [day]);
  if (!winterAsked()) return null;
  return <Winter sleet={weather === 'sleet'} clear={weather === 'bright'} />;
}
