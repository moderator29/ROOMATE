/**
 * The story pill and the mission card it opens, as one piece for a HUD to
 * place. The flat's HUD and the street's both carry it, in the same slot.
 */

import { useState } from 'react';
import { StoryWay } from './StoryWay.tsx';
import { StoryCard } from './StoryCard.tsx';
import { StorySheet } from './StorySheet.tsx';

export function StoryPill(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      <StoryCard
        onOpen={() => {
          setOpen(true);
        }}
      />
      {open ? null : <StoryWay />}
      <StorySheet
        open={open}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
