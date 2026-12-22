/**
 * The shop: a short shelf of real things, each a true picture of itself.
 *
 * Built on the design kit, on daylight (docs/design/SYSTEM.md). Only things
 * with real art are listed (`shopShelves` in `packages/content`), so the
 * grid is a few large cards rather than a long list of stand-ins. A card
 * opens the till; the till buys through the one purse under one intent id.
 *
 * The screen does no money maths. What a thing costs is `priceOf`, whether
 * the purse covers it is `reviewPurchase`, and what is left comes back on
 * the receipt.
 */

import { useMemo, useState } from 'react';
import {
  SHOP_LINE,
  fillsOf,
  formatCoinsFull,
  shopShelves,
  t,
  type Buyable,
  type ShelfId,
} from '@roomate/content';
import { priceOf, reviewPurchase } from '@roomate/sim';
import { Card, EmptyState, IconButton, Price, Surface, Tabs, Thumb } from '../kit/index.ts';
import { ArrowLeft, Backpack, BadgeCheck, Utensils } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/index.ts';
import { useProfile } from '../state/profile.ts';
import { useThings } from '../state/things.ts';
import { useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter } from '../state/router.ts';
import { useEscapeBack } from '../state/useEscapeBack.ts';
import { useToasts } from '../state/toasts.ts';
import { newIntentId } from '../state/intent.ts';
import { purse } from '../state/onePurse.ts';
import { TillSheet, type TillView } from './shop/TillSheet.tsx';
import styles from './shop/shop.module.css';

type Filter = ShelfId | 'all';

export function ShopScreen(): React.JSX.Element {
  useEscapeBack();
  useJarInStep();
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const coinsMinor = useProfile((s) => s.coinsMinor);
  const characterId = useProfile((s) => s.characterId);
  const playerBuild = useProfile((s) => s.build);
  const outfit = useProfile((s) => s.outfit);
  const inventory = useThings((s) => s.inventory);
  const wallet = useJar((s) => s.wallet);
  const putOn = useThings((s) => s.putOn);
  const at = useJarClock();
  const pushToast = useToasts((s) => s.push);
  const [chosen, setFilter] = useState<Filter | null>(null);
  const [till, setTill] = useState<TillView | null>(null);
  const [paying, setPaying] = useState(false);

  /* Clothes that do not fit this raccoon's build are never put in front of him. */
  const shelves = useMemo(() => shopShelves(characterId), [characterId]);
  const tabs = useMemo<readonly { readonly id: Filter; readonly label: string }[]>(
    () => [
      { id: 'all', label: t('shop.filter.all') },
      ...shelves.map((shelf) => ({ id: shelf.id, label: shelf.label })),
    ],
    [shelves],
  );
  /* Opens on Food when there is any: what a new player can afford and wants. */
  const filter: Filter = chosen ?? (shelves.some((shelf) => shelf.id === 'food') ? 'food' : 'all');
  const shown: readonly Buyable[] =
    filter === 'all'
      ? shelves.flatMap((shelf) => shelf.items)
      : (shelves.find((shelf) => shelf.id === filter)?.items ?? []);

  /**
   * How many coins short the purse is for the thing on the till. Asked of
   * the same rule the purchase runs, against the wallet as it stands: reading
   * it here must not write a catch-up line in the middle of a render.
   */
  const shortBy = (itemId: string): number => {
    const review = reviewPurchase({ wallet, inventory }, itemId);
    return !review.ok && review.code === 'short' ? review.shortByMinor : 0;
  };

  const confirm = (item: Buyable, intentId: string): void => {
    if (paying) return;
    setPaying(true);
    void purse()
      .buy({ intentId, itemId: item.id, count: 1 }, at)
      .then((done) => {
        if (done.ok) {
          if (!done.replayed) feedback('coin');
          setTill({
            stage: 'receipt',
            item,
            paidMinor: done.receipt.paidMinor,
            leftMinor: done.receipt.leftMinor,
            place: done.receipt.place,
            lineId: done.receipt.lineId,
          });
          return;
        }
        feedback('error');
        /*
         * The till stays open and says why, in place. A refusal that could
         * pass on a second try keeps this intent, so trying again can only
         * ever be the same one purchase.
         */
        const line =
          done.code === 'short'
            ? t('shop.short.by', { amount: formatCoinsFull(done.shortByMinor) })
            : done.reason;
        setTill({ stage: 'ask', item, intentId, failure: { line, retry: done.retry } });
      })
      .finally(() => {
        setPaying(false);
      });
  };

  const wearNow = (lineId: number): void => {
    const on = putOn(lineId);
    setTill(null);
    if (on.ok) go('wardrobe');
    else pushToast(on.reason, 'warning');
  };

  return (
    <Surface ground="day" className={styles.screen} testId="shop-screen">
      <header className={styles.header}>
        <IconButton
          icon={ArrowLeft}
          label={t('shop.back')}
          onClick={() => {
            back();
          }}
          testId="shop-back"
        />
        <h1 className={styles.title}>{t('shop.title')}</h1>
        <span className={styles.purse}>
          <Price amountMinor={coinsMinor} testId="shop-purse" />
        </span>
        <IconButton
          icon={Backpack}
          label={t('shop.toBag')}
          onClick={() => {
            go('inventory');
          }}
          testId="shop-to-bag"
        />
      </header>

      {tabs.length > 2 ? (
        <div className={styles.tabs}>
          <Tabs
            items={tabs}
            value={filter}
            onChange={setFilter}
            label={t('shop.heading')}
            testId="shop-tabs"
          />
        </div>
      ) : null}

      <main className={styles.body}>
        <p className={styles.line} data-testid="shop-line">
          {filter === 'all'
            ? SHOP_LINE
            : (shelves.find((shelf) => shelf.id === filter)?.line ?? SHOP_LINE)}
        </p>
        {shown.length === 0 ? (
          <EmptyState
            characterId={characterId}
            title={t('shop.empty.title')}
            detail={t('shop.empty.line')}
            testId="shop-empty"
          />
        ) : (
          <ul className={styles.grid}>
            {shown.map((item) => {
              const price = priceOf(item.id) ?? item.priceMinor;
              const short = coinsMinor < price;
              const fills = fillsOf(item.id);
              return (
                <li key={item.id} data-testid={`shop-item-${item.id}`}>
                  <Card
                    flush
                    className={styles.card}
                    ariaLabel={`${item.name}, ${formatCoinsFull(price)}`}
                    onClick={() => {
                      setTill({ stage: 'ask', item, intentId: newIntentId() });
                    }}
                    testId={`shop-buy-${item.id}`}
                  >
                    <span className={cx(styles.picture, item.consumable && styles.packshot)}>
                      <Thumb itemId={item.id} size="l" />
                    </span>
                    <span className={styles.words}>
                      <span className={styles.name}>{item.name}</span>
                      <Price amountMinor={price} />
                      {fills === undefined ? null : (
                        <span className={styles.fills}>
                          <Utensils size={16} aria-hidden />
                          {t('shop.fills', { amount: String(fills) })}
                        </span>
                      )}
                      {short ? (
                        <span className={styles.shortBy}>
                          {t('shop.card.short', { amount: formatCoinsFull(price - coinsMinor) })}
                        </span>
                      ) : null}
                      {inventory.items.some((line) => line.itemId === item.id) ? (
                        <span className={styles.owned}>
                          <BadgeCheck size={16} aria-hidden />
                          {t('shop.owned')}
                        </span>
                      ) : null}
                    </span>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <TillSheet
        view={till}
        paying={paying}
        purseMinor={coinsMinor}
        shortByMinor={till?.stage === 'ask' ? shortBy(till.item.id) : 0}
        characterId={characterId}
        build={playerBuild}
        outfit={outfit}
        onBuy={() => {
          if (till?.stage === 'ask') confirm(till.item, till.intentId);
        }}
        onClose={() => {
          setTill(null);
        }}
        onWear={wearNow}
        onPlace={() => {
          setTill(null);
          go('place');
        }}
        onSee={() => {
          setTill(null);
          go('inventory');
        }}
      />
    </Surface>
  );
}
