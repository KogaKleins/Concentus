import { acceptance } from '../../../../tests/acceptance.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'vitest';

const icons = acceptance.icons.titles;

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const catalog = JSON.parse(read('icons.json'));
const sprite = read('musical-icons.svg');
const presentation = {
  viewBox: '0 0 48 48',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '2.6',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
};

function attributes(source) {
  return Object.fromEntries(
    [...source.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]),
  );
}

test(icons.geometria, () => {
  assert.equal(catalog.length, 24);
  assert.equal(new Set(catalog.map((icon) => icon.id)).size, 24);
  assert.deepEqual(
    readdirSync(new URL('icons/', import.meta.url)).sort(),
    catalog.map((icon) => `${icon.id}.svg`).sort(),
  );
  const symbols = [...sprite.matchAll(/<symbol\s+([^>]+)>([\s\S]*?)<\/symbol>/g)].map(
    ([, attrs, geometry]) => ({ ...attributes(attrs), geometry }),
  );
  assert.deepEqual(
    symbols.map((symbol) => symbol.id).sort(),
    catalog.map((icon) => icon.id).sort(),
  );

  const geometries = new Set();
  for (const { id, label } of catalog) {
    const source = read(`icons/${id}.svg`);
    const svg = source.trim().match(/^<svg\s+([^>]+)><title>(.*?)<\/title>([\s\S]*)<\/svg>$/);
    assert.ok(svg, id);
    assert.equal(svg[2], label, id);
    assert.doesNotMatch(source, /#(?:[0-9a-f]{3,8})\b/i, id);
    const { xmlns, ...canonical } = attributes(svg[1]);
    assert.equal(xmlns, 'http://www.w3.org/2000/svg', id);
    assert.deepEqual(canonical, presentation, id);
    assert.deepEqual(
      symbols.find((symbol) => symbol.id === id),
      {
        id,
        ...canonical,
        geometry: svg[3],
      },
      id,
    );
    geometries.add(svg[3]);
  }
  assert.equal(geometries.size, 24);
});
