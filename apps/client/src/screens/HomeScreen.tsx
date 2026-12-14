import { Play, Shirt, Settings, Trophy } from '../ui/icons/index.ts';
import { t } from '@roomate/content';
import {
  HotKey,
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
import { QUICK_LINKS } from './navigation.tsx';
import { isRoute, useRouter, type Route } from '../state/router.ts';
import { useStartRoute } from '../state/welcome.ts';
import { LastNight } from './parts/LastNight.tsx';
import styles from './HomeScreen.module.css';

interface HomeRow {
  readonly route: Route;
  readonly title: string;
  readonly subtitle: string;
  readonly tone: MenuRowTone;
  /** The one row the player came to press. Exactly one row carries it. */
  readonly hero?: boolean;
  readonly icon: React.JSX.Element;
  /**
   * What sits on the right of the row. `self` is the player's own raccoon,
   * `freeloader` another one from the flat, and a glyph is the oversized
   * gear or cup the app board draws there. Four copies of one head read as
   * a placeholder repeated, which is what the board does not do.
   */
  readonly art: 'self' | 'freeloader' | React.JSX.Element;
}

/*
 * Ranked, not coloured.
 *
 * These four rows used to be gold, violet, jade and coral — four equal
 * weights in four different colours, which is the look `CLAUDE.md` §6 calls
 * a generic web app: when everything is emphasised, nothing is, and a
 * player's eye has to read all four to find the one that starts the game.
 *
 * The founder's menu board of 10 December does the opposite and
 * `docs/refs/identity/README.md` names what we take from it: "card weights,
 * gold for the one important action". So there is one gold row, taller than
 * the rest, and everything under it is the same purple. The colours that
 * went are not lost — `MenuRow` still carries all four tones and the kit
 * gallery still shows them.
 */
const ROWS: readonly HomeRow[] = [
  {
    route: 'play',
    title: t('home.row.play.title'),
    subtitle: t('home.row.play.subtitle'),
    tone: 'gold',
    hero: true,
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
    tone: 'violet',
    icon: <Settings size={26} strokeWidth={2.6} />,
    art: <Settings size={46} strokeWidth={2.2} />,
  },
  {
    route: 'leaderboard',
    title: t('home.row.leaderboard.title'),
    subtitle: t('home.row.leaderboard.subtitle'),
    tone: 'violet',
    icon: <Trophy size={26} strokeWidth={2.6} />,
    art: <Trophy size={46} strokeWidth={2.2} />,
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
      {/*
        One panel, and everything in it is inside it. The flat's evening view
        is the panel's own backdrop rather than a sibling card the rows were
        laid over, which is how they came to run through its border on a
        phone held sideways (the founder's photo of 9 December).
      */}
      <div className={styles.board} data-panel>
        <div className={styles.backdrop} aria-hidden="true">
          <NightCity />
          <span className={styles.scrim} />
        </div>

        <div className={styles.head}>
          <div className={styles.bannerText}>
            <span className={styles.bannerLine}>{t('home.banner.line')}</span>
            <span className={styles.bannerSub}>{t('home.banner.sub')}</span>
          </div>
          <span className={styles.bannerMark}>
            <span className={styles.markArt}>
              <Wordmark width={200} compact idle={false} />
            </span>
            <span className={styles.slogan}>{t('home.slogan')}</span>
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
                hero={row.hero ?? false}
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

        {/* The hotbar: every other door, one square key each, all in sight. */}
        <div className={styles.quick} role="group" aria-label={t('tab.more')}>
          {QUICK_LINKS.map((link) => (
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
