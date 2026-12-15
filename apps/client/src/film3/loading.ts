/**
 * Whether the film's current set is still loading: suspended pieces still
 * waiting, or files the loaders are still fetching. The render tool waits
 * for this to be false before it steps a frame (`tools/film3/render.ts`).
 */

import { DefaultLoadingManager } from 'three';

let pending = 0;
let loading = 0;

DefaultLoadingManager.onStart = () => {
  loading += 1;
};
DefaultLoadingManager.onLoad = () => {
  loading = 0;
};
DefaultLoadingManager.onError = () => {
  loading = Math.max(0, loading - 1);
};

/** A suspended piece has shown its fallback; returns the call for when it goes. */
export function pendingStarted(): () => void {
  pending += 1;
  return () => {
    pending = Math.max(0, pending - 1);
  };
}

export function filmBusy(): boolean {
  return pending > 0 || loading > 0;
}
