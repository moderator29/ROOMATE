import { getCharacter, type CharacterId } from '@roomate/content';

export interface RaccoonMarkProps {
  readonly characterId: CharacterId;
  /** `head` for avatars, `body` for the creation pedestals. */
  readonly variant?: 'head' | 'body';
  readonly size?: number;
  readonly title?: string | undefined;
}

/**
 * A flat vector raccoon drawn from the character's own colours.
 *
 * It stands in wherever a rendered portrait has not arrived yet: the avatar
 * ring, the menu row art slot, the creation pedestals, the title screen. It
 * is the game's own art, so it never reads as a missing image, and it costs
 * nothing to load.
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
    <svg viewBox="0 0 80 116" width={size} height={size * 1.45} role="img" aria-label={label}>
      {/* Ringed tail, curling out behind the left hip */}
      <g stroke="var(--c-ink)" strokeWidth="2.5">
        <path
          d="M24 82c-12 2-18-6-16-16 2-8 10-11 15-6"
          fill="none"
          strokeWidth="13"
          stroke={fur}
          strokeLinecap="round"
        />
        <path
          d="M13 74c-3-3-3-8-1-11"
          fill="none"
          strokeWidth="7"
          stroke="#2a2338"
          strokeLinecap="round"
        />
        <path
          d="M22 80c-3-2-4-6-3-9"
          fill="none"
          strokeWidth="6"
          stroke="#2a2338"
          strokeLinecap="round"
        />
      </g>

      {/* Legs and shoes */}
      <rect
        x="29"
        y="80"
        width="11"
        height="22"
        rx="5.5"
        fill="#3b3350"
        stroke="var(--c-ink)"
        strokeWidth="2.5"
      />
      <rect
        x="42"
        y="80"
        width="11"
        height="22"
        rx="5.5"
        fill="#3b3350"
        stroke="var(--c-ink)"
        strokeWidth="2.5"
      />
      <rect
        x="25"
        y="97"
        width="17"
        height="10"
        rx="5"
        fill="#efe3cd"
        stroke="var(--c-ink)"
        strokeWidth="2.5"
      />
      <rect
        x="41"
        y="97"
        width="17"
        height="10"
        rx="5"
        fill="#efe3cd"
        stroke="var(--c-ink)"
        strokeWidth="2.5"
      />

      {/* Hoodie with sleeves */}
      <path
        d="M25 52c0-9 7-14 16-14s16 5 16 14v24c0 4-3 6-7 6H32c-4 0-7-2-7-6z"
        fill={accent}
        stroke="var(--c-ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M25 55c-5 2-8 7-8 14v7"
        fill="none"
        stroke={accent}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M57 55c5 2 8 7 8 14v7"
        fill="none"
        stroke={accent}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <circle cx="17" cy="80" r="6" fill={fur} stroke="var(--c-ink)" strokeWidth="2.5" />
      <circle cx="65" cy="80" r="6" fill={fur} stroke="var(--c-ink)" strokeWidth="2.5" />
      <path d="M37 46h8l-4 13z" fill="var(--c-ink)" fillOpacity="0.24" />

      <g transform="translate(14 2) scale(0.84)">
        <Head fur={fur} accent={accent} />
      </g>
    </svg>
  );
}

function Head({
  fur,
  accent,
}: {
  readonly fur: string;
  readonly accent: string;
}): React.JSX.Element {
  return (
    <>
      <path
        d="M16 21c-3-5-5-11-4-15 5 0 11 2 15 6z"
        fill={fur}
        stroke="var(--c-ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M48 21c3-5 5-11 4-15-5 0-11 2-15 6z"
        fill={fur}
        stroke="var(--c-ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse cx="32" cy="31" rx="22" ry="19" fill={fur} stroke="var(--c-ink)" strokeWidth="2.5" />
      <path
        d="M11 27c6-6 36-6 42 0-1 11-8 15-21 15s-20-4-21-15z"
        fill="var(--c-ink)"
        fillOpacity="0.74"
      />
      <circle cx="23" cy="30" r="4.4" fill="#fff6e4" />
      <circle cx="41" cy="30" r="4.4" fill="#fff6e4" />
      <circle cx="23.6" cy="30.6" r="2.2" fill="var(--c-ink)" />
      <circle cx="41.6" cy="30.6" r="2.2" fill="var(--c-ink)" />
      <ellipse cx="32" cy="42" rx="9.5" ry="6" fill="#efe3cd" />
      <ellipse cx="32" cy="39.5" rx="3.2" ry="2.5" fill="var(--c-ink)" />
      <path
        d="M12 18c4-4 10-5 14-4"
        fill="none"
        stroke={accent}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  );
}
