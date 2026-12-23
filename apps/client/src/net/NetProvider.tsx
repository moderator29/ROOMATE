/**
 * Holds the one connection to the flat and shares it with the scene.
 *
 * Fast-moving data (positions, snapshot buffers, unacknowledged inputs) lives
 * in refs that the render loop reads directly. Slow-moving data (who is here,
 * the connection status) goes into the zustand store, which is what the
 * interface renders.
 */

import { roomGuestKey } from '../state/onePurse.ts';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CharacterId } from '@roomate/shared';
import type { MoverState } from '@roomate/sim';
import { useCounterOrder } from '../state/counterOrder.ts';
import { useGiftPress } from '../state/giftPress.ts';
import { plugTills, unplugTills } from './tills.ts';
import { useComedy } from '../state/comedy.ts';
import type {
  EmoteMark,
  GiftId,
  InteractVerb,
  PhraseId,
  Reach,
  ReportReasonId,
  Pose,
  PoseIntent,
  RtcSignalIntent,
  SimEvent,
  VoiceMime,
} from '@roomate/shared';
import { HouseConnection, openHouse, type NetPlayer, type OpenHouse } from './connection.ts';
import { SnapshotBuffer } from './snapshots.ts';
import type { PendingInput } from './reconcile.ts';
import { useNetStore } from './store.ts';
import { seatDesk, type SeatLine } from './seatDesk.ts';
import { rememberRoomInUrl } from './config.ts';
import { forgetChat, hearLine, hearVoice } from '../hud/chat/feed.ts';
import { usePhoneBook } from '../state/phoneBook.ts';
import { liveSignals } from '../hud/chat/liveSignals.ts';
import { ticketWire } from '../world/nightlife/tickets/ticketWire.ts';
import { useTickets } from '../world/nightlife/tickets/ticketStore.ts';
import { useNightOut } from '../world/nightlife/tickets/nightOutStore.ts';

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
  readonly sendChat: (text: string) => void;
  /** A phone message to one player; false when there is no connection to carry it. */
  readonly sendDm: (intent: { to: string; text: string; ref: string }) => boolean;
  readonly sendDmRead: (to: string, upTo: string) => void;
  readonly sendDmTyping: (to: string) => void;
  readonly sendGroup: (intent: { group: string; text: string; ref: string }) => boolean;
  readonly createGroup: (intent: { ref: string; name: string; invite: string[] }) => boolean;
  readonly inviteToGroup: (group: string, to: string) => void;
  readonly answerGroup: (group: string, join: boolean) => void;
  readonly leaveGroup: (group: string) => void;
  readonly sendVoice: (clip: { mime: VoiceMime; durationMs: number; data: Uint8Array }) => void;
  readonly sendChatPrefs: (prefs: { text: boolean; voice: boolean; live: boolean }) => void;
  readonly sendMute: (about: string, on: boolean) => void;
  readonly sendLiveMic: (on: boolean) => void;
  readonly sendRtcSignal: (signal: RtcSignalIntent) => void;
  /** Where this player's own raccoon is. Only the shipped game sends it. */
  readonly sendPose: (intent: PoseIntent) => void;
  /** Coin to the raccoon in front of you, through the server's purse. */
  readonly sendCoin: (intent: { requestId: string; to: string; amountMinor: number }) => void;
  /** A seat in a public room, from the server that keeps them. */
  readonly claim: SeatLine['claim'];
  readonly release: SeatLine['release'];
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
  /** A code joins that flat; null opens a new one. Ignored when `area` is set. */
  readonly code: string | null;
  /** A shared public place to stand in, instead of a flat. */
  readonly area?: string;
  /** Where the raccoon stands as it walks in. */
  readonly pose?: Pose;
  /**
   * No room at all: the flat played alone. The provider stays mounted, so
   * turning it on later never remounts the game under it.
   */
  readonly off?: boolean;
  /** Reads the player's Supabase token at join time, or null for a guest. */
  readonly token?: () => Promise<string | null>;
  readonly children: React.ReactNode;
}

export function NetProvider({
  name,
  characterId,
  code,
  area,
  pose,
  token,
  off = false,
  children,
}: NetProviderProps): React.JSX.Element {
  /*
   * Read through a ref so a pose that changes every frame never re-runs the
   * join: only the place, the code and the raccoon do.
   */
  const poseRef = useRef(pose);
  poseRef.current = pose;
  const tokenRef = useRef(token);
  tokenRef.current = token;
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

  /**
   * The room this provider last built a connection for.
   *
   * The effect below is rebuilt when this changes, not when `code` does, and
   * the two are the same thing except in one case: a host walks in with
   * `code` null, is given a flat, and the game hands that code straight back
   * down as a prop. That is the same flat said a different way, and reading
   * it as a new room meant leaving, forgetting everything said in it, and
   * walking back in beside a ghost of oneself (audit 2026-12-09, finding 4).
   * So the code of the flat this provider opened itself is not a change.
   *
   * Everything else still is: `area` carries its own dependency, and a code
   * that names a flat this provider did not open is a room to join.
   */
  const builtFor = useRef<string | null>(null);
  const ours =
    area === undefined && builtFor.current === null && code !== null && code === joined.current;
  if (!ours) builtFor.current = code;
  const room = builtFor.current;

  useEffect(() => {
    const store = useNetStore.getState();
    if (off) {
      store.setStatus('idle');
      return undefined;
    }
    const connection = new HouseConnection({
      onStatus: (status, failure) => {
        if (live.current !== connection) return;
        if (failure?.kind === 'roomNotFound') joined.current = null;
        plugTills(connection, { status, area });
        // A bit waiting on this player is answered through the room while there is one.
        useComedy
          .getState()
          .setAnswerer(
            'online',
            status === 'connected'
              ? (runId, choice) => connection.sendComedyChoice({ runId, choice })
              : null,
          );
        useNetStore.getState().setStatus(status, failure);
      },
      onComedyStage: (stage) => {
        if (live.current !== connection) return;
        useComedy.getState().receive(stage);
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
        state.setHolds(view.holds);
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
            liveMic: player.liveMic,
            takesCoin: player.takesCoin,
            worn: player.worn.join(' '),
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
        if (event.kind === 'gift' && event.from === connection.sessionId) {
          useGiftPress.getState().answered();
        }
      },
      onPing: (ms) => {
        if (live.current !== connection) return;
        useNetStore.getState().reportPing(ms);
      },
      onSocialRefused: (refused) => {
        if (live.current !== connection) return;
        useNetStore.getState().setRefused(refused);
        if (refused.of === 'gift') useGiftPress.getState().answered();
      },
      onChat: (line) => {
        if (live.current !== connection) return;
        hearLine(line, connection.sessionId);
      },
      onVoice: (note) => {
        if (live.current !== connection) return;
        hearVoice(note, connection.sessionId);
      },
      onRtcSignal: (signal) => {
        if (live.current !== connection) return;
        liveSignals.emit(signal);
      },
      onIceServers: (servers) => {
        if (live.current !== connection) return;
        liveSignals.setIceServers(servers);
      },
      onClaimResult: (result) => {
        if (live.current !== connection) return;
        seatDesk.answered(result);
      },
      onHoldEnded: (ended) => {
        if (live.current !== connection) return;
        seatDesk.ended(ended);
      },
      onCoinResult: (result) => {
        if (live.current !== connection) return;
        useNetStore.getState().setCoinResult(result);
      },
      onCoinReceived: (received) => {
        if (live.current !== connection) return;
        useNetStore.getState().setCoinReceived(received);
      },
      onCounterAnswer: (answer) => {
        if (live.current !== connection) return;
        useCounterOrder
          .getState()
          .settle(answer.ok ? { ok: true, ...answer.served } : { ok: false, ...answer.refused });
      },
      onTicketBought: (bought) => {
        if (live.current !== connection) return;
        useTickets.getState().receiveBought(bought);
      },
      onTicketRefused: (refused) => {
        if (live.current !== connection) return;
        useTickets.getState().receiveRefused(refused);
      },
      onDm: (message) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().dmArrived(message);
      },
      onDmAck: (ack) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().dmAcknowledged(ack);
      },
      onDmRead: (read) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().dmSeen(read);
      },
      onDmTyping: (typing) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().dmTyping(typing.by);
      },
      onGroupView: (view) => {
        if (live.current !== connection) return;
        const { code, selfId } = useNetStore.getState();
        usePhoneBook.getState().groupView(view, code, selfId);
      },
      onGroupInvited: (invite) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().groupInvited(invite, useNetStore.getState().code);
      },
      onGroupGone: (id) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().groupGone(id, useNetStore.getState().code);
      },
      onGroupMessage: (message) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().groupMessage(message, useNetStore.getState().code);
      },
      onGroupAck: (ack) => {
        if (live.current !== connection) return;
        usePhoneBook.getState().dmAcknowledged(ack);
      },
      onVenueEntered: (entered) => {
        if (live.current !== connection) return;
        useNightOut.getState().receiveEntered(entered);
      },
      onVenueRefused: (refused) => {
        if (live.current !== connection) return;
        useNightOut.getState().receiveRefused(refused);
      },
      onDrinkServed: (served) => {
        if (live.current !== connection) return;
        useNightOut.getState().receiveServed(served);
      },
      onDrinkRefused: (refused) => {
        if (live.current !== connection) return;
        useNightOut.getState().receiveDrinkRefused(refused);
      },
    });
    /* Only a flat has a purse: a shared place sells no tickets (Lane 13). */
    if (area === undefined) {
      ticketWire.plug({
        buyTicket: (eventId, requestId) => {
          if (live.current === connection) connection.sendBuyTicket(eventId, requestId);
        },
        enterVenue: (venueId, requestId, wearing) => {
          if (live.current === connection) connection.sendEnterVenue(venueId, requestId, wearing);
        },
        orderDrink: (venueId, lineId, requestId) => {
          if (live.current === connection) connection.sendOrderDrink(venueId, lineId, requestId);
        },
      });
    }

    live.current = connection;
    store.setStatus('connecting');
    const begin = async (): Promise<void> => {
      const accessToken = (await tokenRef.current?.().catch(() => null)) ?? null;
      /* Nobody signed in: this browser's guest key, so the visit has a purse that is kept. */
      const guest = accessToken === null ? await roomGuestKey() : null;
      if (live.current !== connection) return;
      const fields = {
        name,
        characterId,
        ...(poseRef.current === undefined ? {} : { pose: poseRef.current }),
        ...(accessToken === null ? {} : { accessToken }),
        ...(guest === null ? {} : { guest }),
      };
      if (area !== undefined) {
        await connection.join({ create: false, area, ...fields });
        return;
      }
      const rejoin = code ?? joined.current;
      if (rejoin === null) {
        if (house.current?.key !== attempt) {
          const promise = openHouse();
          /*
           * Parked, not awaited: the connection reports the failure and the
           * player gets a screen with a retry. Without this an unhandled
           * rejection would also shout in the console about a failure that
           * is already handled.
           */
          promise.catch(() => undefined);
          house.current = { key: attempt, promise };
        }
        await connection.join({ create: true, house: house.current.promise, ...fields });
      } else {
        await connection.join({ create: false, code: rejoin, ...fields });
      }
    };
    void begin();

    return () => {
      // Each mount owns its own connection, so React's development
      // double-mount can never close the one that is actually playing.
      if (live.current === connection) live.current = null;
      unplugTills();
      ticketWire.plug(null);
      remotes.current.clear();
      pending.current = [];
      // The roster belongs to the connection that is going away.
      useNetStore.getState().setRoommates([]);
      // And so does everything that was said in it.
      forgetChat();
      void connection.leave();
    };
    /*
     * `room`, not `code`: see `builtFor`. The join itself still reads the
     * `code` prop, so a rebuild for any other reason rejoins the right flat.
     */
  }, [attempt, room, area, off, name, characterId]);

  const handle = useMemo<NetHandle>(
    () => ({
      connection: {
        sendMove: (intent) => live.current?.sendMove(intent),
        sendInteract: (objectId, verb) => live.current?.sendInteract(objectId, verb),
        sendEmote: (mark) => live.current?.sendEmote(mark),
        sendSay: (phraseId) => live.current?.sendSay(phraseId),
        sendGift: (to, giftId) => {
          useGiftPress.getState().press(to, giftId);
        },
        sendReach: (openTo) => live.current?.sendReach(openTo),
        sendReport: (about, reasonId) => live.current?.sendReport(about, reasonId),
        sendChat: (text) => live.current?.sendChat(text),
        sendDm: (intent) => live.current?.sendDm(intent) ?? false,
        sendDmRead: (to, upTo) => live.current?.sendDmRead(to, upTo),
        sendDmTyping: (to) => live.current?.sendDmTyping(to),
        sendGroup: (intent) => live.current?.sendGroup(intent) ?? false,
        createGroup: (intent) => live.current?.createGroup(intent) ?? false,
        inviteToGroup: (group, to) => live.current?.inviteToGroup(group, to),
        answerGroup: (group, join) => live.current?.answerGroup(group, join),
        leaveGroup: (group) => live.current?.leaveGroup(group),
        sendVoice: (clip) => live.current?.sendVoice(clip),
        sendChatPrefs: (prefs) => live.current?.sendChatPrefs(prefs),
        sendMute: (about, on) => live.current?.sendMute(about, on),
        sendLiveMic: (on) => live.current?.sendLiveMic(on),
        sendRtcSignal: (signal) => live.current?.sendRtcSignal(signal),
        sendPose: (intent) => live.current?.sendPose(intent),
        sendCoin: (intent) => live.current?.sendCoin(intent),
        claim: (intent) => live.current?.claim(intent),
        release: () => live.current?.release(),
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
