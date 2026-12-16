import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { t, type CopyId } from '@roomate/content';
import { ShieldCheck } from '../ui/icons/index.ts';
import { Wordmark, cx } from '../ui/index.ts';
import { useDismissable } from '../ui/useDismissable.ts';
import { usePresence } from '../ui/usePresence.ts';
import { accountsConfigured } from '../lib/supabase.ts';
import { useFlow, type FlowStep } from './flow.ts';
import { CodeStep } from './steps/CodeStep.tsx';
import { ForgotStep } from './steps/ForgotStep.tsx';
import { NewPasswordStep } from './steps/NewPasswordStep.tsx';
import { SigninStep } from './steps/SigninStep.tsx';
import { SignupStep } from './steps/SignupStep.tsx';
import { UsernameStep } from './steps/UsernameStep.tsx';
import { WelcomeStep } from './steps/WelcomeStep.tsx';
import styles from './account.module.css';

/** Must match the exit animation in account.module.css. */
const EXIT_MS = 180;

export interface AccountCardProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Which screen opens first. */
  readonly start?: 'welcome' | 'signin' | 'signup' | 'username';
  /**
   * The gate before the game: no "Not now", no Escape, nothing behind it to
   * go back to. Every player has an account before playing.
   */
  readonly required?: boolean;
}

const HEADINGS: Readonly<Record<Exclude<FlowStep, 'done'>, readonly [CopyId, CopyId]>> = {
  welcome: ['account.welcome.title', 'account.welcome.line'],
  signup: ['account.signup.title', 'account.signup.line'],
  code: ['account.code.title', 'account.code.line'],
  username: ['account.username.title', 'account.username.line'],
  signin: ['account.signin.title', 'account.signin.line'],
  forgot: ['account.forgot.title', 'account.forgot.line'],
  newpass: ['account.newpass.title', 'account.newpass.line'],
};

function Step({ step }: { readonly step: FlowStep }): React.JSX.Element | null {
  switch (step) {
    case 'welcome':
      return <WelcomeStep />;
    case 'signup':
      return <SignupStep />;
    case 'code':
      return <CodeStep />;
    case 'username':
      return <UsernameStep />;
    case 'signin':
      return <SigninStep />;
    case 'forgot':
      return <ForgotStep />;
    case 'newpass':
      return <NewPasswordStep />;
    case 'done':
      return null;
  }
}

/**
 * The way into ROOMATE: welcome, sign up, the emailed code, the username,
 * sign in and a forgotten password.
 *
 * Built for a phone held sideways, which is 390 pixels tall, so it is two
 * columns rather than one tall stack: the game's name, the step's title and
 * one line of why on the left, the form on the right, and the whole card
 * inside the safe area on both sides because in landscape the notch is on a
 * side. Nothing slides up from the bottom.
 *
 * It is a card over the screen rather than a route, so the landing page and
 * the Den can open it where they stand; the game opens it `required`, as
 * the gate every player passes once.
 */
export function AccountCard({
  open,
  onClose,
  start = 'welcome',
  required = false,
}: AccountCardProps): React.JSX.Element | null {
  const step = useFlow((s) => s.step);
  const purpose = useFlow((s) => s.purpose);
  const email = useFlow((s) => s.email);
  const restart = useFlow((s) => s.restart);

  /*
   * One stable close for the whole time the card is open. The dismiss hook
   * re-runs (and moves focus) whenever its callback changes, so an inline
   * arrow from a parent would pull focus out of the box being typed in on
   * every render.
   */
  const latestClose = useRef(onClose);
  latestClose.current = onClose;
  const close = useCallback(() => {
    latestClose.current();
  }, []);
  const dismiss = useCallback(() => {
    if (!required) latestClose.current();
  }, [required]);

  const panel = useDismissable(open, dismiss);
  const { mounted, state } = usePresence(open, EXIT_MS);

  useEffect(() => {
    if (open) restart(start);
  }, [open, start, restart]);

  useEffect(() => {
    if (open && step === 'done') close();
  }, [open, step, close]);

  if (!mounted) return null;
  const leaving = state === 'leaving';
  const shown: Exclude<FlowStep, 'done'> = step === 'done' ? 'username' : step;
  const [titleId, lineId] = HEADINGS[shown];
  const heading = t(titleId);
  const line =
    shown === 'code'
      ? purpose === 'signup'
        ? t(lineId, { email })
        : t('account.code.lineReset')
      : t(lineId);

  /*
   * Drawn on the body rather than where it is written: a transformed
   * ancestor makes `position: fixed` resolve against it, and a card that
   * owns the screen has to be over everything.
   */
  return createPortal(
    <div
      className={cx(styles.scrim, required && styles.scrimSolid, leaving && styles.scrimOut)}
      data-testid="account-scrim"
    >
      <div
        className={cx(styles.card, leaving && styles.cardOut)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-heading"
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        data-testid="account-card"
        data-step={shown}
      >
        <aside className={styles.aside}>
          <Wordmark width={150} compact />
          <h2 className={styles.heading} id="account-heading" key={`h-${shown}`}>
            {heading}
          </h2>
          <p className={styles.line} data-testid="account-line">
            {line}
          </p>
          {shown === 'signup' || shown === 'newpass' ? (
            <p className={styles.safe}>
              <ShieldCheck size={16} strokeWidth={2.4} aria-hidden />
              {t('account.strength.short')}
            </p>
          ) : null}
          {required || shown === 'username' ? null : (
            <button
              type="button"
              className={cx(styles.link, styles.close)}
              onClick={close}
              data-testid="account-close"
            >
              {t('account.action.close')}
            </button>
          )}
        </aside>

        <div className={styles.body} key={shown}>
          {accountsConfigured ? (
            <Step step={shown} />
          ) : (
            <p className={styles.refusal} role="alert" data-testid="account-refusal">
              {t('account.error.unconfigured')}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
