/**
 * Keeps the way true while the player moves: works it out, follows it, works
 * it out again when they leave it, and ends it when they are there.
 *
 * It looks eight times a second. A raccoon covers under half a metre in that
 * and a car about two, and a search takes a couple of milliseconds, so none
 * of this is felt in a frame.
 */

import { useEffect } from 'react';
import { GUIDE_COPY, GUIDE_FOLLOW, GUIDE_PARKING, MINI_MAP } from '@roomate/content';
import { follow, footRoute, planTrip, startFollowing, stepsOf } from '@roomate/sim';
import { usePin } from '../map/pins.ts';
import { useDriving } from '../state/driving.ts';
import { guideArea, guidePlan } from './areas.ts';
import { driveNow } from './driveFeed.ts';
import { guideNow, guideToPin, useGuide } from './guideStore.ts';
import { poseNow, type GuidePose } from './guidePose.ts';
import { doorTowards } from './indoors.ts';

/** Works the way out from here, on foot or at the wheel, and starts following it. */
export function planFrom(
  place: string,
  at: GuidePose,
  driving: boolean,
  note: string | null,
): void {
  const { target } = useGuide.getState();
  if (target === null) return;
  if (target.landing.area === place && target.spot.area !== place) {
    /* Already in the room he was looking for. */
    guideNow.following = null;
    useGuide.setState({
      route: null,
      steps: [],
      onward: [],
      door: null,
      status: 'arrived',
      note: GUIDE_COPY.arrived,
    });
    return;
  }
  const from = { area: place, at: { x: at.x, z: at.z } };
  /* In a room, the way to anywhere outside it starts at a door. */
  const door = target.spot.area === place ? null : doorTowards(place, target.spot.area);
  if (door !== null) {
    const plan = guidePlan(place);
    const area = guideArea(place);
    const walk = plan === null ? null : footRoute(plan.walk, from.at, door.at);
    if (walk !== null && area !== null) {
      guideNow.following = startFollowing(walk);
      useGuide.setState({
        route: walk,
        steps: stepsOf(area, walk, door.label),
        onward: [],
        status: 'guiding',
        door: door.at,
        note: null,
      });
      return;
    }
  }
  const legs = planTrip(guidePlan, {
    from,
    car: driving ? at : null,
    to: target.spot,
    landing: target.landing,
  });
  const first = legs?.[0];
  if (first === undefined || first.kind === 'ride') {
    guideNow.following = null;
    useGuide.setState({
      route: null,
      steps: [],
      onward: [],
      door: null,
      status: first === undefined ? 'lost' : 'ride',
      note: first !== undefined ? GUIDE_COPY.ride : driving ? GUIDE_COPY.noRoad : GUIDE_COPY.lost,
    });
    return;
  }
  const area = guideArea(place);
  const after = legs?.[1];
  guideNow.following = startFollowing(first);
  useGuide.setState({
    route: first,
    steps: area === null ? [] : stepsOf(area, first, target.name),
    onward: after?.kind === 'foot' ? after.points : [],
    status: 'guiding',
    door: null,
    note,
  });
}

/**
 * The pin dropped on any map becomes the way, and lifting it ends it. Called
 * once by whoever puts the small map up, because the small map itself is only
 * there while there is a way to show.
 */
export function useGuidePin(): void {
  useEffect(() => {
    const { pin } = usePin.getState();
    /* One dropped before the street was here. */
    if (pin !== null && useGuide.getState().target === null) guideToPin(pin);
    return usePin.subscribe((now, was) => {
      if (now.pin !== was.pin) guideToPin(now.pin);
    });
  }, []);
}

export function useGuideFollower(place: string): void {
  const target = useGuide((s) => s.target);
  const driving = useDriving((s) => s.riding !== null);
  const drivingId = useDriving((s) => s.riding?.vehicleId ?? null);

  useEffect(() => {
    if (target === null) return;
    /* In the car you were walking back to: that is the end of that. */
    if (target.kind === 'car' && drivingId !== null) {
      useGuide.getState().stop();
      return;
    }
    let planned = false;
    let before = performance.now();
    let plannedAt = before;
    let notedAt = before;
    /* Said once a trip: a driver who keeps going the other way has heard it. */
    let toldAgain = false;
    const look = (): void => {
      const now = performance.now();
      const seconds = Math.min(1, (now - before) / 1000);
      before = now;
      const at = poseNow();
      if (at === null) return;
      if (!planned) {
        planned = true;
        planFrom(place, at, driving, null);
        return;
      }
      const { route, status, note, door } = useGuide.getState();
      if (status === 'arrived') {
        if (now - notedAt > MINI_MAP.sayMs) useGuide.getState().stop();
        return;
      }
      /* Nowhere to walk from is often a place still being stepped into: ask again. */
      if (status === 'lost' && (now - plannedAt) / 1000 > GUIDE_FOLLOW.rerouteEverySeconds) {
        plannedAt = now;
        planFrom(place, at, driving, null);
        return;
      }
      if (note !== null && status === 'guiding' && now - notedAt > MINI_MAP.sayMs) {
        useGuide.setState({ note: null });
      }
      if (route === null || guideNow.following === null) return;
      const rolling = driving && Math.abs(driveNow().speedMps) > GUIDE_PARKING.stoppedMps;
      /* Parked, and off again: the way is still on, and is worked out again once it is left. */
      if (status === 'parked' && rolling) {
        guideNow.following = { ...guideNow.following, status: 'following' };
        useGuide.setState({ status: 'guiding', note: null });
      } else if (status !== 'guiding') return;
      const next = follow(route, guideNow.following, at, seconds, rolling);
      guideNow.following = next;
      if (next.status === 'arrived') {
        /* At the door, not at the place: hold here until he goes through it. */
        if (door !== null) {
          guideNow.following = { ...next, status: 'following' };
          return;
        }
        notedAt = now;
        useGuide.setState(
          route.kind === 'drive'
            ? { status: 'parked', note: GUIDE_COPY.parked }
            : { status: 'arrived', note: GUIDE_COPY.arrived },
        );
        return;
      }
      if (next.status === 'left') {
        if ((now - plannedAt) / 1000 < GUIDE_FOLLOW.rerouteEverySeconds) {
          guideNow.following = { ...next, status: 'following' };
          return;
        }
        plannedAt = now;
        notedAt = now;
        planFrom(place, at, driving, toldAgain ? null : GUIDE_COPY.again);
        toldAgain = true;
      }
    };
    look();
    const timer = window.setInterval(look, MINI_MAP.lookMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [target, place, driving, drivingId]);
}
