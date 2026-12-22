/**
 * The hall porter's shift, played: three vans, about fifty seconds.
 *
 * The first run is the shift, and its three grades go back to the work
 * screen, which writes the slip; "Go again" after that is for the number to
 * beat. Nothing here knows what a shift is worth.
 */

import {
  PORTER,
  PORTER_COPY,
  PORTER_SAID,
  formatNumber,
  type BeatGrade,
  type CharacterId,
  type PlayedFor,
  type PorterSaid,
} from '@roomate/content';
import { PORTER_RULES, type PorterEvent, type PorterState } from '@roomate/sim';
import { haptic } from '../../ui/haptics.ts';
import { playSound } from '../../audio/bus.ts';
import { GameScreen, type GameResult, type GameSpec, type GameTalk } from '../kit/index.ts';
import { PorterScene } from './PorterScene.tsx';

/** How far ahead of him an arrow key puts the thumb, as a share of the bay. */
const KEY_AHEAD = 0.5;

const SPEC: GameSpec<PorterState, PorterEvent> = {
  id: 'porter',
  rules: PORTER_RULES,
  words: PORTER_COPY.screen,
  exposure: 1.06,
  control: () => 'slide',
  keys: (state, held) => ({ x: state.x / PORTER.reach + held.x * KEY_AHEAD, y: 0 }),
  strip: (state) => ({
    label: PORTER_COPY.van
      .replace('{n}', formatNumber(state.van + 1))
      .replace('{count}', formatNumber(PORTER.vans.length)),
    pips: {
      on: state.held.filter((one) => one.load !== 'duck').length,
      of: PORTER.vans[state.van]?.load.length ?? 0,
    },
    score: state.score,
  }),
};

/** One of the lines for this, and the one after it next time. */
function said(speak: GameTalk['speak'], lines: readonly PorterSaid[], turn: number): void {
  const one = lines[turn % lines.length];
  if (one !== undefined) speak(one.who, one.line);
}

function happened(event: PorterEvent, { pop, speak }: GameTalk): void {
  switch (event.kind) {
    case 'throw':
      return;
    case 'catch':
      playSound(event.load === 'duck' ? 'goal' : 'crate');
      haptic(event.run > 0 ? 'select' : 'tap');
      if (event.load === 'duck') pop(PORTER_COPY.duck, 'good');
      else if (event.run > 1) pop(`${PORTER_COPY.centred} x${String(event.run)}`, 'good');
      else if (event.run === 1) pop(PORTER_COPY.centred, 'good');
      return;
    case 'crack':
      pop(PORTER_COPY.cracked, 'bad');
      return;
    case 'miss':
      playSound('clatter');
      haptic('warning');
      pop(PORTER_COPY.dropped, 'bad');
      return;
    case 'topple':
      playSound('clatter');
      haptic('error');
      /* No word over it: somebody in the bay says it instead. */
      said(speak, PORTER_SAID.toppled, event.lost.length);
      return;
    case 'van':
      said(speak, PORTER_SAID[event.grade], event.van);
  }
}

function resultOf(end: PorterState, practice: boolean): GameResult {
  const carried = end.results.reduce((sum, one) => sum + one.carried, 0);
  const thrown = end.results.reduce((sum, one) => sum + one.thrown, 0);
  const ducks = end.results.filter((one) => one.duck).length;
  const share = thrown === 0 ? 0 : carried / thrown;
  return {
    headline:
      share >= 0.95
        ? PORTER_COPY.resultGood
        : share >= PORTER.grades.fine
          ? PORTER_COPY.resultFine
          : PORTER_COPY.resultPoor,
    rows: [
      [PORTER_COPY.carried, `${formatNumber(carried)} / ${formatNumber(thrown)}`],
      [PORTER_COPY.ducks, `${formatNumber(ducks)} / ${formatNumber(end.results.length)}`],
      [PORTER_COPY.run, formatNumber(end.bestRun)],
    ],
    note: practice ? PORTER_COPY.practice : PORTER_COPY.wage,
  };
}

export interface PorterGameProps {
  readonly characterId: CharacterId;
  /** What the vans are shuffled from, and the day it names. */
  readonly seed: string;
  readonly day: number;
  readonly playedFor: PlayedFor;
  /** What that means today, in a line for the start card. */
  readonly payLine: string;
  /** The shift's own run is over: one grade a van. Called once. */
  readonly onShift: (grades: readonly BeatGrade[]) => void;
  /** The slip, once the shift has been settled: read over the bay. */
  readonly after?: React.ReactNode;
  readonly onLeave: () => void;
  /** The bay cannot be drawn on this device: the shift is worked another way. */
  readonly onBroken: () => void;
}

export function PorterGame({
  characterId,
  seed,
  day,
  playedFor,
  payLine,
  onShift,
  after,
  onLeave,
  onBroken,
}: PorterGameProps): React.JSX.Element {
  return (
    <GameScreen
      game={SPEC}
      runId={seed}
      notes={[payLine, PORTER_COPY.today.replace('{day}', formatNumber(day))]}
      onEvent={happened}
      result={(end, { practice }) => resultOf(end, practice || playedFor !== 'paid')}
      onFirst={(end) => {
        onShift(end.results.map((one) => one.grade));
      }}
      after={after}
      onLeave={onLeave}
      onBroken={onBroken}
    >
      {(handle, calm) => <PorterScene handle={handle} characterId={characterId} calm={calm} />}
    </GameScreen>
  );
}
