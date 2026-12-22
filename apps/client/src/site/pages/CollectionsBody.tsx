/**
 * The collections: raccoons, wardrobe, places, vehicles and media, each one
 * read from the game's content and marked with its real status.
 */

import { useState } from 'react';
import { CAST_CUT } from '../media/landingPictures.ts';
import { Still } from '../media/Still.tsx';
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
import { type COLLECTION_IDS, COLLECTIONS_TEXT as T } from '../copy/collections.ts';
import { GAMEPLAY, WORLD } from '../copy/sections.ts';
import { StatusBadge } from '../sections/StatusBadge.tsx';
import styles from './collections.module.css';
import page from './docPage.module.css';

const REEL = '/media/reel';

function Head({ id }: { readonly id: (typeof COLLECTION_IDS)[number] }) {
  return (
    <>
      <h2>{T.sections[id].title}</h2>
      <p>{T.sections[id].lede}</p>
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
            <strong>{place.name}</strong>
            <StatusBadge status={place.status} />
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
          src={`${REEL}/${id}.mp4`}
          poster={`${REEL}/${id}.webp`}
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
          <img className={styles.mediaFrame} src={`${REEL}/${id}.webp`} alt="" loading="lazy" />
          <span className={styles.playDot} aria-hidden="true">
            <Play size={24} />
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
  return (
    <>
      <section id="characters" className={page.section} tabIndex={-1}>
        <Head id="characters" />
        <ul className={styles.raccoons}>
          {raccoons().map((r) => (
            <li key={r.id} className={styles.raccoon}>
              <img
                src={CAST_CUT(r.id)}
                alt=""
                width={768}
                height={1114}
                loading="lazy"
                decoding="async"
                className={styles.cut}
              />
              <strong>{r.name}</strong>
              <span>{r.tagline}</span>
              <em>{r.playable ? T.playable : T.resident}</em>
            </li>
          ))}
        </ul>
      </section>

      <section id="outfits" className={page.section} tabIndex={-1}>
        <Head id="outfits" />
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
        <Head id="places" />
        <Places title={T.venues} items={venues()} />
        <Places title={T.districts} items={districts()} />
      </section>

      <section id="vehicles" className={page.section} tabIndex={-1}>
        <Head id="vehicles" />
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
        <Head id="media" />
        <h3 className={styles.group}>{T.clips}</h3>
        <div className={styles.gallery}>
          {GAMEPLAY.clips.map((clip) => (
            <Clip key={clip.id} id={clip.id} title={clip.title} line={clip.line} />
          ))}
        </div>
        <h3 className={styles.group}>{T.stills}</h3>
        <div className={styles.gallery}>
          {WORLD.places.map((place) => (
            <figure key={place.id} className={styles.media}>
              <Still
                id={place.picture}
                alt={place.alt}
                sizes="(max-width: 700px) 90vw, 440px"
                className={styles.mediaFrame}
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
