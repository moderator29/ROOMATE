import { useFlow } from '../flow.ts';
import styles from '../account.module.css';

/** The one failure line under a form, or the one piece of good news. */
export function FlowMessage(): React.JSX.Element | null {
  const refusal = useFlow((s) => s.refusal);
  const notice = useFlow((s) => s.notice);
  if (refusal !== null) {
    return (
      <p className={styles.refusal} role="alert" data-testid="account-refusal">
        {refusal.message}
      </p>
    );
  }
  if (notice !== null) {
    return (
      <p className={styles.good} role="status" data-testid="account-notice">
        {notice}
      </p>
    );
  }
  return null;
}
