import { t } from '@roomate/content';
import { Trophy } from 'lucide-react';
import { EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './emptyScreen.module.css';

export function LeaderboardScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);

  return (
    <Screen
      fill
      testId="leaderboard-screen"
      header={
        <SubHeader
          title={t('leaderboard.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="leaderboard"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title={t('leaderboard.season')} fill>
        <div className={styles.centre}>
          <EmptyState
            icon={<Trophy size={40} strokeWidth={2} />}
            title={t('leaderboard.empty.title')}
            line={t('leaderboard.empty.line')}
            testId="leaderboard-empty"
          />
        </div>
      </Panel>
    </Screen>
  );
}
