import { useEffect, useState } from 'react';
import { UserRound } from '../ui/icons/index.ts';
import { t } from '@roomate/content';
import { Button, LoadingState, Panel } from '../ui/index.ts';
import { AccountCard } from './AccountCard.tsx';
import { startSession, useSession } from './session.ts';
import styles from './account.module.css';

/**
 * Who you are signed in as, and the one button that changes it.
 *
 * This is also where the stored session is read when the Den is the first
 * screen up: it asks on mount, which is safe to do twice.
 */
export function AccountPanel(): React.JSX.Element {
  const status = useSession((s) => s.status);
  const player = useSession((s) => s.player);
  const leaving = useSession((s) => s.leaving);
  const signOut = useSession((s) => s.signOut);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    startSession();
  }, []);

  return (
    <Panel title={t('account.panel.heading')} testId="account-panel">
      {status === 'starting' ? (
        <LoadingState title={t('account.restoring')} size={26} testId="account-starting" />
      ) : status === 'signedIn' && player !== null ? (
        <div className={styles.account}>
          <div className={styles.who}>
            <span className={styles.mark} aria-hidden="true">
              <UserRound size={22} strokeWidth={2.4} />
            </span>
            <span className={styles.whoText}>
              <span className={styles.whoName} data-testid="account-name-shown">
                {player.username === null ? player.displayName : `@${player.username}`}
              </span>
              <span className={styles.whoEmail} data-testid="account-email-shown">
                {t('account.signedin.as', { name: player.email })}
              </span>
            </span>
          </div>
          <Button
            variant="secondary"
            block
            loading={leaving}
            loadingLabel={t('account.busy.signout')}
            onClick={() => {
              void signOut();
            }}
            testId="account-signout"
          >
            {t('account.action.signout')}
          </Button>
        </div>
      ) : (
        <div className={styles.account}>
          <p className={styles.line}>{t('account.welcome.why')}</p>
          <Button
            block
            onClick={() => {
              setOpening(true);
            }}
            testId="account-open"
          >
            {t('account.action.signin')}
          </Button>
        </div>
      )}

      <AccountCard
        open={opening}
        start="welcome"
        onClose={() => {
          setOpening(false);
        }}
      />
    </Panel>
  );
}
