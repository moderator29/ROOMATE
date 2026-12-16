/**
 * What a username may be, the names nobody may take, and the words that
 * spoil a name wherever they hide in it.
 *
 * The rules (founder's brief, 16 December): 3 to 20 characters; letters,
 * numbers, underscore and dot; unique whatever the letter case. Two more
 * the way the big apps do it: a dot never starts or ends a name or comes
 * twice in a row, and a name has at least one letter.
 *
 * The lists are short on purpose. A long list catches innocent names
 * ("Scunthorpe"); these are the plain cases. Matching folds look-alike
 * digits and drops separators first (`packages/sim/src/accounts/username.ts`).
 */
export const USERNAME_RULES = {
  min: 3,
  max: 20,
  /** Only these characters, any case. */
  allowed: /^[A-Za-z0-9_.]+$/,
} as const;

/** Whole names kept for the game, its staff and the systems people trust. */
export const RESERVED_USERNAMES: readonly string[] = [
  'about',
  'account',
  'accounts',
  'admin',
  'administrator',
  'api',
  'app',
  'billing',
  'bot',
  'ceo',
  'contact',
  'dev',
  'developer',
  'eben',
  'ebenstudio',
  'everyone',
  'founder',
  'help',
  'hello',
  'here',
  'info',
  'landlord',
  'login',
  'logout',
  'mail',
  'me',
  'mod',
  'moderator',
  'mods',
  'news',
  'noreply',
  'nosy',
  'null',
  'official',
  'owner',
  'play',
  'privacy',
  'register',
  'root',
  'security',
  'settings',
  'signin',
  'signup',
  'staff',
  'support',
  'system',
  'team',
  'terms',
  'undefined',
  'username',
  'webmaster',
  'www',
  'you',
];

/** Pieces a name may not contain at all: the game's own name and staff claims. */
export const RESERVED_USERNAME_PARTS: readonly string[] = [
  'roomate',
  'roommate',
  'official',
  'moderator',
  'administrator',
  'getroomate',
];

/**
 * Pieces that make a name unkind wherever they appear, matched after
 * folding. Slurs and the plainest profanity, nothing clever. Extend with
 * care: every stem here is a name somebody innocent can no longer have.
 */
export const BLOCKED_USERNAME_PARTS: readonly string[] = [
  'fuck',
  'shit',
  'cunt',
  'bitch',
  'whore',
  'slut',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'nazi',
  'hitler',
  'paedo',
  'tranny',
  'pussy',
  'porn',
  'penis',
  'vagina',
  'asshole',
  'kkk',
];

/**
 * Words that are only unkind on their own, because they hide inside
 * innocent ones ("spicy", "peacock", "therapist", "torpedo"). Matched
 * against the whole name and against each piece between underscores,
 * dots and digits.
 */
export const BLOCKED_USERNAME_WORDS: readonly string[] = [
  'spic',
  'cock',
  'dick',
  'pedo',
  'rapist',
  'rape',
  'fuk',
  'chink',
  'kike',
  'fag',
  'sex',
];

/**
 * Words a suggestion may borrow, in the game's own voice: the flat, the den,
 * a raccoon's habits. Kept short so name plus word stays under twenty.
 */
export const USERNAME_SUGGESTION_WORDS: readonly string[] = [
  'den',
  'flat',
  'snacks',
  'bins',
  'night',
  'paws',
  'mask',
  'couch',
];

/** Names offered when what was typed gives nothing to build on. */
export const USERNAME_FALLBACK_BASES: readonly string[] = [
  'raccoon',
  'roomie',
  'trashpanda',
  'nightpaws',
  'snackbandit',
];
