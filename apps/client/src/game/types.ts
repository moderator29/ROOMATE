/**
 * The seam between the HUD and whatever is running the flat.
 *
 * The HUD only ever calls these, and only ever reads `useGameStore`. Today
 * `createLocalGame` implements it by running `packages/sim` in this tab.
 * When the Colyseus room becomes the authority, a `createNetGame` with the
 * same shape sends intents and fills the same store from the server's
 * patches, and nothing in `apps/client/src/hud` changes.
 */

import type {
  ActivityReward,
  ActivitySession,
  MendStay,
  MoveInput,
  MoverState,
} from '@roomate/sim';
import type { CharacterId, InteractionVerb, NeedKey, PairApproachId } from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';

export interface GameApi {
  /**
   * Called every frame with the local player's predicted position, and how
   * many seconds of that frame `autoWalk` was really walking him: nothing
   * while a scene or a door knock has him.
   */
  readonly onMove: (state: MoverState, walkedSeconds: number) => void;
  /**
   * The intent the flat is steering the player with while it walks them up
   * to something, or null while the player has the stick.
   *
   * It is read once a frame, by the same wrapper that feeds the mover, and
   * it is the one thing the client is allowed to predict: the flat decides
   * where the walk is going and when it has arrived, the client only drives
   * the legs. World space, as the mover reads it.
   */
  readonly autoWalk: () => MoveInput | null;
  /**
   * Ask to start an interaction. The HUD shows it at once, optimistically.
   * Out of reach, the flat walks there first rather than refusing.
   */
  readonly interact: (objectId: string, verb: InteractionVerb) => void;
  /**
   * Ask for the nearest thing in the flat that answers to any of these
   * verbs. The wheel sends this: the sink four metres away is what "chores"
   * means in a bedroom.
   */
  readonly interactNearest: (
    verbs: readonly InteractionVerb[],
    /** Tried first, across the whole flat: Cook means the cooker, wherever it is. */
    first?: readonly InteractionVerb[],
  ) => void;
  /** Drop an automatic walk. The player taking the stick back sends this. */
  readonly cancelApproach: () => void;
  /** Walk over to a roommate, wherever he is in the flat, and say hello if you never have. */
  readonly walkTo: (characterId: CharacterId) => void;
  /** Say hello to a roommate standing within reach. Counts him as met. */
  readonly greet: (characterId: CharacterId) => void;
  /**
   * Move how far a roommate trusts the player, by a story consequence.
   *
   * The story keeps the running total in its own save; the flat's agents
   * are built fresh each session, so the story hands the total over on
   * mount and each new nudge as it happens (`useStoryTrust`).
   */
  readonly nudgeTrust: (characterId: CharacterId, delta: number) => void;
  /**
   * Take one of the chips standing beside the pair: a hello, a hand, some
   * food, a wind-up.
   *
   * The whole exchange is the flat's business — the answer, the mark, the
   * look, the warmth and the memory — so the chip sends two ids and gets
   * nothing back but what it sees happen in the room.
   */
  readonly pairAct: (characterId: CharacterId, approach: PairApproachId) => void;
  /**
   * The one call the contextual panel makes: do this, to this.
   *
   * `docs/INTERACTION-CONTRACT.md` §4 and §9.3. The ids are the ones
   * `useInteractionTargets` handed out — an interaction's own id on an
   * object, or `greet` on a roommate — so the panel never has to know what
   * a verb is, and nothing but those two ids crosses the seam.
   */
  readonly act: (targetId: string, actionId: string) => void;
  /**
   * Use one of something carried. `held` comes with the intent because the
   * pockets live in the player's profile, not in the flat; the flat decides
   * whether it does anything and reports back through the store.
   */
  readonly useItem: (itemId: string, held: number) => void;
  /**
   * Set a device in the room the player is standing in: a fan's speed, the
   * AC on or off and its degrees. Refused, it changes nothing and says why.
   */
  readonly setDevice: (objectId: string, setting: number, targetC?: number) => void;
  /**
   * A stretch of time in a bed at the Mend, between two sim minutes. The
   * flat works out what the bed put back from the stay's own treatment
   * window, so nothing on this side ever names a need or an amount.
   */
  readonly mendTreat: (stay: MendStay, fromMinute: number, toMinute: number) => void;
  /** Take what the doctor handed over, by id: the shelf says what it does. */
  readonly mendDose: (medicineId: string) => void;
  /**
   * A stretch of an activity session between two sim minutes. The flat works
   * out what the beats did from the session's own activity, so nothing on
   * this side names a need or an amount. An unpaid session does nothing.
   */
  readonly activityTick: (session: ActivitySession, fromMinute: number, toMinute: number) => void;
  /** What finishing earned, as the sim settled it: the bonus, and a jump's whole effect. */
  readonly activityReward: (reward: ActivityReward) => void;
  /**
   * Needs moved by something away from the flat: a night in a hotel bed, a
   * drink at a hotel bar. The deltas come from content, through the sim
   * rule that decided them; this only applies them.
   */
  readonly awayNeeds: (deltas: Partial<Record<NeedKey, number>>) => void;
  readonly cancelAction: () => void;
  readonly emote: (mark: EmoteMark) => void;
  /**
   * Coins from the player's purse into the rent jar (SYS-114), so money
   * earned in the city pays the rent. False when the purse cannot cover it.
   */
  readonly payIn: (amountMinor: number) => boolean;
  /** Answer the open event with one of its numbered choices. */
  readonly chooseEventOption: (choiceId: string) => void;
  readonly dismissEvent: () => void;
  /**
   * Answer the raccoon standing in front of you with one of their numbered
   * choices. The flat decides what it costs, including whether the jar can
   * cover it; a refusal comes back through the store, not as a throw.
   */
  readonly chooseConfrontation: (choiceId: string) => void;
  readonly dismissConfrontation: () => void;
  /**
   * Back from a screen that was over the game. The day went on under it (the
   * map lives the minutes, a shift is worked), so the day is read again.
   */
  readonly catchUp: () => void;
  /** Starts and stops the loop. The hook owns these. */
  readonly start: () => void;
  readonly stop: () => void;
}
