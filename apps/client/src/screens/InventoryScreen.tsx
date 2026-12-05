import { t } from '@roomate/content';
import { Backpack } from 'lucide-react';
import { EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';

export function InventoryScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);

  return (
    <Screen
      testId="inventory-screen"
      header={
        <SubHeader
          title={t('inventory.title')}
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
      <Panel title={t('inventory.heading')}>
        <EmptyState
          icon={<Backpack size={40} strokeWidth={2} />}
          title={t('inventory.empty.title')}
          line={t('inventory.empty.line')}
          testId="inventory-empty"
        />
      </Panel>
    </Screen>
  );
}
