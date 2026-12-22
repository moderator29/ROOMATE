/**
 * The till: one thing, on your raccoon if it is worn, its price, and Buy.
 *
 * Built on the design kit (docs/design/SYSTEM.md): a sheet on daylight, one
 * gold action, the price written by `Price`. It decides nothing. Whether the
 * purse covers it is worked out by the caller from `reviewPurchase` in
 * `packages/sim`; buying is the caller's `onBuy`, which sends this till's one
 * intent id however many times the button is pressed.
 */

import { useEffect, useState } from 'react';
import {
  SLOT_LABEL,
  buyable,
  formatCoinsFull,
  showsOn,
  t,
  type CharacterBuild,
  type CharacterId,
  type Outfit,
  type ShopItemDef,
} from '@roomate/content';
import type { ItemPlace } from '@roomate/sim';
import { Button, ErrorState, List, Price, Row, Sheet } from '../../kit/index.ts';
import { Backpack, Home, Shirt } from '../../ui/icons/index.ts';
import { useIsShort } from '../../ui/index.ts';
import { ItemThumb } from '../../thumbs/index.ts';
import { ItemIcon } from '../parts/itemIcons.tsx';
import { RaccoonPreview } from '../RaccoonPreview.tsx';
import styles from './till.module.css';

/** How tall the raccoon stands in the sheet, upright and on a short screen. */
const STAGE_HEIGHT = 240;
const SHORT_STAGE_HEIGHT = 150;

/**
 * How long a new receipt ignores its buttons. The second tap of a double tap
 * arrives within this, and it was aimed at Buy, not at whatever replaced it.
 */
const RECEIPT_SETTLE_MS = 450;

export type TillView =
  | {
      readonly stage: 'ask';
      readonly item: ShopItemDef;
      readonly intentId: string;
      /** Why the last try failed, and whether sending it again could work. */
      readonly failure?: { readonly line: string; readonly retry: boolean };
    }
  | {
      readonly stage: 'receipt';
      readonly item: ShopItemDef;
      readonly paidMinor: number;
      readonly leftMinor: number;
      readonly place: ItemPlace;
      readonly lineId: number;
    };

export interface TillSheetProps {
  readonly view: TillView | null;
  /** The answer is on its way: Buy waits and cannot be pressed again. */
  readonly paying: boolean;
  readonly purseMinor: number;
  /** How many coins short, or zero when the purse covers it. */
  readonly shortByMinor: number;
  readonly characterId: CharacterId;
  readonly build: CharacterBuild;
  readonly outfit: Outfit;
  readonly onBuy: () => void;
  readonly onClose: () => void;
  readonly onWear: (lineId: number) => void;
  readonly onPlace: () => void;
  readonly onSee: () => void;
}

export function TillSheet({
  view,
  paying,
  purseMinor,
  shortByMinor,
  characterId,
  build,
  outfit,
  onBuy,
  onClose,
  onWear,
  onPlace,
  onSee,
}: TillSheetProps): React.JSX.Element | null {
  const short = useIsShort();
  const receiptFor = view?.stage === 'receipt' ? view.lineId : null;
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    if (receiptFor === null) return undefined;
    const timer = window.setTimeout(() => {
      setSettled(true);
    }, RECEIPT_SETTLE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [receiptFor]);

  /* The last thing shown stays drawn while the sheet travels out. */
  const [last, setLast] = useState<TillView | null>(view);
  useEffect(() => {
    if (view !== null) setLast(view);
  }, [view]);
  const shown = view ?? last;
  if (shown === null) return null;

  const { item } = shown;
  const thing = buyable(item.id);
  const slot = thing?.wearSlot;
  const shows = slot !== undefined && showsOn(characterId, slot);
  const wearingId = slot === undefined ? undefined : outfit[slot];
  const wearing = wearingId === undefined || wearingId === item.id ? undefined : buyable(wearingId);
  const bought = shown.stage === 'receipt';
  const cannotAfford = !bought && shortByMinor > 0;
  const failure = shown.stage === 'ask' ? shown.failure : undefined;
  const placeable = thing?.placeable === true;

  const footer =
    shown.stage === 'receipt' ? (
      <>
        <Button variant="quiet" onClick={onClose} disabled={!settled} testId="shop-receipt-keep">
          {t('till.keep')}
        </Button>
        {slot !== undefined ? (
          <Button
            variant="primary"
            disabled={!settled}
            onClick={() => {
              onWear(shown.lineId);
            }}
            testId="shop-receipt-wear"
          >
            {t('till.wear')}
          </Button>
        ) : shown.place === 'flat' ? (
          <Button
            variant="primary"
            disabled={!settled}
            onClick={onPlace}
            testId="shop-receipt-place"
          >
            {t('till.place')}
          </Button>
        ) : (
          <Button variant="secondary" disabled={!settled} onClick={onSee} testId="shop-receipt-bag">
            {t('till.see')}
          </Button>
        )}
      </>
    ) : (
      <>
        <Button variant="quiet" onClick={onClose} testId="shop-confirm-keep">
          {t('till.notNow')}
        </Button>
        <Button
          variant="primary"
          feedback="none"
          loading={paying}
          loadingLabel={t('shop.paying')}
          disabled={cannotAfford || (failure !== undefined && !failure.retry)}
          onClick={onBuy}
          testId="shop-confirm"
        >
          {failure?.retry === true ? t('shop.retry') : t('till.buy')}
        </Button>
      </>
    );

  return (
    <Sheet
      open={view !== null}
      title={bought ? t('till.bought') : item.name}
      detail={bought ? `${item.name}. ${t('till.bought.line')}` : item.line}
      onClose={onClose}
      footer={footer}
      testId={bought ? 'shop-receipt' : 'shop-confirm-modal'}
    >
      <div className={styles.till}>
        {slot === undefined ? (
          <div className={styles.picture} aria-hidden="true">
            <ItemThumb
              kind="prop"
              id={item.id}
              fallback={<ItemIcon icon={item.icon} size={40} />}
            />
          </div>
        ) : (
          <div className={styles.stage}>
            <RaccoonPreview
              characterId={characterId}
              height={short ? SHORT_STAGE_HEIGHT : STAGE_HEIGHT}
              interactive
              placeholder="none"
              build={build}
              worn={shows ? { ...outfit, [slot]: item.id } : outfit}
              testId="shop-try-on"
            />
            <span className={styles.hint}>{t('till.turn')}</span>
          </div>
        )}

        {shown.stage === 'receipt' ? (
          <dl className={styles.sums}>
            <dt className={styles.sumLabel}>{t('shop.receipt.paid')}</dt>
            <dd className={styles.sumValue}>
              <Price amountMinor={shown.paidMinor} exact testId="shop-receipt-paid" />
            </dd>
            <dt className={styles.sumLabel}>{t('till.left')}</dt>
            <dd className={styles.sumValue}>
              <Price amountMinor={shown.leftMinor} exact testId="shop-receipt-left" />
            </dd>
          </dl>
        ) : (
          <div className={styles.priceRow}>
            <Price
              amountMinor={item.price}
              size="l"
              exact
              tone={cannotAfford ? 'short' : 'plain'}
              testId="shop-till-price"
            />
            <span className={styles.have}>
              {t('till.youHave')} <Price amountMinor={purseMinor} size="s" exact />
            </span>
          </div>
        )}

        {cannotAfford ? (
          <p className={styles.shortLine} role="status" data-testid="shop-till-short">
            {t('shop.short.by', { amount: formatCoinsFull(shortByMinor) })}
          </p>
        ) : null}

        {failure === undefined ? null : failure.retry ? (
          <ErrorState
            title={t('till.failed')}
            detail={failure.line}
            onRetry={onBuy}
            retryLabel={t('shop.retry')}
            testId="shop-till-failure"
          />
        ) : (
          <p className={styles.shortLine} role="alert" data-testid="shop-till-failure">
            {failure.line}
          </p>
        )}

        {bought ? null : (
          <List>
            {slot === undefined ? null : (
              <Row
                icon={Shirt}
                title={shows ? t('till.goes.on') : t('till.goes.hidden')}
                detail={
                  wearing === undefined
                    ? SLOT_LABEL[slot]
                    : `${SLOT_LABEL[slot]}. ${t('till.takes.off')}: ${wearing.name}`
                }
              />
            )}
            <Row
              icon={placeable ? Home : Backpack}
              title={t('till.kept.in')}
              detail={placeable ? t('till.kept.flat') : t('till.kept.bag')}
            />
          </List>
        )}
      </div>
    </Sheet>
  );
}
