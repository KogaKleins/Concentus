import { acceptance } from '../../../../tests/acceptance.mjs';
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { palettes, parseAppearance, resolvePalette } from './theme.ts';

const appearance = acceptance.appearance.titles;

test(appearance.preferencias, () => {
  for (const mode of ['light', 'dark', 'system']) {
    assert.equal(parseAppearance(mode), mode);
  }
  for (const value of [null, undefined, 'inverse', {}, 1]) {
    assert.equal(parseAppearance(value), 'system');
  }
});

test(appearance.paleta, () => {
  assert.equal(resolvePalette('concentus'), 'concentus');
  assert.equal(resolvePalette('alto'), 'alto');
  assert.equal(resolvePalette('ossa'), 'ossa');
  for (const id of Object.keys(palettes)) assert.equal(resolvePalette(id), id);
  for (const value of [
    undefined,
    '__proto__',
    'constructor',
    'toString',
    'inexistente',
    { light: {}, dark: {} },
    { id: 'alto', css: 'valor arbitrário' },
  ]) {
    assert.equal(resolvePalette(value), 'concentus');
  }
  assert.equal(resolvePalette('alto'), 'alto');
});
