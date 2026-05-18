/**
 * WASM 调用统计：tick 时长 EMA、桥接次数与估算搬运字节。
 */
export class WasmProfiler {
  computeMsEma = 0;
  bridgeCallsTotal = 0;
  bytesTransferredEma = 0;

  recordTick(ms: number): void {
    this.computeMsEma = this.computeMsEma === 0 ? ms : this.computeMsEma * 0.88 + ms * 0.12;
  }

  recordBridge(kind: string, byteEstimate: number): void {
    void kind;
    this.bridgeCallsTotal++;
    this.bytesTransferredEma =
      this.bytesTransferredEma === 0
        ? byteEstimate
        : this.bytesTransferredEma * 0.9 + byteEstimate * 0.1;
  }

  snapshot(): {
    computeMsEma: number;
    bridgeCallsTotal: number;
    bytesTransferredEma: number;
  } {
    return {
      computeMsEma: this.computeMsEma,
      bridgeCallsTotal: this.bridgeCallsTotal,
      bytesTransferredEma: this.bytesTransferredEma,
    };
  }
}
