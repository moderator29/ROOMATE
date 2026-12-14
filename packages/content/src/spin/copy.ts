/**
 * What the spin's data layer says when it cannot deal, and what a checked
 * proof says. The spin screens themselves are Lane 35's; these are the
 * states the data can be in. Twelve words or fewer, no emoji.
 */
export const SPIN_COPY = {
  'spin.error.network': 'No connection. Your spin is safe, try again.',
  'spin.error.signedout': 'Sign in to be dealt a raccoon.',
  'spin.error.wait': 'A new room opens {date}.',
  'spin.error.generic': 'The spin did not go through. Try again.',
  'spin.proof.ok': 'Checked: the answer was fixed before you spun.',
  'spin.proof.bad': 'This proof does not add up. Tell us in Help.',
} as const;
