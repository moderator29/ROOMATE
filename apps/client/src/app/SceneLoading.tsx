import { FlowMark } from './FlowMark.tsx';
import styles from './SceneLoading.module.css';

/**
 * What fills the screen while the 3D bundle arrives (FRONTEND-INVENTORY
 * 1.2). Never a blank frame. It is the loading identity, the same one the
 * boot card wears: the night, the mark and a running hairline. It is also
 * exactly the flow veil the game reveal lifts (IDENTITY.md §5), so the trip
 * from the title into the world reads as one hand-over rather than a
 * spinner on black. The hairline does not pretend to measure anything; the
 * bundle gives no progress to measure.
 */
export function SceneLoading(): React.JSX.Element {
  return (
    <div className={styles.loading} data-testid="scene-loading" role="status" aria-live="polite">
      <FlowMark />
    </div>
  );
}
