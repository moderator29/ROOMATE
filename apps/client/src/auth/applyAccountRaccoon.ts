/**
 * The raccoon picked on the landing page, put on the player's flat.
 *
 * Only for a player who has not made a raccoon yet on this device: a choice
 * made in the creator is the player's own and is never overwritten. The
 * account keeps the pick (`user_metadata.raccoon`), so a new phone gets the
 * same raccoon the first time it arrives.
 */

import type { CharacterId } from '@roomate/shared';
import { useProfile } from '../state/profile.ts';

export function applyAccountRaccoon(raccoon: CharacterId): void {
  const profile = useProfile.getState();
  if (profile.created) return;
  useProfile.setState({ characterId: raccoon });
  profile.beginAsDefault();
}
