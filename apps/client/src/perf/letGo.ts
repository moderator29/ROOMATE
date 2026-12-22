/**
 * Lets a finished canvas be forgotten.
 *
 * The flat and the street are two canvases, so every door between them ends
 * one renderer and starts another. The first time a renderer draws a
 * material, a texture or a shape it leaves a `dispose` listener on it, and
 * nothing takes those listeners off again when the renderer goes. Most of
 * ours are made once for the whole page, so each one kept every renderer
 * that had ever drawn it, with its lost graphics context and all its lists:
 * two more for every trip outside.
 *
 * So what has been listened to is noted here, weakly, and when a canvas goes
 * away each of those things is disposed. That is not the end of them: it
 * tells every renderer to forget them, and one that draws them again sends
 * them to the card again, which a new context has to do anyway.
 */

import { EventDispatcher } from 'three';

interface Disposable {
  dispose: () => void;
}

/** A picture drawn on the card cannot be sent to it again, and a portrait still open may be using it. */
const isDrawnPicture = (one: object): boolean =>
  'isRenderTarget' in one || ('isRenderTargetTexture' in one && one.isRenderTargetTexture === true);

const canDispose = (one: object): one is Disposable =>
  'dispose' in one && typeof one.dispose === 'function' && !isDrawnPicture(one);

let drawn: WeakRef<object>[] = [];
let known = new WeakSet();

/** Called for everything a renderer starts to look after: once each, never per frame. */
function note(one: object): void {
  if (known.has(one)) return;
  known.add(one);
  drawn.push(new WeakRef(one));
}

/* Three's own type for this is generic over the events of the class it is mixed into. */
type Listen = (this: object, type: string, listener: (event: never) => void) => void;
const dispatcher = EventDispatcher.prototype as unknown as { addEventListener: Listen };
const listen = dispatcher.addEventListener;
dispatcher.addEventListener = function (type, listener): void {
  if (type === 'dispose') note(this);
  listen.call(this, type, listener);
};

/** Makes every renderer forget everything it has drawn. Returns how many things that was. */
export function letGoOfDrawn(): number {
  const going = drawn;
  drawn = [];
  known = new WeakSet();
  let count = 0;
  for (const ref of going) {
    const one = ref.deref();
    if (one === undefined || !canDispose(one)) continue;
    one.dispose();
    count += 1;
  }
  return count;
}
