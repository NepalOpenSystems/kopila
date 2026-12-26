# Class 9 production guide

Start with the [Sets unit and video script](sets.md). The [production report](progress.md) counts chapters across all available subjects, including optional and technical courses. It does not describe one student's required workload.

## Author in YAML

1. Look up the subject and chapter ID in the imported [curriculum](../../../packages/content/curriculum/grade-9). Imports own those files. For each started chapter create a folder under `packages/content/authoring/grade-9/<subject>/<chapterId>/`.
2. Copy the [Sets chapter plan](../../../packages/content/authoring/grade-9/maths/g9-maths-01/chapter.yaml) as `chapter.yaml`. Include every planned lesson in teaching order. Keep stable IDs when titles change. Give the first lesson the chapter ID and append a descriptive suffix for subsequent lessons. Use `prerequisites: []` or a list of planned Class 9 lesson IDs. These links describe teaching order and do not lock the player.
3. Copy the [Union lesson](../../../packages/content/authoring/grade-9/maths/g9-maths-01/g9-maths-01.yaml) to `<lessonId>.yaml` when writing starts. Preserve the first comment for editor validation with the YAML language server. Follow [FORMAT.md](../../../packages/content/FORMAT.md) for ordinary playable steps. Use तपाईं and quote numeric strings like `en: "4"`. Keep one YAML document per file and avoid aliases. Keep video scripts in the teaching guide until video playback is available.
4. Run `npm run progress` from the repository root. It validates all sources before writing the report, editor schemas and app JSON. Commit the generated files with the YAML. If retiring a lesson, remove its generated JSON too. The compiler flags orphaned files instead of deleting them.
5. Run `npm run check:grade-9` for read-only validation, freshness checks and tests. PRs run it automatically. Run `npm run check` for all grades and code. Preview with `npm run lesson -- g9-maths-01 /tmp/sets` after generation.

## Production review

- Interactive review comes from the lesson. A fluent reader moves `draft` to `checked`, a teacher moves it to `approved`. Playable drafts may appear in the app.
- Set assessment to `pending`, `draft` or `verified`. Verify only after reviewing the independent checks and their feedback. Verification requires at least one independent interactive task.
- Video moves from planned to scripted when narration, visuals and pause points are written. For recorded, supply an `asset` containing a stable media ID or versioned path. Keep large masters in media storage. Verified means the final cut, both language tracks and captions have been reviewed. The player still needs video support.
- Set `qa` true only after testing the approved lesson with the verified video in both languages on a phone, including retry, replay, resume and the no-video fallback. Reset QA after content or media changes. Set `scopeReviewed` true only once a subject teacher checks the complete plan against curriculum outcomes. Reopen it when scope changes.

**Remaining** means no plan or lesson exists. **Ongoing** includes planning, drafts, production and review. **Done** requires reviewed scope, at least one planned lesson, all lesson QA passed and no unplanned drafts. Done tracks production readiness. Publication is a separate release decision.

## Keep learning evidence separate

Do not put student records in the public repo. For a later learner dashboard, record lesson version, stable step ID, first independent response, hints, retries and later recall separately in private learner storage. Resume position can tell us where to continue. A completed video cannot tell us whether the learner can solve a new problem. Avoid a mastery label until a teacher has piloted the checks.
