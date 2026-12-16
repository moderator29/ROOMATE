import { t } from '@roomate/content';
import { ArrowLeft } from '../../ui/icons/index.ts';
import { useFlow } from '../flow.ts';
import styles from '../account.module.css';

/** The quiet ways out of a form: the other form, forgot password, back. */
export function SwitchLinks(): React.JSX.Element {
  const step = useFlow((s) => s.step);
  const go = useFlow((s) => s.go);
  const busy = useFlow((s) => s.busy);
  const working = busy !== 'none';

  return (
    <div className={styles.links}>
      {step === 'signup' ? (
        <button
          type="button"
          className={styles.link}
          disabled={working}
          onClick={() => {
            go('signin');
          }}
          data-testid="account-switch"
        >
          {t('account.switch.signin')}
        </button>
      ) : null}
      {step === 'signin' ? (
        <>
          <button
            type="button"
            className={styles.link}
            disabled={working}
            onClick={() => {
              go('signup');
            }}
            data-testid="account-switch"
          >
            {t('account.switch.signup')}
          </button>
          <button
            type="button"
            className={styles.link}
            disabled={working}
            onClick={() => {
              go('forgot');
            }}
            data-testid="account-forgot"
          >
            {t('account.action.forgot')}
          </button>
        </>
      ) : null}
      {step === 'forgot' ? (
        <button
          type="button"
          className={styles.link}
          disabled={working}
          onClick={() => {
            go('signin');
          }}
          data-testid="account-back"
        >
          <ArrowLeft size={14} strokeWidth={2.6} aria-hidden />
          {t('account.action.signin')}
        </button>
      ) : null}
    </div>
  );
}
