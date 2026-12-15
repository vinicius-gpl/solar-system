// Easing curves for camera transitions (pure).

/** Clamps a value into [0, 1]. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Smootherstep: zero velocity and acceleration at both ends. */
export function smootherStep(progress: number): number {
  const clamped = clamp01(progress);
  return clamped * clamped * clamped * (clamped * (clamped * 6 - 15) + 10);
}
