/** What the desk says once it is paid: both shares by name when the flat put some in. */

import { MEND_COPY, formatCoinsFull } from '@roomate/content';

export function paidLine(paidMinor: number, coveredMinor: number): string {
  if (coveredMinor === 0) return MEND_COPY.paidUp;
  return MEND_COPY.paidSplit
    .replace('{yours}', formatCoinsFull(paidMinor))
    .replace('{flat}', formatCoinsFull(coveredMinor));
}
