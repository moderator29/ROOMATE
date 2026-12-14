/**
 * The actions a Nosy card may offer, and which of them need a confirm.
 *
 * The founder: "It must never spend currency, send a message, purchase an
 * item or perform another consequential action without explicit player
 * confirmation." So every action is one of two kinds, and the kind is data,
 * here, not a decision a component makes:
 *
 * - **looking**: opens a screen or the map. Changes nothing. Runs on tap.
 * - **consequential**: spends Coins or sim time, buys, sends, books, travels.
 *   Never runs on tap: the interface shows a confirm card first, and the
 *   game's own intent does the work (`docs/design/COPILOT.md` §6).
 *
 * Nosy itself never performs either. It only proposes.
 */

export type CopilotActionId = 'show-on-map' | 'open-wallet' | 'open-job-board' | 'go-here';

export interface CopilotActionDef {
  readonly id: CopilotActionId;
  /** The key's label. Two words at most. */
  readonly label: string;
  readonly consequential: boolean;
}

export const COPILOT_ACTIONS: readonly CopilotActionDef[] = [
  { id: 'show-on-map', label: 'Show on map', consequential: false },
  { id: 'open-wallet', label: 'Open wallet', consequential: false },
  { id: 'open-job-board', label: 'Job board', consequential: false },
  /* A journey spends sim minutes, and a cab spends Coins. */
  { id: 'go-here', label: 'Go here', consequential: true },
];

export function copilotActionById(id: CopilotActionId): CopilotActionDef {
  const found = COPILOT_ACTIONS.find((action) => action.id === id);
  /* The id type is the table's own keys, so a miss is a programming error. */
  if (found === undefined) throw new Error(`Unknown copilot action ${id}`);
  return found;
}
