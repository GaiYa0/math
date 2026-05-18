/** Scene → HUD 的轻量几何摘要（避免引用 CurveObject 本体）。 */
export interface CurveTelemetrySnapshot {
  sampleCount: number;
  meanKappa: number;
  maxKappa: number;
  rhoEstimate: number;
  tangentPreview: { x: number; y: number } | null;
  normalPreview: { x: number; y: number } | null;
  controlFlatWorld: Float64Array | null;
  revisionLabel: string;
}

export interface GraphHudSnapshot {
  nodeCount: number;
  edgeCount: number;
  focusLabel: string;
}
