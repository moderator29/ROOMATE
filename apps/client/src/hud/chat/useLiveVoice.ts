/**
 * Live voice, mounted once inside the flat: the manager, kept in step with
 * the roster, the mutes, the setting and the microphone switch.
 */

import { useEffect, useRef } from 'react';
import { NET } from '@roomate/shared';
import { useNet } from '../../net/NetProvider.tsx';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { useLiveVoiceOn } from './livePrefs.ts';
import { LiveVoice } from './liveVoice.ts';
import { useLeaving } from '../../ui/leaving.ts';

/** The live microphone stream, held here so the button and the manager share one. */
let micStream: MediaStream | null = null;

/** Ask for the microphone and start talking. Rejects if the player says no. */
export async function startLiveMic(): Promise<void> {
  if (micStream !== null) return;
  micStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  current?.setMic(micStream);
  useChatStore.getState().setMicOn(true);
}

/** Stop talking: the tracks stop, so the browser's microphone light goes off. */
export function stopLiveMic(): void {
  for (const track of micStream?.getTracks() ?? []) track.stop();
  micStream = null;
  current?.setMic(null);
  useChatStore.getState().setMicOn(false);
}

let current: LiveVoice | null = null;

export function useLiveVoice(selfAt: {
  readonly current: readonly [number, number, number];
}): void {
  const net = useNet();
  const roommates = useNetStore((s) => s.roommates);
  const selfId = useNetStore((s) => s.selfId);
  const muted = useNetStore((s) => s.muted);
  const status = useNetStore((s) => s.status);
  const enabled = useLiveVoiceOn();
  const micOn = useChatStore((s) => s.micOn);
  const manager = useRef<LiveVoice | null>(null);
  const leaving = useLeaving();

  useEffect(() => {
    /* The microphone and the calls stop the moment he goes, not when the picture has faded. */
    if (leaving) return;
    const voice = new LiveVoice({
      send: (signal) => net.connection.sendRtcSignal(signal),
      spotOf: (id) => {
        if (id === useNetStore.getState().selfId)
          return { x: selfAt.current[0], z: selfAt.current[2] };
        const sample = net.remotes.current
          .get(id)
          ?.buffer.sampleAt(performance.now() - NET.interpolationDelayMs);
        return sample === undefined ? null : { x: sample.x, z: sample.z };
      },
      onSpeaking: (ids) => useChatStore.getState().setSpeaking(ids),
    });
    manager.current = voice;
    current = voice;
    voice.setMic(micStream);
    if (new URLSearchParams(window.location.search).has('debug')) {
      Object.assign(window, { roomateLive: () => voice.snapshot() });
    }
    return () => {
      voice.dispose();
      if (current === voice) current = null;
      manager.current = null;
      stopLiveMic();
    };
  }, [net, selfAt, leaving]);

  useEffect(() => {
    manager.current?.setEnabled(enabled);
    if (!enabled) stopLiveMic();
  }, [enabled]);

  useEffect(() => {
    if (status === 'connected') net.connection.sendLiveMic(micOn);
  }, [net, status, micOn]);

  useEffect(() => {
    manager.current?.sync(
      selfId,
      roommates
        .filter((mate) => !mate.isYou && mate.connected)
        .map((mate) => ({ id: mate.sessionId, liveMic: mate.liveMic })),
      muted,
    );
  }, [roommates, selfId, muted, micOn, enabled]);
}
