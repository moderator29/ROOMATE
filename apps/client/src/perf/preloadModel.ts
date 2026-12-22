/**
 * Starts a model on its way before the code that draws it has arrived. A
 * preload link and not a fetch: the browser hands the same download to the
 * loader when it asks, even half way through, so nothing comes twice.
 */
export function preloadModel(url: string): void {
  if (document.head.querySelector(`link[rel="preload"][href="${url}"]`) !== null) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'fetch';
  link.crossOrigin = 'anonymous';
  link.href = url;
  document.head.append(link);
}
