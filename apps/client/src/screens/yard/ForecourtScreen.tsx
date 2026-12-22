/**
 * The forecourt: browse, look one over, buy it, and see where it went.
 *
 * `docs/VEHICLE-CONTRACT.md`, answered on 8 December: one dealer on Market
 * Row with the categories inside it, everything listed whether or not the
 * player can afford it — the car you want is the reason to go to work — and
 * the price resolved on the simulation's side from the catalogue. The whole
 * intent this screen sends is a vehicle id and the id of the press.
 *
 * It decides nothing. Affordability, ownership, the limit on how many a
 * raccoon may keep and the dealer's hours are all `forecourt()` and
 * `buyVehicle()` in `packages/sim/src/transit/owning.ts`; what arrives here
 * is a state with a sentence already written in the game's voice.
 *
 * The founder's three, which `tests/e2e/forecourt.spec.ts` proves:
 * a player cannot buy what they cannot afford, a double press cannot charge
 * twice, and what is bought is still there after a reload.
 */

import { useState } from 'react';
import { Car } from '../../ui/icons/index.ts';
import { GARAGE, formatCoinsFull, formatNumber, tt, type VehicleKindId } from '@roomate/content';
import {
  emptyInventory,
  forecourt,
  kindOfOwned,
  openWallet,
  type VehicleOffer,
} from '@roomate/sim';
import { playMoment } from '../../audio/index.ts';
import { Badge, Button, Chip, CoinChip, EmptyState, Panel, Screen, Sheet } from '../../ui/index.ts';
import { useGarage } from '../../state/garage.ts';
import { saleValueMinor } from './saleValue.ts';
import { VehicleShot } from './VehicleShot.tsx';
import { useJarClock } from '../../state/jar.ts';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { SubHeader } from '../SubHeader.tsx';
import styles from './yard.module.css';
import { useBalance } from '../../state/onePurse.ts';

type Filter = 'all' | 'bike' | 'car' | 'van';

const FILTERS: readonly { readonly id: Filter; readonly label: string }[] = [
  { id: 'all', label: tt('yard.filter.all') },
  { id: 'bike', label: tt('yard.filter.bike') },
  { id: 'car', label: tt('yard.filter.car') },
  { id: 'van', label: tt('yard.filter.van') },
];

const SIZE_LABEL = {
  small: tt('yard.size.small'),
  medium: tt('yard.size.medium'),
  large: tt('yard.size.large'),
} as const;

/** What the player is doing with the one they are looking at. */
type Step =
  | { readonly at: 'looking' }
  | { readonly at: 'confirming'; readonly requestId: string }
  | { readonly at: 'paying'; readonly requestId: string }
  | { readonly at: 'bought'; readonly paidMinor: number; readonly leftMinor: number }
  | { readonly at: 'failed'; readonly line: string };

export function ForecourtScreen(): React.JSX.Element {
  const back = useRouter((s) => s.back);
  const go = useRouter((s) => s.go);
  const clock = useJarClock();
  const coinsMinor = useBalance();
  const name = useProfile((s) => s.name);
  const garage = useGarage((s) => s.garage);
  const buy = useGarage((s) => s.buy);
  const sellBack = useGarage((s) => s.sell);

  const [filter, setFilter] = useState<Filter>('all');
  /** The owned vehicle being sold, and what the dealer paid once it is. */
  const [selling, setSelling] = useState<string | null>(null);
  const [sold, setSold] = useState<{ readonly id: string; readonly backMinor: number } | null>(
    null,
  );
  const [looking, setLooking] = useState<VehicleKindId | null>(null);
  const [step, setStep] = useState<Step>({ at: 'looking' });

  /*
   * Read fresh every render from the wallet the whole app reads. The screen
   * never compares a price with a balance itself: `forecourt` does it, and
   * hands back a state with the sentence already in it.
   */
  const yard = forecourt(
    { wallet: openWallet(name === '' ? 'player' : name, coinsMinor), inventory: emptyInventory() },
    garage,
  );

  const shown = yard.offers.filter((offer) => filter === 'all' || offer.kind === filter);
  const open = looking === null ? null : (yard.offers.find((o) => o.id === looking) ?? null);

  const close = (): void => {
    setLooking(null);
    setStep({ at: 'looking' });
  };

  /*
   * One id per confirmation, not per press. Pressing "Yes, buy it" twice
   * sends the same id twice, and the second one finds the purchase that
   * already happened and charges nothing.
   */
  const confirm = (): void => {
    setStep({
      at: 'confirming',
      requestId: `buy-${String(clock.day)}-${String(clock.minuteOfDay)}-${looking ?? ''}`,
    });
  };

  const pay = (offer: VehicleOffer, requestId: string): void => {
    setStep({ at: 'paying', requestId });
    const done = buy(offer.id, clock, requestId);
    if (!done.ok) {
      setStep({ at: 'failed', line: done.reason });
      return;
    }
    setStep({ at: 'bought', paidMinor: done.paidMinor, leftMinor: done.leftMinor });
    /* Keys, because a vehicle really changed hands. The receipt below
       states the price and what is left; this states nothing. */
    playMoment('keys-handed');
  };

  return (
    <Screen
      wide
      header={
        <SubHeader
          title={tt('yard.title')}
          onBack={() => {
            back();
          }}
          right={<CoinChip amountMinor={coinsMinor} testId="yard-purse" />}
        />
      }
      testId="forecourt-screen"
    >
      <Panel title={tt('yard.offers.heading')} testId="yard-offers">
        <p className={styles.note}>{tt('yard.note')}</p>
        <div className={styles.filters} role="group">
          {FILTERS.map((item) => (
            <Chip
              key={item.id}
              selected={filter === item.id}
              onClick={() => {
                setFilter(item.id);
              }}
              testId={`yard-filter-${item.id}`}
            >
              {item.label}
            </Chip>
          ))}
        </div>

        <ul className={styles.list}>
          {shown.map((offer) => (
            <li key={offer.id} className={styles.row} data-testid={`offer-${offer.id}`}>
              <div className={styles.head}>
                <VehicleShot id={offer.id} name={offer.name} group={offer.kind} />
                <h3 className={styles.name}>{offer.name}</h3>
                <CoinChip amountMinor={offer.priceMinor} testId={`price-${offer.id}`} />
              </div>
              <p className={styles.line}>{offer.line}</p>
              <div className={styles.foot}>
                <Badge tone="quiet">{SIZE_LABEL[offer.size]}</Badge>
                {offer.state.kind === 'ready' ? null : (
                  <span className={styles.why} data-testid={`why-${offer.id}`}>
                    {offer.state.line}
                  </span>
                )}
              </div>
              <Button
                block
                size="m"
                variant="secondary"
                onClick={() => {
                  setLooking(offer.id);
                  setStep({ at: 'looking' });
                }}
                testId={`look-${offer.id}`}
              >
                {tt('yard.look')}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={tt('yard.owned.heading')} testId="yard-owned">
        {sold === null ? null : (
          <div className={styles.soldNote} data-testid="yard-sold">
            <h4 className={styles.heading}>{tt('yard.sold.heading')}</h4>
            <p className={styles.line}>
              {tt('yard.sold.line', { back: formatCoinsFull(sold.backMinor) })}
            </p>
          </div>
        )}
        {garage.vehicles.length === 0 ? (
          <EmptyState
            icon={<Car size={40} strokeWidth={2.2} aria-hidden />}
            title={tt('yard.owned.none')}
            line={tt('yard.owned.noneline')}
          />
        ) : (
          <ul className={styles.list}>
            {garage.vehicles.map((vehicle) => (
              <li key={vehicle.id} className={styles.row} data-testid={`owned-${vehicle.kindId}`}>
                <div className={styles.head}>
                  <span className={styles.swatch} style={{ background: vehicle.colour }} />
                  <h3 className={styles.name}>{kindOfOwned(vehicle).label}</h3>
                </div>
                <p className={styles.line}>
                  {tt('yard.owned.line', { day: String(vehicle.boughtOnDay) })}
                </p>
                {sold?.id === vehicle.id ? null : selling === vehicle.id ? (
                  <div data-testid={`sell-confirm-${vehicle.kindId}`}>
                    <p className={styles.line}>
                      {tt('yard.sell.line', {
                        back: formatCoinsFull(saleValueMinor(vehicle.paidMinor)),
                        paid: formatCoinsFull(vehicle.paidMinor),
                      })}
                    </p>
                    <Button
                      block
                      size="m"
                      onClick={() => {
                        const done = sellBack(vehicle.id, clock);
                        setSelling(null);
                        if (done.ok) {
                          setSold({ id: vehicle.id, backMinor: done.paidMinor });
                          playMoment('keys-handed');
                        }
                      }}
                      feedback="confirm"
                      testId={`sell-yes-${vehicle.kindId}`}
                    >
                      {tt('yard.sell.yes')}
                    </Button>
                    <Button
                      block
                      size="m"
                      variant="ghost"
                      onClick={() => {
                        setSelling(null);
                      }}
                      feedback="cancel"
                      testId={`sell-no-${vehicle.kindId}`}
                    >
                      {tt('yard.sell.no')}
                    </Button>
                  </div>
                ) : (
                  <Button
                    block
                    size="m"
                    variant="secondary"
                    onClick={() => {
                      setSelling(vehicle.id);
                    }}
                    testId={`sell-${vehicle.kindId}`}
                  >
                    {tt('yard.sell')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Sheet open={open !== null} title={open?.name ?? ''} onClose={close} testId="yard-sheet">
        {open === null ? null : (
          <div className={styles.look}>
            <VehicleShot id={open.id} name={open.name} group={open.kind} size="look" />
            <p className={styles.line}>{open.line}</p>
            <dl className={styles.facts} data-testid="yard-facts">
              {/* The price belongs with the facts and not only on the
                  confirmation: a player deciding whether to look further
                  should not have to start buying to find out. */}
              <div className={styles.fact}>
                <dt className={styles.factLabel}>{tt('yard.price')}</dt>
                <dd className={styles.factValue} data-testid="yard-price">
                  {formatCoinsFull(open.priceMinor)}
                </dd>
              </div>
              {open.facts.map((fact) => (
                <div key={fact.label} className={styles.fact}>
                  <dt className={styles.factLabel}>{fact.label}</dt>
                  <dd className={styles.factValue}>{fact.value}</dd>
                </div>
              ))}
            </dl>

            {/*
              What taking it would mean, which a tablet has the room to say
              and a phone does not. The sheet is the right third of a
              1180x820 frame and a third of it was empty purple under the
              button; everything here is a fact the dealer already holds —
              where it would stand, what it would fetch back, how much room
              is left on the kerb and what would be left in the Jar.
            */}
            {step.at === 'looking' || step.at === 'confirming' || step.at === 'paying' ? (
              <div className={styles.keep} data-testid="yard-keep">
                <h4 className={styles.heading}>{tt('yard.keep.heading')}</h4>
                <p className={styles.line}>{tt('yard.keep.kerb')}</p>
                <p className={styles.line}>
                  {tt('yard.keep.back', {
                    back: formatCoinsFull(saleValueMinor(open.priceMinor)),
                  })}
                </p>
                <p className={styles.line}>
                  {tt(
                    garage.vehicles.length + 1 >= GARAGE.keptLimit
                      ? 'yard.keep.full'
                      : 'yard.keep.room',
                    {
                      kept: formatNumber(garage.vehicles.length),
                      limit: formatNumber(GARAGE.keptLimit),
                    },
                  )}
                </p>
                {coinsMinor < open.priceMinor ? null : (
                  <p className={styles.line}>
                    {tt('yard.keep.left', {
                      left: formatCoinsFull(coinsMinor - open.priceMinor),
                    })}
                  </p>
                )}
              </div>
            ) : null}

            <div className={styles.act}>
              {step.at === 'bought' ? (
                <div data-testid="yard-receipt">
                  <h4 className={styles.heading}>{tt('yard.bought.heading')}</h4>
                  <p className={styles.line}>
                    {tt('yard.bought.line', { price: formatCoinsFull(step.paidMinor) })}
                  </p>
                  <p className={styles.line}>
                    {tt('yard.bought.left', { left: formatCoinsFull(step.leftMinor) })}
                  </p>
                  <Button block size="l" onClick={close} testId="yard-done">
                    {tt('yard.bought.done')}
                  </Button>
                </div>
              ) : step.at === 'failed' ? (
                <div data-testid="yard-failed">
                  <p className={styles.why}>{step.line}</p>
                  <Button
                    block
                    size="l"
                    onClick={() => {
                      setStep({ at: 'looking' });
                    }}
                    testId="yard-retry"
                  >
                    {tt('yard.retry')}
                  </Button>
                </div>
              ) : step.at === 'confirming' || step.at === 'paying' ? (
                <div data-testid="yard-confirm">
                  <h4 className={styles.heading}>{tt('yard.confirm.heading')}</h4>
                  <p className={styles.line}>
                    {tt('yard.confirm.line', {
                      price: formatCoinsFull(open.priceMinor),
                      left: formatCoinsFull(Math.max(0, coinsMinor - open.priceMinor)),
                    })}
                  </p>
                  <Button
                    block
                    size="l"
                    loading={step.at === 'paying'}
                    loadingLabel={tt('yard.buying')}
                    onClick={() => {
                      pay(open, step.requestId);
                    }}
                    feedback="confirm"
                    testId="yard-confirm-yes"
                  >
                    {tt('yard.confirm.yes')}
                  </Button>
                  <Button
                    block
                    size="m"
                    variant="ghost"
                    onClick={() => {
                      setStep({ at: 'looking' });
                    }}
                    feedback="cancel"
                    testId="yard-confirm-no"
                  >
                    {tt('yard.confirm.no')}
                  </Button>
                </div>
              ) : open.state.kind === 'ready' ? (
                <Button block size="l" onClick={confirm} testId="yard-buy">
                  {tt('yard.buy')}
                </Button>
              ) : (
                <div data-testid="yard-cannot">
                  <p className={styles.why}>{open.state.line}</p>
                  {open.state.kind === 'short' ? (
                    <Button
                      block
                      size="m"
                      variant="secondary"
                      onClick={() => {
                        go('work');
                      }}
                      testId="yard-earn"
                    >
                      {tt('yard.earn')}
                    </Button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        )}
      </Sheet>
    </Screen>
  );
}
