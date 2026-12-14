/**
 * The admin panel's two copilot controls, read and written from the route
 * (`docs/design/ADMIN.md` §4, migration `20261214190000_roomate_copilot_controls`).
 *
 * - The kill switch: `copilot_model_enabled()`, called with the public key.
 *   Cached for a few seconds so a busy minute is not a database call per
 *   question. If the database cannot be asked, the model is treated as off:
 *   the knowledge layer still answers, and no money is spent blind.
 * - Usage: `copilot_record_usage(...)`, one call per question with the
 *   server secret, counts and tokens only. A failed write never changes the
 *   player's answer.
 * - Shared limits: `copilot_take_question(...)`, one call before each model
 *   question, so a player's allowance holds across every running copy of
 *   the route. If the database cannot be asked, this copy's own memory
 *   counts instead, so an outage never lifts the limits.
 */

import { COPILOT_ENGINE_TUNING } from '@roomate/content';
import { z } from 'zod';
import type { PlayerLimits, PlayerVerdict } from './limits.js';
import type {
  CopilotUsageEntry,
  FlagSource,
  StaffCheck,
  StaffVerdict,
  UsageRecorder,
} from './route.js';

export type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export interface SupabaseTarget {
  /** The project address, e.g. `https://xyz.supabase.co`, no slash at the end. */
  readonly url: string;
  /** The public anon (publishable) key. Never the service-role key. */
  readonly anonKey: string;
  readonly fetch: Fetch;
}

/** How long a read of the switch is trusted. */
const SWITCH_TTL_MS = 10_000;
/** How long one database call may take before it is given up on. */
const CALL_TIMEOUT_MS = 1_500;

async function rpc(target: SupabaseTarget, fn: string, args: object): Promise<Response> {
  return target.fetch(`${target.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: target.anonKey,
      authorization: `Bearer ${target.anonKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  });
}

/** The kill switch as the admin panel sets it. */
export function supabaseFlagSource(target: SupabaseTarget, now: () => number): FlagSource {
  let cached: { readonly off: boolean; readonly at: number } | null = null;
  return {
    async modelOff(): Promise<boolean> {
      const at = now();
      if (cached !== null && at - cached.at < SWITCH_TTL_MS) return cached.off;
      let off = true;
      try {
        const response = await rpc(target, 'copilot_model_enabled', {});
        if (response.ok) {
          const enabled: unknown = await response.json();
          off = enabled !== true;
        }
      } catch {
        off = true;
      }
      cached = { off, at };
      return off;
    },
  };
}

/** Either switch off means off. */
export function anyFlagOff(sources: readonly FlagSource[]): FlagSource {
  return {
    async modelOff(): Promise<boolean> {
      for (const source of sources) {
        if (await source.modelOff()) return true;
      }
      return false;
    },
  };
}

/** Writes one usage row per question, with the server secret. */
export function supabaseUsageRecorder(target: SupabaseTarget, secret: string): UsageRecorder {
  return {
    async record(entry: CopilotUsageEntry): Promise<void> {
      try {
        await rpc(target, 'copilot_record_usage', {
          p_secret: secret,
          p_player: entry.playerId,
          p_model: entry.model,
          p_fallback: entry.fallback,
          p_input_tokens: entry.inputTokens,
          p_output_tokens: entry.outputTokens,
          p_refused_tools: entry.refusedTools,
        });
      } catch {
        /* Usage is for the admin view; a missed row never costs the player an answer. */
      }
    },
  };
}

const takeSchema = z.object({ verdict: z.enum(['ok', 'rate-limited', 'budget']) }).loose();

/** A player's allowance counted in the shared usage row, with this copy's memory as the fallback. */
export function supabasePlayerLimits(
  target: SupabaseTarget,
  secret: string,
  fallback: PlayerLimits,
): PlayerLimits {
  const T = COPILOT_ENGINE_TUNING;
  return {
    async take(player: string): Promise<PlayerVerdict> {
      try {
        const response = await rpc(target, 'copilot_take_question', {
          p_secret: secret,
          p_player: player,
          p_per_minute: T.playerPerMinute,
          p_per_day: T.playerPerDay,
          p_tokens_per_day: T.playerTokensPerDay,
          p_all_tokens_per_day: T.allTokensPerDay,
        });
        if (response.ok) {
          const body: unknown = await response.json();
          const parsed = takeSchema.safeParse(body);
          if (parsed.success) return parsed.data.verdict;
        }
      } catch {
        /* Unreachable: count here instead. */
      }
      return fallback.take(player);
    },
    /* Tokens reach the shared row through the usage recorder; this copy keeps its own tally too. */
    spend: (player, tokens) => fallback.spend(player, tokens),
    /* The shared row is the whole picture (`staff_copilot_usage`); this copy only counts when the database is down. */
    live: () => fallback.live(),
  };
}

/**
 * The live counters' role check: asks the database, as the caller, whether
 * they may read the copilot (`staff_can('copilot.read')`, administrator and
 * above). The caller's own session token goes in `Authorization`, so the
 * database verifies who they are; this route never decides a role itself.
 * Any doubt (no token, a refused or unreachable database) is a refusal.
 */
export function supabaseStaffCheck(target: SupabaseTarget): StaffCheck {
  return {
    async canReadCopilot(token: string | null): Promise<StaffVerdict> {
      if (token === null) return 'unauthorized';
      try {
        const response = await target.fetch(`${target.url}/rest/v1/rpc/staff_can`, {
          method: 'POST',
          headers: {
            apikey: target.anonKey,
            authorization: `Bearer ${token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ p_permission: 'copilot.read' }),
          signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
        });
        if (response.status === 401) return 'unauthorized';
        if (!response.ok) return 'forbidden';
        const allowed: unknown = await response.json();
        return allowed === true ? 'allowed' : 'forbidden';
      } catch {
        return 'forbidden';
      }
    },
  };
}
