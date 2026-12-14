/**
 * What happens when a player taps an action on one of Nosy's cards.
 *
 * The founder: "It must never spend currency, send a message, purchase an
 * item or perform another consequential action without explicit player
 * confirmation." So a consequential proposal is never run from a tap: the
 * first tap only asks for the confirm card, and `confirmed` is passed only
 * by the confirm card's own "Do it" key. Looking actions run on tap.
 *
 * Nosy has no route of its own. The effects are the game's own: the router
 * and the travel store's chooser, where the fare is shown and the player
 * leaves (or does not) on the game's own screen.
 */

import type { CopilotProposal } from '@roomate/sim';

export interface NosyEffects {
  readonly openMap: () => void;
  readonly openWallet: () => void;
  readonly openJobBoard: () => void;
  /** Opens the game's own journey chooser on a place. Spends nothing itself. */
  readonly planTrip: (placeId: string) => void;
}

export type DispatchResult = 'ran' | 'needs-confirm';

export function dispatchProposal(
  proposal: CopilotProposal,
  confirmed: boolean,
  effects: NosyEffects,
): DispatchResult {
  if (proposal.consequential && !confirmed) return 'needs-confirm';
  switch (proposal.action) {
    case 'show-on-map':
      effects.openMap();
      return 'ran';
    case 'open-wallet':
      effects.openWallet();
      return 'ran';
    case 'open-job-board':
      effects.openJobBoard();
      return 'ran';
    case 'go-here':
      effects.planTrip(proposal.target.id);
      return 'ran';
  }
}
