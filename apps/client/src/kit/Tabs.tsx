import { useRef } from 'react';
import { t } from '@roomate/content';
import { Check, type IconComponent } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { feedback } from '../ui/feedback.ts';
import { Icon } from './Icon.tsx';
import styles from './Tabs.module.css';

export interface TabItem<Id extends string> {
  readonly id: Id;
  readonly label: string;
  readonly icon?: IconComponent | undefined;
  readonly disabled?: boolean | undefined;
  /** A step already dealt with: a small tick before its word. */
  readonly done?: boolean | undefined;
}

/** The most sections one set may hold. A sixth is a sign to regroup. */
export const MAX_TABS = 5;

export interface TabsProps<Id extends string> {
  /** Two to five. More than five is refused: regroup the screen instead. */
  readonly items: readonly TabItem<Id>[];
  readonly value: Id;
  readonly onChange: (id: Id) => void;
  /** Names the set for a screen reader: "Wardrobe sections". */
  readonly label: string;
  readonly testId?: string | undefined;
}

/** How far a key moves along a set of `count` from position `at`. */
function keyStep(key: string, at: number, count: number): number {
  if (key === 'ArrowRight' || key === 'ArrowDown') return 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return -1;
  if (key === 'Home') return -at;
  if (key === 'End') return count - 1 - at;
  return 0;
}

/**
 * Arrows move along the set, Home and End jump to its ends, and only the
 * picked one is a Tab stop: the pattern a keyboard and a controller's
 * d-pad both expect.
 */
function useArrowKeys<Id extends string>(
  items: readonly TabItem<Id>[],
  value: Id,
  onChange: (id: Id) => void,
): {
  readonly ref: React.RefObject<HTMLDivElement | null>;
  readonly onKeyDown: (event: React.KeyboardEvent) => void;
} {
  if (items.length > MAX_TABS) {
    throw new Error(`A set of ${String(items.length)} tabs: the kit allows ${String(MAX_TABS)}.`);
  }
  const ref = useRef<HTMLDivElement | null>(null);
  const onKeyDown = (event: React.KeyboardEvent): void => {
    const open = items.filter((item) => item.disabled !== true);
    const at = open.findIndex((item) => item.id === value);
    const step = keyStep(event.key, at, open.length);
    if (step === 0 || open.length === 0) return;
    event.preventDefault();
    const next = open[(at + step + open.length) % open.length];
    if (next === undefined) return;
    onChange(next.id);
    ref.current
      ?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)
      ?.focus({ preventScroll: true });
  };
  return { ref, onKeyDown };
}

/**
 * Sections of one screen, as words with a bar under the one you are in.
 * Never more than five (`MAX_TABS`): a screen with more sections than that
 * is regrouped, not scrolled. For choices of a setting, use `Segmented`.
 */
export function Tabs<Id extends string>({
  items,
  value,
  onChange,
  label,
  testId,
}: TabsProps<Id>): React.JSX.Element {
  const { ref, onKeyDown } = useArrowKeys(items, value, onChange);
  return (
    <div
      className={styles.tabs}
      role="tablist"
      aria-label={label}
      ref={ref}
      onKeyDown={onKeyDown}
      data-testid={testId}
    >
      {items.map((item) => {
        const on = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            className={cx(styles.tab, on && styles.tabOn)}
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            disabled={item.disabled === true}
            data-id={item.id}
            onClick={() => {
              if (on) return;
              feedback('tap');
              onChange(item.id);
            }}
          >
            {item.done === true ? (
              <span className={styles.done}>
                <Icon icon={Check} size="s" label={t('kit.tabs.done')} />
              </span>
            ) : item.icon === undefined ? null : (
              <Icon icon={item.icon} size="m" />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Two to four choices of one setting, all visible, one picked. The picked
 * one is the solid plate in a sunken track.
 */
export function Segmented<Id extends string>({
  items,
  value,
  onChange,
  label,
  testId,
}: TabsProps<Id>): React.JSX.Element {
  const { ref, onKeyDown } = useArrowKeys(items, value, onChange);
  return (
    <div
      className={styles.segmented}
      role="radiogroup"
      aria-label={label}
      ref={ref}
      onKeyDown={onKeyDown}
      data-testid={testId}
    >
      {items.map((item) => {
        const on = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            className={cx(styles.segment, on && styles.segmentOn)}
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={item.disabled === true}
            data-id={item.id}
            onClick={() => {
              if (on) return;
              feedback('tap');
              onChange(item.id);
            }}
          >
            {item.icon === undefined ? null : <Icon icon={item.icon} size="m" />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
