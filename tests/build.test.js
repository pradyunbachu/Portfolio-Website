import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { publicAssets, pageAssets, voiceChunk } from '../evals/assets.mjs';
import { projects, contact } from '../src/data/content.js';
import { keywords, sections } from '../src/data/voiceNavigation.js';

test('project IDs and published links remain usable', () => {
  assert.deepEqual(projects.map(p => p.id), ['voxal','lotus','redline','pulse','suits','voice','risk']);
  for (const project of projects) {
    assert.ok(keywords[project.id]?.length, project.title);
    assert.ok(!sections[project.id]);
    assert.ok(project.links.length || project.date === 'Coming Soon', project.title);
  }
  for (const link of [...contact.links, ...projects.flatMap(p => p.links)]) {
    const url = new URL(link.url);
    assert.equal(url.protocol, link.label === 'Email' ? 'mailto:' : 'https:', link.label);
  }
});

for (const enabled of [false, true]) {
  test('production assets with voice ' + (enabled ? 'enabled' : 'disabled'), async t => {
    const outDir = mkdtempSync(join(tmpdir(), 'portfolio-build-'));
    t.after(() => rmSync(outDir, { recursive: true, force: true }));
    const endpoint = 'https://voice.invalid/voice';
    await build({
      envFile: false, logLevel: 'error',
      define: { 'import.meta.env.VITE_VOICE_URL': JSON.stringify(enabled ? endpoint : '') },
      build: { outDir, emptyOutDir: true },
    });
    const read = file => readFileSync(join(outDir, file), 'utf8');
    const assets = pageAssets(read('index.html'));
    assert.ok(assets.includes('/favicon.svg'));
    assert.ok(assets.some(file => file.endsWith('.css')));
    for (const file of [...assets, ...publicAssets]) {
      assert.ok(statSync(join(outDir, file)).size > 0, file);
    }
    const entry = read(assets.find(file => file.endsWith('.js')));
    const chunk = voiceChunk(entry);
    assert.equal(Boolean(chunk), enabled, 'unexpected voice launcher configuration');
    if (enabled) assert.ok(read('assets/' + chunk).includes(endpoint), 'incorrect voice endpoint');
  });
}
