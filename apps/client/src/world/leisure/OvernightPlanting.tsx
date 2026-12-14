/** The roof's planting on screen, drawn by Lane 28's one planting batch. */

import { useMemo } from 'react';
import { OVERNIGHT_ROOF } from '@roomate/content';
import { Planting } from '../landscape/Planting.tsx';
import { roofPlanting } from './overnightPlanting.ts';

export function OvernightPlanting({ place }: { readonly place: string }): React.JSX.Element | null {
  const plants = useMemo(() => (place === OVERNIGHT_ROOF ? roofPlanting() : []), [place]);
  if (plants.length === 0) return null;
  return <Planting plants={plants} />;
}
