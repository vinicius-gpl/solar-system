// Pure 3D vector math.
import type { Vec3 } from './vector.type';

/** Dot product. */
export function dot(first: Vec3, second: Vec3): number {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

/** Cross product first × second. */
export function cross(first: Vec3, second: Vec3): Vec3 {
  return [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
}

/** Euclidean length. */
export function length(vector: Vec3): number {
  return Math.hypot(vector[0], vector[1], vector[2]);
}

/** The same direction with length 1. */
export function normalize(vector: Vec3): Vec3 {
  const size = length(vector);
  return [vector[0] / size, vector[1] / size, vector[2] / size];
}

/** base + offset · factor. */
export function addScaled(base: Vec3, offset: Vec3, factor: number): Vec3 {
  return [base[0] + offset[0] * factor, base[1] + offset[1] * factor, base[2] + offset[2] * factor];
}

/** vector · factor. */
export function scale(vector: Vec3, factor: number): Vec3 {
  return [vector[0] * factor, vector[1] * factor, vector[2] * factor];
}

/** Linear interpolation from `start` (progress 0) to `end` (progress 1). */
export function lerp(start: Vec3, end: Vec3, progress: number): Vec3 {
  return addScaled(start, addScaled(end, start, -1), progress);
}

/**
 * Interpolates two points around the origin in spherical coordinates: the radius on a log scale and the
 * direction by slerp. A straight line between opposite points would cross the event horizon.
 */
export function slerpAroundOrigin(start: Vec3, end: Vec3, progress: number): Vec3 {
  const startRadius = length(start);
  const radius = startRadius * (length(end) / startRadius) ** progress;
  const startDir = normalize(start);
  let endDir = normalize(end);
  if (dot(startDir, endDir) < -0.999) endDir = normalize(addScaled(endDir, [0, 1, 0], 0.2));
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(startDir, endDir))));
  if (angle < 1e-5) return scale(startDir, radius);
  const startWeight = Math.sin((1 - progress) * angle) / Math.sin(angle);
  const endWeight = Math.sin(progress * angle) / Math.sin(angle);
  return scale(addScaled(scale(startDir, startWeight), endDir, endWeight), radius);
}
