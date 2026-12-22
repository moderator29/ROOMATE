/**
 * What a game's scene and its screen share: the run, the hand, and one way
 * for the scene to say where on the glass a thing happened. Read every frame
 * and never through React.
 */

import { newHand, startRun, type GameHand, type GameRules, type GameRun } from '@roomate/sim';

/** A spot in the scene, metres. */
export interface GameSpot {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
}

export interface GameHandle<State, Event> {
  run: GameRun<State, Event>;
  readonly hand: GameHand;
  /** Arrow keys held: minus one, none or one, each way. */
  readonly keys: { x: number; y: number };
  playing: boolean;
  /**
   * Set by the scene. Told of everything that happens, on the tick it
   * happens; answers with where words about it belong, or null for nowhere.
   */
  hear: ((event: Event, state: State) => GameSpot | null) | null;
  /** Set by the scene: just over the head of everybody who may speak, by name. */
  readonly heads: Map<string, GameSpot>;
  /** Set by the loop: where a spot in the scene is on the glass, pixels. */
  onGlass: ((spot: GameSpot) => { readonly x: number; readonly y: number }) | null;
}

export function newHandle<State, Event>(
  rules: GameRules<State, Event>,
  seed: number,
): GameHandle<State, Event> {
  return {
    run: startRun(rules, seed),
    hand: newHand(),
    keys: { x: 0, y: 0 },
    playing: false,
    hear: null,
    heads: new Map(),
    onGlass: null,
  };
}
