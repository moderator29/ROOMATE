import { FlowMark } from './FlowMark.tsx';
import styles from './SceneLoading.module.css';

/**
 * What fills the screen while the 3D bundle arrives. Never a blank frame.
 * It is the same surface and mark as the game-reveal veil, so the hand-over
 * from loading to the veil has no seam (IDENTITY.md §5).
 */
export function SceneLoading(): React.JSX.Element {
  return (
    <div className={styles.loading} data-testid="scene-loading" role="status">
      <FlowMark />
    </div>
  );
}
