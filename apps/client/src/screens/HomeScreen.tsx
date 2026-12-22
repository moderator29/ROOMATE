import { ChevronRight, Play, Settings, Shirt, Trophy } from '../ui/icons/index.ts';
import { formatNumber, t } from '@roomate/content';
import {
  HotKey,
  NightCity,
  RaccoonMark,
  Screen,
  TabBar,
  TopBar,
  Wordmark,
  useMediaQuery,
  vars,
} from '../ui/index.ts';
import { RAIL_QUERY } from '../shell/rail.ts';
import { SHELL_TABS } from './navigation.tsx';
import { levelBar } from '@roomate/sim';
import { useProfile } from '../state/profile.ts';
import { QUICK_LINKS, RAIL_DOORS } from './navigation.tsx';
import { isRoute, useRouter, type Route } from '../state/router.ts';
import { useStartRoute } from '../state/welcome.ts';
import { LastNight } from './parts/LastNight.tsx';
import { Press } from '../shell/Press.tsx';
import styles from './HomeScreen.module.css';
import { useBalance } from '../state/onePurse.ts';

interface HomeRow {
  readonly route: Route;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: React.JSX.Element;
}

/*
 * Ranked, not coloured (design system §1, the neutral base of 14 December
 * 19:00). Play is the hero: the flat itself, with the one light key in it.
 * Everything else is the same quiet row, so nothing competes with it.
 */
/** A player with no raccoon yet makes one; a player with one changes it. */
const CREATE_ROW: HomeRow = {
  route: 'create',
  title: t('home.row.create.title'),
  subtitle: t('home.row.create.subtitle'),
  icon: <Shirt size={18} aria-hidden="true" />,
};

const LOOK_ROW: HomeRow = {
  route: 'wardrobe',
  title: t('home.row.look.title'),
  subtitle: t('home.row.look.subtitle'),
  icon: <Shirt size={18} aria-hidden="true" />,
};

const OTHER_ROWS: readonly HomeRow[] = [
  {
    route: 'settings',
    title: t('home.row.settings.title'),
    subtitle: t('home.row.settings.subtitle'),
    icon: <Settings size={18} aria-hidden="true" />,
  },
  {
    route: 'leaderboard',
    title: t('home.row.leaderboard.title'),
    subtitle: t('home.row.leaderboard.subtitle'),
    icon: <Trophy size={18} aria-hidden="true" />,
  },
];

/**
 * Home, the main menu (FRONTEND-INVENTORY 1.7): who you are along the top,
 * the doors down the side rail, the flat as the one big thing to press, the
 * three other choices as quiet rows beside it, and every other door in the
 * hotbar along the foot. One view on a phone held sideways; nothing scrolls.
 */
export function HomeScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const startRoute = useStartRoute();
  const profile = useProfile();
  const name = profile.name === '' ? t('home.player.unnamed') : profile.name;
  const bar = levelBar(profile.xp);
  /*
   * The rail only from 1180 px (ScreenSheet's rule, critique A-5). Below
   * that its doors join the hotbar, so nothing is lost and a phone's width
   * goes to the flat instead of a column of tabs.
   */
  const railed = useMediaQuery(RAIL_QUERY);
  const balance = useBalance();
  const rows = [profile.created ? LOOK_ROW : CREATE_ROW, ...OTHER_ROWS];
  const doors = railed ? QUICK_LINKS : [...RAIL_DOORS, ...QUICK_LINKS];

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
          xpLabel={t('home.xp', { into: formatNumber(bar.into), span: formatNumber(bar.span) })}
          coinsMinor={balance}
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
        railed ? (
          <TabBar
            items={SHELL_TABS}
            activeId="home"
            onSelect={(id) => {
              if (isRoute(id)) go(id);
            }}
          />
        ) : undefined
      }
    >
      <div className={styles.board}>
        {/*
          The hero: the flat itself, seen at evening, with the player's
          raccoon in it and the one light key. The whole card is the press,
          so a thumb anywhere on the flat starts the game.
        */}
        <Press
          className={styles.hero}
          onClick={() => {
            go(startRoute);
          }}
          testId="menu-play"
        >
          <span className={styles.heroBackdrop} aria-hidden="true">
            <NightCity />
            <span className={styles.heroScrim} />
          </span>
          <span className={styles.heroText}>
            <span className={styles.heroLine}>{t('home.banner.line')}</span>
            <span className={styles.heroSub}>{t('home.banner.sub')}</span>
          </span>
          <span className={styles.heroArt} aria-hidden="true">
            <RaccoonMark characterId={profile.characterId} size={132} />
          </span>
          <span className={styles.heroKey}>
            <Play size={18} aria-hidden="true" />
            {t('home.row.play.title')}
          </span>
          <span className={styles.heroMark}>
            <span className={styles.markArt}>
              <Wordmark width={150} compact idle={false} />
            </span>
            <span className={styles.slogan}>{t('home.slogan')}</span>
          </span>
        </Press>

        <div className={styles.side}>
          <div className={styles.lastNight}>
            <LastNight
              onOpen={() => {
                go('stats');
              }}
            />
          </div>
          {rows.map((row, index) => (
            <div
              key={row.route}
              className={styles.rowSlot}
              style={vars({ '--i': String(index + 1) })}
            >
              <Press
                className={styles.row}
                onClick={() => {
                  go(row.route);
                }}
                testId={`menu-${row.route}`}
              >
                <span className={styles.rowIcon}>{row.icon}</span>
                <span className={styles.rowText}>
                  <span className={styles.rowTitle}>{row.title}</span>
                  <span className={styles.rowSub}>{row.subtitle}</span>
                </span>
                <ChevronRight className={styles.rowChevron} size={18} aria-hidden="true" />
              </Press>
            </div>
          ))}
        </div>

        {/* The hotbar: every other door, one square key each, all in sight. */}
        <div className={styles.quick} role="group" aria-label={t('tab.more')}>
          {doors.map((link) => (
            <HotKey
              key={link.route}
              icon={link.icon}
              label={link.label}
              onClick={() => {
                go(link.route);
              }}
              testId={`quick-${link.route}`}
            />
          ))}
        </div>
      </div>
    </Screen>
  );
}
