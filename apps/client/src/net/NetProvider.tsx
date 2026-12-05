/**
 * Holds the one connection to the flat and shares it with the scene.
 *
 * Fast-moving data (positions, snapshot buffers, unacknowledged inputs) lives
 * in refs that the render loop reads directly. Slow-moving data (who is here,
 * the connection status) goes into the zustand store, which is what the
 * interface renders.
 */

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CharacterId } from '@roomate/content';
import type { MoverState } from '@roomate/sim';
import type { SimEvent } from '@roomate/shared';
import { HouseConnection, mintCodeInBrowser, type NetPlayer } from './connection.ts';
import { SnapshotBuffer } from './snapshots.ts';
import type { PendingInput } from './reconcile.ts';
import { useNetStore } from './store.ts';
import { rememberRoomInUrl } from './config.ts';

export interface RemoteRaccoon {
  readonly sessionId: string;
  name: string;
  characterId: CharacterId;
  level: number;
  readonly buffer: SnapshotBuffer;
}

export interface NetHandle {
  readonly connection: HouseConnection;
  /** Where the server says this player is. Read by the reconciler. */
  readonly authoritative: { current: MoverState & { seq: number; known: boolean } };
  /** Inputs sent but not yet acknowledged, oldest first. */
  readonly pending: { current: PendingInput[] };
  readonly remotes: { current: Map<string, RemoteRaccoon> };
  /** Listeners for simulation events: sounds, the fridge door, emote marks. */
  readonly onSimEvent: (listener: (event: SimEvent) => void) => () => void;
}

const NetContext = createContext<NetHandle | null>(null);

export function useNet(): NetHandle {
  const handle = useContext(NetContext);
  if (!handle) throw new Error('useNet must be used inside <NetProvider>');
  return handle;
}

export interface NetProviderProps {
  readonly name: string;
  readonly characterId: CharacterId;
  /** A code joins that flat; null opens a new one. */
  readonly code: string | null;
  readonly children: React.ReactNode;
}

export function NetProvider({
  name,
  characterId,
  code,
  children,
}: NetProviderProps): React.JSX.Element {
  const authoritative = useRef({ x: 0, z: 0, facing: 0, speed: 0, seq: 0, known: false });
  const pending = useRef<PendingInput[]>([]);
  const remotes = useRef(new Map<string, RemoteRaccoon>());
  const listeners = useRef(new Set<(event: SimEvent) => void>());
  const [attempt, setAttempt] = useState(0);
  // Set as soon as the connection exists; the handlers below close over it
  // rather than over the connection they belong to.
  const connectionRef = useRef<HouseConnection | null>(null);

  const store = useNetStore;

  const connection = useMemo(() => {
    return new HouseConnection({
      onStatus: (status, failure) => {
        store.getState().setStatus(status, failure);
      },
      onState: (view, receivedAt) => {
        const selfId = connectionRef.current?.sessionId ?? '';
        const seen = new Set<string>();

        for (const player of view.players) {
          seen.add(player.sessionId);
          if (player.sessionId === selfId) {
            authoritative.current = {
              x: player.x,
              z: player.z,
              facing: player.facing,
              speed: player.speed,
              seq: player.lastSeq,
              known: true,
            };
            continue;
          }
          const existing = remotes.current.get(player.sessionId);
          const raccoon: RemoteRaccoon = existing ?? {
            sessionId: player.sessionId,
            name: player.name,
            characterId: player.characterId,
            level: player.level,
            buffer: new SnapshotBuffer(),
          };
          raccoon.name = player.name;
          raccoon.characterId = player.characterId;
          raccoon.level = player.level;
          raccoon.buffer.push({
            t: receivedAt,
            x: player.x,
            z: player.z,
            facing: player.facing,
            speed: player.speed,
          });
          if (!existing) remotes.current.set(player.sessionId, raccoon);
        }

        for (const id of [...remotes.current.keys()]) {
          if (!seen.has(id)) remotes.current.delete(id);
        }

        const state = store.getState();
        state.setRoom(view.code, selfId);
        state.setFridgeOpen(view.fridge.open);
        state.setRoommates(
          view.players.map((player: NetPlayer) => ({
            sessionId: player.sessionId,
            name: player.name,
            characterId: player.characterId,
            level: player.level,
            isHost: player.isHost,
            connected: player.connected,
            isYou: player.sessionId === selfId,
          })),
        );
        if (view.code) rememberRoomInUrl(view.code);
      },
      onSimEvent: (event) => {
        for (const listener of listeners.current) listener(event);
      },
      onPing: (ms) => {
        store.getState().reportPing(ms);
      },
    });
    // A new attempt makes a fresh connection, which is what Retry means.
  }, [store, attempt]);

  connectionRef.current = connection;

  // Minted once per attempt, so React's double-mount in development joins the
  // same flat twice instead of opening two.
  const targetCode = useMemo(() => code ?? mintCodeInBrowser(), [code, attempt]);

  useEffect(() => {
    let cancelled = false;
    void connection.join({ code: targetCode, create: code === null, name, characterId }).then(() => {
      if (cancelled) void connection.leave();
    });
    return () => {
      cancelled = true;
      remotes.current.clear();
      pending.current = [];
      void connection.leave();
    };
  }, [connection, code, targetCode, name, characterId]);

  const handle = useMemo<NetHandle>(
    () => ({
      connection,
      authoritative,
      pending,
      remotes,
      onSimEvent: (listener) => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
    }),
    [connection],
  );

  // Retry comes from the error screen; bumping the attempt rebuilds everything.
  useEffect(() => {
    const retry = (): void => setAttempt((n) => n + 1);
    window.addEventListener('roomate:retry', retry);
    return () => window.removeEventListener('roomate:retry', retry);
  }, []);

  return <NetContext.Provider value={handle}>{children}</NetContext.Provider>;
}

/** Ask the provider for a fresh connection. The error screen's Retry button. */
export function requestRetry(): void {
  window.dispatchEvent(new Event('roomate:retry'));
}
