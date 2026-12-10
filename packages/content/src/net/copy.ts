/**
 * Every word the multiplayer layer shows: the connection chip, the invite
 * sheet and sending Coin to the raccoon in front of you.
 *
 * Same contract as `SHELL_COPY`: a screen never types a sentence, and a line
 * with a figure in it carries a `{placeholder}`. One table per lane, so the
 * lanes do not queue on one file.
 */

import type { CoinRefusal } from '@roomate/shared';

export const NET_COPY = {
  'net.offline': 'Playing offline',
  'net.offline.retry': 'Try to connect',
  'net.connecting': 'Finding people',
  'net.reconnecting': 'Back in a moment',
  'net.alone': 'Just you here',
  'net.here.one': '1 other here',
  'net.here.n': '{count} others here',
  'net.open': 'Play together',

  'invite.title': 'Play together',
  'invite.lead': 'Share your flat with a friend. They walk straight in.',
  'invite.offline': 'The game server is resting. You can still play alone.',
  'invite.retry': 'Try again',
  'invite.open': 'Open my flat to a friend',
  'invite.opening': 'Opening your flat',
  'invite.code': 'Flat code',
  'invite.share': 'Share invite',
  'invite.copy': 'Copy link',
  'invite.copied': 'Link copied',
  'invite.share.text': 'Come and live with me in ROOMATE. Flat code {code}.',
  'invite.join.heading': 'Got a code?',
  'invite.join.label': 'Flat code',
  'invite.join.hint': 'Four letters',
  'invite.join': 'Join flat',
  'invite.joining': 'Knocking',
  'invite.join.bad': 'A flat code is four letters.',
  'invite.join.missing': 'No flat with that code.',
  'invite.join.full': 'That flat is full.',
  'invite.join.failed': 'Could not reach the game server.',
  'invite.in': 'You share flat {code}',
  'invite.leave': 'Go back to my own flat',
  'invite.close': 'Close',

  'coin.prompt': 'Send Coin to {name}',
  'coin.title': 'Send Coin',
  'coin.to': 'To {name}',
  'coin.send': 'Send {amount}',
  'coin.sending': 'Sending',
  'coin.sent': 'Sent {amount} to {name}',
  'coin.received': '{name} sent you {amount}',
  'coin.close': 'Close',
  'coin.guest': 'Sign in to send Coin to other players.',
  'coin.they.guest': '{name} is not signed in, so cannot take Coin.',

  'coin.refused.unavailable': 'Coin cannot move between players right now.',
  'coin.refused.sign-in': 'Both of you need to be signed in.',
  'coin.refused.gone': 'They have wandered off.',
  'coin.refused.too-far': 'Walk up to them first.',
  'coin.refused.closed': 'They are not taking Coin from anyone.',
  'coin.refused.too-soon': 'One at a time. Try again in a moment.',
  'coin.refused.too-much': 'That is more than one send can carry.',
  'coin.refused.short': 'Not enough Coin in your jar.',
  'coin.refused.failed': 'That did not go through. Nothing moved.',
  'coin.refused.self': 'You cannot pay yourself.',
} as const satisfies Record<string, string> & Record<`coin.refused.${CoinRefusal}`, string>;

export type NetCopyId = keyof typeof NET_COPY;

export type NetCopyVars = Readonly<Record<string, string | number>>;

/** Look up a line by its id, filling any `{placeholders}` it carries. */
export function mp(id: NetCopyId, vars?: NetCopyVars): string {
  const line: string = NET_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
