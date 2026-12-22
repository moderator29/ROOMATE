/**
 * The shelves: goods standing on real boards, a price on the edge of each.
 *
 * Every shelf is one scale (`shelfScale`), so what is small looks small
 * beside what is not. A tap lifts the thing off its shelf and puts it on the
 * counter; nothing is bought here.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatCoinsFull, t, type Buyable } from '@roomate/content';
import { Icon, Price } from '../../kit/index.ts';
import { BadgeCheck } from '../../ui/icons/index.ts';
import { vars } from '../../ui/style.ts';
import {
  BOARD,
  SHADE_REACH,
  shelfBay,
  shelfScale,
  shopWall,
  standingPicture,
  type ShelfSlot,
  type StandingPicture,
} from '../../thumbs/shelfPictures.ts';
import styles from './shelves.module.css';

/** How far past the screen a shelf may be and still have its goods put out. */
const AHEAD = '320px';
/** Page pixels under the board where the ticket hangs. */
const TICKET = 62;

export interface ShelfOfGoods {
  readonly id: string;
  readonly label: string;
  readonly line: string;
  readonly items: readonly Buyable[];
  /** Never more than one board of these: what does not fit leads the next shelf. */
  readonly oneBoard?: boolean;
}

export interface ShelvesProps {
  readonly shelves: readonly ShelfOfGoods[];
  readonly pickedId: string;
  readonly priceOf: (item: Buyable) => number;
  readonly purseMinor: number;
  readonly isOwned: (itemId: string) => boolean;
  readonly onPick: (item: Buyable) => void;
}

/** How many stand side by side, and how much room each one has. */
function layout(width: number, big: boolean, tall: number): { many: number; slot: ShelfSlot } {
  const many = big ? Math.max(2, Math.round(width / 190)) : Math.max(3, Math.round(width / 132));
  return { many, slot: { width: Math.floor(width / many), height: tall } };
}

/** The shelves as this width can hold them: a short list never spills on to a bare second board. */
function put(
  shelves: readonly ShelfOfGoods[],
  width: number,
  tall: number,
): readonly ShelfOfGoods[] {
  const [first, next, ...rest] = shelves;
  if (first?.oneBoard !== true || next === undefined) return shelves;
  const { many } = layout(width, false, tall);
  return [
    { ...first, items: first.items.slice(0, many) },
    { ...next, items: [...first.items.slice(many), ...next.items] },
    ...rest,
  ];
}

function Good({
  item,
  slot,
  scale,
  near,
  priceMinor,
  shortMinor,
  picked,
  owned,
  onPick,
}: {
  readonly item: Buyable;
  readonly slot: ShelfSlot;
  readonly scale: number;
  readonly near: boolean;
  readonly priceMinor: number;
  readonly shortMinor: number;
  readonly picked: boolean;
  readonly owned: boolean;
  readonly onPick: () => void;
}): React.JSX.Element {
  const [picture, setPicture] = useState<StandingPicture | null>(null);
  useEffect(() => {
    if (!near) return undefined;
    let live = true;
    void standingPicture(item.id, slot, scale).then((made) => {
      if (live) setPicture(made);
    });
    return () => {
      live = false;
    };
  }, [item.id, near, scale, slot]);
  const short = shortMinor > 0;
  return (
    <li className={styles.place} data-testid={`shop-item-${item.id}`}>
      <button
        type="button"
        className={styles.good}
        onClick={onPick}
        aria-pressed={picked}
        aria-label={[
          item.name,
          formatCoinsFull(priceMinor),
          ...(short ? [t('shop.card.short', { amount: formatCoinsFull(shortMinor) })] : []),
          ...(owned ? [t('shop.owned')] : []),
        ].join(', ')}
        data-testid={`shop-buy-${item.id}`}
      >
        <span
          className={styles.stand}
          data-art={picture === null ? 'loading' : 'ready'}
          aria-hidden="true"
        >
          {picture === null ? null : (
            <>
              <img className={styles.shade} src={picture.shade} alt="" draggable={false} />
              <img className={styles.thing} src={picture.thing} alt="" draggable={false} />
            </>
          )}
        </span>
        <span className={styles.ticket} data-rm="day">
          {owned ? (
            <span className={styles.owned} title={t('shop.owned')}>
              <Icon icon={BadgeCheck} size="s" />
            </span>
          ) : null}
          <span className={styles.goodName}>{item.name}</span>
          <span className={styles.cost}>
            <Price amountMinor={priceMinor} size="s" />
            {short ? (
              <span className={styles.short}>
                {t('shop.ticket.short', { amount: formatCoinsFull(shortMinor) })}
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}

function Shelf({
  shelf,
  first,
  width,
  tall,
  ...rest
}: Omit<ShelvesProps, 'shelves'> & {
  readonly shelf: ShelfOfGoods;
  /** Is this the shelf the page opens on: its goods are put out straight away. */
  readonly first: boolean;
  readonly width: number;
  readonly tall: number;
}): React.JSX.Element {
  const { pickedId, priceOf, purseMinor, isOwned, onPick } = rest;
  const big = shelf.items.some((item) => item.placeable);
  const { many, slot } = useMemo(() => layout(width, big, tall), [width, big, tall]);
  const boards = useMemo(
    () =>
      Array.from({ length: Math.ceil(shelf.items.length / many) }, (_, at) =>
        shelf.items.slice(at * many, (at + 1) * many),
      ),
    [shelf.items, many],
  );
  return (
    <section className={styles.shelf} aria-labelledby={`shelf-${shelf.id}`}>
      <h2 className={styles.heading} id={`shelf-${shelf.id}`}>
        {shelf.label}
      </h2>
      <p className={styles.line}>{shelf.line}</p>
      {boards.map((items, at) => (
        <Board
          key={items[0]?.id ?? at}
          items={items}
          many={many}
          slot={slot}
          soon={first && at < 2}
          render={(item, near, scale) => {
            const priceMinor = priceOf(item);
            return (
              <Good
                key={item.id}
                item={item}
                slot={slot}
                scale={scale}
                near={near}
                priceMinor={priceMinor}
                shortMinor={Math.max(0, priceMinor - purseMinor)}
                picked={pickedId === item.id}
                owned={isOwned(item.id)}
                onPick={() => {
                  onPick(item);
                }}
              />
            );
          }}
        />
      ))}
    </section>
  );
}

function Board({
  items,
  many,
  slot,
  soon,
  render,
}: {
  readonly items: readonly Buyable[];
  readonly many: number;
  readonly slot: ShelfSlot;
  readonly soon: boolean;
  readonly render: (item: Buyable, near: boolean, scale: number) => React.JSX.Element;
}): React.JSX.Element {
  const board = useRef<HTMLUListElement>(null);
  const [near, setNear] = useState(soon);
  const [wood, setWood] = useState<string | null>(null);
  const scale = useMemo(
    () =>
      shelfScale(
        items.map((item) => item.id),
        slot,
      ),
    [items, slot],
  );
  useEffect(() => {
    let live = true;
    void shelfBay(slot.height, BOARD.edge + TICKET).then((made) => {
      if (live) setWood(made);
    });
    return () => {
      live = false;
    };
  }, [slot.height]);
  useEffect(() => {
    const element = board.current;
    if (near || element === null) return undefined;
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: AHEAD },
    );
    watch.observe(element);
    return () => {
      watch.disconnect();
    };
  }, [near]);
  return (
    <ul
      ref={board}
      className={styles.board}
      style={{
        ...vars({
          '--many': String(many),
          '--stand': `${String(slot.height)}px`,
          '--edge': `${String(BOARD.edge)}px`,
          '--ticket': `${String(TICKET)}px`,
          '--reach': String(SHADE_REACH),
        }),
        ...(wood === null ? {} : { backgroundImage: `url(${wood})` }),
      }}
      data-wood={wood === null ? 'loading' : 'ready'}
    >
      {items.map((item) => render(item, near, scale))}
    </ul>
  );
}

export function Shelves({ shelves, ...rest }: ShelvesProps): React.JSX.Element {
  const wall = useRef<HTMLDivElement>(null);
  const [boards] = useState(shopWall);
  const [room, setRoom] = useState<{ width: number; tall: number } | null>(null);
  useLayoutEffect(() => {
    const element = wall.current;
    if (element === null) return undefined;
    const measure = (): void => {
      /* Inside the page's own margin, like everything else on it. */
      const margin = Number.parseFloat(getComputedStyle(element).getPropertyValue('--rm-gutter'));
      const width = Math.floor(element.clientWidth - 2 * (Number.isFinite(margin) ? margin : 0));
      const tall = window.innerHeight < 560 ? 100 : width < 600 ? 122 : 150;
      setRoom((was) => (was?.width === width && was.tall === tall ? was : { width, tall }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => {
      watch.disconnect();
    };
  }, []);
  const standing = useMemo(
    () => (room === null ? [] : put(shelves, room.width, room.tall)),
    [shelves, room],
  );
  return (
    <div
      className={styles.wall}
      ref={wall}
      data-rm="ink"
      style={boards === null ? undefined : { backgroundImage: `url(${boards})` }}
    >
      {room === null
        ? null
        : standing.map((shelf, at) => (
            <Shelf
              key={shelf.id}
              shelf={shelf}
              first={at === 0}
              width={room.width}
              tall={room.tall}
              {...rest}
            />
          ))}
    </div>
  );
}
