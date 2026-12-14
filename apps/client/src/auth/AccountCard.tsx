import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, MailCheck, ShieldCheck } from '../ui/icons/index.ts';
import { t } from '@roomate/content';
import { Button, Wordmark, cx } from '../ui/index.ts';
import { useDismissable } from '../ui/useDismissable.ts';
import { usePresence } from '../ui/usePresence.ts';
import { AuthField } from './AuthField.tsx';
import { PASSWORD_MIN, isEmail, useSession } from './session.ts';
import styles from './account.module.css';

/** Must match the exit animation in account.module.css. */
const EXIT_MS = 180;

/** The player's name in the flat. The same two bounds the creator keeps. */
const NAME_MIN = 2;
const NAME_MAX = 14;

export interface AccountCardProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Which form opens first. Sign in, unless a screen asks for sign up. */
  readonly start?: 'signin' | 'signup';
}

type Form = 'signin' | 'signup' | 'forgot';

/**
 * The way into ROOMATE: sign up, sign in, forgotten password.
 *
 * Built for a phone held sideways, which is 390 pixels tall, so it is two
 * columns rather than one tall stack: the game's name and one line of why on
 * the left, the form on the right, and the whole card inside the safe area
 * on both sides because in landscape the notch is on a side. Nothing slides
 * up from the bottom.
 *
 * It is a card over the screen rather than a route, so a player who taps
 * Sign in from the Den comes back to the Den, and so this never becomes the
 * first thing a new player meets: the flat is playable without an account
 * and this is how you keep it.
 */
export function AccountCard({
  open,
  onClose,
  start = 'signin',
}: AccountCardProps): React.JSX.Element | null {
  const status = useSession((s) => s.status);
  const busy = useSession((s) => s.busy);
  const refusal = useSession((s) => s.refusal);
  const resetSent = useSession((s) => s.resetSent);
  const awaitingConfirm = useSession((s) => s.awaitingConfirm);
  const signIn = useSession((s) => s.signIn);
  const signUp = useSession((s) => s.signUp);
  const sendReset = useSession((s) => s.sendReset);
  const setPassword = useSession((s) => s.setPassword);

  const [form, setForm] = useState<Form>(start);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword2] = useState('');
  const [touched, setTouched] = useState(false);

  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);

  const recovering = status === 'recovering';
  const trimmedName = name.trim();
  const nameError = useMemo(() => {
    if (!touched || form !== 'signup') return null;
    if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX) {
      return t('account.error.name');
    }
    return null;
  }, [touched, form, trimmedName]);
  const emailError = touched && !isEmail(email) ? t('account.error.email') : null;
  const passwordError =
    touched && password.length < PASSWORD_MIN ? t('account.error.password') : null;

  if (!mounted) return null;
  const leaving = state === 'leaving';

  const heading = recovering
    ? t('account.forgot.title')
    : awaitingConfirm
      ? t('account.confirm.title')
      : form === 'signup'
        ? t('account.signup.title')
        : form === 'forgot'
          ? t('account.forgot.title')
          : t('account.signin.title');

  const line = recovering
    ? t('account.forgot.line')
    : awaitingConfirm
      ? t('account.confirm.line')
      : form === 'signup'
        ? t('account.signup.line')
        : form === 'forgot'
          ? t('account.forgot.line')
          : t('account.signin.line');

  const show = (next: Form): void => {
    setForm(next);
    setTouched(false);
  };

  const submit = (): void => {
    setTouched(true);
    if (recovering) {
      if (password.length < PASSWORD_MIN) return;
      void setPassword(password);
      return;
    }
    if (form === 'forgot') {
      if (!isEmail(email)) return;
      void sendReset(email);
      return;
    }
    if (!isEmail(email) || password.length < PASSWORD_MIN) return;
    if (form === 'signup') {
      if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX) return;
      void signUp(email, password, trimmedName).then((done) => {
        if (done) setPassword2('');
      });
      return;
    }
    void signIn(email, password).then((done) => {
      if (done) {
        setPassword2('');
        onClose();
      }
    });
  };

  const working = busy !== 'none';

  /*
   * Drawn on the body rather than where it is written.
   *
   * The card is opened from a panel inside a screen that animates in, and a
   * transformed ancestor makes `position: fixed` resolve against it: the
   * card was being measured against a panel and painted under the screen's
   * own header. A portal puts it over everything, which is what a card that
   * owns the screen has to be.
   */
  return createPortal(
    <div className={cx(styles.scrim, leaving && styles.scrimOut)} data-testid="account-scrim">
      <div
        className={cx(styles.card, leaving && styles.cardOut)}
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        data-testid="account-card"
      >
        <aside className={styles.aside}>
          <Wordmark width={168} compact />
          <h2 className={styles.heading}>{heading}</h2>
          <p className={styles.line}>{line}</p>
          {/* The password rule belongs where a password is being chosen. */}
          {form === 'signup' || recovering ? (
            <p className={styles.safe}>
              <ShieldCheck size={16} strokeWidth={2.4} aria-hidden />
              {t('account.password.hint')}
            </p>
          ) : null}
        </aside>

        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className={styles.fields}>
            {awaitingConfirm && !recovering ? (
              <div className={styles.sent} data-testid="account-confirm">
                <MailCheck size={22} strokeWidth={2.4} aria-hidden />
                <span>{t('account.confirm.line')}</span>
              </div>
            ) : (
              <>
                {form === 'signup' && !recovering ? (
                  <AuthField
                    label={t('account.name.label')}
                    value={name}
                    onChange={setName}
                    error={nameError}
                    maxLength={NAME_MAX}
                    autoComplete="nickname"
                    disabled={working}
                    testId="account-name"
                  />
                ) : null}

                {recovering ? null : (
                  <AuthField
                    label={t('account.email.label')}
                    value={email}
                    onChange={setEmail}
                    kind="email"
                    error={emailError}
                    autoComplete={form === 'signup' ? 'email' : 'username'}
                    disabled={working}
                    testId="account-email"
                  />
                )}

                {form === 'forgot' && !recovering ? null : (
                  <AuthField
                    label={t('account.password.label')}
                    value={password}
                    onChange={setPassword2}
                    kind="password"
                    error={passwordError}
                    autoComplete={form === 'signin' ? 'current-password' : 'new-password'}
                    disabled={working}
                    testId="account-password"
                  />
                )}

                {resetSent ? (
                  <p className={styles.good} data-testid="account-reset-sent">
                    {t('account.forgot.sent')}
                  </p>
                ) : null}
              </>
            )}

            {refusal === null ? null : (
              <p className={styles.refusal} role="alert" data-testid="account-refusal">
                {refusal.message}
              </p>
            )}
          </div>

          <div className={styles.actions}>
            {awaitingConfirm && !recovering ? (
              <Button block onClick={onClose} testId="account-confirm-close">
                {t('account.action.close')}
              </Button>
            ) : (
              <Button
                type="submit"
                block
                loading={working}
                loadingLabel={
                  busy === 'signup'
                    ? t('account.busy.signup')
                    : busy === 'reset'
                      ? t('account.busy.send')
                      : t('account.busy.signin')
                }
                feedback="confirm"
                testId="account-submit"
              >
                {recovering
                  ? t('account.action.send')
                  : form === 'signup'
                    ? t('account.action.signup')
                    : form === 'forgot'
                      ? t('account.action.send')
                      : t('account.action.signin')}
              </Button>
            )}

            <div className={styles.links}>
              {recovering || awaitingConfirm ? null : (
                <>
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() => {
                      show(form === 'signup' ? 'signin' : 'signup');
                    }}
                    data-testid="account-switch"
                  >
                    {form === 'signup' ? t('account.switch.signin') : t('account.switch.signup')}
                  </button>
                  {form === 'forgot' ? (
                    <button
                      type="button"
                      className={styles.link}
                      onClick={() => {
                        show('signin');
                      }}
                    >
                      <ArrowLeft size={14} strokeWidth={2.6} aria-hidden />
                      {t('account.action.signin')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={styles.link}
                      onClick={() => {
                        show('forgot');
                      }}
                      data-testid="account-forgot"
                    >
                      {t('account.action.forgot')}
                    </button>
                  )}
                </>
              )}
              {recovering ? null : (
                <button
                  type="button"
                  className={styles.link}
                  onClick={onClose}
                  data-testid="account-close"
                >
                  {t('account.action.close')}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
