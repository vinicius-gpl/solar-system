// Circular Keplerian orbits in the disk plane (pure).
import type { Vec3 } from '../math/vector.type';
import type { Planet } from './planet.type';
import { INNER_ORBIT_SECONDS, PLANETS } from './planets.data';

/** Kepler's third law, ω ∝ r^-1.5, scaled so the innermost orbit takes INNER_ORBIT_SECONDS. */
export function angularSpeed(orbit: number): number {
  const innermost = PLANETS[0].orbit;
  return ((Math.PI * 2) / INNER_ORBIT_SECONDS) * (innermost / orbit) ** 1.5;
}

/** Where `planet` is at `time` seconds, starting from angle `phase`. Orbits run counter-clockwise seen from +y. */
export function planetPosition(planet: Planet, phase: number, time: number): Vec3 {
  const angle = phase + angularSpeed(planet.orbit) * time;
  return [Math.cos(angle) * planet.orbit, 0, Math.sin(angle) * planet.orbit];
}

/** One random starting angle per planet. */
export function randomPhases(count: number, random: () => number = Math.random): number[] {
  return Array.from({ length: count }, () => random() * Math.PI * 2);
}
