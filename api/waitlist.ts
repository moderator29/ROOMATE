/**
 * The website's early-access list (docs/LANDING-BRIEF.md): join with an
 * email, confirm from the link it sends. Built from packages/waitlist.
 */

import { waitlistFetch } from '../packages/waitlist/dist/vercel.js';

export default {
  fetch: waitlistFetch,
};
