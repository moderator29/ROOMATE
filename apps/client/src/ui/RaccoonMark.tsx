import { getCharacter, type CharacterId } from '@roomate/content';

export interface RaccoonMarkProps {
  readonly characterId: CharacterId;
  /** `head` for avatars, `body` for the creation pedestals. */
  readonly variant?: 'head' | 'body';
  readonly size?: number;
  readonly title?: string;
}

/**
 * A flat vector raccoon drawn from the character's own colours.
 *
 * It stands in wherever a rendered portrait has not arrived yet: the avatar
 * ring, the menu row art slot, the creation pedestals. It is the game's own
 * art, so it never reads as a missing image, and it costs nothing to load.
 */
export function RaccoonMark({
  characterId,
  variant = 'head',
  size = 48,
  title,
}: RaccoonMarkProps): React.JSX.Element {
  const character = getCharacter(characterId);
  const fur = character.furColour;
  const accent = character.accentColour;
  const label = title ?? character.name;

  if (variant === 'head') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={label}>
        <Head fur={fur} accent={accent} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 104" width={size} height={size * 1.625} role="img" aria-label={label}>
      {/* Tail, behind the body */}
      <path
        d="M50 76c10-2 13-12 9-20-3-6-10-7-13-2-3 6 1 9 4 8"
        fill="none"
        stroke={fur}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M56 62c3 4 3 9 1 12"
        fill="none"
        stroke="#120e26"
        strokeOpacity="0.45"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Legs */}
      <rect x="20" y="78" width="10" height="22" rx="5" fill="#2a2338" />
      <rect x="34" y="78" width="10" height="22" rx="5" fill="#2a2338" />
      {/* Hoodie */}
      <path
        d="M16 48c0-8 7-12 16-12s16 4 16 12v26c0 4-3 6-7 6H23c-4 0-7-2-7-6z"
        fill={accent}
        stroke="#120e26"
        strokeWidth="2.5"
      />
      <path d="M28 44h8l-4 12z" fill="#120e26" fillOpacity="0.22" />
      <g transform="translate(6 -2) scale(0.82)">
        <Head fur={fur} accent={accent} />
      </g>
    </svg>
  );
}

function Head({ fur, accent }: { readonly fur: string; readonly accent: string }): React.JSX.Element {
  return (
    <>
      <path d="M14 22 8 6l16 6z" fill={fur} stroke="#120e26" strokeWidth="2.5" />
      <path d="M50 22 56 6 40 12z" fill={fur} stroke="#120e26" strokeWidth="2.5" />
      <ellipse cx="32" cy="30" rx="22" ry="20" fill={fur} stroke="#120e26" strokeWidth="2.5" />
      <path
        d="M12 26c6-6 34-6 40 0-2 10-8 14-20 14s-18-4-20-14z"
        fill="#120e26"
        fillOpacity="0.72"
      />
      <circle cx="23" cy="29" r="4" fill="#fff6e4" />
      <circle cx="41" cy="29" r="4" fill="#fff6e4" />
      <circle cx="23" cy="29" r="2" fill="#120e26" />
      <circle cx="41" cy="29" r="2" fill="#120e26" />
      <ellipse cx="32" cy="42" rx="9" ry="6" fill="#efe3cd" />
      <ellipse cx="32" cy="39" rx="3" ry="2.4" fill="#120e26" />
      <path d="M10 18c4-4 10-5 14-4" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}
