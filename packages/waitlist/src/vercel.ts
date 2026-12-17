/** The handler `api/waitlist.ts` exports, reading its keys from the environment. */

import { createWaitlistRoute, type WaitlistEnv } from './route.js';

function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
}

function env(): WaitlistEnv | undefined {
  const supabaseUrl = read('SUPABASE_URL');
  const serviceKey = read('SUPABASE_SERVICE_ROLE_KEY');
  const resendKey = read('RESEND_API_KEY');
  const from = read('WAITLIST_FROM');
  if (
    supabaseUrl === undefined ||
    serviceKey === undefined ||
    resendKey === undefined ||
    from === undefined
  )
    return undefined;
  return { supabaseUrl, serviceKey, resendKey, from };
}

export const waitlistFetch = createWaitlistRoute({ env, fetch: (...args) => fetch(...args) });
