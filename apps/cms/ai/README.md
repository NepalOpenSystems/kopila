# AI studio

Open a **saved** entry and expand **AI studio** in the editor sidebar. For a new entry, give it a title and save a draft first. The panel discovers plain text fields from the current collection. Other field types, the slug, and SEO controls stay out of scope.

1. Pick a field and a task. Try **Edit** on the Union lesson summary with “Make this a question a learner can answer using badge numbers.” For a blank script, choose **Generate** or **Narration** and give the audience, language, context and length.
2. With **Manual prompt**, click **Prepare prompt**, copy the prompt into your preferred AI client and paste its answer into the review box. This works without any model binding. With a connected model, **Generate suggestion** sends the selected field's current text and brief to that provider. Review the provider label before sending confidential material.
3. Edit the proposal, then **Apply to draft** or **Discard**. Applying uses EmDash’s normal editor and autosave. It never calls publish. An edit or lock acquired after generation prevents the patch. Copy any text you want to keep before refreshing.

**Clean transcript** edits existing speech text. **Storyboard** drafts shot descriptions from an outline. To transcribe speech, enable Workers AI, open a saved script, select **Text**, then **Transcribe audio**. Choose a short local recording and click **Transcribe**. Only that button sends audio to [Whisper](https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/). Review the result before applying. The private [EmDash bytes route](https://docs.emdashcms.com/plugins/creating-plugins/api-routes/) accepts up to 2 MiB and does not add a copy to the media library. Split longer recordings into separate files first. Without the binding, paste a transcript and use **Clean transcript** instead. The plugin does not render video. The task prompts and Cloudflare model list are in [config.ts](config.ts).

## Optional model connections

Pick either, both, or neither. Model requests run on the server. Never put credentials in the configuration module or a seed.

- **Workers AI** — Add `"ai": { "binding": "AI", "remote": true }` to the CMS Wrangler config when you want a remote connection. Restart the development server after signing in to Wrangler. The two model options use [Gemma 4](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) and [GLM 4.7 Flash](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/). Check [availability](https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/) and [usage limits](https://developers.cloudflare.com/workers-ai/platform/pricing/) before enabling. Inference during local development uses the remote account too.
- **OpenAI-compatible chat completions** — Set `CMS_AI_BASE_URL` and `CMS_AI_MODEL` in the server environment. For local development, put the following in `apps/cms/.dev.vars` and use a model already installed on a reachable [Ollama](https://docs.ollama.com/openai) server. Restart after changes.

```dotenv
CMS_AI_BASE_URL=http://127.0.0.1:11434/v1
CMS_AI_MODEL=gemma3:4b
```

Loopback only works where the Worker runtime can reach that machine. A deployed Worker needs a reachable HTTPS endpoint. Add an optional bearer token through `wrangler secret put CMS_AI_API_KEY` from the CMS directory. Use a provider you trust with the chosen text. The model selector accepts only the server’s configured options.

## AI clients and QA

The [native EmDash MCP endpoint](https://docs.emdashcms.com/guides/ai-tools/) at `/_emdash/api/mcp` also supports clients that can create and edit entries. Connect with OAuth and select only the needed scopes. A Contributor account limits writes to owned drafts and media uploads. Ask the assistant to show the proposed change and wait for approval.

Run `node --test ai/*.test.ts` in the CMS directory. Tests use local fixtures. To check the [editor integration](https://docs.emdashcms.com/plugins/creating-native-plugins/react-admin/), prepare a prompt, change the original text in the editor, then try to apply a proposal. The new text must survive. Repeat without changing the entry and confirm the draft receives the new value.
