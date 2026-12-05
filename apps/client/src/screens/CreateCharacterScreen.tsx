import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DEMO_CHARACTERS,
  PERSONALITIES,
  type CharacterId,
  type PersonalityId,
} from '@roomate/content';
import { Button, Field, Panel, RaccoonMark, Screen, cx, tap, vars } from '../ui/index.ts';
import { displayNameError, DISPLAY_NAME_MAX, useProfile } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './CreateCharacterScreen.module.css';

/** The batch 3 flow. Gate 1 fills all four; the wardrobe grows inside step 3. */
const STEPS = ['Raccoon', 'Personality', 'Look', 'Name'] as const;

export interface CreateCharacterScreenProps {
  /**
   * A live 3D preview for one pedestal. Leave it out and the screen draws the
   * character's own silhouette and colours instead, which is what Gate 1
   * ships until the turning raccoons land.
   */
  readonly renderPreview?: (characterId: CharacterId, selected: boolean) => ReactNode;
}

export function CreateCharacterScreen({
  renderPreview,
}: CreateCharacterScreenProps): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const profile = useProfile();
  const setIdentity = useProfile((s) => s.setIdentity);
  const pushToast = useToasts((s) => s.push);

  const [step, setStep] = useState(0);
  const [characterId, setCharacterId] = useState<CharacterId>(profile.characterId);
  const [personality, setPersonality] = useState<PersonalityId>(profile.personality);
  const [name, setName] = useState(profile.name);
  const [touched, setTouched] = useState(profile.name !== '');

  const index = DEMO_CHARACTERS.findIndex((c) => c.id === characterId);
  const safeIndex = index < 0 ? 0 : index;
  const chosen = DEMO_CHARACTERS[safeIndex] ?? DEMO_CHARACTERS[0];
  const nameError = touched ? displayNameError(name) : null;
  const canFinish = displayNameError(name) === null;

  const cycle = (delta: number): void => {
    tap();
    const next = (safeIndex + delta + DEMO_CHARACTERS.length) % DEMO_CHARACTERS.length;
    const picked = DEMO_CHARACTERS[next];
    if (picked) setCharacterId(picked.id);
  };

  const finish = (): void => {
    setIdentity({ name: name.trim(), characterId, personality });
    pushToast('Your raccoon is ready.', 'success');
    tap([12, 40, 12]);
    go('play');
  };

  return (
    <Screen
      testId="create-screen"
      header={
        <SubHeader
          title="Create your raccoon"
          onBack={() => {
            back('home');
          }}
        />
      }
    >
      <ol className={styles.steps} aria-label="Steps">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={cx(styles.step, i < step && styles.done, i === step && styles.current)}
            aria-current={i === step ? 'step' : undefined}
          >
            <span className={styles.stepBar}>
              <span className={styles.stepFill} />
            </span>
            <span className={styles.stepName}>{label}</span>
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <>
          <div className={styles.stage}>
            <button
              type="button"
              className={styles.paddle}
              onClick={() => {
                cycle(-1);
              }}
              aria-label="Previous raccoon"
              data-testid="previous-raccoon"
            >
              <ChevronLeft size={24} strokeWidth={3} />
            </button>

            <div className={styles.pedestals}>
              {DEMO_CHARACTERS.map((character) => {
                const selected = character.id === characterId;
                return (
                  <button
                    key={character.id}
                    type="button"
                    className={cx(styles.pedestal, selected && styles.picked)}
                    onClick={() => {
                      tap();
                      setCharacterId(character.id);
                    }}
                    aria-pressed={selected}
                    data-testid={`pedestal-${character.id}`}
                  >
                    <span className={styles.preview}>
                      {renderPreview?.(character.id, selected) ?? (
                        <RaccoonMark characterId={character.id} variant="body" size={86} />
                      )}
                    </span>
                    <span className={styles.plinth} aria-hidden="true" />
                    <span className={styles.pedestalName}>{character.name}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={styles.paddle}
              onClick={() => {
                cycle(1);
              }}
              aria-label="Next raccoon"
              data-testid="next-raccoon"
            >
              <ChevronRight size={24} strokeWidth={3} />
            </button>
          </div>
          <p className={styles.tagline}>{chosen.tagline}</p>
        </>
      ) : null}

      {step === 1 ? (
        <Panel title="Pick a personality">
          <div className={styles.options}>
            {PERSONALITIES.map((option, i) => (
              <button
                key={option.id}
                type="button"
                className={cx(styles.option, option.id === personality && styles.chosen)}
                style={vars({ '--i': String(i) })}
                onClick={() => {
                  tap();
                  setPersonality(option.id);
                }}
                aria-pressed={option.id === personality}
                data-testid={`personality-${option.id}`}
              >
                <span className={styles.optionName}>{option.name}</span>
                <span className={styles.optionBlurb}>{option.blurb}</span>
              </button>
            ))}
          </div>
        </Panel>
      ) : null}

      {step === 2 ? (
        <Panel title="Choose a look">
          <div className={styles.options}>
            {DEMO_CHARACTERS.map((character, i) => (
              <button
                key={character.id}
                type="button"
                className={cx(styles.option, character.id === characterId && styles.chosen)}
                style={vars({ '--i': String(i) })}
                onClick={() => {
                  tap();
                  setCharacterId(character.id);
                }}
                aria-pressed={character.id === characterId}
                data-testid={`look-${character.id}`}
              >
                <span className={styles.optionName}>{character.name}</span>
                <span className={styles.optionBlurb}>{character.tagline}</span>
                <span className={styles.swatches} aria-hidden="true">
                  <span className={styles.swatch} style={{ background: character.furColour }} />
                  <span className={styles.swatch} style={{ background: character.accentColour }} />
                </span>
              </button>
            ))}
          </div>
          <p className={styles.tagline}>
            Three outfits are approved. The wardrobe opens in the flat.
          </p>
        </Panel>
      ) : null}

      {step === 3 ? (
        <Panel title="Name your raccoon">
          <Field
            label="Name"
            value={name}
            onChange={(value) => {
              setTouched(true);
              setName(value);
            }}
            placeholder="Raccoon OG"
            error={nameError}
            hint="Two to fourteen characters."
            maxLength={DISPLAY_NAME_MAX}
            showCount
            testId="name-field"
          />
        </Panel>
      ) : null}

      <div className={styles.nav}>
        {step > 0 ? (
          <Button
            variant="secondary"
            onClick={() => {
              setStep(step - 1);
            }}
          >
            Back
          </Button>
        ) : null}
        {step < STEPS.length - 1 ? (
          <Button
            onClick={() => {
              tap();
              setStep(step + 1);
            }}
            testId="next-step"
          >
            Next
          </Button>
        ) : (
          <Button onClick={finish} disabled={!canFinish} testId="start-button">
            Start
          </Button>
        )}
      </div>
    </Screen>
  );
}
