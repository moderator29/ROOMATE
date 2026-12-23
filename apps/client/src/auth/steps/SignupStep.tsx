import { useState } from 'react';
import { ACCOUNT_TUNING, t } from '@roomate/content';
import { passwordTooLong } from '@roomate/sim';
import { Button } from '../../ui/index.ts';
import { AuthField } from '../AuthField.tsx';
import { useFlow } from '../flow.ts';
import { isEmail } from '../session.ts';
import { FlowMessage } from './Refusal.tsx';
import { StrengthHint } from './StrengthHint.tsx';
import { SwitchLinks } from './SwitchLinks.tsx';
import styles from '../account.module.css';

/** Email and a password. The account is made only once the code is checked. */
export function SignupStep(): React.JSX.Element {
  const busy = useFlow((s) => s.busy);
  const startSignup = useFlow((s) => s.startSignup);
  const known = useFlow((s) => s.email);
  const [email, setEmail] = useState(known);
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);

  const emailError = touched && !isEmail(email) ? t('account.error.email') : null;
  const passwordError = !touched
    ? null
    : password.length < ACCOUNT_TUNING.passwordMin
      ? t('account.error.password')
      : passwordTooLong(password)
        ? t('account.error.passwordLong')
        : null;
  const working = busy !== 'none';

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (!isEmail(email)) return;
        if (password.length < ACCOUNT_TUNING.passwordMin) return;
        if (passwordTooLong(password)) return;
        void startSignup(email, password);
      }}
      data-testid="account-signup"
    >
      <div className={styles.fields}>
        <AuthField
          label={t('account.email.label')}
          value={email}
          onChange={setEmail}
          kind="email"
          error={emailError}
          autoComplete="email"
          maxLength={254}
          disabled={working}
          autoFocus
          testId="account-email"
        />
        <AuthField
          label={t('account.password.label')}
          value={password}
          onChange={setPassword}
          kind="password"
          error={passwordError}
          autoComplete="new-password"
          maxLength={ACCOUNT_TUNING.passwordMax + 1}
          disabled={working}
          below={passwordError === null ? <StrengthHint password={password} /> : null}
          testId="account-password"
        />
        <FlowMessage />
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="gold"
          block
          loading={busy === 'send'}
          loadingLabel={t('account.busy.signup')}
          feedback="confirm"
          size="l"
          testId="account-submit"
        >
          {t('account.action.continue')}
        </Button>
        <SwitchLinks />
      </div>
    </form>
  );
}
