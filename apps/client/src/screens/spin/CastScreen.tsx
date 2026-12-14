import { useState } from 'react';
import { Check, Lock } from '../../shell/icons.ts';
import { CHARACTERS, SPIN_POOL, getCharacter, lifeOf, t, type CharacterId } from '@roomate/content';
import { Button, RaccoonMark, cx } from '../../ui/index.ts';
import { RaccoonPreview } from '../RaccoonPreview.tsx';
import { ScreenSheet } from '../../shell/ScreenSheet.tsx';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { chanceOf, rarityLabel, rarityOf } from './odds.ts';
import { Press } from '../../shell/Press.tsx';
import styles from './CastScreen.module.css';

/** Everyone the spin can deal, in the published draw order. */
const CAST: readonly CharacterId[] = SPIN_POOL.map((entrant) => entrant.id).filter((id) =>
  CHARACTERS.some((character) => character.id === id),
);

/**
 * The cast (docs/design/SPIN.md §6): every raccoon the spin can deal, each
 * one turnable and readable, yours marked. Picking one is shown and refused
 * plainly: not available yet, with no price, until the founder rules on
 * money (DECISIONS, 14 December late night).
 */
export function CastScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const mine = useProfile((s) => (s.created ? s.characterId : null));
  const [picked, setPicked] = useState<CharacterId>(mine ?? CAST[0] ?? 'boss');
  const character = getCharacter(picked);
  const life = lifeOf(picked);
  const rarity = rarityOf(picked);

  return (
    <ScreenSheet
      title={t('cast.title')}
      onBack={() => {
        back();
      }}
      size="wide"
      testId="cast-screen"
    >
      <div className={styles.layout}>
        <div className={styles.detail}>
          <div className={styles.stage}>
            <RaccoonPreview
              characterId={picked}
              grow
              height={150}
              interactive
              testId="cast-raccoon"
            />
            <span className={styles.turn}>{t('cast.turn')}</span>
          </div>
          <div className={styles.text}>
            <span className={styles.kicker}>
              {rarity === null ? null : rarityLabel(rarity)}
              {' · '}
              {t('cast.chance', { chance: chanceOf(picked) })}
            </span>
            <h2 className={styles.name}>
              {character.name}
              {picked === mine ? <span className={styles.yours}>{t('cast.yours')}</span> : null}
            </h2>
            <p className={styles.line}>{character.tagline}</p>
            <p className={styles.harder}>
              <strong>{t('spin.reveal.harder')}</strong> {life.harder}
            </p>
            <div className={styles.pick}>
              <Button
                variant="secondary"
                size="s"
                disabled
                icon={<Lock size={18} aria-hidden="true" />}
              >
                {t('cast.pick')}
              </Button>
              <span className={styles.later}>{t('cast.pick.later')}</span>
            </div>
          </div>
        </div>

        <ul className={styles.strip} aria-label={t('cast.title')}>
          {CAST.map((id) => (
            <li key={id}>
              <Press
                className={cx(styles.tile, id === picked && styles.on)}
                pressed={id === picked}
                onClick={() => {
                  setPicked(id);
                }}
                testId={`cast-${id}`}
              >
                <RaccoonMark characterId={id} variant="head" size={44} />
                <span className={styles.tileName}>{getCharacter(id).name}</span>
                {id === mine ? (
                  <span className={styles.mark} aria-label={t('cast.yours')}>
                    <Check size={14} aria-hidden="true" />
                  </span>
                ) : null}
              </Press>
            </li>
          ))}
        </ul>
      </div>
    </ScreenSheet>
  );
}
