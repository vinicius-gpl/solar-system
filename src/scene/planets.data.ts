// The solar system around the black hole. Distances in Schwarzschild radii: the accretion disk runs from
// 3 (the ISCO) to 14, so every orbit sits outside it.
import { normalize } from '../math/vector.util';
import type { Vec3 } from '../math/vector.type';
import type { Planet } from './planet.type';

/** The eight planets, from the innermost out. */
export const PLANETS: readonly Planet[] = [
  { name: 'Mercúrio', orbit: 18, radius: 0.25, color: [0.62, 0.58, 0.54] },
  { name: 'Vênus', orbit: 22, radius: 0.4, color: [0.9, 0.75, 0.48] },
  { name: 'Terra', orbit: 26, radius: 0.42, color: [0.3, 0.55, 0.95] },
  { name: 'Marte', orbit: 30, radius: 0.32, color: [0.85, 0.38, 0.22] },
  { name: 'Júpiter', orbit: 38, radius: 1.3, color: [0.85, 0.66, 0.47] },
  { name: 'Saturno', orbit: 46, radius: 1.05, color: [0.9, 0.81, 0.57] },
  { name: 'Urano', orbit: 54, radius: 0.7, color: [0.56, 0.85, 0.88] },
  { name: 'Netuno', orbit: 62, radius: 0.68, color: [0.26, 0.4, 0.85] },
];

/** Index of the planet that has a ring (Saturn). */
export const RINGED_PLANET_INDEX = 5;

/** Normal of Saturn's ring plane (tilted so the ring reads as an ellipse). */
export const RING_NORMAL: Vec3 = normalize([0.35, 1, 0.2]);

/** Seconds the innermost planet takes for one orbit; the others follow Kepler's third law. */
export const INNER_ORBIT_SECONDS = 20;
