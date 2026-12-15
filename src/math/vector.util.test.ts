// Vetores (puro): produto escalar e vetorial, normalização e a interpolação que contorna o buraco.
import { describe, expect, it } from 'vitest';
import type { Vec3 } from './vector.type';
import { cross, dot, length, lerp, normalize, slerpAroundOrigin } from './vector.util';

const expectClose = (actual: Vec3, expected: Vec3) => actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index], 6));

describe('operações básicas', () => {
  it('produto vetorial segue a regra da mão direita', () => {
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(dot(cross([1, 2, 3], [4, 5, 6]), [1, 2, 3])).toBeCloseTo(0);
  });

  it('normalize devolve comprimento 1 mantendo a direção', () => {
    const unit = normalize([3, 0, 4]);
    expect(length(unit)).toBeCloseTo(1);
    expectClose(unit, [0.6, 0, 0.8]);
  });

  it('lerp vai de a até b', () => {
    expectClose(lerp([0, 0, 0], [2, 4, 6], 0.5), [1, 2, 3]);
  });
});

describe('slerpAroundOrigin', () => {
  it('começa em a e termina em b', () => {
    expectClose(slerpAroundOrigin([10, 0, 0], [0, 0, 20], 0), [10, 0, 0]);
    expectClose(slerpAroundOrigin([10, 0, 0], [0, 0, 20], 1), [0, 0, 20]);
  });

  it('entre pontos opostos nunca chega perto do horizonte (r = 1)', () => {
    for (let step = 0; step <= 20; step++) {
      expect(length(slerpAroundOrigin([15, 0, 0], [-30, 0, 0], step / 20))).toBeGreaterThan(14);
    }
  });

  it('interpola o raio em escala logarítmica', () => {
    expect(length(slerpAroundOrigin([10, 0, 0], [0, 40, 0], 0.5))).toBeCloseTo(20);
  });
});
