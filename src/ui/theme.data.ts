// Colour tokens of the page chrome (the image itself is coloured in the shader).

/** Page and overlay colours. */
export const THEME = {
  void: '#040404', // design-allow: page background behind the canvas, matches the shader's VOID
  text: '#ece9e2', // design-allow: overlay text
  surface: 'rgba(10, 10, 10, 0.55)', // design-allow: translucent button background
  surfaceActive: 'rgba(235, 228, 214, 0.92)', // design-allow: selected button background
  textActive: '#0a0a0a', // design-allow: selected button text
  border: 'rgba(255, 255, 255, 0.18)', // design-allow: hairline button border
} as const;

/** Font stack of the overlay. */
export const FONT = '13px system-ui, sans-serif';
