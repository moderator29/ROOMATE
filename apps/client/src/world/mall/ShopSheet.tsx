/**
 * A shop's sheet: the brand, its menu or shelves with honest prices, and a
 * Buy on each line. In a live flat the purchase is the room's: it goes up as
 * a till intent (`useCounterOrder`, names and a count, never a price) and the
 * server's `orderAtCounter` debits the room's wallet; the sheet says so only
 * when the room answers. Solo it goes through the one wallet (`buyInUnit`),
 * which fills the bag too. Nothing is announced until the purchase returns
 * `ok`; a refusal is shown in its own words and no money moves. Built on the design system's sheet, button
 * and coin chip, so it follows Lane 5 and Lane 25 as they land.
 */

import { useEffect, useState } from 'react';
import { MALL_COPY, formatCoins, type Brand } from '@roomate/content';
import { buyInUnit, unitLines, type Holdings, type WalletClock } from '@roomate/sim';
import { useCounterOrder } from '../../state/counterOrder.ts';
import { Button, CoinChip, Sheet } from '../../ui/index.ts';
import styles from './shopSheet.module.css';

interface ShopSheetProps {
  readonly brand: Brand | null;
  readonly holdings: Holdings;
  readonly at: WalletClock;
  readonly onHoldings: (next: Holdings) => void;
  readonly onClose: () => void;
}

export function ShopSheet({
  brand,
  holdings,
  at,
  onHoldings,
  onClose,
}: ShopSheetProps): React.JSX.Element {
  const [note, setNote] = useState<string | null>(null);
  const lines = brand === null ? [] : unitLines(brand);
  const menu = lines.filter((line) => line.kind === 'menu');
  const shelf = lines.filter((line) => line.kind === 'shelf');
  const live = useCounterOrder((s) => s.sender !== null);
  const waiting = useCounterOrder((s) => s.waiting);
  const answer = useCounterOrder((s) => s.answer);
  useEffect(() => {
    if (answer === null || brand === null || answer.brandId !== brand.id) return;
    setNote(answer.ok ? `${MALL_COPY.bought} ${formatCoins(answer.paidMinor)}.` : answer.reason);
    useCounterOrder.getState().clear();
  }, [answer, brand]);
  const buy = (lineId: string): void => {
    if (brand === null) return;
    if (live) {
      useCounterOrder.getState().place({ brandId: brand.id, lineId, count: 1 }, at);
      return;
    }
    const result = buyInUnit(holdings, brand, lineId, at);
    if (!result.ok) {
      setNote(result.reason);
      return;
    }
    onHoldings(result.holdings);
    setNote(`${MALL_COPY.bought} ${formatCoins(result.paidMinor)}.`);
  };
  const section = (title: string, entries: typeof lines): React.JSX.Element | null =>
    entries.length === 0 ? null : (
      <section className={styles.section}>
        <h3 className={styles.heading}>{title}</h3>
        <ul className={styles.list}>
          {entries.map((line) => (
            <li key={line.id} className={styles.row}>
              <div className={styles.what}>
                <span className={styles.name}>{line.name}</span>
                <span className={styles.line}>{line.line}</span>
              </div>
              <span className={styles.price}>{formatCoins(line.priceMinor)}</span>
              <Button
                size="s"
                variant="secondary"
                onClick={() => buy(line.id)}
                feedback="confirm"
                disabled={waiting !== null}
                testId={`shop-buy-${line.id}`}
              >
                {MALL_COPY.buy}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <Sheet
      open={brand !== null}
      title={brand?.name ?? ''}
      onClose={() => {
        setNote(null);
        onClose();
      }}
      testId="mall-shop-sheet"
    >
      {brand === null ? null : (
        <div className={styles.body}>
          <p className={styles.tagline}>{brand.tagline}</p>
          <CoinChip amountMinor={holdings.wallet.balanceMinor} label={MALL_COPY.purse} />
          {note === null ? null : (
            <p className={styles.note} role="status">
              {note}
            </p>
          )}
          {section(MALL_COPY.menu, menu)}
          {section(MALL_COPY.shelves, shelf)}
          {lines.length === 0 ? <p className={styles.tagline}>{MALL_COPY.nothing}</p> : null}
        </div>
      )}
    </Sheet>
  );
}
