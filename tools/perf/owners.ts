/**
 * Scripts for the page being measured, about who is behind a cost: which
 * component drew a mesh, and which state set a render off.
 */

/**
 * `changed(before, after)`: the hook that made a component render, by its
 * place in the component and the values it went between.
 */
export const CHANGED = `
  const short = (v) => { try {
    if (typeof v === 'function') return 'function';
    const s = JSON.stringify(v); return s === undefined ? String(v) : s.slice(0, 60);
  } catch { return typeof v; } };
  const changed = (before, after) => {
    let a = before.memoizedState, b = after.memoizedState;
    for (let i = 0; a && b && typeof b === 'object' && 'queue' in b; i++, a = a.next, b = b.next)
      if (b.queue !== null && a.memoizedState !== b.memoizedState)
        return '[hook ' + i + ': ' + short(a.memoizedState) + ' > ' + short(b.memoizedState) + ']';
    return '';
  };`;

/** `owner`: which component each object of the scene belongs to; `state`: the canvas it is drawn on. Needs `window.__fiberRoots`. */
export const OWNER_OF = `
  const owner = new WeakMap(); let state = null;
  const nameOf = (t) => t && (t.displayName || t.name || (t.type && nameOf(t.type)) || (t.render && nameOf(t.render)));
  for (const root of window.__fiberRoots) {
    const stack = [[root.current.child, []]];
    while (stack.length) {
      const [f, path] = stack.pop(); if (!f) continue;
      stack.push([f.sibling, path]);
      const name = typeof f.type === 'string' ? null : nameOf(f.type);
      const here = name ? [...path.slice(-2), name] : path;
      const o = f.stateNode && f.stateNode.object;
      if (o && o.isObject3D && o.__r3f) { owner.set(o, here.join(' > ')); state ??= o.__r3f.root; }
      stack.push([f.child, here]);
    }
  }`;

/**
 * Counts draws and triangles by the component that owns each mesh, until
 * \`window.__owned.stop()\`. Needs \`window.__fiberRoots\`.
 */
export const OWNERS = `(() => {
${OWNER_OF}
  if (!state) return false;
  const gl = state.getState().gl; const real = gl.renderBufferDirect; const seen = {};
  /* The dearest frame, kept apart. */
  let now = {}, most = { tris: 0, rows: {} }, going = true;
  const tick = () => {
    const tris = Object.values(now).reduce((sum, one) => sum + one.tris, 0);
    if (tris > most.tris) most = { tris, rows: now };
    now = {};
    if (going) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  gl.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    let who = null;
    for (let o = object; o && !who; o = o.parent) who = owner.get(o);
    const count = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
    let tris = 0;
    if (object.isBatchedMesh) { for (let i = 0; i < object._multiDrawCount; i++) tris += object._multiDrawCounts[i] / 3; }
    else tris = (Math.min(count, group ? group.count : geometry.drawRange.count) / 3) * (object.isInstancedMesh ? object.count : 1);
    const key = (camera.isOrthographicCamera ? 'shadow ' : 'picture ') + (who || object.name || object.type);
    for (const rows of [seen, now]) { const row = rows[key] ??= { calls: 0, tris: 0 }; row.calls++; row.tris += tris; }
    return real.apply(this, arguments);
  };
  window.__owned = { stop() { gl.renderBufferDirect = real; going = false; return seen; }, most: () => most.rows };
  return true;
})()`;
