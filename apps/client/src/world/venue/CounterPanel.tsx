/**
 * Standing at a counter: what is on it, what it costs here, and what it
 * costs somewhere else.
 *
 * The comparison is the point. A market is only worth a walk if the player
 * can see what the walk saved, so every selected line shows its price here
 * beside its price at every other venue that carries it — and when this
 * counter is not the cheapest, it says so in the player's own terms.
 *
 * Nothing here decides anything. The shelves, the prices, the hours and the
 * refusals all come out of `packages/content` and `packages/world`; this
 * renders them and sends one intent: buy this, here, this many. The price is
 * never passed in — the venue's own data decides it on the other side of the
 * call, so a screen cannot name what a thing costs.
 */

import { useMemo, useState } from 'react';
import { Lock, Minus, Plus, ShoppingBasket } from '../../ui/icons/index.ts';
import {
  AT_WORK_COPY,
  VENUES,
  counterOf,
  clockLabel,
  formatCoinsFull,
  shutLine,
  venueStock,
  bareLine,
  stockedShelves,
  venueStockLines,
  type CatalogueCategory,
  type CatalogueItem,
  type VenueDef,
} from '@roomate/content';
import { compareVenues, isOpenAt, orderTotalMinor, keeperLine } from '@roomate/world';
import { nextOnAt, whoIsOn, type SimClock } from '@roomate/sim';
import { Button, Chip, CoinChip, Sheet, tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { ItemThumb, shelfInOrder } from '../../thumbs/index.ts';
import { KeeperFace } from './KeeperFace.tsx';
import styles from './counter.module.css';
import { OnDutyList } from '../people/OnDutyList.tsx';

/** The most of one thing a player can order in a single press. */
const MOST = 6;

export interface CounterPanelProps {
  readonly venue: VenueDef | null;
  readonly clock: SimClock;
  readonly balanceMinor: number;
  readonly onClose: () => void;
  /** Sends the intent. The venue and the item go up; a price never does. */
  readonly onBuy: (
    venueId: string,
    itemId: string,
    count: number,
  ) =>
    | { readonly ok: true; readonly paidMinor: number }
    | { readonly ok: false; readonly reason: string };
}

/** A category id as a word a player reads. Capitalised, never a code. */
function shelfLabel(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export function CounterPanel({
  venue,
  clock,
  balanceMinor,
  onClose,
  onBuy,
}: CounterPanelProps): React.JSX.Element | null {
  const [shelf, setShelf] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [said, setSaid] = useState<string | null>(null);

  const open = venue !== null && isOpenAt(venue, clock.minuteOfDay);
  const stock = useMemo(() => (venue === null ? [] : venueStock(venue)), [venue]);
  const shelves = useMemo(() => (venue === null ? [] : stockedShelves(venue)), [venue]);
  const shownShelf =
    shelf !== null && shelves.includes(shelf as CatalogueCategory) ? shelf : (shelves[0] ?? null);

  const onShelf = useMemo(
    () => shelfInOrder(stock.filter((item) => item.category === shownShelf)),
    [stock, shownShelf],
  );

  /* A shelf with nothing on it is no tab; the keeper owns up to it instead. */
  const empty = venue === null ? null : bareLine(venue);

  const quotes = useMemo(() => {
    if (chosen === null) return [];
    return compareVenues(
      chosen,
      VENUES.map((shop) => ({ venue: shop, stock: venueStockLines(shop) })),
      clock.minuteOfDay,
    );
  }, [chosen, clock.minuteOfDay]);

  /* Who is working here this hour, and who opens up next: the rota's answer (Lane 22). */
  const { workplaceId, postId } = counterOf(venue === null ? '' : venue.id);
  const rotaHour = Math.floor(clock.minuteOfDay / 60);
  const onDuty = useMemo(
    () => whoIsOn(workplaceId, { day: clock.day, minuteOfDay: rotaHour * 60 }),
    [workplaceId, clock.day, rotaHour],
  );
  const backAt = useMemo(
    () => nextOnAt(workplaceId, postId, { day: clock.day, minuteOfDay: rotaHour * 60 }),
    [workplaceId, postId, clock.day, rotaHour],
  );

  if (venue === null) return null;

  const here = quotes.find((quote) => quote.venueId === venue.id) ?? null;
  const cheapest = quotes[0] ?? null;
  const total = chosen === null ? 0 : orderTotalMinor(venue, venueStockLines(venue), chosen, count);
  const afford = total > 0 && total <= balanceMinor;

  const pick = (item: CatalogueItem): void => {
    tap();
    setChosen((previous) => (previous === item.id ? null : item.id));
    setCount(1);
    setSaid(null);
  };

  const buy = (): void => {
    if (chosen === null) return;
    tap();
    const done = onBuy(venue.id, chosen, count);
    if (done.ok) {
      setSaid(keeperLine(venue.keeper, 'farewell', clock.minuteOfDay));
      setCount(1);
    } else {
      setSaid(done.reason);
    }
  };

  return (
    <Sheet open title={venue.name} onClose={onClose} testId="counter-panel">
      <div className={styles.counter}>
        <div className={styles.keeper} data-testid="counter-keeper">
          {/*
           * Nobody is behind a shut counter, so nobody speaks from one. The
           * panel used to answer a locked stall with the keeper's haggle
           * refusal, which read as a person standing in an empty shop
           * turning you down. Shut, it is the shop's own line and the hour.
           */}
          <span className={styles.face}>
            {open ? (
              <KeeperFace keeper={venue.keeper} />
            ) : (
              <Lock size={20} strokeWidth={2.5} aria-hidden />
            )}
          </span>
          <div className={styles.who}>
            <p className={styles.name}>{open ? venue.keeper.name : venue.name}</p>
            <p className={styles.said} data-testid="keeper-line">
              {open
                ? (said ?? keeperLine(venue.keeper, 'greeting', clock.minuteOfDay))
                : venue.line}
            </p>
          </div>
          <CoinChip amountMinor={balanceMinor} testId="counter-purse" />
        </div>

        {open ? (
          <>
            <p className={styles.hours} data-testid="counter-hours">
              {/* The brand's hours from the bible (`venue.hours` is read from it). */}
              Open {clockLabel(venue.hours.opens)} to {clockLabel(venue.hours.closes)}.
            </p>
            <OnDutyList lines={onDuty} testId="counter-on-duty" />
          </>
        ) : (
          <p className={cx(styles.hours, styles.shut)} data-testid="counter-shut">
            {backAt === null
              ? shutLine(venue)
              : AT_WORK_COPY.backAt(backAt.name, backAt.minuteOfDay)}
          </p>
        )}

        {open ? (
          <>
            <div className={styles.shelves} role="tablist" aria-label="Shelves">
              {shelves.map((category) => (
                <Chip
                  key={category}
                  selected={category === shownShelf}
                  onClick={() => {
                    setShelf(category);
                    setChosen(null);
                    setSaid(null);
                  }}
                  testId={`shelf-${category}`}
                >
                  {shelfLabel(category)}
                </Chip>
              ))}
            </div>

            <ul className={styles.stock} data-testid="counter-stock">
              {onShelf.map((item) => {
                const picked = item.id === chosen;
                const price = picked && here !== null ? here.priceMinor : null;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={cx(styles.row, picked && styles.picked)}
                      onClick={() => {
                        pick(item);
                      }}
                      data-testid={`stock-${item.id}`}
                    >
                      <ItemThumb
                        kind="prop"
                        id={item.id}
                        fallback={<ShoppingBasket size={20} strokeWidth={2.4} />}
                      />
                      <span className={styles.what}>
                        <span className={styles.itemName}>{item.name}</span>
                        <span className={styles.itemLine}>{item.line}</span>
                      </span>
                      <span className={styles.price} data-testid={`price-${item.id}`}>
                        {formatCoinsFull(price ?? priceOf(venue, item))}
                      </span>
                    </button>

                    {picked ? (
                      <div className={styles.chosen}>
                        <ul className={styles.compare} data-testid="counter-compare">
                          {quotes.map((quote) => (
                            <li
                              key={quote.venueId}
                              className={cx(
                                styles.quote,
                                quote.venueId === venue.id && styles.quoteHere,
                              )}
                              data-testid={`quote-${quote.venueId}`}
                            >
                              <span>{quote.venueName}</span>
                              <span>{formatCoinsFull(quote.priceMinor)}</span>
                            </li>
                          ))}
                        </ul>

                        {cheapest !== null && here !== null && here.overCheapestMinor > 0 ? (
                          <p className={styles.saving} data-testid="counter-saving">
                            {formatCoinsFull(here.overCheapestMinor)} more than {cheapest.venueName}
                            .
                          </p>
                        ) : (
                          <p className={styles.saving} data-testid="counter-saving">
                            Nowhere sells it cheaper.
                          </p>
                        )}

                        <div className={styles.order}>
                          <div className={styles.stepper}>
                            <button
                              type="button"
                              className={styles.step}
                              aria-label="One fewer"
                              disabled={count <= 1}
                              onClick={() => {
                                tap();
                                setCount((n) => Math.max(1, n - 1));
                              }}
                            >
                              <Minus size={18} strokeWidth={2.8} aria-hidden />
                            </button>
                            <span className={styles.count} data-testid="counter-count">
                              {count}
                            </span>
                            <button
                              type="button"
                              className={styles.step}
                              aria-label="One more"
                              disabled={count >= Math.min(MOST, venue.carryLimit)}
                              onClick={() => {
                                tap();
                                setCount((n) => Math.min(Math.min(MOST, venue.carryLimit), n + 1));
                              }}
                            >
                              <Plus size={18} strokeWidth={2.8} aria-hidden />
                            </button>
                          </div>
                          <Button
                            variant="gold"
                            size="m"
                            disabled={!afford}
                            icon={<ShoppingBasket size={18} strokeWidth={2.6} aria-hidden />}
                            onClick={buy}
                            testId="counter-buy"
                          >
                            {afford ? `Buy for ${formatCoinsFull(total)}` : 'Not enough coins'}
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {empty === null ? null : (
              <p className={styles.closedBody} data-testid="counter-bare">
                {empty}
              </p>
            )}
          </>
        ) : (
          <p className={styles.closedBody}>
            Come back after {clockLabel(venue.hours.opens)}. The market opens earlier.
          </p>
        )}
      </div>
    </Sheet>
  );
}

/**
 * The tag on an unselected row.
 *
 * The selected row takes its price out of the comparison, which is the same
 * arithmetic; this is the cheap path for the hundred rows that are not
 * selected, and it goes through the same rule so the two can never disagree.
 */
function priceOf(venue: VenueDef, item: CatalogueItem): number {
  return orderTotalMinor(venue, [{ id: item.id, priceMinor: item.price }], item.id, 1);
}
