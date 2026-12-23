import { useState } from 'react';
import { ACCOUNT_TUNING, t } from '@roomate/content';
import { passwordTooLong } from '@roomate/sim';
import { Button } from '../../ui/index.ts';
import { AuthField } from '../AuthField.tsx';
import { useFlow } from '../flow.ts';
import { FlowMessage } from './Refusal.tsx';
import { StrengthHint } from './StrengthHint.tsx';
import styles from '../account.module.css';

/** The new password, once the code proved who is asking. Signs straight in. */
export function NewPasswordStep(): React.JSX.Element {
  const busy = useFlow((s) => s.busy);
  const finishReset = useFlow((s) => s.finishReset);
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const error = !touched
    ? null
    : password.length < ACCOUNT_TUNING.passwordMin
      ? t('account.error.password')
      : passwordTooLong(password)
        ? t('account.error.passwordLong')
        : null;

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (password.length < ACCOUNT_TUNING.passwordMin) return;
        if (passwordTooLong(password)) return;
        void finishReset(password);
      }}
      data-testid="account-newpass-step"
    >
      <div className={styles.fields}>
        <AuthField
          label={t('account.password.new')}
          value={password}
          onChange={setPassword}
          kind="password"
          error={error}
          autoComplete="new-password"
          maxLength={ACCOUNT_TUNING.passwordMax + 1}
          disabled={busy !== 'none'}
          autoFocus
          below={error === null ? <StrengthHint password={password} /> : null}
          testId="account-password"
        />
        <FlowMessage />
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="gold"
          block
          loading={busy === 'save'}
          loadingLabel={t('account.busy.save')}
          feedback="confirm"
          size="l"
          testId="account-submit"
        >
          {t('account.action.save')}
        </Button>
      </div>
    </form>
  );
}
