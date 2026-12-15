// Shader sources. GLSL has no imports, so the fragment shader is its chunks joined in dependency order.
import diskChunk from './shaders/disk.glsl?raw';
import geodesicChunk from './shaders/geodesic.glsl?raw';
import headerChunk from './shaders/header.glsl?raw';
import mainChunk from './shaders/main.glsl?raw';
import noiseChunk from './shaders/noise.glsl?raw';
import planetsChunk from './shaders/planets.glsl?raw';
import skyChunk from './shaders/sky.glsl?raw';

/** Full-screen triangle made from gl_VertexID alone (no buffers). */
export const VERTEX_SHADER_SOURCE = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** The black hole ray tracer. The header must come first: it holds `#version`. */
export const FRAGMENT_SHADER_SOURCE = [headerChunk, noiseChunk, diskChunk, skyChunk, planetsChunk, geodesicChunk, mainChunk].join('\n');
