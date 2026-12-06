import { Backpack, BadgeCheck, Utensils } from 'lucide-react';
import { formatCoinsFull, formatNumber, SHOP_ITEMS, t } from '@roomate/content';
import { Badge, Button, EmptyState, Panel, Screen, TabBar, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { ItemIcon } from './parts/itemIcons.tsx';
import { SubHeader } from './SubHeader.tsx';
import styles from './parts/itemGrid.module.css';

/**
 * What the player is carrying.
 *
 * Driven by the same stock list as the shop, so an item can only be here if
 * it was bought. Food can be used up; a keepsake stays. The empty state is
 * honest and takes you to the shop rather than apologising.
 */
export function InventoryScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const owned = useProfile((s) => s.owned);

  const held = SHOP_ITEMS.map((item) => ({ item, count: owned[item.id] ?? 0 })).filter(
    (entry) => entry.count > 0,
  );
  const total = held.reduce((sum, entry) => sum + entry.count, 0);
  const worth = held.reduce((sum, entry) => sum + entry.count * entry.item.price, 0);

  return (
    /*
     * Full of things this is a grid of tiles and wants the room; empty it is
     * one apology, which should not be stretched across a whole laptop.
     */
    <Screen
      fill
      wide={held.length > 0}
      testId="inventory-screen"
      header={
        <SubHeader
          title={t('inventory.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      {held.length === 0 ? null : (
        <Panel>
          <div className={styles.summary}>
            <div>
              <span className={styles.summaryLabel}>{t('inventory.count')}</span>
              <div className={styles.summaryValue} data-testid="inventory-count">
                {total}
              </div>
            </div>
            <div>
              <span className={styles.summaryLabel}>{t('inventory.worth')}</span>
              <div className={styles.summaryValue}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={18} height={18} />
                {formatCoinsFull(worth)}
              </div>
            </div>
          </div>
        </Panel>
      )}

      <Panel title={t('inventory.heading')} fill>
        {held.length === 0 ? (
          <div className={styles.centre}>
            <EmptyState
              icon={<Backpack size={40} strokeWidth={2} />}
              title={t('inventory.empty.title')}
              line={t('inventory.empty.line')}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    go('shop');
                  }}
                  testId="inventory-to-shop"
                >
                  {t('inventory.empty.action')}
                </Button>
              }
              testId="inventory-empty"
            />
          </div>
        ) : (
          <ul className={styles.grid}>
            {held.map(({ item, count }, index) => (
              <li
                key={item.id}
                className={styles.tile}
                style={vars({ '--i': String(index) })}
                data-testid={`inventory-item-${item.id}`}
              >
                <span className={styles.art} aria-hidden="true">
                  <ItemIcon icon={item.icon} />
                </span>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.line}>{item.line}</span>
                <div className={styles.foot}>
                  {item.use !== undefined ? (
                    /*
                     * Not a button. Using a thing changes how the raccoon
                     * feels, and that only means something while a day is
                     * running — so it happens in the flat's pause sheet,
                     * where the bar moves in front of you. A Use button out
                     * here would only delete the item.
                     */
                    <span className={styles.ownedTag} data-testid={`inventory-use-${item.id}`}>
                      <Utensils size={16} strokeWidth={2.6} aria-hidden />
                      {t('inventory.use')}
                    </span>
                  ) : (
                    <span className={styles.ownedTag}>
                      <BadgeCheck size={16} strokeWidth={2.6} aria-hidden />
                      {t('inventory.keep')}
                    </span>
                  )}
                </div>
                {count > 1 ? (
                  <span className={styles.badge}>
                    <Badge
                      tone="jade"
                      label={t('inventory.carried.n', { count: formatNumber(count) })}
                    >
                      {count}
                    </Badge>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Screen>
  );
}
