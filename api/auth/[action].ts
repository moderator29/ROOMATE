/**
 * The account routes on Vercel: `POST /api/auth/<action>`.
 *
 * Sign up with an emailed 4-digit code, choose a username, sign in with a
 * username or email, and reset a forgotten password with a code. The engine
 * lives in `packages/accounts` (built before this function is bundled, by
 * `pnpm build:vercel`). Its keys are read there, from this function's
 * environment, and never reach the browser.
 */

import { accountsFetch } from '../../packages/accounts/dist/vercel.js';

export default {
  fetch: accountsFetch,
};
