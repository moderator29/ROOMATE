/**
 * The crossing, on screen.
 *
 * The new place is already mounted behind this: the store swaps `place` the
 * moment a portal is taken, so what the panel is covering is the destination
 * building itself rather than nothing. It holds for the portal's own honest
 * time — a door is half a second, three flights of stairs longer, the lift
 * longest of all — or until the place is really ready to be drawn
 * (`perf/WorldWarmUp.tsx`), whichever is later, and then gets out of the way.
 * It used to lift on the clock alone, onto a world still building itself.
 * Somebody put down by a cab or a bus took no door, and gets the same panel
 * for as long as the place needs and no longer.
 *
 * Nothing here says "loading". A door shows a wipe and no words at all; a
 * stair and a lift say where they are taking you, and the lift says which
 * floor, which is the only number in the game worth reading on a wait.
 */

import { useEffect, useState } from 'react';
import { placeId } from '@roomate/world';
import { ArrowDown, ArrowUp, Footprints } from '../../ui/icons/index.ts';
import { playCrossing } from '../../audio/crossing.ts';
import { useWorldLoad } from '../../perf/worldLoad.ts';
import { WORLD } from './arrive.ts';
import { usePlace } from './placeStore.ts';
import styles from './transition.module.css';

/** Below this, a crossing is a wipe with nothing written on it. */
const WORDS_ABOVE_SECONDS = 0.8;

/** The fade either side of the hold, in milliseconds. Matches `--dur-base`. */
const FADE_MS = 220;

/** The longest a place is waited for before it is shown as it is. */
const MAX_WAIT_MS = 25_000;

export function PlaceTransition(): React.JSX.Element | null {
  const crossing = usePlace((s) => s.crossing);
  const placing = usePlace((s) => s.placing);
  const place = usePlace((s) => s.place);
  const settle = usePlace((s) => s.settle);

  const ready = useWorldLoad((s) => s.stage === 'ready');
  const fraction = useWorldLoad((s) => s.fraction);
  /* The portal's own time is up; the world may still be on its way. */
  const [walked, setWalked] = useState(false);
  const [waitedOut, setWaitedOut] = useState(false);

  useEffect(() => {
    setWalked(false);
    setWaitedOut(false);
    if (crossing === null && !placing) return;
    const enough = window.setTimeout(() => {
      setWaitedOut(true);
    }, MAX_WAIT_MS);
    if (crossing === null) {
      setWalked(true);
      return () => {
        window.clearTimeout(enough);
      };
    }
    // The world's own sounds for the crossing: a door, the stairs, the lift.
    playCrossing(crossing.portalId, crossing.kind, crossing.seconds + FADE_MS / 1000);
    const walk = window.setTimeout(
      () => {
        setWalked(true);
      },
      crossing.seconds * 1000 + FADE_MS,
    );
    return () => {
      window.clearTimeout(walk);
      window.clearTimeout(enough);
    };
  }, [crossing, placing]);

  const leaving = (crossing !== null || placing) && walked && (ready || waitedOut);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(settle, FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [leaving, settle]);

  if (crossing === null && !placing) return null;

  /* A quick door says nothing, until the wait is no longer quick. */
  const words = (crossing?.seconds ?? 0) >= WORDS_ABOVE_SECONDS || (walked && !ready);
  /* A door says where it goes; a cab puts you down somewhere, so the map's own name does. */
  const where = crossing?.toName ?? WORLD.nodes.get(placeId(...place.split('/')))?.name;
  const down = (crossing?.note ?? '').toLowerCase().includes('down');

  return (
    <div
      className={styles.scrim}
      data-leaving={leaving ? 'true' : undefined}
      data-testid="place-transition"
      data-portal={crossing?.portalId}
      role="status"
      aria-live="polite"
    >
      {words ? (
        <div className={styles.card}>
          {where === undefined ? null : <span className={styles.where}>{where}</span>}
          {crossing === null || crossing.note === null ? null : crossing.kind === 'lift' ? (
            <span className={styles.plate}>
              <span className={styles.arrow}>
                {down ? (
                  <ArrowDown size={18} strokeWidth={3} aria-hidden />
                ) : (
                  <ArrowUp size={18} strokeWidth={3} aria-hidden />
                )}
              </span>
              {crossing.note}
            </span>
          ) : (
            <span className={styles.plate}>
              <Footprints size={18} strokeWidth={3} aria-hidden />
              {crossing.note}
            </span>
          )}
          <span className={styles.bar}>
            {/* What is really done, not a clock: files here and shaders built. */}
            <span className={styles.fill} style={{ transform: `scaleX(${String(fraction)})` }} />
          </span>
        </div>
      ) : null}
    </div>
  );
}
