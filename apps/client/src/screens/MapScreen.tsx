import { Bus, House, Lock, Martini, ShoppingBasket, Trees, UtensilsCrossed } from 'lucide-react';
import type { ReactNode } from 'react';
import { DESTINATIONS, t, type DestinationIcon } from '@roomate/content';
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

      <Panel title={t('destinations.beyond.heading')}>
        <p className={styles.note}>{t('destinations.beyond.note')}</p>
      </Panel>
    </Screen>
  );
}
