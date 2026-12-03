import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const base = read('../appearance/tokens.css');
const ossa = read('./ossa.tokens.css');
const foundations = read('./foundations.css');

function preset(selector, css) {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const block = blocks.find(([, key]) => key.trim().endsWith(selector));
  assert.ok(block, 'Missing selector ' + selector);
  return Object.fromEntries([...block[2].matchAll(/--palette-([\w-]+):\s*(#[\da-f]{6,8})\s*;/gi)]
    .map(([, key, value]) => [key, value]));
}
function luminance(hex) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = rgb.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x,y) => x-y);
  return (high + 0.05) / (low + 0.05);
}
const light = preset(':root', base);
const dark = {...light, ...preset(":root[data-mode='dark']", base)};
const altoLight = {...light, ...preset(":root[data-palette='alto']", base)};
const altoDark = {...dark, ...altoLight, ...preset(":root[data-palette='alto'][data-mode='dark']", base)};
const ossaLight = preset(":root[data-palette='ossa']", ossa);
const ossaDark = {...ossaLight, ...preset(":root[data-palette='ossa'][data-mode='dark']", ossa)};
const pairs = [
  ['foreground','background',4.5], ['foreground','surface',4.5],
  ['muted','surface',4.5], ['on-primary','primary',4.5],
  ['accent','accent-wash',4.5], ['success','surface',4.5],
  ['warning','surface',4.5], ['danger','surface',4.5],
  ['on-inverse','inverse',4.5], ['inverse-muted','inverse',4.5],
  ['inverse-accent','inverse',4.5], ['ink','paper',4.5],
  ['control','surface',3], ['focus','surface',3],
];
for (const [name, palette] of Object.entries({light,dark,altoLight,altoDark,ossaLight,ossaDark})) {
  test('VIS-002.1 — '+name+' — resolved semantic contrast pairs', () => {
    for (const key of Object.keys(light)) assert.ok(palette[key], 'missing '+key);
    for (const [fg,bg,min] of pairs) {
      const ratio = contrast(palette[fg], palette[bg]);
      assert.ok(ratio >= min, name+' '+fg+'/'+bg+': '+ratio.toFixed(2)+' < '+min);
    }
  });
}
test('VIS-003.1 — shared dimension tokens and reduced motion', () => {
  for (const key of ['text-xs','text-sm','text-base','text-title','control-height','control-height-sm','control-height-lg','icon-md','focus-width','focus-offset','motion-fast','motion-normal','nav-width','content-max']) {
    assert.match(foundations, new RegExp('--'+key+':'));
  }
  assert.match(foundations, /prefers-reduced-motion:\s*reduce/);
  assert.match(foundations, /pointer:\s*coarse/);
});
test('VIS-001.2 — runtime icon IDs match canonical catalogue', () => {
  const catalog = JSON.parse(read('./icons.json'));
  const runtime = read('./MusicalIcon.tsx');
  for (const {id,label,group} of catalog) {
    assert.ok(runtime.includes(JSON.stringify(id)+': {'), id);
    assert.ok(runtime.includes(JSON.stringify(label)), label);
    assert.ok(runtime.includes(JSON.stringify(group)), group);
  }
});
