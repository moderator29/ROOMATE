/**
 * The numbers behind accounts: the emailed code, the limits that keep the
 * code from being guessed or the inbox from being flooded, and how long a
 * browser stays signed in without playing.
 *
 * Founder's word, 16 December (`docs/refs/chat-prompts/2026-12-16-interiors-directive.md`,
 * follow-up 15): a 4-digit code, and a browser that does not ask again until
 * 10 days without playing.
 */
export const ACCOUNT_TUNING = {
  /** Digits in an emailed code. */
  codeDigits: 4,
  /** How long a code works after it is sent. */
  codeTtlSeconds: 10 * 60,
  /** Wrong tries before a code is dead and a new one is needed. */
  codeMaxAttempts: 5,
  /**
   * Wrong or right tries per address per day, across every code. New codes
   * never buy more guesses: at most this many in ten thousand a day.
   */
  codeTriesPerEmailPerDay: 12,
  /** How soon a player may ask for the code again. */
  resendAfterSeconds: 30,
  /** Codes one address may be sent in an hour. */
  sendsPerEmailPerHour: 5,
  /** Codes one network address may ask for in an hour, across all emails. */
  sendsPerAddressPerHour: 20,
  /** How long the one-time grant to set a new password lasts. */
  resetGrantTtlSeconds: 10 * 60,
  /** Tries on a reset grant before it is dead. */
  resetGrantMaxAttempts: 3,
  /** Per network address, per minute, in each running copy of the route. */
  perMinute: {
    send: 6,
    verify: 20,
    check: 90,
    claim: 20,
    login: 15,
  },
  /** Sign-in tries against one name or email in ten minutes. */
  loginPerIdentifierPer10Min: 10,
  /** Days without playing before a browser must sign in again. */
  idleSignOutDays: 10,
  /** How often the "last played" mark is refreshed while playing. */
  activityBeatSeconds: 60,
  /** Wait after the last keystroke before a username is checked. */
  usernameCheckDebounceMs: 320,
  /** Suggestions offered under a taken name. */
  usernameSuggestions: 4,
  /** Password length bounds. 72 is where the stored hash stops reading. */
  passwordMin: 8,
  passwordMax: 72,
} as const;
