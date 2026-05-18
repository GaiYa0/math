import { Application } from '@core/Application.js';
import { AppIntegrator } from '../integration/AppIntegrator.js';

/** 应用挂载入口（单一职责：定位根节点并委托 Application）。 */
export async function mountApplication(root: HTMLElement): Promise<void> {
  AppIntegrator.attachGlobalErrorHandlers();
  await Application.get().bootstrap(root);
}
