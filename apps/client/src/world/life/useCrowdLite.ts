/** Where this tier's passers-by turn into the lightest figure, and how light that is. */

import { CITY_CROWD_LITE } from '@roomate/content';
import { useMemo } from 'react';
import { useGraphicsTier } from '../../render/graphicsTier.ts';

export function useCrowdLite(): { readonly fromMetres: number; readonly cell: number } {
  const { crowdLiteM } = useGraphicsTier().settings;
  return useMemo(() => ({ fromMetres: crowdLiteM, cell: CITY_CROWD_LITE.cell }), [crowdLiteM]);
}
