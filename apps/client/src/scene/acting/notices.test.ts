import { describe, expect, it } from 'vitest';
import { NOTICE } from '@roomate/content';
import { Notices, type Seen } from './notices.ts';

const at = (x: number, z: number, doing: string | null = null, facing = 0): Seen => ({
  x,
  z,
  facing,
  doing,
});

/** Ten looks a second for `seconds`, with everybody where `cast` puts them; whom he looked at, in order. */
function watch(
  self: (now: number) => Seen,
  cast: (now: number) => Record<string, Seen>,
  seconds: number,
) {
  const notices = new Notices();
  const looks: string[] = [];
  let first = Number.NaN;
  for (let i = 0; i <= seconds * 10; i += 1) {
    const now = i / 10;
    const who = notices.step('me', self(now), new Map(Object.entries(cast(now))), now);
    if (who !== null && looks.at(-1) !== who) looks.push(who);
    if (who !== null && Number.isNaN(first)) first = now;
  }
  return { looks, first, pricks: notices.pricks };
}

const me = (): Seen => at(0, 0);

describe('what he notices', () => {
  it('looks up at somebody coming close, once, and leaves it be', () => {
    const { looks, pricks } = watch(me, (now) => ({ boss: at(0, Math.max(1, 5 - now)) }), 12);
    expect(looks).toEqual(['boss']);
    expect(pricks).toBe(1);
  });

  it('takes no notice of whoever was there already, or of himself', () => {
    expect(watch(me, () => ({ me: me(), boss: at(0, 1, 'cook') }), 5).pricks).toBe(0);
  });

  it('looks at something being started across the room', () => {
    const { looks, first } = watch(me, (now) => ({ boss: at(1, 3.4, now < 1 ? null : 'cook') }), 4);
    expect(looks).toEqual(['boss']);
    expect(first).toBeGreaterThanOrEqual(1 + NOTICE.afterSeconds);
  });

  it('hears what is behind him without turning round', () => {
    const { looks, pricks } = watch(me, (now) => ({ boss: at(0, -Math.max(1, 5 - now)) }), 8);
    expect(looks).toEqual([]);
    expect(pricks).toBe(1);
  });

  it('takes two at once one after the other', () => {
    const { looks } = watch(
      me,
      (now) => ({ boss: at(1, now < 1 ? 5 : 1), rider: at(-1, now < 1 ? 5 : 1) }),
      6,
    );
    expect(looks).toEqual(['boss', 'rider']);
  });

  it('notices nobody in his sleep', () => {
    expect(
      watch(
        () => at(0, 0, 'lie'),
        (now) => ({ boss: at(0, 5 - now) }),
        4,
      ).pricks,
    ).toBe(0);
  });
});
