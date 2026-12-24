/**
 * What three.js's loading manager has been asked for, and what has come: all
 * canvases together, because it has one listener of each kind.
 *
 * A model says when each piece of it arrives, so a slow line is told from a
 * dead one by its bytes. A picture the browser fetches itself does not: it
 * counts when it is whole.
 */

import { DefaultLoadingManager, FileLoader } from 'three';
import { worldFailed } from './worldLoad.ts';

/** `cameAt`: when anything last arrived, a piece of a file included. */
export const files = { loaded: 0, total: 0, quietSince: 0, cameAt: 0, loading: false };

const asked = new Set<string>();
const came = new Set<string>();
/** Runs waiting for a set of files, looked at each time one ends. */
const waiting = new Set<() => void>();

/**
 * Whether every one of these that a place has asked for is here, or failed.
 * False while none has been asked for: the place has not said a word yet.
 */
export function allCame(urls: readonly string[]): boolean {
  const wanted = urls.filter((url) => asked.has(url));
  return wanted.length > 0 && wanted.every((url) => came.has(url));
}

/** Runs `then` once all of these have come. Returns what calls it off. */
export function onceCame(urls: readonly string[], then: () => void): () => void {
  const look = (): void => {
    if (!allCame(urls)) return;
    waiting.delete(look);
    then();
  };
  waiting.add(look);
  look();
  return () => {
    waiting.delete(look);
  };
}

function listen(): void {
  const manager = DefaultLoadingManager;
  /* Whoever listened first still hears. three's types call these set; they start out undefined. */
  const { onStart, onProgress, onLoad, onError }: Partial<typeof manager> = manager;
  const { itemStart, itemEnd } = manager;
  manager.itemStart = (url): void => {
    asked.add(url);
    came.delete(url);
    itemStart(url);
  };
  manager.itemEnd = (url): void => {
    came.add(url);
    itemEnd(url);
    for (const look of [...waiting]) look();
  };
  manager.onStart = (url, loaded, total): void => {
    files.loading = true;
    onStart?.(url, loaded, total);
  };
  manager.onProgress = (url, loaded, total): void => {
    files.loaded = loaded;
    files.total = total;
    files.cameAt = performance.now();
    onProgress?.(url, loaded, total);
  };
  manager.onLoad = (): void => {
    files.loading = false;
    files.quietSince = performance.now();
    onLoad?.();
  };
  manager.onError = (url): void => {
    worldFailed();
    onError?.(url);
  };

  /* Every model, sky and compressed picture is read by this one loader, whoever asks for it. */
  const load = Reflect.get(FileLoader.prototype, 'load') as (
    this: FileLoader,
    ...how: Parameters<FileLoader['load']>
  ) => void;
  FileLoader.prototype.load = function (this: FileLoader, url, onLoaded, onPiece, onFailed) {
    load.call(
      this,
      url,
      onLoaded,
      (piece) => {
        files.cameAt = performance.now();
        onPiece?.(piece);
      },
      onFailed,
    );
  };
}
listen();
