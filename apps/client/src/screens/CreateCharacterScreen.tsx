import { useState } from 'react';
import type { ReactNode } from 'react';
import { Crown } from 'lucide-react';
import {
  BUILD_RANGE,
  DEMO_CHARACTERS,
  PERSONALITIES,
  getCharacter,
  t,
  type CharacterBuild,
  type CharacterId,
  type PersonalityId,
} from '@roomate/content';
import { Button, Field, Panel, Screen, Slider, cx, tap, vars } from '../ui/index.ts';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { displayNameError, DISPLAY_NAME_MAX, useProfile } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useWelcomeStep } from '../state/welcome.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './CreateCharacterScreen.module.css';

/** The batch 3 flow. Gate 1 fills all four; the wardrobe grows inside step 3. */
const STEPS = [
  t('create.step.raccoon'),
  t('create.step.personality'),
  t('create.step.build'),
  t('create.step.name'),
] as const;

/** A build value as a 0-to-1 slider position, and back again. */
function fraction(value: number, min: number, max: number): number {
  return (value - min) / (max - min);
}

function fromFraction(value: number, min: number, max: number, step: number): number {
  const raw = min + value * (max - min);
  return Math.round(raw / step) * step;
}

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
  const completeWelcomeStep = useProfile((s) => s.completeWelcomeStep);
  const welcomeStep = useWelcomeStep();
  const pushToast = useToasts((s) => s.push);

  const [step, setStep] = useState(0);
  const [characterId, setCharacterId] = useState<CharacterId>(profile.characterId);
  const [build, setBuild] = useState<CharacterBuild>(profile.build);
  const [personality, setPersonality] = useState<PersonalityId>(profile.personality);
  const [name, setName] = useState(profile.name);
  const [touched, setTouched] = useState(profile.name !== '');

  // The chosen raccoon stands in the middle, as on the founder's board.
  const others = DEMO_CHARACTERS.filter((c) => c.id !== characterId);
  const chosen = DEMO_CHARACTERS.find((c) => c.id === characterId) ?? DEMO_CHARACTERS[0];
  const ordered = [others[0], chosen, others[1]].filter(
    (c): c is (typeof DEMO_CHARACTERS)[number] => c !== undefined,
  );

  const nameError = touched ? displayNameError(name) : null;
  const canFinish = displayNameError(name) === null;

  const finish = (): void => {
    setIdentity({ name: name.trim(), characterId, personality, build });
    pushToast(t('create.done.toast'), 'success');
    tap([12, 40, 12]);
    // Mid-journey, naming a raccoon is step three: go back for the rest.
    if (welcomeStep !== null && welcomeStep.phase === 'shell') {
      completeWelcomeStep('character');
      go('welcome');
      return;
    }
    go('play');
  };

  return (
    <Screen
      testId="create-screen"
      header={
        <SubHeader
          title={t('create.title')}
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
        <section className={styles.chooser}>
          <h2 className={styles.heading}>
            <span className={styles.headingTop}>{t('create.heading.top')}</span>
            <span className={styles.headingBottom}>{t('create.heading.bottom')}</span>
          </h2>

          <div className={styles.row}>
            {ordered.map((character) => {
              const selected = character.id === characterId;
              return (
                <div key={character.id} className={cx(styles.slot, selected && styles.slotPicked)}>
                  {selected ? (
                    <span className={styles.crown} aria-hidden="true">
                      <Crown size={22} strokeWidth={2.6} />
                    </span>
                  ) : null}

                  <div className={styles.art}>
                    {renderPreview?.(character.id, selected) ?? (
                      <RaccoonPreview
                        characterId={character.id}
                        animated
                        interactive={selected}
                        height={selected ? 226 : 150}
                        build={selected ? build : getCharacter(character.id).build}
                        testId={`preview-${character.id}`}
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    className={styles.pick}
                    onClick={() => {
                      tap();
                      setCharacterId(character.id);
                      setBuild(getCharacter(character.id).build);
                    }}
                    aria-pressed={selected}
                    data-testid={`pedestal-${character.id}`}
                  >
                    <span className={styles.slotName}>{character.name}</span>
                    <span className={styles.slotLine}>{character.tagline}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <p className={styles.houseLine}>{t('create.house.line')}</p>
        </section>
      ) : null}

      {step === 1 ? (
        <Panel title={t('create.personality.heading')}>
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
        <Panel title={t('create.build.heading')}>
          <div className={styles.buildRow}>
            <div className={styles.buildPreview}>
              <RaccoonPreview
                characterId={characterId}
                animated
                interactive
                height={210}
                build={build}
                testId="build-preview"
              />
            </div>
            <div className={styles.buildSliders}>
              <Slider
                label={t('create.build.height')}
                value={fraction(build.height, BUILD_RANGE.height.min, BUILD_RANGE.height.max)}
                onChange={(value) => {
                  setBuild({
                    ...build,
                    height: fromFraction(
                      value,
                      BUILD_RANGE.height.min,
                      BUILD_RANGE.height.max,
                      BUILD_RANGE.height.step,
                    ),
                  });
                }}
                testId="build-height"
              />
              <Slider
                label={t('create.build.girth')}
                value={fraction(build.girth, BUILD_RANGE.girth.min, BUILD_RANGE.girth.max)}
                onChange={(value) => {
                  setBuild({
                    ...build,
                    girth: fromFraction(
                      value,
                      BUILD_RANGE.girth.min,
                      BUILD_RANGE.girth.max,
                      BUILD_RANGE.girth.step,
                    ),
                  });
                }}
                testId="build-girth"
              />
              <p className={styles.tagline}>{t('create.build.note')}</p>
            </div>
          </div>
        </Panel>
      ) : null}

      {step === 3 ? (
        <Panel title={t('create.name.heading')}>
          <Field
            label={t('create.name.label')}
            value={name}
            onChange={(value) => {
              setTouched(true);
              setName(value);
            }}
            placeholder={t('create.name.placeholder')}
            error={nameError}
            hint={t('create.name.hint')}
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
            {t('action.back')}
          </Button>
        ) : null}
        {step < STEPS.length - 1 ? (
          <Button
            size={step === 0 ? 'l' : 'm'}
            block={step === 0}
            onClick={() => {
              tap();
              setStep(step + 1);
            }}
            testId="next-step"
          >
            {step === 0 ? t('create.action.select') : t('action.next')}
          </Button>
        ) : (
          <Button onClick={finish} disabled={!canFinish} testId="start-button">
            {t('action.start')}
          </Button>
        )}
      </div>
    </Screen>
  );
}
