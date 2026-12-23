import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTERIORS } from '@roomate/content';
import { buildObstacles, roomThings, stepMovement, type MoverState } from '@roomate/sim';
import type { ClaimIntent } from '@roomate/shared';
import { seatDesk, type SeatLine } from '../../net/seatDesk.ts';
import {
  ROOM_KEY_COPY,
  forgetRoom,
  goTo,
  keepSeat,
  leaveRoomThing,
  roomWalk,
  stepRoomWalk,
  useRoomKey,
} from './roomThing.ts';

const lobby = Object.values(INTERIORS).find(({ id }) => id === 'tern-house-lobby');
if (lobby === undefined) throw new Error('no lobby');
const room = lobby;
const obstacles = buildObstacles(room);
const things = roomThings(room, obstacles);
const seat = things.find(({ does }) => does === 'sit');
const notice = things.find(({ does }) => does === 'read');
if (seat === undefined || notice === undefined) throw new Error('nothing to do');

const DT = 1 / 30;

/** Lets his legs run until the walk is over. */
async function walkItOut(body: { current: MoverState }): Promise<void> {
  for (let i = 0; i < 1200 && useRoomKey.getState().busy; i += 1) {
    body.current = stepMovement(
      body.current,
      roomWalk() ?? { x: 0, z: 0, run: false },
      DT,
      obstacles,
    );
    stepRoomWalk(body.current, DT);
    await Promise.resolve();
  }
}

/** The server's side of a seat, answering as it is told to. */
function desk(
  answer: (asked: ClaimIntent, nth: number) => 'yes' | 'taken' | 'silence',
): SeatLine & {
  readonly released: () => number;
} {
  let nth = 0;
  let released = 0;
  return {
    claim: (asked) => {
      nth += 1;
      const said = answer(asked, nth);
      if (said === 'silence') return;
      const { requestId, objectId } = asked;
      seatDesk.answered(
        said === 'yes'
          ? {
              ok: true,
              requestId,
              objectId,
              seat: asked.seat ?? 0,
              phase: nth === 1 ? 'approach' : 'settled',
            }
          : { ok: false, requestId, objectId, code: 'taken' },
      );
    },
    release: () => {
      released += 1;
    },
    released: () => released,
  };
}

const from = (): { current: MoverState } => {
  const spawn = room.spawnPoints[0] ?? { x: 2, z: 2 };
  return { current: { ...spawn, facing: 0, speed: 0 } };
};

beforeEach(forgetRoom);
afterEach(() => {
  vi.useRealTimers();
});

describe('the gold key in a public room', () => {
  it('walks him to a seat and sits him in it, and a push gets him up', async () => {
    const body = from();
    await goTo(seat, { room, obstacles, line: null }, body);
    await walkItOut(body);
    const { rest } = useRoomKey.getState();
    expect(rest?.head.x).toBeCloseTo(seat.at.x, 3);
    expect(rest?.head.z).toBeCloseTo(seat.at.z, 3);
    expect(roomWalk()).toEqual({ x: 0, z: 0, run: false });
    leaveRoomThing();
    expect(useRoomKey.getState().rest).toBeNull();
    expect(roomWalk()).toBeNull();
  });

  it('walks him to a notice and says its line once he is there', async () => {
    const body = from();
    await goTo(notice, { room, obstacles, line: null }, body);
    expect(useRoomKey.getState().said).toBeNull();
    await walkItOut(body);
    expect(useRoomKey.getState().said?.text).toBe(notice.line);
    expect(roomWalk()).toBeNull();
  });

  it('does not set off for a seat the server says is somebody’s', async () => {
    const body = from();
    await goTo(seat, { room, obstacles, line: desk(() => 'taken') }, body);
    expect(useRoomKey.getState().refused?.text).toBe(ROOM_KEY_COPY.taken);
    expect(roomWalk()).toBeNull();
  });

  it('asks again when he is there, and stays on his feet if the answer has changed', async () => {
    const body = from();
    await goTo(
      seat,
      { room, obstacles, line: desk((_, nth) => (nth === 1 ? 'yes' : 'taken')) },
      body,
    );
    await walkItOut(body);
    expect(useRoomKey.getState().rest).toBeNull();
    expect(useRoomKey.getState().refused?.text).toBe(ROOM_KEY_COPY.taken);
  });

  it('takes silence for a no', async () => {
    vi.useFakeTimers();
    const asked = goTo(seat, { room, obstacles, line: desk(() => 'silence') }, from());
    await vi.advanceTimersByTimeAsync(5000);
    await asked;
    expect(useRoomKey.getState().refused?.text).toBe(ROOM_KEY_COPY.noAnswer);
    expect(roomWalk()).toBeNull();
  });

  it('gives the seat back when he gets up', async () => {
    const body = from();
    const line = desk(() => 'yes');
    await goTo(seat, { room, obstacles, line }, body);
    await walkItOut(body);
    await vi.waitFor(() => {
      expect(useRoomKey.getState().rest).not.toBeNull();
    });
    leaveRoomThing();
    expect(line.released()).toBe(1);
  });

  it('sits down alone, with no server at all', async () => {
    const body = from();
    await goTo(seat, { room, obstacles, line: null }, body);
    await walkItOut(body);
    expect(useRoomKey.getState().rest).not.toBeNull();
  });

  it('stays on his feet, with a short line, where the server is too old to give seats', async () => {
    await goTo(seat, { room, obstacles, line: 'none' }, from());
    expect(useRoomKey.getState().refused?.text).toBe(ROOM_KEY_COPY.noSeats);
    expect(roomWalk()).toBeNull();
    const body = from();
    await goTo(notice, { room, obstacles, line: 'none' }, body);
    await walkItOut(body);
    expect(useRoomKey.getState().said?.text).toBe(notice.line);
  });

  it('gets up when a server turns up that gives no seats, or has given this one away', async () => {
    for (const line of ['none', desk(() => 'taken')] as const) {
      const body = from();
      await goTo(seat, { room, obstacles, line: null }, body);
      await walkItOut(body);
      expect(useRoomKey.getState().rest).not.toBeNull();
      await keepSeat(line);
      expect(useRoomKey.getState().rest).toBeNull();
    }
  });
});
