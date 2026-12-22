/**
 * What a purse rule is: the pure function that says what a thing costs or
 * pays.
 *
 * The server owns the purse and will not take an amount from a client. It
 * asks a rule instead. A rule is given what the player asked for and what
 * they have, and answers with an amount, the words for the ledger line, and
 * what the player now owns. It reads no clock and no random number: the
 * server passes the date in, so the same ask always gets the same answer.
 *
 * The server adds what a rule cannot know: whether the purse can afford it,
 * whether this press was already answered, whether a once-only earning has
 * been paid, and how fast earning is believable.
 */

export interface PurseAsk {
  /** The rule's own name: `item`, `chore`. */
  readonly type: string;
  /** The thing: an item id, a chore id, `day-12`. */
  readonly id: string;
  /** How many, 1 to 99. */
  readonly count: number;
  /** Whatever else the rule needs: a venue, a route. Never an amount. */
  readonly params: Readonly<Record<string, string | number | boolean>>;
  /** The server's own date, `YYYY-MM-DD`, for rules that pay once a day. */
  readonly dayKey: string;
}

/** What the rule may read about the player. */
export interface PurseSight {
  readonly balanceMinor: number;
  /** Item id to how many they own. */
  readonly owned: Readonly<Record<string, number>>;
}

export type PurseQuote =
  | {
      readonly ok: true;
      /** Always positive. Whether it is paid or earned is the intent's kind. */
      readonly amountMinor: number;
      /** The words for the ledger line. */
      readonly label: string;
      /** What a spend buys: item id to count, added to what they own. */
      readonly grants?: Readonly<Record<string, number>>;
      /** Set for an earning that is paid once: `day-bonus:day-12`. */
      readonly onceKey?: string;
    }
  | { readonly ok: false; readonly code: 'unknown' | 'invalid' | 'owned' };

export type PurseRule = (ask: PurseAsk, sight: PurseSight) => PurseQuote;

/** The rules the server prices by, one per type, apart for spending and earning. */
export interface PurseRules {
  readonly spend: Readonly<Record<string, PurseRule>>;
  readonly earn: Readonly<Record<string, PurseRule>>;
}
