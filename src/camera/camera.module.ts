// The camera rig: free orbit around the hole or riding with a planet, smoothed by springs, with fling
// inertia and eased transitions between views.
import { Spring } from '../math/spring.module';
import type { Vec3 } from '../math/vector.type';
import { blendPoses, cameraBasis, orbitAngles, orbitPose, planetPose } from './camera-math.util';
import type { CameraBasis, CameraFocus, CameraPose, PlanetFrame } from './camera.type';
import { DRAG, LENS, ORBIT, PLANET_VIEW } from './camera.data';
import { sameFocus } from './focus.util';

/** Where the springs are heading: orbit angles and distance, and the zoom of the planet view. */
interface OrbitTarget {
  azimuth: number;
  elevation: number;
  distance: number;
  zoom: number;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Camera state and its per-frame update. Input calls `drag`/`fling`/`zoom`/`focusOn`; the loop calls `update`. */
export class CameraRig {
  private focus: CameraFocus = { kind: 'free' };
  private readonly target: OrbitTarget = { azimuth: 0, elevation: ORBIT.elevation, distance: ORBIT.distance, zoom: PLANET_VIEW.zoom };
  private readonly look = { yaw: 0, pitch: 0 };
  private readonly flingSpeed = { azimuth: 0, elevation: 0 };
  private readonly azimuth = new Spring(0, LENS.orbitStiffness);
  private readonly elevation = new Spring(ORBIT.elevation, LENS.orbitStiffness);
  private readonly distance = new Spring(ORBIT.distance, LENS.distanceStiffness);
  private readonly zoomLevel = new Spring(PLANET_VIEW.zoom, LENS.distanceStiffness);
  private readonly yaw = new Spring(0, LENS.lookStiffness);
  private readonly pitch = new Spring(0, LENS.lookStiffness);
  private transition: { from: CameraPose; progress: number } | null = null;
  private current: CameraPose = orbitPose(0, ORBIT.elevation, ORBIT.distance);
  private dragging = false;

  /** What the camera follows now. */
  get currentFocus(): CameraFocus {
    return this.focus;
  }

  /** Starts a drag: stops any fling and the idle drift. */
  startDrag(): void {
    this.dragging = true;
    this.flingSpeed.azimuth = this.flingSpeed.elevation = 0;
  }

  /** Drags by an angle: orbits the hole in free view, looks around in planet view. */
  drag(deltaAzimuth: number, deltaElevation: number): void {
    if (this.focus.kind === 'planet') {
      this.look.yaw += deltaAzimuth;
      this.look.pitch = clamp(this.look.pitch - deltaElevation, -PLANET_VIEW.maxPitch, PLANET_VIEW.maxPitch);
      return;
    }
    this.target.azimuth += deltaAzimuth;
    this.target.elevation = clamp(this.target.elevation + deltaElevation, ORBIT.minElevation, ORBIT.maxElevation);
  }

  /** Ends a drag; in free view the camera keeps turning at `speed` (rad/s) and slows down. */
  endDrag(speedAzimuth: number, speedElevation: number): void {
    this.dragging = false;
    if (this.focus.kind === 'planet') return;
    this.flingSpeed.azimuth = clamp(speedAzimuth, -DRAG.maxFlingAzimuth, DRAG.maxFlingAzimuth);
    this.flingSpeed.elevation = clamp(speedElevation, -DRAG.maxFlingElevation, DRAG.maxFlingElevation);
  }

  /** Moves closer (factor < 1) or further away (factor > 1). */
  zoom(factor: number): void {
    if (this.focus.kind === 'planet') {
      this.target.zoom = clamp(this.target.zoom * factor, PLANET_VIEW.minZoom, PLANET_VIEW.maxZoom);
      return;
    }
    this.target.distance = clamp(this.target.distance * factor, ORBIT.minDistance, ORBIT.maxDistance);
  }

  /** Switches what the camera follows, with an eased transition from where it is now. */
  focusOn(focus: CameraFocus): void {
    if (sameFocus(focus, this.focus)) return;
    this.transition = { from: this.current, progress: 0 };
    this.focus = focus;
    this.look.yaw = this.look.pitch = 0;
    this.flingSpeed.azimuth = this.flingSpeed.elevation = 0;
    if (focus.kind === 'free') this.resumeOrbitFrom(this.current.position);
  }

  /** Advances `deltaSeconds` seconds and returns the camera for this frame. */
  update(deltaSeconds: number, time: number, planets: readonly PlanetFrame[]): CameraBasis {
    this.advanceOrbit(deltaSeconds, time);
    this.yaw.step(this.look.yaw, deltaSeconds);
    this.pitch.step(this.look.pitch, deltaSeconds);
    this.zoomLevel.step(this.target.zoom, deltaSeconds);
    const wanted = this.wantedPose(planets);
    this.current = this.blendTransition(wanted, deltaSeconds);
    return cameraBasis(this.current, LENS.roll);
  }

  private advanceOrbit(deltaSeconds: number, time: number): void {
    if (!this.dragging && this.focus.kind === 'free') {
      this.target.azimuth += (ORBIT.drift + this.flingSpeed.azimuth) * deltaSeconds;
      this.target.elevation = clamp(
        this.target.elevation + this.flingSpeed.elevation * deltaSeconds,
        ORBIT.minElevation,
        ORBIT.maxElevation,
      );
      this.flingSpeed.azimuth *= Math.exp(-DRAG.flingDecayAzimuth * deltaSeconds);
      this.flingSpeed.elevation *= Math.exp(-DRAG.flingDecayElevation * deltaSeconds);
    }
    const breath = ORBIT.breathAmplitude * Math.sin(time * ORBIT.breathRate);
    this.azimuth.step(this.target.azimuth, deltaSeconds);
    this.elevation.step(this.target.elevation + breath, deltaSeconds);
    this.distance.step(this.target.distance, deltaSeconds);
  }

  private wantedPose(planets: readonly PlanetFrame[]): CameraPose {
    if (this.focus.kind === 'free') return orbitPose(this.azimuth.value, this.elevation.value, this.distance.value);
    const planet = planets[this.focus.index];
    return planetPose(planet, { zoom: this.zoomLevel.value, yaw: this.yaw.value, pitch: this.pitch.value });
  }

  private blendTransition(wanted: CameraPose, deltaSeconds: number): CameraPose {
    if (!this.transition) return wanted;
    this.transition.progress = Math.min(1, this.transition.progress + deltaSeconds / LENS.transitionSeconds);
    const pose = blendPoses(this.transition.from, wanted, this.transition.progress);
    if (this.transition.progress >= 1) this.transition = null;
    return pose;
  }

  // Back to the free orbit from wherever the camera is, so the orbit springs start there without a jump.
  private resumeOrbitFrom(position: Vec3): void {
    const angles = orbitAngles(position);
    this.target.azimuth = angles.azimuth;
    this.target.elevation = clamp(angles.elevation, ORBIT.minElevation, ORBIT.maxElevation);
    this.target.distance = clamp(angles.distance, ORBIT.minDistance, ORBIT.maxDistance);
    this.azimuth.snap(this.target.azimuth);
    this.elevation.snap(this.target.elevation);
    this.distance.snap(this.target.distance);
  }
}
