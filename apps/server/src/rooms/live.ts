/**
 * The rooms this process is running, and whether it is on its way out.
 *
 * The matchmaker's listing is every room on every process. Two things need
 * only this process's own: an honest count of who is connected here, and a
 * drain, where a process about to stop tells the players in its rooms and
 * takes no more.
 */

export interface LiveRoom {
  /** How many sockets are connected to this room right now. */
  readonly connected: number;
  /** Tell everybody in the room the server is stopping, and let nobody else in. */
  closing(inSeconds: number): void;
}

const rooms = new Set<LiveRoom>();
let draining = false;

export function roomOpened(room: LiveRoom): void {
  rooms.add(room);
}

export function roomClosed(room: LiveRoom): void {
  rooms.delete(room);
}

/** Rooms and connected players on this process, counted from the rooms themselves. */
export function liveCounts(): { rooms: number; players: number } {
  let players = 0;
  for (const room of rooms) players += room.connected;
  return { rooms: rooms.size, players };
}

/** True once this process has begun to stop: it opens no more rooms. */
export function isDraining(): boolean {
  return draining;
}

/**
 * Begin to stop: no new rooms, and every room told how long it has.
 *
 * Resolves when the rooms are empty or the time is up, whichever is first.
 * The caller then shuts the server down. A player who is told can finish
 * what they are doing; nothing they own is in the room, so nothing is lost.
 */
export async function drain(seconds: number): Promise<void> {
  draining = true;
  for (const room of rooms) room.closing(seconds);
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end && liveCounts().players > 0) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

/** For tests: forget a drain. */
export function resetDraining(): void {
  draining = false;
}
