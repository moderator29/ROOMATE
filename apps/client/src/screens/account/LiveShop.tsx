import { useState } from 'react';
import {
  Armchair,
  Cake,
  Flower2,
  Shirt,
  Sprout,
  Store,
  Ticket,
  type IconComponent,
} from '../../ui/icons/index.ts';
import { formatNumber, t, type CopyId } from '@roomate/content';
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  FailureState,
  LoadingState,
  Modal,
  Panel,
  Screen,
  TabBar,
  cx,
  feedback,
  vars,
} from '../../ui/index.ts';
import { formatCoin } from '../../lib/coin.ts';
import { useWallet, useWalletInStep } from '../../lib/wallet.ts';
import type { LiveItem } from '../../lib/economy.ts';
import { isRoute, useRouter } from '../../state/router.ts';
import { SHELL_TABS } from '../navigation.tsx';
import { SubHeader } from '../SubHeader.tsx';
import grid from '../parts/itemGrid.module.css';
import styles from './shop.module.css';

/**
 * The real corner shop: the server's stock, the server's prices, the
 * server's balance.
 *
 * What the client sends is an item's id. It never sends a price and never
 * sends a balance — `buy_item` reads the price inside the same transaction
 * that debits the wallet, writes the inventory line and appends the ledger
 * line. So the receipt here prints the balance the function returned, not a
 * subtraction done in a browser.
 *
 * While a purchase is in flight the button says "Paying" and the balance on
 * the header does not move. A refusal shows the database's own sentence —
 * "not enough Coin: 1500 needed, 200 held" — because the one place humour
 * and vagueness must never go is a price or a payment.
 */

/** One shelf's mark and name, by the category the server gives it. */
const SHELF: Readonly<Record<string, { readonly icon: IconComponent; readonly label: CopyId }>> = {
  wearable: { icon: Shirt, label: 'shop.cat.wearable' },
  furniture: { icon: Armchair, label: 'shop.cat.furniture' },
  food: { icon: Cake, label: 'shop.cat.food' },
  decor: { icon: Sprout, label: 'shop.cat.decor' },
  gift: { icon: Flower2, label: 'shop.cat.gift' },
  ticket: { icon: Ticket, label: 'shop.cat.ticket' },
};

function shelfLabel(category: string): string {
  const shelf = SHELF[category];
  return t(shelf === undefined ? 'shop.cat.other' : shelf.label);
}

function ShelfMark({ category }: { readonly category: string }): React.JSX.Element {
  const Mark = SHELF[category]?.icon ?? Store;
  return <Mark size={30} strokeWidth={2} />;
}

/**
 * What the till is showing: the question, then the receipt. One card, two
 * stages, so two scrims can never be on screen at once.
 */
type Till =
  | { readonly stage: 'buy'; readonly item: LiveItem }
  | { readonly stage: 'sell'; readonly item: LiveItem }
  | {
      readonly stage: 'receipt';
      readonly item: LiveItem;
      /** Signed: what left the wallet, or what came back into it. */
      readonly movedMinor: number;
      readonly leftMinor: number;
    };

export function LiveShop(): React.JSX.Element {
  useWalletInStep();
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const phase = useWallet((s) => s.phase);
  const catalogue = useWallet((s) => s.catalogue);
  const holdings = useWallet((s) => s.holdings);
  const balanceMinor = useWallet((s) => s.balanceMinor);
  const paying = useWallet((s) => s.paying);
  const selling = useWallet((s) => s.selling);
  const refusal = useWallet((s) => s.refusal);
  const load = useWallet((s) => s.load);
  const buy = useWallet((s) => s.buy);
  const sell = useWallet((s) => s.sell);
  const [filter, setFilter] = useState<string>('all');
  const [till, setTill] = useState<Till | null>(null);

  const shelves = [...new Set(catalogue.map((item) => item.category))];
  const shown = catalogue.filter((item) => filter === 'all' || item.category === filter);
  const working = paying !== null || selling !== null;

  const confirmBuy = (item: LiveItem): void => {
    void buy(item.id).then((done) => {
      if (done === null) {
        setTill(null);
        feedback('error');
        return;
      }
      feedback('coin');
      setTill({
        stage: 'receipt',
        item,
        movedMinor: -item.priceMinor,
        leftMinor: done.balanceMinor,
      });
    });
  };

  const confirmSell = (item: LiveItem): void => {
    void sell(item.id).then((done) => {
      if (done === null) {
        setTill(null);
        feedback('error');
        return;
      }
      feedback('coin');
      setTill({
        stage: 'receipt',
        item,
        movedMinor: item.sellMinor,
        leftMinor: done.balanceMinor,
      });
    });
  };

  return (
    <Screen
      fill
      wide
      testId="live-shop-screen"
      header={
        <SubHeader
          title={t('shop.title')}
          onBack={() => {
            back();
          }}
          right={
            balanceMinor === null ? undefined : (
              /*
               * Not the kit's `CoinChip`: that reads the local purse's scale
               * and would print a 500 Coin balance as 5. See `lib/coin.ts`.
               */
              <span className={styles.purse} data-testid="live-shop-purse">
                <img src="/brand/coin.svg" alt="" width={22} height={22} />
                {formatCoin(balanceMinor)}
              </span>
            )
          }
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
      {phase === 'failed' ? (
        <Panel fill>
          <FailureState
            title={t('shop.live.failed')}
            line={refusal?.message ?? t('account.error.generic')}
            retryLabel={t('account.retry')}
            onRetry={() => {
              void load();
            }}
            testId="live-shop-failed"
          />
        </Panel>
      ) : phase !== 'ready' ? (
        <Panel fill>
          <LoadingState title={t('shop.live.loading')} testId="live-shop-loading" />
        </Panel>
      ) : (
        <>
          <div className={grid.filters} role="group" aria-label={t('shop.live.heading')}>
            <Chip
              selected={filter === 'all'}
              onClick={() => {
                setFilter('all');
              }}
              testId="live-filter-all"
            >
              {t('shop.filter.all')}
            </Chip>
            {shelves.map((category) => (
              <Chip
                key={category}
                selected={filter === category}
                onClick={() => {
                  setFilter(category);
                }}
                testId={`live-filter-${category}`}
              >
                {shelfLabel(category)}
              </Chip>
            ))}
          </div>

          <Panel title={filter === 'all' ? t('shop.live.heading') : shelfLabel(filter)} fill>
            {shown.length === 0 ? (
              <div className={grid.centre}>
                <EmptyState
                  icon={<Store size={40} strokeWidth={2} />}
                  title={t('shop.empty.title')}
                  line={t('shop.empty.line')}
                  testId="live-shop-empty"
                />
              </div>
            ) : (
              <ul className={grid.grid}>
                {shown.map((item, index) => {
                  const held = holdings[item.id] ?? 0;
                  const short = balanceMinor !== null && balanceMinor < item.priceMinor;
                  return (
                    <li
                      key={item.id}
                      className={grid.tile}
                      style={vars({ '--i': String(index) })}
                      data-testid={`live-item-${item.id}`}
                    >
                      <span className={grid.art} aria-hidden="true">
                        <ShelfMark category={item.category} />
                      </span>
                      <span className={grid.name}>{item.name}</span>
                      <span className={grid.line}>{item.blurb}</span>
                      <div className={grid.foot}>
                        <span className={cx(grid.price, short && grid.short)}>
                          <img
                            className={grid.coin}
                            src="/brand/coin.svg"
                            alt=""
                            width={18}
                            height={18}
                          />
                          {formatCoin(item.priceMinor)}
                        </span>
                        <div className={styles.buttons}>
                          {held > 0 && item.sellMinor > 0 ? (
                            <Button
                              size="s"
                              variant="secondary"
                              disabled={working}
                              loading={selling === item.id}
                              loadingLabel={t('shop.selling')}
                              onClick={() => {
                                setTill({ stage: 'sell', item });
                              }}
                              testId={`live-sell-${item.id}`}
                            >
                              {t('shop.sell')}
                            </Button>
                          ) : null}
                          <Button
                            size="s"
                            variant={short ? 'secondary' : 'primary'}
                            disabled={short || working}
                            loading={paying === item.id}
                            loadingLabel={t('shop.paying')}
                            onClick={() => {
                              setTill({ stage: 'buy', item });
                            }}
                            testId={`live-buy-${item.id}`}
                          >
                            {short ? t('shop.short') : t('shop.buy')}
                          </Button>
                        </div>
                      </div>
                      {held > 0 ? (
                        <span className={grid.badge}>
                          <Badge
                            tone="jade"
                            label={t('shop.held.n', { count: formatNumber(held) })}
                          >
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
        </>
      )}

      {refusal === null || till !== null ? null : (
        <p className={styles.refusal} role="alert" data-testid="live-shop-refusal">
          {refusal.message}
        </p>
      )}

      <Modal
        open={till !== null}
        title={till?.stage === 'receipt' ? t('shop.receipt.title') : t('shop.confirm.title')}
        onClose={() => {
          if (!working) setTill(null);
        }}
        actions={
          till?.stage === 'receipt' ? (
            <Button
              onClick={() => {
                setTill(null);
              }}
              testId="live-receipt-keep"
            >
              {t('shop.receipt.keep')}
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                disabled={working}
                onClick={() => {
                  setTill(null);
                }}
                testId="live-confirm-keep"
              >
                {t('shop.confirm.keep')}
              </Button>
              <Button
                feedback="none"
                loading={working}
                loadingLabel={till?.stage === 'sell' ? t('shop.selling') : t('shop.paying')}
                onClick={() => {
                  if (till === null) return;
                  if (till.stage === 'sell') confirmSell(till.item);
                  else if (till.stage === 'buy') confirmBuy(till.item);
                }}
                testId="live-confirm"
              >
                {till?.stage === 'sell' ? t('shop.sell') : t('shop.confirm.go')}
              </Button>
            </>
          )
        }
        testId={till?.stage === 'receipt' ? 'live-receipt' : 'live-confirm-modal'}
      >
        {till === null ? null : (
          <div className={grid.confirm}>
            <span className={grid.art} aria-hidden="true">
              <ShelfMark category={till.item.category} />
            </span>
            <span className={grid.name}>{till.item.name}</span>
            <span className={grid.line}>{till.item.blurb}</span>
            {till.stage === 'receipt' ? (
              <dl className={grid.receipt}>
                <dt className={grid.receiptLabel}>
                  {till.movedMinor < 0 ? t('shop.receipt.paid') : t('shop.sell')}
                </dt>
                <dd className={grid.receiptValue} data-testid="live-receipt-moved">
                  {formatCoin(Math.abs(till.movedMinor))}
                </dd>
                <dt className={grid.receiptLabel}>{t('shop.receipt.left')}</dt>
                <dd className={grid.receiptValue} data-testid="live-receipt-left">
                  {formatCoin(till.leftMinor)}
                </dd>
              </dl>
            ) : (
              <span className={grid.price}>
                <img className={grid.coin} src="/brand/coin.svg" alt="" width={18} height={18} />
                {formatCoin(till.stage === 'sell' ? till.item.sellMinor : till.item.priceMinor)}
              </span>
            )}
          </div>
        )}
      </Modal>
    </Screen>
  );
}
