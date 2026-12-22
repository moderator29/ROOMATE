/**
 * Reaching the running scene from a tool, with nothing added to the game:
 * React tells its developer hook about every root, and the scene's own
 * store hangs off any object in it.
 */

/** Run before the page's own scripts: keeps React's roots where a tool can walk them. */
export const ROOTS = `(() => {
  const roots = window.__fiberRoots = new Set();
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { renderers: new Map(), supportsFiber: true, inject: () => 1,
    onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onCommitFiberRoot: (_, root) => { roots.add(root); } };
})()`;

/** An expression: the scene's store, or null when no scene is up. */
export const FIND_STORE = `(() => {
  let state = null;
  for (const root of window.__fiberRoots) {
    const stack = [root.current.child];
    while (stack.length && !state) {
      const f = stack.pop(); if (!f) continue;
      stack.push(f.sibling, f.child);
      const o = f.stateNode && f.stateNode.object;
      if (o && o.isObject3D && o.__r3f) state = o.__r3f.root;
    }
    if (state) break;
  }
  return state;
})()`;
