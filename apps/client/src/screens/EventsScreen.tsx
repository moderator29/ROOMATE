import { CalendarDays } from 'lucide-react';
import { EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';

export function EventsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);

  return (
    <Screen
      testId="events-screen"
      header={
        <SubHeader
          title="Events"
          onBack={() => {
            back('home');
          }}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title="This week">
        <EmptyState
          icon={<CalendarDays size={40} strokeWidth={2} />}
          title="Nothing on the calendar"
          line="Rent day, power cuts and surprise visitors land here once the flat is live."
          testId="events-empty"
        />
      </Panel>
    </Screen>
  );
}
