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
          title="Inventory"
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
      <Panel title="Carried">
        <EmptyState
          icon={<Backpack size={40} strokeWidth={2} />}
          title="Your pockets are empty"
          line="Pick things up in the flat and they land here. Snacks count, even stolen ones."
          testId="inventory-empty"
        />
      </Panel>
    </Screen>
  );
}
