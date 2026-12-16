/**
 * The world explorer: a list of the city's places beside a big picture of
 * the one chosen, captured in the game. Choosing a place crossfades the
 * picture, which drifts slowly while it is on screen, and shows what you
 * do there, whether it is in the game today, and the way in if it is.
 */

import { useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { ArrowRight, MapPin } from '../../ui/icons/site.ts';
import { WORLD } from '../copy/sections.ts';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink } from '../SiteLink.tsx';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import { StatusBadge } from './StatusBadge.tsx';
import shared from './sections.module.css';
import styles from './world.module.css';

export function WorldExplorer(): React.JSX.Element {
  const [chosen, setChosen] = useState<string>(WORLD.districts[0]?.id ?? '');
  const place = WORLD.districts.find((district) => district.id === chosen) ?? WORLD.districts[0];
  if (place === undefined) return <></>;

  return (
    <section id="s-world" className={shared.section} aria-labelledby="world-title">
      <div className={shared.inner}>
        <SectionHead
          id="world-title"
          number={WORLD.number}
          kicker={WORLD.kicker}
          title={WORLD.title}
          lede={WORLD.lede}
        />
        <Reveal className={styles.explorer}>
          <div className={styles.stage}>
            {WORLD.districts.map((district) => (
              <img
                key={district.id}
                className={cx(styles.picture, district.id === chosen && styles.pictureOn)}
                src={district.image}
                alt={district.id === chosen ? district.alt : ''}
                aria-hidden={district.id === chosen ? undefined : true}
                loading="lazy"
                decoding="async"
              />
            ))}
            <span className={styles.stageShade} aria-hidden="true" />
            <div className={styles.detail} key={place.id} aria-live="polite">
              <StatusBadge status={place.status} />
              <h3 className={styles.name}>{place.name}</h3>
              <p className={styles.line}>{place.line}</p>
              <ul className={styles.things}>
                {place.things.map((thing) => (
                  <li key={thing} className={styles.thing}>
                    {thing}
                  </li>
                ))}
              </ul>
              {place.status === 'available' ? (
                <PlayKey
                  label={WORLD.explore}
                  size="compact"
                  testId={`site-world-play-${place.id}`}
                />
              ) : (
                <p className={styles.buildingNote}>{WORLD.building}</p>
              )}
            </div>
          </div>

          <div className={styles.side}>
            <p className={styles.pickLabel} id="world-pick">
              <MapPin size={14} />
              {WORLD.pick}
            </p>
            <div className={styles.list} role="group" aria-labelledby="world-pick">
              {WORLD.districts.map((district, index) => (
                <button
                  key={district.id}
                  type="button"
                  className={cx(styles.place, district.id === chosen && styles.placeOn)}
                  aria-pressed={district.id === chosen}
                  onClick={() => {
                    setChosen(district.id);
                  }}
                  data-testid={`site-world-${district.id}`}
                >
                  <span className={styles.placeIndex}>{String(index + 1).padStart(2, '0')}</span>
                  <span className={styles.placeName}>{district.name}</span>
                  <span
                    className={cx(styles.placeDot, styles[district.status])}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <SiteLink href="/places" className={shared.ghostKey} testId="site-world-all">
              {WORLD.allPlaces}
              <ArrowRight size={16} />
            </SiteLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
