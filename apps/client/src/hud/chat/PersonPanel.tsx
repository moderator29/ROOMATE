/**
 * One person's options: mute them, or report them.
 *
 * Reached in one tap from their bubble in the room or from any line of
 * theirs in the history. Muting is instant and works both ways, on this
 * screen at once and on the server a moment later. A report mutes first and
 * records the reason second, because a mute that waits for a form is a mute
 * that comes after the thing the player wanted to stop.
 */

import { useState } from 'react';
import { ArrowLeft, Flag, Volume2, VolumeX } from '../../ui/icons/index.ts';
import { REPORT_REASONS, tc } from '@roomate/content';
import { reportReasonSchema } from '@roomate/shared';
import { Button } from '../../ui/index.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { nameOf } from './names.ts';
import styles from './chat.module.css';

/** The closed list of reasons, each checked against the wire's own. */
const REASONS = REPORT_REASONS.flatMap((reason) => {
  const id = reportReasonSchema.safeParse(reason.id);
  return id.success ? [{ id: id.data, label: reason.label }] : [];
});

export interface PersonPanelProps {
  readonly sessionId: string;
}

export function PersonPanel({ sessionId }: PersonPanelProps): React.JSX.Element {
  const net = useNet();
  const muted = useNetStore((s) => s.muted.includes(sessionId));
  const closePerson = useChatStore((s) => s.closePerson);
  const setNotice = useChatStore((s) => s.setNotice);
  const [reporting, setReporting] = useState(false);
  const name = nameOf(sessionId);

  const toggleMute = (): void => {
    const store = useNetStore.getState();
    if (muted) {
      store.unmute(sessionId);
      net.connection.sendMute(sessionId, false);
      setNotice(tc('person.unmuted'));
    } else {
      store.mute(sessionId);
      net.connection.sendMute(sessionId, true);
      setNotice(tc('person.muted'));
    }
    closePerson();
  };

  return (
    <section
      className={styles.person}
      data-testid="chat-person"
      aria-label={tc('chat.who', { name })}
    >
      <header className={styles.personHead}>
        <Button
          variant="ghost"
          size="s"
          icon={<ArrowLeft size={18} aria-hidden />}
          onClick={closePerson}
          feedback="cancel"
          testId="chat-person-back"
        >
          {tc('person.back')}
        </Button>
        <span className={styles.personName}>{name}</span>
      </header>

      {reporting ? (
        <>
          <p className={styles.lead}>{tc('person.report.lead')}</p>
          <div className={styles.reasons}>
            {REASONS.map((reason) => (
              <Button
                key={reason.id}
                variant="secondary"
                block
                onClick={() => {
                  useNetStore.getState().mute(sessionId);
                  net.connection.sendReport(sessionId, reason.id);
                  setNotice(tc('person.report.done'));
                  closePerson();
                }}
                testId={`chat-report-${reason.id}`}
              >
                {reason.label}
              </Button>
            ))}
          </div>
        </>
      ) : (
        <div className={styles.personActions}>
          <Button
            variant={muted ? 'calm' : 'secondary'}
            block
            icon={muted ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
            onClick={toggleMute}
            testId="chat-mute"
          >
            {muted ? tc('person.unmute') : tc('person.mute')}
          </Button>
          <Button
            variant="danger"
            block
            icon={<Flag size={18} aria-hidden />}
            onClick={() => setReporting(true)}
            testId="chat-report"
          >
            {tc('person.report')}
          </Button>
        </div>
      )}
    </section>
  );
}
