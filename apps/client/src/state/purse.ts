/**
 * The wallet port: which purse play reads and spends.
 *
 * One honest purse (DECISIONS, 16 December). In play, every till, wage and
 * reward moves the game purse: the local purse the Jar keeps, keyed so a
 * reload never pays twice (`useJar`, `tillWallet`, `settleTill`). That is
 * purse A, and it is what ships, signed in or not.
 *
 * The account wallet on the server (`lib/wallet.ts`) is read only on the
 * account screens, labelled "Account coins", until the server settles wages
 * itself. Purse B moves play onto it: the shop's live till and Coin between
 * players. It is switched on only by `VITE_PURSE=account` on a local build
 * that has B's migrations, never on a hosted one without the founder.
 *
 * The client never tells the server it earned anything, under either purse.
 */

export type PurseSource = 'game' | 'account';

/** The purse play spends. Anything but the B switch is the game purse. */
export function purseSource(): PurseSource {
  const value: unknown = import.meta.env['VITE_PURSE'];
  return value === 'account' ? 'account' : 'game';
}
