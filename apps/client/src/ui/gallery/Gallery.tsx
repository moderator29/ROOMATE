import { useState } from 'react';
import type { ReactNode } from 'react';
import { PAIR_CHIPS, type DayPhase } from '@roomate/content';
import { ClockPill } from '../../hud/ClockPill.tsx';
import {
  Bell,
  Brush,
  ChefHat,
  Coffee,
  Drama,
  Hand,
  Heart,
  House,
  MessageCircle,
  Moon,
  Palette,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Utensils,
} from '../icons/index.ts';
import {
  ActionTag,
  AlertCard,
  Avatar,
  Badge,
  ChipIcon,
  Button,
  ChoiceButton,
  Chip,
  CoachMark,
  CoinChip,
  EmptyState,
  FailureState,
  Field,
  IconButton,
  LoadingState,
  MenuRow,
  Meter,
  Nameplate,
  Modal,
  NeedBar,
  NightCity,
  OptionTile,
  Panel,
  PlayerListPanel,
  QuestCard,
  RaccoonMark,
  RadialMenu,
  ReactionMark,
  SegmentedControl,
  Sheet,
  Skeleton,
  Slider,
  SpeechBubble,
  Spinner,
  TabBar,
  Toast,
  ToastHost,
  Toggle,
  TopBar,
  vars,
  Wordmark,
  ErrorBoundary,
  feedback,
  hapticsEnabled,
  hapticsSupported,
  setHapticsEnabled,
  useReducedMotion,
  type FeedbackKind,
} from '../index.ts';
import { useToasts } from '../../state/toasts.ts';
import { useGameStore } from '../../game/store.ts';
import { CoinPill } from '../../hud/CoinPill.tsx';
import styles from './gallery.module.css';

/** Every class of feedback the kit can fire, for listening to in one place. */
const FEEDBACK_KINDS: readonly FeedbackKind[] = [
  'tap',
  'select',
  'confirm',
  'cancel',
  'error',
  'warning',
  'coin',
  'goal',
  'open',
  'close',
  'toast',
];

/**
 * A component that fails on demand, so the boundary below it can be seen.
 *
 * On demand rather than always: a panel that throws on every render fills the
 * console with errors nobody caused, and a clean console is how a real one
 * gets noticed.
 */
function Breakable({ broken }: { broken: boolean }): React.JSX.Element {
  if (broken) throw new Error('This panel was built to fail.');
  return (
    <Panel title="Working panel">
      <p className={styles.note}>
        Nothing wrong here yet. Break it to see what a player would get instead.
      </p>
    </Panel>
  );
}

/**
 * Every component in the kit, in every state, on one page.
 *
 * It is a workshop, not a screen a player sees: it has no route and is not
 * in the production build's inputs. Open it in dev at
 * `/src/ui/gallery/index.html`, or point Playwright at it for the proof
 * shots that go in `docs/screens/`.
 */

const PHASES: readonly DayPhase[] = ['morning', 'afternoon', 'evening', 'night'];

function Row({ title, children }: { title: string; children: ReactNode }): React.JSX.Element {
  return (
    <section className={styles.row}>
      <h2 className={styles.rowTitle}>{title}</h2>
      <div className={styles.rowBody}>{children}</div>
    </section>
  );
}

const PLAYERS = [
  { id: 'a', name: 'Player_001', characterId: 'boss', level: 5, online: true, host: true },
  { id: 'b', name: 'ChillRaccoon', characterId: 'freeloader', level: 4, online: true, host: false },
  { id: 'c', name: 'DegenMaster', characterId: 'billpayer', level: 4, online: false, host: false },
] as const;

const TABS = [
  { id: 'home', label: 'Home', icon: <House size={22} strokeWidth={2.4} /> },
  { id: 'shop', label: 'Shop', icon: <ShoppingBag size={22} strokeWidth={2.4} /> },
  { id: 'friends', label: 'Friends', icon: <Users size={22} strokeWidth={2.4} /> },
  { id: 'stats', label: 'Stats', icon: <Trophy size={22} strokeWidth={2.4} /> },
];

const RADIAL = [
  { id: 'cook', label: 'Cook', icon: <ChefHat size={18} strokeWidth={2.6} />, onSelect: () => {} },
  {
    id: 'chores',
    label: 'Chores',
    icon: <Brush size={18} strokeWidth={2.6} />,
    onSelect: () => {},
  },
  { id: 'prank', label: 'Prank', icon: <Drama size={18} strokeWidth={2.6} />, onSelect: () => {} },
  {
    id: 'chat',
    label: 'Chat',
    icon: <MessageCircle size={18} strokeWidth={2.6} />,
    onSelect: () => {},
  },
];

/**
 * The four states CLAUDE.md section 6 asks every control to have.
 *
 * Hover and pressed cannot be drawn by a stylesheet on demand, so the proof
 * shot forces them through the dev tools protocol on the cells below. The
 * labels are the columns; the testid on each control is what the spec aims
 * at.
 */
const STATE_COLUMNS = ['Rest', 'Hover', 'Pressed', 'Refused'] as const;

const noop = (): void => {};

interface StateRow {
  readonly id: string;
  readonly render: (refused: boolean, testId: string) => ReactNode;
}

const STATE_ROWS: readonly StateRow[] = [
  {
    id: 'button',
    render: (refused, testId) => (
      <Button disabled={refused} onClick={noop} testId={testId}>
        Pay rent
      </Button>
    ),
  },
  {
    id: 'secondary',
    render: (refused, testId) => (
      <Button variant="secondary" disabled={refused} onClick={noop} testId={testId}>
        Later
      </Button>
    ),
  },
  {
    id: 'icon',
    render: (refused, testId) => (
      <IconButton
        icon={<Settings size={20} />}
        label="Settings"
        disabled={refused}
        onClick={noop}
        testId={testId}
      />
    ),
  },
  {
    id: 'chip',
    render: (refused, testId) => (
      <Chip disabled={refused} onClick={noop} testId={testId}>
        Walk
      </Chip>
    ),
  },
  {
    id: 'choice',
    render: (refused, testId) => (
      <ChoiceButton
        index={1}
        disabled={refused}
        onClick={noop}
        {...(refused ? { hint: 'Too tired' } : {})}
        testId={testId}
      >
        Share it
      </ChoiceButton>
    ),
  },
  {
    id: 'menurow',
    render: (refused, testId) => (
      <MenuRow
        /* Short words on purpose: a matrix cell is a quarter of a phone and
           a menu row is drawn across the whole of one. The states are what
           this cell is for; the row's own layout is two rows below. */
        title="Map"
        subtitle={refused ? 'Shut' : 'Open'}
        tone="violet"
        icon={<ShoppingBag size={24} strokeWidth={2.6} />}
        disabled={refused}
        onClick={noop}
        testId={testId}
      />
    ),
  },
  {
    id: 'tile',
    render: (refused, testId) => (
      <OptionTile
        label="Hoodie"
        art={<Shirt size={26} strokeWidth={2.4} />}
        disabled={refused}
        onClick={noop}
        testId={testId}
      />
    ),
  },
  {
    id: 'field',
    render: (refused, testId) => (
      <Field
        label="Name"
        value="Raccoon OG"
        onChange={noop}
        disabled={refused}
        {...(refused ? { hint: 'Locked in' } : {})}
        testId={testId}
      />
    ),
  },
  {
    id: 'toggle',
    render: (refused, testId) => (
      <Toggle label="Sound" checked={!refused} onChange={noop} disabled={refused} testId={testId} />
    ),
  },
];

export function Gallery(): React.JSX.Element {
  const [name, setName] = useState('Raccoon OG');
  const [quality, setQuality] = useState('medium');
  const [style, setStyle] = useState('hoodie');
  const [chip, setChip] = useState('walk');
  const [tab, setTab] = useState('home');
  const [sound, setSound] = useState(true);
  const [volume, setVolume] = useState(0.6);
  const [sheet, setSheet] = useState(false);
  const [modal, setModal] = useState(false);
  const [haptics, setHaptics] = useState(hapticsEnabled);
  const [attempt, setAttempt] = useState(0);
  const [broken, setBroken] = useState(false);
  const reduced = useReducedMotion();
  const push = useToasts((s) => s.push);
  const household = useGameStore((s) => s.household);
  const patch = useGameStore((s) => s.patch);
  const earn = (minor: number): void => {
    patch({ household: { ...household, balance: Math.max(0, household.balance + minor) } });
  };

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <span className={styles.mark}>
          <Wordmark width={260} idle={false} />
        </span>
        <p className={styles.kicker}>Component kit</p>
      </header>

      <Row title="Pointer states">
        <p className={styles.note}>
          The four states section 6 asks for, on the controls a player meets most. Hover and pressed
          are forced by tests/e2e/laneU-ui.spec.ts; by hand they want a pointer.
        </p>
        <div className={styles.states}>
          {STATE_COLUMNS.map((column) => (
            <span key={column} className={styles.stateHead}>
              {column}
            </span>
          ))}
          {STATE_ROWS.map(({ id, render }) =>
            STATE_COLUMNS.map((column) => (
              <span key={`${id}-${column}`} className={styles.stateCell}>
                {render(column === 'Refused', `st-${id}-${column.toLowerCase()}`)}
              </span>
            )),
          )}
        </div>
      </Row>

      <Row title="Buttons">
        <div className={styles.wrap}>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="calm">Calm</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
        </div>
        <div className={styles.wrap}>
          <Button size="s">Small</Button>
          <Button size="m">Medium</Button>
          <Button size="l">Large</Button>
          <Button size="xl">Play</Button>
        </div>
        <div className={styles.wrap}>
          <Button icon={<Sparkles size={18} strokeWidth={2.6} />}>With icon</Button>
          <Button loading loadingLabel="Saving">
            Save
          </Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <Button block size="l" icon={<House size={20} strokeWidth={2.6} />}>
          Block
        </Button>
      </Row>

      <Row title="Choices">
        <div className={styles.stack}>
          <ChoiceButton index={1} onClick={() => {}}>
            Give it back
          </ChoiceButton>
          <ChoiceButton index={2} onClick={() => {}} hint="Costs 40 Coins">
            Share it
          </ChoiceButton>
          <ChoiceButton index={3} risky onClick={() => {}}>
            Ignore him
          </ChoiceButton>
          <ChoiceButton index={4} disabled onClick={() => {}} hint="You are too tired">
            Start an argument
          </ChoiceButton>
        </div>
      </Row>

      <Row title="Icon buttons and chips">
        <div className={styles.wrap}>
          <IconButton icon={<Settings size={20} />} label="Settings" onClick={() => {}} />
          <IconButton
            icon={<Sparkles size={20} />}
            label="Randomise"
            tone="gold"
            onClick={() => {}}
          />
          <IconButton icon={<Trash2 size={20} />} label="Delete" tone="danger" onClick={() => {}} />
          <IconButton icon={<Bell size={20} />} label="Alerts" disabled onClick={() => {}} />
          <Badge tone="coral" label="3 new">
            3
          </Badge>
          <Badge tone="gold">New</Badge>
          <Badge tone="jade">Host</Badge>
          <Badge tone="quiet">Lv. 5</Badge>
        </div>
        <div className={styles.wrap}>
          {['idle', 'walk', 'run'].map((id) => (
            <Chip
              key={id}
              selected={chip === id}
              onClick={() => {
                setChip(id);
              }}
            >
              {id}
            </Chip>
          ))}
          <Chip icon={<Heart size={16} strokeWidth={2.6} />}>Static</Chip>
          <Chip onClick={() => {}} disabled>
            Disabled
          </Chip>
        </div>
      </Row>

      <Row title="Selection">
        <SegmentedControl
          label="Graphics quality"
          block
          value={quality}
          onChange={setQuality}
          options={[
            { id: 'low', label: 'Low' },
            { id: 'medium', label: 'Medium' },
            { id: 'high', label: 'High' },
          ]}
        />
        <SegmentedControl
          label="View"
          value={style}
          onChange={setStyle}
          options={[
            { id: 'hoodie', label: 'Outfit', icon: <Shirt size={16} strokeWidth={2.6} /> },
            { id: 'colour', label: 'Colour', icon: <Palette size={16} strokeWidth={2.6} /> },
            { id: 'locked', label: 'Locked', disabled: true },
          ]}
        />
        <div className={styles.grid}>
          <OptionTile
            label="Red hoodie"
            selected
            art={<Shirt size={28} strokeWidth={2.2} />}
            onClick={() => {}}
          />
          <OptionTile
            label="Shades"
            art={<Moon size={28} strokeWidth={2.2} />}
            onClick={() => {}}
          />
          <OptionTile
            label="Mug"
            note="120"
            art={<Coffee size={28} strokeWidth={2.2} />}
            onClick={() => {}}
          />
          <OptionTile
            label="Gold chain"
            locked
            art={<Sparkles size={28} strokeWidth={2.2} />}
            onClick={() => {}}
          />
        </div>
      </Row>

      <Row title="Menu rows">
        <div className={styles.stack}>
          <MenuRow
            title="Play"
            subtitle="Jump into the chaos"
            tone="gold"
            icon={<House size={24} strokeWidth={2.6} />}
            art={<RaccoonMark characterId="boss" size={44} />}
            onClick={() => {}}
          />
          <MenuRow
            title="Create character"
            subtitle="Be who you want"
            tone="violet"
            icon={<Shirt size={24} strokeWidth={2.6} />}
            onClick={() => {}}
          />
          <MenuRow
            title="Settings"
            subtitle="Adjust your game"
            tone="jade"
            icon={<Settings size={24} strokeWidth={2.6} />}
            onClick={() => {}}
          />
          <MenuRow
            title="Leaderboard"
            subtitle="Not yet open"
            tone="coral"
            disabled
            icon={<Trophy size={24} strokeWidth={2.6} />}
            onClick={() => {}}
          />
        </div>
      </Row>

      <Row title="Bars and panels">
        <TopBar
          name="Player_001"
          characterId="boss"
          level={5}
          xpFraction={0.42}
          coinsMinor={125000}
        />
        <Panel title="Needs">
          <div className={styles.stack} data-testid="need-states">
            <NeedBar label="Health" value={0.72} tone="health" icon={<Heart size={16} />} />
            <NeedBar label="Hunger" value={0.45} tone="hunger" icon={<Utensils size={16} />} />
            <NeedBar label="Sanity" value={0.22} tone="sanity" icon={<Sparkles size={16} />} />
            <NeedBar label="Hunger" value={0.08} tone="hunger" icon={<Utensils size={16} />} />
          </div>
          <p className={styles.note}>
            Four bars, three states. The third is below the complaint line the simulation uses, so
            it turns amber and takes a warning mark; the fourth is below the line that costs sanity
            every hour, so it turns red and breathes. The mark and the colour are separate signals
            on purpose: one survives high contrast, the other survives a colour-blind eye, and
            neither needs the pulse, which reduced motion removes.
          </p>
        </Panel>
        <Panel title="Progress" tone="gold" action={<Badge tone="gold">New</Badge>}>
          <div className={styles.stack}>
            <Meter label="Experience" value={0.62} showValue />
            <Meter label="Rent saved" value={0.3} tone="jade" showValue />
            <Meter label="Patience" value={0.85} tone="coral" showValue />
          </div>
        </Panel>
        <div className={styles.wrap}>
          <CoinChip amountMinor={125000} onAdd={() => {}} />
          <CoinChip amountMinor={4200} />
          <Avatar characterId="freeloader" size={52} onClick={() => {}} label="Profile" />
          <Avatar characterId="landlord" size={52} />
        </div>
      </Row>

      <Row title="Forms">
        <Field
          label="Name"
          value={name}
          onChange={setName}
          maxLength={16}
          showCount
          hint="Twelve letters or fewer reads best"
        />
        <Field
          label="Flat code"
          value=""
          onChange={() => {}}
          placeholder="Six letters"
          error="That flat is full. Try another code."
        />
        <Field
          label="Locked"
          value="Player_001"
          onChange={() => {}}
          disabled
          hint="Set once, kept forever"
        />
        <Panel>
          <Toggle label="Sound" hint="Music and effects" checked={sound} onChange={setSound} />
          <Toggle label="Reduced motion" checked={false} onChange={() => {}} />
          <Toggle
            label="Cloud save"
            hint="Not in this build yet"
            checked={false}
            disabled
            onChange={() => {}}
          />
          <Slider label="Volume" value={volume} onChange={setVolume} />
          <Slider
            label="Height"
            value={0.4}
            onChange={() => {}}
            minLabel="Shorter"
            maxLabel="Taller"
          />
          <Slider label="Music" value={0.2} onChange={() => {}} disabled readout="Off" />
          <Slider label="Ambience" value={volume} onChange={setVolume} compact />
          <Slider label="Voices" value={0.9} onChange={() => {}} compact />
        </Panel>
      </Row>

      <Row title="In the flat">
        <div className={styles.hud}>
          <PlayerListPanel players={PLAYERS} capacity={4} />
          <QuestCard
            name="Pay the rent"
            condition="Collect 1,000 Coins by Day 14"
            progress={0.4}
            reward="120"
            open
            onToggle={noop}
          />
          <AlertCard
            title="Rent due soon"
            countdown="Two days left"
            actionLabel="View"
            onAction={() => {}}
          />
          <div className={styles.wrap}>
            <ActionTag
              label="Take food"
              icon={<Hand size={16} strokeWidth={2.6} />}
              onClick={() => {}}
            />
            <ActionTag label="Wash dishes" icon={<Utensils size={16} strokeWidth={2.6} />} />
            <ActionTag
              label="Cook"
              icon={<ChefHat size={16} strokeWidth={2.6} />}
              disabled
              onClick={() => {}}
            />
          </div>
          <div className={styles.wrap}>
            <SpeechBubble speaker="Sneaky roommate" text="Yo! This pizza was mine." />
            <SpeechBubble text="Another day in this crazy house." tail="right" />
          </div>
          <div className={styles.wheel}>
            <RadialMenu actions={RADIAL} testId="gallery-wheel" />
          </div>
        </div>
      </Row>

      <Row title="Over their heads">
        <div className={styles.plates}>
          <Nameplate name="The Bill-Payer" doing="Working" accent="#f5b427" />
          <div style={vars({ '--plate-open': '0.5' })}>
            <Nameplate name="The Freeloader" doing="Asleep" accent="#7fd1ae" />
          </div>
          <div style={vars({ '--plate-open': '0' })}>
            <Nameplate name="The Drama Queen" doing="Tidying" accent="#e0533f" />
          </div>
        </div>
        <div className={styles.wrap}>
          <SpeechBubble
            speaker="The Freeloader"
            text="That is me done. Keep it down."
            tail="centre"
          />
        </div>
        {/*
          The two marks side by side, which is the only way to check the thing
          that matters about them: a spoken line and a reaction have to be
          told apart at a glance, with no reading. The bubble keeps the
          rounded rectangle and the tail; a reaction is a round plate with a
          drawn glyph and a stem of dots.
        */}
        <div className={styles.plates} data-testid="gallery-reactions">
          <ReactionMark mark="heart" label="Very happy" testId="mark-heart" />
          <ReactionMark mark="alert" label="Something is up" testId="mark-alert" />
          <ReactionMark mark="question" label="Asking a question" testId="mark-question" />
          <ReactionMark mark="zzz" label="Sleepy" testId="mark-zzz" />
          <ReactionMark mark="heart" label="Very happy" size="s" testId="mark-small" />
        </div>
        {/*
          The four containers, from the speech-container sheet. They are here
          side by side because that is the only way to check the thing that
          matters: a motive, a row and a murmur must not arrive in the same
          shape. Cells 1, 4, 5 and 6 of the sheet, drawn in our own ink.
        */}
        <div className={styles.plates} data-testid="gallery-containers">
          <SpeechBubble text="Rent is Friday. I have a plan." tail="centre" testId="say-bubble" />
          <SpeechBubble
            text="That sink has been there since last night."
            tone="think"
            testId="think-bubble"
          />
          {/* A line long enough to wrap, because a short one hid the fault:
            the spiky shape used to clip the words as well as its own
            background, and the last two words were sliced off. */}
          <SpeechBubble text="You woke me for that. For that." tone="shout" testId="shout-bubble" />
          <SpeechBubble
            text="Everyone is asleep. Mind the floor."
            tone="whisper"
            tail="centre"
            testId="whisper-bubble"
          />
        </div>
        {/*
          The chip marks, drawn rather than photographed: the sheet came back
          with human hands on four of its cells and the cast is raccoons, so
          a paw here is a mitten.
        */}
        <div className={styles.plates} data-testid="gallery-chip-icons">
          {PAIR_CHIPS.map((chip) => (
            <span key={chip.id} className={styles.wrap} data-testid={`chip-icon-${chip.id}`}>
              <ChipIcon icon={chip.icon} size={32} />
            </span>
          ))}
        </div>
      </Row>

      <Row title="Waiting and nothing">
        <Panel title="A wait with words on it">
          <LoadingState title="Loading the flat" line="Fetching the room and everyone in it." />
        </Panel>
        <Panel title="An empty flat">
          <PlayerListPanel players={[]} capacity={4} />
        </Panel>
        <div className={styles.wrap}>
          <Spinner />
          <Spinner size={40} />
          <Button loading loadingLabel="Saving">
            Save
          </Button>
        </div>
        <Panel>
          <div className={styles.stack}>
            <Skeleton height={28} width="60%" />
            <Skeleton lines={3} />
            <Skeleton circle width={48} height={48} />
          </div>
        </Panel>
        <Panel flush>
          <EmptyState
            icon={<Users size={40} strokeWidth={2} />}
            title="No roommates yet"
            line="Invite someone, or wait for a stranger to move in."
            action={<Button size="s">Invite</Button>}
          />
        </Panel>
      </Row>

      <Row title="Messages">
        <div className={styles.stack}>
          <Toast message="Saved" tone="success" />
          <Toast message="That flat is full" tone="warning" />
          <Toast message="Rent goes up on Friday" tone="info" />
          <Toast
            message="Swipe me, or tap the cross"
            tone="info"
            lifetimeMs={8000}
            onDismiss={() => {}}
          />
        </div>
        <div className={styles.wrap}>
          <Button
            onClick={() => {
              setSheet(true);
            }}
            testId="open-sheet"
          >
            Open sheet
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setModal(true);
            }}
            testId="open-modal"
          >
            Open modal
          </Button>
        </div>
        <div className={styles.coach}>
          <CoachMark
            anchor="centre"
            title="Move with the stick"
            line="Drag the circle on the left to walk around the flat."
            stepNumber={2}
            stepCount={4}
            progressLabel="Step 2 of 4"
            actionLabel="Got it"
            onAction={() => {}}
            skipLabel="Skip the tour"
            onSkip={() => {}}
          />
        </div>
      </Row>

      <Row title="Motion, sound and touch">
        <p className={styles.note}>
          Every press answers back. The kinds below are the whole vocabulary: a sound from the
          generated set, a haptic pattern, or deliberately neither. Sound needs one tap anywhere
          first, which is what Safari on iPhone requires.
        </p>
        <div className={styles.wrap}>
          {FEEDBACK_KINDS.map((kind) => (
            <Chip
              key={kind}
              feedback="none"
              onClick={() => {
                feedback(kind);
              }}
            >
              {kind}
            </Chip>
          ))}
        </div>
        <Panel title="Settings this kit reads">
          <div className={styles.stack}>
            <Toggle
              label="Haptics"
              hint={
                hapticsSupported()
                  ? 'Remembered between visits'
                  : 'This browser has no vibration, so nothing will buzz'
              }
              checked={haptics}
              onChange={(next) => {
                setHapticsEnabled(next);
                setHaptics(next);
                feedback('select');
              }}
            />
            <p className={styles.note}>
              Reduced motion is currently {reduced ? 'on' : 'off'}. Turn it on in the operating
              system, or set data-motion=&quot;reduced&quot; on the html element, and every duration
              token collapses to zero.
            </p>
          </div>
        </Panel>
        <div className={styles.wrap}>
          <Button
            feedback="none"
            onClick={() => {
              push('Chore done. The sink is yours.', 'success');
            }}
            testId="push-toast"
          >
            Push a toast
          </Button>
          <Button
            variant="secondary"
            feedback="none"
            onClick={() => {
              push('Rent goes up on Friday', 'warning');
            }}
          >
            Push a warning
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              for (const line of ['One', 'Two', 'Three', 'Four']) push(line, 'info');
            }}
          >
            Push four: three show
          </Button>
        </div>
      </Row>

      <Row title="The hour turning">
        <p className={styles.note}>
          The clock pill, live. Turning the hour over is the one moment the HUD used to pass in
          silence, so it now rolls the icon, slides the new name of the day in and rings a bell a
          step lower each time. Press a phase to watch it happen; the flat drives the same store.
        </p>
        <div className={styles.wrap}>
          <ClockPill />
        </div>
        <div className={styles.wrap}>
          {PHASES.map((phase) => (
            <Chip
              key={phase}
              feedback="none"
              onClick={() => {
                useGameStore.setState({ phase });
              }}
            >
              {phase}
            </Chip>
          ))}
        </div>
      </Row>

      <Row title="Money answering back">
        <p className={styles.note}>
          The in-flat money chip. Earning counts the figure up, bumps the chip, floats a gold delta
          and chimes once. Spending does the same in coral, without the chime: paying rent is not a
          reward.
        </p>
        <div className={styles.wrap}>
          <CoinPill />
          <Button
            feedback="none"
            onClick={() => {
              earn(26000);
            }}
            testId="earn-coins"
          >
            Earn 260
          </Button>
          <Button
            variant="secondary"
            feedback="none"
            onClick={() => {
              earn(-12000);
            }}
          >
            Spend 120
          </Button>
        </div>
      </Row>

      <Row title="When it breaks">
        <div className={styles.wrap}>
          <Button
            variant="danger"
            onClick={() => {
              setBroken(true);
            }}
            testId="break-panel"
          >
            Break it
          </Button>
        </div>
        <ErrorBoundary
          resetKey={String(attempt)}
          fallback={
            <Panel flush>
              <FailureState
                title="That did not load"
                line="The flat is fine. This panel is not. Try it again."
                onRetry={() => {
                  setBroken(false);
                  setAttempt(attempt + 1);
                }}
                escape={
                  <Button size="s" variant="secondary" onClick={() => {}}>
                    Go home
                  </Button>
                }
                testId="failure"
              />
            </Panel>
          }
        >
          <Breakable broken={broken} />
        </ErrorBoundary>
      </Row>

      <Row title="Backdrop and navigation">
        <div className={styles.banner}>
          <NightCity variant="strip" />
          <div className={styles.bannerText}>
            <span className={styles.bannerLine}>Four raccoons, one kitchen, rent on Friday.</span>
            <span className={styles.bannerSub}>Survive. Decide. Repeat.</span>
          </div>
        </div>
        <TabBar items={TABS} activeId={tab} onSelect={setTab} layout="bar" />
      </Row>

      <Sheet
        open={sheet}
        title="More"
        onClose={() => {
          setSheet(false);
        }}
      >
        <div className={styles.stack}>
          <MenuRow
            title="Map"
            subtitle="Open"
            tone="violet"
            icon={<House size={24} strokeWidth={2.6} />}
            onClick={() => {}}
          />
          <Button block>Close</Button>
        </div>
      </Sheet>

      <Modal
        open={modal}
        title="Leave the flat?"
        onClose={() => {
          setModal(false);
        }}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setModal(false);
              }}
            >
              Stay
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setModal(false);
              }}
            >
              Leave
            </Button>
          </>
        }
      >
        Your roommates carry on without you. The rent does too.
      </Modal>

      {/* The real host, so the stack, the countdown and the swipe can be
          reviewed here rather than only in the game. */}
      <ToastHost />
    </div>
  );
}
