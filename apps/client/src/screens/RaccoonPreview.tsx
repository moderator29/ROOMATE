import { lazy, Suspense, useRef } from 'react';
import type { CharacterId } from '@roomate/content';
import { ErrorBoundary, RaccoonMark, Skeleton } from '../ui/index.ts';
import type { StageTurn } from './RaccoonStage.tsx';
import styles from './RaccoonPreview.module.css';

/** Three.js and the GLB stay out of the boot chunk until a screen asks. */
const RaccoonStage = lazy(async () => {
  const module = await import('./RaccoonStage.tsx');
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
  testId,
}: RaccoonPreviewProps): React.JSX.Element {
  const turn = useRef<StageTurn>({ yaw: 0, dragging: false });
  const origin = useRef(0);
  const startYaw = useRef(0);

  const fallback = (
    <span className={styles.flat}>
      <RaccoonMark characterId={characterId} variant="body" size={Math.round(height * 0.8)} />
    </span>
  );

  return (
    <div
      className={interactive ? `${styles.stage} ${styles.grab}` : styles.stage}
      style={{ height: `${String(height)}px` }}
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
          }
        : {})}
    >
      <ErrorBoundary fallback={fallback} resetKey={characterId}>
        <Suspense fallback={<Skeleton height={height} />}>
          <RaccoonStage characterId={characterId} animated={animated} turn={turn} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
