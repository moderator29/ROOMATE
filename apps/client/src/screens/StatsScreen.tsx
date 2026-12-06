import { DAY_CHORE_TARGET, formatCoinsFull, t } from '@roomate/content';
import { Brush, CalendarCheck, Cookie, HandCoins } from 'lucide-react';
import type { ReactNode } from 'react';
import { Panel, Screen, TabBar, useCountUp, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile, type PlayerStats } from '../state/profile.ts';
import { useDayRecap } from '../state/dayRecap.ts';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './StatsScreen.module.css';

interface Tile {
  readonly key: keyof PlayerStats;
  readonly name: string;
  readonly icon: ReactNode;
}

const TILES: readonly Tile[] = [
  {
    key: 'daysSurvived',
    name: t('stats.daysSurvived'),
    icon: <CalendarCheck size={22} strokeWidth={2.4} />,
  },
  { key: 'choresDone', name: t('stats.choresDone'), icon: <Brush size={22} strokeWidth={2.4} /> },
  { key: 'rentPaid', name: t('stats.rentPaid'), icon: <HandCoins size={22} strokeWidth={2.4} /> },
  {
    key: 'snacksStolen',
    name: t('stats.snacksStolen'),
    icon: <Cookie size={22} strokeWidth={2.4} />,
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
      centred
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
          <StatTile key={tile.key} tile={tile} value={stats[tile.key]} index={index} />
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
