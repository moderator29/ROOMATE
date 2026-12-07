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
import { Play } from 'lucide-react';
import { PLAYABLE_CHARACTERS, t } from '@roomate/content';
import { normaliseRoomCode, type CharacterId } from '@roomate/shared';
import { unlockAudio, playSound } from '../audio/bus.ts';
import { takenCharacters } from './config.ts';
import './net.css';
import './join.css';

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
    void unlockAudio().then(() => playSound('tap'));
    onJoin({
      name: trimmed,
      characterId,
      code: code.length > 0 ? normaliseRoomCode(code) : null,
    });
  };

  return (
    <div className="join" data-testid="join-gate">
      <div className="join__panel">
        <h1 className="join__title">ROOMATE</h1>
        <p className="join__line">
          {initialCode === null
            ? 'Open a flat and invite a friend.'
            : `Joining flat ${initialCode}`}
        </p>

        <label className="join__label" htmlFor="join-name">
          {t('join.name.label')}
        </label>
        <input
          id="join-name"
          className="join__input"
          data-testid="join-name"
          value={name}
          maxLength={16}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
          placeholder={t('join.name.placeholder')}
        />

        <span className="join__label">Your raccoon</span>
        <div className="join__cast">
          {PLAYABLE_CHARACTERS.map((character) => (
            <button
              key={character.id}
              type="button"
              className={`join__pick${character.id === characterId ? ' join__pick--on' : ''}`}
              style={{ borderColor: character.accentColour }}
              onClick={() => {
                setChosen(true);
                setCharacterId(character.id);
              }}
              data-testid={`pick-${character.id}`}
            >
              {character.name}
            </button>
          ))}
        </div>

        <label className="join__label" htmlFor="join-code">
          {t('join.code.label')}
        </label>
        <input
          id="join-code"
          className="join__input join__input--code"
          data-testid="join-code"
          value={code}
          maxLength={4}
          autoComplete="off"
          onChange={(event) => setCode(normaliseRoomCode(event.target.value))}
          placeholder={t('join.code.placeholder')}
        />

        <button
          type="button"
          className="net-button join__play"
          onClick={play}
          disabled={!canPlay}
          data-testid="play"
        >
          <Play size={18} aria-hidden />
          Play
        </button>
      </div>
    </div>
  );
}
