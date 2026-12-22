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
  /** The sim day of the purse's own life it is now, by the server's clock. */
  readonly day: number;
  /**
   * Which of this player's lives is asking, by the server's own count: 1 is
   * the first, and starting over makes the next. A day's number comes round
   * again in every life, so a key made from one says which life as well.
   */
  readonly life: number;
  /** Everything this purse has been paid for, oldest first, in every life. */
  readonly earned: readonly PastEarning[];
}

/** One thing a purse was paid for before. */
export interface PastEarning {
  readonly type: string;
  readonly id: string;
  /** The sim day of the purse's life it was paid on. */
  readonly day: number;
}

export type PurseQuote =
  | {
      readonly ok: true;
      /** Always positive. Whether it is paid or earned is the intent's kind. */
      readonly amountMinor: number;
      /** The words for the ledger line. */
      readonly label: string;
      /** Set for an earning that is paid once: `day-bonus:life-2:day-12`. */
      readonly onceKey?: string;
      /** Set for an earning paid at most once in a day of the purse's own, whatever it was for. */
      readonly oncePerDay?: boolean;
    }
  | { readonly ok: false; readonly code: 'unknown' | 'invalid' | 'owned' | 'limit' };

export type PurseRule = (ask: PurseAsk, sight: PurseSight) => PurseQuote;

/**
 * The rules the server prices by, one per type, apart for spending and
 * earning.
 *
 * Buying a thing from the catalogue is not one of these: that is `buyOnce`
 * in `items/till.ts`, which moves the coins and the thing together. A spend
 * rule here is for something paid for and not owned afterwards: a fare, a
 * fee.
 */
export interface PurseRules {
  readonly spend: Readonly<Record<string, PurseRule>>;
  readonly earn: Readonly<Record<string, PurseRule>>;
}
