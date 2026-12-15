// Comparing camera focus values (pure).
import type { CameraFocus } from './camera.type';

/** True when both point at the same thing: the free orbit, or the same planet. */
export function sameFocus(first: CameraFocus, second: CameraFocus): boolean {
  if (first.kind === 'free' || second.kind === 'free') return first.kind === second.kind;
  return first.index === second.index;
}
