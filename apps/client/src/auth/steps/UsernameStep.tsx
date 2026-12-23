import { useState } from 'react';
import { t, USERNAME_RULES } from '@roomate/content';
import type { UsernameVerdict } from '@roomate/shared';
import { Check, X } from '../../ui/icons/index.ts';
import { Button, Chip, Spinner } from '../../ui/index.ts';
import { AuthField } from '../AuthField.tsx';
import { useFlow } from '../flow.ts';
import { useUsernameCheck } from '../useUsernameCheck.ts';
import { FlowMessage } from './Refusal.tsx';
import styles from '../account.module.css';

const PROBLEM_LINE = {
  short: 'account.problem.short',
  long: 'account.problem.long',
  chars: 'account.problem.chars',
  dots: 'account.problem.dots',
  letter: 'account.problem.letter',
  reserved: 'account.problem.reserved',
  blocked: 'account.problem.blocked',
  taken: 'account.username.taken',
} as const satisfies Record<UsernameVerdict, string>;

/**
 * Choose the name roommates find you by: a live "it is yours" or "taken" as
 * you type, and three or four free names to tap when it is taken.
 */
export function UsernameStep(): React.JSX.Element {
  const busy = useFlow((s) => s.busy);
  const offered = useFlow((s) => s.offered);
  const claim = useFlow((s) => s.claim);
  const [name, setName] = useState('');
  const check = useUsernameCheck(name);
  const working = busy !== 'none';

  const suggestions =
    check.state === 'refused' && check.suggestions.length > 0 ? check.suggestions : offered;
  /* Too short is where every name starts: a hint while typing, not a red line. */
  const problem = check.state === 'refused' && check.problem !== 'short' ? check.problem : null;
  const error =
    problem === null
      ? check.state === 'failed'
        ? check.message
        : null
      : problem === 'taken' && suggestions.length === 0
        ? t('account.username.takenBare')
        : t(PROBLEM_LINE[problem]);
  const hint =
    check.state === 'free'
      ? t('account.username.free')
      : check.state === 'checking'
        ? t('account.username.checking')
        : t('account.username.rules');

  const trailing =
    check.state === 'checking' ? (
      <Spinner size={16} tone="current" label={t('account.username.checking')} />
    ) : check.state === 'free' ? (
      <Check size={18} strokeWidth={2.8} className={styles.ok} aria-hidden />
    ) : problem !== null ? (
      <X size={18} strokeWidth={2.8} className={styles.no} aria-hidden />
    ) : undefined;

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (check.state === 'free') void claim(check.username);
      }}
      data-testid="account-username-step"
    >
      <div className={styles.fields}>
        <AuthField
          label={t('account.username.label')}
          value={name}
          onChange={setName}
          kind="username"
          error={error}
          hint={hint}
          hintTone={check.state === 'free' ? 'good' : 'soft'}
          autoComplete="username"
          maxLength={USERNAME_RULES.max + 4}
          disabled={working}
          autoFocus
          trailing={trailing}
          testId="account-username"
        />
        {suggestions.length > 0 ? (
          <div
            className={styles.suggestions}
            role="group"
            aria-label={t('account.username.suggestions')}
            data-testid="account-suggestions"
          >
            {suggestions.map((suggestion) => (
              <Chip
                key={suggestion}
                onClick={() => {
                  setName(suggestion);
                }}
                disabled={working}
                testId="account-suggestion"
              >
                {suggestion}
              </Chip>
            ))}
          </div>
        ) : null}
        <FlowMessage />
      </div>
      <div className={styles.actions}>
        <Button
          type="submit"
          variant="gold"
          block
          disabled={check.state !== 'free'}
          loading={busy === 'claim'}
          loadingLabel={t('account.busy.claim')}
          feedback="confirm"
          size="l"
          testId="account-submit"
        >
          {t('account.action.claim')}
        </Button>
      </div>
    </form>
  );
}
