/**
 * The four in the hero. They hop in one after another once their picture is
 * here, then the pieces make way for the one whole picture. With less motion
 * asked for they are simply standing there.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { lessMotion } from '../day/useScene.ts';
import { HERO_CAST } from '../media/landingPictures.ts';
import scene from '../media/scene.module.css';
import { TwoWay } from '../media/TwoWay.tsx';
import { CAST_PIECES } from './castPieces.ts';
import styles from './hero.module.css';

type Turn = 'waiting' | 'arriving' | 'here';

export function HeroCast({ onLanded }: { readonly onLanded: () => void }): React.JSX.Element {
  const [turn, setTurn] = useState<Turn>(() => (lessMotion() ? 'here' : 'waiting'));
  const last = CAST_PIECES.length - 1;
  return (
    <>
      <TwoWay
        picture={HERO_CAST}
        alt=""
        className={cx(scene.picture, turn !== 'here' && styles.unseen)}
        first
        onLoad={() => {
          setTurn((now) => (now === 'waiting' ? 'arriving' : now));
        }}
      />
      {turn === 'arriving'
        ? CAST_PIECES.map((piece, index) => (
            <span
              key={piece.id}
              className={styles.piece}
              style={vars({
                '--i': String(index),
                '--cut-wide': piece.wide,
                '--cut-tall': piece.tall,
                '--feet-wide': `${String(piece.feet.wide)}%`,
                '--feet-tall': `${String(piece.feet.tall)}%`,
              })}
              onAnimationEnd={() => {
                if (index !== last) return;
                setTurn('here');
                onLanded();
              }}
            >
              <TwoWay
                picture={HERO_CAST}
                alt=""
                className={cx(scene.picture, styles.cutout)}
                first
              />
            </span>
          ))
        : null}
    </>
  );
}
