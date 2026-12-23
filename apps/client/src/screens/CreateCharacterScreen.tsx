/**
 * Make your raccoon (rebuilt 22 December 2026 on the kit).
 *
 * The raccoon is the screen: the real model, large, on a lit stage, turning
 * under a thumb. Everything chosen shows on him at once. Under him is one
 * row of choices at a time (who, name, vibe), each a key to press, and one
 * gold key that moves him in. Nothing here is a form.
 *
 * What is not here, on purpose (22 December):
 * - No Look step yet. The step lists only worn things with a fitted model
 *   (`hasArt` in `@roomate/content`), and today none has one: the first
 *   screen does not hand a new player a stand-in shape the shop will not
 *   sell. It appears by itself, between Name and Vibe, the day
 *   `WORN_MODELS` has a row this raccoon can wear.
 * - No build. Build scales the model (girth and height), and a rescaled
 *   raccoon has not been shown to fit a seat, a bed or a grip. He keeps the
 *   build his character has.
 *
 * A phone held upright stacks stage, choices and the key. A phone on its
 * side, a tablet and a desktop put the stage on the left and the choices in
 * a pane on the right; where there is room the pane shows every row at once
 * rather than tabs.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Dices, Shuffle, Undo2 } from '../ui/icons/index.ts';
import {
  CREATE_ACCESSORIES,
  CREATE_COPY,
  DEFAULT_ACCESSORY_IDS,
  PLAYABLE_CHARACTERS,
  NAMED_ACT,
  PERSONALITIES,
  STAGE_HOME,
  STAGE_VIBES,
  WEAR_SLOTS,
  fitAccessories,
  NO_LOOK,
  accessoriesFor,
  getCharacter,
  hasArt,
  t,
  toggleAccessory,
  type StageAct,
  type WearSlot,
} from '@roomate/content';
import { createRng, seedFromString, type RngState } from '@roomate/sim';
import {
  Button,
  Choice,
  Field,
  IconButton,
  Portrait,
  RaccoonStage,
  Surface,
  Tabs,
} from '../kit/index.ts';
import { cx } from '../ui/cx.ts';
import { tap } from '../ui/haptics.ts';
import { prefersReducedMotion } from '../ui/useReducedMotion.ts';
import { useIsRoomy, useIsShort, useMediaQuery } from '../ui/useMediaQuery.ts';
import { displayNameError, DISPLAY_NAME_MAX, useProfile } from '../state/profile.ts';
import { useSession } from '../auth/session.ts';
import { useRouter } from '../state/router.ts';
import { useWelcomeStep } from '../state/welcome.ts';
import {
  applyChange,
  canUndo,
  createHistory,
  defaultBuildFor,
  outfitFrom,
  randomiseDraft,
  rollName,
  undo,
  withCharacter,
  type Draft,
} from './createDraft.ts';
import styles from './CreateCharacterScreen.module.css';

type Step = 'who' | 'name' | 'look' | 'vibe';

/** The slots the accessories row can fill, taken off when it leaves them empty. */
const ACCESSORY_SLOTS: readonly WearSlot[] = WEAR_SLOTS.filter((slot) =>
  CREATE_ACCESSORIES.some((look) => look.slot === slot),
);

function openingDraft(profile: ReturnType<typeof useProfile.getState>): Draft {
  const dressed = profile.created;
  return {
    characterId: profile.characterId,
    personality: profile.personality,
    build: profile.build,
    /* No name is chosen for him: nobody moves in under one he has not seen. */
    name: profile.name,
    accessoryIds: fitAccessories(
      profile.characterId,
      dressed
        ? CREATE_ACCESSORIES.filter(
            (look) => look.slot !== null && profile.outfit[look.slot] === look.id,
          ).map((look) => look.id)
        : DEFAULT_ACCESSORY_IDS,
    ).filter(hasArt),
  };
}

/**
 * The top of the raccoon stays this far under the plate's top edge: the key
 * row (12 px in, 44 px tall) and 12 px of clear air under it.
 */
const KEYS_CLEAR = 68;
/** How long after the last letter he takes his name as settled. */
const NAMED_AFTER_MS = 650;
/**
 * Upright, who he is stands over the foot of the stage: the count, the name
 * and the line under it, and a hand's width of floor above them. The boards
 * run on underneath into the ink of the choices.
 */
const NAME_CLEAR = 136;
/** The same with the stage beside the choices: on a phone on its side, and where there is room. */
const NAME_CLEAR_SHORT = 64;
const NAME_CLEAR_WIDE = 150;
/** One column, and two side by side: the same two layouts the stylesheet has. */
const COLUMN_QUERY = '(max-width: 999px) and (min-height: 561px)';
const BESIDE_QUERY = '(max-height: 560px) and (min-width: 560px), (min-width: 1000px)';

/**
 * The first step alone, for somebody pressing Play for the first time: one
 * tap on a raccoon and one on the gold key. He goes by his account's name, or
 * by one off the dice, up on the wall behind him where he can read it before
 * he moves in; the rest is his to change from the Den.
 */
export function ChooseRaccoonScreen(): React.JSX.Element {
  return <CreateCharacterScreen first />;
}

/** The name a new player goes by until he picks another. */
function firstName(rng: RngState): string {
  const username = useSession.getState().player?.username ?? '';
  return displayNameError(username) === null ? username : rollName('', rng).name;
}

export function CreateCharacterScreen({
  first = false,
}: {
  readonly first?: boolean;
}): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const setIdentity = useProfile((s) => s.setIdentity);
  const wear = useProfile((s) => s.wear);
  const takeOff = useProfile((s) => s.takeOff);
  const completeWelcomeStep = useProfile((s) => s.completeWelcomeStep);
  const welcomeStep = useWelcomeStep();
  const roomy = useIsRoomy();
  const column = useMediaQuery(COLUMN_QUERY);
  const beside = useMediaQuery(BESIDE_QUERY);
  const short = useIsShort();

  const rng = useRef<RngState>(createRng(seedFromString(String(Date.now()))));
  const [history, setHistory] = useState(() => {
    const opening = openingDraft(useProfile.getState());
    if (!first || opening.name !== '') return createHistory(opening);
    return createHistory({ ...opening, name: firstName(rng.current) });
  });
  const [step, setStep] = useState<Step>('who');
  const [touched, setTouched] = useState(false);
  /* A step is done once the player has been to it; the name also has to pass. */
  const [visited, setVisited] = useState<readonly Step[]>([]);

  const draft = history.current;
  const { characterId, personality, build, name } = draft;
  const change = (next: Partial<Draft>, kind: Parameters<typeof applyChange>[1]): void => {
    setHistory((current) => applyChange(current, kind, { ...current.current, ...next }));
  };

  /*
   * The next two in the tray, and no more: a whole body is half a megabyte,
   * and these came down for a player who never looks at them. The two after
   * the Boss live in the flat he is on his way to, and are wanted there anyway.
   */
  const soon = useMemo(() => {
    const at = PLAYABLE_CHARACTERS.findIndex((one) => one.id === characterId);
    return [1, 2]
      .map((step) => PLAYABLE_CHARACTERS[at + step]?.id)
      .filter((id) => id !== undefined);
  }, [characterId]);

  const chosen = getCharacter(characterId);
  const blurb = PERSONALITIES.find((one) => one.id === personality)?.blurb ?? '';
  const nameError = touched ? displayNameError(name) : null;
  const outfit = outfitFrom(draft);
  const worn = useMemo(() => Object.values(outfit), [outfit]);

  /*
   * What he does about it: how he is, acted out once as it is picked, and a
   * nod as his name goes up on the wall.
   */
  const [business, setBusiness] = useState({ key: 0, act: NAMED_ACT });
  const perform = (act: StageAct): void => {
    setBusiness((last) => ({ key: last.key + 1, act }));
  };
  const openStep = (next: Step): void => {
    setVisited((seen) => (seen.includes(step) ? seen : [...seen, step]));
    setStep(next);
    if (next === 'vibe') perform(STAGE_VIBES[draft.personality]);
  };
  const named = displayNameError(name) === null ? name.trim() : '';
  const approves = useRef(named);
  useEffect(() => {
    if (named === '' || named === approves.current) return;
    /* Not at every letter: once the typing stops. */
    const wait = window.setTimeout(() => {
      approves.current = named;
      setBusiness((last) => ({ key: last.key + 1, act: NAMED_ACT }));
    }, NAMED_AFTER_MS);
    return () => {
      window.clearTimeout(wait);
    };
  }, [named]);

  /* Moving in: everything is kept the moment the key is pressed; then he gets his boxes and goes. */
  const [leaving, setLeaving] = useState(false);
  const away = useRef(false);
  const moveOn = (): void => {
    if (away.current) return;
    away.current = true;
    if (!first && welcomeStep?.id === 'character') {
      completeWelcomeStep('character');
      go('welcome');
      return;
    }
    go('play');
  };
  const onward = useRef(moveOn);
  onward.current = moveOn;
  const left = useCallback(() => {
    onward.current();
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const wait = window.setTimeout(left, STAGE_HOME.leave.longest * 1000);
    return () => {
      window.clearTimeout(wait);
    };
  }, [leaving, left]);

  const finish = (): void => {
    if (leaving) {
      left();
      return;
    }
    if (displayNameError(name) !== null) {
      /* Never a dead key: it takes him to the one thing left to fix. */
      setTouched(true);
      setStep('name');
      return;
    }
    setIdentity({ name: name.trim(), characterId, personality, build });
    for (const slot of ACCESSORY_SLOTS) {
      const itemId = outfit[slot];
      if (itemId === undefined) takeOff(slot);
      else wear(itemId);
    }
    tap([12, 40, 12]);
    if (prefersReducedMotion()) left();
    else setLeaving(true);
  };

  const surprise = (): void => {
    const rolled = randomiseDraft(draft, rng.current);
    rng.current = rolled.rng;
    /* The roll picks who he is and how he is. His build stays his character's
     * own, and he wears only what has a real model. */
    const next: Draft = {
      ...rolled.draft,
      build: defaultBuildFor(rolled.draft.characterId),
      accessoryIds: rolled.draft.accessoryIds.filter(hasArt),
    };
    setHistory((current) => applyChange(current, 'randomise', next));
    tap([10, 24, 10]);
  };

  const rollTheName = (): void => {
    const rolled = rollName(name, rng.current);
    rng.current = rolled.rng;
    setTouched(true);
    change({ name: rolled.name }, 'name');
  };

  const who = (
    <div
      className={styles.scroller}
      role="group"
      aria-label={CREATE_COPY.rowRaccoon}
      data-testid="cast-strip"
      /* A mouse wheel only turns one way: let it slide the line. */
      onWheel={(event) => {
        if (event.deltaX === 0) event.currentTarget.scrollLeft += event.deltaY;
      }}
    >
      {PLAYABLE_CHARACTERS.map((character) => (
        <Choice
          key={character.id}
          label={CREATE_COPY.tileNames[character.id] ?? character.name.replace(/^The /, '')}
          picture={<Portrait characterId={character.id} size="fill" label={character.name} />}
          selected={character.id === characterId}
          onClick={() => {
            change(
              { ...withCharacter(draft, character.id), build: defaultBuildFor(character.id) },
              'character',
            );
          }}
          testId={`pedestal-${character.id}`}
        />
      ))}
    </div>
  );

  const naming = (
    <Field
      label={CREATE_COPY.rowName}
      value={name}
      maxLength={DISPLAY_NAME_MAX}
      placeholder={t('create.name.placeholder')}
      autoComplete="off"
      hint={CREATE_COPY.nameHint}
      error={nameError ?? undefined}
      onChange={(value) => {
        setTouched(true);
        change({ name: value }, 'name');
      }}
      onEnter={finish}
      trailing={
        <IconButton
          icon={Dices}
          label={CREATE_COPY.rollName}
          feedback="select"
          onClick={rollTheName}
          testId="roll-name"
        />
      }
      testId="name-field"
    />
  );

  /* Only what has a real, fitted model. Empty today, so there is no Look step. */
  const looks = useMemo(
    () => accessoriesFor(characterId).filter((one) => one.id !== NO_LOOK && hasArt(one.id)),
    [characterId],
  );
  const all: readonly Step[] =
    looks.length > 0 ? ['who', 'name', 'look', 'vibe'] : ['who', 'name', 'vibe'];
  const steps: readonly Step[] = first ? ['who'] : all;
  const titleOf = (id: Step): string =>
    first && id === 'who' ? CREATE_COPY.whoMovesIn : CREATE_COPY.steps[id];
  const look = (
    <div
      className={styles.wrap}
      role="group"
      aria-label={CREATE_COPY.steps.look}
      data-testid="accessory-strip"
    >
      {looks.map((one) => (
        <Choice
          key={one.id}
          label={one.name}
          selected={draft.accessoryIds.includes(one.id)}
          onClick={() => {
            change({ accessoryIds: toggleAccessory(draft.accessoryIds, one.id) }, 'look');
          }}
          testId={`look-${one.id}`}
        />
      ))}
    </div>
  );

  const vibe = (
    <div className={styles.vibe}>
      <div
        className={styles.wrap}
        role="group"
        aria-label={CREATE_COPY.rowPersonality}
        data-testid="personality-row"
      >
        {PERSONALITIES.map((one) => (
          <Choice
            key={one.id}
            label={one.name}
            selected={one.id === personality}
            onClick={() => {
              change({ personality: one.id }, 'personality');
              perform(STAGE_VIBES[one.id]);
            }}
            testId={`personality-${one.id}`}
          />
        ))}
      </div>
      <p className={styles.blurb}>{blurb}</p>
    </div>
  );

  const rows: Readonly<Record<Step, React.JSX.Element>> = { who, name: naming, look, vibe };

  return (
    <Surface
      ground="ink"
      className={cx(styles.screen, leaving && styles.leaving)}
      testId="create-screen"
    >
      <section className={styles.stage} aria-label={chosen.name}>
        <div className={styles.plate}>
          <RaccoonStage
            characterId={characterId}
            name={name.trim() === '' ? chosen.name : name}
            worn={worn}
            build={build}
            headroom={KEYS_CLEAR}
            footroom={
              column
                ? NAME_CLEAR
                : beside
                  ? short
                    ? NAME_CLEAR_SHORT
                    : NAME_CLEAR_WIDE
                  : undefined
            }
            ground="ink"
            place="home"
            soon={soon}
            sign={named}
            business={business}
            leaving={leaving}
            onLeft={left}
            className={styles.hero}
            testId="hero-preview"
          />
          {/* The keys keep to the corners: the middle of the top is his head's. */}
          <header className={styles.top}>
            <div className={styles.topEnd}>
              <IconButton
                icon={ArrowLeft}
                label={t('nav.back')}
                variant="glass"
                feedback="cancel"
                onClick={() => {
                  back('home');
                }}
                testId="create-back"
              />
              <IconButton
                icon={Undo2}
                label={t('create.action.undo')}
                variant="glass"
                disabled={!canUndo(history)}
                onClick={() => {
                  setHistory((current) => undo(current));
                }}
                testId="create-undo"
              />
            </div>
            {roomy ? (
              <Button variant="glass" icon={Shuffle} onClick={surprise} testId="create-randomise">
                {CREATE_COPY.surprise}
              </Button>
            ) : (
              <IconButton
                icon={Shuffle}
                label={CREATE_COPY.surprise}
                variant="glass"
                onClick={surprise}
                testId="create-randomise"
              />
            )}
          </header>
        </div>
        {/* Who he is, on the boards in front of his feet and never over them. Keyed, so a new raccoon's name arrives. */}
        <div className={styles.caption} key={characterId} aria-live="polite">
          <p className={styles.count}>
            {t('create.count', {
              at: PLAYABLE_CHARACTERS.findIndex((one) => one.id === characterId) + 1,
              of: PLAYABLE_CHARACTERS.length,
            })}
          </p>
          <h1 className={styles.who}>{chosen.name}</h1>
          <p className={styles.tagline}>{chosen.tagline}</p>
        </div>
      </section>

      <div className={styles.pane}>
        {roomy ? (
          <div className={styles.all}>
            {steps.map((id) => (
              <section key={id} className={styles.block}>
                {/* The name field carries its own label. */}
                {id === 'name' ? null : <h2 className={styles.blockTitle}>{titleOf(id)}</h2>}
                {rows[id]}
              </section>
            ))}
          </div>
        ) : (
          <>
            {first ? (
              <h2 className={styles.blockTitle}>{titleOf(step)}</h2>
            ) : (
              <Tabs
                label={CREATE_COPY.banner}
                value={step}
                onChange={openStep}
                items={steps.map((id) => ({
                  id,
                  label: CREATE_COPY.steps[id],
                  done:
                    id !== step &&
                    visited.includes(id) &&
                    (id !== 'name' || displayNameError(name) === null),
                }))}
                testId="create-steps"
              />
            )}
            <div
              className={styles.row}
              key={step}
              role={first ? 'group' : 'tabpanel'}
              aria-label={CREATE_COPY.steps[step]}
            >
              {rows[step]}
            </div>
          </>
        )}
        <div className={styles.go}>
          <Button
            variant="primary"
            size="l"
            block
            feedback="confirm"
            onClick={finish}
            testId="start-button"
          >
            {CREATE_COPY.start}
          </Button>
        </div>
      </div>
    </Surface>
  );
}
