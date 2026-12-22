/**
 * Is the room still covered? The HUD lowers a curtain over the flat until
 * the scene and the cast are drawn (`hud/Curtain.tsx`); while it is there
 * the player sees nothing the camera does.
 *
 * Temporary: the curtain is the HUD lane's and is to publish a flag of its
 * own; until it does, the page is asked for the curtain's element.
 *
 * Asked by the camera only until its first look has begun, so the page is
 * searched for a handful of frames on arrival and never again.
 */

export function roomVeiled(host: Pick<Document, 'querySelector'> = document): boolean {
  return host.querySelector('[data-testid="flat-curtain"]') !== null;
}
