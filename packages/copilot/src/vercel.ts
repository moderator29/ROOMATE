/**
 * The route as it runs on Vercel (`api/copilot.ts`), wired from the server
 * environment.
 *
 * - `ANTHROPIC_API_KEY`: read here, on the server, and handed straight to
 *   the SDK. Never logged, never echoed, never sent to the client. Unset or
 *   empty: no model, every answer is the knowledge layer's.
 * - `COPILOT_KILL_SWITCH`: `on` turns the model off for everyone at once,
 *   read on every request.
 * - `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `COPILOT_USAGE_SECRET`: when all
 *   three are set, the admin panel's switch (`copilot_config`) is read too,
 *   each question's counts are written for its usage view, and each
 *   player's allowance is counted in that shared row, and staff can read
 *   this copy's live counters (`GET /api/copilot?view=counters`, their own
 *   session token, `staff_can('copilot.read')`). The secret
 *   is the one whose SHA-256 the project owner stored in
 *   `copilot_server_secret` (`docs/DEPLOY.md`, "Nosy").
 *
 * Each question writes one JSON line for cost monitoring: tokens, time and
 * the question's length. Never its text.
 */

import { buildRegistry, defaultRegistryInput, registryPlaceSource } from '@roomate/sim';
import { anthropicModelClient, createAnthropicProvider } from './anthropic.js';
import type { CopilotProvider } from './provider.js';
import {
  createCopilotLimits,
  createCopilotRoute,
  type CopilotMetric,
  type FlagSource,
  type UsageRecorder,
} from './route.js';
import {
  anyFlagOff,
  supabaseFlagSource,
  supabasePlayerLimits,
  supabaseStaffCheck,
  supabaseUsageRecorder,
  type SupabaseTarget,
} from './supabase.js';

/** Whether an environment value reads as switched on. */
export function switchedOn(value: string | undefined): boolean {
  return value !== undefined && ['on', '1', 'true', 'yes'].includes(value.trim().toLowerCase());
}

/** The kill switch from the environment. */
export const envFlags: FlagSource = {
  modelOff: () => switchedOn(process.env['COPILOT_KILL_SWITCH']),
};

function writeMetric(metric: CopilotMetric): void {
  process.stdout.write(`${JSON.stringify({ event: 'copilot', ...metric })}\n`);
}

function providerFromEnv(): CopilotProvider | null {
  const key = env('ANTHROPIC_API_KEY');
  return key === undefined ? null : createAnthropicProvider(anthropicModelClient(key));
}

const now = (): number => Date.now();

function env(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
}

/** The admin panel's database, when it is set up for Nosy. */
function adminTarget(): { readonly target: SupabaseTarget; readonly secret: string } | null {
  const url = env('SUPABASE_URL');
  const anonKey = env('SUPABASE_ANON_KEY');
  const secret = env('COPILOT_USAGE_SECRET');
  if (url === undefined || anonKey === undefined || secret === undefined) return null;
  return {
    target: { url: url.replace(/\/+$/, ''), anonKey, fetch: (input, init) => fetch(input, init) },
    secret,
  };
}

const admin = adminTarget();
const flags: FlagSource =
  admin === null ? envFlags : anyFlagOff([envFlags, supabaseFlagSource(admin.target, now)]);
const usage: UsageRecorder | undefined =
  admin === null ? undefined : supabaseUsageRecorder(admin.target, admin.secret);

/** The handler `api/copilot.ts` exports. Built once per instance. */
export const copilotFetch = createCopilotRoute({
  provider: providerFromEnv(),
  flags,
  limits:
    admin === null
      ? createCopilotLimits(now)
      : createCopilotLimits(
          now,
          supabasePlayerLimits(admin.target, admin.secret, createCopilotLimits(now).player),
        ),
  places: registryPlaceSource,
  registry: buildRegistry(defaultRegistryInput()),
  now,
  metric: writeMetric,
  ...(usage === undefined ? {} : { usage }),
  ...(admin === null ? {} : { staff: supabaseStaffCheck(admin.target), sharedLimits: true }),
});
