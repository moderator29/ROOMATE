/**
 * The graphics tier Gull Point draws at, and what that tier draws there
 * (`COAST_DETAIL`). The player's own tier (`render/graphicsTier.ts`); on
 * the dev harness (`districts.html`) its `?tier=` wins, so the harness's
 * panel and the scene measure the same tier.
 */

import { COAST_DETAIL, type CoastDetail, type GraphicsTier } from '@roomate/content';
import { useGraphicsTier } from '../../render/graphicsTier.ts';

function askedTier(): GraphicsTier | null {
  if (typeof window === 'undefined') return null;
  if (!window.location.pathname.endsWith('/districts.html')) return null;
  const asked = new URLSearchParams(window.location.search).get('tier');
  return asked === 'low' || asked === 'mid' || asked === 'high' ? asked : null;
}

export function useCoastDetail(): CoastDetail {
  const { tier } = useGraphicsTier();
  return COAST_DETAIL[askedTier() ?? tier];
}
