/**
 * L2 学习幕内嵌演示：静态 SVG + CSS 动画（无 WASM / 无场景切换）。
 */
export function learningDemoSvgForPreset(presetId: string): string | null {
  switch (presetId) {
    case 'param-vector-loop':
      return `<svg class="cs-learning-demo-svg" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="cs-learn-param-g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="rgba(120,200,255,0.35)"/>
      <stop offset="100%" stop-color="rgba(200,120,255,0.2)"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" rx="14" fill="url(#cs-learn-param-g)" stroke="rgba(255,255,255,0.12)"/>
  <path d="M 48 120 Q 160 24 272 120" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.5"/>
  <circle r="6" fill="rgba(255,214,120,0.95)" stroke="rgba(255,255,255,0.85)" stroke-width="1.5">
    <animateMotion dur="4s" repeatCount="indefinite"
      path="M 48 120 Q 160 24 272 120"/>
  </circle>
  <line x1="160" y1="72" x2="188" y2="48" stroke="rgba(130,220,180,0.85)" stroke-width="2" stroke-linecap="round">
    <animate attributeName="x2" values="188;210;188" dur="4s" repeatCount="indefinite"/>
    <animate attributeName="y2" values="48;38;48" dur="4s" repeatCount="indefinite"/>
  </line>
  <text x="24" y="164" fill="rgba(255,255,255,0.45)" font-size="11" font-family="system-ui,sans-serif">r(t) 运动 · r′(t) 切向</text>
</svg>`;
    case 'circle-kappa-reciprocal':
      return `<svg class="cs-learning-demo-svg" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="320" height="180" rx="14" fill="rgba(10,22,42,0.55)" stroke="rgba(255,255,255,0.1)"/>
  <circle cx="160" cy="90" r="56" fill="none" stroke="rgba(160,210,255,0.65)" stroke-width="2.5"/>
  <circle cx="160" cy="90" r="4" fill="rgba(255,214,120,0.95)"/>
  <line x1="160" y1="90" x2="216" y2="90" stroke="rgba(255,255,255,0.35)" stroke-width="1.2" stroke-dasharray="4 6"/>
  <text x="218" y="94" fill="rgba(255,255,255,0.55)" font-size="13" font-family="system-ui,sans-serif">R</text>
  <text x="22" y="164" fill="rgba(255,255,255,0.5)" font-size="11" font-family="system-ui,sans-serif">圆：κ = 1/R ，半径越小曲率越大</text>
</svg>`;
    case 'curvature-normal-loop':
      return `<svg class="cs-learning-demo-svg" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="320" height="180" rx="14" fill="rgba(18,28,48,0.55)" stroke="rgba(255,255,255,0.1)"/>
  <path d="M 40 140 C 80 40 240 40 280 140" fill="none" stroke="rgba(160,200,255,0.55)" stroke-width="2.5"/>
  <circle cx="160" cy="76" r="52" fill="none" stroke="rgba(255,180,120,0.35)" stroke-width="1.5" stroke-dasharray="6 8">
    <animateTransform attributeName="transform" type="rotate" from="0 160 76" to="360 160 76" dur="16s" repeatCount="indefinite"/>
  </circle>
  <circle cx="160" cy="112" r="5" fill="rgba(255,214,120,0.95)"/>
  <line x1="160" y1="112" x2="160" y2="52" stroke="rgba(255,140,160,0.85)" stroke-width="2" stroke-linecap="round">
    <animate attributeName="y2" values="52;42;52" dur="3s" repeatCount="indefinite"/>
  </line>
  <text x="22" y="164" fill="rgba(255,255,255,0.45)" font-size="11" font-family="system-ui,sans-serif">密切圆示意 · 法向改变快慢 → κ</text>
</svg>`;
    default:
      return null;
  }
}
