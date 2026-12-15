// The black hole renderer: owns the WebGL2 context, the program and its uniforms, and draws one
// full-screen triangle per frame.
import type { CameraBasis } from '../camera/camera.type';
import type { Vec3 } from '../math/vector.type';
import type { Planet } from '../scene/planet.type';
import { createProgram } from './gl-program.util';
import { RenderError } from './render-error.module';
import { FRAGMENT_SHADER_SOURCE, VERTEX_SHADER_SOURCE } from './shader-source.data';

/** The scene that never changes: planet colours and Saturn's ring. */
export interface StaticScene {
  readonly planets: readonly Planet[];
  readonly ringedPlanetIndex: number;
  readonly ringNormal: Vec3;
  readonly focal: number;
}

/** What changes every frame. */
export interface RenderFrame {
  /** Seconds since start (wrapped: only drives grain and dithering). */
  readonly time: number;
  /** Accumulated disk turns at r = 1. */
  readonly spin: number;
  readonly camera: CameraBasis;
  readonly planetPositions: readonly Vec3[];
}

const UNIFORMS = [
  'uResolution',
  'uTime',
  'uSpin',
  'uFocal',
  'uCamPos',
  'uCamRot',
  'uPlanets',
  'uColors',
  'uRingNormal',
  'uRingPlanet',
] as const;
type UniformName = (typeof UNIFORMS)[number];

const MAX_DEVICE_PIXEL_RATIO = 1.5;

/** Draws the scene on `canvas`; throws RenderError when WebGL2 or the shader is not available. */
export class BlackHoleRenderer {
  private readonly context: WebGL2RenderingContext;
  private readonly uniforms: Readonly<Record<UniformName, WebGLUniformLocation | null>>;
  private readonly radii: Float32Array;
  private readonly planetData: Float32Array;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    scene: StaticScene,
  ) {
    const context = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!context) throw new RenderError('webgl2-unavailable');
    this.context = context;
    const program = createProgram(context, VERTEX_SHADER_SOURCE, FRAGMENT_SHADER_SOURCE);
    context.useProgram(program);
    context.bindVertexArray(context.createVertexArray());
    this.uniforms = Object.fromEntries(UNIFORMS.map((name) => [name, context.getUniformLocation(program, name)])) as Record<
      UniformName,
      WebGLUniformLocation | null
    >;
    this.radii = new Float32Array(scene.planets.map((planet) => planet.radius));
    this.planetData = new Float32Array(scene.planets.length * 4);
    this.uploadStaticScene(scene);
  }

  /** Matches the drawing buffer to the window at `renderScale` of the device resolution. */
  resize(renderScale: number): void {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO) * renderScale;
    this.canvas.width = Math.max(1, Math.round(window.innerWidth * ratio));
    this.canvas.height = Math.max(1, Math.round(window.innerHeight * ratio));
    this.context.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.context.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
  }

  /** Draws one frame. */
  draw(frame: RenderFrame): void {
    const { context, uniforms } = this;
    const { camera } = frame;
    frame.planetPositions.forEach((position, index) => this.planetData.set([...position, this.radii[index]], index * 4));
    context.uniform1f(uniforms.uTime, frame.time);
    context.uniform1f(uniforms.uSpin, frame.spin);
    context.uniform3fv(uniforms.uCamPos, camera.position);
    context.uniformMatrix3fv(uniforms.uCamRot, false, [...camera.right, ...camera.up, ...camera.forward]);
    context.uniform4fv(uniforms.uPlanets, this.planetData);
    context.drawArrays(context.TRIANGLES, 0, 3);
  }

  private uploadStaticScene(scene: StaticScene): void {
    const { context, uniforms } = this;
    context.uniform3fv(
      uniforms.uColors,
      scene.planets.flatMap((planet) => [...planet.color]),
    );
    context.uniform3fv(uniforms.uRingNormal, scene.ringNormal);
    context.uniform1i(uniforms.uRingPlanet, scene.ringedPlanetIndex);
    context.uniform1f(uniforms.uFocal, scene.focal);
  }
}
