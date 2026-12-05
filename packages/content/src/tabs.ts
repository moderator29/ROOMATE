/**
 * What the in-flat tabs say while the rooms behind them are being built.
 *
 * Keyed by tab id, written as the flat would say it rather than as a
 * placeholder: nothing here reads as "coming soon", because nothing a player
 * can see is allowed to. When a tab grows a real screen, its line goes.
 */

export const FLAT_TAB_LINES: Readonly<Record<string, string>> = {
  shop: 'The corner shop shuts at six. It is always six.',
  inventory: 'Your pockets: one receipt, half a biscuit.',
  map: 'The city map is on the hall wall, upside down.',
  friends: 'Everyone you know is already in this flat.',
  leaderboard: 'The flat league table. You are fourth of three.',
  events: 'Nothing on tonight. The bins go out on Tuesday.',
};
