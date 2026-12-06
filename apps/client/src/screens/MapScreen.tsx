import { Bus, House, Lock, Martini, ShoppingBasket, Trees, UtensilsCrossed } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  DESTINATIONS,
  INTERACTIONS,
  NEED_DISPLAY,
  t,
  type DestinationIcon,
  type InteractionDef,
  type NeedKey,
} from '@roomate/content';
import { Button, Panel, Screen, TabBar, cx, vars } from '../ui/index.ts';
import { SHELL_TABS } from './navigation.tsx';
import { isRoute, useRouter } from '../state/router.ts';
import { useToasts } from '../state/toasts.ts';
import { SubHeader } from './SubHeader.tsx';
import styles from './MapScreen.module.css';

const ICON: Record<DestinationIcon, ReactNode> = {
  home: <House size={24} strokeWidth={2.5} />,
  grocery: <ShoppingBasket size={24} strokeWidth={2.5} />,
  restaurant: <UtensilsCrossed size={24} strokeWidth={2.5} />,
  park: <Trees size={24} strokeWidth={2.5} />,
  transport: <Bus size={24} strokeWidth={2.5} />,
  nightlife: <Martini size={24} strokeWidth={2.5} />,
};

/** The need an action helps most, or null when it only cleans or costs. */
function bestNeed(interaction: InteractionDef): NeedKey | null {
  let best: NeedKey | null = null;
  let most = 0;
  for (const [key, delta] of Object.entries(interaction.needDeltas)) {
    if (delta !== undefined && delta > most) {
      most = delta;
      best = key as NeedKey;
    }
  }
  return best;
}

/**
 * What the flat holds, worth showing before a player walks in: four chores,
 * because those are what rent is paid with, and four things that are not
 * work. Read off the interaction table, so nothing here can go out of date.
 */
const IN_FLAT: readonly InteractionDef[] = [
  ...INTERACTIONS.filter((i) => i.chore === true).slice(0, 4),
  ...INTERACTIONS.filter((i) => i.chore !== true).slice(0, 4),
];

/** Where you can go. One open place today, written lines for the rest. */
export function MapScreen(): React.JSX.Element {
  const go = useRouter((s) => s.go);
  const back = useRouter((s) => s.back);
  const pushToast = useToasts((s) => s.push);

  return (
    <Screen
      testId="map-screen"
      header={
        <SubHeader
          title={t('destinations.title')}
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
      <Panel title={t('destinations.heading')}>
        <ul className={styles.list}>
          {DESTINATIONS.map((destination, index) => {
            const open = destination.state === 'open';
            return (
              <li
                key={destination.id}
                className={cx(styles.card, open && styles.open)}
                style={vars({ '--i': String(index) })}
                data-testid={`destination-${destination.id}`}
              >
                <span className={styles.crest} aria-hidden="true">
                  {open ? ICON[destination.icon] : <Lock size={21} strokeWidth={2.6} />}
                </span>
                <span className={styles.name}>{destination.name}</span>
                <span className={styles.action}>
                  <Button
                    size="s"
                    variant={open ? 'primary' : 'secondary'}
                    disabled={!open}
                    onClick={() => {
                      if (open) {
                        go('play');
                      } else {
                        pushToast(t('destinations.locked.toast'), 'info');
                      }
                    }}
                    testId={`visit-${destination.id}`}
                  >
                    {destination.action}
                  </Button>
                </span>
                <span className={styles.line}>{destination.line}</span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title={t('destinations.inflat.heading')}>
        <p className={styles.note}>{t('destinations.inflat.note')}</p>
        <ul className={styles.doing}>
          {IN_FLAT.map((interaction) => {
            const need = bestNeed(interaction);
            return (
              <li
                key={interaction.id}
                className={styles.doingRow}
                data-testid={`in-flat-${interaction.id}`}
              >
                <span className={styles.doingName}>{interaction.tag}</span>
                <span className={styles.doingMeta}>
                  {interaction.chore === true ? (
                    <span className={styles.chore}>{t('destinations.inflat.chore')}</span>
                  ) : null}
                  {need === null ? null : (
                    <span
                      className={styles.need}
                      style={vars({ '--need-tone': `var(${NEED_DISPLAY[need].token})` })}
                    >
                      {NEED_DISPLAY[need].label}
                    </span>
                  )}
                  <span className={styles.minutes}>
                    {interaction.durationMinutes} {t('destinations.inflat.minutes')}
                  </span>
                </span>
                <span className={styles.doingLine}>{interaction.label}</span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title={t('destinations.beyond.heading')}>
        <p className={styles.note}>{t('destinations.beyond.note')}</p>
      </Panel>
    </Screen>
  );
}
