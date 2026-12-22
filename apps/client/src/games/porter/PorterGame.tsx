/**
 * The hall porter's shift, played.
 *
 * Fills the screen over the board: the bay, one line of what to do, and the
 * thumb anywhere on the glass. Three vans, about fifty seconds. The first
 * run is the shift, and its three grades go back to the work screen, which
 * pays the way it always has; "Go again" after that is practice, and says
 * so. Nothing here knows what a run is worth.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import {
  PORTER,
  PORTER_COPY,
  PORTER_LINES,
  formatNumber,
  type BeatGrade,
  type CharacterId,
} from '@roomate/content';
import { seedFromString, type PorterEvent, type PorterState } from '@roomate/sim';
import { Button, ErrorState, IconButton, LoadingState, Surface } from '../../kit/index.ts';
import { Pause, X } from '../../ui/icons/index.ts';
import { cx } from '../../ui/cx.ts';
import { haptic } from '../../ui/haptics.ts';
import { ErrorBoundary } from '../../ui/ErrorBoundary.tsx';
import { useReducedMotion } from '../../ui/index.ts';
import { playSound } from '../../audio/bus.ts';
import { useGameBests } from '../../state/gameBests.ts';
import { ReadyMark } from './ReadyMark.tsx';
import { newFrame, type PorterFrame } from './frame.ts';
import { PorterScene } from './PorterScene.tsx';
import styles from './porter.module.css';

const GAME = 'porter';
/** Pixels of thumb for the whole bay, side to middle: a comfortable half-swing. */
const THUMB_REACH = 130;
const POP_MS = 900;

type Stage = 'loading' | 'ready' | 'playing' | 'paused' | 'done';

interface Pop {
  readonly id: number;
  readonly text: string;
  readonly tone: 'good' | 'bad' | 'plain';
  readonly x: number;
  readonly y: number;
}

/** What the strip along the top shows: it changes a few times a second at most. */
interface Tally {
  readonly van: number;
  readonly held: number;
  readonly thrown: number;
  readonly score: number;
}

function tallyOf(state: PorterState): Tally {
  return {
    van: Math.min(state.van, PORTER.vans.length - 1),
    held: state.held.filter((one) => one.load !== 'duck').length,
    thrown: PORTER.vans[Math.min(state.van, PORTER.vans.length - 1)]?.load.length ?? 0,
    score: state.score,
  };
}

export interface PorterGameProps {
  readonly characterId: CharacterId;
  /** What this run is, for its seed: the shift and the day it is worked. */
  readonly runId: string;
  /** The shift's own run is over: one grade a van. Called once. */
  readonly onShift: (grades: readonly BeatGrade[]) => void;
  readonly onLeave: () => void;
  /** The bay cannot be drawn on this device: the shift is worked another way. */
  readonly onBroken: () => void;
}

export function PorterGame({
  characterId,
  runId,
  onShift,
  onLeave,
  onBroken,
}: PorterGameProps): React.JSX.Element {
  const calm = useReducedMotion();
  const [stage, setStage] = useState<Stage>('loading');
  const [round, setRound] = useState(0);
  const [tally, setTally] = useState<Tally>(() => tallyOf(newFrame(1).state));
  const [pops, setPops] = useState<readonly Pop[]>([]);
  const [word, setWord] = useState<string | null>(null);
  const [end, setEnd] = useState<PorterState | null>(null);
  const [newBest, setNewBest] = useState(false);
  /** The first run's grades: the shift is worked once, whatever is played after it. */
  const shift = useRef<readonly BeatGrade[] | null>(null);
  const best = useGameBests((s) => s.bests[GAME] ?? 0);
  const keep = useGameBests((s) => s.keep);
  const frame = useRef<PorterFrame>(newFrame(seedFromString(`${runId}:0`)));
  const drag = useRef<{ readonly id: number; readonly x: number; readonly thumb: number } | null>(
    null,
  );
  const puck = useRef<HTMLSpanElement | null>(null);
  const popId = useRef(0);

  useEffect(() => {
    frame.current.running = stage === 'playing';
    if (stage !== 'playing') {
      drag.current = null;
      frame.current.key = 0;
    }
  }, [stage]);

  /* For the browser specs, which drive the thumb by what is falling. Never in a build. */
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const page = window as Window & { porterFrame?: typeof frame };
    page.porterFrame = frame;
    return () => {
      delete page.porterFrame;
    };
  }, []);

  /* Looked away: the vans wait. */
  useEffect(() => {
    const away = (): void => {
      if (document.hidden) setStage((was) => (was === 'playing' ? 'paused' : was));
    };
    document.addEventListener('visibilitychange', away);
    window.addEventListener('blur', away);
    return () => {
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('blur', away);
    };
  }, []);

  const start = useCallback(() => {
    setStage('playing');
  }, []);

  useEffect(() => {
    const held = new Set<string>();
    const way = (): void => {
      const left = held.has('ArrowLeft') || held.has('a');
      const right = held.has('ArrowRight') || held.has('d');
      const was = frame.current.key;
      frame.current.key = left === right ? 0 : left ? -1 : 1;
      /* Let go: stop here, not where the key was heading. */
      if (was !== 0 && frame.current.key === 0) {
        frame.current.thumb = frame.current.state.x / PORTER.reach;
      }
    };
    const name = (event: KeyboardEvent): string =>
      event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const down = (event: KeyboardEvent): void => {
      const key = name(event);
      if (key === 'Escape' || key === 'p') {
        event.preventDefault();
        event.stopPropagation();
        setStage((was) => (was === 'playing' ? 'paused' : was === 'paused' ? 'playing' : was));
        return;
      }
      if (!['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(key)) return;
      event.preventDefault();
      held.add(key);
      way();
    };
    const up = (event: KeyboardEvent): void => {
      held.delete(name(event));
      way();
    };
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* The puck under the thumb follows the hand, not React. */
  useEffect(() => {
    if (stage !== 'playing' && stage !== 'ready') return undefined;
    let id = 0;
    const draw = (): void => {
      puck.current?.style.setProperty('--thumb', frame.current.thumb.toFixed(3));
      id = window.requestAnimationFrame(draw);
    };
    draw();
    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [stage]);

  const pop = useCallback((text: string, tone: Pop['tone'], x: number, y: number) => {
    popId.current += 1;
    const id = popId.current;
    setPops((was) => [...was.slice(-2), { id, text, tone, x, y }]);
    window.setTimeout(() => {
      setPops((was) => was.filter((one) => one.id !== id));
    }, POP_MS);
  }, []);

  const finish = useCallback(
    (state: PorterState) => {
      shift.current ??= state.results.map((one) => one.grade);
      setNewBest(keep(GAME, state.score));
      setEnd(state);
      setStage('done');
      haptic('goal');
    },
    [keep],
  );

  const onEvent = useCallback(
    (event: PorterEvent, x: number, y: number) => {
      const { state } = frame.current;
      switch (event.kind) {
        case 'throw':
          return;
        case 'catch':
          playSound(event.load === 'duck' ? 'goal' : 'crate');
          haptic(event.run > 0 ? 'select' : 'tap');
          if (event.load === 'duck') pop(PORTER_COPY.duck, 'good', x, y);
          else if (event.run > 1) pop(`${PORTER_COPY.centred} x${String(event.run)}`, 'good', x, y);
          else if (event.run === 1) pop(PORTER_COPY.centred, 'good', x, y);
          break;
        case 'crack':
          pop(PORTER_COPY.cracked, 'bad', x, y);
          break;
        case 'miss':
          playSound('clatter');
          haptic('warning');
          pop(PORTER_COPY.dropped, 'bad', x, y);
          break;
        case 'topple':
          playSound('clatter');
          haptic('error');
          pop(PORTER_COPY.toppled, 'bad', x, y);
          break;
        case 'van': {
          const lines = PORTER_LINES[event.grade];
          setWord(lines[event.van % lines.length] ?? null);
          break;
        }
      }
      setTally(tallyOf(state));
    },
    [pop],
  );

  /* The next van backs in: the line about the last one goes. */
  useEffect(() => {
    if (word === null) return undefined;
    const timer = window.setTimeout(() => {
      setWord(null);
      setTally(tallyOf(frame.current.state));
    }, 2300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [word]);

  const again = (): void => {
    const next = round + 1;
    setRound(next);
    frame.current = newFrame(seedFromString(`${runId}:${String(next)}`));
    setTally(tallyOf(frame.current.state));
    setEnd(null);
    setNewBest(false);
    setWord(null);
    setStage('playing');
  };

  const leave = (): void => {
    if (shift.current !== null) onShift(shift.current);
    else onLeave();
  };

  const vans = PORTER.vans.length;
  const live = stage === 'playing' || stage === 'ready';

  return (
    <Surface ground="ink" className={styles.game} testId="porter-game">
      <div
        className={styles.glass}
        data-stage={stage}
        data-testid="porter-glass"
        onPointerDown={(event) => {
          if (!live) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, thumb: frame.current.thumb };
        }}
        onPointerMove={(event) => {
          const from = drag.current;
          if (from === null || from.id !== event.pointerId) return;
          const asked = from.thumb + (event.clientX - from.x) / THUMB_REACH;
          frame.current.thumb = Math.max(-1, Math.min(1, asked));
          /* Pushed past the end: the thumb's own middle moves with it, so coming back answers at once. */
          if (asked !== frame.current.thumb) {
            drag.current = { id: from.id, x: event.clientX, thumb: frame.current.thumb };
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <ErrorBoundary
          fallback={
            <div className={styles.centre}>
              <ErrorState
                title={PORTER_COPY.broken}
                retryLabel={PORTER_COPY.onPaper}
                onRetry={onBroken}
              />
            </div>
          }
        >
          <Canvas
            className={cx(styles.canvas, stage !== 'loading' && styles.shown)}
            dpr={[1, 2]}
            shadows="percentage"
            gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.06 }}
            onCreated={({ gl }) => {
              if (import.meta.env.DEV) (window as Window & { porterGl?: typeof gl }).porterGl = gl;
            }}
            camera={{ fov: 34, near: 0.5, far: 60, position: [0, 4, 14] }}
          >
            <ReadyMark
              onReady={() => {
                setStage((was) => (was === 'loading' ? 'ready' : was));
              }}
            >
              <PorterScene
                frame={frame}
                characterId={characterId}
                calm={calm}
                onEvent={onEvent}
                onEnd={finish}
              />
            </ReadyMark>
          </Canvas>
        </ErrorBoundary>
      </div>

      {stage === 'loading' ? (
        <div className={styles.centre}>
          <LoadingState label={PORTER_COPY.loading} testId="porter-loading" />
        </div>
      ) : null}

      {live || stage === 'paused' ? (
        <header className={styles.top}>
          <div className={styles.docket} data-testid="porter-docket">
            <span className={styles.van}>
              {PORTER_COPY.van
                .replace('{n}', formatNumber(tally.van + 1))
                .replace('{count}', formatNumber(vans))}
            </span>
            <span
              className={styles.pips}
              aria-label={`${String(tally.held)} / ${String(tally.thrown)}`}
            >
              {Array.from({ length: tally.thrown }, (_, i) => (
                <span key={i} className={cx(styles.pip, i < tally.held && styles.on)} />
              ))}
            </span>
          </div>
          <span className={styles.score} data-testid="porter-score">
            {formatNumber(tally.score)}
          </span>
          <IconButton
            icon={stage === 'ready' ? X : Pause}
            label={stage === 'ready' ? PORTER_COPY.leave : PORTER_COPY.pause}
            variant="secondary"
            onClick={() => {
              if (stage === 'ready') onLeave();
              else setStage('paused');
            }}
            testId="porter-pause"
          />
        </header>
      ) : null}

      <div className={styles.pops} aria-hidden>
        {pops.map((one) => (
          <span
            key={one.id}
            className={cx(
              styles.pop,
              one.tone === 'good' && styles.good,
              one.tone === 'bad' && styles.bad,
            )}
            style={{ left: one.x, top: one.y }}
          >
            {one.text}
          </span>
        ))}
      </div>

      {word !== null && stage === 'playing' ? (
        <p className={styles.word} role="status" data-testid="porter-word">
          {word}
        </p>
      ) : null}

      {live ? (
        <footer className={styles.foot}>
          <span className={styles.groove} aria-hidden>
            <span ref={puck} className={cx(styles.puck, stage === 'ready' && styles.showing)} />
          </span>
          {stage === 'ready' ? (
            <>
              <p className={styles.how}>
                <span className={styles.byThumb}>{PORTER_COPY.how}</span>
                <span className={styles.byKeys}>{PORTER_COPY.howKeys}</span>
              </p>
              <Button variant="primary" size="l" block onClick={start} testId="porter-start">
                {PORTER_COPY.start}
              </Button>
            </>
          ) : null}
        </footer>
      ) : null}

      {stage === 'paused' ? (
        <div className={styles.over}>
          <section className={styles.card} role="dialog" aria-label={PORTER_COPY.paused}>
            <h2 className={styles.title}>{PORTER_COPY.paused}</h2>
            <Button variant="primary" size="l" block onClick={start} testId="porter-resume">
              {PORTER_COPY.carryOn}
            </Button>
            <Button variant="quiet" block onClick={leave} testId="porter-leave">
              {shift.current === null ? PORTER_COPY.leave : PORTER_COPY.finish}
            </Button>
          </section>
        </div>
      ) : null}

      {stage === 'done' && end !== null ? (
        <div className={styles.over}>
          <Result
            end={end}
            best={best}
            newBest={newBest}
            practice={round > 0}
            onAgain={again}
            onDone={leave}
          />
        </div>
      ) : null}
    </Surface>
  );
}

function Result({
  end,
  best,
  newBest,
  practice,
  onAgain,
  onDone,
}: {
  readonly end: PorterState;
  readonly best: number;
  readonly newBest: boolean;
  readonly practice: boolean;
  readonly onAgain: () => void;
  readonly onDone: () => void;
}): React.JSX.Element {
  const carried = end.results.reduce((sum, one) => sum + one.carried, 0);
  const thrown = end.results.reduce((sum, one) => sum + one.thrown, 0);
  const ducks = end.results.filter((one) => one.duck).length;
  const share = thrown === 0 ? 0 : carried / thrown;
  const headline =
    share >= 0.95
      ? PORTER_COPY.resultGood
      : share >= PORTER.grades.fine
        ? PORTER_COPY.resultFine
        : PORTER_COPY.resultPoor;
  const rows: readonly (readonly [string, string])[] = [
    [PORTER_COPY.carried, `${formatNumber(carried)} / ${formatNumber(thrown)}`],
    [PORTER_COPY.ducks, `${formatNumber(ducks)} / ${formatNumber(end.results.length)}`],
    [PORTER_COPY.run, formatNumber(end.bestRun)],
  ];
  return (
    <section
      className={styles.card}
      role="dialog"
      aria-label={headline}
      data-testid="porter-result"
    >
      <h2 className={styles.title}>{headline}</h2>
      <p className={styles.points}>
        <span className={styles.figure}>{formatNumber(end.score)}</span>
        <span className={cx(styles.beside, newBest && styles.earned)}>
          {newBest ? PORTER_COPY.newBest : `${PORTER_COPY.best} ${formatNumber(best)}`}
        </span>
      </p>
      <dl className={styles.rows}>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className={styles.label}>{label}</dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.note}>{practice ? PORTER_COPY.practice : PORTER_COPY.wage}</p>
      <Button variant="primary" size="l" block onClick={onDone} testId="porter-finish">
        {PORTER_COPY.finish}
      </Button>
      <Button variant="quiet" block onClick={onAgain} testId="porter-again">
        {PORTER_COPY.again}
      </Button>
    </section>
  );
}
