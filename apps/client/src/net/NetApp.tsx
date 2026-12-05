/**
 * The network layer's own entry: the join gate, then the flat.
 *
 * Served at `/net.html` so the multiplayer can be played and tested while the
 * main shell is still being built. Agent A1's title screen replaces the gate
 * and renders `<NetGame>` directly.
 */

import { useState } from 'react';
import { roomCodeFromLocation } from './config.ts';
import { JoinGate, type JoinDetails } from './JoinGate.tsx';
import { NetGame } from './NetGame.tsx';

export function NetApp(): React.JSX.Element {
  const [details, setDetails] = useState<JoinDetails | null>(null);
  const [initialCode] = useState(() => roomCodeFromLocation());

  if (!details) return <JoinGate initialCode={initialCode} onJoin={setDetails} />;
  return <NetGame name={details.name} characterId={details.characterId} code={details.code} />;
}
