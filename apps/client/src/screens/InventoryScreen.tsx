import { useState } from 'react';
import {
  buyable,
  formatCoinsFull,
  formatList,
  formatNumber,
  getShopItem,
  isPlaceable,
  slotFor,
  t,
  NEED_DISPLAY,
  type Buyable,
  type NeedKey,
} from '@roomate/content';
import { ITEM_PLACES, type ItemPlace, type OwnedItem } from '@roomate/sim';
import { Badge, Button, Chip, EmptyState, Modal, Sheet, TabBar, vars } from '../ui/index.ts';
import { Figure } from './lifekit/Figure.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import { Backpack, BadgeCheck, Coins, Home, Shirt, Utensils } from './lifekit/icons.ts';
import { feedback } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { useJarClock } from '../state/jar.ts';
import { useThings, sellPriceMinor } from '../state/things.ts';
import { useToasts } from '../state/toasts.ts';
import { ItemThumb } from '../thumbs/index.ts';
import { ItemIcon } from './parts/itemIcons.tsx';
import { AboveSheet } from './lifekit/AboveSheet.tsx';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import styles from './parts/itemGrid.module.css';

/**
 * The bag: every thing the player owns, and where each one is.
 *
 * This used to be a grid of counts, which could tell you that you had three
 * tins and nothing else. A thing has a place now — in the bag, on the
 * raccoon, standing in the flat, or in the cupboard — so this is four
 * shelves, and tapping one opens the three things you can actually do with
 * it: use it, wear it, or put it away. Furniture gets a fourth: put it down
 * in the flat.
 *
 * Every movement is a call into `packages/sim` through the things store. No
 * count is incremented here and no coin is counted here.
 */

/** "Hunger and Sanity" — the needs an item fills, in the player's words. */
function fills(deltas: Partial<Record<NeedKey, number>>): string {
  return formatList(
    (Object.keys(deltas) as NeedKey[])
      .filter((key) => (deltas[key] ?? 0) > 0)
      .map((key) => NEED_DISPLAY[key].label),
  );
}

/** What each shelf is called. */
const SHELF: Readonly<Record<ItemPlace, { readonly label: string }>> = {
  carried: { label: t('inventory.shelf.carried') },
  worn: { label: t('inventory.shelf.worn') },
  flat: { label: t('inventory.shelf.flat') },
  stored: { label: t('inventory.shelf.stored') },
};

export function InventoryScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const lines = useThings((s) => s.items);
  const placements = useThings((s) => s.placements);
  const putOn = useThings((s) => s.putOn);
  const takeOff = useThings((s) => s.takeOff);
  const putAway = useThings((s) => s.putAway);
  const sell = useThings((s) => s.sell);
  const pickUp = useThings((s) => s.pickUp);
  const pushToast = useToasts((s) => s.push);
  const at = useJarClock();
  const [openId, setOpenId] = useState<number | null>(null);
  const [selling, setSelling] = useState<OwnedItem | null>(null);
  const [shelf, setShelf] = useState<ItemPlace | 'all'>('all');

  const open = openId === null ? undefined : lines.find((line) => line.id === openId);
  const shown = open === undefined ? undefined : buyable(open.itemId);

  const total = lines.reduce((sum, line) => sum + line.count, 0);
  const worth = lines.reduce((sum, line) => sum + line.paidMinor, 0);
  const shelves = ITEM_PLACES.map(
    (place) => [place, lines.filter((line) => line.place === place)] as const,
  ).filter(([, held]) => held.length > 0);

  const close = (): void => {
    setOpenId(null);
  };

  return (
    /*
     * Full of things this is a grid of tiles and wants the room; empty it is
     * one apology, which should not be stretched across a whole laptop.
     */
    <ScreenSheet
      title={t('inventory.title')}
      onBack={() => {
        back();
      }}
      rail={
        <TabBar
          items={SHELL_TABS}
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
      size="wide"
      testId="inventory-screen"
    >
      {lines.length === 0 ? (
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
        <LifeLayout
          summary={
            <>
              <Figure
                label={t('inventory.count')}
                value={
                  <span className={styles.figure} data-testid="inventory-count">
                    {formatNumber(total)}
                  </span>
                }
                notes={[
                  <>
                    {t('inventory.worth')}
                    <img
                      className={styles.coin}
                      src="/brand/coin.svg"
                      alt=""
                      width={16}
                      height={16}
                    />
                    {formatCoinsFull(worth)}
                  </>,
                ]}
              />
              <div className={styles.shelves} role="group" aria-label={t('inventory.shelf.label')}>
                <Chip
                  selected={shelf === 'all'}
                  onClick={() => {
                    setShelf('all');
                  }}
                  testId="inventory-shelf-all"
                >
                  {t('inventory.shelf.all')}
                </Chip>
                {shelves.map(([place, held]) => (
                  <Chip
                    key={place}
                    selected={shelf === place}
                    onClick={() => {
                      setShelf(place);
                    }}
                    testId={`inventory-filter-${place}`}
                  >
                    {`${SHELF[place].label} ${formatNumber(held.length)}`}
                  </Chip>
                ))}
              </div>
              <Button
                size="s"
                variant="secondary"
                block
                icon={<Shirt size={18} />}
                onClick={() => {
                  go('wardrobe');
                }}
                testId="inventory-wardrobe"
              >
                {t('inventory.wardrobe')}
              </Button>
            </>
          }
        >
          {shelves
            .filter(([place]) => shelf === 'all' || shelf === place)
            .map(([place, held]) => (
              <LifeSection
                key={place}
                title={SHELF[place].label}
                count={held.length}
                testId={`inventory-shelf-${place}`}
              >
                <ul className={styles.grid}>
                  {held.map((line, index) => {
                    const item = buyable(line.itemId);
                    if (item === undefined) return null;
                    const standing = placements.some((spot) => spot.lineId === line.id);
                    return (
                      <li
                        key={line.id}
                        className={styles.tile}
                        style={vars({ '--i': String(index) })}
                        data-testid={`inventory-item-${line.itemId}-${String(line.id)}`}
                      >
                        <button
                          type="button"
                          className={styles.tileOpen}
                          onClick={() => {
                            setOpenId(line.id);
                          }}
                          aria-label={t('inventory.open.n', { name: item.name })}
                          data-testid={`inventory-open-${line.itemId}-${String(line.id)}`}
                        >
                          <span className={styles.art} aria-hidden="true">
                            <ItemThumb
                              kind="prop"
                              id={line.itemId}
                              fallback={
                                <ItemIcon
                                  icon={getShopItem(line.itemId)?.icon ?? 'key'}
                                  size={22}
                                />
                              }
                            />
                          </span>
                          <span className={styles.name}>{item.name}</span>
                          <span className={styles.line}>{item.line}</span>
                        </button>
                        <div className={styles.foot}>
                          <TileTag item={item} place={line.place} standing={standing} />
                          {line.count > 1 ? (
                            <Badge
                              tone="quiet"
                              label={t('inventory.carried.n', {
                                count: formatNumber(line.count),
                              })}
                            >
                              {t('inventory.stack', { count: formatNumber(line.count) })}
                            </Badge>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </LifeSection>
            ))}
        </LifeLayout>
      )}

      <Sheet
        open={shown !== undefined}
        title={shown?.name ?? t('inventory.title')}
        onClose={close}
        testId="inventory-sheet"
      >
        {shown === undefined || open === undefined ? null : (
          <div className={styles.sheet}>
            <div className={styles.sheetHead}>
              <span className={styles.art} aria-hidden="true">
                <ItemThumb
                  kind="prop"
                  id={open.itemId}
                  fallback={<ItemIcon icon={getShopItem(open.itemId)?.icon ?? 'key'} size={34} />}
                  large
                />
              </span>
              <div className={styles.sheetText}>
                <span className={styles.name}>{shown.name}</span>
                <span className={styles.line}>{shown.line}</span>
              </div>
            </div>
            <dl className={styles.receipt}>
              <dt className={styles.receiptLabel}>{t('inventory.count')}</dt>
              <dd className={styles.receiptValue}>{formatNumber(open.count)}</dd>
              <dt className={styles.receiptLabel}>{t('inventory.paid')}</dt>
              <dd className={styles.receiptValue}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={16} height={16} />
                {formatCoinsFull(open.paidMinor)}
              </dd>
              <dt className={styles.receiptLabel}>{SHELF[open.place].label}</dt>
              <dd className={styles.receiptValue}>
                {open.place === 'flat'
                  ? placements.some((spot) => spot.lineId === open.id)
                    ? t('inventory.standing')
                    : t('inventory.nowhere')
                  : formatNumber(open.count)}
              </dd>
            </dl>

            {slotFor(open.itemId) !== undefined ? (
              <Button
                block
                variant={open.place === 'worn' ? 'secondary' : 'primary'}
                onClick={() => {
                  const slot = slotFor(open.itemId);
                  if (open.place === 'worn' && slot !== undefined) takeOff(slot);
                  else {
                    putOn(open.id);
                    pushToast(t('inventory.worn.toast'), 'info');
                  }
                  feedback('confirm');
                  close();
                }}
                testId={`inventory-sheet-wear-${open.itemId}`}
              >
                {open.place === 'worn' ? t('inventory.sheet.takeoff') : t('inventory.sheet.wear')}
              </Button>
            ) : null}

            {isPlaceable(open.itemId) ? (
              <>
                <Button
                  block
                  onClick={() => {
                    close();
                    go('place');
                  }}
                  testId={`inventory-sheet-place-${open.itemId}`}
                >
                  {placements.some((spot) => spot.lineId === open.id)
                    ? t('inventory.sheet.move')
                    : t('inventory.sheet.place')}
                </Button>
                {placements.some((spot) => spot.lineId === open.id) ? (
                  <Button
                    block
                    variant="secondary"
                    onClick={() => {
                      pickUp(open.id);
                      feedback('cancel');
                      close();
                    }}
                    testId={`inventory-sheet-lift-${open.itemId}`}
                  >
                    {t('inventory.sheet.lift')}
                  </Button>
                ) : null}
              </>
            ) : null}

            {getShopItem(open.itemId)?.use !== undefined ? (
              <>
                <p className={styles.line}>
                  {t('inventory.sheet.fills', {
                    needs: fills(getShopItem(open.itemId)?.use?.needDeltas ?? {}),
                  })}
                </p>
                <Button
                  block
                  onClick={() => {
                    close();
                    go('play');
                  }}
                  testId="inventory-sheet-use"
                >
                  {t('inventory.sheet.use')}
                </Button>
              </>
            ) : null}

            {open.place === 'stored' || open.place === 'worn' ? null : (
              <Button
                block
                variant="secondary"
                onClick={() => {
                  putAway(open.id);
                  pushToast(t('inventory.stored.toast'), 'info');
                  close();
                }}
                testId={`inventory-sheet-putaway-${open.itemId}`}
              >
                {t('inventory.sheet.putaway')}
              </Button>
            )}

            <Button
              block
              variant="secondary"
              icon={<Coins size={18} />}
              onClick={() => {
                setSelling(open);
                close();
              }}
              testId={`inventory-sheet-sell-${open.itemId}`}
            >
              {t('inventory.sheet.sell')}
            </Button>
          </div>
        )}
      </Sheet>

      <AboveSheet>
        <Modal
          open={selling !== null}
          title={t('inventory.sell.title')}
          onClose={() => {
            setSelling(null);
          }}
          actions={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setSelling(null);
                }}
                testId="inventory-sell-keep"
              >
                {t('inventory.sell.keep')}
              </Button>
              <Button
                feedback="none"
                onClick={() => {
                  if (selling === null) return;
                  const done = sell(selling.id, at);
                  setSelling(null);
                  if (done.ok) {
                    feedback('coin');
                    pushToast(t('inventory.sold.toast'), 'info');
                  } else {
                    feedback('error');
                    pushToast(done.reason, 'warning');
                  }
                }}
                testId="inventory-sell-go"
              >
                {t('inventory.sell.go')}
              </Button>
            </>
          }
          testId="inventory-sell-modal"
        >
          {selling === null ? null : (
            <div className={styles.confirm}>
              <span className={styles.name}>{buyable(selling.itemId)?.name ?? ''}</span>
              <span className={styles.line}>{t('inventory.sell.line')}</span>
              <span className={styles.price}>
                <img className={styles.coin} src="/brand/coin.svg" alt="" width={18} height={18} />
                {formatCoinsFull(sellPriceMinor(selling.itemId))}
              </span>
            </div>
          )}
        </Modal>
      </AboveSheet>
    </ScreenSheet>
  );
}

interface TileTagProps {
  readonly item: Buyable;
  readonly place: ItemPlace;
  readonly standing: boolean;
}

/** The one line along the bottom of a tile: what this thing is for. */
function TileTag({ item, place, standing }: TileTagProps): React.JSX.Element {
  if (place === 'worn') {
    return (
      <span className={styles.ownedTag}>
        <Shirt size={18} aria-hidden />
        {t('inventory.wearing')}
      </span>
    );
  }
  if (place === 'flat') {
    return (
      <span className={styles.ownedTag}>
        <Home size={18} aria-hidden />
        {standing ? t('inventory.standing') : t('inventory.nowhere')}
      </span>
    );
  }
  if (item.wearSlot !== undefined) {
    return (
      <span className={styles.ownedTag}>
        <Shirt size={18} aria-hidden />
        {t('inventory.sheet.wear')}
      </span>
    );
  }
  if (item.consumable) {
    /*
     * Not a use button. Using a thing changes how the raccoon feels, and that
     * only means something while a day is running — so the sheet behind this
     * tile offers the way into the flat, where the bar moves in front of you.
     * A Use button out here would only delete the item.
     */
    return (
      <span className={styles.ownedTag}>
        <Utensils size={18} aria-hidden />
        {t('inventory.use')}
      </span>
    );
  }
  return (
    <span className={styles.ownedTag}>
      <BadgeCheck size={18} aria-hidden />
      {t('inventory.keep')}
    </span>
  );
}
