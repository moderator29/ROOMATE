/**
 * The kit the small games are built on. `games` owns it; ask before changing
 * it. A game brings a `GameSpec` (its rules and words), a scene that draws
 * `handle.run.state`, and a result; `docs/team/t23/games.md` §8 is the note.
 */

export { GameScreen, type GameEnd, type GameScreenProps, type GameTalk } from './GameScreen.tsx';
export type { GameResult } from './ResultCard.tsx';
export type { GameControl, GameSpec, GameStrip, GameWords } from './spec.ts';
export type { GameHandle, GameSpot } from './handle.ts';
export { Feet, Limbs, type FeetBody, type FootSpot } from './feet.ts';
export { ease, pawTargets, react, standing, type Reaction } from './cast.ts';
export { facedBox } from './faced.ts';
export { Dress, Steam, type DressProps } from './Dress.tsx';
