/**
 * The review harness, run on its own (W-01 in `docs/IDEAS.md`).
 *
 *   REVIEW_PLACES=the-mend,corner-shop-street \
 *   E2E_BASE_URL=http://localhost:5131 \
 *   pnpm exec playwright test review-harness --project=phone --workers=1 --trace off
 *
 * `REVIEW_PLACES` takes registry place ids, the tags in `REVIEW_TARGETS`, or
 * `lab/...` ids, separated by commas. Left out, it shoots the two places the
 * recommendation names: the corner-shop street and the Mend. `REVIEW_OUT`
 * moves the output folder. A frame that shows the clear colour below the
 * horizon fails the run; `REVIEW_ALLOW_VOID=1` still writes the sheet, with
 * the frame marked, so an owner can see what to fix.
 */

import { test } from '@playwright/test';
import { reviewTargetFor } from '../../packages/content/src/recs/review.ts';
import { reviewPlace } from './helpers/review.ts';

const PLACES = (process.env['REVIEW_PLACES'] ?? 'corner-shop-street,the-mend')
  .split(',')
  .map((entry) => entry.trim())
  .filter((entry) => entry !== '');
const OUT = process.env['REVIEW_OUT'] ?? 'docs/screens/review';
const ALLOW_VOID = process.env['REVIEW_ALLOW_VOID'] === '1';

for (const place of PLACES) {
  const target = reviewTargetFor(place);
  test(`review: ${target.tag}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'The harness sets its own sizes.');
    test.setTimeout(900_000);
    await reviewPlace(page, target, { out: OUT, failOnVoid: !ALLOW_VOID });
  });
}
