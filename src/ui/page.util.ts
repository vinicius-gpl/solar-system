// The page itself: a black, non-scrolling body with one full-screen canvas.
import { THEME } from './theme.data';

/** Styles the body and appends the full-screen canvas the renderer draws on. */
export function createFullscreenCanvas(): HTMLCanvasElement {
  Object.assign(document.body.style, { margin: '0', overflow: 'hidden', background: THEME.void });
  const canvas = document.createElement('canvas');
  Object.assign(canvas.style, { display: 'block', width: '100vw', height: '100vh', touchAction: 'none', cursor: 'grab' });
  document.body.appendChild(canvas);
  return canvas;
}
