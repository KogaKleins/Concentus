import { acceptance } from '../../../../tests/acceptance.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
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

test(appearance.compatibility, () => {
  const files = Object.keys(palettes).map((palette) => `./palettes/${palette}.css`);
  const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
  const rules = files.map(read).join('').replace(/\s+/g, '');
  const reference = '1e4667ec62d7b3d0fc94cc6871eb791690793777c961e469e7c92f5faf69e0a1';
  assert.equal(createHash('sha256').update(rules).digest('hex'), reference);
  const imports = [...read('../styles.css').matchAll(/@import '.\/appearance\/(.*?)';/g)];
  assert.deepEqual(
    imports.map((entry) => entry[1]),
    ['palettes/concentus.css', 'palettes/alto.css', 'tokens.css', 'palettes/ossa.css'],
  );
});
