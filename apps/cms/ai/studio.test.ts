import assert from 'node:assert/strict';
import { test } from 'node:test';
import { messages, recording, tasks } from './config.ts';
import { generate, models, transcribe } from './providers.ts';
import { createPlugin } from './runtime.ts';

const input = { task: 'draft', source: 'One volunteer appears on two lists.', instructions: 'In plain language.', model: 'custom' };

test('all routes require an authenticated editor and have no direct content writes', () => {
  const plugin = createPlugin();
  assert.deepEqual(Object.keys(plugin.routes!), ['models', 'transcribe', 'suggest']);
  for (const route of Object.values(plugin.routes!)) {
    assert.equal(route.permission, 'content:edit_own_drafts');
    assert.ok(!route.public);
  }
  assert.ok(!plugin.capabilities?.includes('content:write'));
});

test('all editorial tasks isolate source text and reject empty or oversized requests', () => {
  for (const action of tasks) {
    const [system, user] = messages({ ...input, task: action.id });
    assert.ok(system.content.startsWith(action.brief));
    assert.equal(JSON.parse(user.content).source, input.source);
  }
  assert.throws(() => messages({ ...input, task: 'unknown' }));
  assert.throws(() => messages({ ...input, source: '', instructions: '' }));
  assert.throws(() => messages({ ...input, source: 'a'.repeat(16001) }));
});

test('manual mode is available without bindings and model IDs are server controlled', async () => {
  assert.deepEqual(models({}), []);
  await assert.rejects(generate(input, {}), /available model/);
  const env = { AI: { run: async () => ({ response: 'Draft' }) } };
  await assert.rejects(generate({ ...input, model: 'arbitrary' }, env), /available model/);
  for (const model of models(env)) assert.equal(await generate({ ...input, model: model.id }, env), 'Draft');
});

test('Workers AI drafts a lesson from a brief and edits the supplied field', async () => {
  const model = '@cf/google/gemma-4-26b-a4b-it';
  for (const task of ['lesson', 'edit']) {
    const request = { ...input, model, task, source: task === 'lesson' ? '' : input.source };
    const AI = { run: async (name: string, body: unknown) => {
      assert.equal(name, model);
      assert.deepEqual(body, { messages: messages(request), max_tokens: 2048, stream: false, chat_template_kwargs: { enable_thinking: false } });
      return { choices: [{ message: { content: ' Review me. ' }, finish_reason: 'stop' }] };
    }};
    assert.equal(await generate(request, { AI }), 'Review me.');
  }
});

test('OpenAI-compatible configuration keeps credentials private and rejects truncated suggestions', async () => {
  const env = { CMS_AI_BASE_URL: 'http://127.0.0.1:11434/v1/', CMS_AI_MODEL: 'local', CMS_AI_API_KEY: 'fixture' };
  assert.ok(!JSON.stringify(models(env)).includes('fixture'));
  assert.deepEqual(models({ ...env, CMS_AI_BASE_URL: 'http://remote.example/v1' }), []);
  const result = await generate(input, env, async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:11434/v1/chat/completions');
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer fixture');
    assert.equal(JSON.parse(String(init?.body)).model, 'local');
    return Response.json({ choices: [{ message: { content: 'My draft.' } }] });
  });
  assert.equal(result, 'My draft.');
  await assert.rejects(generate(input, env, async () =>
    Response.json({ choices: [{ message: { content: 'Only half' }, finish_reason: 'length' }] })), /Incomplete/);
});

test('Whisper receives base64 only for bounded recordings with an AI binding', async () => {
  const route = createPlugin().routes!.transcribe!;
  assert.deepEqual(route.request, { body: 'bytes', maxBytes: recording.maxBytes });
  let calls = 0;
  const AI = { run: async (model: string, body: unknown) => {
    calls++;
    assert.equal(model, '@cf/openai/whisper-large-v3-turbo');
    assert.deepEqual(body, { audio: 'AAH/', task: 'transcribe' });
    return { text: ' Hello. ' };
  }};
  const audio = new Uint8Array([0, 1, 255]);
  await assert.rejects(transcribe(audio, {}));
  await assert.rejects(transcribe(new Uint8Array(), { AI }));
  await assert.rejects(transcribe(new Uint8Array(recording.maxBytes + 1), { AI }));
  assert.equal(await transcribe(audio, { AI }), 'Hello.');
  assert.equal(calls, 1);
  await assert.rejects(transcribe(audio, { AI: { run: async () => ({ text: ' ' }) } }), /No speech/);
});
