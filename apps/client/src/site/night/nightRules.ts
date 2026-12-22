/**
 * The house going to bed. A lit window that has been looked into goes dark;
 * after a few of them the rest go too, and one light is left on, somewhere
 * else. Pure, so `nightRules.test.ts` can keep it.
 */

/** Lit windows looked into before the rest of the house gives up. */
export const ENOUGH = 5;

export interface Night {
  /** The window open close to, if one is. */
  readonly near: string | null;
  /** The window whose words are showing. */
  readonly said: string | null;
  /** Windows that have gone dark since somebody looked. */
  readonly out: readonly string[];
  /** How often each has been looked into. */
  readonly looks: Readonly<Record<string, number>>;
  readonly phase: 'up' | 'dark' | 'last';
}

export const EVENING: Night = { near: null, said: null, out: [], looks: {}, phase: 'up' };

export type Move =
  | {
      readonly kind: 'tap';
      readonly id: string;
      readonly lit: boolean;
      /** It has a picture of its own to come closer to. */
      readonly close: boolean;
    }
  | { readonly kind: 'leave' | 'dark' | 'last' | 'again' };

export function nightMove(night: Night, move: Move): Night {
  switch (move.kind) {
    case 'tap': {
      if (night.phase !== 'up') return night;
      const { id, lit, close } = move;
      const looks = { ...night.looks, [id]: (night.looks[id] ?? 0) + 1 };
      /* A flat you come back to puts its light on again: somebody else is at the window. */
      if (close)
        return { ...night, looks, near: id, said: id, out: night.out.filter((one) => one !== id) };
      const out = lit && !night.out.includes(id) ? [...night.out, id] : night.out;
      return { ...night, looks, near: null, said: id, out };
    }
    case 'leave': {
      const out = night.near === null ? night.out : [...night.out, night.near];
      return { ...night, near: null, said: null, out };
    }
    case 'dark':
      return { ...night, phase: 'dark', near: null, said: null };
    case 'last':
      return { ...night, phase: 'last' };
    case 'again':
      return EVENING;
  }
}

/** Everybody who is going to bed has gone. */
export const quiet = ({ out, near, phase }: Night): boolean =>
  phase === 'up' && near === null && out.length >= ENOUGH;
