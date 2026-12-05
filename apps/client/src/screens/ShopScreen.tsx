import { Store } from 'lucide-react';
import { CoinChip, EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';

export function ShopScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const coins = useProfile((s) => s.coins);

  return (
    <Screen
      testId="shop-screen"
      header={
        <SubHeader
          title="Shop"
          onBack={() => {
            back('home');
          }}
          right={<CoinChip amount={coins} />}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="shop"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title="Stock">
        <EmptyState
          icon={<Store size={40} strokeWidth={2} />}
          title="The shelves are bare"
          line="Furniture, outfits and snacks arrive with Season 1. Your coins keep until then."
          testId="shop-empty"
        />
      </Panel>
    </Screen>
  );
}
