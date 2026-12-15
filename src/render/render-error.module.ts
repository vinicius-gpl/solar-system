// Typed rendering errors. Each message says what happened and what to do about it.

/** Why the renderer could not start. */
export type RenderErrorCode = 'webgl2-unavailable' | 'shader-compile' | 'program-link';

const MESSAGES: Readonly<Record<RenderErrorCode, string>> = {
  'webgl2-unavailable':
    'Este navegador não oferece WebGL2. Use um Chrome, Edge, Firefox ou Safari atualizado com aceleração de hardware ligada.',
  'shader-compile': 'O shader não compilou nesta GPU. Abra o console (F12) para ver o log do driver.',
  'program-link': 'O programa WebGL não ligou nesta GPU. Abra o console (F12) para ver o log do driver.',
};

/** A failure to start the renderer; `detail` carries the driver's log when there is one. */
export class RenderError extends Error {
  readonly code: RenderErrorCode;
  readonly detail: string;

  constructor(code: RenderErrorCode, detail = '') {
    super(MESSAGES[code]);
    this.name = 'RenderError';
    this.code = code;
    this.detail = detail;
  }
}
