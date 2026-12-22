import type { CharacterId } from '@roomate/content';
import { RaccoonMark } from '../ui/RaccoonMark.tsx';

/** The portrait's height in pixels at each step. */
const HEAD = { s: 32, m: 44, l: 72 } as const;
const BODY = { s: 72, m: 120, l: 200 } as const;
/** A full-length portrait is this much taller than it is wide. */
const BODY_RATIO = 1.45;

export interface PortraitProps {
  readonly characterId: CharacterId;
  /** `head` beside a name; `body` where a raccoon stands in for a picture. */
  readonly cut?: 'head' | 'body';
  readonly size?: 's' | 'm' | 'l';
  /** Read out instead of the character's own name. */
  readonly label?: string | undefined;
}

/**
 * A still of the real raccoon: the model itself, rendered ahead of time in
 * the stage's light. For anywhere a face or a figure is wanted and a live
 * canvas is not: a row, a toast, an empty state, the first paint of a stage.
 */
export function Portrait({
  characterId,
  cut = 'head',
  size = 'm',
  label,
}: PortraitProps): React.JSX.Element {
  const pixels = cut === 'head' ? HEAD[size] : Math.round(BODY[size] / BODY_RATIO);
  return <RaccoonMark characterId={characterId} variant={cut} size={pixels} title={label} />;
}
