/**
 * The story's scenes, staged over the world.
 *
 * Letterbox bars come in, the world keeps running behind them, and the
 * scene plays in the bands the bars make: a title card in chunky outlined
 * caps, then the lines, each with the speaker's face, in the lower band so
 * the room stays visible above them. One tap moves on; Skip takes the whole
 * scene. A decision is the one stage that waits for an answer, and even it
 * can be put off.
 *
 * It holds no state of its own beyond what the runner queues. Every coin it
 * mentions has already moved: the mission-done card reads what the Jar
 * really took in, and says "waiting" when it has not.
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, ChevronsRight, Coins } from '../../ui/icons/index.ts';
import {
  CHAPTERS,
  SEED_DISTRICT,
  STORY_SKIP_HOLD_MS,
  formatCoinsFull,
  speakerName,
  storyLine,
  type DecisionDef,
} from '@roomate/content';
import { missionById } from '@roomate/sim';
import { cx, feedback, vars } from '../../ui/index.ts';
import { useProfile } from '../../state/profile.ts';
import { priceLabel, useStoryRunner, type Stage } from './runner.ts';
import { StoryFace } from './StoryFace.tsx';
import { usePlace } from '../../world/place/placeStore.ts';
import { useStoryDirector } from '../cinema/director.ts';
import styles from './missions.module.css';
import { useLeaving } from '../../ui/leaving.ts';

function decisionOf(id: string): DecisionDef | null {
  for (const chapter of CHAPTERS) {
    for (const mission of chapter.missions) {
      const found = mission.decisions?.find((one) => one.id === id);
      if (found !== undefined) return found;
    }
  }
  return null;
}

function Card({ stage }: { readonly stage: Extract<Stage, { kind: 'card' }> }): React.JSX.Element {
  const mission = missionById(CHAPTERS, stage.missionId);
  return (
    <div className={styles.titleCard} data-testid="story-title">
      <p className={styles.titleKicker}>
        {storyLine('chapter', { number: mission?.chapter ?? 1 })}
      </p>
      <h2 className={styles.titleName}>{mission?.title}</h2>
      <p className={styles.titleLine}>{mission?.context}</p>
    </div>
  );
}

function Line({ stage }: { readonly stage: Extract<Stage, { kind: 'line' }> }): React.JSX.Element {
  const player = useProfile((s) => s.characterId);
  const name = speakerName(stage.line.speaker) ?? storyLine('you');
  return (
    <div className={styles.lineBox} data-testid="story-line" data-speaker={stage.line.speaker}>
      <span className={styles.face}>
        <StoryFace speaker={stage.line.speaker} player={player} size={42} />
      </span>
      <span className={styles.lineWords}>
        <span className={styles.speaker}>{name}</span>
        <span className={styles.said}>{stage.line.line}</span>
      </span>
      <ChevronRight className={styles.onward} size={22} strokeWidth={3} aria-hidden="true" />
    </div>
  );
}

function Decision({
  stage,
}: {
  readonly stage: Extract<Stage, { kind: 'decision' }>;
}): React.JSX.Element | null {
  const player = useProfile((s) => s.characterId);
  const balance = useProfile((s) => s.coinsMinor);
  const choose = useStoryRunner((s) => s.choose);
  const skip = useStoryRunner((s) => s.skip);
  const refusal = useStoryRunner((s) => s.refusal);
  const decision = decisionOf(stage.decisionId);
  if (decision === null) return null;
  const name = speakerName(decision.prompt.speaker) ?? storyLine('you');
  return (
    <>
      <div className={styles.lineBox} data-testid="story-decision" data-decision={decision.id}>
        <span className={styles.face}>
          <StoryFace speaker={decision.prompt.speaker} player={player} size={42} />
        </span>
        <span className={styles.lineWords}>
          <span className={styles.speaker}>{name}</span>
          <span className={styles.said}>{decision.prompt.line}</span>
          {refusal === null ? null : (
            <span className={styles.refusal} role="alert">
              {refusal}
            </span>
          )}
        </span>
      </div>
      <div className={styles.options} role="group" aria-label={decision.prompt.line}>
        {decision.options.map((option) => {
          const price = priceLabel(decision.id, option.id);
          const short = (option.costMinor ?? 0) > balance;
          return (
            <button
              key={option.id}
              type="button"
              className={cx(styles.option, price !== '' && styles.optionPriced)}
              disabled={short}
              onClick={(event) => {
                event.stopPropagation();
                feedback('confirm');
                choose(decision.id, option.id);
              }}
              data-testid={`story-option-${option.id}`}
            >
              <span>{option.label}</span>
              {price === '' ? null : (
                <span className={styles.price}>
                  <Coins size={14} strokeWidth={2.6} aria-hidden="true" />
                  {price}
                </span>
              )}
              {short ? <span className={styles.optionWhy}>{storyLine('cannotAfford')}</span> : null}
            </button>
          );
        })}
        <button
          type="button"
          className={cx(styles.option, styles.optionLater)}
          onClick={(event) => {
            event.stopPropagation();
            feedback('cancel');
            skip();
          }}
          data-testid="story-later"
        >
          {storyLine('close')}
        </button>
      </div>
    </>
  );
}

function Done({ stage }: { readonly stage: Extract<Stage, { kind: 'done' }> }): React.JSX.Element {
  const mission = missionById(CHAPTERS, stage.missionId);
  const chapter = CHAPTERS.find((one) => one.number === stage.chapter);
  return (
    <div className={styles.titleCard} data-testid="story-done">
      <p className={styles.titleKicker}>
        {stage.chapter === null
          ? storyLine('missionDone')
          : storyLine('chapterDone', { number: stage.chapter })}
      </p>
      <h2 className={styles.titleName}>{chapter?.title ?? mission?.title}</h2>
      {stage.paidMinor === null ? (
        <p className={styles.titleLine}>{storyLine('rewardWaiting')}</p>
      ) : (
        <p className={styles.reward} data-testid="story-reward">
          <Coins size={18} strokeWidth={2.6} aria-hidden="true" />
          {storyLine('rewardPaid', { coins: formatCoinsFull(stage.paidMinor) })}
        </p>
      )}
    </div>
  );
}

/**
 * Skip, two ways (the founder: "make the story mode skippable"). A tap on
 * Skip takes one line; holding it takes the scene, as does Skip scene. Both
 * run the scene's effects through the runner's own rules and both stop at a
 * choice, which is never made for the player.
 */
function SkipKeys({
  onLine,
  onScene,
}: {
  readonly onLine: () => void;
  readonly onScene: () => void;
}): React.JSX.Element {
  const timer = useRef<number | null>(null);
  const downAt = useRef<number | null>(null);
  const fired = useRef(false);
  const [holding, setHolding] = useState(false);

  const release = (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    downAt.current = null;
    setHolding(false);
  };
  /*
   * Letting go: a hold that lasted long enough takes the scene even if the
   * timer has not run yet. A busy phone can run a timer late, and the
   * player's thumb is the clock that matters.
   */
  const letGo = (): void => {
    const held = downAt.current === null ? 0 : performance.now() - downAt.current;
    const pending = timer.current !== null;
    release();
    if (pending && held >= STORY_SKIP_HOLD_MS) {
      fired.current = true;
      onScene();
    }
  };
  useEffect(() => release, []);

  return (
    <div
      className={styles.skips}
      style={vars({ '--skip-hold': `${String(STORY_SKIP_HOLD_MS)}ms` })}
    >
      <button
        type="button"
        className={styles.skip}
        data-holding={holding ? 'true' : 'false'}
        aria-label={storyLine('skipHold')}
        onPointerDown={() => {
          fired.current = false;
          downAt.current = performance.now();
          setHolding(true);
          timer.current = window.setTimeout(() => {
            timer.current = null;
            fired.current = true;
            setHolding(false);
            onScene();
          }, STORY_SKIP_HOLD_MS);
        }}
        onPointerUp={letGo}
        onPointerLeave={release}
        onPointerCancel={release}
        onClick={(event) => {
          event.stopPropagation();
          /* The hold already took the scene; the click that ends it is not a second skip. */
          if (fired.current) {
            fired.current = false;
            return;
          }
          onLine();
        }}
        data-testid="story-skip-line"
      >
        <span className={styles.holdFill} aria-hidden="true" />
        <ChevronRight className={styles.skipLabel} size={15} strokeWidth={2.8} aria-hidden="true" />
        <span className={styles.skipLabel}>{storyLine('skip')}</span>
      </button>
      <button
        type="button"
        className={styles.skip}
        onClick={(event) => {
          event.stopPropagation();
          onScene();
        }}
        data-testid="story-skip-scene"
      >
        <ChevronsRight size={15} strokeWidth={2.8} aria-hidden="true" />
        {storyLine('skipScene')}
      </button>
    </div>
  );
}

export function StoryStage(): React.JSX.Element | null {
  const stage = useStoryRunner((s) => s.queue[0] ?? null);
  const advance = useStoryRunner((s) => s.advance);
  const skip = useStoryRunner((s) => s.skip);
  const payOwed = useStoryRunner((s) => s.payOwed);

  /* A reward a closed tab left owed is paid the next time the game is up. */
  useEffect(() => {
    payOwed();
  }, [payOwed]);

  /*
   * The scene shot, out of doors only: level and close on the speaker. In
   * the flat the walls are cut for one bearing, and a lens in front of the
   * raccoon would stand outside the building.
   */
  const speaking = stage !== null && stage.kind !== 'card';
  const outdoors = usePlace((s) => s.place === SEED_DISTRICT);
  /* A scene waits in the queue until they are off the train or the plane. */
  const riding = usePlace((s) => s.aboard !== null && s.aboard.kind !== 'coast');
  const leaving = useLeaving();
  useEffect(() => {
    const director = useStoryDirector.getState();
    if (speaking && outdoors) director.cue('scene');
    else if (director.shot === 'scene') director.clear();
  }, [speaking, outdoors]);

  /* On the body, so it would outlast the screen it belongs to. */
  if (stage === null || leaving || riding) return null;
  const deciding = stage.kind === 'decision';

  /*
   * On the body, like the sheets: a scene that starts while a counter or a
   * phone sheet is open has to play over it, not underneath it.
   */
  return createPortal(
    <div
      className={cx(styles.stage, deciding && styles.stageDeciding)}
      data-testid="story-stage"
      data-stage={stage.kind}
      role="dialog"
      aria-modal="true"
      aria-label={storyLine('kicker')}
      onClick={
        deciding
          ? undefined
          : () => {
              advance();
            }
      }
    >
      <div className={cx(styles.bar, styles.barTop)} aria-hidden="true" />
      <div className={cx(styles.bar, styles.barBottom)} aria-hidden="true" />

      {/* Keyed by the stage, so each one arrives with its own entrance. */}
      <div
        key={`${stage.kind}-${String(stage.scene)}-${stage.kind === 'line' ? stage.line.line : ''}`}
        className={styles.scene}
      >
        {stage.kind === 'card' ? <Card stage={stage} /> : null}
        {stage.kind === 'line' ? <Line stage={stage} /> : null}
        {stage.kind === 'decision' ? <Decision stage={stage} /> : null}
        {stage.kind === 'done' ? <Done stage={stage} /> : null}
      </div>

      {deciding || stage.kind === 'done' ? null : <SkipKeys onLine={advance} onScene={skip} />}
      {deciding ? null : <span className={styles.tapHint}>{storyLine('tapOn')}</span>}
    </div>,
    document.body,
  );
}
