import { t } from '@roomate/content';
import { LogIn, UserPlus } from '../../ui/icons/index.ts';
import { Button } from '../../ui/index.ts';
import { useFlow } from '../flow.ts';
import styles from '../account.module.css';

/** The first screen a new browser sees: make an account, or sign in. */
export function WelcomeStep(): React.JSX.Element {
  const go = useFlow((s) => s.go);
  return (
    <div className={styles.form} data-testid="account-welcome">
      <div className={styles.fields}>
        <p className={styles.why}>{t('account.welcome.why')}</p>
      </div>
      <div className={styles.actions}>
        <Button
          variant="gold"
          block
          size="l"
          icon={<UserPlus size={18} strokeWidth={2.4} aria-hidden />}
          onClick={() => {
            go('signup');
          }}
          feedback="confirm"
          testId="account-welcome-signup"
        >
          {t('account.welcome.signup')}
        </Button>
        <Button
          variant="secondary"
          block
          size="l"
          icon={<LogIn size={18} strokeWidth={2.4} aria-hidden />}
          onClick={() => {
            go('signin');
          }}
          testId="account-welcome-signin"
        >
          {t('account.welcome.signin')}
        </Button>
      </div>
    </div>
  );
}
