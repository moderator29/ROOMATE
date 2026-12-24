/**
 * The crossing, on screen.
 *
 * The new place is already mounted behind this: the store swaps `place` the
 * moment a portal is taken, so what the door is covering is the destination
 * building itself rather than nothing. It holds for half a second or until the place is really ready to be drawn
 * (`perf/WorldWarmUp.tsx`), whichever is later, and then opens onto it.
 * Somebody put down by a cab or a bus took no door, and gets the same for as
 * long as the place needs and no longer.
 *
 * Each place is waited for in front of its own way in (`thresholds.ts` in
 * content, `docs/design/ARRIVALS.md`), or in the hall if it has none yet.
 * It has no words on it (the founder, 23 December) unless it is slow or stuck.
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

/** The longest a way in is stood at once the place behind it is ready: stairs and lifts too. */
const LONGEST_SECONDS = 0.5;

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
  const sought = usePlace((s) => s.sought);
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
    const seconds = Math.min(crossing.seconds, LONGEST_SECONDS);
    playCrossing(crossing.portalId, crossing.kind, seconds + FADE_MS / 1000);
    const walk = window.setTimeout(
      () => {
        setWalked(true);
      },
      seconds * 1000 + FADE_MS,
    );
    return () => {
      window.clearTimeout(walk);
    };
  }, [crossing, placing, wait]);

  /* On a journey that is still playing the door waits for the end of it, and not a moment longer. */
  const travelling = useTravel((s) => s.ahead && s.journey?.phase === 'travelling');
  const leaving = (crossing !== null || placing) && walked && ready && !travelling;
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
      fetchDoorPictures([thresholdOf(target.place, place, heading), THRESHOLD_OF_RIDE.train]);
  }, [heading, place]);

  if (crossing === null && !placing) return null;

  const label =
    door !== 'slow' && door !== 'stuck' ? undefined : (
      <>
        <span>{t(door === 'slow' ? 'boot.label.slow' : 'arrival.stuck.line')}</span>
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
  /* Heard, not shown: the way in is a picture, and a picture says nothing to a screen reader. */
  const where =
    crossing?.toName ?? aboard?.name ?? WORLD.nodes.get(placeId(...place.split('/')))?.name;

  return (
    <div
      className={styles.crossing}
      data-leaving={leaving ? 'true' : undefined}
      data-testid="place-transition"
      data-portal={crossing?.portalId}
      role="status"
      aria-live="polite"
      aria-label={where}
    >
      {/* What is really done fills the line, not a clock: files here and shaders built. */}
      <Threshold
        door={
          aboard === null
            ? thresholdOf(place, from?.place ?? null, sought)
            : THRESHOLD_OF_RIDE[aboard.kind]
        }
        open={leaving}
        fraction={fraction}
      >
        {label}
      </Threshold>
    </div>
  );
}
