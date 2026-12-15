/**
 * The floor, stated, and the player's own switches.
 *
 * `docs/FEEL.md` section 12 asks that the safety under open messaging be
 * said, not just built. This is where the player reads it: what reaches
 * them, what is stopped, what is kept, and who they have muted.
 */

import { ShieldCheck } from '../../ui/icons/index.ts';
import { tc } from '@roomate/content';
import { Button, Toggle } from '../../ui/index.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { useLiveVoiceOn } from './livePrefs.ts';
import { nameOf } from './names.ts';
import styles from './chat.module.css';

const FLOOR = [
  'safety.floor.one',
  'safety.floor.two',
  'safety.floor.three',
  'safety.floor.live',
  'safety.floor.four',
] as const;

export function ChatSafety(): React.JSX.Element {
  const net = useNet();
  const prefs = useChatStore((s) => s.prefs);
  const setPrefs = useChatStore((s) => s.setPrefs);
  const liveOn = useLiveVoiceOn();
  const muted = useNetStore((s) => s.muted);
  // Read so a leaver's name is redrawn.
  useNetStore((s) => s.roommates);

  return (
    <div className={styles.safety} data-testid="chat-safety">
      <Toggle
        label={tc('safety.hear.text')}
        hint={tc('safety.hear.text.hint')}
        checked={prefs.text}
        onChange={(text) => setPrefs({ ...prefs, text })}
        testId="chat-hear-text"
      />
      <Toggle
        label={tc('safety.hear.voice')}
        hint={tc('safety.hear.voice.hint')}
        checked={prefs.voice}
        onChange={(voice) => setPrefs({ ...prefs, voice })}
        testId="chat-hear-voice"
      />
      <Toggle
        label={tc('safety.hear.live')}
        hint={tc('safety.hear.live.hint')}
        checked={liveOn}
        /*
         * Moving this switch is the player's own answer, so it is recorded as
         * one: from here on the place's default (off in public) no longer
         * speaks for them, either way.
         */
        onChange={(live) => setPrefs({ ...prefs, live, liveChosen: true })}
        testId="chat-hear-live"
      />

      <h3 className={styles.subhead}>{tc('safety.muted')}</h3>
      {muted.length === 0 ? (
        <p className={styles.quiet}>{tc('safety.muted.none')}</p>
      ) : (
        <ul className={styles.mutedList}>
          {muted.map((id) => (
            <li key={id} className={styles.mutedRow}>
              <span>{nameOf(id)}</span>
              <Button
                variant="ghost"
                size="s"
                onClick={() => {
                  useNetStore.getState().unmute(id);
                  net.connection.sendMute(id, false);
                }}
              >
                {tc('person.unmute')}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ul className={styles.floor}>
        {FLOOR.map((id) => (
          <li key={id}>
            <ShieldCheck size={18} aria-hidden />
            {tc(id)}
          </li>
        ))}
      </ul>
    </div>
  );
}
