# Kopila Studio

[EmDash](https://docs.emdashcms.com/) supplies the editor, drafts, revisions, media library, roles, passkeys, APIs and OAuth MCP server. [Astro on Cloudflare](https://docs.emdashcms.com/deployment/cloudflare/) runs it with D1 for records and R2 for files. The Cloudflare adapter stays on the Wrangler-compatible 14.x line. Studio is an independent npm workspace. Expo does not import the CMS.

## Start locally

Use Node 24 LTS or Node 22.23.4+ and run these commands at the repository root.

```sh
npm ci
npm run cms
```

Open the localhost address Astro prints. On a fresh installation, choose **Sample content** for the bilingual demo or **Empty site** for just the collections. EmDash also prints a development-only sign-in link for disposable local data. Keep that server on loopback. Production setup uses EmDash accounts and passkeys. No Clerk, Cloudflare account or model key is required locally.

### Try it

1. Open **Learning → Lessons** and filter by production stage. The sample has seven planned lessons and one draft in progress.
2. Open **Studio → Scripts & transcripts** and select **Two lists, one lunch each**. Expand **AI studio**, choose **Summary** and **Edit**, and try “Turn this into a question that a first-time learner can answer.” Review the suggestion before applying. [Connect models and transcribe audio](ai/README.md).
3. Open **Video projects** to inspect the script, translated track, media and interactive timestamps. [Export a project](BLOOD.md) for future editing. The current exporter writes data. It does not execute Blood or generate a finished video.
4. To create an unrelated course, start with a curriculum and link courses, modules and lessons. Characters, scripts and video projects also work independently. [See the collection guide](content/README.md).

## What to edit

| Change | Source |
|---|---|
| Collections, labels, fields, relations, indexes and stages | [collections.yaml](content/collections.yaml) |
| Optional example import | [pilot.yaml](content/pilot.yaml) |
| Prompts and model choices | [AI configuration](ai/config.ts) |
| Database, bucket and scheduler bindings | [wrangler.jsonc](wrangler.jsonc) |

The seed is for initial setup. The local database and uploaded files persist under the ignored `.wrangler/` directory. Existing records change through the editor. Publishing does **not** modify repository files or the learner app. Review migrations separately for existing databases. Do not commit database snapshots, provider credentials or private media.

## CLI and verification

Run from the repository root. The report queries local D1 after first setup. Building and checking do not deploy.

```sh
npm run db:local -w @kopila/cms
npm run cms:check
npm run cms:build
npm run wrangler -w @kopila/cms -- deploy --dry-run
```

Use [EmDash CLI](https://docs.emdashcms.com/reference/cli/) for content operations and [Wrangler](https://developers.cloudflare.com/d1/wrangler-commands/) for database operations. An example for a local draft snapshot is in [BLOOD.md](BLOOD.md). The local preview reads from the same D1 emulator as the CLI.

## Before hosting

Choose resource names in Wrangler, confirm the account and region requirements, and review [deployment and first setup](https://docs.emdashcms.com/deployment/cloudflare/). Protect the initial setup page until the owner has registered. Use a private preview to verify the setup wizard, draft permissions, media upload and scheduled publishing before going public. Never expose the local development server.

[D1](https://developers.cloudflare.com/d1/platform/pricing/), [R2 Standard](https://developers.cloudflare.com/r2/pricing/) and [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) have separate free allowances. A local build cannot establish production cost. Check [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) including CPU, [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) including queries per invocation, and media storage. EmDash recommends a paid Worker for site imports and exports. Keep large media transfers local during evaluation. No paid plugin sandbox or remote AI binding is enabled by default.
