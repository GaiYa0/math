import type { StateManager } from '../../core/StateManager.js';
import type { ScrollManager } from '../scroll/ScrollManager.js';
import type { CssViewportMetrics } from '../../render/canvas/HiDPIRenderer.js';
import { InputMapper } from './InputMapper.js';
import { GestureController } from './GestureController.js';

type Unsub = () => void;

/**
 * 统一 pointer / wheel / gesture 入口：wheel 绝不直接跑 Scene，只投递 ScrollManager。
 */
export class PointerManager {
  readonly mapper = new InputMapper();
  readonly gestures = new GestureController();

  lastCssX = 0;
  lastCssY = 0;

  private unsubs: Unsub[] = [];
  private pointers = new Map<number, PointerEvent>();

  constructor(
    private readonly root: HTMLElement,
    private readonly scroll: ScrollManager,
    private readonly state: StateManager,
    private readonly metrics: () => CssViewportMetrics,
  ) {}

  attach(): void {
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      this.scroll.ingestWheel(ev.deltaY);
    };
    this.root.addEventListener('wheel', wheel, { passive: false });

    const down = (ev: PointerEvent) => {
      this.pointers.set(ev.pointerId, ev);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.gestures.onPinchStart(GestureController.distance(a!, b!));
      }
    };
    const move = (ev: PointerEvent) => {
      if (this.pointers.has(ev.pointerId)) this.pointers.set(ev.pointerId, ev);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.gestures.onPinchMove(GestureController.distance(a!, b!));
      }
    };
    const up = (ev: PointerEvent) => {
      this.pointers.delete(ev.pointerId);
      if (this.pointers.size < 2) this.gestures.onPinchEnd();
    };

    this.root.addEventListener('pointerdown', down);
    this.root.addEventListener('pointermove', move);
    this.root.addEventListener('pointerup', up);
    this.root.addEventListener('pointercancel', up);

    this.unsubs.push(
      () => this.root.removeEventListener('wheel', wheel),
      () => this.root.removeEventListener('pointerdown', down),
      () => this.root.removeEventListener('pointermove', move),
      () => this.root.removeEventListener('pointerup', up),
      () => this.root.removeEventListener('pointercancel', up),
    );
  }

  /** 由交互 Canvas 转发（实验区）：节流由外层 RAF 合并。 */
  trackHoverCss(px: number, py: number): void {
    this.lastCssX = px;
    this.lastCssY = py;
    const m = this.metrics();
    const n = this.mapper.normalize(px, py, m);
    this.state.patch((s) => {
      s.interaction.pointerCss = { x: px, y: py };
      s.interaction.pointerNormalized = { x: n.nx, y: n.ny };
    });
  }

  dispose(): void {
    for (const u of this.unsubs) u();
    this.unsubs = [];
  }
}
