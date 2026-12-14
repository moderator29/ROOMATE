/**
 * A stand-in for Agent A1's start screen.
 *
 * It exists so the network layer can be played and tested before the real
 * title and character picker land: a name, a raccoon, and one Play button
 * that unlocks audio inside the tap, as iPhone requires. When A1's screen
 * arrives it should call `unlockAudio()` on its own Play button and render
 * `<NetGame …>` with the same three values; this file then goes.
 */

import { useEffect, useState } from 'react';
import { Play } from '../ui/icons/index.ts';
import { PLAYABLE_CHARACTERS, t } from '@roomate/content';
import { normaliseRoomCode, type CharacterId } from '@roomate/shared';
import { unlockAudio } from '../audio/bus.ts';
import { takenCharacters } from './config.ts';
import { Button, Chip, Field, NightCity, Wordmark } from '../ui/index.ts';
import styles from './JoinGate.module.css';
import '../shell/motion.css';
import '../shell/material.css';

export interface JoinDetails {
  readonly name: string;
  readonly characterId: CharacterId;
  readonly code: string | null;
}

export interface JoinGateProps {
  readonly initialCode: string | null;
  readonly onJoin: (details: JoinDetails) => void;
}

export function JoinGate({ initialCode, onJoin }: JoinGateProps): React.JSX.Element {
  const [name, setName] = useState('');
  const [characterId, setCharacterId] = useState<CharacterId>(PLAYABLE_CHARACTERS[0].id);
  const [code, setCode] = useState(initialCode ?? '');
  /** True once the player has picked for themselves; we stop suggesting then. */
  const [chosen, setChosen] = useState(false);

  /**
   * Joining a flat somebody is already in? Start on a raccoon nobody there is
   * wearing, so two devices in the same room are visibly two characters. The
   * player can override it, and once they do we leave their choice alone.
   */
  useEffect(() => {
    if (initialCode === null) return;
    let live = true;
    void takenCharacters(initialCode).then((taken) => {
      if (!live || chosen || taken.length === 0) return;
      const free = PLAYABLE_CHARACTERS.find((character) => !taken.includes(character.id));
      if (free) setCharacterId(free.id);
    });
    return () => {
      live = false;
    };
  }, [initialCode, chosen]);

  const trimmed = name.trim();
  const canPlay = trimmed.length > 0;

  const play = (): void => {
    // Inside the tap: Safari on iPhone unlocks audio here and nowhere else.
    void unlockAudio();
    onJoin({
      name: trimmed,
      characterId,
      code: code.length > 0 ? normaliseRoomCode(code) : null,
    });
  };

  return (
    <div className={styles.join} data-testid="join-gate">
      <NightCity />
      <span className={styles.scrim} aria-hidden="true" />
      <div className={styles.panel}>
        <span className={styles.mark}>
          <Wordmark width={160} compact idle={false} />
        </span>
        <p className={styles.line}>
          {initialCode === null ? t('join.line.new') : t('join.line.code', { code: initialCode })}
        </p>

        <Field
          label={t('join.name.label')}
          value={name}
          maxLength={16}
          onChange={setName}
          placeholder={t('join.name.placeholder')}
          testId="join-name"
        />

        <div className={styles.group} role="group" aria-labelledby="join-cast">
          <span id="join-cast" className={styles.label}>
            {t('join.cast.label')}
          </span>
          <div className={styles.cast}>
            {PLAYABLE_CHARACTERS.map((character) => (
              <Chip
                key={character.id}
                selected={character.id === characterId}
                onClick={() => {
                  setChosen(true);
                  setCharacterId(character.id);
                }}
                testId={`pick-${character.id}`}
              >
                {character.name}
              </Chip>
            ))}
          </div>
        </div>

        <Field
          label={t('join.code.label')}
          value={code}
          maxLength={4}
          onChange={(value) => {
            setCode(normaliseRoomCode(value));
          }}
          placeholder={t('join.code.placeholder')}
          testId="join-code"
        />

        <Button
          size="l"
          block
          onClick={play}
          disabled={!canPlay}
          icon={<Play size={18} aria-hidden="true" />}
          testId="play"
        >
          {t('join.action.play')}
        </Button>
      </div>
    </div>
  );
}
