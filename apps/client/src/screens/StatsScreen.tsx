import { DAY_CHORE_TARGET, formatCoinsFull, t } from '@roomate/content';
import { Brush, CalendarCheck, Coins, HandCoins } from 'lucide-react';
import type { ReactNode } from 'react';
import { Panel, Screen, TabBar, useCountUp, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile, type PlayerStats } from '../state/profile.ts';
import { useDayRecap, type DaySummary } from '../state/dayRecap.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './StatsScreen.module.css';

interface Tile {
  readonly id: string;
  readonly name: string;
  readonly icon: ReactNode;
  /** Every figure comes from something the game already counted. */
  readonly value: (stats: PlayerStats, history: readonly DaySummary[]) => number;
}

/*
 * Four tiles, and every one of them can move.
 *
 * "Snacks stolen" used to sit here on a fresh profile reading zero, and it
 * was the only number on the screen that nothing in the game increments —
 * a counter a player could stare at forever. The week's takings replace it:
 * the recap already records what each day paid.
 */
const TILES: readonly Tile[] = [
  {
    id: 'days',
    name: t('stats.daysSurvived'),
    icon: <CalendarCheck size={22} strokeWidth={2.4} />,
    value: (stats) => stats.daysSurvived,
  },
  {
    id: 'chores',
    name: t('stats.choresDone'),
    icon: <Brush size={22} strokeWidth={2.4} />,
    value: (stats) => stats.choresDone,
  },
  {
    id: 'rent',
    name: t('stats.rentPaid'),
    icon: <HandCoins size={22} strokeWidth={2.4} />,
    value: (stats) => stats.rentPaid,
  },
  {
    id: 'earned',
    name: t('stats.earned'),
    icon: <Coins size={22} strokeWidth={2.4} />,
    value: (_stats, history) =>
      Math.round(history.reduce((sum, day) => sum + day.purseEarned, 0) / 100),
  },
];

function StatTile({
  tile,
  value,
  index,
}: {
  readonly tile: Tile;
  readonly value: number;
  readonly index: number;
}): React.JSX.Element {
  const shown = useCountUp(value);
  return (
    <div className={styles.tile} style={vars({ '--i': String(index) })}>
      <span className={styles.icon} aria-hidden="true">
        {tile.icon}
      </span>
      <span className={styles.value}>{shown}</span>
      <span className={styles.name}>{tile.name}</span>
    </div>
  );
}

/** Your own numbers. Zeros are honest: nothing has happened yet. */
export function StatsScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const stats = useProfile((s) => s.stats);
  const history = useDayRecap((s) => s.history);
  const best = history.reduce<number>((top, day) => Math.max(top, day.score), 0);

  return (
    <Screen
      testId="stats-screen"
      header={
        <SubHeader
          title={t('stats.title')}
          onBack={() => {
            back('home');
          }}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="stats"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <div className={styles.grid}>
        {TILES.map((tile, index) => (
          <StatTile key={tile.id} tile={tile} value={tile.value(stats, history)} index={index} />
        ))}
      </div>
      {history.length === 0 ? null : (
        <Panel title={t('stats.week.heading')}>
          <ol className={styles.days}>
            {[...history].reverse().map((day) => (
              <li key={day.day} className={styles.day} data-testid={`stats-day-${String(day.day)}`}>
                <span className={styles.dayGrade}>{day.grade}</span>
                <span className={styles.dayLabel}>
                  {t('events.day')} {day.day}
                </span>
                <span className={styles.dayNote}>
                  {day.choresDone} / {DAY_CHORE_TARGET} ·{' '}
                  <img
                    className={styles.coin}
                    src="/brand/coin.svg"
                    alt=""
                    width={14}
                    height={14}
                  />
                  {formatCoinsFull(day.balanceEnd)}
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.note}>
            {t('stats.week.best')} {best}
          </p>
        </Panel>
      )}

      <Panel title={t('stats.note.heading')}>
        <p className={styles.note}>{t('stats.note.body')}</p>
      </Panel>
    </Screen>
  );
}
