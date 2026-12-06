import { t } from '@roomate/content';
import { House, RefreshCw, UserPlus, Users } from 'lucide-react';
import { Button, EmptyState, Panel, Screen, Spinner, TabBar } from '../ui/index.ts';
import { usePresenceCheck } from '../state/presence.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './emptyScreen.module.css';

export function FriendsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const { state, retry } = usePresenceCheck();

  return (
    /*
     * Two short panels. Side by side on a laptop they are both read at a
     * glance; stacked they were a ribbon down the middle of the window.
     */
    <Screen
      fill
      split
      testId="friends-screen"
      header={
        <SubHeader
          title={t('friends.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="friends"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title={t('friends.about.heading')}>
        {state.status === 'loading' ? (
          <div className={styles.waiting} data-testid="friends-loading">
            <Spinner size={28} label={t('friends.about.loading')} />
            <span className={styles.waitingLine}>{t('friends.about.loading')}</span>
          </div>
        ) : null}

        {state.status === 'failed' ? (
          <div className={styles.waiting} data-testid="friends-failed">
            <span className={styles.failedTitle}>{t('friends.failed.title')}</span>
            <span className={styles.waitingLine}>{t('friends.failed.line')}</span>
            <Button
              size="s"
              variant="secondary"
              icon={<RefreshCw size={16} strokeWidth={2.6} />}
              onClick={retry}
              testId="friends-retry"
            >
              {t('friends.failed.retry')}
            </Button>
          </div>
        ) : null}

        {state.status === 'ready' ? (
          <div className={styles.counts} data-testid="friends-counts">
            <div className={styles.count}>
              <span className={styles.countIcon} aria-hidden="true">
                <House size={18} strokeWidth={2.4} />
              </span>
              <span className={styles.countLabel}>{t('friends.about.flats')}</span>
              <span className={styles.countValue}>{state.presence.rooms}</span>
            </div>
            <div className={styles.count}>
              <span className={styles.countIcon} aria-hidden="true">
                <Users size={18} strokeWidth={2.4} />
              </span>
              <span className={styles.countLabel}>{t('friends.about.players')}</span>
              <span className={styles.countValue}>{state.presence.players}</span>
            </div>
            <p className={styles.waitingLine}>
              {state.presence.players === 0 ? t('friends.about.alone') : t('friends.about.some')}
            </p>
          </div>
        ) : null}
      </Panel>

      <Panel title={t('friends.heading')} fill>
        <div className={styles.centre}>
          <EmptyState
            icon={<UserPlus size={40} strokeWidth={2} />}
            title={t('friends.empty.title')}
            line={t('friends.empty.line')}
            action={
              <Button
                variant="secondary"
                icon={<House size={18} strokeWidth={2.6} />}
                onClick={() => {
                  go('play');
                }}
                testId="friends-play"
              >
                {t('friends.empty.action')}
              </Button>
            }
            testId="friends-empty"
          />
        </div>
      </Panel>
    </Screen>
  );
}
