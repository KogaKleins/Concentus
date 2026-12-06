import { expect, test } from 'vitest';
import { parseAppearance, resolvePalette } from './theme';

test('ORG-001.12 — catálogo e fallback preservam o modo da conta', () => {
  for (const mode of ['light', 'dark', 'system']) {
    expect(parseAppearance(mode)).toBe(mode);
    expect(resolvePalette(null)).toBe('concentus');
    expect(resolvePalette('inválido')).toBe('concentus');
    for (const palette of ['concentus', 'alto', 'ossa'])
      expect(resolvePalette(palette)).toBe(palette);
  }
});
