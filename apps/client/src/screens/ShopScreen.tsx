import { useState } from 'react';
import { BadgeCheck, Store } from 'lucide-react';
import {
  formatCoinsFull,
  formatNumber,
  SHOP_CATEGORY_LABEL,
  SHOP_CATEGORY_LINE,
  SHOP_ITEMS,
  t,
  type ShopCategory,
  type ShopItemDef,
} from '@roomate/content';
import {
  Badge,
  Button,
  Chip,
  CoinChip,
  EmptyState,
  Modal,
  Panel,
  Screen,
  TabBar,
  cx,
  feedback,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { ItemIcon } from './parts/itemIcons.tsx';
import { SubHeader } from './SubHeader.tsx';
import styles from './parts/itemGrid.module.css';

type Filter = ShopCategory | 'all';

/**
 * The shelves, read off the catalogue rather than typed out here: a new
 * category in `packages/content` puts a new chip on the shop by itself.
 */
const CATEGORIES: readonly ShopCategory[] = [
  ...new Set(SHOP_ITEMS.map((item) => item.category)),
];

const FILTERS: readonly { readonly id: Filter; readonly label: string }[] = [
  { id: 'all', label: t('shop.filter.all') },
  ...CATEGORIES.map((id) => ({ id, label: SHOP_CATEGORY_LABEL[id] })),
];

/**
 * What the till is showing: the question, then the receipt.
 *
 * One card, two stages, rather than two cards. A second modal opening while
 * the first was still sliding out put two scrims on the screen at once, and
 * the receipt could land behind the one that was leaving.
 */
type Till =
  | { readonly stage: 'ask'; readonly item: ShopItemDef }
  | { readonly stage: 'receipt'; readonly item: ShopItemDef; readonly leftMinor: number };

/**
 * The corner shop.
 *
 * Real stock from `packages/content`, bought with the coins in the player's
 * purse. A keepsake can be owned once; food can be stocked up. Nothing here
 * costs real money and nothing is a surprise: the price is on the tile and
 * the purchase is confirmed before a coin moves.
 */
export function ShopScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const coinsMinor = useProfile((s) => s.coinsMinor);
  const owned = useProfile((s) => s.owned);
  const buy = useProfile((s) => s.buy);
  const pushToast = useToasts((s) => s.push);
  const [filter, setFilter] = useState<Filter>('all');
  const [till, setTill] = useState<Till | null>(null);

  const shown = SHOP_ITEMS.filter((item) => filter === 'all' || item.category === filter);

  const confirm = (item: ShopItemDef): void => {
    const done = buy(item.id);
    if (done) {
      feedback('coin');
      setTill({ stage: 'receipt', item, leftMinor: Math.max(0, coinsMinor - item.price) });
    } else {
      setTill(null);
      feedback('error');
      pushToast(t('shop.short.toast'), 'warning');
    }
  };

  return (
    <Screen
      fill
      wide
      testId="shop-screen"
      header={
        <SubHeader
          title={t('shop.title')}
          onBack={() => {
            back('home');
          }}
          right={<CoinChip amountMinor={coinsMinor} testId="shop-purse" />}
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="shop"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <div className={styles.filters} role="group" aria-label={t('shop.heading')}>
        {FILTERS.map((option) => (
          <Chip
            key={option.id}
            selected={filter === option.id}
            onClick={() => {
              setFilter(option.id);
            }}
            testId={`shop-filter-${option.id}`}
          >
            {option.label}
          </Chip>
        ))}
      </div>

      <Panel
        title={filter === 'all' ? t('shop.heading') : SHOP_CATEGORY_LABEL[filter]}
        fill
      >
        <p className={styles.shelfLine}>
          {filter === 'all' ? t('shop.count.n', { count: formatNumber(shown.length) }) : SHOP_CATEGORY_LINE[filter]}
        </p>
        {shown.length === 0 ? (
          <div className={styles.centre}>
            <EmptyState
              icon={<Store size={40} strokeWidth={2} />}
              title={t('shop.empty.title')}
              line={t('shop.empty.line')}
              testId="shop-empty"
            />
          </div>
        ) : (
          <ul className={styles.grid}>
            {shown.map((item, index) => {
              const held = owned[item.id] ?? 0;
              const keepsakeOwned = !item.consumable && held > 0;
              const short = coinsMinor < item.price;
              return (
                <li
                  key={item.id}
                  className={styles.tile}
                  style={vars({ '--i': String(index) })}
                  data-testid={`shop-item-${item.id}`}
                >
                  <span className={styles.art} aria-hidden="true">
                    <ItemIcon icon={item.icon} />
                  </span>
                  <span className={styles.name}>{item.name}</span>
                  <span className={styles.line}>{item.line}</span>
                  <div className={styles.foot}>
                    <span className={cx(styles.price, short && !keepsakeOwned && styles.short)}>
                      <img
                        className={styles.coin}
                        src="/brand/coin.svg"
                        alt=""
                        width={18}
                        height={18}
                      />
                      {formatCoinsFull(item.price)}
                    </span>
                    {keepsakeOwned ? (
                      <span className={styles.ownedTag}>
                        <BadgeCheck size={16} strokeWidth={2.6} aria-hidden />
                        {t('shop.owned')}
                      </span>
                    ) : (
                      <Button
                        size="s"
                        variant={short ? 'secondary' : 'primary'}
                        disabled={short}
                        onClick={() => {
                          setTill({ stage: 'ask', item });
                        }}
                        testId={`shop-buy-${item.id}`}
                      >
                        {short ? t('shop.short') : t('shop.buy')}
                      </Button>
                    )}
                  </div>
                  {item.consumable && held > 0 ? (
                    <span className={styles.badge}>
                      <Badge tone="jade" label={t('shop.held.n', { count: formatNumber(held) })}>
                        {held}
                      </Badge>
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Modal
        open={till !== null}
        title={till?.stage === 'receipt' ? t('shop.receipt.title') : t('shop.confirm.title')}
        onClose={() => {
          setTill(null);
        }}
        actions={
          till?.stage === 'receipt' ? (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setTill(null);
                }}
                testId="shop-receipt-keep"
              >
                {t('shop.receipt.keep')}
              </Button>
              <Button
                onClick={() => {
                  setTill(null);
                  go('inventory');
                }}
                testId="shop-receipt-bag"
              >
                {t('shop.receipt.bag')}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setTill(null);
                }}
              >
                {t('shop.confirm.keep')}
              </Button>
              <Button
                feedback="none"
                onClick={() => {
                  if (till !== null) confirm(till.item);
                }}
                testId="shop-confirm"
              >
                {t('shop.confirm.go')}
              </Button>
            </>
          )
        }
        testId={till?.stage === 'receipt' ? 'shop-receipt' : 'shop-confirm-modal'}
      >
        {till === null ? null : (
          <div className={styles.confirm}>
            <span className={styles.art} aria-hidden="true">
              <ItemIcon icon={till.item.icon} />
            </span>
            <span className={styles.name}>{till.item.name}</span>
            <span className={styles.line}>
              {till.stage === 'receipt' ? t('shop.receipt.line') : till.item.line}
            </span>
            {till.stage === 'ask' ? (
              <span className={styles.price}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={18} height={18} />
                {formatCoinsFull(till.item.price)}
              </span>
            ) : (
              <dl className={styles.receipt}>
                <dt className={styles.receiptLabel}>{t('shop.receipt.paid')}</dt>
                <dd className={styles.receiptValue}>
                  <img
                    className={styles.coin}
                    src="/brand/coin.svg"
                    alt=""
                    width={16}
                    height={16}
                  />
                  {formatCoinsFull(till.item.price)}
                </dd>
                <dt className={styles.receiptLabel}>{t('shop.receipt.left')}</dt>
                <dd className={styles.receiptValue}>
                  <img
                    className={styles.coin}
                    src="/brand/coin.svg"
                    alt=""
                    width={16}
                    height={16}
                  />
                  {formatCoinsFull(till.leftMinor)}
                </dd>
              </dl>
            )}
          </div>
        )}
      </Modal>

    </Screen>
  );
}
