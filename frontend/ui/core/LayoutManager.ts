import { HOST_IDS } from '../../scripts/config.js';

/** 挂载层定位辅助（避免散落 magic selector）。 */
export class LayoutManager {
  constructor(private readonly appRoot: HTMLElement) {}

  get uiRoot(): HTMLElement | null {
    return this.appRoot.querySelector(`#${HOST_IDS.uiRoot}`);
  }

  get overlayRoot(): HTMLElement | null {
    return this.appRoot.querySelector(`#${HOST_IDS.overlayRoot}`);
  }

  get sceneRoot(): HTMLElement | null {
    return this.appRoot.querySelector(`#${HOST_IDS.sceneRoot}`);
  }
}
