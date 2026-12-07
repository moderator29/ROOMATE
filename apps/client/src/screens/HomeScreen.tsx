import {
  Backpack,
  CalendarDays,
  Car,
  Coins,
  Hammer,
  HeartPulse,
  Map,
  Play,
  Shirt,
  Settings,
  Trophy,
} from 'lucide-react';
import { t, tl, tt, tw } from '@roomate/content';
import {
  Chip,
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
import { levelBar } from '@roomate/sim';
import { useProfile } from '../state/profile.ts';
import { isRoute, useRouter, type Route } from '../state/router.ts';
import { useStartRoute } from '../state/welcome.ts';
import { LastNight } from './parts/LastNight.tsx';
import styles from './HomeScreen.module.css';

interface HomeRow {
  readonly route: Route;
  readonly title: string;
  readonly subtitle: string;
  readonly tone: MenuRowTone;
  readonly icon: React.JSX.Element;
  /**
   * What sits on the right of the row. `self` is the player's own raccoon,
   * `freeloader` another one from the flat, and a glyph is the oversized
   * gear or cup the app board draws there. Four copies of one head read as
   * a placeholder repeated, which is what the board does not do.
   */
  readonly art: 'self' | 'freeloader' | React.JSX.Element;
}

const ROWS: readonly HomeRow[] = [
  {
    route: 'play',
    title: t('home.row.play.title'),
    subtitle: t('home.row.play.subtitle'),
    tone: 'gold',
    icon: <Play size={26} strokeWidth={2.6} />,
    art: 'self',
  },
  {
    route: 'create',
    title: t('home.row.create.title'),
    subtitle: t('home.row.create.subtitle'),
    tone: 'violet',
    icon: <Shirt size={26} strokeWidth={2.6} />,
    art: 'freeloader',
  },
  {
    route: 'settings',
    title: t('home.row.settings.title'),
    subtitle: t('home.row.settings.subtitle'),
    tone: 'jade',
    icon: <Settings size={26} strokeWidth={2.6} />,
    art: <Settings size={46} strokeWidth={2.2} />,
  },
  {
    route: 'leaderboard',
    title: t('home.row.leaderboard.title'),
    subtitle: t('home.row.leaderboard.subtitle'),
    tone: 'coral',
    icon: <Trophy size={26} strokeWidth={2.6} />,
    art: <Trophy size={46} strokeWidth={2.2} />,
  },
];

/**
 * The three screens that are not on the board's four rows and not in the
 * bottom bar either. Without this strip they are only reachable from inside
 * the flat, which leaves three finished screens behind a door.
 */
const QUICK_LINKS: readonly {
  readonly route: Route;
  readonly label: string;
  readonly icon: React.JSX.Element;
}[] = [
  {
    route: 'work',
    label: tw('work.door'),
    icon: <Hammer size={16} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'life',
    label: tl('life.door'),
    icon: <HeartPulse size={16} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'jar',
    label: t('jar.title'),
    icon: <Coins size={16} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'inventory',
    label: t('tab.inventory'),
    icon: <Backpack size={16} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'events',
    label: t('tab.events'),
    icon: <CalendarDays size={16} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'map',
    label: t('destinations.title'),
    icon: <Map size={16} strokeWidth={2.6} aria-hidden />,
  },
  {
    route: 'kerb',
    label: tt('kerb.title'),
    icon: <Car size={16} strokeWidth={2.6} aria-hidden />,
  },
];

/** The app board's right-hand phone: profile, four rows, bottom bar. */
export function HomeScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const startRoute = useStartRoute();
  const profile = useProfile();
  const name = profile.name === '' ? t('home.player.unnamed') : profile.name;
  const bar = levelBar(profile.xp);

  return (
    <Screen
      testId="home-screen"
      fill
      header={
        <TopBar
          name={name}
          characterId={profile.characterId}
          level={bar.level}
          xpFraction={bar.fraction}
          coinsMinor={profile.coinsMinor}
          onAvatar={() => {
            // The Den is the profile screen: who this raccoon is, and
            // everything they can change. See docs/world/NAMING.md.
            go('den');
          }}
          onAddCoins={() => {
            go('shop');
          }}
        />
      }
      nav={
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
        <NightCity />
        <span className={styles.bannerScrim} aria-hidden="true" />
        <div className={styles.bannerText}>
          <span className={styles.bannerLine}>{t('home.banner.line')}</span>
          <span className={styles.bannerSub}>{t('home.banner.sub')}</span>
        </div>
        <span className={styles.bannerMark}>
          <Wordmark width={220} compact idle={false} />
        </span>
      </div>

      <div className={styles.lastNight}>
        <LastNight
          onOpen={() => {
            go('stats');
          }}
        />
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
                row.art === 'self' ? (
                  <RaccoonMark characterId={profile.characterId} size={48} />
                ) : row.art === 'freeloader' ? (
                  <RaccoonMark characterId="freeloader" size={48} />
                ) : (
                  <span className={styles.glyph}>{row.art}</span>
                )
              }
              testId={`menu-${row.route}`}
            />
          </div>
        ))}
      </div>

      <div className={styles.quick} role="group" aria-label={t('tab.more')}>
        {QUICK_LINKS.map((link) => (
          <Chip
            key={link.route}
            icon={link.icon}
            onClick={() => {
              go(link.route);
            }}
            testId={`quick-${link.route}`}
          >
            {link.label}
          </Chip>
        ))}
      </div>
    </Screen>
  );
}
