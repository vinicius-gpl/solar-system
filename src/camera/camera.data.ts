// Camera tuning. Angles in radians, distances in Schwarzschild radii.

const DEG = Math.PI / 180;

/** The free orbit around the black hole. */
export const ORBIT = {
  /** Starting distance from the hole. */
  distance: 15.5,
  minDistance: 4,
  maxDistance: 120,
  /** Starting height above the disk plane: a little above, the classic framing. */
  elevation: 8 * DEG,
  minElevation: -60 * DEG,
  maxElevation: 75 * DEG,
  /** Slow idle turn when nobody is dragging (rad/s). */
  drift: 0.8 * DEG,
  /** Amplitude and rate of the slow up-and-down "breathing". */
  breathAmplitude: 0.5 * DEG,
  breathRate: 0.23,
} as const;

/** The view riding along with a planet. */
export const PLANET_VIEW = {
  /** Starting camera offset, in planet radii. */
  zoom: 4,
  minZoom: 1.6,
  maxZoom: 40,
  /** Height of the camera above the planet, as a fraction of the offset: the planet shows as a horizon. */
  height: 0.35,
  /** How far behind the planet (away from the hole) and to its side the camera sits, as fractions of the offset.
   * Straight behind it would only see the night side; off to the side the lit crescent shows. */
  behind: 0.6,
  side: 0.35,
  /** Largest look-up/look-down angle while looking around. */
  maxPitch: 1.3,
} as const;

/** Shared lens and motion settings. */
export const LENS = {
  /** Focal length in screen heights (≈ 49° vertical field of view). */
  focal: 1.1,
  /** Slight cinematic roll. */
  roll: -4.5 * DEG,
  /** Seconds a switch between views takes. */
  transitionSeconds: 2.5,
  /** Spring stiffness for orbit angles, distance and looking around. */
  orbitStiffness: 3,
  distanceStiffness: 4,
  lookStiffness: 5,
} as const;

/** Drag feel: sensitivity and the fling (inertia) when the pointer lets go mid-drag. */
export const DRAG = {
  /** Radians per pixel at a 360 px wide screen (scaled by width). */
  sensitivity: 2.6,
  /** Vertical drags are a little gentler. */
  verticalFactor: 0.7,
  /** A pause longer than this before letting go means no fling (ms). */
  flingWindowMs: 90,
  maxFlingAzimuth: 2.2,
  maxFlingElevation: 0.8,
  /** Exponential decay of the fling (1/s). */
  flingDecayAzimuth: 2.4,
  flingDecayElevation: 3,
} as const;
