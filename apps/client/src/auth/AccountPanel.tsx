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
 * This is also where the stored session is read: it asks on mount, which is
 * safe to do twice, so the account panel being on screen is enough for a
 * reload to land a player back in their own flat.
 */
export function AccountPanel(): React.JSX.Element {
  const status = useSession((s) => s.status);
  const player = useSession((s) => s.player);
  const busy = useSession((s) => s.busy);
  const signOut = useSession((s) => s.signOut);
  const [opening, setOpening] = useState<'signin' | 'signup' | null>(null);

  useEffect(() => {
    startSession();
  }, []);

  /* A reset link brings a player back needing a new password. Show the card. */
  useEffect(() => {
    if (status === 'recovering') setOpening('signin');
  }, [status]);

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
              <span className={styles.whoName}>{player.displayName}</span>
              <span className={styles.whoEmail} data-testid="account-email-shown">
                {t('account.signedin.as', { email: player.email })}
              </span>
            </span>
          </div>
          <Button
            variant="secondary"
            block
            loading={busy === 'signout'}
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
          <span className={styles.whoName}>{t('account.guest.title')}</span>
          <p className={styles.line}>{t('account.guest.line')}</p>
          <Button
            block
            onClick={() => {
              setOpening('signin');
            }}
            testId="account-open"
          >
            {t('account.guest.action')}
          </Button>
        </div>
      )}

      <AccountCard
        open={opening !== null}
        start={opening ?? 'signin'}
        onClose={() => {
          setOpening(null);
        }}
      />
    </Panel>
  );
}
