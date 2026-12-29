import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { exportBloodProject } from '../src/blood.ts';

test('preserves Unicode, model and media references, excluding unrelated CMS fields', () => {
  const input = {
    title: 'Patterns', transcript: 'समूह A ∪ B', language: 'ne', model: 'example-model',
    assets: ['pattern'], characters: ['guide'], fps: 23.976, width: 1920, height: 1080,
    privateNote: 'Internal review',
  };
  const output = JSON.parse(exportBloodProject(input));
  assert.equal(output.version, 1);
  assert.equal(output.transcript, input.transcript);
  assert.equal(output.model, input.model);
  assert.deepEqual(output.characters, input.characters);
  assert.deepEqual(output.assets, input.assets);
  assert.equal(output.fps, input.fps);
  assert.equal(output.privateNote, undefined);
});

test('rejects malformed or out-of-range project data', () => {
  const project = { title: 'Test', transcript: 'Draft', durationSeconds: 2 };
  for (const times of [[-1], [NaN], [0, 0], [1, 0], [2]]) {
    assert.throws(() => exportBloodProject({ ...project, cues: times.map(at => ({ at, text: 'Caption' })) }), /Cue/);
  }
  assert.throws(() => exportBloodProject({ ...project, fps: 0 }), /fps/);
  assert.throws(() => exportBloodProject({ ...project, width: 1.5 }), /width/);
  assert.throws(() => exportBloodProject({ title: 'No script' }), /transcript/);
});

test('CLI resolves a linked EmDash script and fails without partial output on an unknown ID', t => {
  const dir = mkdtempSync(join(tmpdir(), 'kopila-handoff-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'seed.json');
  const cues = [{ at: 0, text: 'Start' }, { at: 1.5, text: 'Stop' }];
  const video = {
    title: 'Demo', script: '$ref:words', asset_key: 'footage', duration_seconds: 2,
    cast: ['$ref:guide'], translations: ['$ref:other'], timeline: [{ start: 0, step: 'intro' }],
  };
  writeFileSync(file, JSON.stringify({
    content: {
      videos: [{ slug: 'clip', data: video }],
      scripts: [
        { id: 'words', data: { body: 'Previous draft', cues, language: 'en' } },
        { id: 'other', data: { body: 'समूह', language: 'ne', cast: ['$ref:guide', 'friend'] } },
      ],
    },
  }));
  const run = (...args: string[]) => spawnSync(process.execPath,
    [join(import.meta.dirname, 'export-blood.ts'), file, ...args], { encoding: 'utf8' });
  const result = run('clip');
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.transcript, 'Start\nStop');
  assert.deepEqual(output.cues, cues);
  assert.deepEqual(output.assets, ['footage']);
  assert.equal(output.durationSeconds, 2);
  assert.deepEqual(output.timeline, video.timeline);
  const translated = JSON.parse(run('clip', 'ne').stdout);
  assert.equal(translated.transcript, 'समूह');
  assert.deepEqual(translated.characters, ['guide', 'friend']);
  assert.equal(run('clip', 'xx').status, 1);
  const missing = run('missing');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /exactly one video/);
  assert.equal(missing.stdout, '');
});
