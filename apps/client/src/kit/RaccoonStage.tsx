import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BARE,
  equip,
  getCharacter,
  type CharacterBuild,
  type CharacterId,
  type Outfit,
} from '@roomate/content';
import { cx } from '../ui/cx.ts';
import { ErrorBoundary } from '../ui/ErrorBoundary.tsx';
import { RaccoonMark } from '../ui/RaccoonMark.tsx';
import type { StageClip, StageTurn } from '../scene/studio/RaccoonStage.tsx';
import { Progress } from './Progress.tsx';
import type { Ground } from './Surface.tsx';
import styles from './RaccoonStage.module.css';

/** three.js and the model stay out of the first load until a screen asks. */
const Studio = lazy(async () => {
  const module = await import('../scene/studio/RaccoonStage.tsx');
  return { default: module.RaccoonStage };
});

/** Pixels dragged that count as a full turn of the raccoon. */
const DRAG_PER_TURN = 260;
/** Radians one press of an arrow key turns him. */
const KEY_TURN = Math.PI / 8;

export type RaccoonPose = StageClip;

/** Rendered only when the studio has thrown: tells the stage to stop waiting. */
function Failed({ onFail }: { readonly onFail: () => void }): null {
  useEffect(onFail, [onFail]);
  return null;
}

export interface RaccoonStageProps {
  readonly characterId: CharacterId;
  /** Who this is, read out and shown while he loads: "Biscuit". */
  readonly name: string;
  /** Item ids he has on. One per slot; a later id replaces an earlier one. */
  readonly worn?: readonly string[] | undefined;
  /** The ground the stage stands on. Daylight unless told otherwise. */
  readonly ground?: Ground;
  /**
   * Stand him on the ground's own set: a sweep of light and a lit floor in
   * the interface's palette. Off where the screen itself is the backdrop.
   */
  readonly plate?: boolean;
  /** Hold him on one frame: no idle, no blink. For a still picture or a measurement. */
  readonly still?: boolean;
  /** Drag, or the arrow keys, turn him round. */
  readonly interactive?: boolean;
  readonly pose?: RaccoonPose;
  /** Turn him to this angle, in radians. A drag takes over from it. */
  readonly facing?: number | undefined;
  /** Height and build, as the player set them. */
  readonly build?: CharacterBuild | undefined;
  /** Layout only: the stage fills whatever box this gives it. */
  readonly className?: string | undefined;
  readonly testId?: string | undefined;
}

/**
 * The one raccoon the interface shows: the real model, lit and posed, in
 * character creation, the wardrobe, a shop's try-on and the profile alike.
 *
 * It fills its container, so the screen decides how big he is. Until the
 * model lands, his rendered portrait stands in the same place with a running
 * bar under it, and the lit raccoon fades up over that: never an empty box.
 * If the model cannot load at all, the portrait is simply what stays.
 *
 * One canvas, and it stops drawing while the stage is scrolled out of view
 * or the tab is hidden.
 */
export function RaccoonStage({
  characterId,
  name,
  worn,
  ground = 'day',
  plate = true,
  still: held = false,
  interactive = true,
  pose = 'idle',
  facing,
  build,
  className,
  testId,
}: RaccoonStageProps): React.JSX.Element {
  const box = useRef<HTMLDivElement | null>(null);
  const turn = useRef<StageTurn>({ yaw: facing ?? 0, dragging: false });
  const origin = useRef(0);
  const startYaw = useRef(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => {
    setFailed(true);
  }, []);
  /* A raccoon with no model yet, or one that will not load: the portrait stays. */
  const still = failed || getCharacter(characterId).model === null;
  const [inView, setInView] = useState(true);
  const [height, setHeight] = useState(320);

  const outfit = useMemo<Outfit>(() => (worn ?? []).reduce(equip, BARE), [worn]);

  useEffect(() => {
    setReady(false);
    setFailed(false);
  }, [characterId]);

  useEffect(() => {
    if (facing !== undefined) turn.current.yaw = facing;
  }, [facing]);

  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    const seen = new IntersectionObserver(([entry]) => {
      setInView(entry?.isIntersecting ?? true);
    });
    const sized = new ResizeObserver(([entry]) => {
      if (entry !== undefined) setHeight(Math.round(entry.contentRect.height));
    });
    seen.observe(element);
    sized.observe(element);
    return () => {
      seen.disconnect();
      sized.disconnect();
    };
  }, []);

  /* The model is in, but its first frame is drawn on the next ones (shaders
   * compile on the first draw). Two frames later the canvas has painted him,
   * and only then does the portrait step aside. */
  const landed = useCallback(() => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setReady(true);
      });
    });
  }, []);

  const portrait = (
    <span className={styles.portrait}>
      <RaccoonMark
        characterId={characterId}
        variant="body"
        size={Math.max(80, Math.round((height * 0.78) / 1.45))}
      />
    </span>
  );

  return (
    <div
      ref={box}
      className={cx(styles.stage, plate && styles.plate, interactive && styles.grab, className)}
      data-rm={ground}
      data-ready={ready}
      role="img"
      aria-label={name}
      tabIndex={interactive ? 0 : undefined}
      data-testid={testId}
      {...(interactive
        ? {
            onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              origin.current = event.clientX;
              startYaw.current = turn.current.yaw;
              turn.current.dragging = true;
            },
            onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
              if (!turn.current.dragging) return;
              const moved = event.clientX - origin.current;
              turn.current.yaw = startYaw.current + (moved / DRAG_PER_TURN) * Math.PI * 2;
            },
            onPointerUp: () => {
              turn.current.dragging = false;
            },
            onPointerCancel: () => {
              turn.current.dragging = false;
            },
            onKeyDown: (event: React.KeyboardEvent) => {
              if (event.key === 'ArrowLeft') turn.current.yaw -= KEY_TURN;
              else if (event.key === 'ArrowRight') turn.current.yaw += KEY_TURN;
            },
          }
        : {})}
    >
      {ready ? null : <div className={styles.layer}>{portrait}</div>}
      <div className={styles.layer}>
        <ErrorBoundary fallback={<Failed onFail={fail} />} resetKey={characterId}>
          <Suspense fallback={null}>
            <div className={cx(styles.lit, ready && styles.litIn)}>
              <Studio
                characterId={characterId}
                animated={inView && !held}
                clip={pose}
                turn={turn}
                rock={false}
                worn={outfit}
                onStats={landed}
                set={plate ? ground : undefined}
                {...(build === undefined ? {} : { build })}
              />
            </div>
          </Suspense>
        </ErrorBoundary>
      </div>
      {ready || still ? null : (
        <div className={styles.wait}>
          <Progress label={name} bare />
        </div>
      )}
    </div>
  );
}
