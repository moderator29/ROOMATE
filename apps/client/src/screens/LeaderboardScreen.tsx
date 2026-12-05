import { Trophy } from 'lucide-react';
import { EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';

export function LeaderboardScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);

  return (
    <Screen
      testId="leaderboard-screen"
      header={
        <SubHeader
          title="Leaderboard"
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
      <Panel title="Season 1">
        <EmptyState
          icon={<Trophy size={40} strokeWidth={2} />}
          title="No scores yet"
          line="Season 1 starts when the flat opens. Rent paid, chores done and snacks stolen all count."
          testId="leaderboard-empty"
        />
      </Panel>
    </Screen>
  );
}
