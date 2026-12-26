import { KeyRefused, type Provider, type Take } from './index.ts';

const KEY = 'OPENAI_API_KEY';
const MOST_TRIES = 4;

const address = (path: string) => `${process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'}${path}`;
const authorization = () => ({ authorization: `Bearer ${process.env[KEY]}` });

type Completion = { choices?: { message?: { audio?: { data?: string; transcript: string } } }[] };

export const openai: Provider = {
  needs: KEY,

  async speak({ model, voice, direction, text }): Promise<Take> {
    const body = JSON.stringify({
      model,
      modalities: ['text', 'audio'],
      audio: { voice, format: 'wav' },
      messages: [
        { role: 'system', content: direction },
        { role: 'user', content: text },
      ],
    });
    const headers = { ...authorization(), 'content-type': 'application/json' };
    for (let tries = 1; ; tries++) {
      const response = await fetch(address('/chat/completions'), { method: 'POST', headers, body });
      if (response.ok) {
        const audio = ((await response.json()) as Completion).choices?.[0]?.message?.audio;
        if (!audio?.data) throw new Error('no audio came back');
        return { wav: Buffer.from(audio.data, 'base64'), said: audio.transcript };
      }
      const { status } = response;
      const reason = `${status} ${(await response.text()).slice(0, 200)}`;
      if (status === 401 || status === 403) throw new KeyRefused(`the key was refused: ${reason}`);
      const isBusy = status === 429 || status >= 500;
      if (!isBusy || tries >= MOST_TRIES) throw new Error(reason);
      await new Promise(resolve => setTimeout(resolve, 2000 * 2 ** tries));
    }
  },

  async hear({ model, lang, wav }): Promise<string | undefined> {
    const form = new FormData();
    form.append('model', model);
    form.append('language', lang);
    form.append('file', new Blob([new Uint8Array(wav)]), 'take.wav');
    const response = await fetch(address('/audio/transcriptions'), {
      method: 'POST',
      headers: authorization(),
      body: form,
    });
    return response.ok ? ((await response.json()) as { text: string }).text : undefined;
  },
};
