import { definePlugin, definePluginRoute } from 'emdash';
import { generate, models, transcribe } from './providers.ts';
import { recording, type RequestData } from './config.ts';

async function bindings() {
  const { env } = await import('cloudflare:workers');
  return env as Parameters<typeof models>[0];
}

export function createPlugin() {
  return definePlugin({
    id: 'studio-ai',
    version: '0.1.0',
    admin: { entry: '/ai/admin.tsx' },
    routes: {
      models: {
        permission: 'content:edit_own_drafts',
        handler: async () => {
          const env = await bindings();
          return { models: models(env), canTranscribe: !!env.AI };
        },
      },
      transcribe: definePluginRoute({
        permission: 'content:edit_own_drafts',
        request: { body: 'bytes', maxBytes: recording.maxBytes },
        async handler({ request, input }) {
          if (request.method !== 'POST') throw Error('Use POST to transcribe a recording.');
          try {
            return { text: await transcribe(input, await bindings()) };
          } catch {
            throw Error('Check your recording and Workers AI configuration. No transcript was applied.');
          }
        },
      }),
      suggest: {
        permission: 'content:edit_own_drafts',
        async handler({ request, input }) {
          if (request.method !== 'POST') throw Error('Use POST to request a suggestion.');
          try {
            return { text: await generate(input as RequestData, await bindings()) };
          } catch {
            // Avoid relaying vendor diagnostics, prompts or secrets.
            throw Error('Could not generate a suggestion. Check the model configuration or try a shorter request.');
          }
        },
      },
    },
  });
}
