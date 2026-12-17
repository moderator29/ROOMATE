import { t } from '@roomate/content';
import { passwordStrength, type PasswordStrength } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import styles from '../account.module.css';

const LINE = {
  short: 'account.strength.short',
  weak: 'account.strength.weak',
  okay: 'account.strength.okay',
  strong: 'account.strength.strong',
} as const;

const FILLED: Readonly<Record<PasswordStrength, number>> = {
  short: 0,
  weak: 1,
  okay: 2,
  strong: 3,
};

/** Three bars and a line: how guessable the new password looks. A hint, not a rule. */
export function StrengthHint({
  password,
}: {
  readonly password: string;
}): React.JSX.Element | null {
  if (password === '') return null;
  const strength = passwordStrength(password);
  return (
    <div className={styles.strength} data-testid="account-strength" data-strength={strength}>
      <span className={styles.strengthBars} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cx(styles.strengthBar, i < FILLED[strength] && styles[`bar_${strength}`])}
          />
        ))}
      </span>
      <span className={styles.strengthLine}>{t(LINE[strength])}</span>
    </div>
  );
}
