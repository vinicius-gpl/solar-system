// Comparação de foco da câmera.
import { describe, expect, it } from 'vitest';
import { sameFocus } from './focus.util';

describe('sameFocus', () => {
  it('livre só é igual a livre', () => {
    expect(sameFocus({ kind: 'free' }, { kind: 'free' })).toBe(true);
    expect(sameFocus({ kind: 'free' }, { kind: 'planet', index: 0 })).toBe(false);
  });

  it('planetas comparam pelo índice', () => {
    expect(sameFocus({ kind: 'planet', index: 2 }, { kind: 'planet', index: 2 })).toBe(true);
    expect(sameFocus({ kind: 'planet', index: 2 }, { kind: 'planet', index: 3 })).toBe(false);
  });
});
