import { acceptance, contrastTitles } from '../../../../tests/acceptance.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';

const foundationTitles = acceptance.foundations.titles;

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const base = read('../appearance/tokens.css');
const concentus = read('../appearance/palettes/concentus.css');
const alto = read('../appearance/palettes/alto.css');
const ossa = read('../appearance/palettes/ossa.css');
const foundations = read('./foundations.css');

function preset(selector, css) {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const block = blocks.find(([, key]) => key.trim().endsWith(selector));
  assert.ok(block, 'Missing selector ' + selector);
  return Object.fromEntries(
    [...block[2].matchAll(/--palette-([\w-]+):\s*(#[\da-f]{6,8})\s*;/gi)].map(([, key, value]) => [
      key,
      value,
    ]),
  );
}
function semanticColor(css, palette, token) {
  const aliases = Object.fromEntries(
    [...css.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)\s*;/g)].map(([, name, source]) => [
      name,
      source,
    ]),
  );
  const visited = new Set();
  while (aliases[token] && !visited.has(token)) {
    visited.add(token);
    token = aliases[token];
  }
  const value = token.startsWith('palette-') && palette[token.slice('palette-'.length)];
  assert.ok(value, `Cannot resolve semantic color ${token}`);
  return value;
}
function luminance(hex) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
const light = preset(':root', concentus);
const dark = { ...light, ...preset(":root[data-mode='dark']", concentus) };
const altoLight = { ...light, ...preset(":root[data-palette='alto']", alto) };
const altoDark = {
  ...dark,
  ...preset(":root[data-palette='alto']", alto),
  ...preset(":root[data-palette='alto'][data-mode='dark']", alto),
};
const ossaLight = preset(":root[data-palette='ossa']", ossa);
const ossaDark = { ...ossaLight, ...preset(":root[data-palette='ossa'][data-mode='dark']", ossa) };
const pairs = [
  ['foreground', 'background', 4.5],
  ['foreground', 'surface', 4.5],
  ['muted', 'surface', 4.5],
  ['on-primary', 'primary', 4.5],
  ['accent', 'accent-wash', 4.5],
  ['success', 'surface', 4.5],
  ['warning', 'surface', 4.5],
  ['danger', 'surface', 4.5],
  ['on-inverse', 'inverse', 4.5],
  ['inverse-muted', 'inverse', 4.5],
  ['inverse-accent', 'inverse', 4.5],
  ['ink', 'paper', 4.5],
  ['control', 'surface', 3],
  ['focus', 'surface', 3],
];
const contrastPalettes = {
  light,
  dark,
  altoLight,
  altoDark,
  ossaLight,
  ossaDark,
};
for (const [name, title] of Object.entries(contrastTitles)) {
  const palette = contrastPalettes[name];
  test(title, () => {
    for (const key of Object.keys(light)) assert.ok(palette[key], 'missing ' + key);
    for (const background of ['surface', 'background']) {
      const ratio = contrast(
        semanticColor(base, palette, 'ring'),
        semanticColor(base, palette, background),
      );
      assert.ok(ratio >= 3, `${name} ring/${background}: ${ratio.toFixed(2)} < 3`);
    }
    for (const [fg, bg, min] of pairs) {
      const ratio = contrast(palette[fg], palette[bg]);
      assert.ok(ratio >= min, name + ' ' + fg + '/' + bg + ': ' + ratio.toFixed(2) + ' < ' + min);
    }
  });
}
test(foundationTitles.dimensoes, () => {
  for (const key of [
    'text-xs',
    'text-sm',
    'text-base',
    'text-title',
    'control-height',
    'control-height-sm',
    'control-height-lg',
    'icon-md',
    'focus-width',
    'focus-offset',
    'motion-fast',
    'motion-normal',
    'nav-width',
    'content-max',
  ]) {
    assert.match(foundations, new RegExp('--' + key + ':'));
  }
  assert.match(foundations, /prefers-reduced-motion:\s*reduce/);
  assert.match(foundations, /pointer:\s*coarse/);
});
test(foundationTitles.icones, () => {
  const catalog = JSON.parse(read('./icons.json'));
  const runtime = read('./MusicalIcon.tsx');
  const metadata = runtime.match(/export const musicalIcons = (\{[\s\S]*?\}) as const;/);
  assert.ok(metadata, 'Missing runtime icon map');
  assert.deepEqual(
    JSON.parse(metadata[1]),
    Object.fromEntries(catalog.map(({ id, label, group }) => [id, { label, group }])),
  );
});
