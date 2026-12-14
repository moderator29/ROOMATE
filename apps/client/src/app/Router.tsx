import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ToastHost, cx } from '../ui/index.ts';
import { SaveNotice } from '../screens/parts/SaveNotice.tsx';
import {
  BootScreen,
  CharacterTestScreen,
  CreateCharacterScreen,
  EventsScreen,
  FriendsScreen,
  HomeScreen,
  InventoryScreen,
  PlaceScreen,
  WardrobeScreen,
  LeaderboardScreen,
  ProfileScreen,
  JarScreen,
  SendScreen,
  AskScreen,
  TrailScreen,
  StashScreen,
  PapersScreen,
  SettingsScreen,
  ShopScreen,
  StatsScreen,
  TitleScreen,
  WelcomeScreen,
} from '../screens/index.ts';
import { DenScreen, LightsOut, MilepostsScreen } from '../screens/den/index.ts';
import { CityMap } from '../map/ui/CityMap.tsx';
import { WorkScreen } from '../screens/work/index.ts';
import { ForecourtScreen } from '../screens/yard/index.ts';
import { LifeScreen, useLifeInStep } from '../screens/life/index.ts';
import { LarderScreen } from '../screens/larder/index.ts';
import { HelpScreen } from '../screens/help/HelpScreen.tsx';
import { rememberLastAction } from '../support/context.ts';
import { listenForWorldNotices } from '../audio/worldNotices.ts';
import { CastScreen, SpinScreen } from '../screens/spin/index.ts';
import { SceneLoading } from './SceneLoading.tsx';
import { lockLandscape } from './orientationLock.ts';
import { RotateCard } from '../overlay/RotateCard.tsx';
import { useMusicBed } from '../audio/useMusicBed.ts';
import { useSoundscape } from '../audio/useSoundscape.ts';
import { useProfile } from '../state/profile.ts';
import { useSettingsEffects } from '../state/settings.ts';
import { useStartRoute } from '../state/welcome.ts';
import { initialRouteFromHash, startRouteSync, useRouter, type Route } from '../state/router.ts';
import { useEscapeBack } from '../state/useEscapeBack.ts';
import styles from './Router.module.css';
import '../shell/motion.css';
import '../shell/material.css';
/*
 * Imported for its side effect: the global rules behind the text-size and
 * high-contrast settings. It exports no class names.
 */

/**
 * The flat pulls in the whole game, so it only loads once a player asks for
 * it. It must also never be reached through `screens/index.ts`: a static
 * re-export there put the game in the title screen's first download
 * (944 KB of script, `docs/perf/BUDGETS.md`).
 */
const FlatScreen = lazy(async () => {
  const module = await import('../screens/FlatScreen.tsx');
  return { default: module.FlatScreen };
});

/** The kerb draws the street's cars, so it loads the fleet only when a player goes to it. */
const KerbScreen = lazy(async () => {
  const module = await import('../screens/transit/KerbScreen.tsx');
  return { default: module.KerbScreen };
});

/** Maps a route to its screen. Every route has one; there is no fallback. */
function Page({ route }: { readonly route: Route }): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const characterId = useProfile((s) => s.characterId);
  const created = useProfile((s) => s.created);
  const startRoute = useStartRoute();

  const start = useCallback((): void => {
    go(startRoute);
  }, [go, startRoute]);

  switch (route) {
    case 'boot':
      return (
        <BootScreen
          onReady={() => {
            go('title');
          }}
        />
      );
    case 'title':
      return (
        <TitleScreen
          characterId={characterId}
          created={created}
          onPlay={start}
          onCreate={() => {
            go(created ? 'wardrobe' : 'create');
          }}
          onSettings={() => {
            go('settings');
          }}
          onLeaderboard={() => {
            go('leaderboard');
          }}
        />
      );
    case 'welcome':
      return <WelcomeScreen />;
    case 'home':
      return <HomeScreen />;
    case 'create':
      return <CreateCharacterScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'leaderboard':
      return <LeaderboardScreen />;
    case 'friends':
      return <FriendsScreen />;
    case 'shop':
      return <ShopScreen />;
    case 'stats':
      return <StatsScreen />;
    case 'inventory':
      return <InventoryScreen />;
    case 'wardrobe':
      return <WardrobeScreen />;
    case 'place':
      return <PlaceScreen />;
    case 'map':
      return <CityMap />;
    case 'events':
      return <EventsScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'den':
      return <DenScreen />;
    case 'mileposts':
      return <MilepostsScreen />;
    case 'jar':
      return <JarScreen />;
    case 'send':
      return <SendScreen />;
    case 'ask':
      return <AskScreen />;
    case 'trail':
      return <TrailScreen />;
    case 'stash':
      return <StashScreen />;
    case 'larder':
      return <LarderScreen />;
    case 'papers':
      return <PapersScreen />;
    case 'work':
      return <WorkScreen />;
    case 'life':
      return <LifeScreen />;
    case 'forecourt':
      return <ForecourtScreen />;
    case 'kerb':
      return (
        <Suspense fallback={<SceneLoading />}>
          <KerbScreen />
        </Suspense>
      );
    case 'spin':
      return <SpinScreen />;
    case 'cast':
      return <CastScreen />;
    case 'raccoon':
      return <CharacterTestScreen />;
    case 'help':
      return <HelpScreen />;
    case 'play':
      return (
        <Suspense fallback={<SceneLoading />}>
          <FlatScreen
            characterId={characterId}
            onSettings={() => {
              go('settings');
            }}
            onLeave={() => {
              go('home');
            }}
          />
        </Suspense>
      );
  }
}

/**
 * How long a screen change takes, start to finish. Matches `--dur-slow` in
 * tokens.css, which the stylesheet uses for the same animation: the timer
 * only decides when the outgoing screen is thrown away.
 */
const TRANSITION_MS = 380;

/**
 * Screens too heavy to keep alive for the length of a transition. The flat
 * is a WebGL scene with the whole apartment in it; crossing it with another
 * screen would mean two contexts and a stutter exactly where the game is
 * meant to feel smooth. These cut instead, and the incoming screen fades.
 */
const HEAVY: ReadonlySet<Route> = new Set<Route>(['play']);

/**
 * The shell. Owns the route, the transition between screens, the toast host
 * and the one global setting that has to reach the document: reduced motion.
 *
 * A screen change is a crossing, not a swap: the screen being left slides
 * and fades out under the one arriving, the way a phone moves between
 * pages. Both are on screen for one step, so nothing pops. Reduced motion
 * and the heavy routes above skip the crossing entirely.
 */
export function Router(): React.JSX.Element {
  const route = useRouter((s) => s.route);
  const direction = useRouter((s) => s.direction);
  const reducedMotion = useProfile((s) => s.settings.reducedMotion);

  // The sound bus and the document element follow the player's settings.
  useSettingsEffects();
  /*
   * A Spell runs whether or not its screen is open. Mounted here rather
   * than on the Life screen: an illness that only advanced while a player
   * was looking at it would never start, because the only way to start one
   * is a sim day turning inside the flat.
   */
  useLifeInStep();
  /*
   * The city's sound: the zone the ear is in, its beds, the life over them
   * and every emitter, on one engine. On the shell so a crossing is a
   * cross-fade and a scene remount never restarts the city.
   */
  useSoundscape();
  /*
   * And the music: a bright bed over the menus, a calm one under play. On
   * the shell for the same reason as the street's, and because the bed has
   * to survive a screen change rather than restart on it.
   */
  useMusicBed();
  /*
   * And Escape, which is the back paddle for a keyboard. Mounted on the
   * shell so every screen has it and none of them has to ask.
   */
  useEscapeBack();
  const [leaving, setLeaving] = useState<Route | null>(null);
  const shown = useRef(route);
  const orientation = useProfile((s) => s.settings.orientation);

  /*
   * The one chance the web gives us to keep the phone sideways: a lock is
   * only legal in full screen and full screen is only legal on a gesture,
   * so it is asked for on the first tap of the session and never again.
   * Android in a tab is the only place it does anything — an installed
   * Android app gets it from the manifest, and no iPhone can be turned by
   * a web page at all. Failure is the normal case and is swallowed.
   */
  useEffect(() => {
    if (orientation !== 'landscape') return;
    const ask = (): void => {
      void lockLandscape();
    };
    window.addEventListener('pointerdown', ask, { once: true });
    return () => {
      window.removeEventListener('pointerdown', ask);
    };
  }, [orientation]);

  useEffect(() => startRouteSync(), []);
  useEffect(() => rememberLastAction(), []);
  useEffect(() => listenForWorldNotices(), []);

  useEffect(() => {
    // A deep link skips the boot screen: the player asked for a screen.
    const asked = initialRouteFromHash();
    if (asked !== null) useRouter.setState({ route: asked, direction: 'forward' });
  }, []);

  useEffect(() => {
    const previous = shown.current;
    shown.current = route;
    if (previous === route) return;
    if (reducedMotion || HEAVY.has(previous) || HEAVY.has(route)) return;
    setLeaving(previous);
    const timer = window.setTimeout(() => {
      setLeaving(null);
    }, TRANSITION_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [route, reducedMotion]);

  const back = direction === 'back';

  return (
    <div className={styles.host}>
      {leaving === null ? null : (
        <div
          key={`leaving-${leaving}`}
          className={cx(styles.page, styles.under, back ? styles.outBack : styles.outForward)}
          aria-hidden="true"
          inert
        >
          <Page route={leaving} />
        </div>
      )}
      <div key={route} className={cx(styles.page, back ? styles.inBack : styles.inForward)}>
        <Page route={route} />
      </div>
      {/* Over every screen: a phone held upright is asked to turn, unless
          its owner has said they would rather play that way. */}
      <RotateCard />
      <SaveNotice />
      {/* The card at the end of a sim day, over whatever screen is up. */}
      <LightsOut />
      <ToastHost />
    </div>
  );
}
