/** Where this tier's passers-by turn into the lightest figure, and where the street stops drawing them. */

import { CITY_CROWD_LITE } from '@roomate/content';
import { useMemo } from 'react';
import { useGraphicsTier } from '../../render/graphicsTier.ts';

export function useCrowdLite(): {
  readonly fromMetres: number;
  readonly untilMetres: number;
} {
  const { crowdLiteM } = useGraphicsTier().settings;
  return useMemo(
    () => ({ fromMetres: crowdLiteM, untilMetres: CITY_CROWD_LITE.untilMetres }),
    [crowdLiteM],
  );
}
