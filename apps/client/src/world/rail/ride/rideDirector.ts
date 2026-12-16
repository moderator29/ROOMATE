/**
 * Which framing the ride is seen in, at each moment: on the platform while
 * he waits and the doors open, down the aisle as he comes in, across at him
 * once he sits, round the carriage while it runs, and out on the platform
 * as he steps off. A pure function of the ride's own frame.
 */

import {
  TRAIN_RIDE_CRUISE_SHOTS,
  TRAIN_RIDE_SHOT_SECONDS,
  type TrainRideShotId,
} from '@roomate/content';
import { trainRideBeats, type TrainRideFrame } from '@roomate/sim';

export function rideShot(
  frame: TrainRideFrame,
  seconds: number,
  cruiseSeconds: number,
): TrainRideShotId {
  const b = trainRideBeats(cruiseSeconds);
  switch (frame.phase) {
    case 'waiting':
    case 'approach':
      return 'platform';
    case 'doors-open':
      return 'door';
    case 'boarding':
      return frame.player.aboard ? 'aisle' : 'door';
    case 'sitting':
    case 'doors-close':
      return 'seat';
    case 'departing':
    case 'cruising': {
      const turn = Math.floor((seconds - b.shut) / TRAIN_RIDE_SHOT_SECONDS);
      return TRAIN_RIDE_CRUISE_SHOTS[turn % TRAIN_RIDE_CRUISE_SHOTS.length] ?? 'seat';
    }
    case 'arriving':
      return seconds < b.stoppedThere - 3 ? 'window' : 'arrive';
    case 'doors-reopen':
    case 'rising':
      return 'arrive';
    case 'alighting':
    case 'done':
      return frame.player.aboard ? 'arrive' : 'out';
  }
}
