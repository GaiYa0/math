type DisposeFn = () => void;

interface CachedImage {
  img: HTMLImageElement;
  disposed: boolean;
}

/**
 * 资源生命周期集中管理（图片 / 文本 / wasm / 音频 / shader）。
 */
export class ResourceManager {
  private readonly images = new Map<string, CachedImage>();
  private readonly textCache = new Map<string, string>();
  private readonly disposeHooks: DisposeFn[] = [];

  /** 注册自定义释放回调（字体卸载等）。 */
  onDispose(fn: DisposeFn): void {
    this.disposeHooks.push(fn);
  }

  async preloadImage(url: string): Promise<HTMLImageElement> {
    const hit = this.images.get(url);
    if (hit && !hit.disposed) return hit.img;

    const img = new Image();
    img.decoding = 'async';
    const loaded = new Promise<HTMLImageElement>((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Image failed: ${url}`));
      img.src = url;
    });
    this.images.set(url, { img, disposed: false });
    return loaded;
  }

  async preloadText(url: string): Promise<string> {
    const hit = this.textCache.get(url);
    if (hit !== undefined) return hit;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`preloadText ${url}: ${res.status}`);
    const txt = await res.text();
    this.textCache.set(url, txt);
    return txt;
  }

  lazyImage(url: string): HTMLImageElement | undefined {
    return this.images.get(url)?.img;
  }

  dispose(): void {
    for (const [, entry] of this.images) {
      entry.disposed = true;
      entry.img.src = '';
    }
    this.images.clear();
    this.textCache.clear();
    for (const fn of this.disposeHooks.splice(0)) {
      fn();
    }
  }
}
