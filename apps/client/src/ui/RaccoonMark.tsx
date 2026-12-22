import { useEffect, useState } from 'react';
import { getCharacter, type CharacterId } from '@roomate/content';
import { FlatRaccoon } from './FlatRaccoon.tsx';
import { moodPortrait, type MoodFace } from './moodFaces.ts';
import styles from './RaccoonMark.module.css';

/** Longer than the portrait's fade (`--dur-base`): the drawing stays until it is covered. */
const COVERED_MS = 400;

export interface RaccoonMarkProps {
  readonly characterId: CharacterId;
  /** `head` for avatars, `body` for the creation pedestals. */
  readonly variant?: 'head' | 'body';
  readonly size?: number;
  /** The face he is wearing now, on a `head`. Left out, he looks as he usually does. */
  readonly mood?: MoodFace | undefined;
  readonly title?: string | undefined;
}

/** Where `pnpm portraits` writes, and what the renderer calls each shot. */
function portraitSource(characterId: CharacterId, variant: 'head' | 'body'): string {
  return `/assets/portraits/${characterId}-${variant}.png`;
}

/**
 * A raccoon's face, wherever the interface needs one.
 *
 * It is a **real render of the real model**: `tools/portraits/` stands each
 * of the nineteen approved GLBs in the studio booth, at one camera and one
 * light rig, and writes a PNG. Every screen that shows a raccoon's face goes
 * through this component, so they all got the portraits at once and no screen
 * had to learn anything new — the props are the ones they were already
 * passing.
 *
 * Underneath it, until it has arrived, is `FlatRaccoon`: the vector raccoon this component
 * used to be. The portrait is a file on the network, so there is a frame or
 * two — or a whole slow connection — where there is nothing to show, and a
 * hole where a face goes is the one thing worse than a drawing of one. The
 * flat mark is drawn in the same frame as the panel around it, from the
 * character's own two colours, and the portrait fades up over it. If the
 * portrait never arrives, or a character has no model yet to render one
 * from, the drawing is simply what you see and nothing announces a failure.
 * Once the portrait is up the drawing goes: the two are not the same outline,
 * and its tail and paws stuck out from behind a full-length render.
 */
export function RaccoonMark({
  characterId,
  variant = 'head',
  size = 48,
  mood,
  title,
}: RaccoonMarkProps): React.JSX.Element {
  const character = getCharacter(characterId);
  const label = title ?? character.name;
  const [shown, setShown] = useState(false);
  const [covered, setCovered] = useState(false);
  const [missing, setMissing] = useState(false);

  /* Another raccoon in the same place starts again from his own drawing. */
  const [drawnFor, setDrawnFor] = useState(characterId);
  if (drawnFor !== characterId) {
    setDrawnFor(characterId);
    setShown(false);
    setCovered(false);
    setMissing(false);
  }

  useEffect(() => {
    if (!shown) return undefined;
    const timer = window.setTimeout(() => {
      setCovered(true);
    }, COVERED_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [shown]);

  // No model, no portrait: the raccoons still being made have only the
  // drawing, and asking the network for a file we know is not there would
  // buy a 404 in the console on every render.
  const portrait =
    character.model === null || missing
      ? null
      : mood !== undefined && variant === 'head'
        ? moodPortrait(characterId, mood)
        : portraitSource(characterId, variant);
  const height = variant === 'head' ? size : size * 1.45;

  return (
    <span
      className={styles.mark}
      style={{ width: size, height }}
      role="img"
      aria-label={label}
      /* The one way a test, or a person with the inspector open, can tell a
         rendered portrait from the drawing underneath it: both are a raccoon
         of the right colours at the right size, and a screenshot of the two
         at 30 pixels is not an argument. */
      data-portrait={shown ? 'rendered' : 'drawn'}
    >
      {covered ? null : <FlatRaccoon characterId={characterId} variant={variant} size={size} />}
      {portrait === null ? null : (
        <img
          key={portrait}
          className={shown ? `${styles.portrait} ${styles.shown}` : styles.portrait}
          src={portrait}
          alt=""
          width={size}
          height={height}
          decoding="async"
          loading="lazy"
          draggable={false}
          onLoad={() => {
            setShown(true);
          }}
          onError={() => {
            setMissing(true);
          }}
        />
      )}
    </span>
  );
}
