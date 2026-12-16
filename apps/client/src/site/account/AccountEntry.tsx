/**
 * The real account, brought onto the site (docs/LANDING-BRIEF.md §1).
 *
 * Sign in and Create account on the landing open the game's own card
 * (`auth/AccountCard.tsx`), on the game's own session (`auth/session.ts`):
 * no second sign-in system, nothing disconnected. This file is loaded only
 * when the page is idle or somebody reaches for an account key, because the
 * account client is the largest thing the site would otherwise download.
 */

import { useEffect } from 'react';
import { AccountCard } from '../../auth/AccountCard.tsx';
import { startSession, useSession } from '../../auth/session.ts';
import { useSiteAccount } from './siteAccount.ts';

export function AccountEntry(): React.JSX.Element {
  const status = useSession((s) => s.status);
  const player = useSession((s) => s.player);
  const card = useSiteAccount((s) => s.card);
  const start = useSiteAccount((s) => s.start);
  const closeCard = useSiteAccount((s) => s.closeCard);

  useEffect(() => {
    startSession();
  }, []);

  useEffect(() => {
    if (status === 'starting') return;
    useSiteAccount.setState({
      status: status === 'signedIn' && player !== null ? 'signedIn' : 'guest',
      name: player?.displayName ?? '',
    });
  }, [status, player]);

  /* Keyed on the form, so Create account never reopens on Sign in. */
  return <AccountCard key={start} open={card !== null} start={start} onClose={closeCard} />;
}
