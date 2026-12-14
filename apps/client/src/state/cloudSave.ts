/**
 * The cloud save, as a screen draws it: saved, saving, offline, signed out,
 * not set up, failed, and a conflict that waits for the player.
 *
 * The marker (`roomate.cloud.v1`) remembers the cloud row as this device
 * last saw it and the fingerprint of what was sent. From those two:
 *
 * - cloud unchanged, device unchanged: nothing to do, **saved**;
 * - cloud unchanged, device changed: send it, compare-and-swap, **saved**;
 * - cloud changed, device unchanged: another device played on, **conflict**
 *   (the player picks; this device never loads a save under a running game
 *   on its own);
 * - both changed, or a first sync on a device that already has a save
 *   while the cloud has one too: **conflict**.
 *
 * The marker is cleared by the wipe, so a new raccoon on this device meets
 * the cloud's old one as a conflict rather than silently replacing it.
 */

import { create } from 'zustand';
import { z } from 'zod';
import {
  fingerprint,
  readRemote,
  restoreSnapshot,
  summarise,
  takeSnapshot,
  writeRemote,
  type CloudFailure,
  type SaveSummary,
} from '../lib/cloudSave.ts';

const STORAGE_KEY = 'roomate.cloud.v1';

const markerSchema = z.object({
  /** The cloud row's `updated_at` when this device last synced. */
  syncedAt: z.string(),
  /** What this device sent or loaded then. */
  print: z.string(),
});

type Marker = z.infer<typeof markerSchema>;

function readMarker(): Marker | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = markerSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeMarker(marker: Marker): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(marker));
  } catch {
    // A browser that refuses storage cannot keep a save to sync either.
  }
}

export type CloudState =
  | { readonly status: 'idle' }
  | { readonly status: 'syncing' }
  | { readonly status: 'saved'; readonly at: string }
  | {
      readonly status: 'conflict';
      readonly device: SaveSummary;
      readonly cloud: SaveSummary;
      readonly cloudAt: string;
    }
  | { readonly status: CloudFailure };

export interface CloudSaveStore {
  readonly state: CloudState;
  /** Compare this device with the cloud and save if that is safe. */
  readonly sync: () => Promise<void>;
  /** The player chose this device's save: it replaces the cloud's. */
  readonly keepDevice: () => Promise<void>;
  /**
   * The player chose the cloud's save: it replaces this device's. Resolves
   * true once the files are in place; the caller reloads the game.
   */
  readonly useCloud: () => Promise<boolean>;
  readonly reset: () => void;
}

export const useCloudSave = create<CloudSaveStore>((set, get) => ({
  state: { status: 'idle' },

  sync: async () => {
    if (get().state.status === 'syncing') return;
    set({ state: { status: 'syncing' } });
    const remote = await readRemote();
    if (!remote.ok) {
      set({ state: { status: remote.failure } });
      return;
    }
    const snapshot = takeSnapshot(window.localStorage);
    const print = fingerprint(snapshot);
    const marker = readMarker();
    const cloud = remote.value;

    if (cloud === null) {
      const wrote = await writeRemote(snapshot, { kind: 'new' });
      if (!wrote.ok) {
        set({ state: { status: wrote.failure } });
        return;
      }
      if (wrote.value === null) {
        // Another device saved first, between the read and the write.
        await get().sync();
        return;
      }
      writeMarker({ syncedAt: wrote.value, print });
      set({ state: { status: 'saved', at: wrote.value } });
      return;
    }

    const cloudMoved = marker === null || marker.syncedAt !== cloud.updatedAt;
    if (cloudMoved) {
      set({
        state: {
          status: 'conflict',
          device: summarise(snapshot),
          cloud: cloud.summary,
          cloudAt: cloud.updatedAt,
        },
      });
      return;
    }

    if (print === marker.print) {
      set({ state: { status: 'saved', at: cloud.updatedAt } });
      return;
    }
    const wrote = await writeRemote(snapshot, { kind: 'seen', at: cloud.updatedAt });
    if (!wrote.ok) {
      set({ state: { status: wrote.failure } });
      return;
    }
    if (wrote.value === null) {
      // Somebody saved between our read and our write.
      set({ state: { status: 'idle' } });
      await get().sync();
      return;
    }
    writeMarker({ syncedAt: wrote.value, print });
    set({ state: { status: 'saved', at: wrote.value } });
  },

  keepDevice: async () => {
    set({ state: { status: 'syncing' } });
    const snapshot = takeSnapshot(window.localStorage);
    const remote = await readRemote();
    if (!remote.ok) {
      set({ state: { status: remote.failure } });
      return;
    }
    const wrote = await writeRemote(
      snapshot,
      remote.value === null ? { kind: 'new' } : { kind: 'any' },
    );
    if (!wrote.ok || wrote.value === null) {
      set({ state: { status: wrote.ok ? 'failed' : wrote.failure } });
      return;
    }
    writeMarker({ syncedAt: wrote.value, print: fingerprint(snapshot) });
    set({ state: { status: 'saved', at: wrote.value } });
  },

  useCloud: async () => {
    set({ state: { status: 'syncing' } });
    const remote = await readRemote();
    if (!remote.ok) {
      set({ state: { status: remote.failure } });
      return false;
    }
    const cloud = remote.value;
    if (cloud === null || cloud.snapshot === null) {
      set({ state: { status: 'failed' } });
      return false;
    }
    restoreSnapshot(window.localStorage, cloud.snapshot);
    writeMarker({ syncedAt: cloud.updatedAt, print: fingerprint(cloud.snapshot) });
    set({ state: { status: 'saved', at: cloud.updatedAt } });
    return true;
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing stored, nothing to clear.
    }
    set({ state: { status: 'idle' } });
  },
}));
