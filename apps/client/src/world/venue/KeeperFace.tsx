/**
 * A keeper's face, drawn from that keeper's own colours.
 *
 * The game's own flat art rather than a photograph or a coloured disc: ears,
 * muzzle, the mask across the eyes. It is the same chunky, matte, no-gradient
 * language as the flat and the street, it costs nothing to load, and it can
 * never read as a missing image.
 *
 * `RaccoonMark` does this for the playable cast, but it is built from a
 * `CharacterId` and a shopkeeper is not one of the four. The colours come
 * straight off the keeper's own `look`, so adding a keeper needs no art.
 */

import type { KeeperLook } from '@roomate/content';

export interface KeeperFaceProps {
  readonly look: KeeperLook;
  readonly name: string;
  readonly size?: number;
}

export function KeeperFace({ look, name, size = 40 }: KeeperFaceProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={name}
      data-testid="keeper-face"
    >
      {/* Ears */}
      <path d="M12 22 L18 6 L30 16 Z" fill={look.fur} />
      <path d="M52 22 L46 6 L34 16 Z" fill={look.fur} />
      {/* Head */}
      <path
        d="M32 10 C50 10 56 24 56 36 C56 50 46 58 32 58 C18 58 8 50 8 36 C8 24 14 10 32 10 Z"
        fill={look.fur}
      />
      {/* The mask: the one thing that makes it a raccoon at 40 pixels. */}
      <path d="M12 32 C18 26 26 26 30 31 C26 40 16 41 12 36 Z" fill={look.trim} />
      <path d="M52 32 C46 26 38 26 34 31 C38 40 48 41 52 36 Z" fill={look.trim} />
      <circle cx="22" cy="33" r="3.2" fill="#120e26" />
      <circle cx="42" cy="33" r="3.2" fill="#120e26" />
      {/* Muzzle and nose */}
      <path
        d="M32 40 C38 40 42 44 42 48 C42 53 37 56 32 56 C27 56 22 53 22 48 C22 44 26 40 32 40 Z"
        fill={look.trim}
      />
      <path d="M32 43 L36 47 L32 50 L28 47 Z" fill="#120e26" />
      {/* The collar: the keeper's outfit, so two keepers never read alike. */}
      <path d="M14 54 C20 60 44 60 50 54 L50 64 L14 64 Z" fill={look.outfit} />
    </svg>
  );
}
