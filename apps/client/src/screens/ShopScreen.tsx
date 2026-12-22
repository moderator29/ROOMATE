/**
 * The shop: a counter with the keeper behind it, and his shelves below.
 *
 * A tap on a shelf puts the thing on the counter; Buy, the one gold action,
 * buys what is on the counter through the one purse under one intent id.
 * Only things with real art are here (`shopShelves` in `packages/content`),
 * and the first shelf is what would do this raccoon most good right now
 * (`needsNow` in `packages/sim`).
 *
 * The screen does no money maths. What a thing costs is `priceOf`, whether
 * the purse covers it is `reviewPurchase`, and what is left comes back on
 * the receipt. Nothing moves on screen until that receipt is in hand.
 *
 * A thing that is worn is tried on first, in the till's own sheet.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KEEPER_LINES,
  NEEDS,
  SHOP_COUNTER,
  formatCoinsFull,
  shopShelves,
  soldLine,
  t,
  type Buyable,
  type ShelfId,
} from '@roomate/content';
import { needsNow, ownedOnce, priceOf, reviewPurchase } from '@roomate/sim';
import { EmptyState, IconButton, Price, Surface, Tabs } from '../kit/index.ts';
import { ArrowLeft, Backpack } from '../ui/icons/index.ts';
import { feedback, useReducedMotion } from '../ui/index.ts';
import { useCountUp } from '../ui/useCountUp.ts';
import { useGameStore } from '../game/store.ts';
import { readFlatSave } from '../state/flatSave.ts';
import { useProfile } from '../state/profile.ts';
import { useThings } from '../state/things.ts';
import { useJar, useJarClock, useJarInStep } from '../state/jar.ts';
import { useRouter } from '../state/router.ts';
import { useEscapeBack } from '../state/useEscapeBack.ts';
import { useToasts } from '../state/toasts.ts';
import { newIntentId } from '../state/intent.ts';
import { purse } from '../state/onePurse.ts';
import type { KeeperMood } from '../scene/shop/CounterScene.tsx';
import { useSavedDay } from './lifekit/useSavedDay.ts';
import { Shelves, type ShelfOfGoods } from './shop/Shelves.tsx';
import { ShopCounter } from './shop/ShopCounter.tsx';
import { TillSheet, type TillView } from './shop/TillSheet.tsx';
import { dropInBag } from './shop/toTheBag.ts';
import styles from './shop/shop.module.css';

/** How long what he says stays up. */
const SAID_MS = 5_200;

/** Page pixels across from which a shelf holds more than a phone's three. */
const WIDE_FROM = 600;

/** The thing just sold, while it is in the air. */
interface Flight {
  readonly picture: string;
  readonly from: DOMRect;
}

/** His hunger: the running day's, else the saved one's, else a new raccoon's. */
function useHunger(): number {
  useSavedDay();
  const live = useGameStore((s) => s.roommates.length > 0);
  const hunger = useGameStore((s) => s.needs.hunger);
  const [saved] = useState(() => readFlatSave() !== null);
  return live || saved ? hunger : NEEDS.start.hunger;
}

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
  const hunger = useHunger();
  const still = useReducedMotion();

  /* Clothes that do not fit this raccoon are never put in front of him. */
  const stock = useMemo(() => shopShelves(characterId), [characterId]);
  const [chosen, setChosen] = useState<ShelfId | null>(null);
  const tab = chosen ?? stock[0]?.id ?? 'food';
  /* Worked out when he walks in and when the tab turns, not under his thumb
     each time a coin moves: a shelf must not shuffle as he reaches for it. */
  const cameWith = useRef({ hunger, coinsMinor });
  const [board] = useState(() =>
    window.innerWidth < WIDE_FROM ? SHOP_COUNTER.firstShelf : SHOP_COUNTER.firstShelfWide,
  );
  const now = useMemo(
    () =>
      needsNow(
        stock.flatMap((shelf) => shelf.items),
        cameWith.current,
        board,
      ),
    [stock, board],
  );
  const shelves = useMemo<readonly ShelfOfGoods[]>(() => {
    const open = stock.find((shelf) => shelf.id === tab);
    if (open === undefined) return [];
    if (tab !== 'food' || now.items.length === 0) return [open];
    const first = new Set(now.items.map((item) => item.id));
    return [
      {
        id: 'now',
        label: t(now.hungry ? 'shop.now.hungry' : 'shop.now.fed'),
        line: t(now.hungry ? 'shop.now.hungry.line' : 'shop.now.fed.line'),
        items: now.items,
        oneBoard: true,
      },
      { ...open, items: open.items.filter((item) => !first.has(item.id)) },
    ];
  }, [stock, tab, now]);

  const [pickedItem, setPicked] = useState<Buyable | null>(null);
  const picked = pickedItem ?? shelves[0]?.items[0] ?? null;
  const [intentId, setIntentId] = useState(newIntentId);
  const [failure, setFailure] = useState<{ line: string; retry: boolean } | null>(null);
  const [paying, setPaying] = useState(false);
  const [settling, setSettling] = useState(false);
  const [toPlace, setToPlace] = useState(false);
  const [serial, setSerial] = useState(0);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [mood, setMood] = useState<KeeperMood>('waiting');
  /* He says hello once he is there to say it. */
  const [line, setLine] = useState<string | null>(null);
  const greet = useCallback(() => {
    setLine((said) => said ?? (now.hungry ? KEEPER_LINES.hungry : KEEPER_LINES.fed));
  }, [now.hungry]);
  const sales = useRef(0);
  const thingAt = useRef<HTMLSpanElement>(null);
  const bag = useRef<HTMLSpanElement>(null);

  /** The till, for a thing that is worn: tried on before it is bought. */
  const [till, setTill] = useState<TillView | null>(null);

  useEffect(() => {
    if (line === null) return undefined;
    const timer = window.setTimeout(() => {
      setLine(null);
    }, SAID_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [line]);
  useEffect(() => {
    if (mood === 'waiting') return undefined;
    const timer = window.setTimeout(() => {
      setMood('waiting');
    }, SHOP_COUNTER.reactMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [mood, serial]);
  useEffect(() => {
    if (!settling) return undefined;
    const timer = window.setTimeout(() => {
      setSettling(false);
    }, SHOP_COUNTER.settleMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [settling]);

  /**
   * How many coins short the purse is. Asked of the same rule the purchase
   * runs, against the wallet as it stands: reading it here must not write a
   * catch-up line in the middle of a render.
   */
  const shortBy = (itemId: string): number => {
    const review = reviewPurchase({ wallet, inventory }, itemId);
    return !review.ok && review.code === 'short' ? review.shortByMinor : 0;
  };
  const costs = useCallback((item: Buyable) => priceOf(item.id) ?? item.priceMinor, []);
  const ownedCount = (itemId: string): number =>
    inventory.items.reduce((sum, one) => (one.itemId === itemId ? sum + one.count : sum), 0);

  const pick = (item: Buyable): void => {
    if (paying) return;
    if (item.wearSlot !== undefined) {
      setTill({ stage: 'ask', item, intentId: newIntentId() });
      return;
    }
    const short = shortBy(item.id);
    setPicked(item);
    setIntentId(newIntentId());
    setFailure(null);
    setToPlace(false);
    setSerial((n) => n + 1);
    setMood(short > 0 ? 'refusing' : 'fetching');
    setLine(
      short > 0
        ? KEEPER_LINES.short.replace('{amount}', formatCoinsFull(short))
        : item.placeable
          ? `${item.line} ${KEEPER_LINES.scaleModel}`
          : item.line,
    );
  };

  /** Send one purchase to the purse, and hand back what to say if it was refused. */
  const send = async (
    item: Buyable,
    id: string,
    onYes: (
      place: 'flat' | 'bag',
      receipt: { paidMinor: number; leftMinor: number; lineId: number },
    ) => void,
  ): Promise<{ line: string; retry: boolean } | null> => {
    const done = await purse().buy({ intentId: id, itemId: item.id, count: 1 }, at);
    if (done.ok) {
      if (!done.replayed) feedback('coin');
      onYes(done.receipt.place === 'flat' ? 'flat' : 'bag', done.receipt);
      return null;
    }
    feedback('error');
    return {
      line:
        done.code === 'short'
          ? t('shop.short.by', { amount: formatCoinsFull(done.shortByMinor) })
          : done.reason,
      retry: done.retry,
    };
  };

  const buy = (): void => {
    /* A tap in the moment after a sale is the second half of the one that made it. */
    if (picked === null || paying || settling || flight !== null) return;
    setPaying(true);
    setFailure(null);
    void send(picked, intentId, (place) => {
      const shown = document.querySelector<HTMLImageElement>(
        `[data-testid="shop-item-${picked.id}"] img:last-of-type`,
      );
      if (shown !== null && thingAt.current !== null) {
        setFlight({ picture: shown.src, from: thingAt.current.getBoundingClientRect() });
      }
      setToPlace(place === 'flat');
      setMood('selling');
      setLine(soldLine(sales.current));
      sales.current += 1;
      setIntentId(newIntentId());
      setSettling(true);
    })
      .then((refused) => {
        /* A refusal that could pass on a second try keeps this intent, so
           trying again can only ever be the same one purchase. */
        setFailure(refused);
        if (refused !== null) {
          setLine(KEEPER_LINES.failed);
          setMood('refusing');
        }
      })
      .finally(() => {
        setPaying(false);
      });
  };

  const fly = useCallback(
    (thing: HTMLImageElement | null) => {
      if (thing === null || flight === null || bag.current === null) return;
      void dropInBag(thing, flight.from, bag.current)
        .catch(() => undefined)
        .finally(() => {
          setFlight(null);
          setSerial((n) => n + 1);
        });
    },
    [flight],
  );

  const buyWorn = (item: Buyable, id: string): void => {
    if (paying) return;
    setPaying(true);
    void send(item, id, (_place, receipt) => {
      setTill({ stage: 'receipt', item, place: 'carried', ...receipt });
    })
      .then((refused) => {
        if (refused !== null) setTill({ stage: 'ask', item, intentId: id, failure: refused });
      })
      .finally(() => {
        setPaying(false);
      });
  };

  /* Whole coins while it runs, so the figure counts and never shows a fraction. */
  const counting = useCountUp(coinsMinor);
  const purseShown = counting === coinsMinor ? coinsMinor : Math.round(counting / 100) * 100;
  const have = picked === null ? 0 : ownedCount(picked.id);
  const already = picked !== null && ownedOnce(picked) && have > 0;

  return (
    <Surface ground="day" className={styles.screen} testId="shop-screen">
      <header className={styles.header} data-rm="ink">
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
          <Price amountMinor={purseShown} testId="shop-purse" />
        </span>
        <span className={styles.bag} ref={bag}>
          <IconButton
            icon={Backpack}
            label={t('shop.toBag')}
            onClick={() => {
              go('inventory');
            }}
            testId="shop-to-bag"
          />
        </span>
      </header>

      {picked === null ? null : (
        <ShopCounter
          item={picked}
          priceMinor={costs(picked)}
          shortByMinor={shortBy(picked.id)}
          hunger={hunger}
          owned={have}
          onCounter={flight === null}
          serial={serial}
          mood={mood}
          line={line}
          still={still}
          paying={paying}

          failure={failure}
          already={already}
          onReady={greet}
          toPlace={toPlace}
          thingRef={thingAt}
          onBuy={buy}
          onPlace={() => {
            go('place');
          }}
        />
      )}

      <div className={styles.rest}>
        {stock.length > 1 ? (
          <div className={styles.tabs}>
            <Tabs
              items={stock.map((shelf) => ({ id: shelf.id, label: shelf.label }))}
              value={tab}
              onChange={setChosen}
              label={t('shop.heading')}
              testId="shop-tabs"
            />
          </div>
        ) : null}
        <main className={styles.body} key={tab}>
          {picked === null ? (
            <div className={styles.empty}>
              <EmptyState
                characterId={characterId}
                title={t('shop.empty.title')}
                detail={t('shop.empty.line')}
                testId="shop-empty"
              />
            </div>
          ) : (
            <Shelves
              shelves={shelves}
              pickedId={picked.id}
              priceOf={costs}
              purseMinor={coinsMinor}
              isOwned={(itemId) => ownedCount(itemId) > 0}
              onPick={pick}
            />
          )}
        </main>
      </div>

      {flight === null ? null : (
        <img
          className={styles.flying}
          src={flight.picture}
          alt=""
          ref={fly}
          data-testid="shop-flight"
        />
      )}

      <TillSheet
        view={till}
        paying={paying}
        purseMinor={coinsMinor}
        shortByMinor={till?.stage === 'ask' ? shortBy(till.item.id) : 0}
        characterId={characterId}
        build={playerBuild}
        outfit={outfit}
        onBuy={() => {
          if (till?.stage === 'ask') buyWorn(till.item, till.intentId);
        }}
        onClose={() => {
          setTill(null);
        }}
        onWear={(lineId) => {
          const on = putOn(lineId);
          setTill(null);
          if (on.ok) go('wardrobe');
          else pushToast(on.reason, 'warning');
        }}
        onSee={() => {
          setTill(null);
          go('inventory');
        }}
      />
    </Surface>
  );
}
