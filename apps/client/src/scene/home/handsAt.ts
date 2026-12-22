const TURN = Math.PI * 2;

/** Where a clock's two hands point at a minute of the day, in radians clockwise from twelve. */
export function handsAt(minuteOfDay: number): { readonly hour: number; readonly minute: number } {
  return {
    hour: ((minuteOfDay / 720) % 1) * TURN,
    minute: ((minuteOfDay / 60) % 1) * TURN,
  };
}
