/**
 * 受限参数方程求值：`t ∈ [0,1]`，白名单函数与运算（无 `eval` / `Function`）。
 * 输入可与 KaTeX 同源，先做 LaTeX 轻量规范化。
 */

/** 数值映射到 WASM 世界坐标时的默认半径（与默认 Bézier 控制范围量级相近）。 */
export const DEFAULT_FORMULA_WORLD_SCALE = 160;

export type EvalScalarResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

const FUNCS = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'exp', 'log']);

export function normalizeTex(raw: string): string {
  let s = raw
    .trim()
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\left|\\right|\\,/g, '')
    .replace(/\\pi\b/gi, 'pi')
    .replace(/\\sin\b/gi, 'sin')
    .replace(/\\cos\b/gi, 'cos')
    .replace(/\\tan\b/gi, 'tan')
    .replace(/\\sqrt\b/gi, 'sqrt')
    .replace(/\\ln\b/gi, 'log')
    .replace(/\\log\b/gi, 'log')
    .replace(/\\exp\b/gi, 'exp')
    .replace(/\\abs\b/gi, 'abs')
    .replace(/\\/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\{|\}/g, (ch) => (ch === '{' ? '(' : ')'));

  return s.trim();
}

type Tok =
  | { k: 'num'; v: number }
  | { k: 'id'; v: string }
  | { k: '+' | '-' | '*' | '/' | '^' | '(' | ')' | 'eof' };

function lex(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const peek = () => s[i];
  const skipWs = () => {
    while (i < s.length && /\s/.test(peek()!)) i++;
  };

  while (i < s.length) {
    skipWs();
    if (i >= s.length) break;
    const c = peek()!;
    if (c === '+' || c === '-' || c === '*' || c === '/' || c === '^' || c === '(' || c === ')') {
      out.push({ k: c });
      i++;
      continue;
    }
    if ((c >= '0' && c <= '9') || c === '.') {
      const start = i;
      while (i < s.length && /[\d.]/.test(peek()!)) i++;
      const lit = s.slice(start, i);
      const v = Number(lit);
      if (!Number.isFinite(v)) {
        throw new Error(`无效数字「${lit}」`);
      }
      out.push({ k: 'num', v });
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      const start = i;
      while (i < s.length && /[a-zA-Z0-9_]/.test(peek()!)) i++;
      const id = s.slice(start, i).toLowerCase();
      out.push({ k: 'id', v: id });
      continue;
    }
    throw new Error(`无法识别的字符「${c}」`);
  }
  out.push({ k: 'eof' });
  return out;
}

class Parser {
  private readonly toks: Tok[];
  private i = 0;

  constructor(toks: Tok[]) {
    this.toks = toks;
  }

  private cur(): Tok {
    return this.toks[this.i] ?? { k: 'eof' };
  }

  /** 解析完成后应为 eof（无尾随垃圾）。 */
  isAtEnd(): boolean {
    return this.cur().k === 'eof';
  }

  private eat(kind: Tok['k'], detail?: string): void {
    const t = this.cur();
    if (t.k !== kind) {
      throw new Error(detail ?? `期望 ${kind}，得到 ${t.k}`);
    }
    this.i++;
  }

  parseExpr(): number {
    let v = this.parseTerm();
    for (;;) {
      const t = this.cur();
      if (t.k === '+') {
        this.i++;
        v += this.parseTerm();
      } else if (t.k === '-') {
        this.i++;
        v -= this.parseTerm();
      } else break;
    }
    return v;
  }

  private parseTerm(): number {
    let v = this.parsePower();
    for (;;) {
      const t = this.cur();
      if (t.k === '*') {
        this.i++;
        v *= this.parsePower();
      } else if (t.k === '/') {
        this.i++;
        const r = this.parsePower();
        if (Math.abs(r) < 1e-18) throw new Error('除以零');
        v /= r;
      } else break;
    }
    return v;
  }

  private parsePower(): number {
    let left = this.parseUnary();
    if (this.cur().k !== '^') return left;
    this.i++;
    const right = this.parsePower();
    if (!Number.isFinite(left) || !Number.isFinite(right)) throw new Error('幂运算非有限');
    const out = Math.pow(left, right);
    if (!Number.isFinite(out)) throw new Error('幂运算结果非有限');
    return out;
  }

  private parseUnary(): number {
    const t = this.cur();
    if (t.k === '+') {
      this.i++;
      return this.parseUnary();
    }
    if (t.k === '-') {
      this.i++;
      return -this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const t = this.cur();
    if (t.k === 'num') {
      this.i++;
      return t.v;
    }
    if (t.k === '(') {
      this.i++;
      const v = this.parseExpr();
      this.eat(')', '缺少「)」');
      return v;
    }
    if (t.k === 'id') {
      const name = t.v;
      this.i++;
      if (FUNCS.has(name)) {
        let inner: number;
        if (this.cur().k === '(') {
          this.i++;
          inner = this.parseExpr();
          this.eat(')', `函数 ${name} 缺少「)」`);
        } else {
          inner = this.parseUnary();
        }
        return applyFunc(name, inner);
      }
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      throw new Error(`未知符号「${name}」`);
    }
    throw new Error(`意外的记号「${t.k}」`);
  }
}

function applyFunc(name: string, x: number): number {
  switch (name) {
    case 'sin':
      return Math.sin(x);
    case 'cos':
      return Math.cos(x);
    case 'tan':
      return Math.tan(x);
    case 'sqrt':
      if (x < 0) throw new Error('sqrt 定义域要求非负数');
      return Math.sqrt(x);
    case 'abs':
      return Math.abs(x);
    case 'exp':
      return Math.exp(x);
    case 'log':
      if (x <= 0) throw new Error('log 定义域要求正数');
      return Math.log(x);
    default:
      throw new Error(`未知函数「${name}」`);
  }
}

/** 将非法占位替换为 NaN，便于二元检测 */
function parseExprAtT(exprNorm: string, t: number): EvalScalarResult {
  try {
    const toks = lex(exprNorm);
    const substituted: Tok[] = [];
    for (const tk of toks) {
      if (tk.k === 'id' && tk.v === 't') {
        substituted.push({ k: 'num', v: t });
      } else substituted.push(tk);
    }
    const p = new Parser(substituted);
    const v = p.parseExpr();
    if (!p.isAtEnd()) {
      return { ok: false, error: '表达式尾部有多余内容' };
    }
    if (!Number.isFinite(v)) {
      return { ok: false, error: '结果非有限实数' };
    }
    return { ok: true, value: v };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}

export function evalParametricAt(
  xTexRaw: string,
  yTexRaw: string,
  t: number,
): EvalScalarResult & { x?: number; y?: number } {
  const xTex = normalizeTex(xTexRaw);
  const yTex = normalizeTex(yTexRaw);
  if (!xTex.length || !yTex.length) {
    return { ok: false, error: 'x(t) 与 y(t) 不能为空' };
  }
  const xr = parseExprAtT(xTex, t);
  if (!xr.ok) return { ok: false, error: `x 分量：${xr.error}` };
  const yr = parseExprAtT(yTex, t);
  if (!yr.ok) return { ok: false, error: `y 分量：${yr.error}` };
  return { ok: true, value: 0, x: xr.value, y: yr.value };
}

/** 在 `t_i = i/(n-1)` 上采样；坐标乘以 `scale` 得到 WASM 世界尺度。 */
export function sampleParametricWorldPolyline(
  xTexRaw: string,
  yTexRaw: string,
  n: number,
  scale: number,
): EvalScalarResult & { xy?: Float64Array } {
  if (n < 2) return { ok: false, error: '采样数至少为 2' };
  const xy = new Float64Array(n * 2);
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const r = evalParametricAt(xTexRaw, yTexRaw, t);
    if (!r.ok || r.x === undefined || r.y === undefined) {
      return { ok: false, error: r.ok === false ? r.error : '采样失败' };
    }
    xy[i * 2] = r.x * scale;
    xy[i * 2 + 1] = r.y * scale;
  }
  return { ok: true, value: 0, xy };
}
