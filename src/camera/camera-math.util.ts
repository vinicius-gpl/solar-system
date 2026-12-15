// Camera geometry (pure): orbit and planet poses, looking around, blending and the screen basis.
import { smootherStep } from '../math/easing.util';
import type { Vec3 } from '../math/vector.type';
import { addScaled, cross, length, lerp, normalize, scale, slerpAroundOrigin } from '../math/vector.util';
import type { CameraBasis, CameraPose, PlanetFrame, PlanetLook } from './camera.type';
import { PLANET_VIEW } from './camera.data';

const WORLD_UP: Vec3 = [0, 1, 0];

/** Camera on a sphere around the hole, looking at it. */
export function orbitPose(azimuth: number, elevation: number, distance: number): CameraPose {
  const position: Vec3 = [
    distance * Math.cos(elevation) * Math.sin(azimuth),
    distance * Math.sin(elevation),
    distance * Math.cos(elevation) * Math.cos(azimuth),
  ];
  return { position, forward: normalize(scale(position, -1)) };
}

/** Azimuth, elevation and distance of a point, the inverse of `orbitPose`. */
export function orbitAngles(position: Vec3): { azimuth: number; elevation: number; distance: number } {
  const distance = length(position);
  return { azimuth: Math.atan2(position[0], position[2]), elevation: Math.asin(position[1] / distance), distance };
}

/** Turns a view direction by `yaw` around the vertical, then by `pitch` up or down. */
export function applyLook(forward: Vec3, yaw: number, pitch: number): Vec3 {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const turned: Vec3 = [forward[0] * cosYaw + forward[2] * sinYaw, forward[1], -forward[0] * sinYaw + forward[2] * cosYaw];
  const side = normalize(cross(turned, WORLD_UP));
  const lookUp = cross(side, turned);
  return normalize(addScaled(scale(turned, Math.cos(pitch)), lookUp, Math.sin(pitch)));
}

/**
 * Camera riding with a planet: above it, behind it and off to one side, so the planet's lit crescent shows at the
 * bottom like a horizon and the hole sits ahead.
 */
export function planetPose(planet: PlanetFrame, look: PlanetLook): CameraPose {
  const offset = planet.radius * look.zoom;
  const outward = normalize([planet.position[0], 0, planet.position[2]]);
  const alongOrbit: Vec3 = [-outward[2], 0, outward[0]];
  const behind = addScaled(planet.position, outward, offset * PLANET_VIEW.behind);
  const position = addScaled(addScaled(behind, alongOrbit, offset * PLANET_VIEW.side), WORLD_UP, offset * PLANET_VIEW.height);
  return { position, forward: applyLook(normalize(scale(position, -1)), look.yaw, look.pitch) };
}

/** Pose between `start` and `end` at `progress` (0..1), eased, going around the hole instead of through it. */
export function blendPoses(start: CameraPose, end: CameraPose, progress: number): CameraPose {
  const eased = smootherStep(progress);
  return {
    position: slerpAroundOrigin(start.position, end.position, eased),
    forward: normalize(lerp(start.forward, end.forward, eased)),
  };
}

/** Screen axes of a pose, rolled by `roll` radians around the view direction. */
export function cameraBasis(pose: CameraPose, roll: number): CameraBasis {
  const flatRight = normalize(cross(pose.forward, WORLD_UP));
  const flatUp = cross(flatRight, pose.forward);
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);
  return {
    ...pose,
    right: addScaled(scale(flatRight, cosRoll), flatUp, sinRoll),
    up: addScaled(scale(flatUp, cosRoll), flatRight, -sinRoll),
  };
}
