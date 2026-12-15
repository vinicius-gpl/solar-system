// Pointer, wheel and keyboard input for the camera: drag to orbit or look around, release mid-drag to fling,
// wheel or pinch to zoom, number keys to pick a view.
import type { CameraRig } from '../camera/camera.module';
import type { CameraFocus } from '../camera/camera.type';
import { DRAG } from '../camera/camera.data';

/** Last pointer sample of a drag, and its smoothed angular speed (rad/s). */
interface DragTrack {
  x: number;
  y: number;
  time: number;
  speedAzimuth: number;
  speedElevation: number;
}

const WHEEL_ZOOM_RATE = 0.001;
const SPEED_SMOOTHING = 0.4;
const MIN_SAMPLE_MS = 8;
const MIN_SCREEN_WIDTH = 360;

/** Wires drag, fling and zoom on `canvas` to `rig`. */
export function bindPointerInput(canvas: HTMLCanvasElement, rig: CameraRig): void {
  const pointers = new Map<number, { x: number; y: number }>();
  let track: DragTrack | null = null;
  let pinchDistance = 0;

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    track = pointers.size === 1 ? startTrack(event, rig) : null;
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      pinchDistance = pinch(pointers, pinchDistance, rig);
      return;
    }
    if (track) moveTrack(track, event, rig);
  });

  const release = (event: PointerEvent): void => {
    pointers.delete(event.pointerId);
    pinchDistance = 0;
    if (!track || pointers.size > 0) return;
    const moving = performance.now() - track.time < DRAG.flingWindowMs;
    rig.endDrag(moving ? track.speedAzimuth : 0, moving ? track.speedElevation : 0);
    track = null;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (event) => onWheel(event, rig), { passive: false });
}

/** Number keys pick a view: 0 is the free orbit, 1..n the planets. */
export function bindViewKeys(planetCount: number, onSelect: (focus: CameraFocus) => void): void {
  window.addEventListener('keydown', (event) => {
    const key = Number(event.key);
    if (!Number.isInteger(key) || key < 0 || key > planetCount) return;
    onSelect(key === 0 ? { kind: 'free' } : { kind: 'planet', index: key - 1 });
  });
}

function startTrack(event: PointerEvent, rig: CameraRig): DragTrack {
  rig.startDrag();
  return { x: event.clientX, y: event.clientY, time: performance.now(), speedAzimuth: 0, speedElevation: 0 };
}

function moveTrack(track: DragTrack, event: PointerEvent, rig: CameraRig): void {
  const now = performance.now();
  const sensitivity = DRAG.sensitivity / Math.max(MIN_SCREEN_WIDTH, window.innerWidth);
  const deltaAzimuth = -(event.clientX - track.x) * sensitivity;
  const deltaElevation = (event.clientY - track.y) * sensitivity * DRAG.verticalFactor;
  const seconds = Math.max(MIN_SAMPLE_MS, now - track.time) / 1000;
  rig.drag(deltaAzimuth, deltaElevation);
  track.speedAzimuth += (deltaAzimuth / seconds - track.speedAzimuth) * SPEED_SMOOTHING;
  track.speedElevation += (deltaElevation / seconds - track.speedElevation) * SPEED_SMOOTHING;
  track.x = event.clientX;
  track.y = event.clientY;
  track.time = now;
}

// Two fingers: the change in their distance zooms. Returns the new distance.
function pinch(pointers: Map<number, { x: number; y: number }>, previous: number, rig: CameraRig): number {
  const [firstPointer, secondPointer] = [...pointers.values()];
  const distance = Math.hypot(firstPointer.x - secondPointer.x, firstPointer.y - secondPointer.y);
  if (previous) rig.zoom(previous / distance);
  return distance;
}

function onWheel(event: WheelEvent, rig: CameraRig): void {
  event.preventDefault();
  rig.zoom(Math.exp(event.deltaY * WHEEL_ZOOM_RATE));
}
