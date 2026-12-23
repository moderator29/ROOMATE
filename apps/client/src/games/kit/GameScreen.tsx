/**
 * The screen every small game is played on: the canvas full to the edges,
 * the line along the top, one start, the thumb, the pause, the words over
 * the action and one card at the end.
 *
 * A game brings its rules, its words and its scene. The first run is the one
 * that counts for whatever sent the player here (`onFirst`, once); every run
 * after it is for the number to beat. Nothing here knows about coins.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { GAME_KIT, GAME_KIT_COPY, formatNumber } from '@roomate/content';
import { seedFromString, startRun } from '@roomate/sim';
import { Button, ErrorState, IconButton, LoadingState, Surface } from '../../kit/index.ts';
import { Pause, X } from '../../ui/icons/index.ts';
import { cx } from '../../ui/cx.ts';
import { haptic } from '../../ui/haptics.ts';
import { SpeechBubble } from '../../ui/SpeechBubble.tsx';
import { ErrorBoundary } from '../../ui/ErrorBoundary.tsx';
import { useReducedMotion } from '../../ui/index.ts';
import { useCoversWorld } from '../../perf/worldCovered.ts';
import { useGameBests } from '../../state/gameBests.ts';
import { GameLoop } from './GameLoop.tsx';
import { ReadyMark } from './ReadyMark.tsx';
import { ResultCard, type GameResult } from './ResultCard.tsx';
import { newHandle, type GameHandle } from './handle.ts';
import type { GameControl, GameSpec, GameStrip, GameWords } from './spec.ts';
import { useGlass, useKeys } from './useHand.ts';
import styles from './game.module.css';

type Stage = 'loading' | 'broken' | 'ready' | 'counting' | 'playing' | 'paused' | 'done';
type Tone = 'good' | 'bad' | 'plain';

interface Pop {
  readonly id: number;
  readonly text: string;
  readonly tone: Tone;
  readonly x: number;
  readonly y: number;
}

/** What a game may put on the glass when something happens. */
export interface GameTalk {
  /** A word or two where it happened, gone in a second. */
  readonly pop: (text: string, tone?: Tone) => void;
  /** A line along the top about how it is going. */
  readonly say: (line: string) => void;
  /** A bubble over somebody in the scene, by the name it gave them in `heads`. */
  readonly speak: (who: string, line: string) => void;
}

/** Half the widest bubble and a margin: it slides to stay on the glass, and its tail slides back. */
const BUBBLE_KEEPS_IN = 97;

interface Bubble {
  readonly line: string;
  readonly x: number;
  readonly y: number;
  readonly tail: number;
}

export interface GameEnd {
  /** Not the first run: this one was for the number. */
  readonly practice: boolean;
}

export interface GameScreenProps<State, Event> {
  readonly game: GameSpec<State, Event>;
  /** What the first run's dice are thrown from. Only a seed: never an id to pay on. */
  readonly runId: string;
  /** Lines over the start button: whose vans these are, what this run is for. */
  readonly notes?: readonly string[];
  readonly onEvent?: (event: Event, talk: GameTalk) => void;
  readonly result: (end: State, about: GameEnd) => GameResult;
  /** The first run is over and the player is leaving. Once, instead of `onLeave`. */
  readonly onFirst: (end: State) => void;
  /**
   * What comes after the first run, drawn in the card's place with the scene
   * still behind it: a payslip. Set it once `onFirst` has been called.
   */
  readonly after?: React.ReactNode;
  /** Left before a first run was finished. `begun` is false if it never started. */
  readonly onLeave: (begun: boolean) => void;
  /** It cannot be drawn on this device: the job is done another way. */
  readonly onBroken: () => void;
  /** The scene. `calm` when less motion is asked for. */
  readonly children: (handle: GameHandle<State, Event>, calm: boolean) => React.ReactNode;
}

interface Look {
  readonly strip: GameStrip;
  readonly control: GameControl;
  readonly act: string | null;
}

function lookOf<State, Event>(game: GameSpec<State, Event>, state: State): Look {
  return {
    strip: game.strip(state),
    control: game.control(state),
    act: game.act?.(state) ?? null,
  };
}

/** The scene failed: the waiting card comes off, so the way on can be pressed. */
function Broken({
  words,
  onShow,
  onBroken,
}: {
  readonly words: GameWords;
  readonly onShow: () => void;
  readonly onBroken: () => void;
}): React.JSX.Element {
  const show = useRef(onShow);
  useEffect(() => {
    show.current();
  }, []);
  return (
    <div className={styles.centre}>
      <ErrorState title={words.broken} retryLabel={words.instead} onRetry={onBroken} />
    </div>
  );
}

export function GameScreen<State, Event>({
  game,
  runId,
  notes = [],
  onEvent,
  result,
  onFirst,
  after,
  onLeave,
  onBroken,
  children,
}: GameScreenProps<State, Event>): React.JSX.Element {
  useCoversWorld();
  const calm = useReducedMotion();
  const [stage, setStage] = useState<Stage>('loading');
  const [round, setRound] = useState(0);
  const [handle] = useState(() => newHandle(game.rules, seedFromString(`${runId}:0`)));
  const held = useRef(handle);
  const [look, setLook] = useState<Look>(() => lookOf(game, handle.run.state));
  const seen = useRef('');
  const [pops, setPops] = useState<readonly Pop[]>([]);
  const popId = useRef(0);
  const [line, setLine] = useState<string | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [count, setCount] = useState(0);
  const [end, setEnd] = useState<State | null>(null);
  const [newBest, setNewBest] = useState(false);
  const first = useRef<State | null>(null);
  const best = useGameBests((s) => s.bests[game.id] ?? 0);
  const keep = useGameBests((s) => s.keep);
  const puck = useRef<HTMLSpanElement | null>(null);
  const live = stage === 'playing' || stage === 'ready' || stage === 'counting';

  useEffect(() => {
    handle.playing = stage === 'playing';
  }, [handle, stage]);

  /* For the browser specs, which move the hand by what the run says. Never in a build. */
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const page = window as Window & { gameHandle?: unknown };
    page.gameHandle = handle;
    return () => {
      delete page.gameHandle;
    };
  }, [handle]);

  /* Looked away: it waits. */
  useEffect(() => {
    const away = (): void => {
      setStage((was) => (was === 'playing' || was === 'counting' ? 'paused' : was));
    };
    const hidden = (): void => {
      if (document.hidden) away();
    };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('blur', away);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('blur', away);
    };
  }, []);

  const glass = useGlass(held, look.control, live);
  useKeys(game, held, stage === 'playing', () => {
    setStage((was) =>
      was === 'playing' || was === 'counting' ? 'paused' : was === 'paused' ? 'playing' : was,
    );
  });

  /* The puck under the thumb follows the hand, not React. */
  useEffect(() => {
    if (!live) return undefined;
    let id = 0;
    const draw = (): void => {
      puck.current?.style.setProperty('--hand-x', handle.hand.x.toFixed(3));
      puck.current?.style.setProperty('--hand-y', handle.hand.y.toFixed(3));
      id = window.requestAnimationFrame(draw);
    };
    draw();
    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [handle, live, look.control]);

  useEffect(() => {
    if (stage !== 'counting') return undefined;
    const timer = window.setTimeout(() => {
      if (count > 1) setCount(count - 1);
      else setStage('playing');
    }, 700);
    return () => {
      window.clearTimeout(timer);
    };
  }, [stage, count]);

  useEffect(() => {
    if (line === null) return undefined;
    const timer = window.setTimeout(() => {
      setLine(null);
    }, GAME_KIT.lineSeconds * 1000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [line]);

  useEffect(() => {
    if (bubble === null) return undefined;
    const timer = window.setTimeout(() => {
      setBubble(null);
    }, GAME_KIT.lineSeconds * 1000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [bubble]);

  const refresh = useCallback(
    (state: State) => {
      const next = lookOf(game, state);
      const key = JSON.stringify(next);
      if (key === seen.current) return;
      seen.current = key;
      setLook(next);
    },
    [game],
  );

  const happened = (event: Event, x: number, y: number): void => {
    onEvent?.(event, {
      pop: (text, tone = 'plain') => {
        popId.current += 1;
        const id = popId.current;
        setPops((was) => [...was.slice(-2), { id, text, tone, x, y }]);
        window.setTimeout(() => {
          setPops((was) => was.filter((one) => one.id !== id));
        }, GAME_KIT.popSeconds * 1000);
      },
      say: setLine,
      speak: (who, line) => {
        const head = handle.heads.get(who);
        const spot = head === undefined ? undefined : handle.onGlass?.(head);
        if (spot === undefined) return;
        const wide = document.documentElement.clientWidth;
        const x = Math.max(BUBBLE_KEEPS_IN, Math.min(wide - BUBBLE_KEEPS_IN, spot.x));
        setBubble({ line, x, y: spot.y, tail: spot.x - x });
      },
    });
  };

  const finish = (state: State): void => {
    first.current ??= state;
    const { score } = game.strip(state);
    setNewBest(score !== undefined && keep(game.id, score));
    setEnd(state);
    setStage('done');
    haptic('goal');
  };

  const begin = (): void => {
    if (game.countFrom === undefined) {
      setStage('playing');
      return;
    }
    setCount(game.countFrom);
    setStage('counting');
  };

  const again = (): void => {
    const next = round + 1;
    setRound(next);
    handle.run = startRun(game.rules, seedFromString(`${runId}:${String(next)}`));
    Object.assign(handle.hand, { x: 0, y: 0, taps: 0, acts: 0 });
    refresh(handle.run.state);
    setEnd(null);
    setNewBest(false);
    setLine(null);
    setBubble(null);
    begin();
  };

  const leave = (): void => {
    if (first.current !== null) onFirst(first.current);
    else onLeave(handle.run.tick > 0);
  };

  const card = end === null ? null : result(end, { practice: round > 0 });
  const { strip, control, act } = look;
  const { words, id } = game;

  return (
    <Surface ground="ink" className={styles.game} testId={`${id}-game`}>
      <div className={styles.glass} data-stage={stage} data-testid={`${id}-glass`} {...glass}>
        <ErrorBoundary
          fallback={
            <Broken
              words={words}
              onShow={() => {
                setStage('broken');
              }}
              onBroken={onBroken}
            />
          }
        >
          <Canvas
            resize={{ offsetSize: true }}
            className={cx(styles.canvas, stage !== 'loading' && styles.shown)}
            dpr={[1, 2]}
            shadows="percentage"
            gl={{
              antialias: true,
              toneMapping: NeutralToneMapping,
              toneMappingExposure: game.exposure,
            }}
            onCreated={(state) => {
              if (import.meta.env.DEV) (window as Window & { gameRoot?: unknown }).gameRoot = state;
            }}
            camera={{ fov: 34, near: 0.5, far: 60, position: [0, 4, 14] }}
          >
            <ReadyMark
              onReady={() => {
                setStage((was) => (was === 'loading' ? 'ready' : was));
              }}
            >
              <GameLoop
                game={game}
                handle={handle}
                onEvent={happened}
                onFrame={refresh}
                onEnd={finish}
              />
              {children(handle, calm)}
            </ReadyMark>
          </Canvas>
        </ErrorBoundary>
      </div>

      {stage === 'loading' ? (
        <div className={styles.centre}>
          <LoadingState label={words.loading} testId={`${id}-loading`} />
        </div>
      ) : null}

      {live || stage === 'paused' ? (
        <header className={styles.top}>
          <div className={styles.docket} data-testid={`${id}-docket`}>
            <span className={styles.where}>{strip.label}</span>
            {strip.pips === undefined ? null : (
              <span
                className={styles.pips}
                aria-label={`${String(strip.pips.on)} / ${String(strip.pips.of)}`}
              >
                {Array.from({ length: strip.pips.of }, (_, i) => (
                  <span
                    key={i}
                    className={cx(styles.pip, i < (strip.pips?.on ?? 0) && styles.on)}
                  />
                ))}
              </span>
            )}
          </div>
          {strip.score === undefined ? (
            <span className={styles.gap} />
          ) : (
            <span className={styles.score} data-testid={`${id}-score`}>
              {formatNumber(strip.score)}
            </span>
          )}
          <IconButton
            icon={stage === 'ready' ? X : Pause}
            label={stage === 'ready' ? GAME_KIT_COPY.leave : GAME_KIT_COPY.pause}
            variant="secondary"
            onClick={() => {
              if (stage === 'ready') onLeave(false);
              else setStage('paused');
            }}
            testId={`${id}-pause`}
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

      {bubble !== null && stage === 'playing' ? (
        <div
          key={`${bubble.line}${String(bubble.x)}`}
          className={styles.said}
          style={
            {
              left: bubble.x,
              top: bubble.y,
              '--tail': `${String(bubble.tail)}px`,
            } as React.CSSProperties
          }
          data-testid={`${id}-said`}
        >
          <SpeechBubble text={bubble.line} tail="centre" />
        </div>
      ) : null}

      {line !== null && stage === 'playing' ? (
        <p className={styles.word} role="status" data-testid={`${id}-word`}>
          {line}
        </p>
      ) : null}

      {stage === 'counting' ? (
        <p key={count} className={styles.count} role="status" data-testid={`${id}-count`}>
          {formatNumber(count)}
        </p>
      ) : null}

      {live ? (
        <footer className={styles.foot}>
          {stage !== 'ready' && act !== null ? (
            <Button
              variant="primary"
              size="l"
              block
              onClick={() => {
                handle.hand.acts += 1;
              }}
              testId={`${id}-act`}
            >
              {act}
            </Button>
          ) : null}
          {control === 'slide' ? (
            <span className={styles.groove} aria-hidden>
              <span ref={puck} className={cx(styles.puck, stage === 'ready' && styles.showing)} />
            </span>
          ) : null}
          {control === 'stir' || control === 'tap-stir' ? (
            <span className={styles.ring} aria-hidden>
              <span ref={puck} className={cx(styles.puck, stage === 'ready' && styles.circling)} />
            </span>
          ) : null}
          {control === 'tap' ? (
            <span className={cx(styles.button, stage === 'ready' && styles.tapping)} aria-hidden />
          ) : null}
          {stage === 'ready' ? (
            <>
              {notes.length === 0 ? null : (
                <div className={styles.first} data-testid={`${id}-notes`}>
                  {notes.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                </div>
              )}
              <p className={styles.how}>
                <span className={styles.byThumb}>{words.how}</span>
                <span className={styles.byKeys}>{words.howKeys}</span>
              </p>
              <Button variant="primary" size="l" block onClick={begin} testId={`${id}-start`}>
                {words.start}
              </Button>
            </>
          ) : null}
        </footer>
      ) : null}

      {stage === 'paused' ? (
        <div className={styles.over}>
          <section className={styles.card} role="dialog" aria-label={words.paused}>
            <h2 className={styles.title}>{words.paused}</h2>
            <Button
              variant="primary"
              size="l"
              block
              onClick={() => {
                setStage('playing');
              }}
              testId={`${id}-resume`}
            >
              {GAME_KIT_COPY.carryOn}
            </Button>
            <Button variant="quiet" block onClick={leave} testId={`${id}-leave`}>
              {first.current === null ? GAME_KIT_COPY.leave : words.finish}
            </Button>
          </section>
        </div>
      ) : null}

      {stage === 'done' && card !== null ? (
        <div className={cx(styles.over, card.clear === true && styles.clear)}>
          {after ?? (
            <ResultCard
              id={id}
              result={card}
              finish={words.finish}
              score={strip.score}
              best={best}
              newBest={newBest}
              onAgain={again}
              onDone={leave}
            />
          )}
        </div>
      ) : null}
    </Surface>
  );
}
