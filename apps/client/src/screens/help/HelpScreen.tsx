/**
 * Help: ask, report, and see what came back.
 *
 * Two views on one screen: writing a request, and the player's own list.
 * Every state a player can meet is drawn on purpose: no account server in
 * this build, still reading the session, signed out, sending, refused,
 * sent (only once the database returned an id), loading, empty and failed.
 *
 * `docs/design/ADMIN.md` §2 is the flow; the database rules are in
 * `supabase/migrations/20261214170000_roomate_support_and_staff.sql`.
 */

import { useEffect, useState } from 'react';
import { CloudOff, LifeBuoy, LogIn } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { Badge, Button, EmptyState, Screen, SegmentedControl, Skeleton } from '../../ui/index.ts';
import { startSession, useSession } from '../../auth/index.ts';
import { accountsConfigured } from '../../lib/supabase.ts';
import { unreadCount, useHelp } from '../../state/help.ts';
import { useRouter } from '../../state/router.ts';
import { SubHeader } from '../SubHeader.tsx';
import { HelpCompose } from './HelpCompose.tsx';
import { HelpRequests } from './HelpRequests.tsx';
import styles from './help.module.css';

type View = 'new' | 'mine';

export function HelpScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const status = useSession((s) => s.status);
  const tickets = useHelp((s) => s.tickets);
  const seen = useHelp((s) => s.seen);
  const loadTickets = useHelp((s) => s.loadTickets);
  const [view, setView] = useState<View>('new');
  const signedIn = status === 'signedIn';

  useEffect(() => {
    startSession();
  }, []);

  useEffect(() => {
    if (signedIn) void loadTickets();
  }, [signedIn, loadTickets]);

  const unread = unreadCount(tickets, seen);

  const body = ((): React.JSX.Element => {
    if (!accountsConfigured) {
      return (
        <EmptyState
          icon={<CloudOff size={40} strokeWidth={2} />}
          title={t('help.unconfigured.title')}
          line={t('help.unconfigured.line')}
          testId="help-unconfigured"
        />
      );
    }
    if (status === 'starting') {
      return (
        <div className={styles.waiting} aria-busy="true" data-testid="help-starting">
          <Skeleton lines={4} />
        </div>
      );
    }
    if (!signedIn) {
      return (
        <EmptyState
          icon={<LogIn size={40} strokeWidth={2} />}
          title={t('help.signedout.title')}
          line={t('help.signedout.line')}
          action={
            <Button
              variant="primary"
              onClick={() => {
                go('profile');
              }}
              testId="help-signin"
            >
              {t('help.signin')}
            </Button>
          }
          testId="help-signedout"
        />
      );
    }
    return view === 'new' ? (
      <HelpCompose
        onShowMine={() => {
          setView('mine');
        }}
      />
    ) : (
      <HelpRequests />
    );
  })();

  return (
    <Screen
      wide
      testId="help-screen"
      header={
        <SubHeader
          title={t('help.title')}
          onBack={() => {
            back();
          }}
          right={<LifeBuoy size={20} strokeWidth={2.2} aria-hidden="true" />}
        />
      }
    >
      {signedIn ? (
        <div className={styles.switch}>
          <SegmentedControl<View>
            label={t('help.title')}
            options={[
              { id: 'new', label: t('help.tab.new') },
              { id: 'mine', label: t('help.tab.mine') },
            ]}
            value={view}
            onChange={setView}
            block
            testId="help-view"
          />
          {unread > 0 ? (
            <Badge tone="coral" label={t('help.ticket.unread')} testId="help-unread">
              {unread}
            </Badge>
          ) : null}
        </div>
      ) : null}
      {body}
    </Screen>
  );
}
