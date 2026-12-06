import { useState } from 'react';
import { Shirt, X } from 'lucide-react';
import {
  SHOP_ITEMS,
  SLOT_EMPTY,
  SLOT_LABEL,
  WEAR_SLOTS,
  formatNumber,
  isWearing,
  t,
  wearablesForSlot,
  worn,
  type ShopItemDef,
  type WearSlot,
} from '@roomate/content';
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  Panel,
  Screen,
  TabBar,
  cx,
  feedback,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { useThings } from '../state/things.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { ItemIcon } from './parts/itemIcons.tsx';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { SubHeader } from './SubHeader.tsx';
import styles from './WardrobeScreen.module.css';

/** How tall the raccoon stands on a phone, before the wide layout grows it. */
const STAGE_HEIGHT = 240;

/**
 * The wardrobe.
 *
 * Six slots, whatever the player owns for each of them, and the raccoon
 * standing there wearing it. Putting something on is the profile's job and
 * the slot rules are the content package's; this screen only ever asks.
 *
 * Nothing here is a second catalogue: a tile is a thing the shop sold you,
 * named by the shop's own name, so the two can never drift apart.
 */
export function WardrobeScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const characterId = useProfile((s) => s.characterId);
  const build = useProfile((s) => s.build);
  const owned = useProfile((s) => s.owned);
  const outfit = useProfile((s) => s.outfit);
  /*
   * Putting something on moves the owned line to `worn`, which is what the
   * scene reads to hang a model on the rig's socket, and what makes it still
   * be on after a reload. The outfit record the preview reads is written by
   * the same call, so the two cannot disagree.
   */
  const lines = useThings((s) => s.items);
  const putOn = useThings((s) => s.putOn);
  const takeOff = useThings((s) => s.takeOff);
  const wear = (itemId: string): void => {
    const line = lines.find((entry) => entry.itemId === itemId && entry.place !== 'worn');
    if (line !== undefined) putOn(line.id);
  };
  const [slot, setSlot] = useState<WearSlot>('head');

  /** What the player owns for the slot in front of them. */
  const forSlot: readonly ShopItemDef[] = wearablesForSlot(slot)
    .map((wearable) => SHOP_ITEMS.find((item) => item.id === wearable.itemId))
    .filter((item): item is ShopItemDef => item !== undefined && (owned[item.id] ?? 0) > 0);

  /** Everything the player owns that can be worn at all. */
  const ownsAnything = WEAR_SLOTS.some((one) =>
    wearablesForSlot(one).some((wearable) => (owned[wearable.itemId] ?? 0) > 0),
  );
  const on = worn(outfit);

  return (
    <Screen
      fill
      split
      testId="wardrobe-screen"
      header={
        <SubHeader
          title={t('wardrobe.title')}
          onBack={() => {
            back('inventory');
          }}
          right={
            <Badge tone={on.length > 0 ? 'jade' : 'quiet'} label={t('wardrobe.heading')}>
              {t('wardrobe.wearing.n', { count: formatNumber(on.length) })}
            </Badge>
          }
        />
      }
      nav={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <Panel title={t('wardrobe.preview')}>
        <div className={styles.stage}>
          <RaccoonPreview
            characterId={characterId}
            height={STAGE_HEIGHT}
            interactive
            build={build}
            worn={outfit}
            testId="wardrobe-raccoon"
          />
        </div>
        <ul className={styles.summary}>
          {WEAR_SLOTS.map((one) => {
            const itemId = outfit[one];
            const item = itemId === undefined ? undefined : SHOP_ITEMS.find((i) => i.id === itemId);
            return (
              <li
                key={one}
                className={cx(styles.slotRow, item !== undefined && styles.slotFull)}
                data-testid={`wardrobe-slot-${one}`}
              >
                <span className={styles.slotName}>{SLOT_LABEL[one]}</span>
                <span className={styles.slotWhat}>{item?.name ?? SLOT_EMPTY[one]}</span>
                {item === undefined ? null : (
                  <Button
                    size="s"
                    variant="secondary"
                    icon={<X size={16} strokeWidth={2.6} />}
                    onClick={() => {
                      takeOff(one);
                      feedback('cancel');
                    }}
                    testId={`wardrobe-off-${one}`}
                  >
                    {t('inventory.sheet.takeoff')}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title={t('wardrobe.heading')} fill>
        {!ownsAnything ? (
          <div className={styles.centre}>
            <EmptyState
              icon={<Shirt size={40} strokeWidth={2} />}
              title={t('wardrobe.empty.title')}
              line={t('wardrobe.empty.line')}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    go('shop');
                  }}
                  testId="wardrobe-to-shop"
                >
                  {t('wardrobe.empty.action')}
                </Button>
              }
              testId="wardrobe-empty"
            />
          </div>
        ) : (
          <>
            <div className={styles.tabs} role="group" aria-label={t('wardrobe.heading')}>
              {WEAR_SLOTS.map((one) => (
                <Chip
                  key={one}
                  selected={slot === one}
                  onClick={() => {
                    setSlot(one);
                  }}
                  testId={`wardrobe-tab-${one}`}
                >
                  {SLOT_LABEL[one]}
                </Chip>
              ))}
            </div>

            <p className={styles.note}>{t('wardrobe.note')}</p>

            {forSlot.length === 0 ? (
              <p className={styles.note} data-testid="wardrobe-slot-empty">
                {t('wardrobe.owned.none')}
              </p>
            ) : (
              <ul className={styles.rail}>
                {forSlot.map((item, index) => {
                  const wearing = isWearing(outfit, item.id);
                  return (
                    <li
                      key={item.id}
                      className={cx(styles.piece, wearing && styles.pieceOn)}
                      style={vars({ '--i': String(index) })}
                      data-testid={`wardrobe-item-${item.id}`}
                    >
                      <span className={styles.art} aria-hidden="true">
                        <ItemIcon icon={item.icon} />
                      </span>
                      <span className={styles.pieceName}>{item.name}</span>
                      <span className={styles.note}>{item.line}</span>
                      <Button
                        size="s"
                        variant={wearing ? 'secondary' : 'primary'}
                        onClick={() => {
                          if (wearing) takeOff(slot);
                          else wear(item.id);
                        }}
                        testId={`wardrobe-wear-${item.id}`}
                      >
                        {wearing ? t('inventory.sheet.takeoff') : t('inventory.sheet.wear')}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </Panel>
    </Screen>
  );
}
