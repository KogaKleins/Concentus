import assert from 'node:assert/strict';
import { test } from 'node:test';
import { palettes, parseAppearance, resolvePalette } from './theme.ts';

test('FND-001.8 — preferências explícitas e fallback para sistema', () => {
  for (const mode of ['light', 'dark', 'system']) {
    assert.equal(parseAppearance(mode), mode);
  }
  for (const value of [null, undefined, 'inverse', {}, 1]) {
    assert.equal(parseAppearance(value), 'system');
  }
});

test('FND-001.11 — preset válido e fallback sem carregar estilos de outro contexto', () => {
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
