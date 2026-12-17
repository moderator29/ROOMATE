/**
 * A slot whose take is still being filmed (`MEET_TAKE_SLOTS`): a quiet card
 * in the preview cut naming the place, so the cut can be watched end to end
 * before every take is in. The delivered take replaces it in the master.
 */

import styles from './endCard.module.css';

const PLACES: Readonly<Record<string, string>> = {
  bedroom: 'The bedroom clean-up',
  laundry: 'The laundry',
  landlord: 'The landlord knocks',
  nextdoor: 'Next door for a lamp',
  nurseflat: 'Inside Flat 3C',
  stairwell: 'The stairwell and the neighbours',
  street: 'Market Row in the sleet',
  lobby: 'Tern House lobby',
  friend: 'The bell at 12A',
  studio: 'Inside Studio 12A',
  roof: 'The roof at dusk',
};

export function SlotCard({ id }: { readonly id: string }): React.JSX.Element {
  return (
    <div className={styles.card}>
      <div className={styles.words}>
        <p className={styles.turn}>{PLACES[id] ?? id}</p>
        <p className={styles.sub}>Take on its way</p>
      </div>
    </div>
  );
}
