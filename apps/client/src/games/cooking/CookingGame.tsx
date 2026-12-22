/**
 * Cooking, played: chop what a flatmate pushes at him, stir what is already
 * on, and say when it is done. About half a minute.
 *
 * The first run is dinner; "Go again" after that is for fun. The game never
 * says how dinner is made: whoever opened it makes it, the same whether the
 * run went well, went badly or was walked out of.
 */

import { useMemo, useRef } from 'react';
import { COOKING_COPY, formatNumber, type CharacterId, type RecipeDef } from '@roomate/content';
import {
  boardFor,
  tippedIn,
  canPlate,
  cookedPlate,
  cookingRules,
  type Bought,
  type CookEvent,
  type CookState,
} from '@roomate/sim';
import { playSound } from '../../audio/index.ts';
import { haptic } from '../../ui/haptics.ts';
import { GameScreen, type GameResult, type GameSpec, type GameTalk } from '../kit/index.ts';
import { CookingScene } from './CookingScene.tsx';
import type { CookHandle } from './frame.ts';
import { opinionOf } from './serveUp.ts';

/** How far out an arrow key puts the spoon, as a share of the pan. */
const KEY_OUT = 0.8;

function specFor(
  recipe: RecipeDef,
  bought: readonly Bought[],
  heated: boolean,
): GameSpec<CookState, CookEvent> {
  return {
    id: 'cooking',
    rules: cookingRules({ board: boardFor(recipe, bought), heated }),
    words: heated ? COOKING_COPY.screen : { ...COOKING_COPY.screen, ...COOKING_COPY.cold },
    exposure: 1.05,
    /* One thumb for both, and a cut has to land on the beat: every touch is one, held or not. */
    control: (state) => (state.phase === 'plate' ? 'none' : heated ? 'tap-stir' : 'tap'),
    act: (state) => (heated && canPlate(state) ? COOKING_COPY.plate : null),
    keys: (_state, held) => ({ x: held.x * KEY_OUT, y: held.y * KEY_OUT }),
    strip: (state) => ({
      label: recipe.name,
      pips: { on: state.load, of: state.board.length },
    }),
  };
}

function happened(event: CookEvent, { pop }: GameTalk): void {
  switch (event.kind) {
    case 'cut':
      playSound('crate', { gain: 0.6 });
      haptic(event.run > 0 ? 'select' : 'tap');
      if (event.run > 1) pop(`${COOKING_COPY.even} x${String(event.run)}`, 'good');
      return;
    case 'board':
      playSound('crate', { gain: 0.4 });
      pop(COOKING_COPY.board, 'bad');
      return;
    case 'paw':
      haptic('error');
      pop(COOKING_COPY.paw, 'bad');
      return;
    case 'over':
      playSound('drip');
      haptic('warning');
      pop(COOKING_COPY.over, 'bad');
      return;
    case 'burnt':
      haptic('warning');
      pop(COOKING_COPY.burnt, 'bad');
      return;
    case 'gas':
      if (event.up) pop(COOKING_COPY.gas, 'bad');
      return;
    case 'plated':
      playSound('putDown');
      if (event.smoke) pop(COOKING_COPY.smoke, 'bad');
      return;
    case 'tip-in':
      return;
  }
}

const HEADLINE = {
  good: COOKING_COPY.resultGood,
  fine: COOKING_COPY.resultFine,
  poor: COOKING_COPY.resultPoor,
} as const;

function resultOf(end: CookState, practice: boolean): GameResult {
  const plate = cookedPlate(end);
  const counts: readonly (readonly [string, number])[] = [
    [end.heated ? COOKING_COPY.golden : COOKING_COPY.cutRight, plate.golden],
    [end.heated ? COOKING_COPY.pale : COOKING_COPY.lumpy, plate.pale],
    [COOKING_COPY.charcoal, plate.burnt],
    [COOKING_COPY.floor, plate.over],
  ];
  return {
    headline: HEADLINE[plate.grade],
    grade: opinionOf(plate),
    rows: counts
      .filter(([, count]) => count > 0)
      .map(([label, count]) => [label, formatNumber(count)] as const),
    note: practice ? COOKING_COPY.practice : COOKING_COPY.same,
  };
}

export interface CookingGameProps {
  readonly recipe: RecipeDef;
  /** What came out of the cupboards for it. The same array for the whole run. */
  readonly bought: readonly Bought[];
  /** Whether there is a flame under it. */
  readonly heated: boolean;
  /** How high the worktop is in this home, metres. */
  readonly worktopM: number;
  readonly characterId: CharacterId;
  /** What this run is, for its seed: the recipe and the day. */
  readonly runId: string;
  /** Finished, or walked out of once the gas was lit: dinner is made. */
  readonly onDinner: () => void;
  /** Thought better of it before the gas was lit: nothing is used. */
  readonly onClose: () => void;
  /** The kitchen cannot be drawn on this device: dinner is made another way. */
  readonly onBroken: () => void;
}

export function CookingGame({
  recipe,
  bought,
  heated,
  worktopM,
  characterId,
  runId,
  onDinner,
  onClose,
  onBroken,
}: CookingGameProps): React.JSX.Element {
  const spec = useMemo(() => specFor(recipe, bought, heated), [recipe, bought, heated]);
  const opened = useMemo(() => tippedIn(bought), [bought]);
  const held = useRef<CookHandle | null>(null);
  return (
    <GameScreen
      game={spec}
      runId={runId}
      onEvent={happened}
      result={(end, { practice }) => resultOf(end, practice)}
      onFirst={onDinner}
      onLeave={() => {
        if ((held.current?.run.tick ?? 0) > 0) onDinner();
        else onClose();
      }}
      onBroken={onBroken}
    >
      {(handle, calm) => {
        held.current = handle;
        return (
          <CookingScene
            handle={handle}
            characterId={characterId}
            worktopM={worktopM}
            opened={opened}
            calm={calm}
          />
        );
      }}
    </GameScreen>
  );
}
