/**
 * Everywhere you can go, in one place.
 *
 * The game grew a screen at a time and a player had no way of holding the
 * shape of it in their head. Four groups, a line saying what each is for,
 * and a row per screen. Nothing is drawn that does not open.
 *
 * A row rather than a tile, because a tile can only carry one word and one
 * word is not an answer to "where can I go". Each row says what is behind
 * the door, in a line written once in `packages/content`'s own map of the
 * game — and it says what the screen holds, never what the game wants from
 * the player.
 */

import { ChevronRight } from '../../ui/icons/index.ts';
import { feedback } from '../../ui/index.ts';
import { useRouter } from '../../state/router.ts';
import { WAY_GLYPHS } from './wayIcons.tsx';
import { targetFor, wiredWays } from './wayBindings.ts';
import styles from './pause.module.css';

export interface WayMapProps {
  /** Called once a way has been taken, so pause can get out of the way. */
  readonly onLeave: () => void;
}

export function WayMap({ onLeave }: WayMapProps): React.JSX.Element {
  const go = useRouter((s) => s.go);

  return (
    <div data-testid="pause-ways">
      {wiredWays().map((group) => (
        <section key={group.id} className={styles.group}>
          <h3 className={styles.groupTitle}>{group.title}</h3>
          <p className={styles.groupNote}>{group.note}</p>
          <div className={styles.wayList}>
            {group.ways.map((way) => {
              const route = targetFor(way.id);
              /* `wiredWays` has already dropped these; the guard is what
                 lets the route be used without a non-null assertion. */
              if (route === undefined) return null;
              return (
                <button
                  key={way.id}
                  type="button"
                  className={styles.wayRow}
                  onClick={() => {
                    feedback('tap');
                    onLeave();
                    go(route);
                  }}
                  data-testid={`pause-way-${way.id}`}
                >
                  <span className={styles.tileMark}>{WAY_GLYPHS[way.icon]}</span>
                  <span className={styles.wayText}>
                    <span className={styles.tileLabel}>{way.label}</span>
                    <span className={styles.wayLine}>{way.line}</span>
                  </span>
                  <ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
