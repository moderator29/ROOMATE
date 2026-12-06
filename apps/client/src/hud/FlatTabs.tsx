/**
 * The in-flat tab bar from the HUD board.
 *
 * On an iPad or a desktop it sits along the bottom, where there is room for
 * it. On a phone the bottom belongs to the thumb stick and the action
 * cluster, so the same seven live behind one 44 px button in the top row and
 * open as a sheet — the founder's note was that the in-flat interface is too
 * big on a phone, and a bar across the bottom is the biggest thing there is.
 *
 * Tabs whose rooms are not built yet answer in the flat's own voice. None of
 * them says "coming soon".
 */

import { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { FLAT_TAB_LINES, t } from '@roomate/content';
import { MenuRow, ROOM_QUERY, Sheet, TabBar, useMediaQuery, tap } from '../ui/index.ts';
import { FLAT_TABS } from '../screens/navigation.tsx';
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
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);

  const line = open === null ? undefined : FLAT_TAB_LINES[open];
  const label = FLAT_TABS.find((tab) => tab.id === open)?.label ?? '';

  const choose = (id: string): void => {
    setMenu(false);
    setOpen(id === 'home' ? null : id);
  };

  if (wide !== (place === 'bottom')) return null;

  return (
    <>
      {wide ? (
        <div className={styles.tabs}>
          <TabBar
            items={FLAT_TABS}
            activeId={open ?? 'home'}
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
            subtitle={FLAT_TAB_LINES[tab.id] ?? ''}
            tone={TONES[index % TONES.length] ?? 'gold'}
            onClick={() => {
              choose(tab.id);
            }}
            testId={`flat-tab-${tab.id}`}
          />
        ))}
      </Sheet>

      <Sheet
        open={open !== null}
        title={label}
        onClose={() => {
          setOpen(null);
        }}
        testId="flat-tab-sheet"
      >
        <p className={styles.sheetLine}>{line}</p>
      </Sheet>
    </>
  );
}
