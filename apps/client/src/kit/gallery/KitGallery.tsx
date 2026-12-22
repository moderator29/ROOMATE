/**
 * The kit's workshop: every component in every state, on both grounds.
 *
 * A developer page with no route and no place in a production build; open
 * `/src/kit/gallery/index.html` on the dev server. `?view=` shows one board
 * (type, buttons, controls, lists, feedback), `?ground=` one ground and
 * `?sheet=open` the sheet, which is how the proof pictures in
 * `docs/screens/t22-design/` are framed.
 */

import { useState, type ReactNode } from 'react';
import { CHARACTERS } from '@roomate/content';
import {
  ArrowRight,
  Bell,
  Eye,
  Home,
  Map as MapIcon,
  Search,
  Settings,
  Shirt,
  ShoppingBag,
  Trash2,
  User,
} from '../../ui/icons/index.ts';
import {
  Button,
  Card,
  DayBar,
  Earned,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  IconButton,
  List,
  LoadingState,
  Portrait,
  Price,
  Progress,
  RaccoonStage,
  Row,
  Segmented,
  Sheet,
  Skeleton,
  Spinner,
  Surface,
  Tabs,
  Thumb,
  Toast,
  Toggle,
  type ButtonVariant,
  type Ground,
} from '../index.ts';
import styles from './gallery.module.css';

const VIEWS = ['type', 'buttons', 'controls', 'lists', 'feedback'] as const;
type View = (typeof VIEWS)[number];
const NAMES: Readonly<Record<View, string>> = {
  type: 'Type',
  buttons: 'Buttons',
  controls: 'Controls',
  lists: 'Lists',
  feedback: 'States',
};

const VARIANTS: readonly ButtonVariant[] = ['primary', 'secondary', 'quiet', 'destructive'];
const SWATCHES = [
  ['ink-950', 'ink-900', 'ink-800', 'ink-700', 'ink-600', 'ink-500', 'ink-400'],
  ['day-0', 'day-50', 'day-100', 'day-200', 'day-300', 'mist-200', 'mist-400'],
  ['gold-300', 'gold-500', 'gold-600', 'gold-800', 'sky-300', 'sky-600'],
  ['ok-300', 'ok-600', 'warn-300', 'warn-700', 'bad-300', 'bad-600', 'bad-700'],
  ['hour-morning', 'hour-noon', 'hour-afternoon', 'hour-dusk', 'hour-evening', 'hour-night'],
] as const;
const GOODS = [
  { id: 'fast-kettle', title: 'Fast kettle', cost: 45000 },
  { id: 'bluetooth-speaker', title: 'Speaker', cost: 120000 },
  { id: 'stopped-clock', title: 'Stopped clock', cost: 0 },
] as const;

const nothing = (): void => undefined;

function Block({ title, children }: { title: string; children: ReactNode }): React.JSX.Element {
  return (
    <section className={styles.block}>
      <h2 className={styles.blockTitle}>{title}</h2>
      {children}
    </section>
  );
}

function TypeBoard(): React.JSX.Element {
  return (
    <>
      <Block title="Type">
        <p className={styles.display}>Life in the trenches</p>
        <p className={styles.title}>Pick your raccoon</p>
        <p className={styles.heading}>Rent is due Friday</p>
        <p className={styles.lead}>Four raccoons, one flat, and a jar that is never full.</p>
        <p className={styles.body}>Body, 15 px. Somebody ate the last of the cereal again.</p>
        <p className={styles.small}>Small, 14 px: the floor. Nothing is set smaller.</p>
      </Block>
      <Block title="The day bar: ROOMATE's own piece">
        <DayBar minutes={7 * 60} label="Good morning" size="hero" />
        <DayBar minutes={18 * 60 + 40} label="Rent is due" />
      </Block>
      <Block title="Colour">
        {SWATCHES.map((row) => (
          <div key={row[0]} className={styles.swatches}>
            {row.map((name) => (
              <span key={name} className={styles.swatch}>
                <span className={styles.chip} style={{ background: `var(--rm-${name})` }} />
                {name}
              </span>
            ))}
          </div>
        ))}
      </Block>
      <Block title="Icons: 16, 20, 24, 40. One stroke.">
        <div className={styles.line}>
          <Icon icon={Shirt} size="s" />
          <Icon icon={Shirt} size="m" />
          <Icon icon={Shirt} size="l" />
          <Icon icon={Shirt} size="art" />
          <Icon icon={Home} size="l" />
          <Icon icon={MapIcon} size="l" />
          <Icon icon={ShoppingBag} size="l" />
          <Icon icon={Bell} size="l" />
        </div>
      </Block>
      <Block title="Corners and light">
        <div className={styles.line}>
          <span className={styles.corner} data-r="s">
            8
          </span>
          <span className={styles.corner} data-r="m">
            12
          </span>
          <span className={styles.corner} data-r="l">
            20
          </span>
          <span className={styles.lift} data-e="1">
            e-1
          </span>
          <span className={styles.lift} data-e="3">
            e-3
          </span>
        </div>
      </Block>
    </>
  );
}

function ButtonBoard(): React.JSX.Element {
  return (
    <>
      <Block title="Button: rest, hover, pressed, focus">
        <div className={styles.matrix}>
          {VARIANTS.map((variant) => (
            <div key={variant} className={styles.matrixRow}>
              <Button variant={variant}>Move in</Button>
              <Button variant={variant} force="hover">
                Move in
              </Button>
              <Button variant={variant} force="pressed">
                Move in
              </Button>
              <Button variant={variant} force="focus">
                Move in
              </Button>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Button: refused and waiting">
        <div className={styles.matrix}>
          {VARIANTS.map((variant) => (
            <div key={variant} className={styles.pair}>
              <Button variant={variant} disabled>
                Move in
              </Button>
              <Button variant={variant} loading loadingLabel="Moving in">
                Move in
              </Button>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Sizes: 36, 44, 52. Icons before and after.">
        <div className={styles.line}>
          <Button size="s">Small</Button>
          <Button size="m" icon={Shirt}>
            Wear it
          </Button>
          <Button size="l" variant="primary" iconEnd={ArrowRight}>
            Play
          </Button>
        </div>
        <Button variant="primary" size="l" block iconEnd={ArrowRight}>
          Move into the flat
        </Button>
      </Block>
      <Block title="Icon button">
        <div className={styles.line}>
          <IconButton icon={Settings} label="Settings" />
          <IconButton icon={Settings} label="Settings" force="hover" />
          <IconButton icon={Settings} label="Settings" force="pressed" />
          <IconButton icon={Settings} label="Settings" force="focus" />
          <IconButton icon={Settings} label="Settings" disabled />
        </div>
        <div className={styles.line}>
          <IconButton icon={Bell} label="News" count={3} />
          <IconButton icon={Eye} label="Hide the walls" pressed />
          <IconButton icon={Search} label="Search" variant="secondary" />
          <IconButton icon={ArrowRight} label="Next" variant="primary" />
          <IconButton icon={Settings} label="Settings" size="s" />
        </div>
      </Block>
    </>
  );
}

function ControlBoard(): React.JSX.Element {
  const [tab, setTab] = useState<'tops' | 'bottoms' | 'hats' | 'shoes' | 'extras'>('tops');
  const [quality, setQuality] = useState<'low' | 'medium' | 'high'>('medium');
  const [music, setMusic] = useState(true);
  const [voice, setVoice] = useState(false);
  const [name, setName] = useState('Biscuit');
  const [mail, setMail] = useState('biscuit@');
  return (
    <>
      <Block title="Tabs: five at most">
        <Tabs
          label="Wardrobe sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'tops', label: 'Tops', icon: Shirt },
            { id: 'bottoms', label: 'Bottoms' },
            { id: 'hats', label: 'Hats' },
            { id: 'shoes', label: 'Shoes', disabled: true },
            { id: 'extras', label: 'Extras' },
          ]}
        />
      </Block>
      <Block title="Segmented">
        <Segmented
          label="Picture quality"
          value={quality}
          onChange={setQuality}
          items={[
            { id: 'low', label: 'Low' },
            { id: 'medium', label: 'Medium' },
            { id: 'high', label: 'High' },
          ]}
        />
      </Block>
      <Block title="Toggle">
        <Toggle label="Music" detail="The flat's radio" checked={music} onChange={setMusic} />
        <Toggle label="Voice chat" checked={voice} onChange={setVoice} />
        <Toggle
          label="Haptics"
          detail="This phone has none"
          checked={false}
          onChange={nothing}
          disabled
        />
      </Block>
      <Block title="Field">
        <Field
          label="Raccoon name"
          value={name}
          onChange={setName}
          hint="Up to 16 letters."
          maxLength={16}
          icon={User}
        />
        <Field
          label="Email"
          type="email"
          value={mail}
          onChange={setMail}
          error="That email is missing its ending."
        />
        <Field label="Invite code" value="" onChange={nothing} placeholder="Six letters" disabled />
      </Block>
    </>
  );
}

function ListBoard({ ground }: { ground: Ground }): React.JSX.Element {
  const [pick, setPick] = useState<string>('fast-kettle');
  const query = new URLSearchParams(window.location.search);
  const asked = query.get('stage');
  const bare = query.get('bare') !== null;
  /* The cast's cut-outs are shot here: no set behind him, in the cut-out's own shape. */
  const cut = query.get('cut') !== null;
  const stage = CHARACTERS.find((c) => c.id === asked)?.id;
  return (
    <>
      {stage !== undefined ? (
        <Block title="Raccoon stage: the real model, dressed">
          <div className={cut ? styles.stageCut : bare ? styles.stageTall : styles.stage}>
            <RaccoonStage
              testId="kit-stage"
              characterId={stage}
              name="Biscuit"
              ground={ground}
              worn={bare ? [] : ['flat-cap', 'gold-chain']}
              interactive={!bare}
              still={bare}
              plate={!cut}
            />
          </div>
        </Block>
      ) : null}
      <Block title="Card: pick one">
        <div className={styles.cards}>
          {GOODS.map((item) => (
            <Card
              key={item.id}
              onClick={() => {
                setPick(item.id);
              }}
              selected={pick === item.id}
            >
              <Thumb itemId={item.id} />
              <span className={styles.cardTitle}>{item.title}</span>
              <Price amountMinor={item.cost} size="s" />
            </Card>
          ))}
        </div>
      </Block>
      <Block title="Rows">
        <List label="Wallet">
          <Row
            icon={ShoppingBag}
            title="Corner shop"
            detail="Milk, bread, regret"
            trailing={<Price amountMinor={1800} size="s" />}
            onClick={nothing}
          />
          <Row
            icon={Home}
            title="Rent"
            detail="Due Friday"
            trailing={<Price amountMinor={2400000} tone="short" size="s" />}
            onClick={nothing}
          />
          <Row
            leading={<Portrait characterId="billpayer" size="m" />}
            title="Chores paid"
            detail="Dishes, twice"
            trailing={<Price amountMinor={12000} tone="earned" size="s" />}
          />
          <Row icon={Trash2} title="Bins" detail="Not your week" onClick={nothing} disabled />
        </List>
      </Block>
      <Block title="Price">
        <div className={styles.line}>
          <Price amountMinor={124000} size="l" />
          <Price amountMinor={2400000} compact />
          <Price amountMinor={45000} wasMinor={60000} />
          <Price amountMinor={12000} tone="earned" />
          <Price amountMinor={2400000} tone="short" />
          <Price amountMinor={0} />
        </div>
      </Block>
      <Block title="Progress">
        <Progress label="Rent saved" value={0.62} detail="62%" />
        <Progress label="Streak" value={0.8} detail="4 of 5 days" tone="earned" />
        <Progress label="Hunger" value={0.18} detail="Low" tone="bad" />
        <Progress label="Finding your flat" />
      </Block>
    </>
  );
}

function FeedbackBoard({ ground, sheet }: { ground: Ground; sheet: boolean }): React.JSX.Element {
  const [retrying, setRetrying] = useState(false);
  const [open, setOpen] = useState(sheet);
  const [fit, setFit] = useState<'s' | 'm' | 'l'>('m');
  const [earned, setEarned] = useState(
    new URLSearchParams(window.location.search).get('earned') === 'open',
  );
  return (
    <>
      <Earned
        open={earned}
        kind="reward"
        title="Chore paid"
        detail="Dishes, twice. Somebody noticed."
        amountMinor={12000}
        picture={<Portrait characterId="billpayer" cut="body" size="l" />}
        actionLabel="Pocket it"
        testId="kit-earned"
        onDone={() => {
          setEarned(false);
        }}
      />
      <Block title="Toast">
        <div className={styles.stack}>
          <Toast tone="earned" title="Chore paid" detail="12 coins for the dishes." />
          <Toast
            tone="ok"
            title="Grey hoodie bought"
            action={{ label: 'Wear it', onClick: nothing }}
          />
          <Toast
            tone="bad"
            title="Not saved"
            detail="The flat did not answer."
            onDismiss={nothing}
          />
          <Toast tone="warn" title="Rent is due tomorrow" />
          <Toast tone="info" title="Nosy moved in next door" />
        </div>
      </Block>
      <Block title="Empty: a raccoon and one line">
        <EmptyState
          characterId="freeloader"
          title="Nothing to wear yet"
          detail="Clothes you buy on the avenue hang here."
          action={{ label: 'Go shopping', onClick: nothing }}
        />
      </Block>
      <Block title="Error">
        <ErrorState
          characterId="billpayer"
          title="The flat did not answer"
          detail="Check your signal. Nothing you did is lost."
          retrying={retrying}
          onRetry={() => {
            setRetrying(true);
            window.setTimeout(() => {
              setRetrying(false);
            }, 1600);
          }}
        />
      </Block>
      <Block title="Loading and sheet">
        <LoadingState label="Finding your flat" />
        <div className={styles.line}>
          <Spinner size="s" label="Loading" />
          <Spinner size="m" label="Loading" />
          <Skeleton width="40px" height="40px" round />
          <div className={styles.bones}>
            <Skeleton width="60%" />
            <Skeleton width="90%" />
          </div>
        </div>
        <Button
          testId="open-earned"
          variant="primary"
          onClick={() => {
            setEarned(true);
          }}
        >
          Earn something
        </Button>
        <Button
          testId="open-sheet"
          onClick={() => {
            setOpen(true);
          }}
        >
          Open the sheet
        </Button>
      </Block>
      <Sheet
        open={open}
        ground={ground}
        title="Grey hoodie"
        detail="Tops. Warm, slightly judged."
        testId="kit-sheet"
        onClose={() => {
          setOpen(false);
        }}
        footer={
          <>
            <Button variant="quiet">Try it on</Button>
            <Button variant="primary">Buy</Button>
          </>
        }
      >
        <div className={styles.sheetBody}>
          <div className={styles.line}>
            <Price amountMinor={45000} size="l" />
            <Price amountMinor={45000} wasMinor={60000} size="s" />
          </div>
          <Segmented
            label="Fit"
            value={fit}
            onChange={setFit}
            items={[
              { id: 's', label: 'Snug' },
              { id: 'm', label: 'Regular' },
              { id: 'l', label: 'Baggy' },
            ]}
          />
          <List>
            <Row icon={Shirt} title="Goes with" detail="Everything you own" />
            <Row icon={Home} title="Kept in" detail="Your wardrobe" />
          </List>
        </div>
      </Sheet>
    </>
  );
}

const isView = (value: string | null): value is View =>
  value !== null && (VIEWS as readonly string[]).includes(value);

export function KitGallery(): React.JSX.Element {
  const query = new URLSearchParams(window.location.search);
  const asked = query.get('view');
  const [view, setView] = useState<View>(isView(asked) ? asked : 'buttons');
  const [ground, setGround] = useState<Ground>(query.get('ground') === 'ink' ? 'ink' : 'day');

  return (
    <Surface ground={ground} className={styles.page}>
      <header className={styles.top}>
        <h1 className={styles.name}>ROOMATE kit</h1>
        <Segmented
          label="Ground"
          value={ground}
          onChange={setGround}
          items={[
            { id: 'day', label: 'Daylight' },
            { id: 'ink', label: 'Ink' },
          ]}
        />
      </header>
      <Tabs
        label="Boards"
        value={view}
        onChange={setView}
        items={VIEWS.map((id) => ({ id, label: NAMES[id] }))}
      />
      <main className={styles.board}>
        {view === 'type' ? <TypeBoard /> : null}
        {view === 'buttons' ? <ButtonBoard /> : null}
        {view === 'controls' ? <ControlBoard /> : null}
        {view === 'lists' ? <ListBoard ground={ground} /> : null}
        {view === 'feedback' ? (
          <FeedbackBoard ground={ground} sheet={query.get('sheet') === 'open'} />
        ) : null}
      </main>
    </Surface>
  );
}
