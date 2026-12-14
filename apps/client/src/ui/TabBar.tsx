import { t } from '@roomate/content';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { MoreHorizontal } from './icons/index.ts';
import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import { useIsRoomy, useIsShort, useIsWide } from './useMediaQuery.ts';
import { Sheet } from './Sheet.tsx';
import { MenuRow } from './MenuRow.tsx';
import styles from './TabBar.module.css';

export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly icon: ReactNode;
}

export interface TabBarProps {
  readonly items: readonly TabItem[];
  /**
   * The tab the player is on, or nothing when the screen is not one of them.
   *
   * It was required, so a screen that is not a tab — the wardrobe, the map,
   * the pockets, the events, a place — had to name one anyway, and five of
   * them named Home. The rail then lit Home while the player was standing in
   * the wardrobe, which is the rail telling them where they are not.
   */
  readonly activeId?: string;
  readonly onSelect: (id: string) => void;
  /**
   * `auto` lets the bar become a side rail once the window is wide, which is
   * what the shell wants. `bar` keeps it a horizontal bar at every size, for
   * a page that shows the component inside its own layout.
   */
  readonly layout?: 'auto' | 'bar';
  readonly testId?: string;
}

/** How many tabs fit across a 360px phone before the labels start to clip. */
const PHONE_TAB_LIMIT = 5;

/**
 * The bottom bar. The home shell passes four items, the flat passes seven;
 * on a phone anything past the fifth moves into a More sheet so no label is
 * ever squeezed below the readable size.
 */
export function TabBar({
  items,
  activeId,
  onSelect,
  layout = 'auto',
  testId,
}: TabBarProps): React.JSX.Element {
  const wide = useIsWide();
  /*
   * Sideways on a phone the bar becomes a rail for the opposite reason to a
   * laptop: not because there are no thumbs, but because 390 pixels of
   * height cannot spare 90 of them to a bar lying across the bottom.
   */
  const short = useIsShort();
  const rail = (useIsRoomy() || short) && layout === 'auto';
  const [moreOpen, setMoreOpen] = useState(false);

  const overflows = !wide && items.length > PHONE_TAB_LIMIT;
  const visible = overflows ? items.slice(0, PHONE_TAB_LIMIT - 1) : items;
  const hidden = overflows ? items.slice(PHONE_TAB_LIMIT - 1) : [];
  const hiddenIsActive = hidden.some((item) => item.id === activeId);

  const choose = (id: string): void => {
    feedback('select');
    setMoreOpen(false);
    onSelect(id);
  };

  return (
    <>
      <nav
        className={cx(styles.bar, rail && styles.rail, rail && short && styles.railShort)}
        aria-label={t('kit.tabs.main')}
        data-testid={testId}
      >
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cx(styles.tab, item.id === activeId && styles.active)}
            aria-current={item.id === activeId ? 'page' : undefined}
            onClick={() => {
              choose(item.id);
            }}
            data-testid={`tab-${item.id}`}
          >
            <span className={styles.icon} aria-hidden="true">
              {item.icon}
            </span>
            <span className={styles.label}>{item.label}</span>
          </button>
        ))}

        {overflows ? (
          <button
            type="button"
            className={cx(styles.tab, hiddenIsActive && styles.active)}
            onClick={() => {
              setMoreOpen(true);
            }}
            data-testid="tab-more"
          >
            <span className={styles.icon} aria-hidden="true">
              <MoreHorizontal size={22} strokeWidth={2.4} />
            </span>
            <span className={styles.label}>{t('tab.more')}</span>
          </button>
        ) : null}
      </nav>

      <Sheet
        open={moreOpen}
        title={t('kit.tabs.more')}
        onClose={() => {
          setMoreOpen(false);
        }}
      >
        <div className={styles.more}>
          {hidden.map((item) => (
            <MenuRow
              key={item.id}
              title={item.label}
              subtitle={item.id === activeId ? t('action.here') : t('action.open')}
              icon={item.icon}
              tone="violet"
              onClick={() => {
                choose(item.id);
              }}
            />
          ))}
        </div>
      </Sheet>
    </>
  );
}
