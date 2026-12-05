import { Play, Shirt, Settings, Trophy } from 'lucide-react';
import {
  MenuRow,
  RaccoonMark,
  Screen,
  TabBar,
  TopBar,
  Wordmark,
  vars,
  type MenuRowTone,
} from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { useProfile, XP_PER_LEVEL } from '../state/profile.ts';
import { isRoute, useRouter, type Route } from '../state/router.ts';
import styles from './HomeScreen.module.css';

interface HomeRow {
  readonly route: Route;
  readonly title: string;
  readonly subtitle: string;
  readonly tone: MenuRowTone;
  readonly icon: React.JSX.Element;
}

const ROWS: readonly HomeRow[] = [
  {
    route: 'play',
    title: 'Play',
    subtitle: 'Jump into the chaos',
    tone: 'gold',
    icon: <Play size={26} strokeWidth={2.6} />,
  },
  {
    route: 'create',
    title: 'Create character',
    subtitle: 'Be who you want',
    tone: 'violet',
    icon: <Shirt size={26} strokeWidth={2.6} />,
  },
  {
    route: 'settings',
    title: 'Settings',
    subtitle: 'Adjust your game',
    tone: 'jade',
    icon: <Settings size={26} strokeWidth={2.6} />,
  },
  {
    route: 'leaderboard',
    title: 'Leaderboard',
    subtitle: "See who's the best",
    tone: 'coral',
    icon: <Trophy size={26} strokeWidth={2.6} />,
  },
];

/** The app board's right-hand phone: profile, four rows, bottom bar. */
export function HomeScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const profile = useProfile();
  const name = profile.name === '' ? 'New roommate' : profile.name;

  return (
    <Screen
      testId="home-screen"
      header={
        <TopBar
          name={name}
          characterId={profile.characterId}
          level={profile.level}
          xpFraction={(profile.xp % XP_PER_LEVEL) / XP_PER_LEVEL}
          coins={profile.coins}
          onAvatar={() => {
            go('profile');
          }}
          onAddCoins={() => {
            go('shop');
          }}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <div className={styles.banner}>
        <div className={styles.bannerText}>
          <span className={styles.bannerLine}>Flat 3B is still standing.</span>
          <span className={styles.bannerSub}>Four raccoons, one kitchen, rent on Friday.</span>
        </div>
        <Wordmark width={220} compact />
      </div>

      <div className={styles.rows}>
        {ROWS.map((row, index) => (
          <div key={row.route} style={vars({ '--i': String(index) })}>
            <MenuRow
              title={row.title}
              subtitle={row.subtitle}
              icon={row.icon}
              tone={row.tone}
              onClick={() => {
                go(row.route);
              }}
              art={
                row.route === 'leaderboard' ? (
                  <Trophy size={40} strokeWidth={2.2} />
                ) : (
                  <RaccoonMark
                    characterId={row.route === 'create' ? 'freeloader' : profile.characterId}
                    size={44}
                  />
                )
              }
              testId={`menu-${row.route}`}
            />
          </div>
        ))}
      </div>
    </Screen>
  );
}
