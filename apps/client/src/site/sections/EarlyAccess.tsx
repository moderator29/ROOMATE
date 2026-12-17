/**
 * Early access: an email box that joins the list through `api/waitlist.ts`.
 * The address counts once the link in the mail is opened; that link comes
 * back here as `#s-early-confirmed` or `#s-early-expired`.
 */

import { useState, type FormEvent } from 'react';
import { cx } from '../../ui/cx.ts';
import { Check, ChevronRight, Mail } from '../../ui/icons/site.ts';
import { EARLY } from '../copy/sections.ts';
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

export function EarlyAccess(): React.JSX.Element {
  const [state, setState] = useState<State>(arrived);
  const [email, setEmail] = useState('');

  const send = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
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
  const note =
    state === 'sent'
      ? EARLY.sent
      : state === 'confirmed'
        ? EARLY.confirmed
        : state === 'expired'
          ? EARLY.expired
          : state === 'bad'
            ? EARLY.bad
            : state === 'failed'
              ? EARLY.failed
              : null;

  return (
    <section id="s-early" className={shared.section} aria-labelledby="early-title">
      <div className={cx(shared.inner, styles.wrap)}>
        <SectionHead
          id="early-title"
          number={EARLY.number}
          kicker={EARLY.kicker}
          title={EARLY.title}
          lede={EARLY.lede}
        />
        {done ? (
          <p className={styles.done} role="status" data-testid="site-early-done">
            <Check size={20} />
            {note}
          </p>
        ) : (
          <form
            className={styles.form}
            onSubmit={(event) => {
              void send(event);
            }}
            noValidate
          >
            <label className={styles.field}>
              <span className={styles.label}>{EARLY.label}</span>
              <Mail size={18} className={styles.icon} />
              <input
                className={styles.input}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={EARLY.placeholder}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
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
              {state === 'sending' ? EARLY.sending : state === 'failed' ? EARLY.retry : EARLY.join}
              <ChevronRight size={16} />
            </button>
          </form>
        )}
        <p
          id="early-note"
          className={cx(styles.note, state === 'bad' && styles.warn)}
          role="status"
        >
          {done ? null : note}
        </p>
        <SiteLink href="/privacy" className={styles.privacy}>
          {EARLY.privacy}
        </SiteLink>
      </div>
    </section>
  );
}
