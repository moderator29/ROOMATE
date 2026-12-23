import { lampsOnAt } from '@roomate/content';

/** Which street a car's paint reflects at this hour: a noon sky at night turned every car white. */
export function paintSkyAt(hour: number): 'day' | 'night' {
  return lampsOnAt(hour) ? 'night' : 'day';
}
