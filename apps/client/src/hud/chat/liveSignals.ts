/**
 * The hand-off between the connection and live voice: signals from other
 * players, and the ICE servers the server said to use.
 *
 * A tiny register rather than a prop, because the connection lives in the
 * provider and live voice lives in the flat's own tree, and neither should
 * have to know how the other is mounted.
 */

import { LIVE_VOICE } from '@roomate/content';
import type { IceServers, RtcSignal } from '@roomate/shared';

type Listener = (signal: RtcSignal) => void;

const listeners = new Set<Listener>();

/** Public STUN until the server says otherwise. */
let servers: RTCIceServer[] = [{ urls: [...LIVE_VOICE.stunUrls] }];

export const liveSignals = {
  emit(signal: RtcSignal): void {
    for (const listener of listeners) listener(signal);
  },
  listen(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setIceServers(next: IceServers): void {
    servers = next.servers.map((server) => ({
      urls: [...server.urls],
      ...(server.username === undefined ? {} : { username: server.username }),
      ...(server.credential === undefined ? {} : { credential: server.credential }),
    }));
  },
  iceServers(): RTCIceServer[] {
    return servers;
  },
};
