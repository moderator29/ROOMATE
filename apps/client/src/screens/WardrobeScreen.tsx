import { useState } from 'react';
import { Shirt, X } from '../ui/icons/index.ts';
import {
  SLOT_EMPTY,
  SLOT_LABEL,
  WEAR_SLOTS,
  buyable,
  formatNumber,
  outfitText,
  t,
  worn,
  type Buyable,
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
  useIsShort,
  vars,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile } from '../state/profile.ts';
import { useThings } from '../state/things.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { ThingIcon } from './parts/itemIcons.tsx';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { SubHeader } from './SubHeader.tsx';
import { OutfitRail } from './wardrobe/OutfitRail.tsx';
import styles from './WardrobeScreen.module.css';

/** How tall the raccoon stands on a phone, before the wide layout grows it. */
const STAGE_HEIGHT = 240;

/**
 * How tall he stands on a phone held sideways.
 *
 * 390 pixels of screen cannot carry a header, a 240 pixel raccoon and seven
 * slot rows: the preview pushed the slots off the bottom and the first thing
 * a player saw of his own wardrobe was a scroll bar.
 */
const SHORT_STAGE_HEIGHT = 156;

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
  /**
   * Which drawer is open: a slot, or the outfits.
   *
   * The outfits are a drawer rather than a band of their own because a phone
   * held sideways gives this panel about 330 px and the slot row plus one
   * rail already fills it. One more chip costs nothing in height, and a row
   * of drawers with the saved looks at the end of it is how a real wardrobe
   * reads anyway.
   */
  const [slot, setSlot] = useState<WearSlot | 'outfits'>('head');
  const short = useIsShort();

  /*
   * What the player owns, asked of what he owns.
   *
   * This used to walk `wearablesForSlot`, which is the corner shop's seven
   * wearables, and then look each one up in `SHOP_ITEMS` — so a wardrobe
   * could only ever show a cap, some shades, a chain, gloves, headphones, an
   * umbrella and a pair of slippers. Every garment in the game is a
   * catalogue line, and all thirty-seven of them fell silently through that
   * `find`: the Body and Legs tabs said "Nothing to wear yet" with the
   * raccoon beside them wearing a jumper.
   *
   * So it starts from the lines the player actually has and asks `buyable`,
   * the seam that answers for both lists, which drawer each one goes in.
   */
  const mine: readonly Buyable[] = Object.entries(owned)
    .filter(([, count]) => count > 0)
    .map(([itemId]) => buyable(itemId))
    .filter((item): item is Buyable => item !== undefined && item.wearSlot !== undefined);

  /**
   * The slot the pieces half is showing.
   *
   * `slot` also carries the outfits drawer, which is not a slot at all; the
   * pieces half is only ever drawn when a real one is open, so this is the
   * same value there and a harmless default behind the other drawer.
   */
  const openSlot: WearSlot = slot === 'outfits' ? 'head' : slot;

  /** What the player owns for the slot in front of them. */
  const forSlot: readonly Buyable[] = mine.filter((item) => item.wearSlot === openSlot);

  /** Everything the player owns that can be worn at all. */
  const ownsAnything = mine.length > 0;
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
            back();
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
            height={short ? SHORT_STAGE_HEIGHT : STAGE_HEIGHT}
            interactive
            build={build}
            worn={outfit}
            testId="wardrobe-raccoon"
          />
        </div>
        <ul className={styles.summary}>
          {WEAR_SLOTS.map((one) => {
            const itemId = outfit[one];
            /* Named by whichever list sold it, so the shop and the wardrobe
               can never print two different names for one jumper. */
            const item = itemId === undefined ? undefined : buyable(itemId);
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
              <Chip
                selected={slot === 'outfits'}
                onClick={() => {
                  setSlot('outfits');
                }}
                testId="wardrobe-tab-outfits"
              >
                {outfitText('outfit.heading')}
              </Chip>
            </div>

            {slot === 'outfits' ? (
              <OutfitRail />
            ) : (
              <>
                <p className={styles.note}>{t('wardrobe.note')}</p>

                {forSlot.length === 0 ? (
                  <p className={styles.note} data-testid="wardrobe-slot-empty">
                    {t('wardrobe.owned.none')}
                  </p>
                ) : (
                  <ul className={styles.rail}>
                    {forSlot.map((item, index) => {
                      /* `isWearing` reads the shop's seven as well, so this asks
                     the slot directly: what is in it is what is on. */
                      const wearing = outfit[openSlot] === item.id;
                      return (
                        <li
                          key={item.id}
                          className={cx(styles.piece, wearing && styles.pieceOn)}
                          style={vars({ '--i': String(index) })}
                          data-testid={`wardrobe-item-${item.id}`}
                        >
                          <span className={styles.art} aria-hidden="true">
                            <ThingIcon itemId={item.id} />
                          </span>
                          <span className={styles.pieceName}>{item.name}</span>
                          <span className={styles.note}>{item.line}</span>
                          <Button
                            size="s"
                            variant={wearing ? 'secondary' : 'primary'}
                            onClick={() => {
                              if (wearing) takeOff(openSlot);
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
          </>
        )}
      </Panel>
    </Screen>
  );
}
