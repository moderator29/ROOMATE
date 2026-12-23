import { useEffect, useState } from 'react';
import { t } from '@roomate/content';
import { ArrowLeft, RefreshCw } from '../../ui/icons/index.ts';
import { Button } from '../../ui/index.ts';
import { useFlow } from '../flow.ts';
import { CodeBoxes } from './CodeBoxes.tsx';
import { FlowMessage } from './Refusal.tsx';
import styles from '../account.module.css';

/** Seconds until `at`, ticking once a second while it is in the future. */
function useSecondsUntil(at: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (at <= Date.now()) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [at]);
  return Math.max(0, Math.ceil((at - now) / 1000));
}

/** The four boxes, a resend that waits its 30 seconds, and a way back. */
export function CodeStep(): React.JSX.Element {
  const busy = useFlow((s) => s.busy);
  const purpose = useFlow((s) => s.purpose);
  const refusal = useFlow((s) => s.refusal);
  const resendAt = useFlow((s) => s.resendAt);
  const round = useFlow((s) => s.codeRound);
  const verifyCode = useFlow((s) => s.verifyCode);
  const resend = useFlow((s) => s.resend);
  const go = useFlow((s) => s.go);
  const [code, setCode] = useState('');
  const wait = useSecondsUntil(resendAt);
  const working = busy !== 'none';

  useEffect(() => {
    setCode('');
  }, [round]);

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length === 4) void verifyCode(code);
      }}
      data-testid="account-code-step"
    >
      <div className={styles.fields}>
        <CodeBoxes
          round={round}
          disabled={working}
          invalid={refusal !== null}
          onComplete={(typed) => {
            setCode(typed);
            void verifyCode(typed);
          }}
        />
        <FlowMessage />
        <p className={styles.note}>{t('account.code.spam')}</p>
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="gold"
          block
          disabled={code.length !== 4 && busy !== 'verify'}
          loading={busy === 'verify'}
          loadingLabel={t('account.busy.verify')}
          feedback="confirm"
          size="l"
          testId="account-submit"
        >
          {t('account.action.verify')}
        </Button>
        <Button
          variant="secondary"
          block
          disabled={wait > 0 || working}
          loading={busy === 'send'}
          loadingLabel={t('account.busy.send')}
          icon={<RefreshCw size={16} strokeWidth={2.4} aria-hidden />}
          onClick={() => {
            void resend();
          }}
          testId="account-resend"
        >
          {wait > 0 ? t('account.code.wait', { s: wait }) : t('account.code.resend')}
        </Button>
        <div className={styles.links}>
          <button
            type="button"
            className={styles.link}
            disabled={working}
            onClick={() => {
              go(purpose === 'signup' ? 'signup' : 'forgot');
            }}
            data-testid="account-back"
          >
            <ArrowLeft size={14} strokeWidth={2.6} aria-hidden />
            {purpose === 'signup' ? t('account.action.changeEmail') : t('account.action.back')}
          </button>
        </div>
      </div>
    </form>
  );
}
