/**
 * How long each action takes to get into and out of, in seconds: the one
 * table the body (`CharacterRig`) plays by and the server times by.
 *
 * `enter` runs from standing on the stand point to the held pose, the steps
 * round and the settle at the end of it included. `leave` is the way back to
 * standing free. Somebody who gives a new order while he is getting up is
 * quicker (`leaveHurried`), never slower, so `leave` is the longest it takes.
 */
export const ACTION_SECONDS = {
  sit: { enter: 2.1, leave: 1.5, leaveHurried: 0.7 },
  sleep: { enter: 4.6, leave: 3.8, leaveHurried: 3.8 },
} as const satisfies Readonly<
  Record<string, { readonly enter: number; readonly leave: number; readonly leaveHurried: number }>
>;
export type TimedAction = keyof typeof ACTION_SECONDS;
