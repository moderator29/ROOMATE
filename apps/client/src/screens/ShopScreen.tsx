import { useState } from 'react';
import {
  brandForVenue,
  buyable,
  SLOT_LABEL,
  formatCoinsFull,
  formatNumber,
  SHOP_CATEGORY_LABEL,
  SHOP_CATEGORY_LINE,
  SHOP_ITEMS,
  forSale,
  t,
  showsOn,
  wearableFor,
  type CharacterBuild,
  type CharacterId,
  type Outfit,
  type ShopCategory,
  type ShopItemDef,
  type WearSlot,
} from '@roomate/content';
import type { ItemPlace } from '@roomate/sim';
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  Modal,
  TabBar,
  cx,
  feedback,
  useIsShort,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { useThings } from '../state/things.ts';
import { useJarClock } from '../state/jar.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { useSession } from '../auth/index.ts';
import { LiveShop } from './account/LiveShop.tsx';
import { purseSource } from '../state/purse.ts';
import { newIntentId } from '../state/intent.ts';
import { ItemThumb } from '../thumbs/index.ts';
import { ItemIcon } from './parts/itemIcons.tsx';
import { PlaceMark } from './lifekit/PlaceMark.tsx';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { AboveSheet } from './lifekit/AboveSheet.tsx';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { Coins } from './parts/Coins.tsx';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import { BadgeCheck, Store } from './lifekit/icons.ts';
import styles from './parts/itemGrid.module.css';

type Filter = ShopCategory | 'all';

/** The corner shop is The Late Shelf: its tile heads the summary. */
const shopBrand = brandForVenue('corner-shop');

/** How tall the raccoon stands inside the till card on a phone. */
const TRY_ON_HEIGHT = 220;

/** And on a phone held sideways, where the sheet has 390 pixels in all. */
const SHORT_TRY_ON_HEIGHT = 150;

/**
 * The shelves, read off the catalogue rather than typed out here: a new
 * category in `packages/content` puts a new chip on the shop by itself.
 */
const CATEGORIES: readonly ShopCategory[] = [...new Set(SHOP_ITEMS.map((item) => item.category))];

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
  | {
      readonly stage: 'ask';
      readonly item: ShopItemDef;
      /**
       * Made once, when the till opens. Every tap on Buy sends this same id,
       * so a double tap or a retry can only ever be one purchase.
       */
      readonly intentId: string;
      /** Why the last try did not go through, in the till's own words. */
      readonly failure?: { readonly line: string; readonly retry: boolean };
    }
  | {
      readonly stage: 'receipt';
      readonly item: ShopItemDef;
      readonly leftMinor: number;
      /** Where it went, so the receipt points at the right screen. */
      readonly place: ItemPlace;
      /** The owned line it wrote, so "Put it on" puts that very thing on. */
      readonly lineId: number;
    };

/**
 * The corner shop, spending the one game purse (DECISIONS, 16 December).
 *
 * Signed in or not, play spends the purse the HUD shows: the local
 * catalogue, bought out of the coins the Jar keeps. An account is a way to
 * keep a flat, never a gate in front of one, and never a second purse in
 * the same street. The live shop, on the server's stock and the account
 * wallet, opens only under purse B (`state/purse.ts`).
 */
export function ShopScreen(): React.JSX.Element {
  const signedIn = useSession((s) => s.status) === 'signedIn';
  return signedIn && purseSource() === 'account' ? <LiveShop /> : <LocalShop />;
}

/**
 * The guest shop.
 *
 * Stock from `packages/content`, bought with the coins in the local purse. A
 * keepsake can be owned once; food can be stocked up. Nothing here costs
 * real money and nothing is a surprise: the price is on the tile and the
 * purchase is confirmed before a coin moves.
 */
function LocalShop(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const coinsMinor = useProfile((s) => s.coinsMinor);
  const owned = useProfile((s) => s.owned);
  const characterId = useProfile((s) => s.characterId);
  const playerBuild = useProfile((s) => s.build);
  const outfit = useProfile((s) => s.outfit);
  const buyOnce = useThings((s) => s.buyOnce);
  const putOn = useThings((s) => s.putOn);
  const at = useJarClock();
  const pushToast = useToasts((s) => s.push);
  const [filter, setFilter] = useState<Filter>('all');
  const [till, setTill] = useState<Till | null>(null);

  const shown = SHOP_ITEMS.filter(
    (item) => forSale(item.id) && (filter === 'all' || item.category === filter),
  );

  /*
   * One purchase path, and the screen does none of the maths.
   *
   * `buy` goes through `buyItem` in `packages/sim`: the wallet is debited and
   * the line is written together or not at all, the place the thing lands is
   * decided off the catalogue, and what is left comes back from the wallet
   * rather than being worked out here. A refusal is the wallet's own sentence.
   */
  const confirm = (item: ShopItemDef, intentId: string): void => {
    const done = buyOnce({ id: intentId, itemId: item.id, count: 1 }, at);
    if (done.ok) {
      if (!done.replayed) feedback('coin');
      setTill({
        stage: 'receipt',
        item,
        leftMinor: done.receipt.leftMinor,
        place: done.receipt.place,
        lineId: done.receipt.lineId,
      });
      return;
    }
    feedback('error');
    /*
     * The till stays open and says why, in place. A save the device refused
     * can be tried again under the same intent; coins that are not there
     * cannot, so that one says how many are missing instead.
     */
    const line =
      done.code === 'short'
        ? t('shop.short.by', { amount: formatCoinsFull(done.shortByMinor) })
        : done.reason;
    setTill({ stage: 'ask', item, intentId, failure: { line, retry: done.code === 'unsaved' } });
  };

  const wearNow = (lineId: number): void => {
    const on = putOn(lineId);
    setTill(null);
    if (on.ok) go('wardrobe');
    else pushToast(on.reason, 'warning');
  };

  return (
    <ScreenSheet
      title={t('shop.title')}
      onBack={() => {
        back();
      }}
      right={<Coins exact amountMinor={coinsMinor} size="row" testId="shop-purse" />}
      rail={
        <TabBar
          items={SHELL_TABS}
          activeId="shop"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
      size="wide"
      testId="shop-screen"
    >
      <LifeLayout
        summary={
          <>
            {shopBrand === undefined ? null : <PlaceMark brand={shopBrand} testId="shop-brand" />}
            <p className={styles.shelfLine}>
              {filter === 'all'
                ? t('shop.count.n', { count: formatNumber(shown.length) })
                : SHOP_CATEGORY_LINE[filter]}
            </p>
            <div className={styles.shelves} role="group" aria-label={t('shop.heading')}>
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
          </>
        }
      >
        <LifeSection
          title={filter === 'all' ? t('shop.heading') : SHOP_CATEGORY_LABEL[filter]}
          count={shown.length}
        >
          {shown.length === 0 ? (
            <EmptyState
              icon={<Store size={40} strokeWidth={2} />}
              title={t('shop.empty.title')}
              line={t('shop.empty.line')}
              testId="shop-empty"
            />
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
                    <div className={styles.tileHead}>
                      <span className={styles.art} aria-hidden="true">
                        <ItemThumb
                          kind="prop"
                          id={item.id}
                          fallback={<ItemIcon icon={item.icon} size={22} />}
                        />
                      </span>
                      <span className={styles.name}>{item.name}</span>
                      <span className={styles.line}>
                        {hiddenOn(item.id, characterId) ? t('shop.noShow') : item.line}
                      </span>
                    </div>
                    <div className={styles.foot}>
                      <span className={cx(styles.price, short && !keepsakeOwned && styles.short)}>
                        <img
                          className={styles.coin}
                          src="/brand/coin.svg"
                          alt=""
                          width={16}
                          height={16}
                        />
                        {formatCoinsFull(item.price)}
                      </span>
                      {item.consumable && held > 0 ? (
                        <Badge tone="quiet" label={t('shop.held.n', { count: formatNumber(held) })}>
                          {t('shop.held.badge', { count: formatNumber(held) })}
                        </Badge>
                      ) : null}
                      {keepsakeOwned ? (
                        <span className={styles.ownedTag}>
                          <BadgeCheck size={18} aria-hidden />
                          {t('shop.owned')}
                        </span>
                      ) : (
                        <Button
                          size="s"
                          variant="secondary"
                          disabled={short}
                          onClick={() => {
                            setTill({ stage: 'ask', item, intentId: newIntentId() });
                          }}
                          testId={`shop-buy-${item.id}`}
                        >
                          {short ? t('shop.short') : t('shop.buy')}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </LifeSection>
      </LifeLayout>

      <AboveSheet>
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
                {till.place === 'flat' ? (
                  <Button
                    onClick={() => {
                      setTill(null);
                      go('place');
                    }}
                    testId="shop-receipt-place"
                  >
                    {t('inventory.sheet.place')}
                  </Button>
                ) : wearableFor(till.item.id) === undefined ? (
                  <Button
                    onClick={() => {
                      setTill(null);
                      go('inventory');
                    }}
                    testId="shop-receipt-bag"
                  >
                    {t('shop.receipt.bag')}
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      wearNow(till.lineId);
                    }}
                    testId="shop-receipt-wear"
                  >
                    {t('shop.receipt.wear')}
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setTill(null);
                  }}
                  testId="shop-confirm-keep"
                >
                  {t('shop.confirm.keep')}
                </Button>
                <Button
                  variant="gold"
                  feedback="none"
                  disabled={till?.failure !== undefined && !till.failure.retry}
                  onClick={() => {
                    if (till !== null) confirm(till.item, till.intentId);
                  }}
                  testId="shop-confirm"
                >
                  {till?.failure?.retry === true ? t('shop.retry') : t('shop.confirm.go')}
                </Button>
              </>
            )
          }
          testId={till?.stage === 'receipt' ? 'shop-receipt' : 'shop-confirm-modal'}
        >
          {till === null ? null : (
            <div className={styles.confirm}>
              {till.stage === 'ask' && wearableFor(till.item.id) !== undefined ? null : (
                <span className={styles.art} aria-hidden="true">
                  <ItemThumb
                    kind="prop"
                    id={till.item.id}
                    fallback={<ItemIcon icon={till.item.icon} size={22} />}
                  />
                </span>
              )}
              <span className={styles.name}>{till.item.name}</span>
              <span className={styles.line}>
                {till.stage === 'receipt' ? t('shop.receipt.line') : till.item.line}
              </span>
              {till.stage === 'ask' && wearableFor(till.item.id) !== undefined ? (
                <TryOn
                  itemId={till.item.id}
                  slot={wearableFor(till.item.id)?.slot ?? 'head'}
                  outfit={outfit}
                  characterId={characterId}
                  build={playerBuild}
                />
              ) : null}
              {till.stage === 'ask' && till.failure !== undefined ? (
                <span className={styles.line} role="alert" data-testid="shop-till-failure">
                  {till.failure.line}
                </span>
              ) : null}
              {till.stage === 'ask' ? (
                <span className={styles.price}>
                  <img
                    className={styles.coin}
                    src="/brand/coin.svg"
                    alt=""
                    width={18}
                    height={18}
                  />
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
      </AboveSheet>
    </ScreenSheet>
  );
}

interface TryOnProps {
  readonly itemId: string;
  readonly slot: WearSlot;
  /** What he has on now: the preview keeps it, and names what comes off. */
  readonly outfit: Outfit;
  readonly characterId: CharacterId;
  readonly build: CharacterBuild;
}

/**
 * Your own raccoon wearing the thing before you pay for it.
 *
 * The real model, dressed in what he has on with this one piece swapped in,
 * and he turns under a thumb. One line says where it goes; a second only
 * when buying it would take something off.
 */
/**
 * A wearable this raccoon cannot be drawn in: eyewear over his own. Still on
 * sale, because the player may switch raccoons, but the tile says so.
 */
function hiddenOn(itemId: string, characterId: CharacterId): boolean {
  const slot = wearableFor(itemId)?.slot;
  return slot !== undefined && !showsOn(characterId, slot);
}

function TryOn({ itemId, slot, outfit, characterId, build }: TryOnProps): React.JSX.Element {
  const wearingId = outfit[slot];
  const wearing = wearingId === undefined ? undefined : buyable(wearingId);
  const shows = showsOn(characterId, slot);
  const short = useIsShort();
  return (
    <div className={styles.tryOn}>
      <RaccoonPreview
        characterId={characterId}
        height={short ? SHORT_TRY_ON_HEIGHT : TRY_ON_HEIGHT}
        interactive
        placeholder="none"
        build={build}
        worn={shows ? { ...outfit, [slot]: itemId } : outfit}
        testId="shop-try-on"
      />
      <span className={styles.line}>
        {shows ? t('shop.try.on', { slot: SLOT_LABEL[slot].toLowerCase() }) : t('shop.noShow')}
      </span>
      {wearing === undefined || wearingId === itemId ? null : (
        <span className={styles.line}>{t('shop.try.replaces', { what: wearing.name })}</span>
      )}
    </div>
  );
}
