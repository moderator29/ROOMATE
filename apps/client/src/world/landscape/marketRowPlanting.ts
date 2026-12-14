/**
 * Market Row's planting: the layout's street trees and planters, grown as
 * library species for Riverside's temperate band, plus a hedge and a bed
 * round each courtyard. Worked out once, like the layout itself.
 */

import { REGION_CLIMATE } from '@roomate/content';
import { districtPlanting } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';

export const MARKET_ROW_PLANTING = districtPlanting(
  MARKET_ROW_LAYOUT,
  REGION_CLIMATE['riverside'] ?? 'temperate',
);
