import { Store } from 'lucide-react';
import { t } from '@roomate/content';
import { CoinChip, EmptyState, Panel, Screen, TabBar } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './emptyScreen.module.css';

export function ShopScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const coinsMinor = useProfile((s) => s.coinsMinor);

  return (
    <Screen
      fill
      testId="shop-screen"
      header={
        <SubHeader
          title={t('shop.title')}
          onBack={() => {
            back('home');
          }}
          right={<CoinChip amountMinor={coinsMinor} />}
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
      <Panel title={t('shop.heading')} fill>
        <div className={styles.centre}>
          <EmptyState
            icon={<Store size={40} strokeWidth={2} />}
            title={t('shop.empty.title')}
            line={t('shop.empty.line')}
            testId="shop-empty"
          />
        </div>
      </Panel>
    </Screen>
  );
}
