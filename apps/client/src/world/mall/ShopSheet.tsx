/**
 * A shop's sheet: the brand, its menu or shelves with honest prices, and a
 * Buy on each line. A purchase goes through the one wallet (`buyInUnit`),
 * which fills the bag too; nothing is announced until it returns `ok`, and a
 * refusal is shown in its own words with no money moved. A mall is a shared
 * place, and a shared place has no till of the room's (`net/tills.ts`), so
 * there is no other way to buy here. The mall's test page and a film set
 * show it; the game does not yet.
 */

import { useState } from 'react';
import { MALL_COPY, formatCoins, type Brand } from '@roomate/content';
import { buyInUnit, unitLines, type Holdings, type WalletClock } from '@roomate/sim';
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
  const buy = (lineId: string): void => {
    if (brand === null) return;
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
