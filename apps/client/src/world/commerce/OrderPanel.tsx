/**
 * Ordering at a food-court counter: the prompt at the till and the panel.
 *
 * The panel is the till screen: the brand's mark and colour on the game's
 * own neutral surface, its menu with the menu's prices, a count, and one
 * gold button. Pressing it sends an order through `useCounterOrder`, which
 * goes to the room when there is one and runs the same rule locally when
 * there is not. **Nothing is announced on the press.** The till sound, the
 * toast and the receipt line come when the answer for that very request
 * arrives, and a refusal is shown in the panel in the rule's own words.
 */

import { useEffect, useMemo, useState } from 'react';
import { Clock, Minus, Plus, ReceiptText, Utensils } from '../../ui/icons/index.ts';
import {
  COUNTER_ORDER,
  brandById,
  clockLabel,
  formatCoinsFull,
  markSvg,
  type Brand,
  type UnitSlot,
} from '@roomate/content';
import { isOpenAt, type SimClock } from '@roomate/sim';
import { Button, CoinChip, Sheet, tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { playSound } from '../../audio/index.ts';
import { useCounterOrder } from '../../state/counterOrder.ts';
import { useToasts } from '../../state/toasts.ts';
import promptStyles from '../venue/prompt.module.css';
import styles from '../venue/counter.module.css';
import orderStyles from './order.module.css';

export interface OrderPromptProps {
  readonly slot: UnitSlot | null;
  readonly clock: SimClock;
  readonly onOpen: (slot: UnitSlot) => void;
}

export function OrderPrompt({ slot, clock, onOpen }: OrderPromptProps): React.JSX.Element | null {
  if (slot === null) return null;
  const brand = brandById(slot.brandId);
  if (brand === undefined) return null;
  const open = isOpenAt(brand.hours, clock.minuteOfDay);
  return (
    <button
      type="button"
      className={cx(promptStyles.prompt, !open && promptStyles.shut)}
      data-testid="order-prompt"
      data-brand={brand.id}
      data-open={open ? 'yes' : 'no'}
      onClick={() => {
        tap();
        onOpen(slot);
      }}
    >
      <span className={promptStyles.icon}>
        {open ? (
          <Utensils size={20} strokeWidth={2.6} aria-hidden />
        ) : (
          <Clock size={20} strokeWidth={2.6} aria-hidden />
        )}
      </span>
      <span className={promptStyles.text}>
        <span>{brand.name}</span>
        <span className={promptStyles.note}>
          {open ? 'Order here' : `Opens at ${clockLabel(brand.hours.opens)}`}
        </span>
      </span>
    </button>
  );
}

export interface OrderPanelProps {
  readonly slot: UnitSlot | null;
  readonly clock: SimClock;
  readonly balanceMinor: number;
  readonly onClose: () => void;
}

function MarkTile({ brand }: { readonly brand: Brand }): React.JSX.Element {
  const src = useMemo(
    () =>
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markSvg(brand, { background: true }))}`,
    [brand],
  );
  return <img className={orderStyles.mark} src={src} alt="" width={44} height={44} />;
}

export function OrderPanel({
  slot,
  clock,
  balanceMinor,
  onClose,
}: OrderPanelProps): React.JSX.Element | null {
  const brand = slot === null ? undefined : brandById(slot.brandId);
  const [chosen, setChosen] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [line, setLine] = useState<string | null>(null);
  const [mine, setMine] = useState<string | null>(null);
  const waiting = useCounterOrder((s) => s.waiting);
  const answer = useCounterOrder((s) => s.answer);
  const pushToast = useToasts((s) => s.push);

  /* A new counter starts a fresh order. */
  useEffect(() => {
    setChosen(null);
    setCount(1);
    setLine(null);
    setMine(null);
  }, [slot?.id]);

  /* The answer to this panel's own order: only now is anything announced. */
  useEffect(() => {
    if (answer === null || answer.requestId !== mine || brand === undefined) return;
    useCounterOrder.getState().clear();
    setMine(null);
    if (answer.ok) {
      playSound('till');
      const item = brand.menu?.find((entry) => entry.id === answer.lineId)?.name ?? '';
      const what = answer.count === 1 ? item : `${String(answer.count)} x ${item}`;
      pushToast(`${brand.name}: ${what}. ${formatCoinsFull(answer.paidMinor)} paid.`, 'success');
      setLine(`${what}. Eaten before it reached the tray.`);
      setCount(1);
      return;
    }
    setLine(answer.reason);
  }, [answer, mine, brand, pushToast]);

  if (slot === null || brand === undefined) return null;
  const menu = brand.menu ?? [];
  const open = isOpenAt(brand.hours, clock.minuteOfDay);
  const picked = menu.find((entry) => entry.id === chosen) ?? null;
  const total = picked === null ? 0 : picked.priceMinor * count;
  const afford = total > 0 && total <= balanceMinor;
  const busy = waiting !== null;

  const order = (): void => {
    if (picked === null) return;
    tap();
    setLine(null);
    const id = useCounterOrder
      .getState()
      .place({ brandId: brand.id, lineId: picked.id, count }, clock);
    if (id !== null) setMine(id);
  };

  return (
    <Sheet open title={brand.name} onClose={onClose} testId="order-panel" finish="light">
      <div
        className={styles.counter}
        style={{ '--brand': brand.palette.primary } as React.CSSProperties}
      >
        {/* The head row stays put while the menu scrolls under it (wave 90). */}
        <div className={orderStyles.head}>
          <div className={styles.keeper}>
            <MarkTile brand={brand} />
            <div className={styles.who}>
              <p className={styles.name}>{brand.tagline}</p>
              <p className={styles.said} data-testid="order-line">
                {line ??
                  (open
                    ? `Open until ${clockLabel(brand.hours.closes)}.`
                    : `Opens at ${clockLabel(brand.hours.opens)}.`)}
              </p>
            </div>
            <CoinChip amountMinor={balanceMinor} testId="order-purse" />
          </div>
          <div className={orderStyles.stripe} aria-hidden />
        </div>

        {open ? (
          <ul className={styles.stock} data-testid="order-menu">
            {menu.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  className={cx(styles.row, entry.id === chosen && styles.picked)}
                  onClick={() => {
                    tap();
                    setChosen((previous) => (previous === entry.id ? null : entry.id));
                    setCount(1);
                    setLine(null);
                  }}
                  data-testid={`menu-${entry.id}`}
                >
                  <span className={styles.what}>
                    <span className={styles.itemName}>{entry.name}</span>
                    <span className={styles.itemLine}>{entry.line}</span>
                  </span>
                  <span className={styles.price}>{formatCoinsFull(entry.priceMinor)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={cx(styles.hours, styles.shut)} data-testid="order-shut">
            Shutters down. Back at {clockLabel(brand.hours.opens)}.
          </p>
        )}

        {open && picked !== null ? (
          <div className={styles.order}>
            <div className={styles.stepper}>
              <button
                type="button"
                className={styles.step}
                aria-label="One fewer"
                disabled={count <= 1 || busy}
                onClick={() => {
                  tap();
                  setCount((n) => Math.max(1, n - 1));
                }}
              >
                <Minus size={18} strokeWidth={2.8} aria-hidden />
              </button>
              <span className={styles.count} data-testid="order-count">
                {count}
              </span>
              <button
                type="button"
                className={styles.step}
                aria-label="One more"
                disabled={count >= COUNTER_ORDER.maxCount || busy}
                onClick={() => {
                  tap();
                  setCount((n) => Math.min(COUNTER_ORDER.maxCount, n + 1));
                }}
              >
                <Plus size={18} strokeWidth={2.8} aria-hidden />
              </button>
            </div>
            <Button
              variant="gold"
              size="m"
              disabled={!afford || busy}
              loading={busy}
              loadingLabel="Sending the order"
              icon={<ReceiptText size={18} strokeWidth={2.6} aria-hidden />}
              onClick={order}
              testId="order-pay"
            >
              {afford ? `Pay ${formatCoinsFull(total)}` : 'Not enough coins'}
            </Button>
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}
