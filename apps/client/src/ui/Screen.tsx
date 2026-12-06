import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import styles from './Screen.module.css';

export interface ScreenProps {
  readonly children: ReactNode;
  /** Usually a TopBar. Fixed above the scrolling content. */
  readonly header?: ReactNode;
  /** An action bar for this one screen. Fixed below the scrolling content. */
  readonly footer?: ReactNode;
  /**
   * The shell's navigation, which is the same on every screen that has it.
   * A thumb bar under the content on a phone; a rail down the left once the
   * window is wide, because a laptop has no thumbs.
   */
  readonly nav?: ReactNode;
  /** Sits behind everything, full bleed: the night city, for instance. */
  readonly background?: ReactNode;
  /** Let the content run wider than the standard column on big screens. */
  readonly wide?: boolean;
  /**
   * Lay the children out in two columns once there is room for them, for a
   * screen that is a short stack of panels rather than one long list.
   */
  readonly split?: boolean;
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
  nav,
  background,
  wide = false,
  split = false,
  centred = false,
  fill = false,
  testId,
}: ScreenProps): React.JSX.Element {
  return (
    <div
      className={cx(
        styles.screen,
        wide && styles.wide,
        split && styles.split,
        nav !== undefined && styles.hasNav,
      )}
      data-testid={testId}
    >
      {background}
      {header === undefined ? null : <div className={styles.header}>{header}</div>}
      <main
        className={cx(
          styles.main,
          centred && styles.centred,
          fill && styles.fill,
          !header && styles.noHeader,
          footer === undefined && nav === undefined && styles.noFooter,
        )}
      >
        <div className={cx(styles.inner, fill && styles.innerFill)}>{children}</div>
      </main>
      {footer === undefined ? null : <div className={styles.footer}>{footer}</div>}
      {nav === undefined ? null : <div className={cx(styles.footer, styles.nav)}>{nav}</div>}
    </div>
  );
}
