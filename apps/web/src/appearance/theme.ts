export type Appearance = 'light' | 'dark' | 'system';
export type PaletteId = 'concentus' | 'alto' | 'ossa';

export const appearanceKey = 'concentus.appearance';
export const defaultPalette: PaletteId = 'concentus';

export function parseAppearance(value: unknown): Appearance {
  return value === 'light' || value === 'dark' ? value : 'system';
}

/**
 * Future organization settings may nominate a registered preset for the active context.
 * CSS and custom color payloads are outside this contract. The three registered presets
 * ship complete, contrast-checked light and dark variants in tokens.css.
 */
export function resolvePalette(preset: unknown): PaletteId {
  return preset === 'alto' || preset === 'ossa' ? preset : defaultPalette;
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
