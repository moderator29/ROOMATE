/**
 * The Trail: every movement of the jar, by day.
 *
 * Three tabs, day groups with each day's own total, a totals strip and a
 * search. All four come out of `packages/sim/src/economy/history.ts`:
 * `filterLedger`, `groupByDay`, `totals` and `searchLedger`. The screen does
 * not sort, sum or reverse anything itself — `filterLedger` hands back the
 * ledger's own order, which is the order a balance is derived in, and
 * `newestFirst` is what a list a player scrolls wants.
 */

import { useMemo, useState } from 'react';
import { formatNumber, t, type CopyId } from '@roomate/content';
import {
  filterLedger,
  formatClock,
  groupByDay,
  isIncoming,
  newestFirst,
  searchLedger,
  totals,
  type HistoryFilter,
  type Txn,
  type TxnKind,
} from '@roomate/sim';
import { EmptyState, Field, SegmentedControl, Sheet, cx } from '../ui/index.ts';
import { LifeLayout } from './lifekit/LifeLayout.tsx';
import { LifeSection } from './lifekit/LifeSection.tsx';
import { ArrowDownLeft, ArrowDownUp, ArrowUpRight, Search } from './lifekit/icons.ts';
import { useJar, useJarInStep } from '../state/jar.ts';
import { useRouter } from '../state/router.ts';
import { ScreenSheet } from '../shell/ScreenSheet.tsx';
import { Coins } from './parts/Coins.tsx';
import styles from './TrailScreen.module.css';

/**
 * Which way a net figure went, as a prop for `Coins`.
 *
 * A net of nought went neither way, and a plus in front of it would be a
 * claim the day did not make. So it carries no sign at all.
 */
function way(netMinor: number): { readonly sign?: 'in' | 'out' } {
  if (netMinor === 0) return {};
  return { sign: netMinor < 0 ? 'out' : 'in' };
}

const TABS: readonly { readonly id: HistoryFilter; readonly label: string }[] = [
  { id: 'all', label: t('trail.tab.all') },
  { id: 'in', label: t('trail.tab.in') },
  { id: 'out', label: t('trail.tab.out') },
];

/** What each kind of movement is called on a line. */
const KIND_COPY: Readonly<Record<TxnKind, CopyId>> = {
  earn: 'trail.kind.earn',
  spend: 'trail.kind.spend',
  'transfer-out': 'trail.kind.transfer-out',
  'transfer-in': 'trail.kind.transfer-in',
  refund: 'trail.kind.refund',
  rent: 'trail.kind.rent',
  bill: 'trail.kind.bill',
  save: 'trail.kind.save',
  unsave: 'trail.kind.unsave',
};

function Line({
  txn,
  onOpen,
}: {
  readonly txn: Txn;
  readonly onOpen: () => void;
}): React.JSX.Element {
  const incoming = isIncoming(txn.kind);
  return (
    <li>
      <button
        type="button"
        className={styles.line}
        onClick={onOpen}
        data-testid={`trail-line-${String(txn.id)}`}
      >
        <span className={cx(styles.lineMark, incoming && styles.lineMarkIn)} aria-hidden="true">
          {incoming ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
        </span>
        <span className={styles.lineWhat}>
          <span className={styles.lineKind}>
            {t(KIND_COPY[txn.kind])}
            <span className={styles.lineTime}>
              {formatClock({ day: txn.day, minuteOfDay: txn.minuteOfDay })}
            </span>
          </span>
          <span className={styles.lineNote}>
            {txn.note.trim() === '' ? t('trail.line.nonote') : txn.note}
          </span>
        </span>
        <Coins exact amountMinor={txn.amountMinor} sign={incoming ? 'in' : 'out'} />
      </button>
    </li>
  );
}

export function TrailScreen(): React.JSX.Element {
  useJarInStep();
  const back = useRouter((s) => s.back);
  const wallet = useJar((s) => s.wallet);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Txn | null>(null);

  const searching = query.trim() !== '';
  const shown = useMemo(() => filterLedger(wallet.ledger, filter), [wallet.ledger, filter]);
  const found = useMemo(
    () => (searching ? newestFirst(searchLedger(shown, query)) : []),
    [searching, shown, query],
  );
  const days = useMemo(() => (searching ? [] : groupByDay(shown)), [searching, shown]);
  const sum = totals(shown);

  return (
    <ScreenSheet
      title={t('trail.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="trail-screen"
    >
      <LifeLayout
        summary={
          <>
            <SegmentedControl
              label={t('trail.tabs')}
              options={TABS}
              value={filter}
              onChange={setFilter}
              block
              testId="trail-tabs"
            />
            <dl className={styles.totals} data-testid="trail-totals">
              <div className={styles.total}>
                <dt>{t('trail.totals.in')}</dt>
                <dd>
                  <Coins exact amountMinor={sum.inMinor} size="small" />
                </dd>
              </div>
              <div className={styles.total}>
                <dt>{t('trail.totals.out')}</dt>
                <dd>
                  <Coins exact amountMinor={sum.outMinor} size="small" />
                </dd>
              </div>
              <div className={cx(styles.total, sum.netMinor < 0 && styles.negative)}>
                <dt>{t('trail.totals.net')}</dt>
                <dd>
                  <Coins
                    exact
                    amountMinor={Math.abs(sum.netMinor)}
                    size="small"
                    {...way(sum.netMinor)}
                  />
                </dd>
              </div>
            </dl>
            <Field
              label={t('trail.search.label')}
              value={query}
              onChange={setQuery}
              placeholder={t('trail.search.placeholder')}
              maxLength={24}
              testId="trail-search"
            />
          </>
        }
        testId="trail-head"
      >
        {searching ? (
          found.length === 0 ? (
            <EmptyState
              icon={<Search size={40} strokeWidth={2} />}
              title={t('trail.search.none.title')}
              line={t('trail.search.none.line')}
              testId="trail-search-empty"
            />
          ) : (
            <LifeSection
              title={t('trail.search.label')}
              count={found.length}
              testId="trail-results"
            >
              <ul className={styles.lines}>
                {found.map((txn) => (
                  <Line
                    key={txn.id}
                    txn={txn}
                    onOpen={() => {
                      setOpen(txn);
                    }}
                  />
                ))}
              </ul>
            </LifeSection>
          )
        ) : days.length === 0 ? (
          <EmptyState
            icon={<ArrowDownUp size={40} strokeWidth={2} />}
            title={t('trail.none.title')}
            line={t('trail.none.line')}
            testId="trail-empty"
          />
        ) : (
          days.map((group) => (
            <LifeSection
              key={group.day}
              title={t('trail.day', { day: formatNumber(group.day) })}
              action={
                <Coins
                  exact
                  amountMinor={Math.abs(group.totals.netMinor)}
                  size="small"
                  {...way(group.totals.netMinor)}
                />
              }
              testId={`trail-day-${String(group.day)}`}
            >
              <ul className={styles.lines}>
                {group.entries.map((txn) => (
                  <Line
                    key={txn.id}
                    txn={txn}
                    onOpen={() => {
                      setOpen(txn);
                    }}
                  />
                ))}
              </ul>
            </LifeSection>
          ))
        )}
      </LifeLayout>

      <Sheet
        open={open !== null}
        title={t('trail.line.title')}
        onClose={() => {
          setOpen(null);
        }}
        testId="trail-sheet"
      >
        {open === null ? null : (
          <div className={styles.detail}>
            <span className={styles.detailKind}>{t(KIND_COPY[open.kind])}</span>
            <Coins
              amountMinor={open.amountMinor}
              size="hero"
              exact
              sign={isIncoming(open.kind) ? 'in' : 'out'}
            />
            <p className={styles.detailNote}>
              {open.note.trim() === '' ? t('trail.line.nonote') : open.note}
            </p>
            {open.counterparty === '' ? null : (
              <p className={styles.detailMeta}>
                {t('trail.line.with', { name: open.counterparty })}
              </p>
            )}
            <p className={styles.detailMeta}>
              {t('trail.line.when', {
                day: formatNumber(open.day),
                time: formatClock({ day: open.day, minuteOfDay: open.minuteOfDay }),
              })}
            </p>
            <p className={styles.detailMeta}>
              {t('trail.line.after')} <Coins exact amountMinor={open.balanceAfter} size="small" />
            </p>
          </div>
        )}
      </Sheet>
    </ScreenSheet>
  );
}
