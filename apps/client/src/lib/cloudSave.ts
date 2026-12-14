/**
 * The cloud save: this device's save, copied to the player's own
 * `save_states` row, and never quietly over the top of a newer one.
 *
 * A save is the set of `roomate.<name>.v<N>` files in localStorage (the
 * same files `state/wipe.ts` deletes). This packs them into the row's
 * `state` blob, with the level and day beside it for the leaderboard, and
 * unpacks them on another device.
 *
 * Writes are compare-and-swap on `updated_at`, which the database sets
 * (`save_states_touch_updated_at`): an update names the row as this device
 * last saw it, and if another device saved in between the update touches
 * nothing and the player is asked which save to keep. No timer and no
 * clock on this device decides between two saves.
 *
 * Pure apart from the Supabase calls; the store in `state/cloudSave.ts`
 * holds the states a screen draws.
 */

import { z } from 'zod';
import { levelFor } from '@roomate/sim';
import type { Json } from './database.types.ts';
import { supabase } from './supabase.ts';
import { isNetworkError, type DbError } from './support.ts';

/** The files a save is made of. The read marks and the sync marker stay on this device. */
const SAVE_KEY = /^roomate\.[a-z]+\.v\d+$/;
const DEVICE_ONLY: ReadonlySet<string> = new Set(['roomate.help.v1', 'roomate.cloud.v1']);

export interface Snapshot {
  readonly v: 1;
  readonly keys: Readonly<Record<string, string>>;
}

export interface SaveSummary {
  readonly level: number;
  readonly day: number;
}

const snapshotSchema = z.object({
  v: z.literal(1),
  keys: z.record(z.string().regex(SAVE_KEY), z.string()),
});

/** Every save file on this device, sorted, so two equal saves read the same. */
export function takeSnapshot(storage: Storage): Snapshot {
  const names: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const name = storage.key(i);
    if (name !== null && SAVE_KEY.test(name) && !DEVICE_ONLY.has(name)) names.push(name);
  }
  names.sort();
  const keys: Record<string, string> = {};
  for (const name of names) {
    const value = storage.getItem(name);
    if (value !== null) keys[name] = value;
  }
  return { v: 1, keys };
}

/** Replace this device's save with `snapshot`. Device-only files are left alone. */
export function restoreSnapshot(storage: Storage, snapshot: Snapshot): void {
  const old: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const name = storage.key(i);
    if (name !== null && SAVE_KEY.test(name) && !DEVICE_ONLY.has(name)) old.push(name);
  }
  for (const name of old) storage.removeItem(name);
  for (const [name, value] of Object.entries(snapshot.keys)) storage.setItem(name, value);
}

/** A short fingerprint of a snapshot: has this save changed since it was synced? */
export function fingerprint(snapshot: Snapshot): string {
  const text = JSON.stringify(snapshot.keys);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${hash.toString(16).padStart(8, '0')}-${String(text.length)}`;
}

function readJson(raw: string | undefined): unknown {
  if (raw === undefined) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** The level and day a snapshot holds, read the way the game reads them. */
export function summarise(snapshot: Snapshot): SaveSummary {
  const profile = z
    .object({ xp: z.number().int().nonnegative() })
    .safeParse(readJson(snapshot.keys['roomate.profile.v2']));
  const flat = z
    .object({ clock: z.object({ day: z.number().int().min(1) }) })
    .safeParse(readJson(snapshot.keys['roomate.flat.v1']));
  return {
    level: Math.min(999, levelFor(profile.success ? profile.data.xp : 0)),
    day: flat.success ? flat.data.clock.day : 1,
  };
}

function xpOf(snapshot: Snapshot): number {
  const profile = z
    .object({ xp: z.number().int().nonnegative() })
    .safeParse(readJson(snapshot.keys['roomate.profile.v2']));
  return profile.success ? profile.data.xp : 0;
}

export interface RemoteSave {
  readonly updatedAt: string;
  readonly snapshot: Snapshot | null;
  readonly summary: SaveSummary;
}

export type CloudFailure = 'unconfigured' | 'signedout' | 'offline' | 'failed';

export type CloudResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly failure: CloudFailure };

function failure(error: DbError | null): { ok: false; failure: CloudFailure } {
  if (error !== null && isNetworkError(error)) return { ok: false, failure: 'offline' };
  return { ok: false, failure: 'failed' };
}

async function signedInId(): Promise<CloudResult<string>> {
  const client = supabase();
  if (client === null) return { ok: false, failure: 'unconfigured' };
  const session = await client.auth.getSession();
  const id = session.data.session?.user.id;
  return id === undefined ? { ok: false, failure: 'signedout' } : { ok: true, value: id };
}

const rowSchema = z.object({
  updated_at: z.string(),
  level: z.number().int(),
  day: z.number().int(),
  state: z.unknown(),
});

/** This account's cloud save, or null when it has none yet. */
export async function readRemote(): Promise<CloudResult<RemoteSave | null>> {
  const me = await signedInId();
  if (!me.ok) return me;
  const client = supabase();
  if (client === null) return { ok: false, failure: 'unconfigured' };
  const { data, error } = await client
    .from('save_states')
    .select('updated_at, level, day, state')
    .eq('profile_id', me.value)
    .maybeSingle();
  if (error !== null) return failure(error);
  if (data === null) return { ok: true, value: null };
  const row = rowSchema.safeParse(data);
  if (!row.success) return failure(null);
  const snapshot = snapshotSchema.safeParse(row.data.state);
  return {
    ok: true,
    value: {
      updatedAt: row.data.updated_at,
      snapshot: snapshot.success ? snapshot.data : null,
      summary: { level: row.data.level, day: row.data.day },
    },
  };
}

/**
 * What a write may land on: no row yet (an insert), the row as this device
 * last saw it (`updated_at`), or whatever is there, for a player who chose
 * this device's save.
 */
export type WriteGuard =
  | { readonly kind: 'new' }
  | { readonly kind: 'seen'; readonly at: string }
  | { readonly kind: 'any' };

/**
 * Write `snapshot` as this account's save. Resolves the new `updated_at`,
 * or `null` when the guard did not hold: somebody saved in between.
 */
export async function writeRemote(
  snapshot: Snapshot,
  guard: WriteGuard,
): Promise<CloudResult<string | null>> {
  const me = await signedInId();
  if (!me.ok) return me;
  const client = supabase();
  if (client === null) return { ok: false, failure: 'unconfigured' };
  const summary = summarise(snapshot);
  const fields = {
    level: summary.level,
    xp: xpOf(snapshot),
    day: summary.day,
    state: snapshot as unknown as Json,
  };

  if (guard.kind === 'new') {
    const { data, error } = await client
      .from('save_states')
      .insert({ profile_id: me.value, ...fields })
      .select('updated_at')
      .maybeSingle();
    // A row already there means another device got in first: ask, never overwrite.
    if (error !== null) return error.code === '23505' ? { ok: true, value: null } : failure(error);
    const stamp = z.object({ updated_at: z.string() }).safeParse(data);
    return stamp.success ? { ok: true, value: stamp.data.updated_at } : failure(null);
  }

  let update = client.from('save_states').update(fields).eq('profile_id', me.value);
  if (guard.kind === 'seen') update = update.eq('updated_at', guard.at);
  const { data, error } = await update.select('updated_at');
  if (error !== null) return failure(error);
  const rows = z.array(z.object({ updated_at: z.string() })).safeParse(data);
  if (!rows.success) return failure(null);
  const first = rows.data[0];
  return { ok: true, value: first === undefined ? null : first.updated_at };
}
