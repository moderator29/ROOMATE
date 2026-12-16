/**
 * Everything on the landing under the hero, as one lazy chunk: it is asked
 * for once the hero has painted, so the first screen never waits for it.
 */

import { useEffect } from 'react';
import { Characters } from './Characters.tsx';
import { Coming } from './Coming.tsx';
import { EarlyAccess } from './EarlyAccess.tsx';
import { Community } from './Community.tsx';
import { FaqBlock } from './FaqBlock.tsx';
import { Final } from './Final.tsx';
import { Gameplay } from './Gameplay.tsx';
import { News } from './News.tsx';
import { Pillars } from './Pillars.tsx';
import { Season } from './Season.tsx';
import { TheGame } from './TheGame.tsx';
import { Ticker } from './Ticker.tsx';
import { WorldExplorer } from './WorldExplorer.tsx';

export function Below(): React.JSX.Element {
  /* A link straight to a section (`/#s-world`) lands on it once it exists. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith('s-')) document.getElementById(id)?.scrollIntoView();
  }, []);
  return (
    <>
      <Ticker />
      <Season />
      <TheGame />
      <WorldExplorer />
      <Characters />
      <Gameplay />
      <Pillars />
      <Coming />
      <News />
      <FaqBlock />
      <Community />
      <EarlyAccess />
      <Final />
    </>
  );
}
