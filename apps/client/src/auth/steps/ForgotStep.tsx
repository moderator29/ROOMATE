import { useState } from 'react';
import { t } from '@roomate/content';
import { Button } from '../../ui/index.ts';
import { AuthField } from '../AuthField.tsx';
import { useFlow } from '../flow.ts';
import { isEmail } from '../session.ts';
import { FlowMessage } from './Refusal.tsx';
import { SwitchLinks } from './SwitchLinks.tsx';
import styles from '../account.module.css';

/** Who you are, by username or email. A 4-digit code goes to the account's email. */
export function ForgotStep(): React.JSX.Element {
  const busy = useFlow((s) => s.busy);
  const startReset = useFlow((s) => s.startReset);
  const known = useFlow((s) => s.identifier);
  const [identifier, setIdentifier] = useState(known);
  const [touched, setTouched] = useState(false);
  const trimmed = identifier.trim();
  const bad = trimmed === '' || (trimmed.includes('@') && !isEmail(trimmed));
  const error =
    !touched || !bad
      ? null
      : trimmed === ''
        ? t('account.error.identifier')
        : t('account.error.email');

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (bad) return;
        void startReset(trimmed);
      }}
      data-testid="account-forgot-step"
    >
      <div className={styles.fields}>
        <AuthField
          label={t('account.identifier.label')}
          value={identifier}
          onChange={setIdentifier}
          kind="identifier"
          error={error}
          autoComplete="username"
          maxLength={254}
          disabled={busy !== 'none'}
          autoFocus
          testId="account-identifier"
        />
        <FlowMessage />
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="gold"
          block
          loading={busy === 'send'}
          loadingLabel={t('account.busy.send')}
          feedback="confirm"
          size="l"
          testId="account-submit"
        >
          {t('account.action.send')}
        </Button>
        <SwitchLinks />
      </div>
    </form>
  );
}
