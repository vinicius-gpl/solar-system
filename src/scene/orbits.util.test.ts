// Órbitas (puro): terceira lei de Kepler, posição no plano do disco e fases iniciais.
import { describe, expect, it } from 'vitest';
import { length } from '../math/vector.util';
import { angularSpeed, planetPosition, randomPhases } from './orbits.util';
import { INNER_ORBIT_SECONDS, PLANETS } from './planets.data';

describe('angularSpeed', () => {
  it('o planeta mais interno dá uma volta em INNER_ORBIT_SECONDS', () => {
    expect((Math.PI * 2) / angularSpeed(PLANETS[0].orbit)).toBeCloseTo(INNER_ORBIT_SECONDS);
  });

  it('segue ω ∝ r^-1.5: o dobro do raio gira 2^1.5 vezes mais devagar', () => {
    expect(angularSpeed(20) / angularSpeed(40)).toBeCloseTo(2 ** 1.5);
  });
});

describe('planetPosition', () => {
  it('fica no plano do disco, no raio da órbita', () => {
    const position = planetPosition(PLANETS[2], 1.2, 37);
    expect(position[1]).toBe(0);
    expect(length(position)).toBeCloseTo(PLANETS[2].orbit);
  });

  it('todas as órbitas ficam fora do disco de acreção (r > 14)', () => {
    for (const planet of PLANETS) expect(planet.orbit - planet.radius).toBeGreaterThan(14);
  });
});

describe('randomPhases', () => {
  it('uma fase por planeta, entre 0 e 2π', () => {
    const phases = randomPhases(8, () => 0.5);
    expect(phases).toHaveLength(8);
    phases.forEach((phase) => expect(phase).toBeCloseTo(Math.PI));
  });
});
