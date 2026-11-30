#!/usr/bin/env node
/** Live terrain AboutSourceTeam selection + disposal lifecycle. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import * as THREE from 'three';
fs.mkdirSync('temp', { recursive: true });
const dir = fs.mkdtempSync(path.resolve('temp/about-source-team-test-'));
const originalFetch = globalThis.fetch;
let team;
try {
  for (const [source, target] of [['src/lib/about-source-buffer.ts', 'buffer.mjs'], ['src/components/three/AboutSourceTeam.ts', 'team.mjs']]) {
    const text = fs.readFileSync(source, 'utf8').replace('@/lib/about-source-buffer', './buffer.mjs');
    fs.writeFileSync(path.join(dir, target), ts.transpileModule(text, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText);
  }
  const { decodeAboutSourceBuffer } = await import(pathToFileURL(path.join(dir, 'buffer.mjs')));
  const { createAboutSourceTeam } = await import(pathToFileURL(path.join(dir, 'team.mjs')));
  const ids = ['edan', 'ffi', 'pierre', 'yannic', 'paul', 'andrii', 'sunny'];
  const data = new Map();
  for (const id of [...ids, 'contours']) {
    const bytes = fs.readFileSync(id === 'contours' ? 'media-bundle/models/about/terrain_lines.buf' : `media-bundle/team/${id}.buf`);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const decoded = decodeAboutSourceBuffer(buffer);
    assert.equal(decoded.count, id === 'contours' ? 11832 : 8192);
    assert.equal(decoded.attributes.position.length, decoded.count * 3);
    assert.ok(decoded.attributes.position.every(Number.isFinite));
    if (id !== 'contours') assert.equal(decoded.attributes.nShade.length, 8192 * 4);
    assert.throws(() => decodeAboutSourceBuffer(buffer.slice(0, buffer.byteLength - 1)), /Truncated|layout/);
    data.set(id, { bytes, decoded });
  }
  assert.throws(() => decodeAboutSourceBuffer(new ArrayBuffer(4)), /Invalid/);
  let signal;
  globalThis.fetch = async (url, options) => {
    signal = options?.signal;
    const id = String(url).split('/').pop().replace('.buf', '');
    assert.equal(id, 'contours', 'live terrain stage only fetches contours');
    return new Response(data.get(id).bytes);
  };
  const states = [];
  team = createAboutSourceTeam(() => {}, (state, id) => states.push({ state, id }));
  for (let i = 0; i < 40 && !states.some(entry => entry.id === 'contours'); i++) await Promise.resolve();
  assert.ok(states.some(entry => entry.state === 'ready' && entry.id === 'contours'));
  assert.equal(team.count, 0, 'point-roster count stays retired');
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
  for (let i = 0; i < ids.length; i++) {
    await team.setMember(i);
    assert.equal(team.member, ids[i]);
    assert.equal(team.morph, 1);
    assert.equal(team.ready, true);
  }
  await Promise.all([team.setMember(2), team.setMember(4)]);
  assert.equal(team.member, 'paul', 'latest selection wins');
  await team.setMember(NaN); assert.equal(team.member, 'edan');
  await team.setMember(999); assert.equal(team.member, 'sunny');
  team.update(camera, 2, 1, 0, true);
  let disposals = 0;
  team.group.traverse(object => {
    object.geometry?.addEventListener('dispose', () => disposals++);
    object.material?.addEventListener('dispose', () => disposals++);
    object.material?.uniforms?.uGlyphs?.value?.addEventListener?.('dispose', () => disposals++);
  });
  team.dispose();
  assert.equal(signal?.aborted, true);
  assert.ok(disposals >= 4, 'terrain/glyph resources dispose');
  const count = states.length;
  await team.setMember(0); assert.equal(states.length, count, 'disposed scene cannot schedule new loads');
  team = undefined;
  console.log('PASS contours decode, member selection, latest-wins, reduced motion freeze path, and disposal.');
} finally {
  team?.dispose();
  globalThis.fetch = originalFetch;
  fs.rmSync(dir, { recursive: true });
}
