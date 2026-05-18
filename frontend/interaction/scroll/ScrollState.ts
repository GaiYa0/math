/** ScrollManager 输出的规范化快照（写入 AppState.scroll）。 */
export interface ScrollRuntimeSnapshot {
  progress: number;
  velocity: number;
  direction: -1 | 0 | 1;
}
