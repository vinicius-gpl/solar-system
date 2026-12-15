// Mola criticamente amortecida: converge sem passar do alvo e não depende da taxa de quadros.
import { describe, expect, it } from 'vitest';
import { Spring } from './spring.module';

const run = (spring: Spring, target: number, seconds: number, steps: number) => {
  for (let step = 0; step < steps; step++) spring.step(target, seconds / steps);
  return spring.value;
};

describe('Spring', () => {
  it('chega ao alvo sem ultrapassar', () => {
    const spring = new Spring(0, 4);
    let peak = 0;
    for (let step = 0; step < 300; step++) {
      spring.step(1, 1 / 60);
      peak = Math.max(peak, spring.value);
    }
    expect(spring.value).toBeCloseTo(1, 3);
    expect(peak).toBeLessThanOrEqual(1);
  });

  it('dá o mesmo resultado a 30 e a 144 quadros por segundo', () => {
    expect(run(new Spring(0, 3), 5, 1, 30)).toBeCloseTo(run(new Spring(0, 3), 5, 1, 144), 6);
  });

  it('snap pula para o valor e zera a velocidade', () => {
    const spring = new Spring(0, 3);
    spring.step(10, 0.1);
    spring.snap(2);
    expect(spring.value).toBe(2);
    expect(spring.velocity).toBe(0);
  });
});
