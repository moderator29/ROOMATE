/**
 * Everything on the landing under the hero, as one lazy chunk: it is asked
 * for once the hero has painted, so the first screen never waits for it.
 * Its sections go in one at a time, in page order, so the hero's opening
 * never stops for a dozen of them at once.
 */

import { useEffect, useState } from 'react';
import { Coming } from './Coming.tsx';
import { Day } from './Day.tsx';
import { EarlyAccess } from './EarlyAccess.tsx';
import { FaqBlock } from './FaqBlock.tsx';
import { Final } from './Final.tsx';
import { Flat } from './Flat.tsx';
import { Gameplay } from './Gameplay.tsx';
import { LandlordFile } from './LandlordFile.tsx';
import { News } from './News.tsx';
import { Night } from './Night.tsx';
import { Race } from './Race.tsx';
import { Together } from './Together.tsx';
import { Tomorrow } from './Tomorrow.tsx';
import { WorldExplorer } from './WorldExplorer.tsx';

const SECTIONS = [
  Flat,
  LandlordFile,
  Day,
  Race,
  WorldExplorer,
  Gameplay,
  Together,
  Night,
  Coming,
  Tomorrow,
  News,
  EarlyAccess,
  FaqBlock,
  Final,
] as const;

/** Time between two of them: a few frames of the hero. */
const APART_MS = 40;

/** Somebody who came for a section needs the whole page under them at once. */
function fromTheTop(): boolean {
  const [opened] = performance.getEntriesByType('navigation');
  const first = opened === undefined ? null : new URL(opened.name);
  return first?.pathname === '/' && first.hash === '' && window.scrollY === 0;
}

export function Below(): React.JSX.Element {
  const [ready, setReady] = useState(() => (fromTheTop() ? 1 : SECTIONS.length));
  useEffect(() => {
    if (ready === SECTIONS.length) return;
    let next = 0;
    /* After the last one has been laid out in a frame of its own, or a slow
       phone would lay several out in one go the moment one is measured. */
    const frame = window.requestAnimationFrame(() => {
      next = window.setTimeout(() => {
        setReady(ready + 1);
      }, APART_MS);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(next);
    };
  }, [ready]);

  /* A link straight to a section (`/#s-world`) lands on it once it exists. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith('s-')) document.getElementById(id)?.scrollIntoView();
  }, []);
  return (
    <>
      {SECTIONS.slice(0, ready).map((Section, index) => (
        <Section key={index} />
      ))}
    </>
  );
}
