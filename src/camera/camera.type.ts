// Camera shapes shared by the rig, the input and the renderer.
import type { Vec3 } from '../math/vector.type';

/** Where the camera is and where it looks. */
export interface CameraPose {
  readonly position: Vec3;
  readonly forward: Vec3;
}

/** A full camera frame: the pose plus the screen axes (after roll). */
export interface CameraBasis extends CameraPose {
  readonly right: Vec3;
  readonly up: Vec3;
}

/** A planet as the camera needs it this frame. */
export interface PlanetFrame {
  readonly position: Vec3;
  readonly radius: number;
}

/** How the camera rides a planet: offset in planet radii, and where it looks relative to the hole. */
export interface PlanetLook {
  readonly zoom: number;
  readonly yaw: number;
  readonly pitch: number;
}

/** What the camera follows: the free orbit around the hole, or one planet by index. */
export type CameraFocus = { readonly kind: 'free' } | { readonly kind: 'planet'; readonly index: number };
