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
/**
 * The cast's cut-outs, each shot from the kit's own stage
 * (`tools/design/cut-outs.ts`), so a tile and the big raccoon are plainly one
 * character under one light; and the head and shoulders of each cut out small
 * (`tools/portraits/cast-heads.ts`): a row of a dozen faces is not a dozen
 * whole raccoons to fetch.
 */
const PICTURE = {
  head: (characterId: CharacterId): string => `/assets/portraits/cast/${characterId}.webp`,
  body: (characterId: CharacterId): string => `/kit/cast/${characterId}.webp`,
};

/**
 * A still of the real raccoon as the stage shows him: the same model, light
 * and standing pose, on nothing. `head` is that picture cut to head and shoulders, the same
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
      <img
        className={styles.picture}
        src={PICTURE[cut](characterId)}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </span>
  );
}
