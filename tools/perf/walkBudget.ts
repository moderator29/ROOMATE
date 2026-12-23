/**
 * What a walk may cost once the door has opened (`walk.ts`).
 *
 * A shader built or a big picture sent while he walks is a picture that
 * stands still under the player's thumb. All of it belongs behind the door.
 */

export interface WalkFrame {
  /** When it began, and how long until the next, in milliseconds. */
  readonly t: number;
  readonly ms: number;
  /** Where he was going. */
  readonly at: string;
  /** Whether the door had opened. */
  readonly open: boolean;
  /** The shaders built in it, by name. */
  readonly programs: readonly string[];
  readonly pictures: number;
  readonly pictureBytes: number;
  readonly shapeBytes: number;
  /** Milliseconds the page waited for the driver to answer. */
  readonly waited: number;
  /** The longest stretch nothing could interrupt that began in it, or 0. */
  readonly task: number;
}

export const WALK_BUDGET = {
  /** Shaders built after the door has opened. */
  shaders: 0,
  /** The most sent to the card in one frame, pictures and shapes together, in bytes. */
  sentInAFrame: 6_000_000,
} as const;

/** What is wrong with a walk, in words. Empty when nothing is. */
export function walkFaults(frames: readonly WalkFrame[]): string[] {
  const faults: string[] = [];
  const open = frames.filter((one) => one.open);
  const built = open.flatMap((one) => one.programs.map((name) => ({ name, at: one.at })));
  if (built.length > WALK_BUDGET.shaders)
    faults.push(
      `${String(built.length)} shaders built after the door opened: ${[...new Set(built.map(({ name, at }) => `${name} (${at})`))].join(', ')}`,
    );
  for (const one of open) {
    const sent = one.pictureBytes + one.shapeBytes;
    if (sent > WALK_BUDGET.sentInAFrame)
      faults.push(`${(sent / 1e6).toFixed(1)} MB sent to the card in one frame, ${one.at}`);
  }
  return faults;
}
