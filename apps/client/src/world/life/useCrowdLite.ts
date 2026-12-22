/** Where this tier's passers-by turn into the lightest figure. */

import { useMemo } from 'react';
import { useGraphicsTier } from '../../render/graphicsTier.ts';

export function useCrowdLite(): { readonly fromMetres: number } {
  const { crowdLiteM } = useGraphicsTier().settings;
  return useMemo(() => ({ fromMetres: crowdLiteM }), [crowdLiteM]);
}
