import { useState } from 'react';
import { Backpack, BadgeCheck, Shirt, Utensils } from 'lucide-react';
import {
  formatCoinsFull,
  formatList,
  formatNumber,
  getShopItem,
  isWearable,
  isWearing,
  wearableFor,
  NEED_DISPLAY,
  SHOP_CATEGORY_LABEL,
  SHOP_ITEMS,
  t,
  type NeedKey,
  type WearSlot,
  type ShopCategory,
  type ShopItemDef,
} from '@roomate/content';
import { Badge, Button, EmptyState, Panel, Screen, Sheet, TabBar, vars } from '../ui/index.ts';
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
/** "Hunger and Sanity" — the needs an item fills, in the player's words. */
function fills(deltas: Partial<Record<NeedKey, number>>): string {
  return formatList(
    (Object.keys(deltas) as NeedKey[])
      .filter((key) => (deltas[key] ?? 0) > 0)
      .map((key) => NEED_DISPLAY[key].label),
  );
}

export function InventoryScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const owned = useProfile((s) => s.owned);
  const outfit = useProfile((s) => s.outfit);
  const wear = useProfile((s) => s.wear);
  const takeOff = useProfile((s) => s.takeOff);
  const [open, setOpen] = useState<string | null>(null);
  const shown: ShopItemDef | undefined = open === null ? undefined : getShopItem(open);

  const held = SHOP_ITEMS.map((item) => ({ item, count: owned[item.id] ?? 0 })).filter(
    (entry) => entry.count > 0,
  );
  const total = held.reduce((sum, entry) => sum + entry.count, 0);
  /* Grouped by shelf, in the order the catalogue lists them. */
  const shelves: readonly [ShopCategory, typeof held][] = [
    ...new Set(held.map((entry) => entry.item.category)),
  ].map((category) => [category, held.filter((entry) => entry.item.category === category)]);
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
            <Button
              size="s"
              variant="secondary"
              icon={<Shirt size={16} strokeWidth={2.6} />}
              onClick={() => {
                go('wardrobe');
              }}
              testId="inventory-wardrobe"
            >
              {t('inventory.wardrobe')}
            </Button>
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
          shelves.map(([category, entries]) => (
            <section key={category} className={styles.shelf}>
              <h3 className={styles.shelfName}>{SHOP_CATEGORY_LABEL[category]}</h3>
              <ul className={styles.grid}>
                {entries.map(({ item, count }, index) => (
                  <li
                    key={item.id}
                    className={styles.tile}
                    style={vars({ '--i': String(index) })}
                    data-testid={`inventory-item-${item.id}`}
                  >
                    <button
                      type="button"
                      className={styles.tileOpen}
                      onClick={() => {
                        setOpen(item.id);
                      }}
                      aria-label={t('inventory.open.n', { name: item.name })}
                      data-testid={`inventory-open-${item.id}`}
                    >
                      <span className={styles.art} aria-hidden="true">
                        <ItemIcon icon={item.icon} />
                      </span>
                      <span className={styles.name}>{item.name}</span>
                      <span className={styles.line}>{item.line}</span>
                    </button>
                    <div className={styles.foot}>
                      {isWearable(item.id) ? (
                        <span
                          className={styles.ownedTag}
                          data-testid={`inventory-wear-tag-${item.id}`}
                        >
                          <Shirt size={16} strokeWidth={2.6} aria-hidden />
                          {isWearing(outfit, item.id)
                            ? t('inventory.wearing')
                            : t('inventory.sheet.wear')}
                        </span>
                      ) : item.use !== undefined ? (
                        /*
                         * Not a use button. Using a thing changes how the
                         * raccoon feels, and that only means something while
                         * a day is running — so the sheet behind this tile
                         * offers the way into the flat, where the bar moves
                         * in front of you. A Use button out here would only
                         * delete the item.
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
            </section>
          ))
        )}
      </Panel>

      <Sheet
        open={shown !== undefined}
        title={shown?.name ?? t('inventory.title')}
        onClose={() => {
          setOpen(null);
        }}
        testId="inventory-sheet"
      >
        {shown === undefined ? null : (
          <div className={styles.sheet}>
            <div className={styles.sheetHead}>
              <span className={styles.art} aria-hidden="true">
                <ItemIcon icon={shown.icon} size={34} />
              </span>
              <div className={styles.sheetText}>
                <span className={styles.name}>{shown.name}</span>
                <span className={styles.line}>{shown.line}</span>
              </div>
            </div>
            <dl className={styles.receipt}>
              <dt className={styles.receiptLabel}>{t('inventory.count')}</dt>
              <dd className={styles.receiptValue}>
                {formatNumber(owned[shown.id] ?? 0)}
              </dd>
              <dt className={styles.receiptLabel}>{t('inventory.sheet.worth')}</dt>
              <dd className={styles.receiptValue}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={16} height={16} />
                {formatCoinsFull(shown.price)}
              </dd>
            </dl>
            {isWearable(shown.id) ? (
              <WearActions
                itemId={shown.id}
                outfit={outfit}
                onWear={wear}
                onTakeOff={takeOff}
                onWardrobe={() => {
                  setOpen(null);
                  go('wardrobe');
                }}
              />
            ) : shown.use === undefined ? (
              <p className={styles.line}>{t('inventory.sheet.keeponly')}</p>
            ) : (
              <>
                <p className={styles.line}>
                  {t('inventory.sheet.fills', { needs: fills(shown.use.needDeltas) })}
                </p>
                <Button
                  block
                  onClick={() => {
                    setOpen(null);
                    go('play');
                  }}
                  testId="inventory-sheet-use"
                >
                  {t('inventory.sheet.use')}
                </Button>
              </>
            )}
          </div>
        )}
      </Sheet>
    </Screen>
  );
}

interface WearActionsProps {
  readonly itemId: string;
  readonly outfit: Readonly<Partial<Record<WearSlot, string>>>;
  readonly onWear: (itemId: string) => void;
  readonly onTakeOff: (slot: WearSlot) => void;
  readonly onWardrobe: () => void;
}

/**
 * Putting a thing on, from the inventory.
 *
 * The slot rules live in `packages/content` and the outfit lives in the
 * profile; this only asks. The wardrobe is one tap away because that is
 * where the raccoon is standing there wearing it.
 */
function WearActions({
  itemId,
  outfit,
  onWear,
  onTakeOff,
  onWardrobe,
}: WearActionsProps): React.JSX.Element {
  const wearable = wearableFor(itemId);
  const on = isWearing(outfit, itemId);
  return (
    <>
      <Button
        block
        variant={on ? 'secondary' : 'primary'}
        onClick={() => {
          if (on && wearable !== undefined) onTakeOff(wearable.slot);
          else onWear(itemId);
        }}
        testId={`inventory-sheet-wear-${itemId}`}
      >
        {on ? t('inventory.sheet.takeoff') : t('inventory.sheet.wear')}
      </Button>
      <Button block variant="secondary" onClick={onWardrobe} testId="inventory-sheet-wardrobe">
        {t('inventory.wardrobe')}
      </Button>
    </>
  );
}
