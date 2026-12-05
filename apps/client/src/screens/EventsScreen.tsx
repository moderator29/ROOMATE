import { t } from '@roomate/content';
import { CalendarDays } from 'lucide-react';
import { EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './emptyScreen.module.css';

export function EventsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);

  return (
    <Screen
      fill
      testId="events-screen"
      header={
        <SubHeader
          title={t('events.title')}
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
      <Panel title={t('events.heading')} fill>
        <div className={styles.centre}>
          <EmptyState
            icon={<CalendarDays size={40} strokeWidth={2} />}
            title={t('events.empty.title')}
            line={t('events.empty.line')}
            testId="events-empty"
          />
        </div>
      </Panel>
    </Screen>
  );
}
