// Adaptive resolution: the ray tracer is heavy, so when frames miss the budget it draws fewer pixels and
// CSS stretches the canvas; when there is headroom it climbs back.

/** Frame budget and render scale limits. */
export const RESOLUTION = {
  /** Frames averaged per decision. */
  window: 45,
  /** Average above this (ms) lowers the scale. */
  slowMs: 24,
  /** Average below this (ms) raises it. */
  fastMs: 13,
  stepDown: 0.15,
  stepUp: 0.1,
  minScale: 0.45,
  maxScale: 1,
  /** Frames longer than this are tab switches or GC pauses, not GPU load. */
  ignoreAboveMs: 250,
} as const;

/** Next render scale for an average frame time; the same scale when it is within budget. */
export function nextRenderScale(averageMs: number, scale: number): number {
  const step = Number(averageMs < RESOLUTION.fastMs) * RESOLUTION.stepUp - Number(averageMs > RESOLUTION.slowMs) * RESOLUTION.stepDown;
  return Math.max(RESOLUTION.minScale, Math.min(RESOLUTION.maxScale, scale + step));
}

/** Collects frame times and decides when the render scale should change. */
export class AdaptiveResolution {
  /** Current fraction of the full device resolution. */
  scale: number = RESOLUTION.maxScale;
  private total = 0;
  private count = 0;

  /** Records one frame; returns true when `scale` changed and the canvas must be resized. */
  record(frameMs: number): boolean {
    if (frameMs > RESOLUTION.ignoreAboveMs) return false;
    this.total += frameMs;
    if (++this.count < RESOLUTION.window) return false;
    const next = nextRenderScale(this.total / this.count, this.scale);
    this.total = this.count = 0;
    if (Math.abs(next - this.scale) < 0.01) return false;
    this.scale = next;
    return true;
  }
}
