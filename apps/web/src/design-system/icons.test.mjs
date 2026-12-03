import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
const dir=new URL('./',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('icons.json',dir),'utf8'));
const sprite=readFileSync(new URL('musical-icons.svg',dir),'utf8');
test('VIS-001.1 — 24 icon IDs and matching canonical geometry',()=>{
 assert.equal(catalog.length,24);assert.equal(new Set(catalog.map(i=>i.id)).size,24);
 assert.deepEqual(readdirSync(new URL('icons/',dir)).sort(),catalog.map(i=>`${i.id}.svg`).sort());
 for(const {id,label} of catalog){const svg=readFileSync(new URL(`icons/${id}.svg`,dir),'utf8');assert.match(svg,/viewBox="0 0 48 48"/);assert.match(svg,/stroke="currentColor"/);assert.ok(!/#(?:[0-9a-f]{3,8})\b/i.test(svg));const body=svg.replace(/^<svg[^>]*><title>.*?<\/title>|<\/svg>$/g,'');assert.ok(sprite.includes(`<symbol id="${id}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${body}</symbol>`),label);}
});
