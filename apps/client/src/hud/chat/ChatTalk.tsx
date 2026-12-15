/**
 * The talking half of the sheet: the history, the quick lines, and the line
 * you write or record.
 *
 * The composer sits at the bottom where a thumb already is, and the quick
 * lines sit just above it in one row that scrolls sideways — a phone on its
 * side has 390 pixels of height and the history needs most of them. While a
 * voice note records, the quick lines give their row to the strip that says
 * so, with the clock running and how to cancel.
 */

import { useCallback, useState } from 'react';
import { Send } from '../../ui/icons/index.ts';
import { CHAT_GUARD, PHRASES, tc } from '@roomate/content';
import { phraseIdSchema, type PhraseId } from '@roomate/shared';
import { Button, Chip } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { useNetStore } from '../../net/store.ts';
import { ChatHistory } from './ChatHistory.tsx';
import { RecordButton, type RecordPhase } from './RecordButton.tsx';
import { useChatStore } from './chatStore.ts';
import styles from './chat.module.css';

/** The phrasebook as quick lines, with each id checked against the wire's own list. */
const QUICK = PHRASES.flatMap((phrase) => {
  const id = phraseIdSchema.safeParse(phrase.id);
  return id.success ? [{ id: id.data, line: phrase.line }] : [];
});

export function ChatTalk(): React.JSX.Element {
  const net = useNet();
  const connected = useNetStore((s) => s.status === 'connected');
  const notice = useChatStore((s) => s.notice);
  const setNotice = useChatStore((s) => s.setNotice);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState<{ phase: RecordPhase; elapsedMs: number }>({
    phase: 'idle',
    elapsedMs: 0,
  });

  const send = (): void => {
    const text = draft.trim();
    if (text.length === 0) {
      setNotice(tc('chat.empty.line'));
      return;
    }
    net.connection.sendChat(text);
    setDraft('');
    setNotice(null);
  };

  const say = (id: PhraseId): void => {
    net.connection.sendSay(id);
    setNotice(null);
  };

  const onPhase = useCallback((next: RecordPhase, elapsedMs: number) => {
    setPhase((current) =>
      current.phase === next && Math.abs(current.elapsedMs - elapsedMs) < 50
        ? current
        : { phase: next, elapsedMs },
    );
  }, []);

  const live = phase.phase === 'recording' || phase.phase === 'cancelling';
  const seconds = Math.min(CHAT_GUARD.voiceMaxMs, phase.elapsedMs) / 1000;

  return (
    <div className={styles.talk}>
      <ChatHistory />

      {notice === null ? null : (
        <p className={styles.notice} role="status" data-testid="chat-notice">
          {notice}
        </p>
      )}

      {live ? (
        <div
          className={cx(styles.strip, phase.phase === 'cancelling' && styles.stripCancel)}
          role="status"
          data-testid="chat-recording"
        >
          <span className={styles.stripDot} aria-hidden="true" />
          <span className={styles.stripText}>
            {phase.phase === 'cancelling' ? tc('voice.cancel.armed') : tc('voice.recording')}
          </span>
          <span className={styles.stripClock}>{seconds.toFixed(1)}s</span>
          <span
            className={styles.stripBar}
            style={{ transform: `scaleX(${String(seconds / (CHAT_GUARD.voiceMaxMs / 1000))})` }}
            aria-hidden="true"
          />
        </div>
      ) : (
        <div className={styles.quick} role="group" aria-label={tc('chat.quick')}>
          {QUICK.map((phrase) => (
            <Chip
              key={phrase.id}
              onClick={() => say(phrase.id)}
              disabled={!connected}
              feedback="tap"
              testId={`chat-quick-${phrase.id}`}
            >
              {phrase.line}
            </Chip>
          ))}
        </div>
      )}

      <form
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <input
          className={styles.input}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={CHAT_GUARD.textMaxChars}
          placeholder={tc('chat.field')}
          aria-label={tc('chat.field')}
          enterKeyHint="send"
          autoComplete="off"
          spellCheck
          disabled={!connected}
          data-testid="chat-input"
        />
        <Button
          type="submit"
          size="m"
          icon={<Send size={18} aria-hidden />}
          ariaLabel={tc('chat.send')}
          disabled={!connected || draft.trim().length === 0}
          feedback="confirm"
          testId="chat-send"
        >
          {tc('chat.send')}
        </Button>
        <RecordButton
          disabled={!connected}
          onPhase={onPhase}
          onNotice={setNotice}
          onClip={(clip) => {
            net.connection.sendVoice(clip);
            setNotice(tc('voice.sent'));
          }}
        />
      </form>
    </div>
  );
}
