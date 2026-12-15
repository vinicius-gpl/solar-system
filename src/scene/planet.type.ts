// Shape of a planet in the scene.

/** Linear RGB, each channel in 0..1. */
export type Rgb = readonly [number, number, number];

/** A planet on a circular orbit in the disk plane (y = 0). */
export interface Planet {
  /** Name shown on its button. */
  readonly name: string;
  /** Orbit radius, in Schwarzschild radii. */
  readonly orbit: number;
  /** Sphere radius, in Schwarzschild radii. */
  readonly radius: number;
  /** Base colour of its surface. */
  readonly color: Rgb;
}
