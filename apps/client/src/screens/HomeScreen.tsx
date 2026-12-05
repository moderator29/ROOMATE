import { Play, Shirt, Settings, Trophy } from 'lucide-react';
import { t } from '@roomate/content';
import {
  MenuRow,
  NightCity,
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
import { useStartRoute } from '../state/welcome.ts';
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
    title: t('home.row.play.title'),
    subtitle: t('home.row.play.subtitle'),
    tone: 'gold',
    icon: <Play size={26} strokeWidth={2.6} />,
  },
  {
    route: 'create',
    title: t('home.row.create.title'),
    subtitle: t('home.row.create.subtitle'),
    tone: 'violet',
    icon: <Shirt size={26} strokeWidth={2.6} />,
  },
  {
    route: 'settings',
    title: t('home.row.settings.title'),
    subtitle: t('home.row.settings.subtitle'),
    tone: 'jade',
    icon: <Settings size={26} strokeWidth={2.6} />,
  },
  {
    route: 'leaderboard',
    title: t('home.row.leaderboard.title'),
    subtitle: t('home.row.leaderboard.subtitle'),
    tone: 'coral',
    icon: <Trophy size={26} strokeWidth={2.6} />,
  },
];

/** The app board's right-hand phone: profile, four rows, bottom bar. */
export function HomeScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const startRoute = useStartRoute();
  const profile = useProfile();
  const name = profile.name === '' ? t('home.player.unnamed') : profile.name;

  return (
    <Screen
      testId="home-screen"
      header={
        <TopBar
          name={name}
          characterId={profile.characterId}
          level={profile.level}
          xpFraction={(profile.xp % XP_PER_LEVEL) / XP_PER_LEVEL}
          coinsMinor={profile.coinsMinor}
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
        <NightCity variant="strip" />
        <div className={styles.bannerText}>
          <span className={styles.bannerLine}>{t('home.banner.line')}</span>
          <span className={styles.bannerSub}>{t('home.banner.sub')}</span>
        </div>
        <span className={styles.bannerMark}>
          <Wordmark width={220} compact idle={false} />
        </span>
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
                go(row.route === 'play' ? startRoute : row.route);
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
