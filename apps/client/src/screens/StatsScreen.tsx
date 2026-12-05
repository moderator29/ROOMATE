import { Brush, CalendarCheck, Cookie, Receipt } from 'lucide-react';
import type { ReactNode } from 'react';
import { Panel, Screen, TabBar, useCountUp, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile, type PlayerStats } from '../state/profile.ts';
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
    name: 'Days survived',
    icon: <CalendarCheck size={22} strokeWidth={2.4} />,
  },
  { key: 'choresDone', name: 'Chores done', icon: <Brush size={22} strokeWidth={2.4} /> },
  { key: 'rentPaid', name: 'Rent paid', icon: <Receipt size={22} strokeWidth={2.4} /> },
  { key: 'snacksStolen', name: 'Snacks stolen', icon: <Cookie size={22} strokeWidth={2.4} /> },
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

  return (
    <Screen
      testId="stats-screen"
      header={
        <SubHeader
          title="Stats"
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
      <Panel title="How this fills up">
        <p className={styles.note}>
          Every day you finish in the flat, every chore you clear and every rent you cover lands
          here. So does every snack you take that was not yours.
        </p>
      </Panel>
    </Screen>
  );
}
