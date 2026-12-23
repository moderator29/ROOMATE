/**
 * The live microphone, in the action cluster beside the chat button.
 *
 * Off until the player taps it — a deliberate choice, every session — and
 * gold while it is on, so nobody forgets they are being heard. The first
 * tap is also when the browser asks for the microphone.
 */

import { useState } from 'react';
import { Mic, MicOff } from '../../ui/icons/index.ts';
import { tc } from '@roomate/content';
import { IconButton } from '../../ui/index.ts';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { useLiveVoiceOn } from './livePrefs.ts';
import styles from './chat.module.css';
import { startLiveMic, stopLiveMic } from './useLiveVoice.ts';

export function LiveMicButton(): React.JSX.Element {
  const micOn = useChatStore((s) => s.micOn);
  const enabled = useLiveVoiceOn();
  const connected = useNetStore((s) => s.status === 'connected');
  const [asking, setAsking] = useState(false);

  const toggle = (): void => {
    const toast = useNetStore.getState().pushToast;
    if (!enabled) {
      toast(tc('live.disabled'), 'info');
      return;
    }
    if (micOn) {
      stopLiveMic();
      toast(tc('live.stopped'), 'info');
      return;
    }
    setAsking(true);
    startLiveMic()
      .then(() => toast(tc('live.started'), 'good'))
      .catch(() => toast(tc('live.denied'), 'bad'))
      .finally(() => setAsking(false));
  };

  return (
    <span className={styles.mic} data-mic={micOn ? 'live' : 'off'}>
      <IconButton
        icon={micOn ? <Mic size={22} aria-hidden /> : <MicOff size={22} aria-hidden />}
        label={micOn ? tc('live.off') : tc('live.on')}
        onClick={toggle}
        disabled={!connected || asking}
        tone={micOn ? 'gold' : 'plain'}
        feedback={micOn ? 'close' : 'open'}
        testId="live-mic"
      />
    </span>
  );
}
