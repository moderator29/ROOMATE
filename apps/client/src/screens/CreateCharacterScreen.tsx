import { useRef, useState } from 'react';
import { Crown, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import {
  BUILD_RANGE,
  DEMO_CHARACTERS,
  PERSONALITIES,
  getCharacter,
  getPersonality,
  t,
} from '@roomate/content';
import { createRng, seedFromString, type RngState } from '@roomate/sim';
import {
  Button,
  Field,
  IconButton,
  Panel,
  RaccoonMark,
  Screen,
  Slider,
  cx,
  tap,
  vars,
} from '../ui/index.ts';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { displayNameError, DISPLAY_NAME_MAX, useProfile } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useWelcomeStep } from '../state/welcome.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import {
  applyChange,
  canUndo,
  createHistory,
  defaultBuildFor,
  randomiseDraft,
  undo,
  type Draft,
} from './createDraft.ts';
import styles from './CreateCharacterScreen.module.css';

/** The batch 3 flow. Gate 1 fills all four; the wardrobe grows inside step 3. */
const STEPS = [
  t('create.step.raccoon'),
  t('create.step.personality'),
  t('create.step.build'),
  t('create.step.name'),
] as const;

/**
 * The floor the shared stage never goes under. The last step gives some of
 * it back to the name field and the read-back, which need the room more.
 */
const STAGE_FLOOR = { step: 190, name: 150 } as const;

/** A build value as a 0-to-1 slider position, and back again. */
function fraction(value: number, min: number, max: number): number {
  return (value - min) / (max - min);
}

function fromFraction(value: number, min: number, max: number, step: number): number {
  const raw = min + value * (max - min);
  return Math.round(Math.round(raw / step) * step * 100) / 100;
}

/** The build echo: the raccoon's size against a stock one, in per cent. */
function buildReadout(value: number): string {
  return `${String(Math.round(value * 100))}%`;
}

/**
 * Names break at spaces, never inside a word: "The Bill-Payer" wraps to two
 * lines, it does not hyphenate into "THE BILL-" and "PAYER".
 */
function NameInWords({ name }: { readonly name: string }): React.JSX.Element {
  const words = name.split(' ');
  return (
    <>
      {words.map((word, i) => (
        <span key={`${word}-${String(i)}`}>
          {i > 0 ? ' ' : null}
          <span className={styles.word}>{word}</span>
        </span>
      ))}
    </>
  );
}

/**
 * The character creator.
 *
 * One stage, four steps. The raccoon you are building stands on the same lit
 * pedestal the whole way through and never unmounts, so changing a step
 * changes the controls under him and nothing else: he is the screen, and the
 * step is a drawer beneath him. That is also why there is one canvas on this
 * screen rather than four — the three choices below are the game's own flat
 * marks, and the rendered raccoon is the one you have picked.
 */
export function CreateCharacterScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const profile = useProfile();
  const setIdentity = useProfile((s) => s.setIdentity);
  const completeWelcomeStep = useProfile((s) => s.completeWelcomeStep);
  const welcomeStep = useWelcomeStep();
  const pushToast = useToasts((s) => s.push);

  const [step, setStep] = useState(0);
  const [history, setHistory] = useState(() =>
    createHistory({
      characterId: profile.characterId,
      personality: profile.personality,
      build: profile.build,
      name: profile.name,
    }),
  );
  const [touched, setTouched] = useState(profile.name !== '');

  // Seeded, like every roll in the game. The seed is drawn once per visit so
  // two players do not get handed the same raccoon, and each tap advances it.
  const rng = useRef<RngState>(
    createRng(seedFromString(`${profile.characterId}:${String(Date.now())}`)),
  );

  const draft = history.current;
  const { characterId, personality, build, name } = draft;
  const change = (next: Partial<Draft>, kind: Parameters<typeof applyChange>[1]): void => {
    setHistory((current) => applyChange(current, kind, { ...current.current, ...next }));
  };

  const chosen = getCharacter(characterId);
  const chosenPersonality = getPersonality(personality);

  const nameError = touched ? displayNameError(name) : null;
  const canFinish = displayNameError(name) === null;
  const stockBuild = defaultBuildFor(characterId);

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

  const roll = (): void => {
    const rolled = randomiseDraft(draft, rng.current);
    rng.current = rolled.rng;
    setHistory((current) => applyChange(current, 'randomise', rolled.draft));
    pushToast(t('create.randomise.toast'), 'info');
    tap([10, 24, 10]);
  };

  return (
    <Screen
      testId="create-screen"
      fill
      header={
        <SubHeader
          title={t('create.title')}
          onBack={() => {
            back('home');
          }}
          right={
            <>
              <IconButton
                icon={<Undo2 size={21} strokeWidth={2.6} />}
                label={t('create.action.undo')}
                disabled={!canUndo(history)}
                onClick={() => {
                  tap();
                  setHistory((current) => undo(current));
                }}
                testId="create-undo"
              />
              <IconButton
                icon={<Shuffle size={21} strokeWidth={2.6} />}
                label={t('create.action.randomise')}
                tone="gold"
                onClick={roll}
                testId="create-randomise"
              />
            </>
          }
        />
      }
      footer={
        <div className={styles.actions}>
          {step > 0 ? (
            <Button
              variant="secondary"
              onClick={() => {
                tap();
                setStep(step - 1);
              }}
            >
              {t('action.back')}
            </Button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <Button
              size="l"
              block
              onClick={() => {
                tap();
                setStep(step + 1);
              }}
              testId="next-step"
            >
              {step === 0 ? t('create.action.select') : t('action.next')}
            </Button>
          ) : (
            <Button size="l" block onClick={finish} disabled={!canFinish} testId="start-button">
              {t('action.start')}
            </Button>
          )}
        </div>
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

      <div className={styles.body}>
        {/* The stage. Mounted once and shared by all four steps. */}
        <section className={cx(styles.stage, step === 3 && styles.stageShort)}>
          <span className={styles.stageGlow} aria-hidden="true" />
          <div className={styles.stageArt}>
            <RaccoonPreview
              characterId={characterId}
              animated
              interactive
              grow
              height={step === 3 ? STAGE_FLOOR.name : STAGE_FLOOR.step}
              build={build}
              testId="hero-preview"
            />
            <span className={styles.stageFloor} aria-hidden="true" />
          </div>

          <div className={styles.plate}>
            <span className={styles.plateName}>
              <NameInWords name={chosen.name} />
            </span>
            <span className={styles.plateLine}>
              {step === 0 ? chosen.tagline : chosenPersonality.name}
            </span>
          </div>
          <p className={styles.hint}>{t('create.turn.hint')}</p>
        </section>

        {step === 0 ? (
          <section className={cx(styles.chooser, styles.stepIn)}>
            <h2 className={styles.heading}>
              <span className={styles.headingTop}>{t('create.heading.top')}</span>
              <span className={styles.headingBottom}>{t('create.heading.bottom')}</span>
            </h2>

            <div className={styles.row}>
              {DEMO_CHARACTERS.map((character, i) => {
                const selected = character.id === characterId;
                return (
                  <button
                    key={character.id}
                    type="button"
                    className={cx(styles.slot, selected && styles.slotPicked)}
                    style={vars({ '--i': String(i) })}
                    onClick={() => {
                      tap();
                      change(
                        { characterId: character.id, build: getCharacter(character.id).build },
                        'character',
                      );
                    }}
                    aria-pressed={selected}
                    data-testid={`pedestal-${character.id}`}
                  >
                    <span className={styles.face}>
                      <RaccoonMark characterId={character.id} size={52} />
                      {selected ? (
                        <span className={styles.crown} aria-hidden="true">
                          <Crown size={15} strokeWidth={2.8} />
                        </span>
                      ) : null}
                    </span>
                    <span className={styles.slotName}>
                      <NameInWords name={character.name} />
                    </span>
                  </button>
                );
              })}
            </div>

            <p className={styles.houseLine}>{t('create.house.line')}</p>
          </section>
        ) : null}

        {step === 1 ? (
          <Panel title={t('create.personality.heading')} className={cx(styles.stepIn)}>
            <div className={styles.options}>
              {PERSONALITIES.map((option, i) => (
                <button
                  key={option.id}
                  type="button"
                  className={cx(styles.option, option.id === personality && styles.chosen)}
                  style={vars({ '--i': String(i) })}
                  onClick={() => {
                    tap();
                    change({ personality: option.id }, 'personality');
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
          <Panel title={t('create.build.heading')} className={cx(styles.stepIn)}>
            <div className={styles.buildSliders}>
              <Slider
                label={t('create.build.height')}
                value={fraction(build.height, BUILD_RANGE.height.min, BUILD_RANGE.height.max)}
                minLabel={t('create.build.height.min')}
                maxLabel={t('create.build.height.max')}
                readout={buildReadout(build.height)}
                step={1}
                action={
                  <IconButton
                    icon={<RotateCcw size={18} strokeWidth={2.6} />}
                    label={t('create.build.reset.height')}
                    disabled={build.height === stockBuild.height}
                    onClick={() => {
                      tap();
                      change({ build: { ...build, height: stockBuild.height } }, 'reset');
                    }}
                    testId="reset-height"
                  />
                }
                onChange={(value) => {
                  change(
                    {
                      build: {
                        ...build,
                        height: fromFraction(
                          value,
                          BUILD_RANGE.height.min,
                          BUILD_RANGE.height.max,
                          BUILD_RANGE.height.step,
                        ),
                      },
                    },
                    'build',
                  );
                }}
                testId="build-height"
              />
              <Slider
                label={t('create.build.girth')}
                value={fraction(build.girth, BUILD_RANGE.girth.min, BUILD_RANGE.girth.max)}
                minLabel={t('create.build.girth.min')}
                maxLabel={t('create.build.girth.max')}
                readout={buildReadout(build.girth)}
                step={1}
                action={
                  <IconButton
                    icon={<RotateCcw size={18} strokeWidth={2.6} />}
                    label={t('create.build.reset.girth')}
                    disabled={build.girth === stockBuild.girth}
                    onClick={() => {
                      tap();
                      change({ build: { ...build, girth: stockBuild.girth } }, 'reset');
                    }}
                    testId="reset-girth"
                  />
                }
                onChange={(value) => {
                  change(
                    {
                      build: {
                        ...build,
                        girth: fromFraction(
                          value,
                          BUILD_RANGE.girth.min,
                          BUILD_RANGE.girth.max,
                          BUILD_RANGE.girth.step,
                        ),
                      },
                    },
                    'build',
                  );
                }}
                testId="build-girth"
              />
              <p className={styles.tagline}>{t('create.build.note')}</p>
            </div>
          </Panel>
        ) : null}

        {step === 3 ? (
          <Panel title={t('create.name.heading')} className={cx(styles.stepIn)}>
            <Field
              label={t('create.name.label')}
              value={name}
              onChange={(value) => {
                setTouched(true);
                change({ name: value }, 'name');
              }}
              placeholder={t('create.name.placeholder')}
              error={nameError}
              hint={t('create.name.hint')}
              maxLength={DISPLAY_NAME_MAX}
              showCount
              testId="name-field"
            />

            {/* What the player has actually built, in their own words. */}
            <dl className={styles.summary}>
              <div className={styles.summaryItem}>
                <dt className={styles.summaryKey}>{t('create.step.raccoon')}</dt>
                <dd className={styles.summaryValue}>{chosen.name}</dd>
              </div>
              <div className={styles.summaryItem}>
                <dt className={styles.summaryKey}>{t('create.step.personality')}</dt>
                <dd className={styles.summaryValue}>{chosenPersonality.name}</dd>
              </div>
              <div className={styles.summaryItem}>
                <dt className={styles.summaryKey}>{t('create.build.height')}</dt>
                <dd className={styles.summaryValue}>{buildReadout(build.height)}</dd>
              </div>
              <div className={styles.summaryItem}>
                <dt className={styles.summaryKey}>{t('create.build.girth')}</dt>
                <dd className={styles.summaryValue}>{buildReadout(build.girth)}</dd>
              </div>
            </dl>
          </Panel>
        ) : null}
      </div>
    </Screen>
  );
}
