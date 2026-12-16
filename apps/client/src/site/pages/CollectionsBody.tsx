/**
 * The collections: raccoons, wardrobe, places, vehicles and media, each one
 * read from the game's content and marked with its real status.
 */

import { useState } from 'react';
import { Play } from '../../ui/icons/site.ts';
import {
  districts,
  garage,
  makers,
  raccoons,
  roadKinds,
  venues,
  wearables,
  type PlaceCard,
} from '../collections/collect.ts';
import { COLLECTION_IDS, COLLECTIONS_TEXT as T } from '../copy/collections.ts';
import { GAMEPLAY, WORLD } from '../copy/sections.ts';
import { StatusBadge } from '../sections/StatusBadge.tsx';
import styles from './collections.module.css';
import page from './docPage.module.css';

const CLIPS = '/media/clips';

function Head({
  id,
  index,
}: {
  readonly id: (typeof COLLECTION_IDS)[number];
  readonly index: number;
}) {
  return (
    <>
      <h2 className={page.sectionTitle}>
        <span className={page.sectionIndex}>{String(index + 1).padStart(2, '0')}</span>
        {T.sections[id].title}
      </h2>
      <p className={styles.lede}>{T.sections[id].lede}</p>
    </>
  );
}

function Places({
  title,
  items,
}: {
  readonly title: string;
  readonly items: readonly PlaceCard[];
}) {
  return (
    <>
      <h3 className={styles.group}>{title}</h3>
      <ul className={styles.places}>
        {items.map((place) => (
          <li key={place.id} className={styles.place}>
            <div className={styles.placeTop}>
              <strong>{place.name}</strong>
              <StatusBadge status={place.status} />
            </div>
            <p>{place.line}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Clip({
  id,
  title,
  line,
}: {
  readonly id: string;
  readonly title: string;
  readonly line: string;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className={styles.media}>
      {playing ? (
        <video
          className={styles.mediaFrame}
          src={`${CLIPS}/${id}.mp4`}
          poster={`${CLIPS}/${id}.webp`}
          controls
          autoPlay
          muted
          playsInline
        />
      ) : (
        <button
          type="button"
          className={styles.mediaPlay}
          onClick={() => {
            setPlaying(true);
          }}
          aria-label={`${T.playClip}: ${title}`}
        >
          <img className={styles.mediaFrame} src={`${CLIPS}/${id}.webp`} alt="" loading="lazy" />
          <span className={styles.playDot} aria-hidden="true">
            <Play size={20} />
          </span>
        </button>
      )}
      <figcaption>
        <strong>{title}</strong>
        <span>{line}</span>
      </figcaption>
    </figure>
  );
}

export function CollectionsBody(): React.JSX.Element {
  const [characters, outfits, places, vehicles, media] = COLLECTION_IDS;
  return (
    <>
      <section id="characters" className={page.section} tabIndex={-1}>
        <Head id={characters ?? 'characters'} index={0} />
        <ul className={styles.raccoons}>
          {raccoons().map((r) => (
            <li key={r.id} className={styles.raccoon}>
              <img src={r.head} alt="" loading="lazy" width={96} height={96} />
              <strong>{r.name}</strong>
              <span className={styles.tagline}>{r.tagline}</span>
              <span className={styles.tag}>{r.playable ? T.playable : T.resident}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="outfits" className={page.section} tabIndex={-1}>
        <Head id={outfits ?? 'outfits'} index={1} />
        {wearables().map((group) => (
          <div key={group.slot}>
            <h3 className={styles.group}>{T.slots[group.slot]}</h3>
            <ul className={styles.chips}>
              {group.items.map((item) => (
                <li key={item.id} className={styles.chip} title={item.line}>
                  <span
                    className={styles.swatch}
                    style={{ background: item.colour, borderColor: item.trim }}
                    aria-hidden="true"
                  />
                  {item.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section id="places" className={page.section} tabIndex={-1}>
        <Head id={places ?? 'places'} index={2} />
        <Places title={T.venues} items={venues()} />
        <Places title={T.districts} items={districts()} />
      </section>

      <section id="vehicles" className={page.section} tabIndex={-1}>
        <Head id={vehicles ?? 'vehicles'} index={3} />
        <h3 className={styles.group}>
          {T.onTheRoad} <StatusBadge status="available" />
        </h3>
        <dl className={styles.kinds}>
          {roadKinds().map((group) => (
            <div key={group.cls}>
              <dt>
                {T.classes[group.cls]}
                {group.cls === 'service' ? <em> · {T.notForSale}</em> : null}
              </dt>
              <dd>{group.kinds.join(', ')}</dd>
            </div>
          ))}
        </dl>
        <h3 className={styles.group}>
          {T.garage} <StatusBadge status="building" />
        </h3>
        <ul className={styles.garage}>
          {garage().map((model) => (
            <li key={model.id} className={styles.model}>
              <span className={styles.maker}>{model.maker}</span>
              <strong>{model.name}</strong>
              <ul className={styles.paints} aria-label={T.paints}>
                {model.paints.map((paint) => (
                  <li key={paint.id} title={paint.name}>
                    <span style={{ background: paint.colour }} aria-hidden="true" />
                    <span className={styles.hidden}>{paint.name}</span>
                  </li>
                ))}
              </ul>
              <dl className={styles.specs}>
                {model.specs.map((spec) => (
                  <div key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
        <h3 className={styles.group}>{T.makers}</h3>
        <ul className={styles.makers}>
          {makers().map((maker) => (
            <li key={maker.id}>
              <strong>{maker.name}</strong>
              <span>{maker.tagline}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="media" className={page.section} tabIndex={-1}>
        <Head id={media ?? 'media'} index={4} />
        <h3 className={styles.group}>{T.clips}</h3>
        <div className={styles.gallery}>
          {GAMEPLAY.clips.map((clip) => (
            <Clip key={clip.id} id={clip.id} title={clip.title} line={clip.line} />
          ))}
        </div>
        <h3 className={styles.group}>{T.stills}</h3>
        <div className={styles.gallery}>
          {WORLD.districts.map((place) => (
            <figure key={place.id} className={styles.media}>
              <img
                className={styles.mediaFrame}
                src={place.image}
                alt={place.name}
                loading="lazy"
              />
              <figcaption>
                <strong>{place.name}</strong>
                <StatusBadge status={place.status} />
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
