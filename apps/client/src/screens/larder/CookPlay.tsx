/**
 * A recipe, played: the cooking game over the cupboards, and the quiet
 * sheet it used to be when the game cannot load or draw. Either way dinner
 * is made, by the same call (`serveUp`), whatever the plate looks like.
 */

import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FLAT_3B, appliance, type ApplianceId, type RecipeDef } from '@roomate/content';
import type { CookedPlate } from '@roomate/sim';
import { serveUp } from '../../games/cooking/serveUp.ts';
import { loadChunk } from '../../platform/loadChunk.ts';
import { useKitchen } from '../../state/kitchen.ts';
import { useProfile } from '../../state/profile.ts';
import { useToasts } from '../../state/toasts.ts';
import { ErrorBoundary } from '../../ui/ErrorBoundary.tsx';
import { CookSheet } from './CookSheet.tsx';

/** The game and three.js with it: fetched when somebody cooks, never with the menus. */
const CookingGame = lazy(async () => {
  const module = await loadChunk(() => import('../../games/cooking/index.ts'));
  return { default: module.CookingGame };
});

/** How high this home's worktop is: its own counter's height, never a number written here. */
function worktopHere(): number {
  if (import.meta.env.DEV) {
    const asked = Number(new URLSearchParams(window.location.search).get('worktop'));
    if (asked > 0.3 && asked < 1.2) return asked;
  }
  const counter = FLAT_3B.objects.find((one) => one.kind === 'counter');
  return counter?.height ?? 0;
}

export interface CookPlayProps {
  readonly recipe: RecipeDef;
  readonly at: ApplianceId;
  readonly day: number;
  readonly onClose: () => void;
}

export function CookPlay({ recipe, at, day, onClose }: CookPlayProps): React.JSX.Element {
  const [quiet, setQuiet] = useState(false);
  const characterId = useProfile((s) => s.characterId);
  const toast = useToasts((s) => s.push);

  /* The flat behind knows the pot is on: he cooks at the hob there too, and it need not draw. */
  const setCooking = useKitchen((s) => s.setCooking);
  useEffect(() => {
    setCooking(true);
    return () => {
      setCooking(false);
    };
  }, [setCooking]);

  const onDinner = useCallback(
    (plate: CookedPlate | null): string | null => {
      const { dinner, opinion } = serveUp(recipe.id, at, day, plate);
      if (dinner.ok) toast(dinner.line, 'success');
      else toast(dinner.reason, 'warning');
      return opinion;
    },
    [recipe.id, at, day, toast],
  );

  if (quiet) return <CookSheet recipe={recipe} at={at} day={day} onClose={onClose} />;
  return createPortal(
    <ErrorBoundary fallback={<Quietly quiet={setQuiet} />}>
      <Suspense fallback={null}>
        <CookingGame
          recipe={recipe}
          heated={appliance(recipe.appliance).heats && appliance(at).heats}
          worktopM={worktopHere()}
          characterId={characterId}
          runId={`cook:${recipe.id}:${String(day)}`}
          onDinner={onDinner}
          onClose={onClose}
          onBroken={() => {
            setQuiet(true);
          }}
        />
      </Suspense>
    </ErrorBoundary>,
    document.body,
  );
}

/** Rendered only when the game would not load: hands the recipe to the sheet. */
function Quietly({ quiet }: { readonly quiet: (quiet: boolean) => void }): null {
  useEffect(() => {
    quiet(true);
  }, [quiet]);
  return null;
}
