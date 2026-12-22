import { useEffect } from 'react';
import { ChevronsRight, House, Shirt, UserRoundCheck } from '../ui/icons/index.ts';
import { CHARACTERS, t } from '@roomate/content';
import { Button, NightCity, RaccoonMark, Wordmark, tap } from '../ui/index.ts';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { useProfile } from '../state/profile.ts';
import { useWelcomeStep } from '../state/welcome.ts';
import { welcomeStepNumber, WELCOME_STEP_COUNT } from '../state/welcomeSteps.ts';
import { useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import styles from './WelcomeScreen.module.css';

/**
 * The first five steps of the welcome journey: hello, account, character,
 * world, household.
 *
 * One card at a time, in the order the founder set, and nothing else on
 * screen. The other three steps are taught inside the flat, where the controls
 * they talk about actually are. Progress lives in the profile store, so
 * leaving halfway through and coming back resumes on the same card.
 */
export function WelcomeScreen(): React.JSX.Element | null {
  const step = useWelcomeStep();
  const go = useRouter((s) => s.go);
  const characterId = useProfile((s) => s.characterId);
  const complete = useProfile((s) => s.completeWelcomeStep);
  const skipWelcome = useProfile((s) => s.skipWelcome);
  const created = useProfile((s) => s.created);
  const push = useToasts((s) => s.push);

  // The in-flat steps belong to the flat, so this route hands over to it.
  const handOver = step === null || step.phase === 'flat';
  useEffect(() => {
    if (handOver) go(created ? 'play' : 'create');
  }, [handOver, created, go]);

  if (step === null || step.phase === 'flat') return null;

  const clear = (): void => {
    tap();
    complete(step.id);
  };

  const skip = (): void => {
    tap();
    skipWelcome();
    push(t('welcome.skip.toast'));
    go(created ? 'play' : 'create');
  };

  const action = step.action === null ? t('welcome.got') : t(step.action);

  return (
    <div className={styles.welcome} data-testid="welcome-screen" data-step={step.id}>
      <NightCity />
      <span className={styles.scrim} aria-hidden="true" />

      <header className={styles.head}>
        <Wordmark width={180} compact />
      </header>

      {/* Skip sits where every skip in the game sits: top right, one word. */}
      <div className={styles.skip}>
        <Button
          variant="ghost"
          size="s"
          onClick={skip}
          icon={<ChevronsRight size={18} aria-hidden="true" />}
          testId="welcome-skip"
        >
          {t('welcome.skip')}
        </Button>
      </div>

      <div className={styles.stage}>
        {step.id === 'hello' ? (
          <span className={styles.art}>
            <span className={styles.artGlow} aria-hidden="true" />
            <RaccoonPreview characterId={characterId} grow height={200} testId="welcome-raccoon" />
            <span className={styles.artFloor} aria-hidden="true" />
          </span>
        ) : null}

        {step.id === 'account' ? (
          <span className={styles.badge}>
            <UserRoundCheck className="art" size={40} strokeWidth={1.75} aria-hidden="true" />
          </span>
        ) : null}

        {step.id === 'character' ? (
          <span className={styles.badge}>
            <Shirt className="art" size={40} strokeWidth={1.75} aria-hidden="true" />
          </span>
        ) : null}

        {step.id === 'world' ? (
          <span className={styles.badge}>
            <House className="art" size={40} strokeWidth={1.75} aria-hidden="true" />
          </span>
        ) : null}

        {step.id === 'household' ? (
          <ul className={styles.roster}>
            {CHARACTERS.filter((c) => c.id !== characterId)
              .slice(0, 3)
              .map((mate) => (
                <li key={mate.id} className={styles.mate}>
                  <RaccoonMark characterId={mate.id} variant="head" size={56} />
                  <span className={styles.mateName}>{mate.name}</span>
                  <span className={styles.mateLine}>{mate.tagline}</span>
                </li>
              ))}
          </ul>
        ) : null}
      </div>

      <div key={step.id} className={styles.card}>
        <ol className={styles.dots} aria-label={t('welcome.progress')}>
          {Array.from({ length: WELCOME_STEP_COUNT }, (_unused, index) => (
            <li
              key={index}
              className={index < welcomeStepNumber(step.id) ? styles.filled : styles.dot}
              {...(index === welcomeStepNumber(step.id) - 1
                ? { 'aria-current': 'step' as const }
                : {})}
            />
          ))}
        </ol>

        <h1 className={styles.title}>{t(step.title)}</h1>
        <p className={styles.line}>{t(step.line)}</p>

        <Button
          size="l"
          block
          onClick={
            step.id === 'character'
              ? () => {
                  tap();
                  go('create');
                }
              : clear
          }
          testId="welcome-action"
        >
          {action}
        </Button>

        {step.id === 'account' ? (
          <Button
            variant="secondary"
            block
            onClick={() => {
              clear();
              push(t('welcome.account.toast'));
            }}
            testId="welcome-later"
          >
            {t('welcome.account.later')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
