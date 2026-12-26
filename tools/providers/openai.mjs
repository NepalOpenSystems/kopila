// Speaks and listens with OpenAI. Another service is another file here with the same two functions,
// named in content/voice.json as "provider".
const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const auth = () => ({ authorization: `Bearer ${process.env.OPENAI_API_KEY}` });
export const needs = 'OPENAI_API_KEY';

/** Acts one line. Returns the sound as a WAV, and the words the model says it spoke. */
export async function speak({ model, voice, direction, text }) {
  for (let n = 1; ; n++) {
    const r = await fetch(`${base}/chat/completions`, {
      method: 'POST', headers: { ...auth(), 'content-type': 'application/json' },
      body: JSON.stringify({ model, modalities: ['text', 'audio'], audio: { voice, format: 'wav' },
        messages: [{ role: 'system', content: direction }, { role: 'user', content: text }] }) });
    if (r.ok) {
      const a = (await r.json()).choices?.[0]?.message?.audio;
      if (!a?.data) throw new Error('no audio came back');
      return { wav: Buffer.from(a.data, 'base64'), said: a.transcript };
    }
    const why = (await r.text()).slice(0, 200);
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error(`the key was refused: ${r.status} ${why}`), { fatal: true });
    if (n >= 4 || (r.status !== 429 && r.status < 500)) throw new Error(`${r.status} ${why}`);
    await new Promise(ok => setTimeout(ok, 2000 * 2 ** n));
  }
}
/** Writes down what a listener hears, or undefined when that fails. */
export async function hear({ model, lang, wav }) {
  const form = new FormData();
  form.append('model', model); form.append('language', lang); form.append('file', new Blob([wav]), 'take.wav');
  const r = await fetch(`${base}/audio/transcriptions`, { method: 'POST', headers: auth(), body: form });
  return r.ok ? (await r.json()).text : undefined;
}
