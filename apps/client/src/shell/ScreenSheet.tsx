import type { ReactNode } from 'react';
import { SheetHandle, cx } from '../ui/index.ts';
import { SubHeader } from '../screens/SubHeader.tsx';
import { WorldBackdrop } from './WorldBackdrop.tsx';
import { useWorldPhase } from './useWorldPhase.ts';
import { Press } from './Press.tsx';
import styles from './ScreenSheet.module.css';

export interface ScreenSheetProps {
  readonly title: string;
  readonly onBack: () => void;
  readonly children: ReactNode;
  /** Whatever stands on the right of the header: a count, the purse. */
  readonly right?: ReactNode;
  /**
   * The shell's rail (a `TabBar`). Drawn only from 1180 px wide; on a phone
   * or a tablet the back key and the phone are the navigation, and the rail
   * would cost a tenth of the width for doors the player already has.
   */
  readonly rail?: ReactNode;
  /** How much of the screen the sheet takes: `regular` or `wide`. */
  readonly size?: 'regular' | 'wide';
  /** A bar under the scrolling content, for this screen's one action. */
  readonly footer?: ReactNode;
  /** The sheet's finish: the night kit, or the phone's light paper. */
  readonly finish?: 'night' | 'light';
  readonly testId?: string;
  /**
   * Draw the flat's still behind the sheet. Off when the sheet opens over
   * the live flat itself (the cupboards at the cooker), which is the world.
   */
  readonly backdrop?: boolean;
}

/**
 * The one page frame (critique A-5, DECISIONS 14 December A-1): every
 * screen below Home is a sheet over the dimmed world with the back key in
 * its header: on the bottom edge held upright, with a handle to pull it
 * shut, and on the right edge of a window wider than it is tall.
 *
 * - **The world stays visible.** The left of the screen is the world at
 *   its own hour; a tap there is the same as the back key.
 * - **One frame.** Header with back, a scrolling body that fades at its
 *   foot, an optional footer bar. Every screen that uses it matches.
 * - **The rail** sits on the left edge over the world, from 1180 px only.
 *
 * Lane 25's families drop in here: the back key, the sheet's entrance and
 * exit timing, and the night grade.
 */
export function ScreenSheet({
  title,
  onBack,
  children,
  right,
  rail,
  size = 'regular',
  footer,
  finish = 'night',
  testId,
  backdrop = true,
}: ScreenSheetProps): React.JSX.Element {
  const phase = useWorldPhase();

  return (
    <div className={styles.frame} data-testid={testId} data-phase={phase}>
      {backdrop ? <WorldBackdrop phase={phase} /> : null}
      {/* The world itself is the way back: a tap on it closes the sheet. */}
      <Press className={styles.scrim} onClick={onBack} decorative testId="sheet-scrim" />
      {rail === undefined ? null : <nav className={styles.rail}>{rail}</nav>}
      <section
        className={cx(
          styles.sheet,
          size === 'wide' && styles.wide,
          finish === 'light' && styles.light,
        )}
        aria-label={title}
      >
        <SheetHandle onClose={onBack} />
        <SubHeader title={title} onBack={onBack} right={right} />
        <div className={styles.body}>
          <div className={styles.inner}>{children}</div>
        </div>
        {footer === undefined ? null : <div className={styles.footer}>{footer}</div>}
      </section>
    </div>
  );
}
