export type Appearance = 'light' | 'dark' | 'system';
export const palettes = {
  concentus: 'Concentus',
  alto: 'Alto',
  ossa: 'OSSA',
} as const;
export type PaletteId = keyof typeof palettes;

export const appearanceKey = 'concentus.appearance';
export const defaultPalette: PaletteId = 'concentus';

export function parseAppearance(value: unknown): Appearance {
  return value === 'light' || value === 'dark' ? value : 'system';
}

/**
 * Future organization settings may nominate a registered preset for the active context.
 * CSS and custom color payloads are outside this contract. Each registered preset has
 * contrast-checked light and dark variants in the palette CSS.
 */
function isPaletteId(preset: unknown): preset is PaletteId {
  return typeof preset === 'string' && Object.hasOwn(palettes, preset);
}

export function resolvePalette(preset: unknown): PaletteId {
  return isPaletteId(preset) ? preset : defaultPalette;
}

export function readAppearance(): Appearance {
  try {
    return parseAppearance(localStorage.getItem(appearanceKey));
  } catch {
    return 'system';
  }
}

export function storeAppearance(preference: Appearance): void {
  try {
    localStorage.setItem(appearanceKey, preference);
  } catch {
    // The active tab still applies the selection when storage is unavailable.
  }
}

export function applyAppearance(preference: Appearance, systemDark: boolean): void {
  document.documentElement.dataset.mode =
    preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;
}
