import { describe, expect, it } from 'vitest';
import { RIVERSIDE_CENTRAL, TRAIN_RIDE } from '@roomate/content';
import { alongPath, trainRideAt, trainRideBeats, trainRideSeconds } from './trainRide.js';

const STEP = 0.05;

function frames(cruise = TRAIN_RIDE.cruiseSeconds): ReturnType<typeof trainRideAt>[] {
  const out: ReturnType<typeof trainRideAt>[] = [];
  for (let t = 0; t <= trainRideSeconds(cruise) + 0.5; t += STEP) out.push(trainRideAt(t, cruise));
  return out;
}

describe('the train ride', () => {
  it('runs its beats in order', () => {
    const b = trainRideBeats();
    const order = [
      b.approach,
      b.stopped,
      b.doorsOpen,
      b.stepIn,
      b.atStand,
      b.seated,
      b.closing,
      b.shut,
      b.cruise,
      b.brake,
      b.stoppedThere,
      b.reopened,
      b.rise,
      b.risen,
      b.out,
      b.end,
    ];
    for (let i = 1; i < order.length; i += 1) expect(order[i]).toBeGreaterThan(order[i - 1] ?? 0);
  });

  it('never moves with the doors open', () => {
    for (const f of frames()) {
      if (f.speedMps > 0.01) expect(f.doors).toBe(0);
    }
  });

  it('opens the doors by itself at both stations, and only once stopped', () => {
    const b = trainRideBeats();
    expect(trainRideAt(b.doorsOpen).doors).toBeCloseTo(1, 6);
    expect(trainRideAt(b.reopened).doors).toBeCloseTo(1, 6);
    expect(trainRideAt(b.stopped - 0.1).doors).toBe(0);
    expect(trainRideAt(b.stoppedThere - 0.1).doors).toBe(0);
  });

  it('keeps him seated for the whole run between the stations', () => {
    for (const f of frames()) {
      if (f.speedMps > 0 && f.trainOffsetM === 0) expect(f.player.seated).toBe(true);
    }
  });

  it('only lets him walk while the train stands with its doors open, or on the platform', () => {
    for (const f of frames()) {
      if (f.player.speed > 0 && f.player.aboard) expect(f.speedMps).toBe(0);
    }
  });

  it('stops square at the second station: the world shift ends at zero', () => {
    const b = trainRideBeats();
    expect(trainRideAt(b.stoppedThere).worldShiftM).toBeCloseTo(0, 6);
    expect(trainRideAt(b.stoppedThere).station).toBe('to');
    expect(trainRideAt(b.brake + 0.5).station).toBe('to');
    expect(trainRideAt(b.shut + 1).station).toBe('from');
  });

  it('slides the world smoothly: no jump between frames bigger than the speed allows', () => {
    const all = frames();
    for (let i = 1; i < all.length; i += 1) {
      const a = all[i - 1];
      const c = all[i];
      if (a === undefined || c === undefined || a.station !== c.station) continue;
      expect(Math.abs(c.worldShiftM - a.worldShiftM)).toBeLessThanOrEqual(
        TRAIN_RIDE.cruiseMps * STEP + 1e-6,
      );
      expect(Math.abs(c.runM - a.runM)).toBeLessThanOrEqual(TRAIN_RIDE.cruiseMps * STEP + 1e-6);
    }
  });

  it('walks him without teleporting', () => {
    const all = frames();
    for (let i = 1; i < all.length; i += 1) {
      const a = all[i - 1]?.player;
      const c = all[i]?.player;
      if (a === undefined || c === undefined) continue;
      expect(Math.hypot(c.x - a.x, c.z - a.z)).toBeLessThanOrEqual(
        TRAIN_RIDE.walkMps * STEP + 1e-6,
      );
    }
  });

  it('ends with him off the train, on the platform side of the doors', () => {
    const end = trainRideAt(trainRideSeconds());
    expect(end.phase).toBe('done');
    expect(end.player.aboard).toBe(false);
    expect(end.player.z).toBeLessThan(TRAIN_RIDE.places.doorway[1]);
  });

  it('scales with the cruise the game asks for', () => {
    expect(trainRideSeconds(30) - trainRideSeconds(10)).toBeCloseTo(20, 6);
  });

  it('follows a path by length', () => {
    const at = alongPath(
      [
        [0, 0],
        [0, 2],
        [3, 2],
      ],
      3,
    );
    expect(at.x).toBeCloseTo(1, 6);
    expect(at.z).toBeCloseTo(2, 6);
    expect(at.facing).toBeCloseTo(Math.PI / 2, 6);
  });
});

describe('through the train door', () => {
  /** A raccoon's half width at the shoulders and belly, the widest of the cast. */
  const BODY_HALF_M = 0.27;
  const T = RIVERSIDE_CENTRAL.train;
  const P = RIVERSIDE_CENTRAL.platforms;
  const [doorX, trainSideZ] = TRAIN_RIDE.places.doorway;
  const platformEdgeZ = P.islands[0] + P.width / 2;
  /** The gap he crosses, from the platform edge to inside the car's side. */
  const inBand = (z: number): boolean =>
    z > Math.min(platformEdgeZ, trainSideZ) - BODY_HALF_M &&
    z < Math.max(platformEdgeZ, trainSideZ) + BODY_HALF_M;

  it('steps across only with the doors fully open', () => {
    for (const f of frames()) if (inBand(f.player.z)) expect(f.doors).toBe(1);
  });

  it('crosses square through the clear doorway, clear of the leaves and the frame', () => {
    /* Each leaf slides back to 5 cm short of the frame (the train draws it so). */
    const clear = T.doorWidth / 2 - 0.05 - BODY_HALF_M;
    let crossing = 0;
    for (const f of frames()) {
      if (inBand(f.player.z)) {
        crossing += 1;
        expect(Math.abs(f.player.x - doorX)).toBeLessThanOrEqual(clear);
      }
    }
    expect(crossing).toBeGreaterThan(0);
  });
});
