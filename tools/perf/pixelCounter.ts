/**
 * What a frame asks of a phone's graphics chip, counted at the WebGL calls.
 *
 * Two counts no triangle total shows, and neither depends on the machine:
 *
 * - `buffers`: a phone draws a picture in tiles kept on the chip. Leaving a
 *   picture and coming back to it writes all of it out to memory and reads it
 *   in again, unless it was cleared on the way in or let go of on the way
 *   out. This follows every switch and adds up those bytes by the simplest
 *   rule: written out unless let go of, read in unless cleared. A clever
 *   driver saves some of it, so it is the most it can cost.
 * - `fragments`: how many times each point of the picture is worked out, one
 *   draw at a time. The page is opened with `COUNT_FRAGMENTS`, in which every
 *   shader adds one to the picture instead of colouring it.
 */

/** Bytes a point, by WebGL's own number for the format. */
const BYTES = `{ 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x81A6: 4, 0x81A5: 2, 0x8CAC: 4, 0x88F0: 4, 0x8CAD: 8, 0x822D: 2, 0x822F: 4, 0x8229: 1, 0x8C3A: 4 }`;

export const BUFFERS = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const bytesOf = ${BYTES};
  const made = new WeakMap(); const parts = new WeakMap(); const ids = new WeakMap();
  let next = 1, tex = null, rb = null, target = null, open = null, on = false, passes = [];
  const after = (name, then) => { const was = P[name]; P[name] = function (...a) { const got = was.apply(this, a); then(a, this); return got; }; };
  after('bindTexture', (a) => { tex = a[1]; });
  after('bindRenderbuffer', (a) => { rb = a[1]; });
  after('texStorage2D', (a) => { if (tex) made.set(tex, { f: a[2], w: a[3], h: a[4], s: 1 }); });
  after('texImage2D', (a) => { if (tex && a.length === 9 && a[1] === 0) made.set(tex, { f: a[2], w: a[3], h: a[4], s: 1 }); });
  after('renderbufferStorage', (a) => { made.set(rb, { f: a[1], w: a[2], h: a[3], s: 1 }); });
  after('renderbufferStorageMultisample', (a) => { made.set(rb, { f: a[2], w: a[3], h: a[4], s: a[1] }); });
  const attach = (at, what) => { if (!target) return; const p = parts.get(target) ?? {}; if (what) p[at] = what; else delete p[at]; parts.set(target, p); };
  after('framebufferRenderbuffer', (a) => attach(a[1], a[3]));
  after('framebufferTexture2D', (a) => attach(a[1], a[3]));
  const list = (fb) => Object.entries(parts.get(fb) ?? {}).map(([at, what]) => {
    const m = made.get(what); return m && { depth: +at !== 0x8CE0, bytes: m.w * m.h * m.s * (bytesOf[m.f] ?? 4), ...m };
  }).filter(Boolean);
  const close = () => {
    if (open === null) return;
    if (open.draws > 0 || open.clears > 0) {
      const all = list(open.fb);
      open.out = all.filter((x) => !(x.depth ? open.gone.depth : open.gone.colour)).reduce((n, x) => n + x.bytes, 0);
      open.in = all.filter((x) => !(x.depth ? open.fresh.depth : open.fresh.colour)).reduce((n, x) => n + x.bytes, 0);
      const c = all[0];
      passes.push({ id: open.id, size: c ? c.w + 'x' + c.h + (c.s > 1 ? ' x' + c.s : '') : 'screen', draws: open.draws, clears: open.clears, read: open.in, written: open.out });
    }
    open = null;
  };
  const enter = (fb) => {
    if (open && open.fb === fb) return;
    close();
    if (on && fb) open = { fb, id: ids.get(fb) ?? (ids.set(fb, next), next++), draws: 0, clears: 0, fresh: {}, gone: {}, out: 0, in: 0 };
  };
  /* Reading a picture's samples down is the end of drawing it, not another visit. */
  after('bindFramebuffer', (a) => { if (a[0] === 0x8CA8) return; target = a[1]; });
  after('clear', (a) => {
    if (!on) return; enter(target); if (!open) return;
    open.clears++; if (open.draws > 0) return;
    if (a[0] & 0x4000) open.fresh.colour = true; if (a[0] & 0x100) open.fresh.depth = true;
  });
  let resolved = 0;
  after('blitFramebuffer', (a) => {
    if (!on || !target) return;
    for (const x of list(target)) if (a[8] & (x.depth ? 0x100 : 0x4000)) resolved += x.bytes;
  });
  after('invalidateFramebuffer', (a) => {
    if (!open) return;
    for (const at of a[1]) { if (at === 0x8CE0) open.gone.colour = true; else open.gone.depth = true; }
  });
  const drew = () => { if (!on) return; enter(target); if (open) open.draws++; };
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) after(name, drew);
  const ext = P.getExtension; const seen = new WeakSet();
  P.getExtension = function (name) {
    const got = ext.call(this, name);
    if (name !== 'WEBGL_multi_draw' || !got || seen.has(got)) return got;
    seen.add(got);
    for (const method of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) {
      const real = got[method].bind(got);
      got[method] = (...a) => { real(...a); drew(); };
    }
    return got;
  };
  window.__buffers = {
    start() { passes = []; resolved = 0; open = null; on = true; },
    stop() { close(); on = false; return { passes, resolved }; },
  };
})()`;

/** Opens the page to be counted, not looked at: every shader's last word is "one more". */
export const COUNT_FRAGMENTS = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const was = P.shaderSource;
  P.shaderSource = function (shader, source) {
    const out = /out\\s+(?:highp|mediump|lowp)?\\s*vec4\\s+(\\w+)\\s*;/.exec(source);
    if (out && /void\\s+main/.test(source) && this.getShaderParameter(shader, 0x8B4F) === 0x8B30) {
      const end = source.lastIndexOf('}');
      source = source.slice(0, end) + '\\n' + out[1] + ' = vec4(1.0);\\n}' + source.slice(end + 1);
    }
    return was.call(this, shader, source);
  };
})()`;

/**
 * `window.__fragments.take(gl)`: the next frame, a draw at a time. Each row
 * is the share of the picture that draw worked out, first of what is solid,
 * then of what is seen through. Needs `COUNT_FRAGMENTS`, `BUFFERS` and
 * `window.__fiberRoots`.
 */
export const fragmentsOf = (ownerOf: string): string => `(() => {
${ownerOf}
  if (!state) return false;
  const three = state.getState().gl; const gl = three.getContext();
  const real = three.renderBufferDirect; const realClear = three.clear;
  const rows = {}; let last = [0, 0], frames = 0, waiting = null, busy = false, small = null, w = 0, h = 0, heat = null;
  const main = () => { const t = three.getRenderTarget(); return t !== null && t.samples > 0 ? t : null; };
  const read = (t) => {
    if (small === null || w !== t.width || h !== t.height) {
      w = t.width; h = t.height; small = { fb: gl.createFramebuffer(), tex: gl.createRenderbuffer() };
      const held = gl.getParameter(gl.RENDERBUFFER_BINDING);
      gl.bindRenderbuffer(gl.RENDERBUFFER, small.tex); gl.renderbufferStorage(gl.RENDERBUFFER, 0x881A, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, held);
      const f = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, small.fb);
      gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, small.tex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    }
    const f = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, small.fb);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, small.fb);
    const px = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    let a = 0, b = 0; for (let i = 0; i < px.length; i += 4) { a += px[i]; b += px[i + 1]; }
    heat = px; return [a / (w * h), b / (w * h)];
  };
  three.clear = function (...a) {
    if (!busy || main() === null) return realClear.apply(this, a);
    const c = gl.getParameter(gl.COLOR_CLEAR_VALUE); gl.clearColor(0, 0, 0, 0);
    realClear.apply(this, a); gl.clearColor(...c); last = [0, 0];
  };
  three.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const t = busy ? main() : null;
    if (t === null) return real.apply(this, arguments);
    let who = null; for (let o = object; o && !who; o = o.parent) who = owner.get(o);
    const mine = who || object.name || object.type;
    /* The state three set is put back after, so it never knows. */
    const draw = {}; const proto = WebGL2RenderingContext.prototype;
    const count = (name, args, self, fn) => {
      const blend = gl.isEnabled(gl.BLEND); const m = gl.getParameter(gl.COLOR_WRITEMASK);
      const f = [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA].map((x) => gl.getParameter(x));
      const e = [gl.getParameter(gl.BLEND_EQUATION_RGB), gl.getParameter(gl.BLEND_EQUATION_ALPHA)];
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(!blend, blend, false, false);
      const got = fn.apply(self, args);
      gl.blendFuncSeparate(...f); gl.blendEquationSeparate(...e); gl.colorMask(...m); if (!blend) gl.disable(gl.BLEND);
      return got;
    };
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
      gl[name] = function (...a) { return count(name, a, this, proto[name]); };
    const multi = gl.getExtension('WEBGL_multi_draw'); const kept = multi && multi.multiDrawElementsWEBGL;
    if (multi) multi.multiDrawElementsWEBGL = function (...a) { return count('multi', a, multi, kept); };
    real.apply(this, arguments);
    if (multi) multi.multiDrawElementsWEBGL = kept;
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) delete gl[name];
    const now = read(t);
    const row = rows[mine + (material.transparent ? ' (seen through)' : '')] ??= { solid: 0, through: 0, draws: 0, type: material.type };
    row.solid += now[0] - last[0]; row.through += now[1] - last[1]; row.draws++; last = now;
  };
  window.__fragments = {
    begin() { busy = true; },
    async end() {
      busy = false; three.renderBufferDirect = real; three.clear = realClear;
      const seen = new Uint8Array(w * h); if (heat) for (let i = 0; i < seen.length; i++) seen[i] = Math.min(255, Math.round((heat[i * 4] + heat[i * 4 + 1]) * 10));
      return { rows, solid: last[0], through: last[1], w, h, heat: Array.from(seen) };
    },
  };
  return true;
})()`;
