/**
 * The staff screens: Overview, Queue, Players, Economy, Staff, Audit log
 * and Nosy.
 *
 * Which tabs a role sees comes from `staff_me`, which reads the same rules
 * every policy and staff function enforces; the server refuses whatever a
 * tab asks for that the role may not have, whatever this screen shows.
 * Nothing here is invented: a number on screen is a count the database
 * returned, or the card is not drawn.
 *
 * Its own page, `/admin.html` (`src/admin/main.tsx`), outside the game's
 * bundle: a player's download carries none of it.
 */

import { useEffect, useState } from 'react';
import { CloudOff, LogIn, ShieldOff } from '../../ui/icons/index.ts';
import { t, type CopyId, type StaffPermission } from '@roomate/content';
import { Button, Chip, EmptyState, Screen } from '../../ui/index.ts';
import { startSession, useSession } from '../../auth/index.ts';
import { accountsConfigured } from '../../lib/supabase.ts';
import { fetchStaffMe, type StaffMe } from '../../lib/staff.ts';
import { SubHeader } from '../SubHeader.tsx';
import { LoadView } from './LoadView.tsx';
import { useLoad } from './useLoad.ts';
import { OverviewTab } from './OverviewTab.tsx';
import { QueueTab } from './QueueTab.tsx';
import { PlayersTab } from './PlayersTab.tsx';
import { EconomyTab } from './EconomyTab.tsx';
import { StaffTab } from './StaffTab.tsx';
import { AuditTab } from './AuditTab.tsx';
import { CopilotTab } from './CopilotTab.tsx';
import styles from './admin.module.css';

type Tab = 'overview' | 'queue' | 'players' | 'economy' | 'staff' | 'audit' | 'copilot';

const TABS: readonly {
  readonly id: Tab;
  readonly label: CopyId;
  readonly needs: StaffPermission;
}[] = [
  { id: 'overview', label: 'admin.tab.overview', needs: 'tickets.read' },
  { id: 'queue', label: 'admin.tab.queue', needs: 'tickets.read' },
  { id: 'players', label: 'admin.tab.players', needs: 'players.read' },
  { id: 'economy', label: 'admin.tab.economy', needs: 'economy.read' },
  { id: 'staff', label: 'admin.tab.staff', needs: 'staff.manage' },
  { id: 'audit', label: 'admin.tab.audit', needs: 'audit.read' },
  { id: 'copilot', label: 'admin.tab.copilot', needs: 'copilot.read' },
];

function StaffDesk({ me }: { readonly me: StaffMe }): React.JSX.Element {
  const tabs = TABS.filter((tab) => me.can[tab.needs]);
  const [tab, setTab] = useState<Tab>(tabs[0]?.id ?? 'overview');

  return (
    <div className={styles.desk}>
      <div className={styles.deskTop}>
        <nav className={styles.tabs} aria-label={t('admin.title')} data-testid="admin-tabs">
          {tabs.map((item) => (
            <Chip
              key={item.id}
              selected={tab === item.id}
              onClick={() => {
                setTab(item.id);
              }}
              testId={`admin-tab-${item.id}`}
            >
              {t(item.label)}
            </Chip>
          ))}
        </nav>
        <span className={styles.role} data-testid="admin-role">
          {t('admin.as', { role: t(`admin.role.${me.role}`) })}
        </span>
      </div>
      <div className={styles.tabBody} key={tab}>
        {tab === 'overview' ? <OverviewTab /> : null}
        {tab === 'queue' ? <QueueTab me={me} /> : null}
        {tab === 'players' ? <PlayersTab me={me} /> : null}
        {tab === 'economy' ? <EconomyTab /> : null}
        {tab === 'staff' ? <StaffTab me={me} /> : null}
        {tab === 'audit' ? <AuditTab /> : null}
        {tab === 'copilot' ? <CopilotTab me={me} /> : null}
      </div>
    </div>
  );
}

function SignedInDesk(): React.JSX.Element {
  const { load, reload } = useLoad(fetchStaffMe, 'me');
  return (
    <LoadView load={load} reload={reload}>
      {(me) =>
        me === null ? (
          <EmptyState
            icon={<ShieldOff size={40} strokeWidth={2} />}
            title={t('admin.denied.title')}
            line={t('admin.denied.line')}
            testId="admin-denied"
          />
        ) : (
          <StaffDesk me={me} />
        )
      }
    </LoadView>
  );
}

export function AdminScreen(): React.JSX.Element {
  const status = useSession((s) => s.status);

  useEffect(() => {
    startSession();
  }, []);

  const body = ((): React.JSX.Element => {
    if (!accountsConfigured) {
      return (
        <EmptyState
          icon={<CloudOff size={40} strokeWidth={2} />}
          title={t('admin.denied.title')}
          line={t('account.error.unconfigured')}
          testId="admin-unconfigured"
        />
      );
    }
    if (status === 'starting') {
      return (
        <LoadView load={{ status: 'loading' }} reload={() => undefined}>
          {() => <></>}
        </LoadView>
      );
    }
    if (status !== 'signedIn') {
      return (
        <EmptyState
          icon={<LogIn size={40} strokeWidth={2} />}
          title={t('admin.denied.title')}
          line={t('admin.signedout.line')}
          action={
            <Button
              variant="primary"
              onClick={() => {
                // Signing in is the game's own screen; this page is not the game.
                window.location.assign('/#profile');
              }}
            >
              {t('help.signin')}
            </Button>
          }
          testId="admin-signedout"
        />
      );
    }
    return <SignedInDesk />;
  })();

  return (
    <Screen
      wide
      testId="admin-screen"
      header={
        <SubHeader
          title={t('admin.title')}
          onBack={() => {
            window.location.assign('/');
          }}
        />
      }
    >
      {body}
    </Screen>
  );
}
