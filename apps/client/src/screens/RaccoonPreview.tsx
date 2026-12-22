import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterBuild, CharacterId, Outfit } from '@roomate/content';
import { cx, ErrorBoundary, RaccoonMark } from '../ui/index.ts';
import type { StageClip, StageStats, StageTurn } from '../scene/studio/RaccoonStage.tsx';
import styles from './RaccoonPreview.module.css';

/** Three.js and the GLB stay out of the boot chunk until a screen asks. */
const RaccoonStage = lazy(async () => {
  const module = await import('../scene/studio/RaccoonStage.tsx');
  return { default: module.RaccoonStage };
});

/** Pixels dragged that count as a full turn of the raccoon. */
const DRAG_PER_TURN = 260;

export interface RaccoonPreviewProps {
  readonly characterId: CharacterId;
  /** Plays the idle clip. A card that is not selected can stand still. */
  readonly animated?: boolean;
  /** Drag left and right to turn the raccoon round. */
  readonly interactive?: boolean;
  /** Height of the stage in pixels; the width comes from the container. */
  readonly height: number;
  /**
   * Take whatever height the parent flex column has spare, with `height` as
   * the floor. A stage that grows is how the Create step fills a tall phone.
   */
  readonly grow?: boolean;
  /** Which clip loops. Idle unless the character test says otherwise. */
  readonly clip?: StageClip;
  /** Turn the raccoon to this angle, in radians. Drag overrides it. */
  readonly turnTo?: number;
  /**
   * Rock slowly between two three-quarter views. Off where the raccoon has to
   * look the player in the eye — the creator, whose founder note was "face
   * front, head visible".
   */
  readonly rock?: boolean;
  /** Height and build, as the player has set them. */
  readonly build?: CharacterBuild | undefined;
  /**
   * What the raccoon has on, so a preview shows the cap the player just
   * bought rather than a bare head while the screen claims otherwise.
   */
  readonly worn?: Outfit | undefined;
  readonly onStats?: ((stats: StageStats) => void) | undefined;
  /**
   * What stands in while the model loads. The drawn raccoon suits the title
   * screen; a small preview inside a sheet waits empty instead, so two
   * different raccoons are never on screen at once.
   */
  readonly placeholder?: 'drawn' | 'none';
  readonly testId?: string;
}

/**
 * The live raccoon as a screen uses it: lazy, with a skeleton while the model
 * loads and the flat mark if it will not load at all.
 */
export function RaccoonPreview({
  characterId,
  animated = true,
  interactive = false,
  height,
  grow = false,
  clip = 'idle',
  turnTo,
  rock = true,
  build,
  worn,
  onStats,
  placeholder = 'drawn',
  testId,
}: RaccoonPreviewProps): React.JSX.Element {
  const turn = useRef<StageTurn>({ yaw: 0, dragging: false });
  /*
   * The model can land seconds after the stage's chunk, and the canvas is
   * empty until it does. The drawn raccoon stays under the canvas until the
   * stage reports the model in (its stats), so a slow phone never shows an
   * empty pool of light.
   */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
  }, [characterId]);
  const stats = useCallback(
    (value: StageStats) => {
      onStats?.(value);
      /*
       * The model is in, but its first frame is drawn on the next frames
       * (shaders compile on the first draw). Two frames later the canvas
       * has painted him, and only then does the drawn raccoon step aside.
       */
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setReady(true);
        });
      });
    },
    [onStats],
  );
  const origin = useRef(0);
  const startYaw = useRef(0);

  useEffect(() => {
    if (turnTo !== undefined) turn.current.yaw = turnTo;
  }, [turnTo]);

  const fallback =
    placeholder === 'none' ? null : (
      <span className={styles.flat}>
        <RaccoonMark characterId={characterId} variant="body" size={Math.round(height * 0.8)} />
      </span>
    );

  return (
    <div
      className={cx(styles.stage, interactive && styles.grab, grow && styles.grow)}
      style={grow ? { minHeight: `${String(height)}px` } : { height: `${String(height)}px` }}
      data-testid={testId}
      data-ready={ready ? 'yes' : 'no'}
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
          }
        : {})}
    >
      {ready ? null : (
        <div className={cx(styles.layer, styles.under)} aria-hidden="true">
          {fallback}
        </div>
      )}
      <div className={styles.layer}>
        <ErrorBoundary fallback={fallback} resetKey={characterId}>
          {/*
            The same drawn raccoon the error path falls back to, rather than
            a grey bar. On the title screen the stage stands over a dark
            blurred flat, where a `Skeleton` is invisible: the first screen
            of the game showed an empty pool of light with a contact shadow
            and nothing standing in it until the model and its chunk landed.
            Now a raccoon is there from the first frame and the lit one
            fades up over him.
          */}
          <Suspense fallback={fallback}>
            {/*
              The raccoon fades up rather than appearing. The chunk and the
              model land in one frame, so without this the skeleton cuts
              straight to a lit canvas, which reads as a jump on the title
              screen where he is the only moving thing.
            */}
            <div className={styles.reveal}>
              <RaccoonStage
                characterId={characterId}
                animated={animated}
                clip={clip}
                turn={turn}
                rock={rock}
                {...(build === undefined ? {} : { build })}
                {...(worn === undefined ? {} : { worn })}
                onStats={stats}
              />
            </div>
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}
