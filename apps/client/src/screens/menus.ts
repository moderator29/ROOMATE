/**
 * Every menu screen behind the title, as one download.
 *
 * `app/Router.tsx` asks for this once, after the first screen is up, so none
 * of it is in the way of the title or the flat. One chunk rather than one
 * per screen: the screens share most of their parts, and once it is here
 * every page slides in at once, with no wait of its own.
 *
 * Nothing the title, the boot card or the flat needs may be reached only
 * from here, and nothing may import this file statically.
 */

export { AskScreen } from './AskScreen.tsx';
export { CharacterTestScreen } from './CharacterTestScreen.tsx';
export { ChooseRaccoonScreen, CreateCharacterScreen } from './CreateCharacterScreen.tsx';
export { EventsScreen } from './EventsScreen.tsx';
export { FriendsScreen } from './FriendsScreen.tsx';
export { HomeScreen } from './HomeScreen.tsx';
export { InventoryScreen } from './InventoryScreen.tsx';
export { JarScreen } from './JarScreen.tsx';
export { LeaderboardScreen } from './LeaderboardScreen.tsx';
export { PapersScreen } from './PapersScreen.tsx';
export { PlaceScreen } from './PlaceScreen.tsx';
export { ProfileScreen } from './ProfileScreen.tsx';
export { SendScreen } from './SendScreen.tsx';
export { SettingsScreen } from './SettingsScreen.tsx';
export { ShopScreen } from './ShopScreen.tsx';
export { StashScreen } from './StashScreen.tsx';
export { StatsScreen } from './StatsScreen.tsx';
export { TrailScreen } from './TrailScreen.tsx';
export { WardrobeScreen } from './WardrobeScreen.tsx';
export { WelcomeScreen } from './WelcomeScreen.tsx';
export { DenScreen, MilepostsScreen } from './den/index.ts';
export { HelpScreen } from './help/HelpScreen.tsx';
export { LarderScreen } from './larder/index.ts';
export { LifeScreen } from './life/index.ts';
export { CastScreen, SpinScreen } from './spin/index.ts';
export { WorkScreen } from './work/index.ts';
export { ForecourtScreen } from './yard/index.ts';
export { CityMap } from '../map/ui/CityMap.tsx';
