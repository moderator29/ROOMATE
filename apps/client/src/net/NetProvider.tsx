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
import type {
  EmoteMark,
  GiftId,
  InteractVerb,
  PhraseId,
  Reach,
  ReportReasonId,
  SimEvent,
} from '@roomate/shared';
import { HouseConnection, openHouse, type NetPlayer, type OpenHouse } from './connection.ts';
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

/** What the scene can do with the connection, whatever connection that is. */
export interface NetSender {
  readonly sendMove: (intent: { seq: number; x: number; z: number; run: boolean }) => void;
  readonly sendInteract: (objectId: string, verb: InteractVerb) => void;
  readonly sendEmote: (mark: EmoteMark) => void;
  readonly sendSay: (phraseId: PhraseId) => void;
  /** Who it is for and which gift. Never how much: that is the server's. */
  readonly sendGift: (to: string, giftId: GiftId) => void;
  readonly sendReach: (openTo: Reach) => void;
  readonly sendReport: (about: string, reasonId: ReportReasonId) => void;
}

export interface NetHandle {
  /** Stable across reconnects: it forwards to whichever connection is live. */
  readonly connection: NetSender;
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
  const live = useRef<HouseConnection | null>(null);
  const [attempt, setAttempt] = useState(0);

  /*
   * One house per attempt.
   *
   * Opening a flat is a request to the server now, not a roll of a die in
   * the browser, so it must happen exactly once however many times React
   * runs this component. A ref, not `useMemo`: StrictMode re-runs a memo in
   * development, which is harmless for the pure mint this replaced and not
   * harmless at all for a POST — measured, it opened two flats and left one
   * empty for the server to dispose. A ref survives the double-mount, so
   * both halves walk into the same flat.
   */
  const house = useRef<{ readonly key: number; readonly promise: Promise<OpenHouse> } | null>(null);

  /*
   * The flat this player is actually in, as the server reported it.
   *
   * A host arrives with `code` null and gets a flat; the code then goes into
   * the address bar with `history.replaceState`, which changes the address
   * bar and nothing in React, so the `code` prop stays null for as long as
   * they play. That made Retry open a *second* flat and walk the host into
   * it, abandoning the friend who was still standing in the first one.
   *
   * So the host's retry rejoins this code instead, by the same path a friend
   * takes. If the flat really has gone — everyone left and the server
   * disposed it — the join comes back with the truth, and the handler below
   * forgets the code so the next press opens a new flat rather than knocking
   * at a door that is not there.
   */
  const joined = useRef<string | null>(null);

  useEffect(() => {
    const store = useNetStore.getState();
    const connection = new HouseConnection({
      onStatus: (status, failure) => {
        if (live.current !== connection) return;
        if (failure?.kind === 'roomNotFound') joined.current = null;
        useNetStore.getState().setStatus(status, failure);
      },
      onState: (view, receivedAt) => {
        if (live.current !== connection) return;
        const selfId = connection.sessionId;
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

        const state = useNetStore.getState();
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
            coinsMinor: player.coinsMinor,
            openTo: player.openTo,
          })),
        );
        if (view.code) {
          joined.current = view.code;
          rememberRoomInUrl(view.code);
        }
      },
      onSimEvent: (event) => {
        if (live.current !== connection) return;
        for (const listener of listeners.current) listener(event);
      },
      onPing: (ms) => {
        if (live.current !== connection) return;
        useNetStore.getState().reportPing(ms);
      },
      onSocialRefused: (refused) => {
        if (live.current !== connection) return;
        useNetStore.getState().setRefused(refused);
      },
    });

    live.current = connection;
    store.setStatus('connecting');
    const rejoin = code ?? joined.current;
    if (rejoin === null) {
      if (house.current?.key !== attempt) {
        const promise = openHouse();
        /*
         * Parked, not awaited: the connection reports the failure and the
         * player gets a screen with a retry. Without this an unhandled
         * rejection would also shout in the console about a failure that is
         * already handled.
         */
        promise.catch(() => undefined);
        house.current = { key: attempt, promise };
      }
      void connection.join({ create: true, house: house.current.promise, name, characterId });
    } else {
      void connection.join({ create: false, code: rejoin, name, characterId });
    }

    return () => {
      // Each mount owns its own connection, so React's development
      // double-mount can never close the one that is actually playing.
      if (live.current === connection) live.current = null;
      remotes.current.clear();
      pending.current = [];
      // The roster belongs to the connection that is going away.
      useNetStore.getState().setRoommates([]);
      void connection.leave();
    };
  }, [attempt, code, name, characterId]);

  const handle = useMemo<NetHandle>(
    () => ({
      connection: {
        sendMove: (intent) => live.current?.sendMove(intent),
        sendInteract: (objectId, verb) => live.current?.sendInteract(objectId, verb),
        sendEmote: (mark) => live.current?.sendEmote(mark),
        sendSay: (phraseId) => live.current?.sendSay(phraseId),
        sendGift: (to, giftId) => live.current?.sendGift(to, giftId),
        sendReach: (openTo) => live.current?.sendReach(openTo),
        sendReport: (about, reasonId) => live.current?.sendReport(about, reasonId),
      },
      authoritative,
      pending,
      remotes,
      onSimEvent: (listener) => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
    }),
    [],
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
