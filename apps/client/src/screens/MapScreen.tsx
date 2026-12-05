import { useState } from 'react';
import { Bus, House, Lock, Martini, ShoppingBasket, Trees, UtensilsCrossed } from 'lucide-react';
import type { ReactNode } from 'react';
import { Chip, Panel, Screen, Sheet, TabBar, cx, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './MapScreen.module.css';

interface Place {
  readonly id: string;
  readonly name: string;
  readonly icon: ReactNode;
  /** Percentage position on the map art. */
  readonly x: number;
  readonly y: number;
  readonly locked: boolean;
  /** What the player gets when it opens. One written line, never filler. */
  readonly line: string;
}

const PLACES: readonly Place[] = [
  {
    id: 'flat',
    name: 'Flat 3B',
    icon: <House size={19} strokeWidth={2.6} />,
    x: 50,
    y: 58,
    locked: false,
    line: 'Home. Four raccoons, one kitchen, rent on Friday.',
  },
  {
    id: 'grocery',
    name: 'Grocery',
    icon: <ShoppingBasket size={19} strokeWidth={2.6} />,
    x: 20,
    y: 32,
    locked: true,
    line: 'Opens after the flat. Food you buy instead of food you steal.',
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    icon: <UtensilsCrossed size={19} strokeWidth={2.6} />,
    x: 76,
    y: 30,
    locked: true,
    line: 'Opens after the flat. Eat out, or work the kitchen for rent money.',
  },
  {
    id: 'park',
    name: 'Park',
    icon: <Trees size={19} strokeWidth={2.6} />,
    x: 28,
    y: 80,
    locked: true,
    line: 'Opens after the flat. Somewhere to argue that is not the hallway.',
  },
  {
    id: 'transport',
    name: 'Transport',
    icon: <Bus size={19} strokeWidth={2.6} />,
    x: 82,
    y: 72,
    locked: true,
    line: 'Opens after the flat. The way out to the rest of the neighbourhood.',
  },
  {
    id: 'nightlife',
    name: 'Nightlife',
    icon: <Martini size={19} strokeWidth={2.6} />,
    x: 58,
    y: 16,
    locked: true,
    line: 'Opens after the flat. Late nights, worse mornings, better stories.',
  },
];

export function MapScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = PLACES.find((p) => p.id === openId) ?? null;

  return (
    <Screen
      testId="map-screen"
      header={
        <SubHeader
          title="Neighbourhood"
          onBack={() => {
            back('home');
          }}
        />
      }
      footer={
        <TabBar
          items={SHELL_TABS}
          activeId="home"
          onSelect={(id) => {
            if (isRoute(id)) go(id);
          }}
        />
      }
    >
      <div className={styles.map} data-testid="map-art">
        <svg
          className={styles.art}
          viewBox="0 0 100 125"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect width="100" height="125" fill="#1c1744" />
          <path d="M0 62h100v9H0z" fill="#2a2058" />
          <path d="M46 0h8v125h-8z" fill="#2a2058" />
          <g fill="#241d4e">
            <rect x="6" y="14" width="30" height="36" rx="2" />
            <rect x="62" y="10" width="30" height="40" rx="2" />
            <rect x="8" y="82" width="28" height="32" rx="2" />
            <rect x="64" y="80" width="28" height="34" rx="2" />
          </g>
          <g fill="#2f9e6a" opacity="0.5">
            <circle cx="22" cy="96" r="9" />
            <circle cx="30" cy="102" r="6" />
          </g>
          <g stroke="#f5b427" strokeWidth="0.6" opacity="0.4">
            <path d="M0 66.5h100" strokeDasharray="4 5" />
            <path d="M50 0v125" strokeDasharray="4 5" />
          </g>
        </svg>

        {PLACES.map((place, index) => (
          <button
            key={place.id}
            type="button"
            className={cx(styles.pin, !place.locked && styles.home)}
            style={vars({ '--i': String(index) }, { left: `${place.x}%`, top: `${place.y}%` })}
            onClick={() => {
              setOpenId(place.id);
            }}
            data-testid={`pin-${place.id}`}
          >
            <span className={styles.head} aria-hidden="true">
              {place.locked ? <Lock size={17} strokeWidth={2.6} /> : place.icon}
            </span>
            <span className={styles.pinLabel}>{place.name}</span>
          </button>
        ))}
      </div>

      <Panel title="Places">
        <div className={styles.legend}>
          {PLACES.map((place) => (
            <Chip
              key={place.id}
              icon={place.locked ? <Lock size={14} strokeWidth={2.6} /> : place.icon}
              onClick={() => {
                setOpenId(place.id);
              }}
              testId={`place-${place.id}`}
            >
              {place.name}
            </Chip>
          ))}
        </div>
      </Panel>

      <Sheet
        open={open !== null}
        title={open?.name ?? 'Place'}
        onClose={() => {
          setOpenId(null);
        }}
      >
        <div className={styles.sheetBody}>
          <p className={styles.sheetLine}>{open?.line}</p>
        </div>
      </Sheet>
    </Screen>
  );
}
