// Row of buttons at the bottom of the screen: the free view and one per planet.
import type { CameraFocus } from '../camera/camera.type';
import { sameFocus } from '../camera/focus.util';
import { FONT, THEME } from './theme.data';

/** One choice in the picker. */
export interface ViewOption {
  readonly label: string;
  readonly focus: CameraFocus;
}

/** Inputs of the picker, split into data and events. */
export interface ViewPickerProps {
  readonly data: { readonly options: readonly ViewOption[] };
  readonly events: { readonly onSelect: (focus: CameraFocus) => void };
}

/** Handle to update the picker after it is mounted. */
export interface ViewPicker {
  /** Highlights the button of `focus`. */
  setActive(focus: CameraFocus): void;
}

const BAR_STYLE = {
  position: 'fixed',
  left: '50%',
  bottom: '16px',
  transform: 'translateX(-50%)',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: '6px',
  width: 'max-content',
  maxWidth: 'calc(100% - 32px)',
  font: FONT,
} as const;

const BUTTON_STYLE = {
  padding: '6px 12px',
  borderRadius: '999px',
  border: `1px solid ${THEME.border}`,
  cursor: 'pointer',
  backdropFilter: 'blur(6px)',
  font: 'inherit',
} as const;

/** Mounts the picker on the page; the key shortcut of each button is its position (0 = free view). */
export function mountViewPicker({ data, events }: ViewPickerProps): ViewPicker {
  const bar = document.createElement('nav');
  Object.assign(bar.style, BAR_STYLE);
  const buttons = data.options.map((option, key) => {
    const button = document.createElement('button');
    button.textContent = option.label;
    button.title = `${option.label} (tecla ${key})`;
    Object.assign(button.style, BUTTON_STYLE);
    button.addEventListener('click', () => events.onSelect(option.focus));
    bar.appendChild(button);
    return { button, focus: option.focus };
  });
  document.body.appendChild(bar);

  const setActive = (focus: CameraFocus): void => {
    for (const { button, focus: own } of buttons) {
      const active = sameFocus(own, focus);
      button.style.background = active ? THEME.surfaceActive : THEME.surface;
      button.style.color = active ? THEME.textActive : THEME.text;
    }
  };
  return { setActive };
}
