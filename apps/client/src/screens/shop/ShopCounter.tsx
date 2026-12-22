/**
 * The counter: the keeper, the one thing being thought about, and Buy.
 *
 * The one gold action of the shop lives here and nowhere else. It decides
 * nothing: the price, whether the purse covers it and what came of buying
 * are the caller's.
 */

import { lazy, Suspense, useCallback, useRef, useState, type Ref } from 'react';
import { fillsOf, formatCoinsFull, t, type Buyable } from '@roomate/content';
import { Button, Icon, Price } from '../../kit/index.ts';
import { ErrorBoundary } from '../../ui/ErrorBoundary.tsx';
import { Backpack, Home } from '../../ui/icons/index.ts';
import { cx } from '../../ui/cx.ts';
import { usePresence } from '../../ui/usePresence.ts';
import type { KeeperMood } from '../../scene/shop/CounterScene.tsx';
import { BellyBar } from './BellyBar.tsx';
import styles from './counter.module.css';

const Scene = lazy(async () => ({
  default: (await import('../../scene/shop/CounterScene.tsx')).CounterScene,
}));

/** How long the bubble takes to go: `--rm-dur-exit`. */
const BUBBLE_OUT_MS = 180;

export interface ShopCounterProps {
  readonly item: Buyable;
  readonly priceMinor: number;
  /** How many coins short, or zero when the purse covers it. */
  readonly shortByMinor: number;
  readonly hunger: number;
  /** How many of these he already has. */
  readonly owned: number;
  /** False while the thing just sold is on its way to the bag. */
  readonly onCounter: boolean;
  readonly serial: number;
  readonly mood: KeeperMood;
  /** What he is saying, or null when he has said it. */
  readonly line: string | null;
  readonly still: boolean;
  readonly paying: boolean;
  readonly failure: { readonly line: string; readonly retry: boolean } | null;
  /** Bought just now and waiting for a spot in the flat. */
  readonly toPlace: boolean;
  /** A thing held one at a time, and he has it. */
  readonly already: boolean;
  readonly thingRef: Ref<HTMLSpanElement>;
  /** The keeper is standing there and the room is lit. */
  readonly onReady: () => void;
  readonly onBuy: () => void;
  readonly onPlace: () => void;
}

export function ShopCounter({
  item,
  priceMinor,
  shortByMinor,
  hunger,
  owned,
  onCounter,
  serial,
  mood,
  line,
  still,
  paying,
  failure,
  toPlace,
  already,
  thingRef,
  onReady,
  onBuy,
  onPlace,
}: ShopCounterProps): React.JSX.Element {
  const bubble = usePresence(line !== null, BUBBLE_OUT_MS);
  /* The room comes up once he is standing in it, never a counter with nobody there. */
  const [ready, setReady] = useState(false);
  const tell = useRef(onReady);
  tell.current = onReady;
  const arrived = useCallback(() => {
    setReady(true);
    tell.current();
  }, []);
  /* The words stay in the bubble while it goes. */
  const [said, setSaid] = useState(line);
  if (line !== null && line !== said) setSaid(line);
  const eaten = fillsOf(item.id) !== undefined;
  const refused = failure !== null && !failure.retry;
  return (
    <section className={styles.counter} aria-label={t('shop.counter')} data-testid="shop-counter">
      <div className={styles.scene} data-mood={mood} data-ready={ready}>
        <ErrorBoundary fallback={null} resetKey="shop-counter">
          <Suspense fallback={null}>
            <div className={cx(styles.lit, ready && styles.litIn)}>
              <Scene
                itemId={onCounter ? item.id : null}
                serial={serial}
                mood={mood}
                still={still}
                onReady={arrived}
              />
            </div>
          </Suspense>
        </ErrorBoundary>
        {/* Where the thing stands in the scene: what a sale lifts off from. */}
        <span className={styles.thingAt} ref={thingRef} aria-hidden="true" />
        <p
          className={cx(styles.bubble, bubble.state === 'leaving' && styles.bubbleOut)}
          aria-live="polite"
          data-rm="day"
          data-testid="shop-keeper-line"
          hidden={!bubble.mounted}
          key={said ?? 'quiet'}
        >
          {said}
        </p>
      </div>

      <div className={styles.panel} data-testid="shop-panel">
        <div className={styles.what}>
          <h2 className={styles.name} data-testid="shop-picked">
            {item.name}
          </h2>
          {owned > 0 ? (
            <span className={styles.have} data-testid="shop-held">
              {t(item.placeable ? 'shop.have' : 'shop.inBag', { count: String(owned) })}
            </span>
          ) : null}
          <Price amountMinor={priceMinor} testId="shop-till-price" />
        </div>
        {eaten ? (
          <BellyBar itemId={item.id} hunger={hunger} />
        ) : (
          <p className={styles.goes}>
            <Icon icon={item.placeable ? Home : Backpack} size="s" />
            {toPlace ? t('shop.inFlat') : item.placeable ? t('shop.goes.flat') : t('shop.goes.bag')}
          </p>
        )}
        <div className={styles.act}>
          {toPlace ? (
            <Button variant="secondary" size="l" onClick={onPlace} testId="shop-receipt-place">
              {t('till.place')}
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="l"
            block
            feedback="none"
            loading={paying}
            loadingLabel={t('shop.paying')}
            disabled={shortByMinor > 0 || refused || already}
            onClick={onBuy}
            testId="shop-confirm"
          >
            {already
              ? t('shop.owned')
              : shortByMinor > 0
                ? t('shop.card.short', { amount: formatCoinsFull(shortByMinor) })
                : failure?.retry === true
                  ? t('shop.retry')
                  : t('till.buy')}
          </Button>
        </div>
        {failure === null || already ? null : (
          <p className={styles.failed} role="alert" data-testid="shop-till-failure">
            {failure.line}
          </p>
        )}
      </div>
    </section>
  );
}
