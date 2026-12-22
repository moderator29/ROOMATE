/**
 * Half past eleven: the doorbell panel at No. 14.
 *
 * The neighbours' bells can be rung, which was a mistake. The last one has
 * no name yet: typing an email writes yours on it, and ringing it joins the
 * list through `api/waitlist.ts`. The address counts once the link in the
 * mail is opened; that link comes back here as `#s-early-confirmed` or
 * `#s-early-expired`.
 */

import { useState, type FormEvent } from 'react';
import { cx } from '../../ui/cx.ts';
import { EARLY } from '../copy/story.ts';
import { SiteLink } from '../SiteLink.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './early.module.css';

type State = 'idle' | 'sending' | 'sent' | 'bad' | 'failed' | 'confirmed' | 'expired';

const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function arrived(): State {
  const hash = window.location.hash;
  if (hash === '#s-early-confirmed') return 'confirmed';
  if (hash === '#s-early-expired') return 'expired';
  return 'idle';
}

const NOTE: Readonly<Record<State, string | null>> = {
  idle: null,
  sending: null,
  sent: EARLY.sent,
  bad: EARLY.bad,
  failed: EARLY.failed,
  confirmed: EARLY.confirmed,
  expired: EARLY.expired,
};

export function EarlyAccess(): React.JSX.Element {
  const [state, setState] = useState<State>(arrived);
  const [email, setEmail] = useState('');
  const [rung, setRung] = useState<string | null>(null);

  const send = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setRung(null);
    if (!LOOKS_LIKE_EMAIL.test(email.trim())) {
      setState('bad');
      return;
    }
    setState('sending');
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, source: 'early-access' }),
      });
      if (response.status === 400) setState('bad');
      else setState(response.ok ? 'sent' : 'failed');
    } catch {
      setState('failed');
    }
  };

  const done = state === 'sent' || state === 'confirmed';
  const answer = EARLY.bells.find((bell) => bell.id === rung)?.answer;
  const name = email.trim().split('@')[0] ?? '';

  return (
    <section
      id="s-early"
      className={cx(shared.section, styles.porch)}
      aria-labelledby="early-title"
    >
      <div className={cx(shared.inner, styles.wrap)}>
        <div>
          <SectionHead id="early-title" title={EARLY.title} lede={EARLY.lede} />
          <SiteLink href="/privacy" className={styles.privacy}>
            {EARLY.privacy}
          </SiteLink>
        </div>

        <div className={styles.door}>
          <span className={styles.lamp} aria-hidden="true" />
          <div className={styles.panel}>
            {EARLY.bells.map((bell) => (
              <button
                key={bell.id}
                type="button"
                className={cx(styles.row, rung === bell.id && styles.rung)}
                onClick={() => {
                  setRung(bell.id);
                }}
                data-testid={`site-bell-${bell.id}`}
              >
                <span className={styles.name}>{bell.name}</span>
                <span className={styles.bell} aria-hidden="true" />
              </button>
            ))}
            <p className={cx(styles.row, styles.yours, done && styles.home)} aria-hidden="true">
              <span className={styles.name}>{name === '' ? EARLY.yours : name}</span>
              <span className={styles.bell} />
            </p>

            <p
              id="early-note"
              className={cx(styles.note, state === 'bad' && styles.warn)}
              role="status"
              data-testid={done ? 'site-early-done' : undefined}
            >
              {answer ?? NOTE[state] ?? EARLY.hint}
            </p>

            {done ? null : (
              <form
                className={styles.form}
                onSubmit={(event) => {
                  void send(event);
                }}
                noValidate
              >
                <label className={styles.field}>
                  <span className={styles.label}>{EARLY.label}</span>
                  <input
                    className={styles.input}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder={EARLY.placeholder}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setRung(null);
                      if (state === 'bad') setState('idle');
                    }}
                    aria-invalid={state === 'bad'}
                    aria-describedby="early-note"
                    data-testid="site-early-email"
                  />
                </label>
                <button
                  type="submit"
                  className={styles.join}
                  disabled={state === 'sending'}
                  data-testid="site-early-join"
                >
                  {state === 'sending'
                    ? EARLY.sending
                    : state === 'failed'
                      ? EARLY.retry
                      : EARLY.join}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
