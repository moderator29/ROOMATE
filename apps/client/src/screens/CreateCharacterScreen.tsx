import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  ChevronLeft,
  ChevronRight,
  Dices,
  Footprints,
  Glasses,
  Hand,
  Headphones,
  Link2,
  Shuffle,
  Umbrella,
  Undo2,
} from '../ui/icons/index.ts';
import {
  BUILD_PRESETS,
  CREATE_ACCESSORIES,
  CREATE_COPY,
  DEFAULT_ACCESSORY_IDS,
  NO_LOOK,
  PLAYABLE_CHARACTERS,
  PERSONALITIES,
  WEAR_SLOTS,
  accessoriesFor,
  accessoriesIn,
  fitAccessories,
  buildPresetFor,
  getCharacter,
  lookIn,
  t,
  toggleAccessory,
  type GarmentCut,
  type LookArt,
  type LookChoice,
  type WearSlot,
} from '@roomate/content';
import { createRng, seedFromString, type RngState } from '@roomate/sim';
import { Button, IconButton, OptionTile, RaccoonMark, Screen, cx, tap } from '../ui/index.ts';
import { RaccoonPreview } from './RaccoonPreview.tsx';
import { displayNameError, DISPLAY_NAME_MAX, useProfile } from '../state/profile.ts';
import { useRouter } from '../state/router.ts';
import { useWelcomeStep } from '../state/welcome.ts';
import { useToasts } from '../state/toasts.ts';
import {
  applyChange,
  canUndo,
  createHistory,
  outfitFrom,
  randomiseDraft,
  rollName,
  undo,
  withCharacter,
  type Draft,
} from './createDraft.ts';
import styles from './CreateCharacterScreen.module.css';

/** Every raccoon a player can be, as keys with his face on them. */
const CAST_KEYS: readonly StripOption[] = PLAYABLE_CHARACTERS.map((character) => ({
  id: character.id,
  name: character.name,
  art: <RaccoonMark characterId={character.id} size={30} />,
}));

/** The floor the hero stage never goes under, in pixels. */
const HERO_FLOOR = 150;

/** "Next {row}" with the row's own label in it. */
function fill(template: string, row: string): string {
  return template.replace('{row}', row.toLowerCase());
}

/**
 * A garment as a thumbnail: the cut's silhouette in its own two colours.
 *
 * The board's style and accessory rows are pictures of clothes, not icons of
 * clothes, so a tile draws the shape the scene will build — a long sleeve is
 * long here and long on the raccoon.
 */
function GarmentThumb({
  cut,
  colour,
  trim,
}: {
  readonly cut: GarmentCut;
  readonly colour: string;
  readonly trim: string;
}): React.JSX.Element {
  const long = cut === 'jacket' || cut === 'raincoat' || cut === 'puffer' || cut === 'jumper';
  const sleeveless = cut === 'vest' || cut === 'apron' || cut === 'overalls';
  const body = (
    <>
      {sleeveless ? null : (
        <>
          <rect x="3" y="11" width="6" height={long ? 13 : 7} rx="2.5" fill={colour} />
          <rect x="23" y="11" width="6" height={long ? 13 : 7} rx="2.5" fill={colour} />
          <rect x="3" y={long ? 21 : 15} width="6" height="3" rx="1.5" fill={trim} />
          <rect x="23" y={long ? 21 : 15} width="6" height="3" rx="1.5" fill={trim} />
        </>
      )}
      <rect x="8" y="9" width="16" height="17" rx="4" fill={colour} />
      <rect x="8" y="23" width="16" height="3" rx="1.5" fill={trim} />
    </>
  );

  switch (cut) {
    case 'peakedCap':
      return (
        <svg viewBox="0 0 32 32" className={styles.thumbArt} aria-hidden="true">
          <path d="M6 19a10 10 0 0 1 20 0z" fill={colour} />
          <rect x="4" y="18" width="24" height="4" rx="2" fill={trim} />
        </svg>
      );
    case 'bobbleHat':
      return (
        <svg viewBox="0 0 32 32" className={styles.thumbArt} aria-hidden="true">
          <circle cx="16" cy="7" r="3" fill={trim} />
          <path d="M7 21a9 9 0 0 1 18 0z" fill={colour} />
          <rect x="5" y="20" width="22" height="5" rx="2.5" fill={trim} />
        </svg>
      );
    case 'scarf':
      return (
        <svg viewBox="0 0 32 32" className={styles.thumbArt} aria-hidden="true">
          <circle cx="16" cy="14" r="8" fill="none" stroke={colour} strokeWidth="5" />
          <rect x="13" y="19" width="6" height="10" rx="3" fill={trim} />
        </svg>
      );
    case 'shorts':
    case 'trousers':
    case 'joggers': {
      const legs = cut === 'shorts' ? 10 : 18;
      return (
        <svg viewBox="0 0 32 32" className={styles.thumbArt} aria-hidden="true">
          <rect x="8" y="5" width="16" height="4" rx="2" fill={trim} />
          <rect x="8" y="7" width="7" height={legs} rx="3" fill={colour} />
          <rect x="17" y="7" width="7" height={legs} rx="3" fill={colour} />
        </svg>
      );
    }
    default:
      return (
        <svg viewBox="0 0 32 32" className={styles.thumbArt} aria-hidden="true">
          {body}
          {cut === 'hooded' ? <circle cx="16" cy="9" r="5" fill={trim} /> : null}
          {cut === 'jacket' ? (
            <rect x="14.5" y="9" width="3" height="17" rx="1.5" fill={trim} />
          ) : null}
          {cut === 'puffer' ? (
            <>
              <rect x="9" y="13" width="14" height="2" rx="1" fill={trim} />
              <rect x="9" y="18" width="14" height="2" rx="1" fill={trim} />
            </>
          ) : null}
          {cut === 'overalls' || cut === 'apron' ? (
            <>
              <rect x="10" y="5" width="3" height="6" rx="1.5" fill={trim} />
              <rect x="19" y="5" width="3" height="6" rx="1.5" fill={trim} />
            </>
          ) : null}
          {cut === 'vest' ? (
            <rect x="14.5" y="9" width="3" height="17" rx="1.5" fill={trim} />
          ) : null}
        </svg>
      );
  }
}

/** The things the scene builds out of primitives, as one Lucide glyph each. */
/**
 * True for a tint too dark to read on a night-blue key: dark shades drawn in
 * charcoal vanished into their own tile, chosen or not.
 */
function isDark(hex: string): boolean {
  const value = Number.parseInt(hex.replace('#', '').slice(0, 6), 16);
  if (Number.isNaN(value)) return false;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 90;
}

function GlyphThumb({
  art,
}: {
  readonly art: Extract<LookArt, { kind: 'glyph' }>;
}): React.JSX.Element {
  const size = 22;
  const stroke = 2.4;
  const icon = (): React.JSX.Element => {
    switch (art.glyph) {
      case 'shades':
        return <Glasses size={size} strokeWidth={stroke} />;
      case 'chain':
        return <Link2 size={size} strokeWidth={stroke} />;
      case 'headphones':
        return <Headphones size={size} strokeWidth={stroke} />;
      case 'gloves':
        return <Hand size={size} strokeWidth={stroke} />;
      case 'umbrella':
        return <Umbrella size={size} strokeWidth={stroke} />;
      case 'slippers':
        return <Footprints size={size} strokeWidth={stroke} />;
      case 'bare':
        return <Ban size={size} strokeWidth={stroke} />;
    }
  };
  return (
    <span
      className={cx(styles.glyph, isDark(art.colour) && styles.glyphOnLight)}
      style={{ color: art.colour }}
      aria-hidden="true"
    >
      {icon()}
    </span>
  );
}

function LookThumb({ art }: { readonly art: LookArt }): React.JSX.Element {
  if (art.kind === 'glyph') return <GlyphThumb art={art} />;
  return <GarmentThumb cut={art.cut} colour={art.colour} trim={art.trim} />;
}

/** One key in a strip: an id, the name it is read out by, and its picture. */
interface StripOption {
  readonly id: string;
  readonly name: string;
  readonly art: React.ReactNode;
}

/** A row of looks as strip keys, each drawn as its garment or its glyph. */
function looksAsKeys(looks: readonly LookChoice[]): readonly StripOption[] {
  return looks.map((look) => ({ id: look.id, name: look.name, art: <LookThumb art={look.art} /> }));
}

/** Every slot the accessories row can fill, and so every slot Start sets. */
const ACCESSORY_SLOTS: readonly WearSlot[] = WEAR_SLOTS.filter((slot) =>
  CREATE_ACCESSORIES.some((look) => look.slot === slot),
);

/**
 * One row of square keys that scrolls sideways.
 *
 * A phone held sideways has room for five or six keys at a time and the
 * rows hold up to twenty-odd, so the strip scrolls, and a chosen key that is
 * out of sight is brought just into it — a rolled raccoon must never wear
 * something a player cannot see. Keys snap to the strip's left edge, so a
 * row at rest never shows half a key at the start.
 */
function Strip({
  label,
  options,
  chosen,
  onChange,
  testId,
  keyPrefix = 'look',
}: {
  readonly label: string;
  readonly options: readonly StripOption[];
  /** Every id ringed in this row. One for a garment row, several for the
      accessories, which fill a slot each. */
  readonly chosen: readonly string[];
  readonly onChange: (id: string) => void;
  readonly testId: string;
  /** Test ids are `<prefix>-<option id>`. */
  readonly keyPrefix?: string;
}): React.JSX.Element {
  const strip = useRef<HTMLDivElement>(null);
  /** True while keys lie past the right edge: the fade and chevron say so. */
  const [more, setMore] = useState(false);

  const measure = (): void => {
    const box = strip.current;
    if (!box) return;
    setMore(box.scrollLeft + box.clientWidth < box.scrollWidth - 2);
  };

  useEffect(() => {
    measure();
    const box = strip.current;
    if (!box) return;
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => {
      watch.disconnect();
    };
  }, []);

  useEffect(() => {
    const box = strip.current;
    if (!box) return;
    const keys = box.querySelectorAll<HTMLElement>('[aria-pressed="true"]');
    const key = keys[keys.length - 1];
    if (!key) return;
    /*
     * Only as far as it takes, and only when it has to. Centring the chosen
     * key every time left the strip parked with half a key hanging off its
     * left edge, which read as a broken row rather than as more to see.
     */
    const frame = box.getBoundingClientRect();
    const at = key.getBoundingClientRect();
    if (at.left < frame.left) {
      box.scrollBy({ left: at.left - frame.left, behavior: 'smooth' });
    } else if (at.right > frame.right) {
      box.scrollBy({ left: at.right - frame.right, behavior: 'smooth' });
    }
  }, [chosen]);

  return (
    <div className={cx(styles.stripFrame, more && styles.stripMore)}>
      <div
        className={styles.strip}
        ref={strip}
        role="group"
        aria-label={label}
        data-testid={testId}
        onScroll={measure}
      >
        {options.map((option) => (
          <OptionTile
            key={option.id}
            compact
            label={option.name}
            art={option.art}
            selected={option.id === NO_LOOK ? chosen.length === 0 : chosen.includes(option.id)}
            onClick={() => {
              onChange(option.id);
            }}
            testId={`${keyPrefix}-${option.id}`}
          />
        ))}
      </div>
      {/* More keys this way: a chevron in the fade, never over a key's face. */}
      <span className={styles.moreHint} aria-hidden="true">
        <ChevronRight size={18} strokeWidth={3} />
      </span>
    </div>
  );
}

/** The board's `<` value `>` control, for the rows that are a list of words. */
function Stepper({
  label,
  options,
  value,
  onChange,
  testId,
}: {
  readonly label: string;
  readonly options: readonly { readonly id: string; readonly name: string }[];
  readonly value: string;
  readonly onChange: (id: string) => void;
  readonly testId: string;
}): React.JSX.Element {
  const at = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const step = (by: number): void => {
    const next = options[(at + by + options.length) % options.length];
    if (next !== undefined) onChange(next.id);
  };

  return (
    <div className={styles.stepper} data-testid={testId}>
      <IconButton
        icon={<ChevronLeft size={20} strokeWidth={3} />}
        label={fill(CREATE_COPY.stepBack, label)}
        feedback="select"
        onClick={() => {
          step(-1);
        }}
        testId={`${testId}-back`}
      />
      <span className={styles.stepperValue}>{options[at]?.name ?? ''}</span>
      <IconButton
        icon={<ChevronRight size={20} strokeWidth={3} />}
        label={fill(CREATE_COPY.stepOn, label)}
        feedback="select"
        onClick={() => {
          step(1);
        }}
        testId={`${testId}-on`}
      />
    </div>
  );
}

/** A label, the chosen value in gold, and the controls under them. */
function Row({
  label,
  value,
  invalid = false,
  inline = false,
  children,
}: {
  readonly label: string;
  /** The chosen option, named beside the label. A stepper names its own. */
  readonly value?: string;
  readonly invalid?: boolean;
  /** Label beside the control rather than over it, where height is short. */
  readonly inline?: boolean;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section className={cx(styles.row, inline && styles.rowInline)}>
      <p className={styles.rowHead}>
        <span className={styles.rowLabel}>{label}</span>
        {value === undefined ? null : (
          <span className={cx(styles.rowValue, invalid && styles.rowInvalid)}>{value}</span>
        )}
      </p>
      {children}
    </section>
  );
}

/**
 * What the draft starts as: the player's raccoon, or a sensible stranger.
 *
 * A new player arrives with a name already rolled and clothes already on, so
 * the panel opens as a raccoon somebody made rather than as an empty form
 * with a dead Start Game at the bottom of it. Every row is still theirs to
 * change, and the dice rolls another name.
 */
function openingDraft(profile: ReturnType<typeof useProfile.getState>, rng: RngState): Draft {
  const dressed = profile.created;
  return {
    characterId: profile.characterId,
    personality: profile.personality,
    build: profile.build,
    name: profile.name === '' ? rollName('', rng).name : profile.name,
    accessoryIds: fitAccessories(
      profile.characterId,
      dressed
        ? CREATE_ACCESSORIES.filter(
            (look) => look.slot !== null && profile.outfit[look.slot] === look.id,
          ).map((look) => look.id)
        : DEFAULT_ACCESSORY_IDS,
    ),
  };
}

/**
 * Create Your Raccoon, as the founder's board draws it.
 *
 * One panel, everything on one screen: the raccoon you are building stands
 * lit on the left, facing you, and every choice is a row beside him — name
 * and dice, the whole modelled cast, accessories, personality, build — with
 * Start Game under them. It was four wizard steps with three options on
 * the first until 2026-12-09; his note was "follow this thing identically in
 * UX and make ours more dense, more many options".
 *
 * Nothing here is decoration: an accessory is a catalogue item, the raccoon
 * on the stage is wearing what the rows say, and Start Game dresses the player
 * in it before the flat opens.
 */
export function CreateCharacterScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const setIdentity = useProfile((s) => s.setIdentity);
  const wear = useProfile((s) => s.wear);
  const takeOff = useProfile((s) => s.takeOff);
  const completeWelcomeStep = useProfile((s) => s.completeWelcomeStep);
  const welcomeStep = useWelcomeStep();
  const pushToast = useToasts((s) => s.push);

  // Seeded, like every roll in the game. The seed is drawn once per visit so
  // two players do not get handed the same raccoon, and each tap advances it.
  const rng = useRef<RngState>(createRng(seedFromString(String(Date.now()))));
  const [history, setHistory] = useState(() =>
    createHistory(openingDraft(useProfile.getState(), rng.current)),
  );
  const [touched, setTouched] = useState(false);

  const draft = history.current;
  const { characterId, personality, build, name } = draft;
  const change = (next: Partial<Draft>, kind: Parameters<typeof applyChange>[1]): void => {
    setHistory((current) => applyChange(current, kind, { ...current.current, ...next }));
  };

  const chosen = getCharacter(characterId);
  const accessories = accessoriesIn(draft.accessoryIds);
  const preset = buildPresetFor(build);
  const blurb = PERSONALITIES.find((one) => one.id === personality)?.blurb ?? '';
  const nameError = touched ? displayNameError(name) : null;
  const canFinish = displayNameError(name) === null;
  const outfit = outfitFrom(draft);
  const accessoryKeys = useMemo(() => looksAsKeys(accessoriesFor(characterId)), [characterId]);

  const finish = (): void => {
    setIdentity({ name: name.trim(), characterId, personality, build });
    // Only the slots the accessories row dresses: the creator offers no top
    // and no bottoms, so it never takes off what the wardrobe put on.
    for (const slot of ACCESSORY_SLOTS) {
      const itemId = outfit[slot];
      if (itemId === undefined) takeOff(slot);
      else wear(itemId);
    }
    pushToast(t('create.done.toast'), 'success');
    tap([12, 40, 12]);
    /*
     * Naming a raccoon is the tour's third card, so somebody who came here
     * from the tour goes back to it. Everybody else goes to the flat.
     */
    if (welcomeStep?.id === 'character') {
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

  const rollTheName = (): void => {
    const rolled = rollName(name, rng.current);
    rng.current = rolled.rng;
    setTouched(true);
    change({ name: rolled.name }, 'name');
  };

  return (
    <Screen testId="create-screen" fill wide>
      <div className={styles.panel}>
        <header className={styles.top}>
          <IconButton
            icon={<ArrowLeft size={20} strokeWidth={2.8} />}
            label={t('nav.back')}
            feedback="cancel"
            onClick={() => {
              back('home');
            }}
            testId="create-back"
          />
          <h1 className={styles.banner}>{CREATE_COPY.banner}</h1>
          <div className={styles.topActions}>
            <IconButton
              icon={<Undo2 size={20} strokeWidth={2.8} />}
              label={t('create.action.undo')}
              disabled={!canUndo(history)}
              onClick={() => {
                setHistory((current) => undo(current));
              }}
              testId="create-undo"
            />
            <IconButton
              icon={<Shuffle size={20} strokeWidth={2.8} />}
              label={t('create.action.randomise')}
              tone="gold"
              onClick={roll}
              testId="create-randomise"
            />
          </div>
        </header>

        <div className={styles.body}>
          {/* The hero: lit, facing the player, whole body in frame. */}
          <section className={styles.hero}>
            <span className={styles.heroGlow} aria-hidden="true" />
            <RaccoonPreview
              characterId={characterId}
              animated
              interactive
              rock={false}
              grow
              height={HERO_FLOOR}
              build={build}
              worn={outfit}
              testId="hero-preview"
            />
            <p className={styles.heroPlate} title={CREATE_COPY.turnHint}>
              <span className={styles.heroName}>{chosen.name}</span>
              <span className={styles.heroHint}>{chosen.tagline}</span>
            </p>
          </section>

          <div className={styles.rows}>
            <div className={styles.column}>
              <Row
                label={CREATE_COPY.rowName}
                inline={nameError === null}
                {...(nameError === null ? {} : { value: nameError })}
                invalid={nameError !== null}
              >
                <div className={styles.nameRow}>
                  <input
                    className={styles.nameInput}
                    type="text"
                    value={name}
                    maxLength={DISPLAY_NAME_MAX}
                    placeholder={t('create.name.placeholder')}
                    aria-label={CREATE_COPY.rowName}
                    aria-invalid={nameError !== null}
                    autoComplete="off"
                    autoCapitalize="words"
                    spellCheck={false}
                    onChange={(event) => {
                      setTouched(true);
                      change({ name: event.target.value }, 'name');
                    }}
                    data-testid="name-field"
                  />
                  <IconButton
                    icon={<Dices size={20} strokeWidth={2.6} />}
                    label={CREATE_COPY.rollName}
                    tone="gold"
                    feedback="select"
                    onClick={rollTheName}
                    testId="roll-name"
                  />
                </div>
              </Row>

              <Row label={CREATE_COPY.rowRaccoon} value={chosen.name}>
                <Strip
                  label={CREATE_COPY.rowRaccoon}
                  options={CAST_KEYS}
                  chosen={[characterId]}
                  onChange={(id) => {
                    const found = PLAYABLE_CHARACTERS.find((one) => one.id === id);
                    if (found !== undefined) change(withCharacter(draft, found.id), 'character');
                  }}
                  testId="cast-strip"
                  keyPrefix="pedestal"
                />
              </Row>

              <Row
                label={CREATE_COPY.rowAccessories}
                value={
                  accessories.length === 0
                    ? lookIn(CREATE_ACCESSORIES, NO_LOOK).name
                    : accessories.length === 1
                      ? (accessories[0]?.name ?? '')
                      : CREATE_COPY.andMore
                          .replace('{first}', accessories[0]?.name ?? '')
                          .replace('{n}', String(accessories.length - 1))
                }
              >
                <Strip
                  label={CREATE_COPY.rowAccessories}
                  options={accessoryKeys}
                  chosen={draft.accessoryIds}
                  onChange={(id) => {
                    change({ accessoryIds: toggleAccessory(draft.accessoryIds, id) }, 'look');
                  }}
                  testId="accessory-strip"
                />
              </Row>
            </div>

            <div className={styles.column}>
              <div className={styles.pair}>
                <Row label={CREATE_COPY.rowPersonality}>
                  <Stepper
                    label={CREATE_COPY.rowPersonality}
                    options={PERSONALITIES}
                    value={personality}
                    onChange={(id) => {
                      const found = PERSONALITIES.find((one) => one.id === id);
                      if (found !== undefined) change({ personality: found.id }, 'personality');
                    }}
                    testId="personality-stepper"
                  />
                  <p className={styles.blurb}>{blurb}</p>
                </Row>

                <Row label={CREATE_COPY.rowBuild}>
                  <Stepper
                    label={CREATE_COPY.rowBuild}
                    options={BUILD_PRESETS}
                    value={preset.id}
                    onChange={(id) => {
                      const found = BUILD_PRESETS.find((one) => one.id === id);
                      if (found !== undefined) change({ build: found.build }, 'build');
                    }}
                    testId="build-stepper"
                  />
                </Row>
              </div>

              <Button
                size="l"
                block
                feedback="confirm"
                onClick={finish}
                disabled={!canFinish}
                testId="start-button"
              >
                {CREATE_COPY.start}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Screen>
  );
}
