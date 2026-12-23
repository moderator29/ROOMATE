import { useState } from 'react';
import { t } from '@roomate/content';
import { Button } from '../../ui/index.ts';
import { AuthField } from '../AuthField.tsx';
import { useFlow } from '../flow.ts';
import { FlowMessage } from './Refusal.tsx';
import { SwitchLinks } from './SwitchLinks.tsx';
import styles from '../account.module.css';

/** Username or email, and the password. */
export function SigninStep(): React.JSX.Element {
  const busy = useFlow((s) => s.busy);
  const signIn = useFlow((s) => s.signIn);
  const known = useFlow((s) => s.identifier);
  const [identifier, setIdentifier] = useState(known);
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const working = busy !== 'none';

  const identifierError =
    touched && identifier.trim() === '' ? t('account.error.identifier') : null;
  const passwordError = touched && password === '' ? t('account.error.password') : null;

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (identifier.trim() === '' || password === '') return;
        void signIn(identifier, password);
      }}
      data-testid="account-signin"
    >
      <div className={styles.fields}>
        <AuthField
          label={t('account.identifier.label')}
          value={identifier}
          onChange={setIdentifier}
          kind="identifier"
          error={identifierError}
          autoComplete="username"
          maxLength={254}
          disabled={working}
          autoFocus
          testId="account-identifier"
        />
        <AuthField
          label={t('account.password.label')}
          value={password}
          onChange={setPassword}
          kind="password"
          error={passwordError}
          autoComplete="current-password"
          maxLength={72}
          disabled={working}
          testId="account-password"
        />
        <FlowMessage />
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="gold"
          block
          loading={busy === 'signin'}
          loadingLabel={t('account.busy.signin')}
          feedback="confirm"
          size="l"
          testId="account-submit"
        >
          {t('account.action.signin')}
        </Button>
        <SwitchLinks />
      </div>
    </form>
  );
}
