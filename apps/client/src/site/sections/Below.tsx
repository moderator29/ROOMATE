/**
 * Everything on the landing under the hero, as one lazy chunk: it is asked
 * for once the hero has painted, so the first screen never waits for it.
 */

import { useEffect } from 'react';
import { Characters } from './Characters.tsx';
import { Coming } from './Coming.tsx';
import { EarlyAccess } from './EarlyAccess.tsx';
import { FaqBlock } from './FaqBlock.tsx';
import { Final } from './Final.tsx';
import { Flat } from './Flat.tsx';
import { Gameplay } from './Gameplay.tsx';
import { News } from './News.tsx';
import { Together } from './Together.tsx';
import { Tomorrow } from './Tomorrow.tsx';
import { WorldExplorer } from './WorldExplorer.tsx';

export function Below(): React.JSX.Element {
  /* A link straight to a section (`/#s-world`) lands on it once it exists. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith('s-')) document.getElementById(id)?.scrollIntoView();
  }, []);
  return (
    <>
      <Flat />
      <Characters />
      <WorldExplorer />
      <Gameplay />
      <Together />
      <Coming />
      <Tomorrow />
      <News />
      <EarlyAccess />
      <FaqBlock />
      <Final />
    </>
  );
}
