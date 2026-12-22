/**
 * Cooking, played.
 *
 * Fills the screen over the cupboards: every touch is a chop, and a touch
 * held and moved is the spoon. The first run is dinner, and hands its plate
 * to `onDinner` once, however it went; walking out hands over none, and the
 * dinner is made all the same. "Go again" after that is for fun.
 *
 * The frame round the game (start, pause, result) is a first version, to be
 * swapped for the shared games kit when it lands.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { COOKING_COPY, type CharacterId, type RecipeDef } from '@roomate/content';
import {
  canPlate,
  cookedPlate,
  seedFromString,
  type CookedPlate,
  type CookEvent,
  type CookState,
} from '@roomate/sim';
import { Button, ErrorState, IconButton, LoadingState, Surface } from '../../kit/index.ts';
import { Pause, X } from '../../ui/icons/index.ts';
import { cx } from '../../ui/cx.ts';
import { haptic } from '../../ui/haptics.ts';
import { ErrorBoundary } from '../../ui/ErrorBoundary.tsx';
import { useReducedMotion } from '../../ui/index.ts';
import { fadeSoundGain, loopSound, playSound } from '../../audio/index.ts';
import { ReadyMark } from './ReadyMark.tsx';
import { CookingResult } from './CookingResult.tsx';
import { CookingScene } from './CookingScene.tsx';
import { newCookFrame, type CookFrame } from './frame.ts';
import styles from './cooking.module.css';

/** Pixels of thumb from the middle of the pan to its edge. */
const THUMB_REACH = 62;
const POP_MS = 900;
/** The plate has its moment before anybody says anything. */
const RESULT_AFTER_MS = 1700;
const SIZZLE = 'griddleSizzle';

type Stage = 'loading' | 'ready' | 'playing' | 'paused' | 'done';

interface Pop {
  readonly id: number;
  readonly text: string;
  readonly good: boolean;
  readonly x: number;
  readonly y: number;
}

export interface CookingGameProps {
  readonly recipe: RecipeDef;
  /** Whether there is a flame under it. */
  readonly heated: boolean;
  /** How high the worktop is in this home, metres. */
  readonly worktopM: number;
  readonly characterId: CharacterId;
  /** What this run is, for its seed: the recipe and the day. */
  readonly runId: string;
  /** Dinner is made: the first plate, or null if he walked out. Called once; answers with what is said of it. */
  readonly onDinner: (plate: CookedPlate | null) => string | null;
  readonly onClose: () => void;
  /** The kitchen cannot be drawn on this device: dinner is made another way. */
  readonly onBroken: () => void;
}

export function CookingGame({
  recipe,
  heated,
  worktopM,
  characterId,
  runId,
  onDinner,
  onClose,
  onBroken,
}: CookingGameProps): React.JSX.Element {
  const calm = useReducedMotion();
  const [stage, setStage] = useState<Stage>('loading');
  const [round, setRound] = useState(0);
  const [pops, setPops] = useState<readonly Pop[]>([]);
  const [ready, setReady] = useState(false);
  const [end, setEnd] = useState<{ plate: CookedPlate; opinion: string | null } | null>(null);
  const served = useRef(false);
  const start = useMemo(
    () => newCookFrame(recipe, heated, worktopM, seedFromString(`${runId}:0`)),
    [recipe, heated, worktopM, runId],
  );
  const frame = useRef<CookFrame>(start);
  const drag = useRef<{ id: number; x: number; y: number; from: { x: number; y: number } } | null>(
    null,
  );
  const popId = useRef(0);

  useEffect(() => {
    frame.current.running = stage === 'playing';
    if (stage !== 'playing') drag.current = null;
  }, [stage, round]);

  /* For the browser specs, which play by what the pan is doing. Never in a build. */
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const page = window as Window & { cookFrame?: typeof frame };
    page.cookFrame = frame;
    return () => {
      delete page.cookFrame;
    };
  }, []);

  /* The pan is heard while it is on, and louder the more there is in it. */
  useEffect(() => {
    if (stage !== 'playing' || !heated) return undefined;
    loopSound(SIZZLE);
    const timer = window.setInterval(() => {
      const { state } = frame.current;
      const on = state.pieces.filter((one) => !one.over).length;
      fadeSoundGain(SIZZLE, Math.min(1, on / 12), 300);
      setReady(canPlate(state));
    }, 200);
    return () => {
      window.clearInterval(timer);
      fadeSoundGain(SIZZLE, 0, 400);
    };
  }, [stage, heated]);

  /* Looked away: dinner waits. */
  useEffect(() => {
    const away = (): void => {
      if (document.hidden) setStage((was) => (was === 'playing' ? 'paused' : was));
    };
    document.addEventListener('visibilitychange', away);
    return () => {
      document.removeEventListener('visibilitychange', away);
    };
  }, []);

  useEffect(() => {
    const down = (event: KeyboardEvent): void => {
      const key = event.key.toLowerCase();
      const now = frame.current;
      if (key === 'escape' || key === 'p') {
        setStage((was) => (was === 'playing' ? 'paused' : was === 'paused' ? 'playing' : was));
      } else if (key === ' ' && now.running) {
        if (!event.repeat) now.tap = true;
      } else if (key === 'enter' && now.running) now.plate = true;
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', down, true);
    return () => {
      window.removeEventListener('keydown', down, true);
    };
  }, []);

  const pop = useCallback((text: string, good: boolean, x: number, y: number) => {
    popId.current += 1;
    const id = popId.current;
    setPops((was) => [...was.slice(-2), { id, text, good, x, y }]);
    window.setTimeout(() => {
      setPops((was) => was.filter((one) => one.id !== id));
    }, POP_MS);
  }, []);

  const onEvent = useCallback(
    (event: CookEvent, x: number, y: number) => {
      switch (event.kind) {
        case 'cut':
          playSound('crate', { gain: 0.6 });
          haptic(event.run > 0 ? 'select' : 'tap');
          if (event.run > 1) pop(`${COOKING_COPY.even} x${String(event.run)}`, true, x, y);
          return;
        case 'board':
          playSound('crate', { gain: 0.4 });
          pop(COOKING_COPY.board, false, x, y);
          return;
        case 'paw':
          haptic('error');
          pop(COOKING_COPY.paw, false, x, y);
          return;
        case 'over':
          playSound('drip');
          haptic('warning');
          pop(COOKING_COPY.over, false, x, y);
          return;
        case 'burnt':
          haptic('warning');
          pop(COOKING_COPY.burnt, false, x, y);
          return;
        case 'gas':
          if (event.up) pop(COOKING_COPY.gas, false, x, y);
          return;
        case 'plated':
          playSound('putDown');
          if (event.smoke) pop(COOKING_COPY.smoke, false, x, y);
          return;
        case 'tip-in':
          return;
      }
    },
    [pop],
  );

  const finish = useCallback(
    (state: CookState) => {
      const plate = cookedPlate(state);
      const opinion = served.current ? null : onDinner(plate);
      served.current = true;
      haptic(plate.grade === 'poor' ? 'error' : 'goal');
      setReady(false);
      setStage('done');
      window.setTimeout(() => {
        setEnd({ plate, opinion });
      }, RESULT_AFTER_MS);
    },
    [onDinner],
  );

  const again = (): void => {
    const next = round + 1;
    /* He is already up on the stool for this one. */
    const up = frame.current.sinceStart;
    frame.current = newCookFrame(
      recipe,
      heated,
      worktopM,
      seedFromString(`${runId}:${String(next)}`),
    );
    frame.current.sinceStart = up;
    setRound(next);
    setEnd(null);
    setStage('playing');
  };

  const leave = (): void => {
    if (!served.current) onDinner(null);
    served.current = true;
    onClose();
  };

  return (
    <Surface ground="ink" className={styles.game} testId="cooking-game">
      <div
        className={styles.glass}
        data-testid="cooking-glass"
        onPointerDown={(event) => {
          if (stage !== 'playing') return;
          event.currentTarget.setPointerCapture(event.pointerId);
          frame.current.tap = true;
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            from: { ...frame.current.thumb },
          };
        }}
        onPointerMove={(event) => {
          const was = drag.current;
          if (was === null || was.id !== event.pointerId) return;
          let x = was.from.x + (event.clientX - was.x) / THUMB_REACH;
          let y = was.from.y + (event.clientY - was.y) / THUMB_REACH;
          const out = Math.hypot(x, y);
          if (out > 1) {
            /* Past the rim the thumb's own middle comes along, so turning back answers at once. */
            x /= out;
            y /= out;
            drag.current = { id: was.id, x: event.clientX, y: event.clientY, from: { x, y } };
          }
          frame.current.thumb = { x, y };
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
                title={COOKING_COPY.broken}
                retryLabel={COOKING_COPY.onPaper}
                onRetry={onBroken}
              />
            </div>
          }
        >
          <Canvas
            className={cx(styles.canvas, stage !== 'loading' && styles.shown)}
            dpr={[1, 2]}
            shadows="percentage"
            gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.05 }}
            onCreated={({ gl }) => {
              if (import.meta.env.DEV) (window as Window & { cookGl?: typeof gl }).cookGl = gl;
            }}
            camera={{ fov: 32, near: 0.3, far: 30, position: [0, 3, 4] }}
          >
            <ReadyMark
              onReady={() => {
                setStage((was) => (was === 'loading' ? 'ready' : was));
              }}
            >
              <CookingScene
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
          <LoadingState label={COOKING_COPY.loading} testId="cooking-loading" />
        </div>
      ) : null}

      {stage === 'ready' || stage === 'playing' ? (
        <header className={styles.top}>
          <span className={styles.name}>{recipe.name}</span>
          <IconButton
            icon={stage === 'ready' ? X : Pause}
            label={stage === 'ready' ? COOKING_COPY.leave : COOKING_COPY.pause}
            variant="secondary"
            onClick={() => {
              if (stage === 'ready') onClose();
              else setStage('paused');
            }}
            testId="cooking-pause"
          />
        </header>
      ) : null}

      <div className={styles.pops} aria-hidden>
        {pops.map((one) => (
          <span
            key={one.id}
            className={cx(styles.pop, one.good ? styles.good : styles.bad)}
            style={{ left: one.x, top: one.y }}
          >
            {one.text}
          </span>
        ))}
      </div>

      {stage === 'ready' ? (
        <footer className={styles.foot}>
          <span className={styles.groove} aria-hidden>
            <span className={cx(styles.puck, heated ? styles.round : styles.beat)} />
          </span>
          <p className={styles.how}>{heated ? COOKING_COPY.how : COOKING_COPY.howCold}</p>
          <Button
            variant="primary"
            size="l"
            block
            onClick={() => {
              setStage('playing');
            }}
            testId="cooking-start"
          >
            {heated ? COOKING_COPY.start : COOKING_COPY.startCold}
          </Button>
        </footer>
      ) : null}

      {stage === 'playing' && ready ? (
        <footer className={styles.foot}>
          <Button
            variant="primary"
            size="l"
            onClick={() => {
              frame.current.plate = true;
            }}
            testId="cooking-plate"
          >
            {COOKING_COPY.plate}
          </Button>
        </footer>
      ) : null}

      {stage === 'paused' ? (
        <div className={styles.over}>
          <section className={styles.card} role="dialog" aria-label={COOKING_COPY.paused}>
            <h2 className={styles.title}>{COOKING_COPY.paused}</h2>
            <Button
              variant="primary"
              size="l"
              block
              onClick={() => {
                setStage('playing');
              }}
              testId="cooking-resume"
            >
              {COOKING_COPY.carryOn}
            </Button>
            <Button variant="quiet" block onClick={leave} testId="cooking-leave">
              {COOKING_COPY.leave}
            </Button>
          </section>
        </div>
      ) : null}

      {end === null ? null : (
        <div className={cx(styles.over, styles.clear)}>
          <CookingResult
            plate={end.plate}
            opinion={end.opinion}
            heated={heated}
            practice={round > 0}
            onAgain={again}
            onDone={onClose}
          />
        </div>
      )}
    </Surface>
  );
}
