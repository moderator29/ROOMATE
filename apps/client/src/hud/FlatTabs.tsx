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
import { FLAT_TAB_LINES } from '@roomate/content';
import { MenuRow, Sheet, TabBar, useIsWide, tap } from '../ui/index.ts';
import { FLAT_TABS } from '../screens/navigation.tsx';
import { cx } from '../ui/cx.ts';
import styles from './hud.module.css';

/** The row colours cycle, as they do on the home screen's menu. */
const TONES = ['gold', 'violet', 'jade', 'coral'] as const;

export function FlatTabs(): React.JSX.Element {
  const wide = useIsWide();
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);

  const line = open === null ? undefined : FLAT_TAB_LINES[open];
  const label = FLAT_TABS.find((tab) => tab.id === open)?.label ?? '';

  const choose = (id: string): void => {
    setMenu(false);
    setOpen(id === 'home' ? null : id);
  };

  return (
    <>
      {wide ? (
        <div className={styles.tabs}>
          <TabBar
            items={FLAT_TABS}
            activeId={open ?? 'home'}
            onSelect={choose}
            testId="flat-tabs"
          />
        </div>
      ) : (
        <button
          type="button"
          className={cx(styles.iconButton, styles.tabsButton)}
          aria-label="Menu"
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
        title="Where to"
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
