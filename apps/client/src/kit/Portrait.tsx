import { getCharacter, type CharacterId } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import { RaccoonMark } from '../ui/RaccoonMark.tsx';
import styles from './Portrait.module.css';

export interface PortraitProps {
  readonly characterId: CharacterId;
  /** `head` beside a name or on a tile; `body` where a raccoon stands in for a picture. */
  readonly cut?: 'head' | 'body';
  /** Head: 32, 44 or 72 px square. Body: 72, 120 or 200 px tall. `fill` takes its box. */
  readonly size?: 's' | 'm' | 'l' | 'fill';
  /** Read out instead of the character's own name. */
  readonly label?: string | undefined;
}

/**
 * One posed render of the real model each, and its head and shoulders cut
 * out small (`tools/portraits/cast-heads.ts`): a row of a dozen faces is not
 * a dozen whole raccoons to fetch.
 */
const PICTURE = {
  head: (characterId: CharacterId): string => `/assets/portraits/cast/${characterId}.webp`,
  body: (characterId: CharacterId): string => `/media/landing/cast/${characterId}.webp`,
};

/**
 * A still of the real raccoon, in a pose with some character to it: the same
 * cut-out the landing page uses, so he is one raccoon from the first page to
 * the last. `head` is that picture cut to head and shoulders, the same
 * crop for every one of the cast. For anywhere a face or a figure is wanted
 * and a live canvas is not: a row, a tile, an empty state, the first paint
 * of a stage.
 */
export function Portrait({
  characterId,
  cut = 'head',
  size = 'm',
  label,
}: PortraitProps): React.JSX.Element {
  const character = getCharacter(characterId);
  /* A raccoon still being made has no cut-out; he keeps the drawn mark. */
  if (character.model === null) {
    return <RaccoonMark characterId={characterId} variant={cut} title={label} />;
  }
  return (
    <span
      className={cx(styles.portrait, styles[cut], styles[size])}
      role="img"
      aria-label={label ?? character.name}
    >
      <img className={styles.picture} src={PICTURE[cut](characterId)} alt="" draggable={false} />
    </span>
  );
}
