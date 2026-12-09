/**
 * The chat's links to the connection, mounted once inside the flat.
 *
 * Three jobs: quick lines arrive as simulation events, so they are picked
 * out of that stream here; the player's own two switches are pushed up to
 * the server whenever they connect or change them, so the server can stop
 * what they turned off before it leaves; and a refusal for a chat intent
 * becomes a short line in the sheet.
 */

import { useEffect } from 'react';
import { useNet } from '../../net/NetProvider.tsx';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { hearSay } from './feed.ts';
import { refusalLine } from './refusals.ts';
import { stopAllVoice } from './voicePlayer.ts';

export function useChatWiring(): void {
  const net = useNet();
  const status = useNetStore((s) => s.status);
  const prefs = useChatStore((s) => s.prefs);
  const refused = useNetStore((s) => s.refused);

  useEffect(
    () =>
      net.onSimEvent((event) => {
        if (event.kind !== 'say') return;
        hearSay(event.by, event.phraseId, useNetStore.getState().selfId);
      }),
    [net],
  );

  useEffect(() => {
    if (status !== 'connected') return;
    net.connection.sendChatPrefs(prefs);
    if (!prefs.voice) stopAllVoice();
  }, [net, status, prefs]);

  useEffect(() => {
    if (refused === null) return;
    const line = refusalLine(refused);
    if (line === null) return;
    useChatStore.getState().setNotice(line);
    useNetStore.getState().setRefused(null);
  }, [refused]);
}
