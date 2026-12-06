/**
 * The seam between the HUD and whatever is running the flat.
 *
 * The HUD only ever calls these, and only ever reads `useGameStore`. Today
 * `createLocalGame` implements it by running `packages/sim` in this tab.
 * When the Colyseus room becomes the authority, a `createNetGame` with the
 * same shape sends intents and fills the same store from the server's
 * patches, and nothing in `apps/client/src/hud` changes.
 */

import type { MoverState } from '@roomate/sim';
import type { CharacterId, InteractionVerb } from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';

export interface GameApi {
  /** Called every frame with the local player's predicted position. */
  readonly onMove: (state: MoverState) => void;
  /** Ask to start an interaction. The HUD shows it at once, optimistically. */
  readonly interact: (objectId: string, verb: InteractionVerb) => void;
  /** Say hello to a roommate standing within reach. Counts him as met. */
  readonly greet: (characterId: CharacterId) => void;
  /**
   * Use one of something carried. `held` comes with the intent because the
   * pockets live in the player's profile, not in the flat; the flat decides
   * whether it does anything and reports back through the store.
   */
  readonly useItem: (itemId: string, held: number) => void;
  readonly cancelAction: () => void;
  readonly emote: (mark: EmoteMark) => void;
  /** Answer the open event with one of its numbered choices. */
  readonly chooseEventOption: (choiceId: string) => void;
  readonly dismissEvent: () => void;
  /** Starts and stops the loop. The hook owns these. */
  readonly start: () => void;
  readonly stop: () => void;
}
