import { describe, expect, it } from 'vitest';
import { endDrive, reportDrive } from './driveNav.ts';
import { showSpeed } from './SpeedReadout.tsx';

const at = { vehicleId: 'a', kindId: 'hatchback', x: 0, z: 0, heading: 0, road: null } as const;

describe('the speed on the panel', () => {
  it('is the speed of the frame the car has just been moved in, not of a moment ago', () => {
    const node = { textContent: '' as string | null };
    const stop = showSpeed(node);
    /* The run that showed 0, 4, 4 and 11 at a true 4, 8, 11 and 15. */
    for (const [speedMps, kph] of [
      [1.05, 4],
      [2.1, 8],
      [3.15, 11],
      [4.2, 15],
      [-2.5, 9],
    ] as const) {
      reportDrive({ ...at, speedMps });
      expect(node.textContent).toBe(String(kph));
    }
    endDrive();
    expect(node.textContent).toBe('0');
    stop();
    reportDrive({ ...at, speedMps: 9 });
    expect(node.textContent).toBe('0');
    endDrive();
  });
});
