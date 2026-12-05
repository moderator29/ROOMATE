import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import styles from './Screen.module.css';

export interface ScreenProps {
  readonly children: ReactNode;
  /** Usually a TopBar. Fixed above the scrolling content. */
  readonly header?: ReactNode;
  /** Usually a TabBar. Fixed below the scrolling content. */
  readonly footer?: ReactNode;
  /** Sits behind everything, full bleed: the night city, for instance. */
  readonly background?: ReactNode;
  /** Let the content run wider than the standard column on big screens. */
  readonly wide?: boolean;
  /** Centre the content in the screen, for a single card with nothing else. */
  readonly centred?: boolean;
  /**
   * Let the content stretch down into the whole scroll area instead of
   * stacking at the top. A step that owns the viewport uses this so the
   * screen never ends in a band of empty colour.
   */
  readonly fill?: boolean;
  readonly testId?: string;
}

/** The frame every shell screen is built in. */
export function Screen({
  children,
  header,
  footer,
  background,
  wide = false,
  centred = false,
  fill = false,
  testId,
}: ScreenProps): React.JSX.Element {
  return (
    <div className={cx(styles.screen, wide && styles.wide)} data-testid={testId}>
      {background}
      {header === undefined ? null : <div className={styles.header}>{header}</div>}
      <main
        className={cx(
          styles.main,
          centred && styles.centred,
          fill && styles.fill,
          !header && styles.noHeader,
          !footer && styles.noFooter,
        )}
      >
        <div className={cx(styles.inner, fill && styles.innerFill)}>{children}</div>
      </main>
      {footer === undefined ? null : <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
