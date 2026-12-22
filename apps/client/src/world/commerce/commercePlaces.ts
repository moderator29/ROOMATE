/**
 * Which places are Lane 11's, apart from the component that draws them, so
 * asking the question does not download the answer.
 */

import {
  FORKYARD_PLACE,
  GLASSWHARF,
  KEYTURN_PLACE,
  SHORT_LEASE_SHOWROOM_PLACE,
} from '@roomate/content';

/** Every place `CommercePlace` draws. */
export const COMMERCE_PLACES: readonly string[] = [
  GLASSWHARF,
  FORKYARD_PLACE,
  KEYTURN_PLACE,
  SHORT_LEASE_SHOWROOM_PLACE,
];
