/**
 * Every word the player-to-player screens say.
 *
 * Its own table beside the data it describes, the way pause, work, transit
 * and life each keep theirs. Two rules are stricter here than elsewhere:
 *
 * - **Nothing promises a feature that is not built.** Typed messages and
 *   voice notes arrived on 9 December 2026; their words are in `chatCopy.ts`.
 * - **Every refusal says what to do next.** A stranger refusing your coins
 *   with no reason is how a player decides the game is broken.
 *
 * House style: twelve words or fewer, no currency symbol, no emoji, no
 * country, and a singular line gets its own id.
 */

export const SOCIAL_COPY = {
  /* ------------------------------------------------------- the place */
  'social.door': 'Out there',
  'social.title': 'Out there',
  'social.lead': 'Real raccoons, played by real people. Walk up and say something.',
  'social.open': 'Open a flat',
  'social.open.note': 'Opens a flat and gives you a link to share.',
  'social.join': 'Join by code',
  'social.join.note': 'Four letters, from whoever invited you.',
  'social.code.label': 'Room code',
  'social.code.bad': 'A room code is four letters, like BCDF.',
  'social.back': 'Leave',
  'social.invite': 'Copy invite',
  'social.invite.done': 'Invite link copied.',
  'social.invite.failed': 'Could not copy. Read them the code.',
  'social.here.one': '1 raccoon here',
  'social.here': '{count} raccoons here',
  'social.alone': 'Nobody else yet. Share the link.',
  'social.safety': 'How this is kept safe',

  /* ----------------------------------------------- telling people apart */
  'social.mark.player': 'Played by somebody',
  'social.mark.you': 'You',

  /* ------------------------------------------------------ the card */
  'near.title': 'Who is this',
  'near.player': 'A real player.',
  'near.level': 'Level {level}',
  'near.walk': 'Walk closer to talk to them.',
  'near.say': 'Say something',
  'near.give': 'Give them something',
  'near.report': 'Mute and report',
  'near.close': 'Close',

  /* ------------------------------------------------------ saying things */
  'say.title': 'Say something',
  'say.lead': 'Pick a line, or type one in Chat.',
  'say.why': 'Quick lines always reach people, whatever their settings.',
  'say.sent': 'Said.',
  'say.too.soon': 'Give them a moment to answer.',

  /* ------------------------------------------------------ giving coins */
  'give.title': 'Give coins',
  'give.lead': 'A set amount, and it does not come back.',
  'give.to': 'To {name}',
  'give.have': 'You have',
  'give.confirm': 'Give {label}',
  'give.sent': 'Sent to {name}.',
  'give.got': '{name} gave you something.',
  'give.none': 'Nothing to give today. The cap resets tomorrow.',
  'give.server': 'The server sets every amount. Your game cannot change it.',

  /* -------------------------------------------------- when it will not go */
  'give.no.gift': 'That gift is not one this flat knows.',
  'give.not.near': 'Stand next to them first.',
  'give.too.soon': 'One at a time. Try again in a moment.',
  'give.day.cap': 'That is all you can give away today.',
  'give.player.cap': 'That is all you can give them today.',
  'give.short': 'Not enough coins. Earn some first.',
  'give.closed': 'They are not taking coins from strangers.',
  'give.blocked': 'You muted them. Nothing goes either way.',
  'give.gone': 'They left the flat.',
  'give.self': 'That is you.',
  'give.unavailable': 'Coin cannot move between players right now.',
  'give.failed': 'That did not go through. Try again.',

  /* --------------------------------------------------- muting, reporting */
  'report.title': 'Mute and report',
  'report.lead': 'They stop reaching you. Pick what happened.',
  'report.why': 'Muting works at once. The report goes to the flat server.',
  'report.send': 'Mute and report',
  'report.done': 'Muted. Nothing of theirs reaches you.',
  'report.too.soon': 'One report at a time.',
  'report.muted': 'Muted',
  'report.unmute': 'Unmute them',

  /* ---------------------------------------------------- the safety floor */
  'safety.title': 'How this is kept safe',
  'safety.text.one': 'Typed lines and voice can be turned off in Chat.',
  'safety.text.two': 'The server sets every amount. A gift is never a surprise.',
  'safety.text.three': 'Muting is instant, and it stops coins as well as words.',
  'safety.text.four': 'Nothing here costs real money. No coin was ever bought.',
  'safety.choose': 'Who can reach you is yours to set, in the Den.',
} as const;

export type SocialCopyId = keyof typeof SOCIAL_COPY;

export type SocialCopyVars = Readonly<Record<string, string | number>>;

/** One line, with its placeholders filled. The only way these screens speak. */
export function ts(id: SocialCopyId, vars?: SocialCopyVars): string {
  const line = SOCIAL_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
