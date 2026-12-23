/**
 * The hero's photograph, filling its box. When the light changes the next
 * frame is fetched first and then fades in over the last one; nothing is
 * drawn on either.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { lessMotion } from '../day/useScene.ts';
import scene from '../media/scene.module.css';
import { TwoWay } from '../media/TwoWay.tsx';
import type { HourLook } from './hello.ts';
import { lightOf } from './heroLights.ts';
import styles from './hero.module.css';

export function HeroPicture({
  look,
  alt,
  first,
}: {
  readonly look: HourLook;
  readonly alt: string;
  readonly first?: boolean;
}): React.JSX.Element {
  const [shown, setShown] = useState(look);
  const [ready, setReady] = useState(false);
  return (
    <>
      <TwoWay picture={lightOf(shown)} alt={alt} className={scene.picture} first={first} />
      {look === shown ? null : (
        <span
          key={look}
          className={cx(styles.next, ready && styles.arrived)}
          onTransitionEnd={() => {
            setShown(look);
            setReady(false);
          }}
        >
          <TwoWay
            picture={lightOf(look)}
            alt=""
            className={scene.picture}
            first
            onLoad={() => {
              if (lessMotion()) setShown(look);
              else setReady(true);
            }}
          />
        </span>
      )}
    </>
  );
}
