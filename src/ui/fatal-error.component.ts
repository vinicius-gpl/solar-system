// Full-screen message when the app cannot start, instead of a silent black page.
import { RenderError } from '../render/render-error.module';
import { FONT, THEME } from './theme.data';

/** Shows what went wrong and what to do; the driver log, if any, goes to the console. */
export function showFatalError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof RenderError && error.detail) console.error(`[${error.code}]`, error.detail);
  else console.error(error);

  const panel = document.createElement('p');
  panel.textContent = message;
  Object.assign(panel.style, {
    position: 'fixed',
    inset: '0',
    margin: 'auto',
    height: 'fit-content',
    maxWidth: 'min(480px, calc(100% - 32px))',
    color: THEME.text,
    font: FONT,
    lineHeight: '1.5',
    textAlign: 'center',
  });
  document.body.appendChild(panel);
}
