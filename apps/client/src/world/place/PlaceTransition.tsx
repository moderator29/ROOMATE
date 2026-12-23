/**
 * The crossing, on screen.
 *
 * The new place is already mounted behind this: the store swaps `place` the
 * moment a portal is taken, so what the door is covering is the destination
 * building itself rather than nothing. It holds for the portal's own honest
 * time (a door is half a second, three flights of stairs longer, the lift
 * longest of all) or until the place is really ready to be drawn
 * (`perf/WorldWarmUp.tsx`), whichever is later, and then opens onto it.
 * Somebody put down by a cab or a bus took no door, and gets the same for as
 * long as the place needs and no longer.
 *
 * Each place is waited for in front of its own way in (`thresholds.ts` in
 * content, `docs/design/ARRIVALS.md`), or in the hall if it has none yet. Nothing here says "loading". A quick door
 * says nothing at all; a stair and a lift say where they are taking you, and
 * the lift says which floor, the one number worth reading on a wait.
 */

import { useEffect, useState } from 'react';
import { placeId } from '@roomate/world';
import {
  HOME_UNIT,
  PORTALS,
  SEED_DISTRICT,
  THRESHOLD_OF_RIDE,
  t,
  thresholdOf,
} from '@roomate/content';
import { ArrowDown, ArrowUp, Footprints } from '../../ui/icons/index.ts';
import { playCrossing } from '../../audio/crossing.ts';
import { useTravel } from '../../map/travelStore.ts';
import { targetFor } from '../../map/travelWorld.ts';
import { useWorldLoad } from '../../perf/worldLoad.ts';
import { useDoorPhase } from '../../threshold/doorPhase.ts';
import { fetchDoorPictures } from '../../threshold/fetchPictures.ts';
import { Threshold } from '../../threshold/Threshold.tsx';
import { Button } from '../../ui/index.ts';
import { motionMs } from '../../ui/motion.ts';
import { WORLD } from './arrive.ts';
import { tryAgain } from './placeCode.ts';
import { usePlace } from './placeStore.ts';
import styles from './transition.module.css';

/** Below this, a crossing is a wipe with nothing written on it. */
const WORDS_ABOVE_SECONDS = 0.8;

/** The fade in, in milliseconds, before the portal's own time starts to count. */
const FADE_MS = 220;

/** How long after a place is up the next doors are fetched, in milliseconds. */
const PICTURES_AFTER_MS = 2000;

export function PlaceTransition(): React.JSX.Element | null {
  const crossing = usePlace((s) => s.crossing);
  const placing = usePlace((s) => s.placing);
  const place = usePlace((s) => s.place);
  const settle = usePlace((s) => s.settle);
  const from = usePlace((s) => s.from);
  const aboard = usePlace((s) => s.aboard);
  const goBack = usePlace((s) => s.goBack);
  /* Every arrival, and every fresh try at one, is a wait of its own. */
  const wait = usePlace((s) =>
    s.crossing === null && !s.placing
      ? null
      : `${String(s.arrivals)}-${String(s.tries)}-${s.aboard?.kind ?? ''}`,
  );

  const ready = useWorldLoad((s) => s.stage === 'ready');
  const fraction = useWorldLoad((s) => s.fraction);
  /* The portal's own time is up; the world may still be on its way. */
  const [walked, setWalked] = useState(false);
  const door = useDoorPhase(ready, wait);

  useEffect(() => {
    setWalked(false);
    if (crossing === null && !placing) return;
    if (crossing === null) {
      setWalked(true);
      return;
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
    };
  }, [crossing, placing, wait]);

  const leaving = (crossing !== null || placing) && walked && ready;
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(settle, motionMs('--motion-reveal'));
    return () => {
      window.clearTimeout(timer);
    };
  }, [leaving, settle]);

  /* The next door's picture is fetched while there is time to: a door never opens late. */
  const heading = useTravel((s) => s.destination);
  useEffect(() => {
    if (!ready) return;
    const near = PORTALS.flatMap(({ from: here, to }) =>
      here === place && to !== null ? [to] : [],
    );
    const later = window.setTimeout(() => {
      fetchDoorPictures(
        [...near, HOME_UNIT, SEED_DISTRICT].map((next) => thresholdOf(next, place)),
      );
    }, PICTURES_AFTER_MS);
    return () => {
      window.clearTimeout(later);
    };
  }, [ready, place]);
  /* And a chosen destination's at once: the way there is its wait. */
  useEffect(() => {
    const target = heading === null ? null : targetFor(heading);
    if (target !== null)
      fetchDoorPictures([thresholdOf(target.place, place), THRESHOLD_OF_RIDE.train]);
  }, [heading, place]);

  if (crossing === null && !placing) return null;

  /* A quick door says nothing, until the wait is no longer quick. */
  const words = (crossing?.seconds ?? 0) >= WORDS_ABOVE_SECONDS || (walked && !ready);
  /* A door says where it goes; a cab puts you down somewhere, so the map's own name does. */
  const where =
    crossing?.toName ?? aboard?.name ?? WORLD.nodes.get(placeId(...place.split('/')))?.name;
  const down = (crossing?.note ?? '').toLowerCase().includes('down');

  const late = door === 'slow' || door === 'stuck';
  const label = !words ? undefined : (
    <>
      {where === undefined ? null : <span className={styles.where}>{where}</span>}
      {crossing === null || crossing.note === null ? null : (
        <span className={styles.note}>
          {crossing.kind !== 'lift' ? (
            <Footprints size={16} aria-hidden />
          ) : down ? (
            <ArrowDown size={16} aria-hidden />
          ) : (
            <ArrowUp size={16} aria-hidden />
          )}
          {crossing.note}
        </span>
      )}
      {late ? <span>{t(door === 'slow' ? 'boot.label.slow' : 'arrival.stuck.line')}</span> : null}
      {door === 'stuck' ? (
        <span className={styles.ways}>
          <Button variant="primary" onClick={tryAgain} testId="arrival-retry">
            {t('error.action.retry')}
          </Button>
          {/* There is no getting off half way. */}
          {from === null || (aboard !== null && aboard.kind !== 'coast') ? null : (
            <Button variant="secondary" onClick={goBack} testId="arrival-back">
              {t('error.action.back')}
            </Button>
          )}
        </span>
      ) : null}
    </>
  );

  return (
    <div
      className={styles.crossing}
      data-leaving={leaving ? 'true' : undefined}
      data-testid="place-transition"
      data-portal={crossing?.portalId}
      role="status"
      aria-live="polite"
    >
      {/* What is really done fills the line, not a clock: files here and shaders built. */}
      <Threshold
        door={
          aboard === null ? thresholdOf(place, from?.place ?? null) : THRESHOLD_OF_RIDE[aboard.kind]
        }
        open={leaving}
        fraction={fraction}
      >
        {label}
      </Threshold>
    </div>
  );
}
