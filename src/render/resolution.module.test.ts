// Resolução adaptativa: desce quando os quadros estouram o orçamento, sobe quando sobra folga.
import { describe, expect, it } from 'vitest';
import { AdaptiveResolution, nextRenderScale, RESOLUTION } from './resolution.module';

describe('nextRenderScale', () => {
  it('desce com quadros lentos e sobe com quadros rápidos', () => {
    expect(nextRenderScale(40, 1)).toBeCloseTo(1 - RESOLUTION.stepDown);
    expect(nextRenderScale(8, 0.6)).toBeCloseTo(0.6 + RESOLUTION.stepUp);
  });

  it('dentro do orçamento, não mexe', () => {
    expect(nextRenderScale(18, 0.8)).toBe(0.8);
  });

  it('respeita os limites', () => {
    expect(nextRenderScale(100, RESOLUTION.minScale)).toBe(RESOLUTION.minScale);
    expect(nextRenderScale(5, RESOLUTION.maxScale)).toBe(RESOLUTION.maxScale);
  });
});

describe('AdaptiveResolution', () => {
  it('só decide depois de uma janela inteira de quadros', () => {
    const resolution = new AdaptiveResolution();
    for (let frame = 1; frame < RESOLUTION.window; frame++) expect(resolution.record(40)).toBe(false);
    expect(resolution.record(40)).toBe(true);
    expect(resolution.scale).toBeCloseTo(1 - RESOLUTION.stepDown);
  });

  it('ignora quadros de troca de aba', () => {
    const resolution = new AdaptiveResolution();
    for (let frame = 0; frame < RESOLUTION.window * 2; frame++) resolution.record(1000);
    expect(resolution.scale).toBe(RESOLUTION.maxScale);
  });
});
