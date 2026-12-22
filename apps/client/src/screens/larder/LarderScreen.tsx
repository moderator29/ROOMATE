/**
 * The Larder: what is in, what to cook, what to buy.
 *
 * The one screen that closes the food loop. Shopping arrives in the bag,
 * goes in a cupboard, turns into a meal at the cooker, and the meal feeds a
 * raccoon. Everything it decides comes back from `packages/sim/src/larder`;
 * this draws it, on a phone first.
 *
 * Cooking needs the raccoon to be standing at the cooker, which the screen
 * reads off the same list of things in reach that the flat's action button
 * uses. `?larder=cooker` stands in for that while the flat is not running,
 * the way `?recap` stands in for a day having passed: a sim day is
 * thirty-six real minutes and the kitchen cannot otherwise be reviewed.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  formatCoins,
  larderText,
  NEED_KEYS,
  LARDER_PLACES,
  type ApplianceId,
  type LarderPlaceId,
  type RecipeDef,
} from '@roomate/content';
import {
  applianceAt,
  createNeeds,
  contentsOf,
  freeSlots,
  lineLife,
  shoppingList,
  spoiledLines,
  stockOrder,
  usedSlots,
} from '@roomate/sim';
import { playMoment, type WorldMoment } from '../../audio/index.ts';
import { Button, EmptyState, Meter } from '../../ui/index.ts';
import { LifeLayout } from '../lifekit/LifeLayout.tsx';
import { LifeSection } from '../lifekit/LifeSection.tsx';
import {
  Archive,
  ChefHat,
  ListChecks,
  Refrigerator,
  ShoppingBasket,
  TriangleAlert,
} from '../lifekit/icons.ts';
import { useGameStore } from '../../game/store.ts';
import { useJarClock } from '../../state/jar.ts';
import { useRouter } from '../../state/router.ts';
import { useThings } from '../../state/things.ts';
import { useToasts } from '../../state/toasts.ts';
import { ScreenSheet } from '../../shell/ScreenSheet.tsx';
import { BuyList } from './BuyList.tsx';
import { CookList } from './CookList.tsx';
import { CookPlay } from './CookPlay.tsx';
import { feltInFlat } from './feltInFlat.ts';
import { useGameApi } from '../../game/GameApiContext.tsx';
import { FoodRow } from './FoodRow.tsx';
import { kitchenName, useCarriedFood, useLarder } from './larderStore.ts';
import { useSavedDay } from '../lifekit/useSavedDay.ts';
import { ItemThumb } from '../../thumbs/index.ts';
import styles from './larder.module.css';

export type Tab = 'stock' | 'cook' | 'list';

const TABS: readonly {
  readonly id: Tab;
  readonly label: string;
  readonly icon: React.JSX.Element;
}[] = [
  {
    id: 'stock',
    label: larderText('larder.tab.stock'),
    icon: <Archive size={18} strokeWidth={2.6} />,
  },
  {
    id: 'cook',
    label: larderText('larder.tab.cook'),
    icon: <ChefHat size={18} strokeWidth={2.6} />,
  },
  {
    id: 'list',
    label: larderText('larder.tab.list'),
    icon: <ListChecks size={18} strokeWidth={2.6} />,
  },
];

/** The dev stand-in for standing at the cooker. See the file header. */
function applianceFromQuery(): ApplianceId | undefined {
  const asked = new URLSearchParams(window.location.search).get('larder');
  if (asked === 'cooker') return 'cooker';
  if (asked === 'counter') return 'counter';
  return undefined;
}

export interface LarderScreenProps {
  /** The tab it opens on: Cook, when the cooker opened it. */
  readonly startOn?: Tab;
  /**
   * Open over the live flat rather than as its own screen: the back key
   * closes it, and the flat stays behind it instead of its still.
   */
  readonly onClose?: () => void;
}

export function LarderScreen({
  startOn = 'stock',
  onClose,
}: LarderScreenProps = {}): React.JSX.Element {
  useSavedDay();
  const routerBack = useRouter((s) => s.back);
  const back = onClose ?? routerBack;
  const at = useJarClock();
  const day = at.day;
  const toast = useToasts((s) => s.push);
  const nearby = useGameStore((s) => s.nearby);
  const larder = useLarder((s) => s.larder);
  const putAwayLine = useLarder((s) => s.putAwayLine);
  const putAwayAll = useLarder((s) => s.putAwayAll);
  const moveLine = useLarder((s) => s.moveLine);
  const eatLine = useLarder((s) => s.eatLine);
  const binSpoiled = useLarder((s) => s.binSpoiled);
  const binLine = useLarder((s) => s.binLine);
  const buy = useThings((s) => s.buy);
  const bag = useCarriedFood();
  /* The flat behind the screen, when it was opened at the cooker. */
  const game = useGameApi();

  const needs = useGameStore((s) => s.needs);
  const patch = useGameStore((s) => s.patch);

  /*
   * The kitchen reads the flat's own meters. Before the flat has ever run
   * they are all zero — the store's opening value, not a hungry raccoon — so
   * the needs model's own starting figures are written in once, rather than
   * telling a player who has just arrived that he is starving.
   */
  useEffect(() => {
    // The store as it is now, not as this render saw it: the saved day may
    // have been put in since (`useSavedDay`).
    const current = useGameStore.getState().needs;
    if (NEED_KEYS.every((key) => current[key] === 0)) patch({ needs: createNeeds() });
  }, [needs, patch]);

  const [tab, setTab] = useState<Tab>(startOn);
  const [cooking, setCooking] = useState<RecipeDef | null>(null);

  const appliance = useMemo(() => applianceAt(nearby) ?? applianceFromQuery(), [nearby]);
  const spoiled = useMemo(() => spoiledLines(larder, day), [larder, day]);
  const list = useMemo(() => shoppingList(larder, day), [larder, day]);
  const stock = useMemo(() => stockOrder(larder, day), [larder, day]);

  /**
   * Answer an outcome the kitchen has already committed.
   *
   * The sound belongs to the *thing that happened*, not to the button: a
   * portion going in the chiller is the fridge door, and it plays only when
   * the store says it really went in. A refusal makes no sound at all — the
   * toast and the buzz are the interface answering a thumb, which the
   * founder's 9 December ruling leaves silent.
   */
  const say = (
    result: { readonly ok: boolean; readonly line?: string; readonly reason?: string },
    moment?: WorldMoment,
  ): void => {
    if (result.ok && result.line !== undefined) toast(result.line, 'success');
    if (!result.ok && result.reason !== undefined) toast(result.reason, 'warning');
    if (result.ok && moment !== undefined) playMoment(moment);
  };

  const daysLine =
    list.daysIn <= 0
      ? larderText('larder.list.hungry')
      : list.daysIn < 2
        ? larderText('larder.list.day')
        : larderText('larder.list.days', { days: Math.floor(list.daysIn) });

  return (
    <ScreenSheet
      title={larderText('larder.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="larder-screen"
      backdrop={onClose === undefined}
    >
      <LifeLayout
        summary={
          <>
            <nav className={styles.tabs} aria-label={larderText('larder.title')}>
              {TABS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={styles.tab}
                  aria-current={tab === entry.id}
                  onClick={() => {
                    setTab(entry.id);
                  }}
                  data-testid={`larder-tab-${entry.id}`}
                >
                  <span aria-hidden="true">{entry.icon}</span>
                  {entry.label}
                </button>
              ))}
            </nav>

            <div className={styles.hunger}>
              <Meter
                label={larderText('larder.hunger.label')}
                value={needs.hunger / 100}
                tone="gold"
                showValue
                testId="larder-hunger"
              />
              <p className={styles.note} data-testid="larder-days">
                {daysLine}
              </p>
            </div>

            {spoiled.length === 0 ? null : (
              <div className={styles.alertBox} data-testid="larder-spoiled">
                <div className={styles.alert}>
                  <span className={styles.alertIcon} aria-hidden="true">
                    <TriangleAlert size={18} />
                  </span>
                  <div>
                    <h3 className={styles.recipeName}>{larderText('larder.spoiled.heading')}</h3>
                    <p className={styles.recipeLine}>
                      {spoiled.length === 1
                        ? larderText('larder.spoiled.one', {
                            name: kitchenName(spoiled[0]?.itemId ?? ''),
                            amount: formatCoins(spoiled[0]?.paidMinor ?? 0),
                          })
                        : larderText('larder.spoiled.line', {
                            count: spoiled.reduce((sum, line) => sum + line.count, 0),
                            amount: formatCoins(
                              spoiled.reduce((sum, line) => sum + line.paidMinor, 0),
                            ),
                          })}
                    </p>
                  </div>
                  <Button
                    size="s"
                    variant="danger"
                    onClick={() => {
                      const gone = feltInFlat(game, () => binSpoiled(day));
                      playMoment('food-binned');
                      toast(
                        larderText('larder.spoiled.cleared', {
                          amount: formatCoins(gone.lostMinor),
                        }),
                        'warning',
                      );
                    }}
                    feedback="cancel"
                    testId="larder-bin-spoiled"
                  >
                    {larderText('larder.spoiled.clear')}
                  </Button>
                </div>
              </div>
            )}
          </>
        }
      >
        {tab === 'stock' ? (
          <div className={styles.stack}>
            {bag.length === 0 ? null : (
              <LifeSection
                title={larderText('larder.stock.bag.heading')}
                action={
                  <Button
                    size="s"
                    onClick={() => {
                      say(putAwayAll(day), 'food-chilled');
                    }}
                    feedback="confirm"
                    testId="larder-putaway-all"
                  >
                    {larderText('larder.stock.putaway.all')}
                  </Button>
                }
                testId="larder-bag"
              >
                <p className={styles.note}>{larderText('larder.stock.bag.line')}</p>
                <ul className={styles.rows}>
                  {bag.map((line) => (
                    <li key={line.id} className={styles.row}>
                      <ItemThumb
                        kind="prop"
                        id={line.itemId}
                        fallback={<ShoppingBasket size={18} />}
                      />
                      <span className={styles.rowBody}>
                        <span className={styles.rowName}>{kitchenName(line.itemId)}</span>
                        <span className={styles.rowMeta}>
                          {larderText('larder.stock.portions', { count: line.count })}
                        </span>
                      </span>
                      <span className={styles.rowActions}>
                        {LARDER_PLACES.map((place) => (
                          <Button
                            key={place.id}
                            size="s"
                            variant={place.id === 'chiller' ? 'secondary' : 'ghost'}
                            onClick={() => {
                              say(
                                putAwayLine(line.id, place.id, day),
                                place.id === 'chiller' ? 'food-chilled' : 'food-shelved',
                              );
                            }}
                            feedback="confirm"
                            testId={`larder-putaway-${place.id}-${String(line.id)}`}
                          >
                            {place.name}
                          </Button>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </LifeSection>
            )}

            {LARDER_PLACES.map((place) => {
              const lines = contentsOf(larder, place.id);
              const ordered = stock.filter((line) => lines.some((entry) => entry.id === line.id));
              return (
                <LifeSection
                  key={place.id}
                  title={place.name}
                  action={
                    <span className={styles.slots} data-testid={`larder-slots-${place.id}`}>
                      {larderText('larder.stock.slots', {
                        used: usedSlots(larder, place.id),
                        total: place.slots,
                      })}
                    </span>
                  }
                  testId={`larder-place-${place.id}`}
                >
                  <p className={styles.note}>{place.line}</p>
                  {ordered.length === 0 ? (
                    /* With the whole larder empty, the empty state below says it once. */
                    stock.length === 0 && bag.length === 0 ? null : (
                      <p className={styles.note}>{larderText('larder.stock.empty.line')}</p>
                    )
                  ) : (
                    <ul className={styles.rows}>
                      {ordered.map((line) => {
                        const life = lineLife(larder, line, day);
                        if (life === undefined) return null;
                        const other: LarderPlaceId = place.id === 'shelf' ? 'chiller' : 'shelf';
                        return (
                          <FoodRow
                            key={line.id}
                            line={line}
                            life={life}
                            place={place.id}
                            onEat={() => {
                              say(
                                feltInFlat(game, () => eatLine(line.id, day)),
                                'food-eaten',
                              );
                            }}
                            onMove={() => {
                              say(
                                freeSlots(larder, other) >= line.count
                                  ? moveLine(line.id, other)
                                  : { ok: false, reason: larderText('larder.full') },
                                'food-moved',
                              );
                            }}
                            onBin={() => {
                              say(
                                feltInFlat(game, () => binLine(line.id, day)),
                                'food-binned',
                              );
                            }}
                          />
                        );
                      })}
                    </ul>
                  )}
                </LifeSection>
              );
            })}

            {stock.length === 0 && bag.length === 0 ? (
              <EmptyState
                icon={<Refrigerator size={40} strokeWidth={2.2} />}
                title={larderText('larder.stock.empty.title')}
                line={larderText('larder.stock.empty.line')}
                action={
                  <Button
                    onClick={() => {
                      setTab('list');
                    }}
                  >
                    {larderText('larder.tab.list')}
                  </Button>
                }
                testId="larder-empty"
              />
            ) : null}
          </div>
        ) : null}

        {tab === 'cook' ? (
          <CookList
            larder={larder}
            day={day}
            at={appliance}
            onCook={(def) => {
              setCooking(def);
            }}
          />
        ) : null}

        {tab === 'list' ? (
          <BuyList
            list={list}
            onBuy={(itemId) => {
              const bought = buy(itemId, at);
              if (!bought.ok) {
                toast(bought.reason, 'warning');
                return;
              }
              toast(larderText('larder.list.bought', { name: kitchenName(itemId) }), 'success');
            }}
          />
        ) : null}
      </LifeLayout>

      {cooking === null || appliance === undefined ? null : (
        <CookPlay
          recipe={cooking}
          at={appliance}
          day={day}
          onClose={() => {
            setCooking(null);
          }}
        />
      )}
    </ScreenSheet>
  );
}
