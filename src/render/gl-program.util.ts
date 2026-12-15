// Compiling and linking a WebGL2 program, with typed errors.
import { RenderError } from './render-error.module';

/** Compiles both shaders and links them; throws RenderError with the driver log on failure. */
export function createProgram(context: WebGL2RenderingContext, vertexSource: string, fragmentSource: string): WebGLProgram {
  const program = context.createProgram();
  context.attachShader(program, compileShader(context, context.VERTEX_SHADER, vertexSource));
  context.attachShader(program, compileShader(context, context.FRAGMENT_SHADER, fragmentSource));
  context.linkProgram(program);
  if (!context.getProgramParameter(program, context.LINK_STATUS))
    throw new RenderError('program-link', context.getProgramInfoLog(program) ?? '');
  return program;
}

function compileShader(context: WebGL2RenderingContext, type: GLenum, source: string): WebGLShader {
  const shader = context.createShader(type);
  if (!shader) throw new RenderError('shader-compile', 'createShader returned null');
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS))
    throw new RenderError('shader-compile', context.getShaderInfoLog(shader) ?? '');
  return shader;
}
