/**
 * The in-flat tab bar from the HUD board.
 *
 * On an iPad or a desktop it sits along the bottom, where there is room for
 * it. On a phone the bottom belongs to the thumb stick and the action
 * cluster, so the same seven live behind one 44 px button in the top row and
 * open as a sheet — the founder's note was that the in-flat interface is too
 * big on a phone, and a bar across the bottom is the biggest thing there is.
 *
 * Every tab opens its screen. It did not use to: this component kept a
 * sheet of its own and printed a one-line joke into it, while the Shop, the
 * Inventory, the Map, the Friends list, the Ranks and the Events screens —
 * all of them built, all of them on routes that worked — sat behind it
 * unreachable. A door that opens onto a joke is worse than no door, because
 * it reads as the finished thing.
 */

import { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { FLAT_TAB_SUBTITLES, t } from '@roomate/content';
import { MenuRow, ROOM_QUERY, Sheet, TabBar, useMediaQuery, tap } from '../ui/index.ts';
import { FLAT_TABS } from '../screens/navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { cx } from '../ui/cx.ts';
import styles from './hud.module.css';

/** The row colours cycle, as they do on the home screen's menu. */
const TONES = ['gold', 'violet', 'jade', 'coral'] as const;

/*
 * Where the bar actually fits: the shell's room breakpoint, not its 768px
 * one. Between the thumb stick and the action cluster a flat bottom bar
 * loses 350px before the first tab, and seven labels in what is left of an
 * iPad in portrait wrap into two lines each. Below this the compact button
 * in the top row is the better interface.
 */

export interface FlatTabsProps {
  /**
   * Where this instance belongs. The HUD mounts both: the top one draws the
   * button on a narrow screen, the bottom one draws the bar on a wide one,
   * and each stands down when it is not that screen's turn.
   */
  readonly place: 'top' | 'bottom';
}

export function FlatTabs({ place }: FlatTabsProps): React.JSX.Element | null {
  const wide = useMediaQuery(ROOM_QUERY);
  const [menu, setMenu] = useState(false);
  const go = useRouter((state) => state.go);

  /*
   * `home` is the flat itself, so it closes the sheet and leaves you where
   * you are. Every other tab is a route; a tab whose id is not one would be
   * a tab with nothing behind it, which this project does not draw.
   */
  const choose = (id: string): void => {
    setMenu(false);
    if (id === 'home') return;
    if (isRoute(id)) go(id);
  };

  if (wide !== (place === 'bottom')) return null;

  return (
    <>
      {wide ? (
        <div className={styles.tabs}>
          <TabBar
            items={FLAT_TABS}
            activeId="home"
            onSelect={choose}
            layout="bar"
            testId="flat-tabs"
          />
        </div>
      ) : (
        <button
          type="button"
          className={cx(styles.iconButton, styles.tabsButton)}
          aria-label={t('hud.tabs.menu')}
          onClick={() => {
            tap();
            setMenu(true);
          }}
          data-testid="flat-tabs-button"
        >
          <LayoutGrid size={20} aria-hidden />
        </button>
      )}

      <Sheet
        open={menu}
        title={t('hud.tabs.where')}
        onClose={() => {
          setMenu(false);
        }}
        testId="flat-tabs-sheet"
      >
        {FLAT_TABS.filter((tab) => tab.id !== 'home').map((tab, index) => (
          <MenuRow
            key={tab.id}
            icon={tab.icon}
            title={tab.label}
            subtitle={FLAT_TAB_SUBTITLES[tab.id] ?? ''}
            tone={TONES[index % TONES.length] ?? 'gold'}
            onClick={() => {
              choose(tab.id);
            }}
            testId={`flat-tab-${tab.id}`}
          />
        ))}
      </Sheet>
    </>
  );
}
