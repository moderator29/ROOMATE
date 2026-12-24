/** The road the player's car is asking for this frame, for whoever is on foot in it (`roundCar.ts`). */

import { vehicleKind } from '@roomate/content';
import { atWheel } from '../../scene/camera/driveLens.ts';
import type { AskingCar } from '../life/roundCar.ts';

const WAY = { D: 1, R: -1, P: 0 } as const;

export function askingCar(): AskingCar | null {
  const { car } = atWheel;
  if (car === null) return null;
  const { length, width } = vehicleKind(car.kindId);
  const { x, z, facing } = car;
  return { x, z, facing, length, width, way: WAY[car.gear ?? 'P'] };
}
