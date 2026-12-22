import { CHANGED } from './owners.ts';

/** Counts at the WebGL calls themselves, so no pass can hide from it. */
export const COUNTER = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const ids = new WeakMap(); let next = 1; let bound = null; let view = [0, 0];
  const c = window.__frameCost = { on: false, passes: {}, upload: 0, commits: 0, rendered: {}, began: {}, blits: 0, dry: false, log: [], drew: 0 };
  const pass = () => {
    const id = bound === null ? 'screen' : (ids.get(bound) ?? (ids.set(bound, next), next++));
    const key = id + ' ' + view[0] + 'x' + view[1];
    return c.passes[key] ??= { calls: 0, tris: 0, full: 0 };
  };
  const wrap = (name, before) => { const was = P[name]; P[name] = function (...a) { before(a); return was.apply(this, a); }; };
  /* Dry, a draw is counted and not made: the script is all there, and frames come fast without a GPU. */
  const wrapDraw = (name, before) => { const was = P[name]; P[name] = function (...a) { before(a); return c.dry ? undefined : was.apply(this, a); }; };
  wrap('bindFramebuffer', (a) => { if (a[0] !== 0x8CA8) bound = a[1]; });
  wrap('viewport', (a) => { view = [a[2], a[3]]; });
  let calls = 0, tris = 0;
  /* What each frame drew, for the spread. */
  const tick = () => { if (calls > 0) c.drew++; if (c.on) c.log.push([calls, tris]); calls = 0; tris = 0; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const draw = (mode, count, copies) => {
    calls++;
    if (!c.on) return;
    const p = pass(); p.calls++;
    if (mode !== 4) return;
    tris += (count / 3) * copies;
    p.tris += (count / 3) * copies;
    if (count === 3 && copies === 1) p.full++;
  };
  wrapDraw('drawElements', (a) => draw(a[0], a[1], 1));
  wrapDraw('drawArrays', (a) => draw(a[0], a[2], 1));
  wrapDraw('drawElementsInstanced', (a) => draw(a[0], a[1], a[4]));
  wrapDraw('drawArraysInstanced', (a) => draw(a[0], a[2], a[3]));
  /* Batched meshes draw through an extension of their own: one call, many ranges. */
  const ext = P.getExtension; const seenExt = new WeakSet();
  P.getExtension = function (name) {
    const got = ext.call(this, name);
    if (name !== 'WEBGL_multi_draw' || !got || seenExt.has(got)) return got;
    seenExt.add(got);
    for (const method of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) {
      const real = got[method].bind(got); const elements = method === 'multiDrawElementsWEBGL';
      got[method] = (...a) => {
        const counts = a[elements ? 1 : 3], from = a[elements ? 2 : 4], many = a[elements ? 6 : 5];
        let sum = 0; for (let i = 0; i < many; i++) sum += counts[from + i];
        draw(a[0], sum, 1);
        return c.dry ? undefined : real(...a);
      };
    }
    return got;
  };
  wrap('blitFramebuffer', () => { if (c.on) c.blits++; });
  const size = (x) => (x && x.byteLength) || 0;
  wrap('bufferSubData', (a) => { if (c.on) c.upload += a[4] ? a[4] * (a[2].BYTES_PER_ELEMENT || 1) : size(a[2]); });
  wrap('bufferData', (a) => { if (c.on) c.upload += size(a[1]); });
  wrap('texSubImage2D', (a) => { if (c.on) c.upload += size(a[8]); });
  const nameOf = (t) => t && (t.displayName || t.name || (t.type && nameOf(t.type)) || (t.render && nameOf(t.render)));
${CHANGED}
  const walk = (f) => {
    for (; f; f = f.sibling) {
      const old = f.alternate;
      if (old === f) continue;
      if ((f.flags & 1) && (f.tag === 0 || f.tag === 11 || f.tag === 15 || f.tag === 14)) {
        const n = nameOf(f.type) || '?'; c.rendered[n] = (c.rendered[n] || 0) + 1;
        /* Same props as last time: it rendered for a hook of its own, so the render began here. */
        if (old !== null && old.memoizedProps === f.memoizedProps) {
          const why = n + changed(old, f);
          c.began[why] = (c.began[why] || 0) + 1;
        }
      }
      if (old === null || f.child !== old.child) walk(f.child);
    }
  };
  const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} };
  const roots = window.__fiberRoots = new Set();
  hook.onCommitFiberRoot = (_, root) => { roots.add(root); if (!c.on) return; c.commits++; try { walk(root.current); } catch {} };
})()`;
