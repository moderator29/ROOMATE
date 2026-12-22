/** The head of the sheet for somebody on the map: who he is, and where he is off to. */

import { t } from '@roomate/content';
import { IconButton, Portrait } from '../../kit/index.ts';
import { nameOfPerson, type PersonNow } from '../people.ts';
import { recordOf } from '../registry.ts';
import { ArrowLeft } from './icons.ts';
import styles from './CityMap.module.css';

const WHERE = {
  bound: 'nav.person.bound',
  there: 'nav.person.at',
  homeward: 'nav.person.home',
} as const;

export function PersonHead({
  person,
  onBack,
}: {
  readonly person: PersonNow;
  readonly onBack: () => void;
}): React.JSX.Element {
  return (
    <div className={styles.placeHead}>
      <IconButton
        icon={ArrowLeft}
        label={t('nav.back.list')}
        onClick={onBack}
        testId="person-back"
      />
      <span className={styles.personFace} aria-hidden="true">
        <Portrait characterId={person.id} size="m" />
      </span>
      <div className={styles.placeTitle}>
        <h2 className={styles.title} data-testid="person-name">
          {nameOfPerson(person.id)}
        </h2>
        <p className={styles.sub}>
          {t(WHERE[person.is], { place: recordOf(person.place)?.name ?? '' })}
        </p>
      </div>
    </div>
  );
}
