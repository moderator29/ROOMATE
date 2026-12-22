import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { STAND_IN_MODEL, getCharacter } from '@roomate/content';
import { ToastHost, cx } from '../ui/index.ts';
import { SaveNotice } from '../screens/parts/SaveNotice.tsx';
import { BootScreen } from '../screens/BootScreen.tsx';
import { LightsOut } from '../screens/den/LightsOut.tsx';
import { useLifeInStep } from '../screens/life/lifeStore.ts';
import { rememberLastAction } from '../support/context.ts';
import { listenForWorldNotices } from '../audio/worldNotices.ts';
import { Leaving } from '../ui/leaving.ts';
import { SceneLoading } from './SceneLoading.tsx';
import { GameReveal } from './GameReveal.tsx';
import { motionMs } from '../ui/motion.ts';
import { useMusicBed } from '../audio/useMusicBed.ts';
import { useSoundscape } from '../audio/useSoundscape.ts';
import { useStoryCue } from '../audio/useStoryCue.ts';
import { useProfile } from '../state/profile.ts';
import { useSettingsEffects } from '../state/settings.ts';
import { useStartRoute } from '../state/welcome.ts';
import { FrontDoor } from '../welcome/FrontDoor.tsx';
import { initialRouteFromHash, startRouteSync, useRouter, type Route } from '../state/router.ts';
import { useEscapeBack } from '../state/useEscapeBack.ts';
import type * as FlatModule from '../screens/FlatScreen.tsx';
import type * as MenusModule from '../screens/menus.ts';
import { usePlayerIn } from '../perf/playerFirst.ts';
import { preloadModel } from '../perf/preloadModel.ts';
import { loadChunk, whenIdle } from '../platform/loadChunk.ts';
import styles from './Router.module.css';
import '../shell/motion.css';
import '../shell/material.css';
/*
 * Imported for its side effect: the global rules behind the text-size and
 * high-contrast settings. It exports no class names.
 */

/**
 * The flat pulls in the whole game, so it only loads once a player asks for
 * it. It must also never be reached through a static import: that put the
 * game in the title screen's first download (944 KB of script,
 * `docs/perf/BUDGETS.md`).
 */
const loadFlat = (): Promise<typeof FlatModule> =>
  loadChunk(() => import('../screens/FlatScreen.tsx'));

const FlatScreen = lazy(async () => {
  /* His model beside the code, not after it: it is the one the player waits for. */
  preloadModel(getCharacter(useProfile.getState().characterId)?.model ?? STAND_IN_MODEL);
  return { default: (await loadFlat()).FlatScreen };
});

/** The kerb draws the street's cars, so it loads the fleet only when a player goes to it. */
const KerbScreen = lazy(async () => {
  const module = await loadChunk(() => import('../screens/transit/KerbScreen.tsx'));
  return { default: module.KerbScreen };
});

/** The menus, one chunk for all of them (`screens/menus.ts` says why). */
type Menus = typeof MenusModule;
const loadMenus = (): Promise<Menus> => loadChunk(() => import('../screens/menus.ts'));

/** Every menu is a page of its own here: what a screen can be handed, it does without. */
function menu(name: keyof Menus): React.LazyExoticComponent<React.ComponentType> {
  return lazy(async () => ({ default: (await loadMenus())[name] as React.ComponentType }));
}

const AskScreen = menu('AskScreen');
const CastScreen = menu('CastScreen');
const CharacterTestScreen = menu('CharacterTestScreen');
const CityMap = menu('CityMap');
const ChooseRaccoonScreen = menu('ChooseRaccoonScreen');
const CreateCharacterScreen = menu('CreateCharacterScreen');
const DenScreen = menu('DenScreen');
const EventsScreen = menu('EventsScreen');
const ForecourtScreen = menu('ForecourtScreen');
const FriendsScreen = menu('FriendsScreen');
const HelpScreen = menu('HelpScreen');
const HomeScreen = menu('HomeScreen');
const InventoryScreen = menu('InventoryScreen');
const JarScreen = menu('JarScreen');
const LarderScreen = menu('LarderScreen');
const LeaderboardScreen = menu('LeaderboardScreen');
const LifeScreen = menu('LifeScreen');
const MilepostsScreen = menu('MilepostsScreen');
const PapersScreen = menu('PapersScreen');
const PlaceScreen = menu('PlaceScreen');
const ProfileScreen = menu('ProfileScreen');
const SendScreen = menu('SendScreen');
const SettingsScreen = menu('SettingsScreen');
const ShopScreen = menu('ShopScreen');
const SpinScreen = menu('SpinScreen');
const StashScreen = menu('StashScreen');
const StatsScreen = menu('StatsScreen');
const TrailScreen = menu('TrailScreen');
const WardrobeScreen = menu('WardrobeScreen');
const WelcomeScreen = menu('WelcomeScreen');
const WorkScreen = menu('WorkScreen');

/** Longest the warm-up waits for a quiet moment, in milliseconds. */
const WARM_UP_MS = 4_000;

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
        <FrontDoor
          onPlay={start}
          onCreate={() => {
            go(created ? 'wardrobe' : 'create');
          }}
          onMap={() => {
            go('map');
          }}
          onFriends={() => {
            go('friends');
          }}
          onLeaderboard={() => {
            go('leaderboard');
          }}
          onSettings={() => {
            go('settings');
          }}
        />
      );
    case 'welcome':
      return <WelcomeScreen />;
    case 'home':
      return <HomeScreen />;
    case 'create':
      return <CreateCharacterScreen />;
    case 'choose':
      return <ChooseRaccoonScreen />;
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
      return <KerbScreen />;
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
        <GameReveal>
          <FlatScreen
            characterId={characterId}
            onSettings={() => {
              go('settings');
            }}
            onLeave={() => {
              go('home');
            }}
          />
        </GameReveal>
      );
  }
}

/**
 * Screens too heavy to slide. The flat is a WebGL scene with the whole
 * apartment in it; sliding it across another screen would mean compositing a
 * full 3D frame in motion exactly where the game is meant to feel smooth. A
 * change to or from one of these is a flow hand-over instead (IDENTITY.md
 * §5): a veil fades over the screen being left, the screens swap under it,
 * and the veil lifts off the one arriving. Only one heavy screen is ever
 * mounted, so there is never a second WebGL context.
 */
const HEAVY: ReadonlySet<Route> = new Set<Route>(['play']);

/** How a screen change moves: a page sliding over, or a hand-over under a veil. */
type Crossing = 'slide' | 'veil';

interface Crossed {
  /** The visit that is ending: the same mounted screen, not another one of its kind. */
  readonly visit: number;
  readonly route: Route;
  readonly kind: Crossing;
  readonly ms: number;
}

function crossingMs(kind: Crossing): number {
  return motionMs(kind === 'veil' ? '--motion-flow' : '--motion-smooth');
}

/**
 * The shell. Owns the route, the transition between screens, the toast host
 * and the one global setting that has to reach the document: reduced motion.
 *
 * A screen change is a crossing, not a swap: the screen being left slides
 * and fades out under the one arriving, the way a phone moves between
 * pages. Both are on screen for one step, so nothing pops. A change to or
 * from a heavy route hands over under a veil instead. Reduced motion skips
 * the crossing entirely.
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
  /* Story mode's score: one cue per district, over the city (D-S2). */
  useStoryCue();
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
  /*
   * The crossing is decided in render, not in an effect: the screen being
   * left has to be on the very first frame of the change, or the frame
   * between the two shows the shell's bare background.
   */
  const [shown, setShown] = useState(route);
  /* One number a visit, so the screen being left stays the very one the player was on. */
  const [visit, setVisit] = useState(0);
  const [leaving, setLeaving] = useState<Crossed | null>(null);
  /* How the current screen arrived. It outlives the crossing, so the screen
     keeps its entrance class and never replays a different one. */
  const [arrival, setArrival] = useState<Crossing>('slide');
  if (shown !== route) {
    setShown(route);
    const kind: Crossing = HEAVY.has(shown) || HEAVY.has(route) ? 'veil' : 'slide';
    setArrival(kind);
    const ms = reducedMotion ? 0 : crossingMs(kind);
    setLeaving(ms === 0 ? null : { visit, route: shown, kind, ms });
    setVisit(visit + 1);
  }

  /*
   * What comes next is fetched while the first screen is being read, so
   * neither a menu nor the flat opens onto a wait. On the way into the flat
   * nothing is warmed until the player is in: the flat needs the line.
   */
  const playerIn = usePlayerIn(true);
  const busy = route === 'boot' || (route === 'play' && !playerIn);
  useEffect(() => {
    if (busy) return;
    return whenIdle(() => {
      /* A warm-up that fails says nothing: the screen itself asks again. */
      loadMenus()
        .then(loadFlat)
        .catch(() => undefined);
    }, WARM_UP_MS);
  }, [busy]);

  useEffect(() => startRouteSync(), []);
  useEffect(() => rememberLastAction(), []);
  useEffect(() => listenForWorldNotices(), []);

  useEffect(() => {
    // A deep link skips the boot screen: the player asked for a screen.
    const asked = initialRouteFromHash();
    if (asked !== null) useRouter.setState({ route: asked, direction: 'forward' });
  }, []);

  /* The timer only decides when the outgoing screen is thrown away; the
     stylesheet runs the motion, and both read the same identity token. */
  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => {
      setLeaving(null);
    }, leaving.ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [leaving]);

  const back = direction === 'back';
  const veil = leaving?.kind === 'veil';
  const outClass = veil ? styles.flowOut : back ? styles.outBack : styles.outForward;
  const inClass = arrival === 'veil' ? styles.flowIn : back ? styles.inBack : styles.inForward;

  return (
    <div className={styles.host}>
      {/*
        Both pages in one keyed list. The one being left keeps its key, so it
        keeps everything the player did on it while it goes: given a new key
        it was mounted afresh, and flashed back to how it first opened.
      */}
      {(leaving === null ? [] : [{ visit: leaving.visit, route: leaving.route, going: true }])
        .concat({ visit, route, going: false })
        .map((page) => (
          <div
            key={page.visit}
            className={cx(styles.page, ...(page.going ? [styles.under, outClass] : [inClass]))}
            aria-hidden={page.going || undefined}
            inert={page.going}
            data-page={page.going ? 'going' : 'here'}
          >
            <Leaving value={page.going}>
              <Suspense fallback={page.going ? null : <SceneLoading />}>
                <Page route={page.route} />
              </Suspense>
            </Leaving>
          </div>
        ))}
      {veil ? (
        <div
          key={`veil-${route}`}
          className={styles.veil}
          aria-hidden="true"
          data-testid="flow-veil"
        />
      ) : null}
      <SaveNotice />
      {/* The card at the end of a sim day, over whatever screen is up. */}
      <LightsOut />
      <ToastHost />
    </div>
  );
}
