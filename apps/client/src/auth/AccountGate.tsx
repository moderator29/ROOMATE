import { useEffect, type ReactNode } from 'react';
import { t } from '@roomate/content';
import { LoadingState, NightCity } from '../ui/index.ts';
import { RotateCard } from '../overlay/RotateCard.tsx';
import { AccountCard } from './AccountCard.tsx';
import { applyAccountRaccoon } from './applyAccountRaccoon.ts';
import { askReadiness, useReadiness } from './readiness.ts';
import { startSession, useSession } from './session.ts';
import styles from './account.module.css';

const stay = (): void => undefined;

/**
 * Login first: the game is behind this, and every player passes it once.
 *
 * - A browser signed in within the last ten days walks straight through:
 *   no prompt, no flash of a card (the session is read before anything
 *   draws).
 * - Anybody else gets the account card over the evening flat: make an
 *   account or sign in. A player signed in but without a username is asked
 *   for one before the game opens.
 * - A deploy that cannot sign anybody in yet (`readiness.ts`) plays as it
 *   always has, rather than locking every player out.
 */
export function AccountGate({ children }: { readonly children: ReactNode }): React.JSX.Element {
  const readiness = useReadiness((s) => s.readiness);
  const status = useSession((s) => s.status);
  const player = useSession((s) => s.player);
  const raccoon = player?.raccoon ?? null;

  useEffect(() => {
    askReadiness();
    startSession();
  }, []);

  useEffect(() => {
    if (raccoon !== null) applyAccountRaccoon(raccoon);
  }, [raccoon]);

  if (readiness === 'off') return <>{children}</>;

  if (readiness === 'asking' || status === 'starting') {
    return (
      <div className={styles.gate} data-testid="account-gate">
        <NightCity />
        <div className={styles.gateWait}>
          <LoadingState title={t('account.restoring')} size={26} testId="account-starting" />
        </div>
        <RotateCard />
      </div>
    );
  }

  const through = status === 'signedIn' && player !== null && player.username !== null;
  if (through) return <>{children}</>;

  return (
    <div className={styles.gate} data-testid="account-gate">
      <NightCity />
      <AccountCard
        open
        required
        start={status === 'signedIn' ? 'username' : 'welcome'}
        onClose={stay}
      />
      <RotateCard />
    </div>
  );
}
