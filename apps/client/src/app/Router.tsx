import { lazy, Suspense, useCallback, useEffect } from 'react';
import { ToastHost, cx } from '../ui/index.ts';
import {
  BootScreen,
  CharacterTestScreen,
  CreateCharacterScreen,
  EventsScreen,
  FriendsScreen,
  HomeScreen,
  InventoryScreen,
  LeaderboardScreen,
  MapScreen,
  ProfileScreen,
  SettingsScreen,
  ShopScreen,
  StatsScreen,
  TitleScreen,
  WelcomeScreen,
} from '../screens/index.ts';
import { SceneLoading } from './SceneLoading.tsx';
import { useProfile } from '../state/profile.ts';
import { useStartRoute } from '../state/welcome.ts';
import { initialRouteFromHash, startRouteSync, useRouter, type Route } from '../state/router.ts';
import styles from './Router.module.css';

/** The flat pulls in three.js, so it only loads once a player asks for it. */
const FlatScreen = lazy(async () => {
  const module = await import('../screens/FlatScreen.tsx');
  return { default: module.FlatScreen };
});

/** Maps a route to its screen. Every route has one; there is no fallback. */
function Page({ route }: { readonly route: Route }): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const characterId = useProfile((s) => s.characterId);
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
          onPlay={start}
          onCreate={() => {
            go('create');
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
    case 'map':
      return <MapScreen />;
    case 'events':
      return <EventsScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'raccoon':
      return <CharacterTestScreen />;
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
 * The shell. Owns the route, the transition between screens, the toast host
 * and the one global setting that has to reach the document: reduced motion.
 */
export function Router(): React.JSX.Element {
  const route = useRouter((s) => s.route);
  const direction = useRouter((s) => s.direction);
  const reducedMotion = useProfile((s) => s.settings.reducedMotion);

  useEffect(() => startRouteSync(), []);

  useEffect(() => {
    // A deep link skips the boot screen: the player asked for a screen.
    const asked = initialRouteFromHash();
    if (asked !== null) useRouter.setState({ route: asked, direction: 'forward' });
  }, []);

  useEffect(() => {
    document.documentElement.dataset['motion'] = reducedMotion ? 'reduced' : 'full';
  }, [reducedMotion]);

  return (
    <div className={styles.host}>
      <div
        key={route}
        className={cx(styles.page, direction === 'back' ? styles.back : styles.forward)}
      >
        <Page route={route} />
      </div>
      <ToastHost />
    </div>
  );
}
