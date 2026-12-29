import { Buffer } from 'node:buffer';
import { recording, messages, workersModels, type RequestData } from './config.ts';

type Reply = { text?: string; response?: string; choices?: { message?: { content?: string }; finish_reason?: string }[] };
type Bindings = {
  AI?: { run: (name: string, body: unknown) => Promise<Reply> };
  CMS_AI_BASE_URL?: string;
  CMS_AI_MODEL?: string;
  CMS_AI_API_KEY?: string;
};

export function models(env: Bindings) {
  const options = env.AI ? workersModels.map(m => ({ id: m.id, label: m.label + ' · Cloudflare' })) : [];
  if (env.CMS_AI_BASE_URL && env.CMS_AI_MODEL) {
    const url = new URL(env.CMS_AI_BASE_URL);
    if (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) {
      options.push({ id: 'custom', label: env.CMS_AI_MODEL + ' · ' + url.host });
    }
  }
  return options;
}

export async function generate(input: RequestData, env: Bindings, request = fetch) {
  if (!models(env).some(item => item.id === input.model)) throw Error('Choose an available model.');
  const body = { messages: messages(input), max_tokens: 2048, stream: false };
  let result: Reply;
  if (input.model === 'custom') {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (env.CMS_AI_API_KEY) headers.set('Authorization', 'Bearer ' + env.CMS_AI_API_KEY);
    const response = await request(env.CMS_AI_BASE_URL!.replace(/\/+$/, '') + '/chat/completions', {
      method: 'POST', redirect: 'error', headers,
      body: JSON.stringify({ ...body, model: env.CMS_AI_MODEL }),
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw Error('Generation failed.');
    result = await response.json() as Reply;
  } else {
    result = await env.AI!.run(input.model, { ...body, chat_template_kwargs: { enable_thinking: false } });
  }
  const choice = result.choices?.[0];
  const text = choice?.message?.content ?? result.response;
  if (choice?.finish_reason === 'length' || typeof text !== 'string' || !text.trim()) throw Error('Incomplete result.');
  return text.trim();
}

export async function transcribe(audio: Uint8Array, env: Bindings) {
  if (!env.AI || !(audio instanceof Uint8Array) || !audio.length || audio.length > recording.maxBytes) {
    throw Error('Choose a short recording and enable Workers AI.');
  }
  const { text } = await env.AI.run(recording.model, {
    audio: Buffer.from(audio).toString('base64'),
    task: 'transcribe',
  });
  if (typeof text !== 'string' || !text.trim()) throw Error('No speech detected.');
  return text.trim();
}
