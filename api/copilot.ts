/**
 * Nosy's server route on Vercel: `GET` and `POST /api/copilot`.
 *
 * The engine lives in `packages/copilot` (built before this function is
 * bundled, by `pnpm build:vercel`). The Anthropic key is read there, from
 * this function's environment, and never reaches the browser.
 */

import { copilotFetch } from '../packages/copilot/dist/vercel.js';

export default {
  fetch: copilotFetch,
};
