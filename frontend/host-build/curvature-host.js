const x = {
  root: "cs-root",
  canvasStack: "cs-canvas-stack"
}, p = {
  hero: "hero",
  curvature: "curvature",
  experiment: "experiment",
  frenet: "frenet"
};
function P() {
  const t = document.querySelector('meta[name="cs-wasm-entry"]')?.getAttribute("content");
  return typeof t == "string" && t.trim().length > 0 ? t.trim() : "./curvature_space.js";
}
class A {
  listeners = /* @__PURE__ */ new Map();
  on(t, e) {
    let s = this.listeners.get(t);
    return s || (s = /* @__PURE__ */ new Set(), this.listeners.set(t, s)), s.add(e), () => this.off(t, e);
  }
  once(t, e) {
    const s = this.on(t, (r) => {
      s(), e(r);
    });
    return s;
  }
  off(t, e) {
    const s = this.listeners.get(t);
    s && s.delete(e);
  }
  emit(t, e) {
    const s = this.listeners.get(t);
    if (s)
      for (const r of s)
        r(e);
  }
}
class F {
  constructor(t) {
    this.host = t;
  }
  factories = /* @__PURE__ */ new Map();
  preloaded = /* @__PURE__ */ new Set();
  active = null;
  activeId = null;
  register(t, e) {
    this.factories.set(t, e);
  }
  instantiate(t) {
    const e = this.factories.get(t);
    if (!e) throw new Error(`SceneManager: unknown scene '${t}'`);
    return e();
  }
  async preload(t) {
    if (this.preloaded.has(t)) return;
    const e = this.instantiate(t);
    await Promise.resolve(e.preload()), await Promise.resolve(e.destroy()), this.preloaded.add(t);
  }
  /**
   * @param transitionMs 简易淡出窗口（占位；后续接 GPU transition）。
   */
  async goto(t, e = 0) {
    this.host.state.patch((i) => {
      i.sceneMeta.pendingId = t;
    });
    const s = this.activeId;
    e > 0 && await new Promise((i) => setTimeout(i, e)), await this.preload(t), this.active && (await Promise.resolve(this.active.onExit()), await Promise.resolve(this.active.destroy()), this.active = null, this.activeId = null);
    const r = this.instantiate(t);
    await Promise.resolve(r.init()), await Promise.resolve(r.onEnter()), this.active = r, this.activeId = t, this.host.state.patch((i) => {
      i.currentSceneId = t, i.sceneMeta.pendingId = null;
    }), this.host.events.emit("scene:transition", { from: s, to: t });
  }
  update(t) {
    this.active?.update(t);
  }
  render(t) {
    this.active?.render(t);
  }
  getActiveId() {
    return this.activeId;
  }
  async destroyActive() {
    this.active && (await Promise.resolve(this.active.onExit()), await Promise.resolve(this.active.destroy()), this.active = null, this.activeId = null);
  }
}
function D() {
  return {
    currentSceneId: null,
    curve: { revision: 0, sampleCount: 96 },
    interaction: {
      dragging: !1,
      pointerNormalized: null
    },
    animation: {
      globalTime: 0,
      reducedMotion: typeof matchMedia < "u" && matchMedia("(prefers-reduced-motion: reduce)").matches
    },
    sceneMeta: {
      pendingId: null,
      transitionBudgetMs: 420
    },
    ui: { showDebugOverlay: !1 },
    camera: { cx: 0, cy: 0, zoom: 1 }
  };
}
class H {
  constructor(t) {
    this.bus = t, this.snapshot = D();
  }
  snapshot;
  /** 深度只读视图（仍应避免篡改嵌套对象引用）。 */
  get() {
    return this.snapshot;
  }
  replace(t) {
    this.snapshot = t, this.bus.emit("state:changed", { snapshot: this.snapshot });
  }
  /** 可变补丁（同步 mutation）—— Phase 3 保持简单；后续可换 immer。 */
  patch(t) {
    t(this.snapshot), this.bus.emit("state:changed", { snapshot: this.snapshot });
  }
}
class R {
  constructor(t, e, s, r, i, n, o = [], c = {}) {
    this.scheduler = t, this.scenes = e, this.state = s, this.render = r, this.events = i, this.wasm = n, this.modules = o, this.hooks = c;
  }
  /** pause / resume 闸门 */
  running = !0;
  destroyed = !1;
  setHooks(t) {
    this.hooks = t;
  }
  async init() {
    for (const t of this.modules)
      await t.init(this);
  }
  start() {
    this.destroyed || (this.running = !0, this.scheduler.start(({ dt: t, alpha: e, fixedSteps: s, stats: r }) => {
      !this.running || this.destroyed || (this.tick(t, e, s, r), this.events.emit("render:stats", {
        fps: r.fps,
        frameMs: r.frameMs,
        updates: r.updatesExecuted
      }));
    }));
  }
  pause() {
    this.running = !1, this.scheduler.pause();
  }
  resume() {
    this.destroyed || this.start();
  }
  tick(t, e, s, r) {
    if (this.state.patch((n) => {
      n.animation.globalTime += t;
    }), this.wasm)
      try {
        this.wasm.tick(t);
      } catch {
      }
    for (let n = 0; n < s; n++)
      this.hooks.onFixedStep?.(this.scheduler.fixedDt);
    this.scenes.update(t), this.hooks.onVariable?.(e);
    const i = this.state.get();
    this.render.beginFrame({
      debugHud: i.ui.showDebugOverlay,
      stats: r
    }), this.scenes.render(e), this.render.endFrame();
  }
  async destroy() {
    this.destroyed = !0, this.scheduler.stop();
    for (const t of this.modules)
      await t.dispose(this);
    await this.scenes.destroyActive(), this.render.dispose();
  }
}
class $ {
  images = /* @__PURE__ */ new Map();
  textCache = /* @__PURE__ */ new Map();
  disposeHooks = [];
  /** 注册自定义释放回调（字体卸载等）。 */
  onDispose(t) {
    this.disposeHooks.push(t);
  }
  async preloadImage(t) {
    const e = this.images.get(t);
    if (e && !e.disposed) return e.img;
    const s = new Image();
    s.decoding = "async";
    const r = new Promise((i, n) => {
      s.onload = () => i(s), s.onerror = () => n(new Error(`Image failed: ${t}`)), s.src = t;
    });
    return this.images.set(t, { img: s, disposed: !1 }), r;
  }
  async preloadText(t) {
    const e = this.textCache.get(t);
    if (e !== void 0) return e;
    const s = await fetch(t);
    if (!s.ok) throw new Error(`preloadText ${t}: ${s.status}`);
    const r = await s.text();
    return this.textCache.set(t, r), r;
  }
  lazyImage(t) {
    return this.images.get(t)?.img;
  }
  dispose() {
    for (const [, t] of this.images)
      t.disposed = !0, t.img.src = "";
    this.images.clear(), this.textCache.clear();
    for (const t of this.disposeHooks.splice(0))
      t();
  }
}
class W {
  fixedDt;
  accumulator = 0;
  rafId;
  running = !1;
  lastTsMs = 0;
  frames = 0;
  fpsEma = 0;
  maxFrameMs;
  constructor(t) {
    this.fixedDt = t?.fixedDt ?? 1 / 120, this.maxFrameMs = t?.maxFps ? 1e3 / t.maxFps : 250;
  }
  start(t) {
    if (this.running) return;
    this.running = !0, this.lastTsMs = 0, this.accumulator = 0;
    const e = (s) => {
      if (!this.running) return;
      this.lastTsMs === 0 && (this.lastTsMs = s);
      let r = (s - this.lastTsMs) / 1e3;
      this.lastTsMs = s, r = Math.min(r, this.maxFrameMs / 1e3, 0.25), this.accumulator += r;
      let i = 0;
      const n = 8;
      for (; this.accumulator >= this.fixedDt && i < n; )
        this.accumulator -= this.fixedDt, i++;
      const o = this.fixedDt > 0 ? this.accumulator / this.fixedDt : 1, c = r * 1e3, h = c > 1e-6 ? 1e3 / c : 0;
      this.fpsEma = this.fpsEma === 0 ? h : this.fpsEma * 0.9 + h * 0.1, this.frames++, t({
        dt: r,
        alpha: o,
        fixedSteps: i,
        stats: {
          fps: this.fpsEma,
          frameMs: c,
          framesTotal: this.frames,
          updatesExecuted: i
        }
      }), this.rafId = requestAnimationFrame(e);
    };
    this.rafId = requestAnimationFrame(e);
  }
  pause() {
    this.running = !1, this.rafId !== void 0 && cancelAnimationFrame(this.rafId), this.rafId = void 0;
  }
  stop() {
    this.pause(), this.lastTsMs = 0, this.accumulator = 0;
  }
}
const z = [
  "background",
  "graph",
  "interaction",
  "effects",
  "debug"
];
class B {
  constructor(t) {
    this.role = t, this.wrap = document.createElement("div"), this.wrap.className = "cs-layer-wrap", this.wrap.dataset.layer = t;
    const e = document.createElement("canvas");
    e.dataset.layer = t;
    const s = e.getContext("2d", { alpha: !0 });
    if (!s)
      throw new Error(`CanvasLayer(${t}): 2D context unavailable`);
    this.canvas = e, this.ctx = s, this.wrap.appendChild(e);
  }
  wrap;
  canvas;
  ctx;
  syncViewport(t) {
    t.applyToCanvas(this.canvas, this.ctx);
  }
}
class V {
  constructor(t, e) {
    this.ctx = t, this.viewport = e;
  }
  clearTransparent() {
    const { cssW: t, cssH: e } = this.viewport.metrics();
    this.ctx.clearRect(0, 0, t, e);
  }
  fillSolid(t) {
    const { cssW: e, cssH: s } = this.viewport.metrics();
    this.ctx.save(), this.ctx.fillStyle = t, this.ctx.fillRect(0, 0, e, s), this.ctx.restore();
  }
  strokePolyline(t, e, s = 1.5) {
    if (!(t.length < 4)) {
      this.ctx.save(), this.ctx.beginPath(), this.ctx.moveTo(t[0], t[1]);
      for (let r = 2; r < t.length; r += 2)
        this.ctx.lineTo(t[r], t[r + 1]);
      this.ctx.strokeStyle = e, this.ctx.lineWidth = s, this.ctx.stroke(), this.ctx.restore();
    }
  }
  fillCircle(t, e, s, r) {
    this.ctx.save(), this.ctx.fillStyle = r, this.ctx.beginPath(), this.ctx.arc(t, e, s, 0, Math.PI * 2), this.ctx.fill(), this.ctx.restore();
  }
  drawArrow(t, e, s, r, i, n = 2) {
    this.ctx.save(), this.ctx.strokeStyle = i, this.ctx.lineWidth = n, this.ctx.beginPath(), this.ctx.moveTo(t, e), this.ctx.lineTo(s, r), this.ctx.stroke();
    const o = Math.atan2(r - e, s - t), c = 10, h = Math.PI / 7;
    this.ctx.beginPath(), this.ctx.moveTo(s, r), this.ctx.lineTo(s - c * Math.cos(o - h), r - c * Math.sin(o - h)), this.ctx.moveTo(s, r), this.ctx.lineTo(s - c * Math.cos(o + h), r - c * Math.sin(o + h)), this.ctx.stroke(), this.ctx.restore();
  }
}
class L {
  cssW = 1;
  cssH = 1;
  dpr = 1;
  measure(t) {
    const e = t.getBoundingClientRect();
    this.cssW = Math.max(1, e.width), this.cssH = Math.max(1, e.height), this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  }
  applyToCanvas(t, e) {
    const s = Math.round(this.cssW * this.dpr), r = Math.round(this.cssH * this.dpr);
    (t.width !== s || t.height !== r) && (t.width = s, t.height = r), t.style.width = `${this.cssW}px`, t.style.height = `${this.cssH}px`, e.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
  metrics() {
    return { cssW: this.cssW, cssH: this.cssH, dpr: this.dpr };
  }
}
class O {
  constructor(t) {
    this.mount = t;
  }
  layers = /* @__PURE__ */ new Map();
  rendererCache = /* @__PURE__ */ new Map();
  resizeScheduled = !1;
  ro = null;
  viewport = new L();
  /** 幂等挂载（Application 调用一次）。 */
  mountLayers() {
    if (!(this.layers.size > 0)) {
      for (const t of z) {
        const e = new B(t);
        this.layers.set(t, e), this.mount.appendChild(e.wrap);
      }
      typeof ResizeObserver < "u" ? (this.ro = new ResizeObserver(() => this.scheduleResize()), this.ro.observe(this.mount)) : window.addEventListener("resize", () => this.scheduleResize()), this.scheduleResize();
    }
  }
  scheduleResize() {
    this.resizeScheduled || (this.resizeScheduled = !0, requestAnimationFrame(() => {
      this.resizeScheduled = !1, this.syncViewport();
    }));
  }
  syncViewport() {
    this.viewport.measure(this.mount);
    for (const t of this.layers.values())
      t.syncViewport(this.viewport);
  }
  layer(t) {
    const e = this.layers.get(t);
    if (!e) throw new Error(`RenderEngine: layer ${t} not mounted`);
    return e;
  }
  renderer(t) {
    let e = this.rendererCache.get(t);
    return e || (e = new V(this.layer(t).ctx, this.viewport), this.rendererCache.set(t, e)), e;
  }
  /** 控制指针命中层（减少无谓事件捕获）。 */
  configurePointerTargets(t) {
    t.graph !== void 0 && (this.mount.dataset.pointerGraph = t.graph ? "true" : "false"), t.interaction !== void 0 && (this.mount.dataset.pointerInteraction = t.interaction ? "true" : "false");
  }
  beginFrame(t) {
    this.syncViewport(), this.renderer("background").clearTransparent(), this.renderer("graph").clearTransparent(), this.renderer("interaction").clearTransparent(), this.renderer("effects").clearTransparent();
    const e = this.renderer("debug");
    if (e.clearTransparent(), t.debugHud) {
      const { cssW: s, cssH: r } = this.viewport.metrics();
      e.fillSolid("rgba(6,9,16,0.32)");
      const i = this.layer("debug").ctx;
      i.save(), i.fillStyle = "#8bdcff", i.font = "12px ui-monospace, SFMono-Regular, monospace", i.fillText(
        `${t.stats.fps.toFixed(0)} fps · ${t.stats.frameMs.toFixed(2)} ms · ∫ ${t.stats.updatesExecuted}`,
        10,
        r - 14
      ), i.fillText(
        `${Math.round(s)}×${Math.round(r)} · dpr ${this.viewport.metrics().dpr.toFixed(2)}`,
        10,
        22
      ), i.restore();
    }
  }
  endFrame() {
  }
  metrics() {
    return this.viewport.metrics();
  }
  dispose() {
    this.ro && this.ro.disconnect(), this.ro = null;
    for (const t of this.layers.values())
      t.wrap.remove();
    this.layers.clear(), this.rendererCache.clear();
  }
}
class y {
  constructor(t) {
    this.host = t;
  }
  preload() {
  }
  update(t) {
  }
  render(t) {
  }
  onEnter() {
  }
  onExit() {
  }
  destroy() {
  }
}
function b(a, t, e) {
  const s = t.length;
  if (s < 4) return t;
  let r = 1 / 0, i = 1 / 0, n = -1 / 0, o = -1 / 0;
  for (let d = 0; d < s; d += 2) {
    const g = t[d], w = t[d + 1];
    r = Math.min(r, g), i = Math.min(i, w), n = Math.max(n, g), o = Math.max(o, w);
  }
  const c = n - r + 1e-9, h = o - i + 1e-9, u = 0.4 * Math.min(a.cssW / c, a.cssH / h), l = (r + n) * 0.5, f = (i + o) * 0.5, m = a.cssW * 0.5 - l * u, M = a.cssH * 0.5 - f * u;
  if (e.length < s)
    throw new Error("fitWorldPolylineToCssView: scratch underrun");
  for (let d = 0; d < s; d += 2)
    e[d] = t[d] * u + m, e[d + 1] = t[d + 1] * u + M;
  return e.subarray(0, s);
}
class N extends y {
  scratch = new Float64Array(8192);
  constructor(t) {
    super(t);
  }
  init() {
  }
  onEnter() {
    this.host.render.configurePointerTargets({ graph: !0, interaction: !1 });
  }
  render() {
    const t = this.host.wasm, e = this.host.state.get().curve.sampleCount, s = this.host.render.renderer("graph");
    if (s.clearTransparent(), !t) {
      s.strokePolyline(new Float64Array([40, 120, 200, 80, 360, 140]), "#445566", 2);
      return;
    }
    const { xy: r } = t.pullCurveBuffers(e), i = b(this.host.render.metrics(), r, this.scratch);
    s.strokePolyline(i, "#7fdfff", 2.2);
  }
}
class _ extends y {
  scratch = new Float64Array(8192);
  boundMove = null;
  constructor(t) {
    super(t);
  }
  init() {
  }
  onEnter() {
    this.host.render.configurePointerTargets({ graph: !0, interaction: !0 });
    const t = this.host.render.layer("interaction").canvas;
    this.boundMove = (e) => {
      const s = t.getBoundingClientRect(), r = (e.clientX - s.left) / Math.max(1, s.width), i = (e.clientY - s.top) / Math.max(1, s.height);
      this.host.state.patch((l) => {
        l.interaction.pointerNormalized = { x: r, y: i }, l.interaction.dragging = (e.buttons & 1) === 1;
      });
      const n = this.host.wasm;
      if (!n || (e.buttons & 1) !== 1) return;
      const { cssW: o, cssH: c } = this.host.render.metrics(), h = (r - 0.5) * o * 0.55, u = (i - 0.5) * c * 0.55;
      n.updateControlPoint(2, h, u);
    }, t.addEventListener("pointermove", this.boundMove);
  }
  onExit() {
    const t = this.host.render.layer("interaction").canvas;
    this.boundMove && t.removeEventListener("pointermove", this.boundMove), this.boundMove = null, this.host.render.configurePointerTargets({ graph: !1, interaction: !1 });
  }
  render() {
    const t = this.host.wasm, e = this.host.state.get().curve.sampleCount, s = this.host.render.renderer("graph");
    if (s.clearTransparent(), !t) return;
    const { xy: r } = t.pullCurveBuffers(e), i = b(this.host.render.metrics(), r, this.scratch);
    s.strokePolyline(i, "#9effc3", 2.4);
  }
}
class q extends y {
  scratch = new Float64Array(8192);
  constructor(t) {
    super(t);
  }
  init() {
  }
  onEnter() {
    this.host.render.configurePointerTargets({ graph: !0, interaction: !1 });
  }
  render(t) {
    const e = this.host.wasm, s = this.host.state.get().curve.sampleCount, r = this.host.render.renderer("graph");
    if (r.clearTransparent(), !e) return;
    const { xy: i } = e.pullCurveBuffers(s), n = b(this.host.render.metrics(), i, this.scratch);
    r.strokePolyline(n, "#d0c8ff", 2);
    const o = (this.host.state.get().animation.globalTime * 0.22 + t * 0.02) % 1, c = n.length / 2, u = Math.min(c - 2, Math.max(1, Math.floor(o * (c - 1)))) * 2, l = n[u], f = n[u + 1], m = n[u + 2], M = n[u + 3], d = m - l, g = M - f, w = Math.hypot(d, g) + 1e-9, E = d / w, T = g / w, I = -T, k = E;
    r.drawArrow(l, f, l + E * 48, f + T * 48, "#7fdfff", 2.5), r.drawArrow(l, f, l + I * 36, f + k * 36, "#ffb47d", 2.5);
  }
}
class K {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
}
class X extends y {
  pool;
  constructor(t) {
    super(t), this.pool = Array.from({ length: 160 }, () => new K());
  }
  init() {
    const { cssW: t, cssH: e } = this.host.render.metrics();
    for (const s of this.pool)
      s.x = Math.random() * t, s.y = Math.random() * e, s.vx = (Math.random() - 0.5) * 28, s.vy = (Math.random() - 0.5) * 28;
  }
  onEnter() {
    this.host.render.configurePointerTargets({ graph: !1, interaction: !1 });
  }
  update(t) {
    if (this.host.state.get().animation.reducedMotion) return;
    const { cssW: e, cssH: s } = this.host.render.metrics();
    for (const r of this.pool)
      r.x += r.vx * t, r.y += r.vy * t, (r.x <= 0 || r.x >= e) && (r.vx *= -1), (r.y <= 0 || r.y >= s) && (r.vy *= -1), r.x = Math.min(Math.max(r.x, 0), e), r.y = Math.min(Math.max(r.y, 0), s);
  }
  render() {
    if (this.host.render.renderer("background").fillSolid("#060910"), this.host.state.get().animation.reducedMotion) return;
    const t = this.host.render.renderer("effects");
    t.clearTransparent();
    for (const e of this.pool)
      t.fillCircle(e.x, e.y, 1.4, "rgba(110,210,255,0.28)");
  }
}
const S = 1;
class G {
  wasm;
  /** 与 Rust `MAX_CURVE_SAMPLES` 对齐的静态缓冲，避免热路径分配。 */
  scratchXy = new Float64Array(8192);
  scratchKappa = new Float64Array(4096);
  constructor(t) {
    this.wasm = t;
  }
  /** ABI 校验（不匹配抛错，交由上层降级）。 */
  assertAbi() {
    const t = this.wasm.engineAbiVersion();
    if (t !== S)
      throw new Error(`WASM ABI mismatch: JS expects ${S}, got ${t}`);
    return t;
  }
  bootstrapKernel() {
    this.wasm.engineBootstrap();
  }
  tick(t) {
    this.wasm.engineTick(t);
  }
  /** 拉取样条与曲率视图（下一次调用覆盖缓冲）。 */
  pullCurveBuffers(t) {
    this.wasm.sampleCurveInto(this.scratchXy), this.wasm.computeCurvatureInto(this.scratchKappa);
    const e = Math.min(t, this.scratchKappa.length);
    return {
      xy: this.scratchXy.subarray(0, e * 2),
      kappa: this.scratchKappa.subarray(0, e)
    };
  }
  updateControlPoint(t, e, s) {
    this.wasm.updateControlPoint(t, e, s);
  }
  ping() {
    return this.wasm.pingEngine();
  }
}
class U {
  /**
   * @param url wasm-bindgen 生成的主脚本 URL（与 `.wasm` 同目录部署）。
   */
  static async instantiate(t) {
    const e = await import(
      /* @vite-ignore */
      t
    );
    return await e.default(), e;
  }
}
class v {
  static singleton = null;
  static get() {
    return v.singleton ??= new v(), v.singleton;
  }
  engine = null;
  resources = null;
  constructor() {
  }
  async bootstrap(t) {
    const e = new A(), s = new H(e), r = new $();
    this.resources = r;
    const i = t.querySelector(`#${x.canvasStack}`);
    if (!i)
      throw new Error(`Application: #${x.canvasStack} required`);
    const n = new O(i);
    n.mountLayers();
    let o = null;
    try {
      const f = P(), m = await U.instantiate(f);
      o = new G(m), o.assertAbi(), o.bootstrapKernel(), e.emit("wasm:ready", { abi: m.engineAbiVersion() });
    } catch (f) {
      console.warn("[Application] WASM boot skipped —", f);
    }
    const c = {
      events: e,
      state: s,
      render: n,
      wasm: o,
      resources: r
    }, h = new F(c);
    h.register(p.hero, () => new X(c)), h.register(p.curvature, () => new N(c)), h.register(p.experiment, () => new _(c)), h.register(p.frenet, () => new q(c));
    const u = new W({ fixedDt: 1 / 120, maxFps: 120 }), l = new R(u, h, s, n, e, o);
    this.engine = l, await l.init(), await h.goto(p.hero, 0), l.start(), this.bindDevShortcuts(), window.addEventListener("beforeunload", () => {
      this.shutdown();
    });
  }
  /** 极简调试：无 UI chrome —— `D` 切换 FPS HUD；`1-4` 切scene。 */
  bindDevShortcuts() {
    window.addEventListener("keydown", (t) => {
      const e = this.engine;
      if (!e) return;
      (t.key === "d" || t.key === "D") && e.state.patch((i) => {
        i.ui.showDebugOverlay = !i.ui.showDebugOverlay;
      });
      const r = {
        1: p.hero,
        2: p.curvature,
        3: p.experiment,
        4: p.frenet
      }[t.key];
      r && e.scenes.goto(r, 0);
    });
  }
  async shutdown() {
    this.engine && (await this.engine.destroy(), this.engine = null), this.resources?.dispose(), this.resources = null;
  }
}
async function Y(a) {
  await v.get().bootstrap(a);
}
const C = document.getElementById(x.root);
if (!C)
  throw new Error(`bootstrap: #${x.root} not found`);
Y(C).catch((a) => {
  console.error(a);
});
//# sourceMappingURL=curvature-host.js.map
