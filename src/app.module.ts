// Wires the scene, the camera, the input, the picker and the renderer, and runs the frame loop.
import { CameraRig } from './camera/camera.module';
import type { CameraFocus, PlanetFrame } from './camera/camera.type';
import { LENS } from './camera/camera.data';
import { bindPointerInput, bindViewKeys } from './input/pointer-input.module';
import { AdaptiveResolution } from './render/resolution.module';
import { BlackHoleRenderer } from './render/renderer.module';
import { planetPosition, randomPhases } from './scene/orbits.util';
import { PLANETS, RING_NORMAL, RINGED_PLANET_INDEX } from './scene/planets.data';
import { createFullscreenCanvas } from './ui/page.util';
import { mountViewPicker, type ViewOption } from './ui/view-picker.component';

/** Disk turns per second at r = 1 (the inner edge goes round in ~9 s). */
const DISK_SPIN_RATE = 0.55;
/** Wrap points that keep float32 precise in long sessions. */
const SPIN_WRAP = 2000;
const SPIN_WRAP_STEP = 1997;
const TIME_WRAP = 600;
/** Longest step the simulation takes, so a stalled tab does not jump. */
const MAX_FRAME_SECONDS = 0.1;
/** Label of the free-orbit button. */
const FREE_VIEW_LABEL = 'Livre';

/** Builds the page and starts rendering. Throws RenderError when WebGL2 or the shader fails. */
export function startApp(): void {
  const canvas = createFullscreenCanvas();
  const renderer = new BlackHoleRenderer(canvas, {
    planets: PLANETS,
    ringedPlanetIndex: RINGED_PLANET_INDEX,
    ringNormal: RING_NORMAL,
    focal: LENS.focal,
  });
  const resolution = new AdaptiveResolution();
  const rig = new CameraRig();
  const picker = mountViewPicker({ data: { options: viewOptions() }, events: { onSelect: select } });

  function select(focus: CameraFocus): void {
    rig.focusOn(focus);
    picker.setActive(rig.currentFocus);
  }

  picker.setActive(rig.currentFocus);
  bindPointerInput(canvas, rig);
  bindViewKeys(PLANETS.length, select);
  renderer.resize(resolution.scale);
  window.addEventListener('resize', () => renderer.resize(resolution.scale));
  runLoop(renderer, resolution, rig);
}

function viewOptions(): ViewOption[] {
  return [
    { label: FREE_VIEW_LABEL, focus: { kind: 'free' } },
    ...PLANETS.map((planet, index): ViewOption => ({ label: planet.name, focus: { kind: 'planet', index } })),
  ];
}

function runLoop(renderer: BlackHoleRenderer, resolution: AdaptiveResolution, rig: CameraRig): void {
  const phases = randomPhases(PLANETS.length);
  const clock = { last: 0, time: 0, spin: 3 };

  const frame = (now: number): void => {
    const frameMs = clock.last ? now - clock.last : 1000 / 60;
    const deltaSeconds = Math.min(frameMs / 1000, MAX_FRAME_SECONDS);
    clock.last = now;
    clock.time += deltaSeconds;
    clock.spin += deltaSeconds * DISK_SPIN_RATE;
    if (clock.spin > SPIN_WRAP) clock.spin -= SPIN_WRAP_STEP;
    if (resolution.record(frameMs)) renderer.resize(resolution.scale);

    const planetPositions = PLANETS.map((planet, index) => planetPosition(planet, phases[index], clock.time));
    const planets: PlanetFrame[] = planetPositions.map((position, index) => ({ position, radius: PLANETS[index].radius }));
    const camera = rig.update(deltaSeconds, clock.time, planets);
    renderer.draw({ time: clock.time % TIME_WRAP, spin: clock.spin, camera, planetPositions });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
